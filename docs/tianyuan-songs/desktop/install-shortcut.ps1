#Requires -Version 5.1
# Create desktop shortcut for Tianyuan songs desktop app.
# Saved as UTF-8 with BOM so Windows PowerShell 5.1 can read Traditional Chinese.
$ErrorActionPreference = 'Stop'
$Url = 'https://copyshae.github.io/-/tianyuan-songs/desktop/'
$desk = [Environment]::GetFolderPath('Desktop')
$utf8Bom = New-Object System.Text.UTF8Encoding $true
$nl = [Environment]::NewLine

function Find-Browser {
  $candidates = @(
    (Join-Path ${env:ProgramFiles(x86)} 'Microsoft\Edge\Application\msedge.exe'),
    (Join-Path $env:ProgramFiles 'Microsoft\Edge\Application\msedge.exe'),
    (Join-Path $env:ProgramFiles 'Google\Chrome\Application\chrome.exe'),
    (Join-Path ${env:ProgramFiles(x86)} 'Google\Chrome\Application\chrome.exe')
  )
  foreach ($path in $candidates) {
    if ($path -and (Test-Path -LiteralPath $path)) { return $path }
  }
  return $null
}

$browser = Find-Browser
$shell = New-Object -ComObject WScript.Shell
$lnkPath = Join-Path $desk '天圓文化歌曲.lnk'
$lnk = $shell.CreateShortcut($lnkPath)
if ($browser) {
  $lnk.TargetPath = $browser
  $lnk.Arguments = "--app=$Url --window-size=1280,840 --new-window"
  $lnk.WindowStyle = 1
} else {
  $lnk.TargetPath = $Url
}
$lnk.WorkingDirectory = $desk
$lnk.Description = '天圓文化歌曲電腦視窗版'
$lnk.Save()

$urlFile = Join-Path $desk '天圓文化歌曲.url'
$urlBody = '[InternetShortcut]' + $nl + 'URL=' + $Url + $nl
[System.IO.File]::WriteAllText($urlFile, $urlBody, $utf8Bom)

Write-Host '已建立桌面捷徑：'
Write-Host ('  ' + $lnkPath)
Write-Host ('  ' + $urlFile)
Write-Host ('正式網址：' + $Url)
Write-Host '雙擊「天圓文化歌曲」即可用獨立視窗開啟。'
