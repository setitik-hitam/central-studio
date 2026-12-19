param([switch]$VerifyOnly, [ValidateSet('2b','4b','9b')][string]$ModelSize = '4b')
$ErrorActionPreference = 'Stop'

$hermesHome = Join-Path $env:LOCALAPPDATA 'hermes'
$payload = Join-Path $PSScriptRoot 'app'
$node = Join-Path $env:ProgramFiles 'nodejs\node.exe'
$ollama = Join-Path $env:LOCALAPPDATA 'Programs\Ollama\ollama.exe'
$hermes = Join-Path $hermesHome 'bin\hermes.exe'
$edge = Join-Path ${env:ProgramFiles(x86)} 'Microsoft\Edge\Application\msedge.exe'

foreach ($file in @('app.js','index.html','style.css','server.mjs','updater.mjs','patch-update.mjs','company-profile.mjs','desktop.mjs','Buka Central Studio.vbs','Central.ico')) {
    if (!(Test-Path -LiteralPath (Join-Path $payload $file) -PathType Leaf)) {
        throw "Paket tidak lengkap: app\$file"
    }
}
foreach ($file in @('config.yaml','SOUL.md','Modelfile')) {
    if (!(Test-Path -LiteralPath (Join-Path $PSScriptRoot $file) -PathType Leaf)) {
        throw "Paket tidak lengkap: $file"
    }
}
if ($VerifyOnly) {
    Write-Host 'Paket lengkap.'
    exit 0
}
if (!(Test-Path -LiteralPath $edge)) { throw 'Microsoft Edge diperlukan untuk membuka jendela Central Studio.' }

function Show-SetupStatus([string]$Message, [int]$Percent = -1) {
    [Console]::WriteLine("CENTRAL_PROGRESS: $Percent|$Message")
}

function Get-ModelPullProgress($Event, [string]$Model) {
    $total = [double]0
    $completed = [double]0
    if ($Event.status -like 'pulling *') {
        try {
            $total = [double]$Event.total
            $completed = [double]$Event.completed
        } catch {
            # Invalid progress metadata is not a model download failure.
            $total = [double]0
        }
    }
    if ($total -gt 0 -and ![double]::IsInfinity($total) -and
        ![double]::IsNaN($completed) -and ![double]::IsInfinity($completed)) {
        if ($completed -lt 0) { $completed = [double]0 }
        elseif ($completed -gt $total) { $completed = $total }
        $percent = [int][Math]::Floor(100 * ($completed / $total))
        $part = if ($Event.digest -match '^sha256:([a-f0-9]{8})') { " $($Matches[1])" } else { '' }
        $detail = if ($total -ge 1MB) {
            '{0:0.0}/{1:0.0} MiB' -f ($completed / 1MB), ($total / 1MB)
        } else { "$([long]$completed)/$([long]$total) byte" }
        return @{ Percent = $percent; Message = "Mengunduh ${Model}: $percent%. Bagian${part} ($detail)." }
    }
    $message = switch ($Event.status) {
        'pulling manifest' { "Mengambil daftar bagian model $Model..."; break }
        'verifying sha256 digest' { "Memverifikasi integritas model $Model..."; break }
        'writing manifest' { "Menyimpan daftar model $Model..."; break }
        'removing any unused layers' { "Merapikan bagian sementara model $Model..."; break }
        default { "Menyiapkan $Model..." }
    }
    return @{ Percent = -1; Message = $message }
}

function Test-RetryablePullMessage([string]$Message) {
    if (!$Message -or $Message -match '(?i)unauthori[sz]ed|forbidden|permission denied|not found|manifest does not exist|no space|disk full|insufficient|checksum mismatch|digest mismatch|hash mismatch|(?:verif(?:y|ication)(?:ing)?[^\r\n]{0,50}sha256[^\r\n]{0,50}(?:fail|mismatch))|certificate|x509|(?:status(?: code)?\s*[:=]?\s*|HTTP\s+)(401|403|404|429)\b') { return $false }
    return $Message -match '(?i)i/o timeout|timed out|context deadline exceeded|connection (?:reset|refused|aborted|closed)|network is unreachable|no route to host|temporary failure in name resolution|no such host|unexpected eof|failed to respond|server closed idle connection|connection attempt failed|^\s*EOF\s*$'
}

function Test-RetryablePullError([Exception]$Exception) {
    $retryableWeb = @('ConnectFailure','ConnectionClosed','KeepAliveFailure','NameResolutionFailure','ReceiveFailure','SendFailure','Timeout')
    $retryableSocket = @('TimedOut','NetworkDown','NetworkUnreachable','NetworkReset','ConnectionAborted','ConnectionReset','ConnectionRefused','HostDown','HostUnreachable','HostNotFound','TryAgain')
    for ($current = $Exception; $null -ne $current; $current = $current.InnerException) {
        if ($current -is [Net.WebException]) {
            if ([string]$current.Status -in $retryableWeb) { return $true }
            if ($current.Status -eq [Net.WebExceptionStatus]::ProtocolError -and $current.Response -is [Net.HttpWebResponse]) {
                $response = $current.Response
                try {
                    $code = [int]$response.StatusCode
                    if ($code -in @(408,504)) { return $true }
                    if ($code -notin @(500,502,503)) { return $false }
                    $stream = $response.GetResponseStream()
                    if ($null -eq $stream) { return $false }
                    $body = New-Object IO.StreamReader($stream)
                    try {
                        $buffer = New-Object char[] 4096
                        $length = $body.ReadBlock($buffer, 0, $buffer.Length)
                        $value = ConvertFrom-Json -InputObject ([string]::new($buffer, 0, $length))
                        return (Test-RetryablePullMessage ([string]$value.error))
                    } catch { return $false }
                    finally { $body.Dispose() }
                } finally { $response.Dispose() }
            }
            return $false
        }
        if ($current -is [Net.Sockets.SocketException]) { return ([string]$current.SocketErrorCode -in $retryableSocket) }
        if ($current -is [TimeoutException]) { return $true }
        if ($current.Message.StartsWith('Ollama pull: ', [StringComparison]::Ordinal)) {
            return (Test-RetryablePullMessage ($current.Message.Substring('Ollama pull: '.Length)))
        }
    }
    return $false
}

function Install-Model([string]$Model) {
    $request = [Net.WebRequest]::CreateHttp('http://127.0.0.1:11434/api/pull')
    $request.Method = 'POST'
    $request.ContentType = 'application/json'
    $request.ReadWriteTimeout = 120000
    $body = [Text.Encoding]::UTF8.GetBytes((@{ model = $Model; stream = $true } | ConvertTo-Json -Compress))
    $request.ContentLength = $body.Length
    $upload = $request.GetRequestStream()
    try { $upload.Write($body, 0, $body.Length) }
    finally { $upload.Dispose() }
    $response = $request.GetResponse()
    $reader = New-Object IO.StreamReader($response.GetResponseStream())
    $previousStatus = ''
    $receivedPullEvent = $false
    try {
        while ($null -ne ($line = $reader.ReadLine())) {
            if (!$line.Trim()) { continue }
            $event = ConvertFrom-Json -InputObject $line
            if ($event.error) { throw [InvalidOperationException]::new("Ollama pull: $($event.error)") }
            if ($event.status -like 'pulling *') { $receivedPullEvent = $true }
            if ($event.status -eq 'success') { return }
            $progress = Get-ModelPullProgress $event $Model
            # Avoid logging every byte update. Show each new layer or stage immediately.
            $fingerprint = "$($event.status)|$($event.digest)|$($progress.Percent)"
            if ($fingerprint -ne $previousStatus) {
                Show-SetupStatus $progress.Message $progress.Percent
                $previousStatus = $fingerprint
            }
        }
        if ($receivedPullEvent) {
            throw [Net.WebException]::new("Aliran unduhan $Model terputus sebelum selesai.", [Net.WebExceptionStatus]::ConnectionClosed)
        }
        throw "Ollama tidak mengirim status unduhan yang dapat diperiksa untuk $Model."
    } finally {
        $reader.Dispose()
        $response.Dispose()
    }
}

function Install-Package([string]$id) {
    $winget = Get-Command winget.exe -ErrorAction SilentlyContinue
    if (!$winget) { throw 'Windows Package Manager (winget) diperlukan untuk memasang dependensi.' }
    Show-SetupStatus "Memasang $id melalui Windows Package Manager..."
    & $winget.Source install --id $id --exact --source winget --silent --accept-source-agreements --accept-package-agreements --disable-interactivity
    if ($LASTEXITCODE -ne 0) { throw "Gagal memasang $id melalui winget." }
}

Show-SetupStatus 'Langkah 1 dari 3. Memeriksa Node.js dan Ollama.'
if (!(Test-Path -LiteralPath $node)) { Install-Package 'OpenJS.NodeJS.LTS' }
if (!(Test-Path -LiteralPath $ollama)) { Install-Package 'Ollama.Ollama' }
if (!(Test-Path -LiteralPath $node) -or !(Test-Path -LiteralPath $ollama)) { throw 'Node.js atau Ollama belum ditemukan setelah pemasangan.' }

Show-SetupStatus 'Langkah 2 dari 3. Memeriksa Hermes Agent.'
if (!(Test-Path -LiteralPath $hermes)) {
    Show-SetupStatus 'Mengunduh pemasang Hermes Agent...'
    $bootstrap = Join-Path $env:TEMP ('central-hermes-' + [guid]::NewGuid().ToString('N') + '.ps1')
    try {
        Invoke-WebRequest 'https://hermes-agent.nousresearch.com/install.ps1' -UseBasicParsing -OutFile $bootstrap
        Show-SetupStatus 'Memasang Hermes Agent dan dependensinya...'
        $env:HERMES_HOME = $hermesHome
        & powershell.exe -NoProfile -ExecutionPolicy Bypass -File $bootstrap -NonInteractive -SkipBrowser -SkipComputerUse -Channel stable
        if ($LASTEXITCODE -ne 0 -or !(Test-Path -LiteralPath $hermes)) { throw 'Pemasangan Hermes belum selesai.' }
        Copy-Item -LiteralPath (Join-Path $PSScriptRoot 'config.yaml') -Destination (Join-Path $hermesHome 'config.yaml') -Force
        Copy-Item -LiteralPath (Join-Path $PSScriptRoot 'SOUL.md') -Destination (Join-Path $hermesHome 'SOUL.md') -Force
    } finally {
        if (Test-Path -LiteralPath $bootstrap) { Remove-Item -LiteralPath $bootstrap }
    }
}
foreach ($file in @('config.yaml','SOUL.md')) {
    $destination = Join-Path $hermesHome $file
    if (!(Test-Path -LiteralPath $destination)) {
        Copy-Item -LiteralPath (Join-Path $PSScriptRoot $file) -Destination $destination
    }
}

Show-SetupStatus 'Langkah 3 dari 3. Menyiapkan model lokal.'
function Test-Ollama {
    try { [void](Invoke-RestMethod 'http://127.0.0.1:11434/api/version' -TimeoutSec 2); return $true }
    catch { return $false }
}
if (!(Test-Ollama)) {
    Show-SetupStatus 'Menjalankan server Ollama dan menunggu siap...'
    Start-Process -FilePath $ollama -ArgumentList 'serve' -WindowStyle Hidden
    for ($attempt = 0; $attempt -lt 25 -and !(Test-Ollama); $attempt++) { Start-Sleep -Seconds 1 }
    if (!(Test-Ollama)) { throw 'Ollama belum dapat dijangkau di laptop ini.' }
}
Show-SetupStatus 'Memeriksa model yang sudah tersedia di laptop...'
$models = (Invoke-RestMethod 'http://127.0.0.1:11434/api/tags' -TimeoutSec 5).models
$baseModel = "qwen3.5:$ModelSize"
$selectedModel = "qwen3.5-central:$ModelSize"
$pendingModelFile = Join-Path $PSScriptRoot 'pending-model.txt'
if (Test-Path -LiteralPath $pendingModelFile -PathType Leaf) { Remove-Item -LiteralPath $pendingModelFile -ErrorAction Stop }
$deferredModel = $false

$parameters = ''
if ($models.name -contains $selectedModel) {
    $requestBody = @{ model = $selectedModel } | ConvertTo-Json -Compress
    $parameters = (Invoke-RestMethod 'http://127.0.0.1:11434/api/show' -Method Post -ContentType 'application/json' -Body $requestBody -TimeoutSec 10).parameters
}
if ($parameters -notmatch '(?m)^num_ctx\s+65536\s*$') {
    if ($models.name -notcontains $baseModel) {
        Show-SetupStatus "Mengunduh $baseModel. Proses ini dapat memerlukan beberapa menit."
        try { Install-Model $baseModel }
        catch {
            if (!(Test-RetryablePullError $_.Exception)) { throw }
            $deferredModel = $true
            Show-SetupStatus "Jaringan terputus. Unduhan $baseModel dilanjutkan oleh Central Studio saat online."
        }
    }
    if (!$deferredModel) {
        Show-SetupStatus "Menyiapkan $selectedModel..."
        $modelFile = Join-Path $PSScriptRoot 'Central.Modelfile'
        (Get-Content -LiteralPath (Join-Path $PSScriptRoot 'Modelfile') -Raw).Replace('FROM qwen3.5:4b', "FROM $baseModel") |
            Set-Content -LiteralPath $modelFile -Encoding ASCII
        & $ollama create $selectedModel -f $modelFile
        if ($LASTEXITCODE -ne 0) { throw 'Gagal menyiapkan varian model Central.' }
    }
}

Set-Content -LiteralPath (Join-Path $PSScriptRoot 'selected-model.txt') -Value $selectedModel -Encoding ASCII
if ($deferredModel) {
    Set-Content -LiteralPath $pendingModelFile -Value $baseModel -Encoding ASCII
    Show-SetupStatus "Pemasangan dapat selesai. Unduhan $baseModel tertunda sampai online."
} else {
    Show-SetupStatus "Model $selectedModel siap. Menyelesaikan pemasangan..."
}
