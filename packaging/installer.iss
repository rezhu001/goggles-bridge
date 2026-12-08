; Inno Setup script for the Goggles Bridge installer. packaging/build_windows.py passes /DVersion
#define Name "Goggles Bridge"
#define Edition "Goggles Bridge (zh-CN)"
#ifndef Version
  #define Version "0.0.0"
#endif

[Setup]
AppId={{99EB76AE-6E2A-4E75-8E26-6A49497BBB14}
AppName={#Edition}
AppVersion={#Version}
AppPublisher=Goggles Bridge contributors
AppPublisherURL=https://github.com/rezhu001/goggles-bridge
; installs for the current user, so no administrator prompt
PrivilegesRequired=lowest
DefaultDirName={localappdata}\Programs\{#Edition}
DefaultGroupName={#Edition}
DisableProgramGroupPage=yes
LicenseFile=..\LICENSE
OutputDir=..\dist
OutputBaseFilename=GogglesBridge-{#Version}-Setup
SetupIconFile=goggles-bridge.ico
UninstallDisplayIcon={app}\{#Name}.exe
WizardStyle=modern
Compression=lzma2
SolidCompression=yes
ArchitecturesAllowed=x64compatible
ArchitecturesInstallIn64BitMode=x64compatible

[Languages]
#if FileExists(AddBackslash(CompilerPath) + "Languages\ChineseSimplified.isl")
Name: "zhcn"; MessagesFile: "compiler:Languages\ChineseSimplified.isl"
#endif
Name: "english"; MessagesFile: "compiler:Default.isl"

[Tasks]
Name: "desktopicon"; Description: "{cm:CreateDesktopIcon}"; Flags: unchecked

[Files]
Source: "..\dist\{#Name}\*"; DestDir: "{app}"; Flags: recursesubdirs ignoreversion

[Icons]
Name: "{group}\{#Edition}"; Filename: "{app}\{#Name}.exe"
Name: "{autodesktop}\{#Edition}"; Filename: "{app}\{#Name}.exe"; Tasks: desktopicon

[Run]
Filename: "{app}\{#Name}.exe"; Description: "{cm:LaunchProgram,{#Name}}"; Flags: nowait postinstall skipifsilent
; an update started from the app installs silently, so reopen the app afterward
Filename: "{app}\{#Name}.exe"; Flags: nowait; Check: WizardSilent
