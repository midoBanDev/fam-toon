$ErrorActionPreference = 'Stop'
$projectRoot = Split-Path (Split-Path $PSScriptRoot)
$toolDir = Join-Path $projectRoot '.famtoon-tools'
$exe = Join-Path $toolDir 'Rhubarb-Lip-Sync-1.14.0-Windows/rhubarb.exe'
if (Test-Path -LiteralPath $exe) { & $exe --version; exit $LASTEXITCODE }
New-Item -Path $toolDir -ItemType Directory -Force | Out-Null
$archive = Join-Path $toolDir 'Rhubarb-Lip-Sync-1.14.0-Windows.zip'
Invoke-WebRequest -UseBasicParsing -Uri 'https://github.com/DanielSWolf/rhubarb-lip-sync/releases/download/v1.14.0/Rhubarb-Lip-Sync-1.14.0-Windows.zip' -OutFile $archive
if ((Get-FileHash -Algorithm SHA256 -LiteralPath $archive).Hash -ne '62FA416A8D5E382A3828EE4BEF358CE520D0B4CABDEAEA75A7AC266D098D1FE3') { throw 'Unexpected Rhubarb archive hash.' }
Expand-Archive -LiteralPath $archive -DestinationPath $toolDir -Force
& $exe --version
exit $LASTEXITCODE
