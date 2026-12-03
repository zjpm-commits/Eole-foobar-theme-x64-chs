; ============================================================
; Eole 主题 x64 中文本地化版 —— Inno Setup 安装脚本
; 安装模式用一个勾选项切换（勾与不勾天然互斥）：
;   勾选 → 标准安装：配置写入 %APPDATA%\foobar2000-v2（程序目录下没有 profile）
;   不勾 → 便携安装：配置写入 <foobar2000 目录>\profile，主题放 <同目录>\themes
; ============================================================

#define MyAppName "Eole 主题 x64 中文本地化版"
#define MyAppVersion "1.2.3b25chs"
#define MyAppPublisher "Eole-foobar-theme-x64-chs"
#define MyAppURL "https://github.com/Ottodix/Eole-foobar-theme"
#define Src "C:\Users\Administrator\Documents\GitHub\Eole-foobar-theme-x64-chs"

; 安装模式勾选项文案（[Code] 里预勾选时按这段文字定位任务）
#define MESS_STD  "标准安装（勾选＝配置写入 AppData\foobar2000-v2，不勾＝写入程序目录下 profile）"

; 视频模式由 foo_ui_webview2 的 WebView2 面板承担，不再打包 foo_mpv

[Setup]
AppId={{8E1F4A52-6B0D-4E6E-9A3B-E01E00000001}
AppName={#MyAppName}
AppVersion={#MyAppVersion}
AppVerName={#MyAppName} {#MyAppVersion}
AppPublisher={#MyAppPublisher}
AppPublisherURL={#MyAppURL}
DefaultDirName={code:GetDefaultFb2kRoot}
UsePreviousAppDir=yes
AppendDefaultDirName=no
DirExistsWarning=no
DisableProgramGroupPage=yes
OutputDir=release
OutputBaseFilename=Eole_x64_v{#MyAppVersion}_setup
SetupIconFile={#Src}\assets\setup.ico
UninstallIconFile={#Src}\assets\setup.ico
Compression=lzma2/max
SolidCompression=yes
ArchitecturesInstallIn64BitMode=x64compatible
WizardStyle=modern
PrivilegesRequired=admin
Uninstallable=yes
CreateUninstallRegKey=no

[Languages]
Name: "chinesesimp"; MessagesFile: "compiler:Languages\ChineseSimplified.isl"

[Types]
Name: "full"; Description: "完整安装（全部组件）"
Name: "custom"; Description: "自定义安装（自行勾选组件）"; Flags: iscustom

[Tasks]
; 安装模式：只有一个勾选项，勾＝标准安装、不勾＝便携安装，不存在“两个都勾”
Name: "stdmode"; Description: {#MESS_STD}; GroupDescription: "安装模式："; Flags: unchecked
; 附加选项（默认都不勾）
Name: "ignoreother"; Description: "允许在另一个 foobar2000 运行时安装（仅当目标目录与运行中的程序不同时生效）"; GroupDescription: "附加选项："; Flags: unchecked
Name: "openfolder"; Description: "安装完成后打开配置所在文件夹"; GroupDescription: "附加选项："; Flags: unchecked
Name: "launchfb";   Description: "安装完成后启动 foobar2000";       GroupDescription: "附加选项："; Flags: unchecked

[Components]
Name: "theme";        Description: "Eole 主题核心（必需，脚本 / 图片 / 样式）"; Types: full custom; Flags: fixed
Name: "fontsfluent";  Description: "Segoe Fluent Icons（默认勾选；Win11 一般已自带，已装则自动跳过）"; Types: full custom
Name: "lxbox";        Description: "Lxbox 洛雪音源脚本（必需）"; Types: full custom; Flags: fixed
Name: "eolesettings"; Description: "eole-settings 个人配置面板"; Types: full custom
Name: "jsplitter";    Description: "foo_uie_jsplitter 组件（必装插件）"; Types: full custom
Name: "eslyric";      Description: "foo_uie_eslyric 组件（歌词）"; Types: full custom
Name: "webview2";     Description: "foo_ui_webview2 组件（视频模式，替代 foo_mpv）"; Types: full custom
Name: "playcount";    Description: "foo_playcount 组件（播放统计）"; Types: full custom
Name: "yttm";         Description: "yttm 个人面板配置"; Types: full custom
Name: "cfg";          Description: "组件配置文件（configuration\*.cfg，会覆盖现有组件设置）"; Types: full custom

[Files]
; ---- 主题核心 ----
; DestDir 全部走 {code:GetProfileRoot} / {code:GetThemesRoot}，标准安装自动落到 AppData。
Source: "{#Src}\Eole\*"; DestDir: "{code:GetProfileRoot}\Eole"; Components: theme; Flags: recursesubdirs ignoreversion
; install.json 是运行时状态（node 路径 / 端口 / key），装了会带出别人机器的绝对路径，
; 首次运行由 main.js 自己生成；data / logs 同样是运行时数据，不进安装包。
Source: "{#Src}\Lxbox\*"; DestDir: "{code:GetProfileRoot}\Lxbox"; Components: lxbox; Flags: recursesubdirs ignoreversion; Excludes: "online\install.json,online\data\*,online\logs\*"

; ---- 个人配置 ----
Source: "{#Src}\assets\eole-settings\*"; DestDir: "{code:GetProfileRoot}\Eole\eole-settings"; Components: eolesettings; Flags: recursesubdirs ignoreversion
Source: "{#Src}\assets\yttm\*"; DestDir: "{code:GetProfileRoot}\yttm"; Components: yttm; Flags: recursesubdirs ignoreversion

; ---- 用户组件（五个独立勾选项）----
Source: "{#Src}\user-components-x64\foo_uie_jsplitter\*"; DestDir: "{code:GetProfileRoot}\user-components-x64\foo_uie_jsplitter"; Components: jsplitter; Flags: recursesubdirs ignoreversion
Source: "{#Src}\user-components-x64\foo_uie_eslyric\*"; DestDir: "{code:GetProfileRoot}\user-components-x64\foo_uie_eslyric"; Components: eslyric; Flags: recursesubdirs ignoreversion
Source: "{#Src}\user-components-x64\foo_ui_webview2\*"; DestDir: "{code:GetProfileRoot}\user-components-x64\foo_ui_webview2"; Components: webview2; Flags: recursesubdirs ignoreversion
Source: "{#Src}\user-components-x64\foo_playcount\*"; DestDir: "{code:GetProfileRoot}\user-components-x64\foo_playcount"; Components: playcount; Flags: recursesubdirs ignoreversion

; ---- 视频模板 ----
; assets\webview-ui\video\index.html 落到 profile\webview-ui\video。
; 模板必须在 webview-ui 下，页面才走受信虚拟主机 https://foo-ui-webview2.local/，
; media.getStreamUrl 才可用；面板按模板名 "video" 加载它。
Source: "{#Src}\assets\webview-ui\*"; DestDir: "{code:GetProfileRoot}\webview-ui"; Components: webview2; Flags: recursesubdirs ignoreversion

; ---- 其他配置 ----
Source: "{#Src}\assets\configuration\*"; DestDir: "{code:GetProfileRoot}\configuration"; Components: cfg; Flags: ignoreversion

; ---- 附带配置与主题文件（始终安装）----
Source: "{#Src}\assets\payload\config.sqlite"; DestDir: "{code:GetProfileRoot}"; Flags: ignoreversion
Source: "{#Src}\assets\payload\theme.fth"; DestDir: "{code:GetProfileRoot}"; Flags: ignoreversion
Source: "{#Src}\assets\payload\DUI_Eole_x64.fth"; DestDir: "{code:GetThemesRoot}"; Flags: ignoreversion

; ---- 字体（默认勾选，系统级安装，需要管理员）----
; Remix Icon 已不再使用（浮层按钮改为系统字符与文字），只剩 Segoe Fluent Icons 供 Win10 缺字时补位，默认勾选。
; 释放到 C:\Windows\Fonts（{commonfonts}）。Check 先查是否已装（注册值或任一常见路径），
; 已装则整条跳过——不复制、不覆盖、不注册，避免同一族名出现两份。
; uninsneveruninstall：卸载时保留字体文件和注册值，字体继续可用。
; FontInstall 让 Setup 在本次会话内注册字体，[Registry] 负责持久化。
Source: "{#Src}\assets\fonts\Segoe Fluent Icons.ttf"; DestDir: "{commonfonts}"; Components: fontsfluent; Check: NeedFontFluent; Flags: ignoreversion uninsneveruninstall; FontInstall: "Segoe Fluent Icons"

[Registry]
; 字体注册（HKLM；[Registry] 默认卸载不删除安装创建的值，故不写任何 uninsdelete* 标志）
; 已设 ArchitecturesInstallIn64BitMode=x64compatible，64 位安装模式下默认写入注册表 64 位视图
; Check 与 [Files] 同源，已装则跳过，避免写入指向不存在文件的路径
Root: HKLM; Subkey: "Software\Microsoft\Windows NT\CurrentVersion\Fonts"; ValueType: string; ValueName: "Segoe Fluent Icons (TrueType)"; ValueData: "{commonfonts}\Segoe Fluent Icons.ttf"; Components: fontsfluent; Check: NeedFontFluent

[Messages]
SelectDirDesc=选择 foobar2000 程序目录
SelectDirLabel3=请选择 foobar2000.exe 所在的目录。“便携安装”会把主题释放到该目录下的 profile；“标准安装”则释放到当前用户 AppData 下的 foobar2000-v2（与所选目录无关）。
SelectDirBrowseLabel=请确认下面的目录是 foobar2000 的根目录（即 foobar2000.exe 所在目录），然后点击“下一步”。

[Code]

const
  TaskStdCaption  = '{#MESS_STD}';

var
  ModeApplied: Boolean;

function AddFontResourceW(lpFilename: String): Integer;
  external 'AddFontResourceW@gdi32.dll stdcall';

function FontValueExists(ValueName: String): Boolean;
var
  S: String;
begin
  Result := RegQueryStringValue(HKLM, 'SOFTWARE\Microsoft\Windows NT\CurrentVersion\Fonts', ValueName, S)
         or RegQueryStringValue(HKCU, 'Software\Microsoft\Windows NT\CurrentVersion\Fonts', ValueName, S);
end;

function NeedFontFluent: Boolean;
begin
  Result := not (
    FontValueExists('Segoe Fluent Icons (TrueType)') or
    FileExists(ExpandConstant('{commonfonts}\SegoeIcons.ttf')) or
    FileExists(ExpandConstant('{commonfonts}\Segoe Fluent Icons.ttf'))
  );
end;

procedure RegisterBundledFonts;
var
  F: String;
begin
  if WizardIsComponentSelected('fontsfluent') then
  begin
    F := ExpandConstant('{commonfonts}\Segoe Fluent Icons.ttf');
    if FileExists(F) then AddFontResourceW(F);
  end;
end;

function GetDefaultFb2kRoot(Param: string): string;
begin
  if DirExists(ExpandConstant('{pf}\foobar2000')) then
    Result := ExpandConstant('{pf}\foobar2000')
  else if DirExists('D:\foobar2k\foobar2000') then
    Result := 'D:\foobar2k\foobar2000'
  else
    Result := ExpandConstant('{userdocs}\foobar2000');
end;

// ---- 安装模式：勾选＝标准安装，不勾＝便携安装 ----
// 标准：用户 AppData 下的 foobar2000-v2；便携：所选目录下的 profile（主题在同级 themes）。
// 进入“选择任务”页时按目录实际情况预判一次，之后完全以用户勾选为准。

function PortableModeDetected(Root: String): Boolean;
begin
  Result := DirExists(AddBackslash(Root) + 'portable')
         or FileExists(AddBackslash(Root) + 'portable')
         or DirExists(AddBackslash(Root) + 'profile');
end;

function IsStandardInstall: Boolean;
begin
  Result := WizardIsTaskSelected('stdmode');
end;

function ModeCaption: String;
begin
  if IsStandardInstall then
    Result := '标准安装'
  else
    Result := '便携安装';
end;

function GetProfileRoot(Param: String): String;
begin
  if IsStandardInstall then
    Result := ExpandConstant('{userappdata}\foobar2000-v2')
  else
    Result := AddBackslash(WizardDirValue) + 'profile';
end;

function GetThemesRoot(Param: String): String;
begin
  // 便携安装的 themes 与 profile 同级（程序目录下的 themes），不在 profile 里面；
  // 标准安装的数据根是 AppData 下的 foobar2000-v2，themes 就在它下面。
  if IsStandardInstall then
    Result := ExpandConstant('{userappdata}\foobar2000-v2\themes')
  else
    Result := AddBackslash(WizardDirValue) + 'themes';
end;

// 只预勾 stdmode 一个任务项：勾选状态只有“勾 / 不勾”两态，不可能两项同时勾
procedure SetStdModeChecked(Value: Boolean);
var
  I: Integer;
begin
  for I := 0 to WizardForm.TasksList.Items.Count - 1 do
    if WizardForm.TasksList.Items[I] = TaskStdCaption then
    begin
      WizardForm.TasksList.Checked[I] := Value;
      Exit;
    end;
end;

// 首次进入“选择任务”页时按目录预判一次（之后用户自己改的以用户为准）
procedure ApplyDefaultMode;
begin
  if ModeApplied then
    Exit;
  ModeApplied := True;
  SetStdModeChecked(not PortableModeDetected(WizardDirValue));
end;

procedure CurPageChanged(CurPageID: Integer);
begin
  if CurPageID = wpSelectTasks then
    ApplyDefaultMode
  else if CurPageID = wpReady then
  begin
    WizardForm.ReadyMemo.Lines.Add('');
    WizardForm.ReadyMemo.Lines.Add('安装方式：' + ModeCaption);
    WizardForm.ReadyMemo.Lines.Add('配置与主题写入：' + GetProfileRoot(''));
  end;
end;

function NextButtonClick(CurPageID: Integer): Boolean;
begin
  Result := True;
  if CurPageID = wpSelectDir then
  begin
    if IsStandardInstall and (not FileExists(AddBackslash(WizardDirValue) + 'foobar2000.exe')) then
      if MsgBox('所选目录下没有找到 foobar2000.exe。' #13#10
        + '标准安装时这里应选择 foobar2000 的程序目录。' #13#10 #13#10
        + '配置将写入：' + GetProfileRoot('') + #13#10 #13#10
        + '仍要继续吗？', mbConfirmation, MB_YESNO) = IDNO then
        Result := False;
  end;
end;

// ---- 正在运行的 foobar2000 检测 ----
// 返回运行中实例的程序目录，';' 分隔；拿不到路径的实例记作 '?'
function GetRunningFoobarDirs: String;
var
  WMI, Objs, Obj: Variant;
  I: Integer;
  ExePath: String;
begin
  Result := '';
  try
    WMI := CreateOleObject('WbemScripting.SWbemLocator');
    Objs := WMI.ConnectServer('.', 'root\cimv2').ExecQuery('SELECT ExecutablePath FROM Win32_Process WHERE Name=''foobar2000.exe''');
    for I := 0 to Objs.Count - 1 do
    begin
      Obj := Objs.Item(I);
      ExePath := Obj.ExecutablePath;
      if ExePath = '' then
        Result := Result + '?;'
      else
        Result := Result + ExtractFileDir(ExePath) + ';';
    end;
  except
    Result := '';
  end;
end;

function IsFoobarRunning: Boolean;
var
  WMI, Objs: Variant;
begin
  Result := False;
  try
    WMI := CreateOleObject('WbemScripting.SWbemLocator');
    Objs := WMI.ConnectServer('.', 'root\cimv2').ExecQuery('SELECT Name FROM Win32_Process WHERE Name=''foobar2000.exe''');
    Result := Objs.Count > 0;
  except
  end;
end;

function SameDir(const A, B: String): Boolean;
var
  NA, NB: String;
begin
  NA := Lowercase(RemoveBackslash(A));
  NB := Lowercase(RemoveBackslash(B));
  Result := (NA <> '') and (NA = NB);
end;

// 规则：
//   1) 正在运行的就是目标目录（或拿不到它在哪里）→ 一律要求关闭，勾“忽略”也不放行
//   2) 运行的都是别的目录 → 勾了“允许在另一个 foobar2000 运行时安装”才放行
function PrepareToInstall(var NeedsRestart: Boolean): string;
var
  Raw, Rest, Cur, Display: String;
  P: Integer;
  SameTarget, OtherTarget, UnknownPath: Boolean;
begin
  Result := '';
  if not IsFoobarRunning then
    Exit;

  Raw := GetRunningFoobarDirs;
  Display := '';
  SameTarget := False;
  OtherTarget := False;
  UnknownPath := False;

  if Raw = '' then
    UnknownPath := True
  else
  begin
    Rest := Raw;
    while Rest <> '' do
    begin
      P := Pos(';', Rest);
      if P = 0 then
      begin
        Cur := Rest;
        Rest := '';
      end
      else
      begin
        Cur := Copy(Rest, 1, P - 1);
        Delete(Rest, 1, P);
      end;
      if Cur = '?' then
        UnknownPath := True
      else if Cur <> '' then
      begin
        if SameDir(Cur, WizardDirValue) then
          SameTarget := True
        else
        begin
          OtherTarget := True;
          Display := Display + '    ' + Cur + #13#10;
        end;
      end;
    end;
  end;

  if SameTarget or UnknownPath then
  begin
    if SameTarget then
      Result := '检测到目标目录（' + WizardDirValue + '）的 foobar2000 正在运行。' #13#10
        + '配置会写入同一个位置，写冲突无法避免，请先关闭 foobar2000 再安装。'
    else
      Result := '检测到 foobar2000 正在运行，但读不到它的程序目录。' #13#10
        + '为避免写冲突，请先关闭 foobar2000 再安装。';
    Exit;
  end;

  // 静默安装无法手动勾选，这里直接放行（同一目录的情况已在上面拦掉）
  if OtherTarget and (not (WizardIsTaskSelected('ignoreother') or WizardSilent)) then
    Result := '检测到另一个目录的 foobar2000 正在运行：' #13#10
      + Display + #13#10
      + '继续安装不会影响它，但会装到当前所选目录：' #13#10
      + '    ' + WizardDirValue + #13#10 #13#10
      + '如确认继续，请回到“选择任务”页勾选：' #13#10
      + '“允许在另一个 foobar2000 运行时安装”，再重新点“安装”。';
end;

procedure CurStepChanged(CurStep: TSetupStep);
var
  Target, ExePath: String;
  ResultCode: Integer;
begin
  if CurStep = ssPostInstall then
  begin
    RegisterBundledFonts;

    Target := GetProfileRoot('');
    ExePath := AddBackslash(WizardDirValue) + 'foobar2000.exe';

    // 附加选项：打开配置所在文件夹（静默安装不弹）
    if (not WizardSilent) and WizardIsTaskSelected('openfolder') then
      ShellExec('open', Target, '', '', SW_SHOWNORMAL, ewNoWait, ResultCode);

    // 附加选项：启动 foobar2000
    // 走 shell 的 'open' 而不是 Exec，避免子进程继承安装器的管理员令牌
    if (not WizardSilent) and WizardIsTaskSelected('launchfb') then
      if FileExists(ExePath) then
        ShellExec('open', ExePath, '', WizardDirValue, SW_SHOWNORMAL, ewNoWait, ResultCode);

    MsgBox('安装完成！' #13#10 #13#10
      + '安装方式：' + ModeCaption + #13#10
      + '配置与主题写入：' + Target + #13#10 #13#10
      + '请在 foobar2000 中按以下方式导入主题：' #13#10
      + '文件 → 参数选项 → 默认用户界面 → 导入主题' #13#10
      + '（或：参数选项 → 默认用户界面 → 快速设置 → 选择 DUI_Eole_x64.fth）' #13#10
      + '主题文件：' + Target + '\Eole\DUI_Eole_x64.fth' #13#10
      + '　　　　　' + GetThemesRoot('') + '\DUI_Eole_x64.fth' #13#10 #13#10
      + '若默认字体偏小：Ctrl + 鼠标滚轮 全局缩放，Shift + 鼠标滚轮 调整行间距。',
      mbInformation, MB_OK);
  end;
end;
