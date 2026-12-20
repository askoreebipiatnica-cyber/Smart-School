; Inno Setup 6 script for «Умная Школа» (Windows 10 / 11 offline Setup.exe)
; Compiles a single native Windows installer with Owl icon, Desktop & Start Menu shortcuts,
; chromeless app-window launch, and clean Add/Remove Programs uninstaller.

#define MyAppName "Умная Школа"
#define MyAppVersion "2.1.6"
#define MyAppPublisher "Умная Школа"
#define MyAppExeName "launch.vbs"

[Setup]
AppId={{8E9A3F4B-7D14-4C93-A1E2-6F9C5B1204A1}
AppName={#MyAppName}
AppVersion={#MyAppVersion}
AppPublisher={#MyAppPublisher}
DefaultDirName={autopf}\UmnayaShkola
DefaultGroupName={#MyAppName}
PrivilegesRequired=lowest
PrivilegesRequiredOverridesAllowed=dialog
OutputDir=..\..\dist-installers
OutputBaseFilename=UmnayaShkola-Windows-Setup
SetupIconFile=..\..\public\umnaya-shkola.ico
UninstallDisplayIcon={app}\umnaya-shkola.ico
Compression=lzma2/ultra64
SolidCompression=yes
WizardStyle=modern
DisableProgramGroupPage=yes

[Languages]
Name: "russian"; MessagesFile: "compiler:Languages\Russian.isl"

[Tasks]
Name: "desktopicon"; Description: "Создать ярлык «Умная Школа» на Рабочем столе"; GroupDescription: "Ярлыки:"

[Files]
Source: "..\..\dist-installers\offline\umnaya-shkola.html"; DestDir: "{app}"; Flags: ignoreversion
Source: "..\..\public\umnaya-shkola.ico"; DestDir: "{app}"; Flags: ignoreversion
Source: "launch.vbs"; DestDir: "{app}"; Flags: ignoreversion

[Icons]
Name: "{group}\{#MyAppName}"; Filename: "{sys}\wscript.exe"; Parameters: """{app}\{#MyAppExeName}"""; WorkingDir: "{app}"; IconFilename: "{app}\umnaya-shkola.ico"
Name: "{group}\Удалить {#MyAppName}"; Filename: "{uninstallexe}"
Name: "{autodesktop}\{#MyAppName}"; Filename: "{sys}\wscript.exe"; Parameters: """{app}\{#MyAppExeName}"""; WorkingDir: "{app}"; IconFilename: "{app}\umnaya-shkola.ico"; Tasks: desktopicon

[Run]
Filename: "{sys}\wscript.exe"; Parameters: """{app}\{#MyAppExeName}"""; Description: "Запустить «Умная Школа»"; Flags: nowait postinstall skipifsilent
