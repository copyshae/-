#Requires -Version 5.1
# Install Tianyuan songs desktop shortcut.
$ErrorActionPreference = 'Stop'
$here = Split-Path -Parent $MyInvocation.MyCommand.Path
$local = Join-Path $here '..\docs\tianyuan-songs\desktop\install-shortcut.ps1'
if (Test-Path -LiteralPath $local) {
  & $local
  exit $LASTEXITCODE
}
$tmp = Join-Path $env:TEMP 'install-tianyuan-songs-shortcut.ps1'
Invoke-WebRequest -Uri 'https://copyshae.github.io/-/tianyuan-songs/desktop/install-shortcut.ps1' -OutFile $tmp -UseBasicParsing
powershell -NoProfile -ExecutionPolicy Bypass -File $tmp
