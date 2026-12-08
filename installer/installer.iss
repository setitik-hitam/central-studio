#define AppName "Central Studio"
[Setup]
AppId=CentralStudio.Desktop
AppName={#AppName}
AppVersion=1.0.15
AppPublisher=Central Computer
LicenseFile=privacy-id.txt
DefaultDirName={localappdata}\Central Studio\App
DefaultGroupName={#AppName}
PrivilegesRequired=lowest
ArchitecturesAllowed=x64compatible
ArchitecturesInstallIn64BitMode=x64compatible
MinVersion=10.0
OutputDir=..
OutputBaseFilename=Central-Studio-Setup
SetupIconFile=app\Central.ico
UninstallDisplayIcon={app}\Central.ico
WizardStyle=modern
Compression=lzma2
SolidCompression=yes
CloseApplications=no
DisableDirPage=yes
DisableProgramGroupPage=yes

[Messages]
WizardLicense=Kebijakan Privasi dan Persetujuan
LicenseLabel=Baca kebijakan privasi, fungsi dan batasan AI, serta rincian pemasangan.
LicenseLabel3=Pilih persetujuan untuk melanjutkan pemasangan Central Studio.
LicenseAccepted=Saya setuju dan ingin memasang
LicenseNotAccepted=Saya tidak setuju
WelcomeLabel2=Panduan ini akan memasang Central Studio. Pemasangan pertama membutuhkan internet, Microsoft Edge, dan WinGet jika Node.js atau Ollama belum tersedia. Ukuran unduhan ditampilkan saat memilih model AI.
PreparingDesc=Menyiapkan Node.js, Ollama, Hermes Agent, dan model AI. Tunggu sampai proses ini selesai.
FinishedLabelNoIcons=Central Studio sudah terpasang. Kamu dapat membukanya dari menu Start.

[Files]
Source: "..\version.json"; DestDir: "{app}"; Flags: ignoreversion
Source: "..\patch-manifest.json"; DestDir: "{app}"; Flags: ignoreversion
Source: "{tmp}\selected-model.txt"; DestDir: "{app}"; Flags: external ignoreversion
Source: "privacy-id.txt"; DestDir: "{app}"; DestName: "Kebijakan Privasi.txt"
Source: "setup.ps1"; DestDir: "{tmp}"; Flags: dontcopy
Source: "config.yaml"; DestDir: "{tmp}"; Flags: dontcopy
Source: "SOUL.md"; DestDir: "{tmp}"; Flags: dontcopy
Source: "Modelfile"; DestDir: "{tmp}"; Flags: dontcopy
Source: "app\*"; DestDir: "{tmp}\app"; Flags: dontcopy
Source: "app\*"; DestDir: "{app}"
Source: "stop-server.ps1"; DestDir: "{app}"

[Tasks]
Name: desktopicon; Description: "Buat pintasan di desktop"

[Icons]
Name: "{group}\Central Studio"; Filename: "{sys}\wscript.exe"; Parameters: """{app}\Buka Central Studio.vbs"""; WorkingDir: "{app}"; IconFilename: "{app}\Central.ico"; AppUserModelID: "CentralComputer.CentralStudio"
Name: "{userdesktop}\Central Studio"; Filename: "{sys}\wscript.exe"; Parameters: """{app}\Buka Central Studio.vbs"""; WorkingDir: "{app}"; IconFilename: "{app}\Central.ico"; AppUserModelID: "CentralComputer.CentralStudio"; Tasks: desktopicon

[Run]
Filename: "{sys}\wscript.exe"; Parameters: """{app}\Buka Central Studio.vbs"""; WorkingDir: "{app}"; Description: "Buka Central Studio"; Flags: postinstall nowait skipifsilent

[UninstallRun]
Filename: "{sys}\WindowsPowerShell\v1.0\powershell.exe"; Parameters: "-NoProfile -ExecutionPolicy Bypass -File ""{app}\stop-server.ps1"" -AppPath ""{app}"""; Flags: runhidden; RunOnceId: StopCentralStudio

[UninstallDelete]
Type: filesandordirs; Name: "{app}\updates"
Type: files; Name: "{app}\active-update.txt"
Type: files; Name: "{app}\active-update.next"

[Code]
var
  ModelPage: TInputOptionWizardPage;
  DependencyStatus: TNewStaticText;

procedure InitializeWizard;
var
  InstalledModel: AnsiString;
begin
  DependencyStatus := TNewStaticText.Create(WizardForm);
  DependencyStatus.Parent := WizardForm.PreparingPage;
  DependencyStatus.SetBounds(ScaleX(12), ScaleY(24),
    WizardForm.PreparingPage.ClientWidth - ScaleX(24), ScaleY(56));
  DependencyStatus.AutoSize := False;
  DependencyStatus.WordWrap := True;
  DependencyStatus.Font.Style := [fsBold];
  DependencyStatus.Caption := 'Memulai penyiapan Central Studio...';
  ModelPage := CreateInputOptionPage(wpLicense, 'Pilih model AI',
    'Pilih satu model untuk mode Cepat dan Kerja.',
    'Ukuran berikut adalah perkiraan unduhan model. Model yang sudah tersedia di Ollama akan digunakan kembali. Model lebih besar umumnya membutuhkan lebih banyak RAM.',
    True, False);
  ModelPage.Add('Ringan - Qwen3.5 2B (2,7-3,1 GB)');
  ModelPage.Add('Sedang - Qwen3.5 4B (3,3-4,0 GB)');
  ModelPage.Add('Besar - Qwen3.5 9B (6,6-7,6 GB)');
  ModelPage.SelectedValueIndex := 1;
  if LoadStringFromFile(ExpandConstant('{localappdata}\Central Studio\App\selected-model.txt'), InstalledModel) then begin
    if ((Trim(String(InstalledModel)) = 'qwen3.5:2b') or (Trim(String(InstalledModel)) = 'qwen3.5-central:2b')) then ModelPage.SelectedValueIndex := 0;
    if ((Trim(String(InstalledModel)) = 'qwen3.5:9b') or (Trim(String(InstalledModel)) = 'qwen3.5-central:9b')) then ModelPage.SelectedValueIndex := 2;
  end;
end;

function SelectedModel: String;
begin
  if WizardSilent then
    Result := Lowercase(ExpandConstant('{param:MODEL|4b}'))
  else
    case ModelPage.SelectedValueIndex of
      0: Result := '2b';
      2: Result := '9b';
    else
      Result := '4b';
    end;
end;

function UpdateReadyMemo(Space, NewLine, MemoUserInfoInfo, MemoDirInfo,
  MemoTypeInfo, MemoComponentsInfo, MemoGroupInfo, MemoTasksInfo: String): String;
begin
  Result := 'Model AI:' + NewLine + Space +
    ModelPage.CheckListBox.Items[ModelPage.SelectedValueIndex];
  if MemoTasksInfo <> '' then
    Result := Result + NewLine + NewLine + MemoTasksInfo;
end;
procedure ShowDependencyProgress(const Line: String; const Error, FirstLine: Boolean);
var
  Status: String;
begin
  if Pos('CENTRAL_PROGRESS: ', Line) = 1 then begin
    Status := Copy(Line, Length('CENTRAL_PROGRESS: ') + 1, Length(Line));
    Log(Status);
    DependencyStatus.Caption := Status;
    DependencyStatus.Update;
  end else if Error then
    Log(Line);
end;

function PrepareToInstall(var NeedsRestart: Boolean): String;
var
  ExitCode: Integer;
  AppPath: String;
  Model: String;
begin
  Result := '';
  if WizardSilent and (CompareText(ExpandConstant('{param:ACCEPTPRIVACY|no}'), 'yes') <> 0) then begin
    Result := 'Pemasangan senyap memerlukan persetujuan eksplisit: /ACCEPTPRIVACY=yes.';
    Exit;
  end;
  Model := SelectedModel;
  if (Model <> '2b') and (Model <> '4b') and (Model <> '9b') then begin
    Result := 'Pilihan model harus 2b, 4b, atau 9b.';
    Exit;
  end;
  ExtractTemporaryFiles('{tmp}\*');
  if not ExecAndLogOutput(ExpandConstant('{sys}\WindowsPowerShell\v1.0\powershell.exe'),
    '-NoProfile -ExecutionPolicy Bypass -File "' + ExpandConstant('{tmp}\setup.ps1') + '" -ModelSize ' + Model,
    ExpandConstant('{tmp}'), SW_SHOWNORMAL, ewWaitUntilTerminated, ExitCode, @ShowDependencyProgress) then
    Result := 'Windows PowerShell gagal dijalankan.'
  else if ExitCode <> 0 then
    Result := 'Dependensi Central Studio gagal disiapkan. Periksa koneksi internet, ruang disk, dan ketersediaan Microsoft Edge serta WinGet, lalu coba lagi.'
  else begin
    AppPath := ExpandConstant('{app}');
    if FileExists(AppPath + '\stop-server.ps1') then
      Exec(ExpandConstant('{sys}\WindowsPowerShell\v1.0\powershell.exe'),
        '-NoProfile -ExecutionPolicy Bypass -File "' + AppPath + '\stop-server.ps1" -AppPath "' + AppPath + '"',
        AppPath, SW_HIDE, ewWaitUntilTerminated, ExitCode);
  end;
end;
