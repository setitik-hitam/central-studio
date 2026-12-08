param([Parameter(Mandatory)][string]$AppPath)
$appDirectory = [regex]::Escape($AppPath.TrimEnd('\'))
$entryPattern = $appDirectory + '\\(?:updates\\\d{1,5}\.\d{1,5}\.\d{1,5}\\)?server\.mjs'
foreach ($process in Get-CimInstance Win32_Process -Filter "Name = 'node.exe'") {
    if ($process.CommandLine -and $process.CommandLine -match ('(?i)(?:^|\s)(?:"' + $entryPattern + '"|' + $entryPattern + ')(?:\s|$)')) {
        Stop-Process -Id $process.ProcessId -ErrorAction SilentlyContinue
    }
}
