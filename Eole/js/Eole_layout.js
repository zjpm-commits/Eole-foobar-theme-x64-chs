window.DefinePanel('Eole layout', {author: 'Eole contributors / local adaptation'});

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
        if (path.charAt(sl + 1) === '.') continue;
        var key = path.substring(sl + 1, us), val = path.substring(us + 1);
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

function readLyricsSpecH() {
    try {
        var p = fb.ProfilePath + 'Eole\\eole-settings\\lyrics_spec_h.cfg';
        var t = String(utils.ReadTextFile(p) || '').replace(/^\uFEFF/, '').replace(/\s+/g, '');
        var v = parseInt(t, 10);
        if (isFinite(v)) return Math.max(40, Math.min(240, v));
    } catch (e) {}
    return 76;
}


function getPanel(names) {
    if (typeof names === 'string') names = [names];
    for (var i = 0; i < names.length; ++i) {
        try {
            var p = window.GetPanel(names[i]);
            if (p) return p;
        } catch (e) {}
    }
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

var g_panelState = {};
var g_slotKeys = [];

var g_railExpandedW = (typeof RAIL_W_EXPANDED === 'number') ? RAIL_W_EXPANDED : 110;
function railExpandedWNow() {
    var v = Number(g_railExpandedW);
    if (!(v > 0)) v = (typeof RAIL_W_EXPANDED === 'number') ? RAIL_W_EXPANDED : 110;
    return Math.max(110, Math.round(v));
}
function railBreakWNow() {
    var base = (typeof RAIL_BREAK_W === 'number') ? RAIL_BREAK_W : 800;
    var baseW = (typeof RAIL_W_EXPANDED === 'number') ? RAIL_W_EXPANDED : 110;
    return base + Math.max(0, railExpandedWNow() - baseW);
}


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


var mdFullscreen = false;

var videoFullscreen = false;
var VIDEO_FS_REQ = fb.ProfilePath + 'Eole\\eole-settings\\.video_fs_request';

var INFO_EXTRA_HEIGHT = 41;
var g_tiSpecReserve = 0;
var g_lyricsSpecH = 0;

var FINGERPRINT_KEYS = ['MAINPANEL', 'LAYOUT', 'COMPACTTITLEBAR', 'SIDEBARCOLLAPSED', 'SIDEBARWIDEBAR',
    'LIBRARYFILTER', 'LIBRARYFILTERWIDTH',
    'LIBRARYTREE', 'PLAYLISTPANELWIDTH', 'FILTERSPANEL', 'FILTER1', 'FILTER2', 'FILTER3', 'LYRICS',
    'NOWPLAYINGLIB', 'NOWPLAYINGPLAYLIST', 'NOWPLAYINGBIO', 'NOWPLAYINGLXBOX', 'RIGHTPLAYLISTWIDTH',
    'COVERPANELBIG', 'COVERPANELMINI', 'MINICONTROLBAR', 'SHOWTRACKINFOBIG', 'SHOWTRACKINFOSMALL',
    'TRACKINFOSLIB', 'TRACKINFOSPLAYLIST', 'TRACKINFOSBIO', 'TRACKINFOSLXBOX', 'TRACKINFOSMDROP',
    'NOWPLAYINGMDROP', 'TRACKINFOSTEXT', 'NOWPLAYINGMPV', 'TRACKINFOSMPV',
    'NOWPLAYINGTHEME', 'TRACKINFOSTHEME'];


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
    var plan = [];
    var w = window.Width, h = window.Height;
    if (w < 1 || h < 1) return;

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

    if (!(g_lyricsSpecH > 0)) g_lyricsSpecH = readLyricsSpecH();

    var fp = snapshot();
    if (fp !== null) {
        var layoutKey = w + ":" + h + ":" + fp + ":" + railExpandedWNow() + ":" + g_tiSpecReserve + ":" + g_lyricsSpecH;
        if (arg !== 'force' && layoutKey === previousLayout) return;
        previousLayout = layoutKey;
    }

    var mode = setting('MAINPANEL', 0), mini = setting('LAYOUT', 0);
    var compact = setting('COMPACTTITLEBAR', 0);
    applyWindowMinSize(!!mini);
    var railPanel = getPanel('Sidebar');
    var railOn = !mini && compact === 3 && !!railPanel;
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

    if (mdFullscreen) {
        for (var fi = 0; fi < panelCount; ++fi) {
            try { window.GetPanelByIndex(fi).Show(false); } catch (eF) {}
            var fk = g_slotKeys[fi] || ("#" + fi);
            var fs = g_panelState[fk] || (g_panelState[fk] = {});
            fs.on = false; fs.x = -1; fs.y = -1; fs.w = 0; fs.h = 0;
        }
        if (!panel('MilkDrop', 0, 0, w, h, true)) mdFullscreen = false;
        else { applyPlan(); return; }
    }

    if (videoFullscreen) {
        if (!getPanel('video')) videoFullscreen = false;
        else {
            for (var vi = 0; vi < panelCount; ++vi) {
                try { window.GetPanelByIndex(vi).Show(false); } catch (eV) {}
                var vk = g_slotKeys[vi] || ("#" + vi);
                var vs = g_panelState[vk] || (g_panelState[vk] = {});
                vs.on = false; vs.x = -1; vs.y = -1; vs.w = 0; vs.h = 0;
            }
            if (panel('video', 0, 0, w, h, true)) { applyPlan(); return; }
            videoFullscreen = false;
        }
    }

    if (!railOn && railPanel) {
        try { railPanel.Show(false); } catch (eSH) {}
    }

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

    function applyPlan() {
        var n = 0;
        try { n = window.GetPanelCount(); } catch (e0) { n = 0; }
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

    function mp(names, x, y, width, height, opaque) {
        return panel(names, x + railW, y, width, height, opaque);
    }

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
            var lyrics = setting('LYRICS', 5);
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
                var lyricsBodyH = bodyHeight - lyricsTitleHeight;
                var specH = g_lyricsSpecH > 0 ? g_lyricsSpecH : readLyricsSpecH();
                specH = Math.round(Math.max(40, Math.min(240, specH)));
                if (specH > lyricsBodyH - 24) specH = Math.max(0, lyricsBodyH - 24);
                mp('LyricsTitle', mainWidth - lyricsWidth, top, lyricsWidth, lyricsTitleHeight);
                mp('Lyrics', mainWidth - lyricsWidth, top + lyricsTitleHeight, lyricsWidth,
                    lyricsBodyH - specH);
                mp('LyricsSpec', mainWidth - lyricsWidth, top + bodyHeight - specH, lyricsWidth, specH);
            }

        } else if (mode === 4) {
            mp('MilkDrop', 0, top, mainWidth, bodyHeight, true) ||
                mp(['GraphicBrowser', 'BottomPlaylist', 'NowPlayingPlaylist'], 0, top, mainWidth, bodyHeight);

        } else if (mode === 5) {
            var vOn = videoNow();
            mode5Video = vOn;
            if (vOn) {
                var pv = mp('video', 0, top, mainWidth, bodyHeight, true);
                if (pv) {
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
            mp('ThemeSettings', 0, top, mainWidth, bodyHeight) ||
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
    }

    panel('TitleBar', 0, 0, w, top);
    if (railOn) panel('Sidebar', 0, top, railW, bodyHeight);

    applyPlan();
    if (tp) {
        try {
            var tiSlot = slotOf('TrackInfo');
            glassNowPlayingAt(g_slotKeys[tiSlot] || ("#" + tiSlot), tiSlot, true);
        } catch (eGT) {}
    }

    if (railOn) railReportPanels();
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

}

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
    if (fb.Window.IsMinimized) {
        g_wasMinimized = true;
        return;
    }
    var _w = window.Width, _h = window.Height;
    if (_w < 40 || _h < 40) {
        g_wasMinimized = true;
        return;
    }
    var restored = g_wasMinimized;
    var isFirstRestore = restored;
    if (restored) {
        g_wasMinimized = false;
        g_restoreUntil = Date.now() + 400;
    } else if (Date.now() < g_restoreUntil) {
        restored = true;
    }
    if (restored) {
        if (rsTimer) { clearTimeout(rsTimer); rsTimer = 0; }
        g_lastRestoreAt = Date.now();
        try { fwGlassAll(true, true); } catch (eGA) {}
        try { arrange('force'); } catch (eAF) {}
        if (isFirstRestore) { try { fwApplyCfg(); } catch (eC) {} }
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
    try { if (typeof fw_artInvalidate === 'function') fw_artInvalidate(); } catch (eI) {}
    try { if (fw_hostOn() && fw_source() !== 1) fwQueue(120, true); } catch (e) {}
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

function relayoutSoon() {
    window.SetTimeout(function () {
        try { fwGlassAll(false); } catch (eGA) {}
        try { arrange(); } catch (eA2) {}
    }, 0);
}

function on_notify_data(name, info) {
	if (typeof syncStateFromNotify === 'function' && syncStateFromNotify(name, info)) {
	}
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
    if (name === 'lyrics_spec_h') {
        var lsh = Math.round(Number(info));
        if (isFinite(lsh)) {
            lsh = Math.max(40, Math.min(240, lsh));
            if (lsh !== g_lyricsSpecH) {
                g_lyricsSpecH = lsh;
                relayoutSoon();
            }
        }
        return;
    }
    if (name === 'rail_expanded_w') {
        var rw = Math.round(Number(info));
        if (isFinite(rw) && rw >= 110 && rw <= 600 && rw !== g_railExpandedW) {
            g_railExpandedW = rw;
            relayoutSoon();
        }
        return;
    }
    if (name === 'eole_layout') { mdFullscreen = false; relayoutSoon(); return; }
    if (name === 'rail_query') {
        if (g_settingIndex === null) refreshSettingIndex();
        var rqOn = !setting('LAYOUT', 0) && setting('COMPACTTITLEBAR', 0) === 3 && !!getPanel('Sidebar');
        g_railStateSig = rqOn ? '1' : '0';
        try { window.NotifyOthers('rail_answer', g_railStateSig); } catch (eRA) {}
        try { window.NotifyOthers('rail_panels', railPanelsSig()); } catch (eRP) {}
        try { window.NotifyOthers('rail_width_query', true); } catch (eRWQ) {}
        return;
    }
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
        try { window.SetProperty("显示·深色布局", dv === 1); } catch (eLay) {}
        try { fw_isDark(true); } catch (eC) {}
        try { fwQueue(50); } catch (eTQ) {}
        try { window.Repaint(); } catch (eTR) {}
        return;
    }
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
var g_wasMinimized = false;
var g_restoreUntil = 0;
var g_lastRestoreAt = 0;
var fwBuilding = false;
var fwLastW = 0, fwLastH = 0;

function fwMakeKey(w, h) {
    var src = fw_pickSource();
    var key = [w, h, fw_isDark() ? 1 : 0, fw_source(), src.path || "-",
        fw_blurValue(), fw_maskAlpha(), fw_quality(),
        (typeof g_fwExtCover === 'string' ? g_fwExtCover : '')].join(":");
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
            bg = ((window.InstanceType === 1) ? window.GetColourDUI(1) : window.GetColourCUI(3)) | 0xff000000;
        } catch (eB) {}
        gr.FillSolidRect(0, 0, w, h, bg);
        return;
    }
    gr.SetSmoothingMode(0);
    fw_drawWallpaper(gr, w, h, fwImg);
}

var g_paintedOnce = false;
var g_startupGuardTicks = 0;
function startupGuardTick() {
    var vis = true, min = false, max = false;
    try { vis = (window.IsVisible !== false); } catch (eV) { vis = true; }
    try { min = !!fb.Window.IsMinimized; } catch (eM) { min = false; }
    try { max = !!fb.Window.IsMaximized; } catch (eX) { max = false; }
    if (max) return;                                
    if (vis && g_paintedOnce && !min) return;       
    if (g_startupGuardTicks >= 40) return;          
    g_startupGuardTicks++;
    try { fb.Window.Restore(); } catch (eR) { return; }
    window.SetTimeout(startupGuardTick, 150);
}
try { window.SetTimeout(startupGuardTick, 30); } catch (eGS) {}

window.SetTimeout(arrange, 30);
window.SetTimeout(arrange, 150);

window.SetTimeout(function () {
    try { fwSeedShared(); } catch (e) {}
    try { if (fw_hostOn()) fwQueue(0); } catch (eF) {}
}, 300);

window.SetInterval(function () {
    try { arrange(); } catch (e) {}
    try { if (!fwImg && !fwTimer && !fwTimer2 && fw_hostOn()) fwQueue(0); } catch (eF) {}
}, 4000);

try { utils.WriteTextFile(VIDEO_FS_REQ, '0'); } catch (eVR0) {}

function videoFsApply() {
    if (!getPanel('video')) return;           
    var want = false;
    try { want = String(utils.ReadTextFile(VIDEO_FS_REQ) || '').replace(/\s+/g, '') === '1'; } catch (eVR) { want = false; }
    if (want === videoFullscreen) return;
    videoFullscreen = want;
    try { fwGlassAll(false); } catch (eVG) {}
    try { arrange('force'); } catch (eVL) {}
}
window.SetInterval(videoFsApply, 500);

var VIDEO_FRAME_SIG = fb.ProfilePath + 'webview-ui\\.video_frame';
var g_vframeSeen = '';

function videoFrameApply() {
    if (!getPanel('video')) return;           
    var raw = '';
    try { raw = String(utils.ReadTextFile(VIDEO_FRAME_SIG) || '').replace(/\s+/g, ''); } catch (eVFA) { raw = ''; }
    if (!raw || raw === g_vframeSeen) return;
    g_vframeSeen = raw;
    try { fw_artInvalidate(); } catch (eVF1) {}
    try { fwQueue(0); } catch (eVF2) {}
}
window.SetInterval(videoFrameApply, 500);

