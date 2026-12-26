Set sh = CreateObject("WScript.Shell")
url = "https://copyshae.github.io/-/tianyuan-songs/desktop/"
edge = sh.ExpandEnvironmentStrings("%ProgramFiles(x86)%\Microsoft\Edge\Application\msedge.exe")
If Not CreateObject("Scripting.FileSystemObject").FileExists(edge) Then
  edge = sh.ExpandEnvironmentStrings("%ProgramFiles%\Microsoft\Edge\Application\msedge.exe")
End If
If CreateObject("Scripting.FileSystemObject").FileExists(edge) Then
  sh.Run """" & edge & """ --app=" & url & " --window-size=1280,840 --new-window", 1, False
  WScript.Quit
End If
chrome = sh.ExpandEnvironmentStrings("%ProgramFiles%\Google\Chrome\Application\chrome.exe")
If Not CreateObject("Scripting.FileSystemObject").FileExists(chrome) Then
  chrome = sh.ExpandEnvironmentStrings("%ProgramFiles(x86)%\Google\Chrome\Application\chrome.exe")
End If
If CreateObject("Scripting.FileSystemObject").FileExists(chrome) Then
  sh.Run """" & chrome & """ --app=" & url & " --window-size=1280,840 --new-window", 1, False
  WScript.Quit
End If
sh.Run url, 1, False
