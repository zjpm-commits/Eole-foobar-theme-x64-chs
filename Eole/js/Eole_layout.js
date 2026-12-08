// ============================================================================
// Eole 布局脚本 —— JSplitter x64 版
// ----------------------------------------------------------------------------
// 这个面板本身什么都不显示，它只干一件事：按当前窗口尺寸和皮肤里的各种开关，
// 把同一个窗口里的其它子面板（标题栏、封面、播放控制、筛选器、媒体库、
// 播放列表、右侧栏……）摆到该在的位置、给该有的尺寸。所有面板都是
// 「绝对坐标 + Move」，没有用到 splitter 的自动分割。
//
// 数据来源：Eole 的各个面板把设置写成文件，路径形如
//     <foobar2000 配置目录>\Eole\eole-settings\<键名>_<值>
// 例如 RIGHTPLAYLISTWIDTH_240 就表示右侧栏宽 240。所以本脚本不去问面板
// 要设置，而是直接枚举这个目录里的文件名——这也是后面必须用 utils.Glob
// 的原因。目录里同一个键只会存在一个文件（换值时先删旧的再写新的）。
//
// 摆位是事件驱动的：面板改设置后会 NotifyOthers("eole_layout")，
// on_notify_data 只认这一个名字并随即 arrange()，不设兜底分支——与本面板
// 无关的通知（颜色、评分、随机播放、焦点、字体缩放……）不再顺带触发重排。
// 因此凡是"面板尺寸/可见性变了"的地方都必须发 "eole_layout"。
// 低频 SetInterval 只作兜底（兜设置文件改动没发通知的情况 + 壁纸生成失败后的重试）。
// ============================================================================
// 原始面板脚本作者：Ottodix 及 melkosofter，这是根据我个人喜好做的本地适配版。
window.DefinePanel('Eole layout', {author: 'Eole contributors / local adaptation'});

/* on_paint 每次都铺满整幅壁纸，所以关掉「重画前先擦背景」：尺寸变化/恢复时面板
   不会先被清成纯色再画（那一帧就是肉眼看到的黑块、空块），而是直接由新一帧覆盖。
   jsplitter 文档：window.EraseOnRepaint，默认 true。 */
try { window.EraseOnRepaint = false; } catch (eEO) {}

try {
    include(fb.ProfilePath + 'Eole\\js\\theme_common.js');
} catch (e) {}
if (typeof fw_enabled !== 'function') {
    var fw_enabled = function () { return false; };
    var fw_sharedOn = function () { return false; };
    var fw_pickSource = function () { return { img: null, path: '' }; };
    var fw_buildWallpaper = function () { return null; };
    var fw_drawWallpaper = function (gr, w, h) { gr.FillSolidRect(0, 0, w, h, 0xff1e1e1e); return false; };
    var fw_isDark = function () { return true; };
    var fw_source = function () { return 0; };
    var fw_blurValue = function () { return 0; };
    var fw_maskAlpha = function () { return 0; };
    var fw_quality = function () { return 1; };
    var FW_PROP_DARK = "显示·全屏壁纸深色(-1=跟随 0=浅 1=深)";
    var FW_PROP_DARK_REF = "显示·全屏壁纸深色·fb2k基准";
    var FW_PROP_DARK_AT = "显示·全屏壁纸深色·写入时刻";
    var fw_bgIsDark = function () { return true; };
    var fw_themeDark = function () { return true; };
    var fw_themeStale = function () { return false; };
    var fw_setThemeDark = function (v) { return !!v; };
    var fw_clearThemeDark = function () { return false; };
}


function fw_hostOn(force) {
    /* 以共享文件为准，理由同 theme_common 的 fw_sharedOn：g_fw_live 只是广播
       到达那一刻的即时值，被 fw_adopt 用面板私有属性覆盖过以后就不可信了。
       这里一旦误判成"开着"，宿主会走 fw_drawWallpaper 分支——没有图就填深灰，
       而子面板还以为背景由宿主提供、不自己铺底，滚动就会叠出花屏。 */
    var st = null;
    try { st = (typeof fw_sharedState === 'function') ? fw_sharedState(force) : null; } catch (e) { st = null; }
    if (st !== null) return st === true;
    try { if (typeof g_fw_live === 'boolean') return g_fw_live; } catch (eLive) {}
    try { return !!fw_enabled(); } catch (e2) { return false; }
}

function fwSeedShared() {
    var st = null;
    try { st = fw_sharedState(true); } catch (e) { st = null; }
    if (st !== null) return;
    var on = false;
    try { on = !!fw_enabled(); } catch (e2) { on = false; }
    if (!on) return;
    try { fw_sharedSet(true); } catch (e3) {}
    /* 共享开关补写成功：不输出日志 */
}


function fwApplyCfg() {
    var c = null;
    try { c = (typeof fw_cfgRead === 'function') ? fw_cfgRead() : null; } catch (e) { c = null; }
    if (!c) return false;
    try {
        if (typeof c.on === 'boolean')  window.SetProperty(FW_PROP_ENABLED, c.on);
        if (typeof c.src === 'number')  window.SetProperty(FW_PROP_SOURCE, c.src);
        if (typeof c.img === 'string') {
            var img = c.img;
            try { if (typeof fw_normalizeImagePath === 'function') img = fw_normalizeImagePath(img); } catch (eN) {}
            window.SetProperty(FW_PROP_IMAGE, img);
        }
        if (typeof c.bd === 'number')   window.SetProperty(FW_PROP_BLUR, c.bd);
        if (typeof c.bl === 'number')   window.SetProperty(FW_PROP_BLUR_LT, c.bl);
        if (typeof c.md === 'number')   window.SetProperty(FW_PROP_MASK, c.md);
        if (typeof c.ml === 'number')   window.SetProperty(FW_PROP_MASK_LT, c.ml);
        if (typeof c.q === 'number')    window.SetProperty(FW_PROP_QUALITY, c.q);
    } catch (e2) { return false; }
    return true;
}


var settingRoot = fb.ProfilePath + 'Eole\\eole-settings\\';

/* PATCH(perf): 一次 arrange() 原本要跑 1 次 snapshot() + 十余次 setting()，
   每次 setting() 都自跑一次 utils.Glob 枚举目录（同一个目录被反复枚举十余遍）。
   改为：一次枚举建索引，之后全部在内存里查。索引由 arrange() 开头的
   snapshot() 刷新，所以 setting() 只应在 arrange() 内部被调用——那样每个
   重排周期恰好扫盘 1 次，同时保留「别的面板改了设置能被发现」的能力。
   若 Glob 失败，索引置为空表，setting() 一律返回默认值，且不再重复扫盘。 */
var g_settingIndex = null;

function refreshSettingIndex() {
    var files = null;
    try { files = utils.Glob(settingRoot + "*"); } catch (e) { files = null; }
    if (!files) { g_settingIndex = {}; return null; }
    var map = {};
    for (var i = 0; i < files.length; ++i) {
        var path = String(files[i]);
        //   ...\Eole\eole-settings\RIGHTPLAYLISTWIDTH_240
        var us = path.lastIndexOf('_'), sl = Math.max(path.lastIndexOf('\\'), path.lastIndexOf('/'));
        if (us <= sl || us <= 0) continue;
        /* 点开头的文件不是设置项（比如 .video_fs_request 这种标记文件），跳过 */
        if (path.charAt(sl + 1) === '.') continue;
        var key = path.substring(sl + 1, us), val = path.substring(us + 1);
        // 同一个键正常只有一份文件（换值时先删旧的再写新的）。万一有残留，
        // 取数值最大的那个，避免依赖 utils.Glob 不保证稳定的返回顺序。
        var old = map[key];
        if (old === undefined || Number(val) > Number(old)) map[key] = val;
    }
    g_settingIndex = map;
    return map;
}

function setting(prefix, fallback) {
    var map = g_settingIndex;
    if (map === null) map = refreshSettingIndex();
    if (!map) return fallback;
    var raw = map[prefix];
    if (raw === undefined) return fallback;
    var value = Number(raw);
    return isFinite(value) ? value : fallback;
}


function getPanel(names) {
    if (typeof names === 'string') names = [names];
    for (var i = 0; i < names.length; ++i) {
        try {
            var p = window.GetPanel(names[i]);
            if (p) return p;
        } catch (e) {}
    }
    /* caption 对不上时（新建面板的 DUI 标题常停在插件默认名），
       再按子面板的 Name / Text 比一遍 */
    var n = 0;
    try { n = window.GetPanelCount(); } catch (eScan) { return null; }
    for (var k = 0; k < n; ++k) {
        var q = null;
        try { q = window.GetPanelByIndex(k); } catch (eK) { continue; }
        if (!q) continue;
        var t = '', nm = '';
        try { t = String(q.Text === undefined ? '' : q.Text).replace(/^\s+|\s+$/g, ''); } catch (eT) {}
        try { nm = String(q.Name === undefined ? '' : q.Name).replace(/^\s+|\s+$/g, ''); } catch (eN) {}
        for (var j = 0; j < names.length; ++j) {
            var want = String(names[j]).toLowerCase();
            if (t.toLowerCase() === want || nm.toLowerCase() === want) return q;
        }
    }
    return null;
}

var previousLayout = "";

/* 子面板状态按「索引」记，不挂在面板对象上。
   jsplitter 的 GetPanel/GetPanelByIndex 每次返回新的 JS 包装对象，
   挂在对象上的 __fwGlass / __plOn 之类属性下一次全变成 undefined，
   于是每次重排都把面板当成"没摆过"，整排 Hide→Show 一遍（切界面闪的根源）。 */
var g_panelState = {};
/* 索引 → 稳定名字（优先面板 Text，其次 Name）。索引顺序会随面板增减变化，
   所以状态表的键用名字，索引只用于当轮取面板对象。 */
var g_slotKeys = [];

/* 侧栏展开宽度由 Sidebar 面板按字号档位上报：100% 用 110，
   高 DPI 用 130/150/170/190，文字才不会被省略号截断。 */
var g_railExpandedW = (typeof RAIL_W_EXPANDED === 'number') ? RAIL_W_EXPANDED : 110;
function railExpandedWNow() {
    var v = Number(g_railExpandedW);
    if (!(v > 0)) v = (typeof RAIL_W_EXPANDED === 'number') ? RAIL_W_EXPANDED : 110;
    return Math.max(110, Math.round(v));
}
/* 侧栏变宽后，折叠阈值同步后移同样的增量，保证主区不被挤窄 */
function railBreakWNow() {
    var base = (typeof RAIL_BREAK_W === 'number') ? RAIL_BREAK_W : 800;
    var baseW = (typeof RAIL_W_EXPANDED === 'number') ? RAIL_W_EXPANDED : 110;
    return base + Math.max(0, railExpandedWNow() - baseW);
}


/* 模式 5 内部再分一层：正在播 Chromium 能解的视频 → video 面板；
   音频 / 未播放 → ESLyric 的 Lyrics 面板（caption "Lyrics"），两者互为兜底。
   mode5Video 记住上一次摆的是谁，换曲目时只有真的变了才强制重排。 */
var mode5Video = false;

function videoNow() {
    var playing = false;
    try { playing = !!fb.IsPlaying; } catch (e0) { playing = false; }
    if (!playing) return false;
    try { return (typeof fw_isVideoTrack === 'function') ? !!fw_isVideoTrack() : false; }
    catch (e1) { return false; }
}

function mode5Refresh() {
    var mode = 0;
    try { mode = setting('MAINPANEL', 0); } catch (e0) { mode = 0; }
    if (mode !== 5) return;
    if (videoNow() === mode5Video) return;
    window.SetTimeout(function () {
        try { arrange('force'); } catch (e1) {}
    }, 0);
}


/* MilkDrop 全屏态：milkdrop_panel.js 右键菜单开关。只在 'milkdrop_fullscreen'
   通知里置位并以 arrange('force') 生效；任何普通重排（'eole_layout'）自动退出，
   状态不持久化。 */
var mdFullscreen = false;

/* 视频全屏（WebView2 视频面板里双击触发）：视频铺满整窗，标题栏 / 控制栏 / 侧栏一起收起。
   WebView2 页面进不了 NotifyOthers，所以页面落一个标记文件，这里低频读：
   "1" = 进视频全屏，"0" = 退出。窗口本身切不切全屏由页面那边负责，这里只管摆位。 */
var videoFullscreen = false;
var VIDEO_FS_REQ = fb.ProfilePath + 'Eole\\eole-settings\\.video_fs_request';

var INFO_EXTRA_HEIGHT = 41;
var g_tiSpecReserve = 0;

var FINGERPRINT_KEYS = ['MAINPANEL', 'LAYOUT', 'COMPACTTITLEBAR', 'SIDEBARCOLLAPSED', 'SIDEBARWIDEBAR',
    'LIBRARYFILTER', 'LIBRARYFILTERWIDTH',
    'LIBRARYTREE', 'PLAYLISTPANELWIDTH', 'FILTERSPANEL', 'FILTER1', 'FILTER2', 'FILTER3', 'LYRICS',
    'NOWPLAYINGLIB', 'NOWPLAYINGPLAYLIST', 'NOWPLAYINGBIO', 'NOWPLAYINGLXBOX', 'RIGHTPLAYLISTWIDTH',
    'COVERPANELBIG', 'COVERPANELMINI', 'MINICONTROLBAR', 'SHOWTRACKINFOBIG', 'SHOWTRACKINFOSMALL',
    'TRACKINFOSLIB', 'TRACKINFOSPLAYLIST', 'TRACKINFOSBIO', 'TRACKINFOSLXBOX', 'TRACKINFOSMDROP',
    'NOWPLAYINGMDROP', 'TRACKINFOSTEXT', 'NOWPLAYINGMPV', 'TRACKINFOSMPV',
    'NOWPLAYINGTHEME', 'TRACKINFOSTHEME'];


/* 主窗口最小尺寸与菜单栏/状态栏的有效值，统一由 theme_common.js 的 winCfg 决定：
   这里只把「当前是不是迷你布局」写进共享状态，具体下限怎么取、迷你下要不要强制隐藏，
   都由 winCfgApply 那一个解释层算。这样标题栏、设置页、本脚本三方写同一份状态也不会打架。
   （theme_common 没加载时退回老路径，至少保证不会建出 160x28 的退化窗口。） */
var g_winMinKey = '';
function applyWindowMinSize(mini) {
    var key = mini ? 'mini' : 'full';
    if (key === g_winMinKey) return;
    g_winMinKey = key;
    if (typeof winCfgSync === 'function') {
        try {
            winCfgSync(function (s) { s.mini = mini ? 1 : 0; });
            return;
        } catch (eMS0) {}
    }
    try {
        if (mini) {
            fb.Window.MinWidth = 150;
            fb.Window.MinHeight = 150;
        } else {
            fb.Window.MinWidth = 650;
            fb.Window.MinHeight = 300;
            fb.Window.MinSize = true;
        }
    } catch (eMS) {}
}

function snapshot() {
    // 同时完成两件事：刷新设置索引（供本轮 setting() 使用）、算出指纹字符串。
    var map = refreshSettingIndex();
    if (!map) return null;
    var out = [];
    for (var k = 0; k < FINGERPRINT_KEYS.length; ++k) {
        var v = map[FINGERPRINT_KEYS[k]];
        out.push(v === undefined ? '' : v);
    }
    return out.join(',');
}


function arrange(arg) {
    /* 本轮布局计划：panel() 只往里登记，applyPlan() 最后统一落地。
       必须先于任何 panel() 调用初始化 —— 全屏分支在下面很早就 return 了。 */
    var plan = [];
    var w = window.Width, h = window.Height;
    if (w < 1 || h < 1) return;

    /* 名字 → 面板索引。索引在一轮里是稳定的，跨轮靠它对齐状态；
       对象包装每次都换，不能拿对象本身当身份。 */
    var slotByKey = {};
    var slotCount = 0;
    try { slotCount = window.GetPanelCount(); } catch (eSL0) { slotCount = 0; }
    g_slotKeys = [];
    for (var si = 0; si < slotCount; ++si) {
        var sq = null;
        try { sq = window.GetPanelByIndex(si); } catch (eSL1) { continue; }
        if (!sq) continue;
        var stxRaw = '', snmRaw = '';
        try { stxRaw = String(sq.Text === undefined ? '' : sq.Text).replace(/^\s+|\s+$/g, ''); } catch (eSL2) {}
        try { snmRaw = String(sq.Name === undefined ? '' : sq.Name).replace(/^\s+|\s+$/g, ''); } catch (eSL3) {}
        g_slotKeys[si] = stxRaw || snmRaw || ("#" + si);
        var stx = stxRaw.toLowerCase(), snm = snmRaw.toLowerCase();
        if (stx) slotByKey[stx] = si;
        if (snm) slotByKey[snm] = si;
    }
    function slotOf(names) {
        var arr = (typeof names === 'string') ? [names] : names;
        for (var i = 0; i < arr.length; ++i) {
            var k = String(arr[i]).toLowerCase();
            if (slotByKey[k] !== undefined) return slotByKey[k];
        }
        return -1;
    }

    var fp = snapshot();
    if (fp !== null) {
        var layoutKey = w + ":" + h + ":" + fp + ":" + railExpandedWNow() + ":" + g_tiSpecReserve;
        if (arg !== 'force' && layoutKey === previousLayout) return;
        previousLayout = layoutKey;
    }

    var mode = setting('MAINPANEL', 0), mini = setting('LAYOUT', 0);
    var compact = setting('COMPACTTITLEBAR', 0);
    applyWindowMinSize(!!mini);
    /* 第 4 种标题栏形态（折叠侧边栏）= compacttitlebar 选 3 且布局里真有 Sidebar 面板。
       选 3 但没面板时按标准两行摆（64），不会留白、也不会把主区让出一块空位。
       迷你布局没有主区，即便有面板也不启用。 */
    var railPanel = getPanel('Sidebar');
    var railOn = !mini && compact === 3 && !!railPanel;
    /* 折叠侧栏的宽度跟 CoverPanel 同步：CoverPanel 可见时取 bottom，
       普通 47 / 曲目详情 54 / 加宽控制栏 72；CoverPanel 隐藏时退回 47。 */
    var bottom = mini ? (setting('SHOWTRACKINFOSMALL', 0) ? 51 : 43) :
        !setting('MINICONTROLBAR', 1) ? 72 : setting('SHOWTRACKINFOBIG', 1) ? 54 : 47;
    var cover = mini ? setting('COVERPANELMINI', 1) : setting('COVERPANELBIG', 1);
    var coverWidth = cover ? bottom : 0;
    var railW = 0;
    if (railOn) {
        var railCollapsed = w < railBreakWNow() ? 1 :
            (setting('SIDEBARCOLLAPSED', 0) === 1 ? 1 : 0);
        var railCollapsedW = coverWidth > 0 ? coverWidth :
            (typeof RAIL_W_COLLAPSED === 'number' ? RAIL_W_COLLAPSED : 47);
        railW = railCollapsed ? railCollapsedW : railExpandedWNow();
    }
    var top;
    /* 侧栏标题栏高度跟紧凑标题栏同源：常规 36 / 4K 适配后 50 */
    if (railOn) top = (typeof railTitlebarH === 'function') ? railTitlebarH() :
        (typeof RAIL_TITLEBAR_H_SMALL === 'number' ? RAIL_TITLEBAR_H_SMALL : 36);
    else if (compact === 3 || compact === 0 || mini) top = 64;
    else top = compact === 1 ? 36 : 50;
    var bodyHeight = Math.max(1, h - top - bottom);

    var suffix = ['LIB', 'PLAYLIST', 'BIO', 'LXBOX', 'MDROP', 'MPV', 'THEME'][mode] || 'LIB';
    var right = mini ? w : setting('NOWPLAYING' + suffix, 1) ?
        Math.min(setting('RIGHTPLAYLISTWIDTH', 210), Math.floor(w * 0.4)) : 0;
    var mainWidth = w - right - railW;

    var panelCount = 0;
    try { panelCount = window.GetPanelCount(); } catch (e) { panelCount = 0; }

    /* MilkDrop 全屏：只留它一块，铺满整窗（含标题栏区）。
       摆不上（面板没建）就清标志、继续走普通布局，别留一块空白。 */
    if (mdFullscreen) {
        for (var fi = 0; fi < panelCount; ++fi) {
            try { window.GetPanelByIndex(fi).Show(false); } catch (eF) {}
            /* 手工隐藏也要同步 g_panelState：万一下面 panel('MilkDrop') 摆不上、
               退回普通布局，applyPlan() 才不会以为这些面板仍"显示中且坐标未变"
               而跳过 Show(true)，把界面留在空白。 */
            var fk = g_slotKeys[fi] || ("#" + fi);
            var fs = g_panelState[fk] || (g_panelState[fk] = {});
            fs.on = false; fs.x = -1; fs.y = -1; fs.w = 0; fs.h = 0;
        }
        if (!panel('MilkDrop', 0, 0, w, h, true)) mdFullscreen = false;
        else { applyPlan(); return; }
    }

    /* 视频全屏：只留 video 面板，铺满整窗（连标题栏、控制栏、侧栏的位置一起吃掉）。
       面板没建就清标志，退回普通布局，别留一块空白。 */
    if (videoFullscreen) {
        if (!getPanel('video')) videoFullscreen = false;
        else {
            for (var vi = 0; vi < panelCount; ++vi) {
                try { window.GetPanelByIndex(vi).Show(false); } catch (eV) {}
                /* 同上：手工隐藏必须写回状态，否则回退路径会把面板留在隐藏态 */
                var vk = g_slotKeys[vi] || ("#" + vi);
                var vs = g_panelState[vk] || (g_panelState[vk] = {});
                vs.on = false; vs.x = -1; vs.y = -1; vs.w = 0; vs.h = 0;
            }
            if (panel('video', 0, 0, w, h, true)) { applyPlan(); return; }
            videoFullscreen = false;
        }
    }

    /* 不是第 4 种形态时把侧栏收掉：它只是这套布局里的可选面板，
       切回标准/常规紧凑/加宽紧凑时不该在原位露出来。 */
    if (!railOn && railPanel) {
        try { railPanel.Show(false); } catch (eSH) {}
    }

    /* 第一遍只登记位置，不动面板：等所有分支都算完，再统一「藏掉这一轮没点名的、
       摆上点过名的」。这样切界面时位置尺寸压根没变的标题栏不会被白藏一帧
       —— 那正是切换 7 个界面时标题栏抖一下的来源。 */
    function panel(names, x, y, width, height, opaque) {
        if (width <= 0 || height <= 0) return null;
        var idx = slotOf(names);
        if (idx < 0) return null;
        var p = getPanel(names);
        if (!p) return null;
        var px = Math.round(x), py = Math.round(y);
        var pw = Math.max(1, Math.round(width)), ph = Math.max(1, Math.round(height));
        for (var k = 0; k < plan.length; ++k) {
            if (plan[k].idx === idx) {
                plan[k].x = px; plan[k].y = py;
                plan[k].w = pw; plan[k].h = ph;
                plan[k].opaque = !!opaque;
                return p;
            }
        }
        plan.push({ key: g_slotKeys[idx] || ("#" + idx), idx: idx, p: p, name: String(names),
                    x: px, y: py, w: pw, h: ph, opaque: !!opaque });
        return p;
    }

    /* 第二遍：先收起没参与本轮布局的面板，再按计划摆位显示。 */
    function applyPlan() {
        var n = 0;
        try { n = window.GetPanelCount(); } catch (e0) { n = 0; }
        /* 先把这一轮没参与的面板收起来；已经在隐藏状态的不再碰 */
        for (var i = 0; i < n; ++i) {
            var keyI = g_slotKeys[i] || ("#" + i);
            var hit = false;
            for (var j = 0; j < plan.length; ++j) {
                if (plan[j].key === keyI) { hit = true; break; }
            }
            if (hit) continue;
            var st0 = g_panelState[keyI] || (g_panelState[keyI] = {});
            if (st0.on === false) continue;
            var q = null;
            try { q = window.GetPanelByIndex(i); } catch (e1) { q = null; }
            if (!q) continue;
            try { q.Show(false); } catch (e2) {}
            st0.on = false; st0.x = -1; st0.y = -1; st0.w = 0; st0.h = 0;
        }
        /* 再按计划摆位：坐标和显示状态都没变的直接跳过，避免无谓的 Move/Show */
        for (var m = 0; m < plan.length; ++m) {
            var it = plan[m];
            var cur = g_panelState[it.key] || (g_panelState[it.key] = {});
            if (cur.on === true && cur.x === it.x && cur.y === it.y &&
                cur.w === it.w && cur.h === it.h) {
                glassAt(it.key, it.idx, false, it.opaque);
                continue;
            }
            var p = null;
            try { p = window.GetPanelByIndex(it.idx); } catch (e3) { p = null; }
            if (!p) continue;
            try {
                p.Move(it.x, it.y, it.w, it.h);
                p.Show(true);
                p.Move(it.x, it.y, it.w, it.h);
                cur.x = it.x; cur.y = it.y; cur.w = it.w; cur.h = it.h;
                cur.on = true; cur.opaque = !!it.opaque;
                glassAt(it.key, it.idx, false, it.opaque);
            } catch (e4) {}
        }
    }

    /* 主区内容一律走 mp：x 以主区左边界为基准，railW 自动让开侧栏。
       railW 为 0 时与原来的 panel(...) 完全等价。 */
    function mp(names, x, y, width, height, opaque) {
        return panel(names, x + railW, y, width, height, opaque);
    }

    /* 伪透明按「稳定名字」记状态：对象包装每次都是新的，索引顺序也会变 */
    function glassAt(key, idx, force, opaque) {
        if (!key) return;
        var p = null;
        try { p = window.GetPanelByIndex(idx); } catch (eG0) { return; }
        if (!p) return;
        var on = false;
        try { on = fw_hostOn(); } catch (eG1) { on = false; }
        if (opaque) on = false;
        var st = g_panelState[key] || (g_panelState[key] = {});
        if (!force && st.glass === on) return;
        st.glass = on;
        try { p.SupportPseudoTransparency = on; } catch (eG2) {}
        try { p.ShowCaption = false; } catch (eG3) {}
    }

    function glassNowPlayingAt(key, idx, force) {
        if (!key) return;
        var p = null;
        try { p = window.GetPanelByIndex(idx); } catch (eN0) { return; }
        if (!p) return;
        var st = g_panelState[key] || (g_panelState[key] = {});
        st.npp = true;
        var on = false;
        try { on = fw_hostOn(); } catch (eN1) { on = false; }
        if (on) {
            var circle = true, txt = false;
            try { circle = !!p.GetProperty("显示·圆形模式", true); } catch (eN2) {}
            try { txt = !!p.GetProperty("显示曲目信息", false); } catch (eN3) {}
            on = (circle || txt);
        }
        if (!force && st.glass === on) return;
        st.glass = on;
        try { p.SupportPseudoTransparency = on; } catch (eN4) {}
        try { p.ShowCaption = false; } catch (eN5) {}
    }

    /* CoverPanel 不标 opaque：未播放时只画音符字符，不铺底色，
       标成 opaque 会被强制关闭伪透明，字符背后就剩一块实心面板背景 */
    panel('CoverPanel', 0, h - bottom, coverWidth, bottom, false);
    panel('Controls', coverWidth, h - bottom, w - coverWidth, bottom);

    if (!mini) {
        if (mode === 0) {
            var left = setting('LIBRARYFILTER', 1) ? Math.min(setting('LIBRARYFILTERWIDTH', 210), mainWidth * 0.4) : 0;
            mp(setting('LIBRARYTREE', 0) ? ['LibraryTree', 'LibraryFilter'] : ['LibraryFilter', 'LibraryTree'],
                0, top, left, bodyHeight);
            mp('GraphicBrowser', left, top, mainWidth - left, bodyHeight);

        } else if (mode === 1) {
            var manager = Math.min(setting('PLAYLISTPANELWIDTH', 180), mainWidth * 0.35);
            mp('SmoothPlaylistManager', 0, top, manager, bodyHeight);
            var area = mainWidth - manager, filterMode = setting('FILTERSPANEL', 1);
            var filterHeight = bodyHeight * ([0, .2, .3, .4, .6, 1][filterMode] || 0);
            var enabled = [1, 2, 3].filter(function(n) { return setting('FILTER' + n, 1); });
            if (enabled.length && filterHeight) enabled.forEach(function(n, i) {
                mp('PlaylistFilter' + n, manager + area * i / enabled.length, top,
                    area / enabled.length, filterHeight);
            });
            var headerHeight = filterMode === 5 ? 0 : 32;
            mp('PlaylistHeader', manager, top + filterHeight, area, headerHeight);
            mp(['BottomPlaylist', 'NowPlayingPlaylist'], manager, top + filterHeight + headerHeight, area,
                bodyHeight - filterHeight - headerHeight);

        } else if (mode === 2) {
            var lyrics = setting('LYRICS', 5);   // 缺省 5 = 主区宽的 50%（11 = 铺满）
            var lyricsWidth = lyrics === 11 ? mainWidth : mainWidth * lyrics / 10;
            if (!getPanel('Lyrics')) lyricsWidth = 0;
            mp('Biography', 0, top, mainWidth - lyricsWidth, bodyHeight);
            if (lyricsWidth > 0) {
                var wantSpec = true;
                try {
                    var titlePanel = getPanel('LyricsTitle');
                    if (titlePanel) wantSpec = titlePanel.GetProperty("频谱·显示", true) !== false;
                } catch (eSpec) { wantSpec = true; }
                var wantHeight = wantSpec ? 202 : 124;
                var ratio = wantSpec ? 0.34 : 0.24;
                var lyricsTitleHeight = Math.round(Math.min(wantHeight, Math.max(28, bodyHeight * ratio)));
                mp('LyricsTitle', mainWidth - lyricsWidth, top, lyricsWidth, lyricsTitleHeight);
                mp('Lyrics', mainWidth - lyricsWidth, top + lyricsTitleHeight, lyricsWidth,
                    bodyHeight - lyricsTitleHeight);
            }

        } else if (mode === 4) {
            /* MilkDrop 是独立面板，自己用 Direct2D 画满这一块。
               摆不上（没在面板清单里建这个面板）就沿用模式 3 的兜底，别留一块空白。 */
            mp('MilkDrop', 0, top, mainWidth, bodyHeight, true) ||
                mp(['GraphicBrowser', 'BottomPlaylist', 'NowPlayingPlaylist'], 0, top, mainWidth, bodyHeight);

        } else if (mode === 5) {
            /* 模式 5：视频 ↔ 歌词二选一，铺满主区（视频本身不透明，强制关伪透明）。
               正在播 Chromium 能解的视频 → video 面板；音频 / 未播放 → ESLyric 的
               Lyrics 面板；任一个没建就换另一个兜底，别留一块空白。 */
            var vOn = videoNow();
            mode5Video = vOn;
            if (vOn) {
                var pv = mp('video', 0, top, mainWidth, bodyHeight, true);
                if (pv) {
                    /* 明确把歌词面板收起来：普通重排（live）并不会隐藏未参与者 */
                    try { var plHide = getPanel('Lyrics'); if (plHide) plHide.Show(false); } catch (eHL) {}
                } else {
                    mp('Lyrics', 0, top, mainWidth, bodyHeight);
                }
            } else {
                var pl = mp('Lyrics', 0, top, mainWidth, bodyHeight);
                if (pl) {
                    try { var pvHide = getPanel('video'); if (pvHide) pvHide.Show(false); } catch (eHV) {}
                } else {
                    mp('video', 0, top, mainWidth, bodyHeight, true);
                }
            }

        } else if (mode === 6) {
            /* 模式 6：主题设置页铺满主区，右栏照常保留，侧栏也照常保留（模式 6 不隐藏侧栏）。
               布局里还没建 ThemeSettings 面板时退回模式 0 的内容，别留一块空白。 */
            mp('ThemeSettings', 0, top, mainWidth, bodyHeight) ||
                /* 兜底照抄模式 0：左筛选栏 + 主图画廊，至少还能用 */
                (function () {
                    var left = setting('LIBRARYFILTER', 1) ? Math.min(setting('LIBRARYFILTERWIDTH', 210), mainWidth * 0.4) : 0;
                    mp(setting('LIBRARYTREE', 0) ? ['LibraryTree', 'LibraryFilter'] : ['LibraryFilter', 'LibraryTree'],
                        0, top, left, bodyHeight);
                    mp('GraphicBrowser', left, top, mainWidth - left, bodyHeight);
                })();

        } else {
            mp('Lxbox', 0, top, mainWidth, bodyHeight) ||
                mp(['GraphicBrowser', 'BottomPlaylist', 'NowPlayingPlaylist'], 0, top, mainWidth, bodyHeight);
        }
    }

    if (right) {
        var info = mini ? 0 : setting('TRACKINFOS' + suffix, mode >= 2 ? 1 : 0);
        if (info && !getPanel('TrackInfo')) info = 0;

        var infoText = setting('TRACKINFOSTEXT', 1);
        if (!info) g_tiSpecReserve = 0;
        var tiExtra = info ? g_tiSpecReserve : 0;
        var infoHeight = info ? Math.min(right + (infoText ? INFO_EXTRA_HEIGHT : 0) + tiExtra, bodyHeight) : 0;
        if (info && infoHeight < right * 0.5) infoHeight = Math.min(right * 0.5, bodyHeight);

        var rx = mini ? 0 : mainWidth + railW;
        var tp = info ? panel('TrackInfo', rx, info === 2 ? top + bodyHeight - infoHeight : top, right, infoHeight) : null;
        panel(['NowPlayingPlaylist', 'BottomPlaylist'], rx, info === 1 ? top + infoHeight : top, right,
            bodyHeight - infoHeight);
        /* TrackInfo 的伪透明要在 applyPlan() 之后设，否则会被普通的 glass() 覆盖 */
    }

    panel('TitleBar', 0, 0, w, top);
    /* 侧栏最后摆：它盖在标题栏之下的整条左边，宽度就是算出来的 110 / CoverPanel 宽 */
    if (railOn) panel('Sidebar', 0, top, railW, bodyHeight);

    /* 所有分支都算完了，在这里一次性落地：没点名的收起来，点名的摆上去 */
    applyPlan();
    /* TrackInfo 的伪透明必须晚于 applyPlan()：普通 glass() 会先按 opaque 关掉它 */
    if (tp) {
        try {
            var tiSlot = slotOf('TrackInfo');
            glassNowPlayingAt(g_slotKeys[tiSlot] || ("#" + tiSlot), tiSlot, true);
        } catch (eGT) {}
    }

    if (railOn) railReportPanels();
    /* 布局形态变了就主动告诉标题栏一次：它不靠轮询也能立刻切成 40px 单行栏 */
    var railStateNow = railOn ? '1' : '0';
    if (railStateNow !== g_railStateSig) {
        g_railStateSig = railStateNow;
        try { window.NotifyOthers('rail_answer', railStateNow); } catch (eRAS) {}
    }

    if (!fw_hostOn()) {
        for (var j = 0; j < panelCount; ++j) {
            var pj = null;
            try { pj = window.GetPanelByIndex(j); } catch (e2) { pj = null; }
            if (!pj) continue;
            var keyJ = g_slotKeys[j] || ("#" + j);
            var stj = g_panelState[keyJ] || (g_panelState[keyJ] = {});
            if (stj.glass !== false) {
                stj.glass = false;
                try { pj.SupportPseudoTransparency = false; } catch (e3) {}
            }
        }
    }

    /* 这里故意不再 window.Repaint()。
       面板自己的 Move/Show 会触发重绘；再补一次整窗重绘只会让标题栏、控制栏、
       右栏这些本来就没事的面板重画一遍，重画过程中的空白帧就是肉眼看到的"闪"。 */
}

/* 侧边栏要知道「MilkDrop / 视频这两个入口在不在」：本面板是 Splitter，
   GetPanel 一定能枚举，所以由这里算好再广播，别让侧栏自己猜。
   格式 "md|mpv"，1=在 0=不在（视频那一位要求布局里真有 WebView2 面板）。 */
var g_railPanelsSig = "";
var g_railStateSig = "";
function railPanelsSig() {
    var md = false, mpv = false;
    try { md = !!getPanel('MilkDrop'); } catch (eMd) { md = false; }
    try { mpv = !!getPanel('video'); } catch (eMpv2) { mpv = false; }
    return (md ? 1 : 0) + '|' + (mpv ? 1 : 0);
}
function railReportPanels() {
    var sig = railPanelsSig();
    if (sig === g_railPanelsSig) return;
    g_railPanelsSig = sig;
    try { window.NotifyOthers('rail_panels', sig); } catch (eN) {}
}

function fwScheduleResizeSettle() {
    if (rsTimer) { clearTimeout(rsTimer); rsTimer = 0; }
    rsTimer = setTimeout(function () {
        rsTimer = 0;
        var w = 0, h = 0;
        try { w = window.Width; h = window.Height; } catch (eW) { w = 0; h = 0; }
        if (w < 1 || h < 1) { rsLive = false; return; }
        if (w === rsLastW && h === rsLastH) {
            rsLive = false;
            try { window.Repaint(); } catch (eR0) {}
            try { window.NotifyOthers("fullscreenWallpaperRepaint", true); } catch (eR1) {}
            return;
        }
        rsLastW = w; rsLastH = h;
        rsLive = false;
        /* 刚恢复过的 900ms 内：伪透明、配置、子面板撤销都已经在恢复那一趟做完了，
           这里只补「排一次真实尺寸 + 重画」，不再整套重来（否则末尾会多一次闪）。 */
        var recentRestore = (Date.now() - g_lastRestoreAt) < 900;
        try { arrange('force'); } catch (e1) {}
        if (!recentRestore) { try { fwApplyCfg(); } catch (e2) {} }
        try { fwEnsure(true); } catch (e3) {}
        try { window.Repaint(recentRestore); } catch (e4) {}
        if (!recentRestore) { try { fwRefreshGlass(); } catch (e5) {} }
        try { window.NotifyOthers("fullscreenWallpaperRepaint", true); } catch (e6) {}
    }, 260);
}

function on_size() {
    rsLive = true;
    /* 最小化/恢复过程中面板会收到 160x28、8x1080 这类退化尺寸，按它排一次
       纯属浪费，而且恢复后还要再排一次——这一来一回就是肉眼看到的“抖一下”。
       退化尺寸或窗口已最小化时直接不排，等真实尺寸到了再排一次。 */
    if (fb.Window.IsMinimized) {
        g_wasMinimized = true;
        return;
    }
    var _w = window.Width, _h = window.Height;
    if (_w < 40 || _h < 40) {
        g_wasMinimized = true;
        return;
    }
    /* 从任务栏/托盘恢复：jsplitter 已经重建了各子面板的绘制表面，伪透明和内容
       都得重新挂一次。原先只等 fwScheduleResizeSettle 的 260ms，这段时间里每个
       面板都还是自己的黑底——这就是恢复瞬间的标题栏黑块。恢复的这一趟立即重挂
       伪透明 + 整窗重画，不再等 settle。 */
    var restored = g_wasMinimized;
    var isFirstRestore = restored;
    if (restored) {
        g_wasMinimized = false;
        g_restoreUntil = Date.now() + 400;
    } else if (Date.now() < g_restoreUntil) {
        /* 恢复动画会连着给 700、727、749 几个高度，后续这几趟也走立即重挂，
           否则它们又要等 260ms settle，末尾就是二次闪。 */
        restored = true;
    }
    if (restored) {
        if (rsTimer) { clearTimeout(rsTimer); rsTimer = 0; }
        g_lastRestoreAt = Date.now();
        /* 先只重挂伪透明（不逐个 Repaint：这一刻面板可能还是 0 尺寸，提前重画会让
           面板在自己 on_paint 里拿到非法尺寸），由 arrange 排到真实尺寸后再整窗重画。 */
        try { fwGlassAll(true, true); } catch (eGA) {}
        try { arrange('force'); } catch (eAF) {}
        if (isFirstRestore) { try { fwApplyCfg(); } catch (eC) {} }
        /* 排到真实尺寸后再把所有子面板一起重画一次：不这么做它们只能等各自被
           系统调度到 WM_PAINT，那就是肉眼看到的“一块一块长出来”。 */
        try { fwRefreshGlass(); } catch (eRGx) {}
        try { window.Repaint(true); } catch (eR2) {}
        try { window.NotifyOthers("fullscreenWallpaperRepaint", true); } catch (eN) {}
        fwScheduleResizeSettle();
        return;
    }
    try { arrange('live'); } catch (e) {}
    try { window.Repaint(); } catch (eR) {}
    fwScheduleResizeSettle();
}

function on_playback_new_track() {
    /* 换曲目了：指纹缓存必须作废，否则同一路径换了封面会误判 */
    try { if (typeof fw_artInvalidate === 'function') fw_artInvalidate(); } catch (eI) {}
    try { if (fw_hostOn() && fw_source() !== 1) fwQueue(120, true); } catch (e) {}
    /* 模式 5 里视频面板与歌词面板要跟着曲目类型换人 */
    try { mode5Refresh(); } catch (eM5A) {}
}
function on_playback_stop() {
    try { if (typeof fw_artInvalidate === 'function') fw_artInvalidate(); } catch (eI) {}
    try { if (fw_hostOn() && fw_source() !== 1) fwQueue(120, true); } catch (e) {}
    try { mode5Refresh(); } catch (eM5B) {}
}
function on_colours_changed() {
    try {
        if (typeof fw_themeStale === 'function' && fw_themeStale()) fw_clearThemeDark();
    } catch (eS) {}
    try { fw_isDark(true); } catch (e0) {}
    try { if (fw_hostOn()) fwQueue(60); } catch (e) {}
    try { window.NotifyOthers('fw_theme_dark', !!fw_isDark()); } catch (eB) {}
}

/* 所有「需要重新摆位」的请求都从这里进：刷新伪透明状态 + 重排。
   抽成一个函数，让显式通知和内部调用共用同一套动作。 */
function relayoutSoon() {
    window.SetTimeout(function () {
        try { fwGlassAll(false); } catch (eGA) {}
        try { arrange(); } catch (eA2) {}
    }, 0);
}

function on_notify_data(name, info) {
	/* 状态对象同步：别的面板改了某个 oPanelSetting（模式/宽度/滤镜/迷你控制栏…），
	   本地这份 .value 必须跟上，否则本面板还在按旧状态画。 */
	if (typeof syncStateFromNotify === 'function' && syncStateFromNotify(name, info)) {
		/* 同理：状态对象同步后不整窗重绘，交给随后的 arrange() 和面板自己 */
	}
    /* 布局重排只认这几个名字，不做兜底。'eole_layout' 的发送方主要是
       pss_switch.js 的 RefreshPSS()（每次 setValue 后调用），以及面板重载前
       补发的地方——普通重排同时退出 MilkDrop 全屏；'milkdrop_fullscreen'
       是 milkdrop_panel.js 右键菜单的全屏开关，force 绕过指纹去重。 */
    /* TrackInfo 报频谱预留高度：宿主把这条高度加到面板上，封面不再被频谱条挤占。 */
    if (name === 'ti_spec_reserve') {
        var tr = Math.round(Number(info));
        if (!isFinite(tr)) tr = 0;
        if (tr < 0) tr = 0;
        if (tr > 200) tr = 200;
        if (tr !== g_tiSpecReserve) {
            g_tiSpecReserve = tr;
            relayoutSoon();
        }
        return;
    }
    /* Sidebar 按字号档位报展开宽度：高 DPI 下用 130/150/170/190，再重排一次 */
    if (name === 'rail_expanded_w') {
        var rw = Math.round(Number(info));
        if (isFinite(rw) && rw >= 110 && rw <= 600 && rw !== g_railExpandedW) {
            g_railExpandedW = rw;
            relayoutSoon();
        }
        return;
    }
    if (name === 'eole_layout') { mdFullscreen = false; relayoutSoon(); return; }
    /* 标题栏 / 侧栏问「这套布局是不是第 4 种」：同步应答，问的此刻就能拿到真相。
       应答只是「要不要走 40px 单行标题栏 / 要不要摆侧栏」，不改任何状态。 */
    if (name === 'rail_query') {
        if (g_settingIndex === null) refreshSettingIndex();
        var rqOn = !setting('LAYOUT', 0) && setting('COMPACTTITLEBAR', 0) === 3 && !!getPanel('Sidebar');
        g_railStateSig = rqOn ? '1' : '0';
        try { window.NotifyOthers('rail_answer', g_railStateSig); } catch (eRA) {}
        try { window.NotifyOthers('rail_panels', railPanelsSig()); } catch (eRP) {}
        /* 侧栏可能先于布局加载：请它把当前字号下的展开宽度再报一次 */
        try { window.NotifyOthers('rail_width_query', true); } catch (eRWQ) {}
        return;
    }
    /* 标题栏要切到第 4 种形态前，先同步问一句「布局里到底有没有 Sidebar 面板」：
       没有就别切，弹提示，免得切成一张空布局。 */
    if (name === 'rail_panel_query') {
        var rqHas = false;
        try { rqHas = !!getPanel('Sidebar'); } catch (eRQP) { rqHas = false; }
        try { window.NotifyOthers('rail_panel_answer', rqHas ? '1' : '0'); } catch (eRQA) {}
        return;
    }
    if (name === 'milkdrop_fullscreen') {
        mdFullscreen = (info === true || Number(info) === 1);
        window.SetTimeout(function () {
            try { fwGlassAll(false); } catch (eGA) {}
            try { arrange('force'); } catch (eA) {}
        }, 0);
        return;
    }
    if (name === 'fw_theme_request') {
        var dreq = false;
        try { dreq = !!fw_isDark(); } catch (eReq) { dreq = false; }
        try { window.NotifyOthers('fw_theme_dark', dreq); } catch (eReq2) {}
        return;
    }
    if (name === 'fw_theme_dark' || name === 'global_dark_theme') {
        var dv = (info === true || Number(info) === 1) ? 1 : 0;
        var ref = 0;
        try { ref = (typeof fw_bgIsDark === 'function' && fw_bgIsDark()) ? 1 : 0; } catch (eR) {}
        try { window.SetProperty(FW_PROP_DARK, dv); } catch (eA) {}
        try { window.SetProperty(FW_PROP_DARK_REF, ref); } catch (eB) {}
        try { window.SetProperty(FW_PROP_DARK_AT, (new Date()).getTime()); } catch (eAt) {}
        /* 覆盖只在本会话有效；把主题的深浅状态也落到本面板的"深色布局"上，
           这样下次冷启动没有新鲜覆盖时，fw_isDarkRaw() 仍然能给出正确答案。 */
        try { window.SetProperty("显示·深色布局", dv === 1); } catch (eLay) {}
        try { fw_isDark(true); } catch (eC) {}
        try { fwQueue(50); } catch (eTQ) {}
        try { window.Repaint(); } catch (eTR) {}
        return;
    }
    /* 设置页 / 标题栏改完壁纸参数会发一份统一快照。别的面板都靠它对齐，
       宿主如果漏接，就会一直用自己的旧属性渲染 —— 模糊/蒙版各深浅两份，
       一旦和写入方选的那份对不上，滑块怎么拉都不动。 */
    if (name === 'fw_values') {
        try { if (typeof fw_adopt === 'function') fw_adopt(info); } catch (eFv) {}
        try { fw_isDark(true); } catch (eFv2) {}
        window.SetTimeout(function () {
            try { if (fw_hostOn()) fwQueue(30); } catch (eFv3) {}
            try { window.Repaint(); } catch (eFv4) {}
        }, 0);
        return;
    }
    if (name === 'lx_cover_ready' || name === 'lx_cover_path') {
        try {
            var p = (typeof info === 'string') ? info : ((info && info.path) || '');
            if (p) {
                g_fwExtCover = String(p);
                try { if (typeof fw_artInvalidate === 'function') fw_artInvalidate(); } catch (eI2) {}
                fwQueue(60, true);
                window.Repaint();
            }
        } catch (eLx) {}
        return;
    }
    if (name === 'fullscreenWallpaper') {
        try { fw_setOn(info); } catch (eFS) {}
        window.SetTimeout(function () {
            try { fw_hostOn(true); } catch (eS) {}
            try { fwGlassAll(true); } catch (eG) {}
            if (fwKeySame()) {
                try { window.Repaint(); } catch (eK1) {}
                try { fwRefreshGlass(); } catch (eK2) {}
                return;
            }
            fwQueue(30);
        }, 0);
        return;
    }
    if (name === 'fullscreenWallpaperRefit') {
        fwQueue(30);
        return;
    }
    if (name === 'fullscreenWallpaperCfg') {
        window.SetTimeout(function () {
            try { fwApplyCfg(); } catch (eC1) {}
            fwQueue(0);
        }, 0);
        return;
    }
    if (name === 'fullscreenWallpaperRepaint') {
        try { window.Repaint(); } catch (eRW) { }
        try { fwRefreshGlass(); } catch (eRG) { }
        return;
    }
    /* 有意不设兜底：未识别的通知一律忽略，不再顺带 arrange()。 */
}

var fwImg = null;
var fwKey = "";
var g_fwExtCover = "";
var fwTimer = 0;
var fwTimer2 = 0;
var fwFailAt = 0;
var rsLive = false;
var rsTimer = 0;
var rsLastW = -1, rsLastH = -1;
/* 曾经收到过最小化/退化尺寸：下一次拿到真实尺寸就是「从任务栏恢复」，
   这一趟必须立刻重挂伪透明并重画，不能等 260ms 的 settle。 */
var g_wasMinimized = false;
var g_restoreUntil = 0;
/* 恢复那一趟已经做过 fwGlassAll / arrange / fwRefreshGlass / 整窗重画，260ms 后的
   settle 就没必要再全套来一遍。记下恢复时刻，settle 在 900ms 窗口内只补轻量的活。 */
var g_lastRestoreAt = 0;
var fwBuilding = false;
var fwLastW = 0, fwLastH = 0;

function fwMakeKey(w, h) {
    var src = fw_pickSource();
    var key = [w, h, fw_isDark() ? 1 : 0, fw_source(), src.path || "-",
        fw_blurValue(), fw_maskAlpha(), fw_quality(),
        (typeof g_fwExtCover === 'string' ? g_fwExtCover : '')].join(":");
    /* 曲目身份：优先用「封面指纹」（theme_common.js 的 fw_artSignature）。
       同一张专辑封面 → 指纹相同 → 换歌时 key 不变 → 壁纸不必重画；
       流媒体每首封面不同 → 指纹不同 → 照常重画。
       指纹接口不可用时退回老行为：按当前曲目路径区分，一首一画。 */
    key += ":" + fwArtKeyPart();
    return key;
}

function fwArtKeyPart() {
    var sig = "";
    try {
        if (typeof fw_artSignature === 'function') sig = String(fw_artSignature() || "");
    } catch (e) { sig = ""; }
    if (sig) return sig;
    var h0 = null;
    try { h0 = fb.GetNowPlaying(); } catch (e2) { h0 = null; }
    return "track:" + (h0 ? h0.Path : "none");
}

function fwKeySame() {
    if (!fwImg) return false;
    var w = window.Width, h = window.Height;
    if (!(w > 0 && h > 0)) return false;
    return fwKey === fwMakeKey(w, h);
}

function fwEnsure(force, qOverride) {
    if (!fw_hostOn()) {
        return null;
    }
    var w = window.Width, h = window.Height;
    if (!(w > 0 && h > 0)) return null;

    var low = (typeof qOverride === 'number' && qOverride > 0);

    var key = fwMakeKey(w, h);
    var cacheKey = low ? (key + "|low") : key;

    if (!force && cacheKey === fwKey && fwImg) return fwImg;

    if (!force && !low && fwImg && (w !== fwLastW || h !== fwLastH)) {
        fwLastW = w; fwLastH = h;
        fwQueue(80);
        return fwImg;
    }
    fwLastW = w; fwLastH = h;

    if (!force && !low && fwImg && fwKey === (key + "|low")) return fwImg;

    if (!force && !low && !fwImg) {
        var nowMs = (new Date()).getTime();
        if (!fwTimer && !fwTimer2 && (nowMs - fwFailAt) > 1500) fwQueue(0);
        return null;
    }

    if (!force && !low && fwImg) {
        var nowMs2 = (new Date()).getTime();
        if (!fwTimer && !fwTimer2 && (nowMs2 - fwFailAt) > 1500) fwQueue(0);
        return fwImg;
    }

    fwBuilding = true;
    var __fwOld = fwImg;
    try {
        var np = null;
        try { np = fb.GetNowPlaying(); } catch (e) { np = null; }
        var __built = low ? fw_buildWallpaper(w, h, np, qOverride) : fw_buildWallpaper(w, h, np);
        fwImg = __built || __fwOld;
        fwKey = __built ? cacheKey : "";
        
        if (!__built) fwFailAt = (new Date()).getTime();
    } catch (e2) {
        fwImg = __fwOld;
        fwKey = "";
        fwFailAt = (new Date()).getTime();
    } finally {
        fwBuilding = false;
    }
    return fwImg;
}


/* soft = 切歌 / 停止这类「可能不需要重建」的场合：
   先比一次 key（含封面指纹），一样就只重绘、两次构建全部跳过。 */
function fwQueue(ms, soft) {
    if (fwTimer) { clearTimeout(fwTimer); fwTimer = 0; }
    if (fwTimer2) { clearTimeout(fwTimer2); fwTimer2 = 0; }
    fwTimer = setTimeout(function () {
        fwTimer = 0;
        if (rsLive) { fwQueue(200, soft); return; }
        try { fwApplyCfg(); } catch (eA) {}
        if (soft) {
            var same = false;
            try { same = fwKeySame(); } catch (eK) { same = false; }
            if (same) {
                try { window.Repaint(); } catch (eR0) {}
                
                return;
            }
        }
        try { fwEnsure(true, 0.5); } catch (e1) {}
        try { window.Repaint(); } catch (e) {}
        try { window.NotifyOthers("fullscreenWallpaperRepaint", true); } catch (eN) {}
        fwTimer2 = setTimeout(function () {
            fwTimer2 = 0;
            try { fwEnsure(true); } catch (e2) {}
            try { window.Repaint(); } catch (e3) {}
            try { fwRefreshGlass(); } catch (e4) {}
            try { window.NotifyOthers("fullscreenWallpaperRepaint", true); } catch (e5) {}
        }, 300);
    }, ms == null ? 250 : ms);
}

/* noPaint=true：只重挂伪透明状态，不逐个面板 Repaint。
   恢复尺寸的那一刻面板可能还是 0 尺寸，提前 Repaint 会让面板在自己 on_paint 里
   拿到非法尺寸（TrackInfo 的 GDI+ CreateImage 就是这么炸的），应该先 arrange 再整窗重画。 */
function fwGlassAll(force, noPaint) {
    var hostOn = false;
    try { hostOn = fw_hostOn(); } catch (e0) { hostOn = false; }
    var n = 0;
    try { n = window.GetPanelCount(); } catch (e1) { n = 0; }
    for (var i = 0; i < n; ++i) {
        var p = null;
        try { p = window.GetPanelByIndex(i); } catch (e2) { p = null; }
        if (!p) continue;
        var key = g_slotKeys[i] || ("#" + i);
        var st = g_panelState[key] || (g_panelState[key] = {});
        var on = hostOn;
        if (st.opaque) on = false;
        /* 子面板自己也不擦背景：恢复/尺寸变化时它保留上一帧内容直到 on_paint 覆盖，
           不会再先被清成纯色（那就是“一块一块黑下去”的来源）。 */
        if (force) { try { p.EraseBackground = false; } catch (eEB) {} }
        if (st.npp && on) {
            var circle = true, txt = false;
            try { circle = !!p.GetProperty("显示·圆形模式", true); } catch (e3) {}
            try { txt = !!p.GetProperty("显示曲目信息", false); } catch (e4) {}
            on = (circle || txt);
        }
        if (!force && st.glass === on) continue;
        st.glass = on;
        try { p.SupportPseudoTransparency = on; } catch (e5) {}
        try { p.ShowCaption = false; } catch (e6) {}
        if (!noPaint) { try { p.Repaint(); } catch (e7) {} }
    }
}

function fwRefreshGlass() {
    var n = 0;
    try { n = window.GetPanelCount(); } catch (e) { n = 0; }
    var hit = 0;
    for (var i = 0; i < n; ++i) {
        var p = null;
        try { p = window.GetPanelByIndex(i); } catch (e) { p = null; }
        if (!p) continue;
        ++hit;
        try { p.Repaint(); } catch (e3) {}
    }
    if (hit) { try { window.Repaint(); } catch (e4) {} }
}

function on_paint(gr) {
    g_paintedOnce = true;
    var w = window.Width, h = window.Height;
    if (!fw_hostOn()) {
        var bg = 0xff1e1e1e;
        try {
            /* DUI 与 CUI 的颜色编号不是同一套：
               DUI 0/1/2/3 = text / background / highlight / selection，
               CUI 0/1/2/3 = text / selection_text / inactive_selection_text / background。
               背景一律取「background」，所以 DUI 取 1、CUI 取 3。
               这里原来 DUI 也写成 3，壁纸关闭时会拿选中色铺底（常见是一块蓝）。
               实测本机：DUI1=0xFFFFFFFF(白) / DUI3=0xFF0078D7(Windows 强调蓝)。 */
            bg = ((window.InstanceType === 1) ? window.GetColourDUI(1) : window.GetColourCUI(3)) | 0xff000000;
        } catch (eB) {}
        gr.FillSolidRect(0, 0, w, h, bg);
        return;
    }
    gr.SetSmoothingMode(0);
    fw_drawWallpaper(gr, w, h, fwImg);
}

/* 启动保护：fb2k 会把「上次退出时的窗口状态」记在核心配置里，所以上次是
   「最小化到托盘」结束的，下次启动主窗口可能根本不显示、也可能被建成 160x28
   的退化尺寸，点托盘恢复时整窗先空一片再慢慢长出来。
   判据三条任一成立就再补发一次原生 Restore：
     · window.IsVisible 为 false —— jsplitter 暴露的面板可见性，窗口被隐藏时它为假；
     · 本面板还没画过一帧（g_paintedOnce）—— 隐藏/图标化的窗口收不到 on_paint；
     · fb.Window.IsMinimized 为真 —— 被任务栏最小化。
   SC_RESTORE 对「隐藏到托盘」的窗口同样有效（实测 隐藏→可见），这是 JS 里唯一能把
   主窗口重新显示出来的途径。三者都正常后立即停手，不抢焦点；最大化不动。 */
var g_paintedOnce = false;
var g_startupGuardTicks = 0;
function startupGuardTick() {
    var vis = true, min = false, max = false;
    try { vis = (window.IsVisible !== false); } catch (eV) { vis = true; }
    try { min = !!fb.Window.IsMinimized; } catch (eM) { min = false; }
    try { max = !!fb.Window.IsMaximized; } catch (eX) { max = false; }
    if (max) return;                               /* 最大化是用户要的状态，别动 */
    if (vis && g_paintedOnce && !min) return;      /* 已经正常显示，收工 */
    if (g_startupGuardTicks >= 40) return;         /* 上限约 6s，避免无限重试 */
    g_startupGuardTicks++;
    try { fb.Window.Restore(); } catch (eR) { return; }
    window.SetTimeout(startupGuardTick, 150);
}
try { window.SetTimeout(startupGuardTick, 30); } catch (eGS) {}

/* 启动时不必连发五次重排：真实尺寸由 on_size 驱动，这里只补两拍兜住 DUI 晚到的
   布局落定。（延迟 0 的定时器在这个宿主里实测不触发，所以最小给 30ms。） */
window.SetTimeout(arrange, 30);
window.SetTimeout(arrange, 150);

window.SetTimeout(function () {
    try { fwSeedShared(); } catch (e) {}
    try { if (fw_hostOn()) fwQueue(0); } catch (eF) {}
}, 300);

window.SetInterval(function () {
    try { arrange(); } catch (e) {}
    try { if (!fwImg && !fwTimer && !fwTimer2 && fw_hostOn()) fwQueue(0); } catch (eF) {}
}, 4000); // 摆位以通知驱动为主，此间隔仅为兜底扫描（4000ms 足够，再快只是空读目录）

/* 视频全屏请求：内容变了才重排（arrange('force') 绕过指纹去重）。
   启动时先写回 "0"，别让上一次遗留的请求把布局卡在视频全屏。 */
try { utils.WriteTextFile(VIDEO_FS_REQ, '0'); } catch (eVR0) {}

function videoFsApply() {
    if (!getPanel('video')) return;          /* 没有视频面板就别读文件了 */
    var want = false;
    try { want = String(utils.ReadTextFile(VIDEO_FS_REQ) || '').replace(/\s+/g, '') === '1'; } catch (eVR) { want = false; }
    if (want === videoFullscreen) return;
    videoFullscreen = want;
    try { fwGlassAll(false); } catch (eVG) {}
    try { arrange('force'); } catch (eVL) {}
}
window.SetInterval(videoFsApply, 500);

/* 视频首帧壁纸：页面截好第一帧会写 VIDEO_FRAME_SIG，内容变了就作废封面指纹、
   强制重建全屏壁纸。文件不存在/没变就什么也不做，开销只是一次小文件读。 */
var VIDEO_FRAME_SIG = fb.ProfilePath + 'webview-ui\\.video_frame';
var g_vframeSeen = '';

function videoFrameApply() {
    if (!getPanel('video')) return;          /* 同上，没视频面板直接跳过 */
    var raw = '';
    try { raw = String(utils.ReadTextFile(VIDEO_FRAME_SIG) || '').replace(/\s+/g, ''); } catch (eVFA) { raw = ''; }
    if (!raw || raw === g_vframeSeen) return;
    g_vframeSeen = raw;
    try { fw_artInvalidate(); } catch (eVF1) {}
    try { fwQueue(0); } catch (eVF2) {}
}
window.SetInterval(videoFrameApply, 500);

