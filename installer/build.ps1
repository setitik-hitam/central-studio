param(
    [string]$Compiler = (Join-Path $env:LOCALAPPDATA 'Programs\Inno Setup 6\ISCC.exe')
)
$ErrorActionPreference = 'Stop'
& node.exe (Join-Path $PSScriptRoot 'build-manifest.mjs')
if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }
$csc = Join-Path $env:WINDIR 'Microsoft.NET\Framework64\v4.0.30319\csc.exe'
$output = Join-Path $PSScriptRoot 'app\CentralTaskbar.exe'
$source = Join-Path $PSScriptRoot 'Taskbar.cs'
& $csc /nologo /target:winexe /platform:x64 /optimize+ /reference:System.Management.dll "/out:$output" $source
if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }
& $Compiler (Join-Path $PSScriptRoot 'installer.iss')
exit $LASTEXITCODE
