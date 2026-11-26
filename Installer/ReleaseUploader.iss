; Release Uploader - wizard installer for the latest Glass Edition build (1.0.0)
; Build with: "C:\Users\2011\AppData\Local\Programs\Inno Setup 7\ISCC.exe" ReleaseUploader.iss

#define AppName "Release Uploader"
#define AppVersion "1.0.0"
#define AppExe "GithubReleaseUploader.exe"

[Setup]
AppId=Release Uploader
AppName={#AppName}
AppVersion={#AppVersion}
AppVerName={#AppName} {#AppVersion}
AppPublisher=Release Uploader
AppPublisherURL=https://github.com/
DefaultDirName={autopf}\GithubReleaseUploader
DefaultGroupName={#AppName}
OutputDir=Output
OutputBaseFilename=ReleaseUploader-{#AppVersion}-Setup
SetupIconFile=..\GithubReleaseUploader-GlassEdition\Icons\GitHub Release Uploader Logo.ico
UninstallDisplayIcon={app}\{#AppExe}
UninstallDisplayName={#AppName} {#AppVersion}
Compression=lzma2/max
SolidCompression=yes
PrivilegesRequired=admin
ArchitecturesAllowed=x64compatible
ArchitecturesInstallIn64BitMode=x64compatible
WizardStyle=modern
DisableProgramGroupPage=no
ChangesEnvironment=no
CloseApplications=yes
RestartApplications=no
VersionInfoVersion={#AppVersion}.0
VersionInfoCompany=Release Uploader
VersionInfoDescription={#AppName} installer
VersionInfoProductName={#AppName}
VersionInfoProductVersion={#AppVersion}.0

[Languages]
Name: "en"; MessagesFile: "compiler:Default.isl"

[Tasks]
Name: "desktopicon"; Description: "{cm:CreateDesktopIcon}"; GroupDescription: "{cm:AdditionalIcons}"; Flags: unchecked

[Files]
Source: "..\GithubReleaseUploader-GlassEdition\*"; DestDir: "{app}"; Flags: ignoreversion recursesubdirs createallsubdirs

[Icons]
Name: "{autoprograms}\{#AppName}"; Filename: "{app}\{#AppExe}"; IconFilename: "{app}\Icons\GitHub Release Uploader Logo.ico"
Name: "{autodesktop}\{#AppName}"; Filename: "{app}\{#AppExe}"; IconFilename: "{app}\Icons\GitHub Release Uploader Logo.ico"; Tasks: desktopicon

[Run]
Filename: "{app}\{#AppExe}"; Description: "{cm:LaunchProgram,{#AppName}}"; Flags: nowait postinstall skipifsilent unchecked

[Code]
{ Support: run the setup exe with --uninstall as administrator to remove the app. }
procedure TryUninstall;
var
  UninstallString, UninstallExe: String;
  ResultCode: Integer;
begin
  if RegQueryStringValue(HKLM, 'Software\Microsoft\Windows\CurrentVersion\Uninstall\Release Uploader_is1', 'UninstallString', UninstallString) then
  begin
    UninstallExe := RemoveQuotes(UninstallString);
    if FileExists(UninstallExe) then
      Exec(UninstallExe, '/VERYSILENT /SUPPRESSMSGBOXES /NORESTART', '', SW_SHOW, ewWaitUntilTerminated, ResultCode);
  end;
end;

function InitializeSetup: Boolean;
var
  I: Integer;
begin
  Result := True;
  for I := 1 to ParamCount do
  begin
    if Lowercase(ParamStr(I)) = '--uninstall' then
    begin
      TryUninstall;
      Result := False;
      Exit;
    end;
  end;
end;
