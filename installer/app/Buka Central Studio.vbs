Option Explicit
Dim shell, fs, base, app, node, exitCode
Set shell = CreateObject("WScript.Shell")
Set fs = CreateObject("Scripting.FileSystemObject")
base = fs.GetParentFolderName(WScript.ScriptFullName)
app = fs.BuildPath(base, "desktop.mjs")
node = shell.ExpandEnvironmentStrings("%ProgramFiles%") & "\nodejs\node.exe"
If Not fs.FileExists(node) Then node = "node.exe"
If shell.Environment("PROCESS")("HERMES_STUDIO_WORKSPACE") = "" Then
  shell.Environment("PROCESS")("HERMES_STUDIO_WORKSPACE") = shell.SpecialFolders("MyDocuments")
End If
exitCode = shell.Run(Quote(node) & " " & Quote(app), 0, True)
If exitCode <> 0 Then MsgBox "Central Studio gagal dibuka.", vbExclamation, "Central Studio"

Function Quote(value)
  Quote = Chr(34) & value & Chr(34)
End Function
