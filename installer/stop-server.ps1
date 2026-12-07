param([Parameter(Mandatory)][string]$AppPath)
$entry = Join-Path $AppPath 'server.mjs'
foreach ($process in Get-CimInstance Win32_Process -Filter "Name = 'node.exe'") {
    if ($process.CommandLine -and $process.CommandLine -match ('(?i)(?:^|\s)(?:"' + [regex]::Escape($entry) + '"|' + [regex]::Escape($entry) + ')(?:\s|$)')) {
        Stop-Process -Id $process.ProcessId -ErrorAction SilentlyContinue
    }
}
