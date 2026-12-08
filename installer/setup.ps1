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

function Show-SetupStatus([string]$Message) {
    [Console]::WriteLine("CENTRAL_PROGRESS: $Message")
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
    try {
        while ($null -ne ($line = $reader.ReadLine())) {
            if (!$line.Trim()) { continue }
            $event = ConvertFrom-Json -InputObject $line
            if ($event.error) { throw "Ollama: $($event.error)" }
            if ($event.status -eq 'success') { return }
            $status = "Menyiapkan $Model..."
            if ($event.total -ge 1MB) {
                $percent = [Math]::Min(100, [Math]::Floor(100 * [double]$event.completed / $event.total))
                $status = "Mengunduh ${Model}. Bagian aktif: $percent%."
            }
            if ($status -ne $previousStatus) {
                Show-SetupStatus $status
                $previousStatus = $status
            }
        }
        throw "Unduhan $Model terputus sebelum selesai."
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
    Show-SetupStatus 'Mengunduh dan memasang Hermes Agent...'
    $bootstrap = Join-Path $env:TEMP ('central-hermes-' + [guid]::NewGuid().ToString('N') + '.ps1')
    try {
        Invoke-WebRequest 'https://hermes-agent.nousresearch.com/install.ps1' -UseBasicParsing -OutFile $bootstrap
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
    Start-Process -FilePath $ollama -ArgumentList 'serve' -WindowStyle Hidden
    for ($attempt = 0; $attempt -lt 25 -and !(Test-Ollama); $attempt++) { Start-Sleep -Seconds 1 }
    if (!(Test-Ollama)) { throw 'Ollama belum dapat dijangkau di laptop ini.' }
}
$models = (Invoke-RestMethod 'http://127.0.0.1:11434/api/tags' -TimeoutSec 5).models
$baseModel = "qwen3.5:$ModelSize"
$selectedModel = "qwen3.5-central:$ModelSize"

$parameters = ''
if ($models.name -contains $selectedModel) {
    $requestBody = @{ model = $selectedModel } | ConvertTo-Json -Compress
    $parameters = (Invoke-RestMethod 'http://127.0.0.1:11434/api/show' -Method Post -ContentType 'application/json' -Body $requestBody -TimeoutSec 10).parameters
}
if ($parameters -notmatch '(?m)^num_ctx\s+65536\s*$') {
    if ($models.name -notcontains $baseModel) {
        Show-SetupStatus "Mengunduh $baseModel. Proses ini dapat memerlukan beberapa menit."
        Install-Model $baseModel
    }
    Show-SetupStatus "Menyiapkan $selectedModel..."
    $modelFile = Join-Path $PSScriptRoot 'Central.Modelfile'
    (Get-Content -LiteralPath (Join-Path $PSScriptRoot 'Modelfile') -Raw).Replace('FROM qwen3.5:4b', "FROM $baseModel") |
        Set-Content -LiteralPath $modelFile -Encoding ASCII
    & $ollama create $selectedModel -f $modelFile
    if ($LASTEXITCODE -ne 0) { throw 'Gagal menyiapkan varian model Central.' }
}

Show-SetupStatus "Model $selectedModel siap. Menyelesaikan pemasangan..."
Set-Content -LiteralPath (Join-Path $PSScriptRoot 'selected-model.txt') -Value $selectedModel -Encoding ASCII
