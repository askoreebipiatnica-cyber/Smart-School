Set fso = CreateObject("Scripting.FileSystemObject")
Set shell = CreateObject("WScript.Shell")
dir = fso.GetParentFolderName(WScript.ScriptFullName)
htmlFile = dir & "\umnaya-shkola.html"
encodedPath = Replace(htmlFile, "\", "/")
encodedPath = Replace(encodedPath, "%", "%25")
encodedPath = Replace(encodedPath, "#", "%23")
encodedPath = Replace(encodedPath, " ", "%20")
fileUrl = "file:///" & encodedPath

candidates = Array( _
  shell.ExpandEnvironmentStrings("%ProgramFiles(x86)%\Microsoft\Edge\Application\msedge.exe"), _
  shell.ExpandEnvironmentStrings("%ProgramFiles%\Microsoft\Edge\Application\msedge.exe"), _
  shell.ExpandEnvironmentStrings("%ProgramFiles%\Google\Chrome\Application\chrome.exe"), _
  shell.ExpandEnvironmentStrings("%ProgramFiles(x86)%\Google\Chrome\Application\chrome.exe"), _
  shell.ExpandEnvironmentStrings("%LocalAppData%\Google\Chrome\Application\chrome.exe") _
)

launched = False
For Each exe In candidates
  If fso.FileExists(exe) Then
    shell.Run """" & exe & """ --app=""" & fileUrl & """", 1, False
    launched = True
    Exit For
  End If
Next

If Not launched Then
  shell.Run """" & htmlFile & """", 1, False
End If
