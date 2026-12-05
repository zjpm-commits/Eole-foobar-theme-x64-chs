/* 本面板使用 Direct2D 渲染：必须放在脚本第一行、任何 include / gdi.Font / gdi.Image 之前，
   否则会混入 GDI+ 对象导致绘制失效。D2D 下 gdi.* 工厂自动产出 D2D 资源；
   折叠态悬停灰圆用字形淡显，颜色 alpha 在 GDI 的 DrawText 里会被丢掉，靠 D2D 才生效。 */
window.DrawMode = 1;

/* ============================================================================
   折叠侧边栏 —— 第 4 种标题栏布局的左侧常驻入口
   ----------------------------------------------------------------------------
   这个面板由 DUI 布局里的一个 JSplitter 元素提供，caption / Name 必须是
   Sidebar：Eole_layout.js 用 window.GetPanel('Sidebar') 找它，并配合
   eole-settings\SIDEBARCOLLAPSED_0/1 两个条件决定要不要启用第 4 种布局。
   老三种标题栏布局里没有这张面板，本脚本根本不会跑，零影响。

   设计口径（与用户逐条拍板过的最终版一致）：
     * 展开态以 110px 为 100% 基准，之后每 +25% 加 20px
       （125%→130 / 150%→150 / 175%→170 / 200%→190），避免文字截断；
      折叠态宽度跟随 CoverPanel 的 bottom（47/54/72），不做鼠标拖宽；
     * 折叠态 8 个图标（折叠按钮 + 7 个入口）按侧栏宽度左右居中，间距随宽度等比放大；
     * 窗口宽度不足（< RAIL_BREAK_W + 展开宽度增量）时由 Eole_layout 自动折叠，
       本面板只按「自己被摆成多宽」决定画不画文字，不自己判断阈值；
     * 没有悬停展开、没有搜索框；展开/收起只在标题栏点 ☰；
     * 7 个入口常驻（含 MilkDrop / MPV），模式 6（主题设置）不隐藏侧栏，
       只把「主题设置」这一项点亮；
     * MilkDrop / MPV 不可用时点一下弹「未安装」，不切模式。

   图标整套改用 Segoe Fluent Icons 字形（E700/E8F1/E8FD/E8A5/E8D6/E9D9/E714/E713），
   不再往 img\icons\dark|white 里补 png：一套码位同时吃深浅两套配色和折叠态，
   还能随 DPI 清晰缩放。字体缺失时自动退回「只画文字」。
   ============================================================================ */

if (typeof GetGrey === 'undefined') {
    try { include(fb.ProfilePath + 'Eole\\js\\theme_common.js'); } catch (e0) {}
}
if (typeof panelSetting === 'undefined') {
    try { include(fb.ProfilePath + 'Eole\\js\\pss_switch.js'); } catch (e1) {}
}

try {
    window.DefinePanel('Sidebar', {
        author: 'Eole contributors / local adaptation',
        version: (typeof globalProperties !== 'undefined' && globalProperties.theme_version) ? globalProperties.theme_version : '',
        features: { drag_n_drop: false }
    });
} catch (eDefine) {}

var properties = {
    darklayout: window.GetProperty("显示·深色布局", false),
    stick2darklayout: false,
    /* theme_common 的 get_font() 会加这个偏移；没有它 g_fsize 会变 NaN */
    panelFontAdjustement: 0
};

var ww = 0, wh = 0;

/* 顶部折叠按钮：与 7 个入口共用同一行高，图标 F168（竖条+三横），展开 / 折叠都不换字形 */
var RAIL_HEADER_GLYPH = '\uF168';

/* 7 个入口：mode 对应 pss_switch.js 的 main_panel_state 0…6。
   图标整套用 Segoe Fluent Icons：E8F1 本地音乐 / E90B 播放列表 / E779 简介歌词 /
   E8D6 洛雪音源 / E9D9 可视效果 / E786 视频 / E713 主题设置。 */
var RAIL_ITEMS = [
    { mode: 0, label: '本地音乐', glyph: '\uE8F1' },
    { mode: 1, label: '播放列表', glyph: '\uE90B' },
    { mode: 2, label: '简介歌词', glyph: '\uE779' },
    { mode: 3, label: '洛雪音源', glyph: '\uE8D6' },
    { mode: 4, label: '可视效果',   glyph: '\uE9D9' },
    { mode: 5, label: '视频面板',     glyph: '\uE786' },
    { mode: 6, label: '主题设置', glyph: '\uE713' }
];

var g_rail = {
    hover: -1,
    hoverHeader: false,
    scroll: 0,
    scrollMax: 0,
    rowH: 44,
    gap: 2,
    iconH: 23,
    iconBox: 24,
    scale: 1,
    /* 展开态最长文字宽度（按当前字体实测），用来把「图标+文字」整组居中 */
    labelW: 0,
    labelSig: '',
    /* 已上报给 Eole_layout 的展开宽度；100% 为 110，高 DPI 按字号倍率放大 */
    expandedW: 110,
    /* MilkDrop / MPV 在不在：-1 未知（还没收到 Eole_layout 的答复）、0 不在、1 在 */
    mdOk: -1,
    mpvOk: -1,
    /* 「显示可视效果标签页」那条属性：0 = 洛雪音源入口不摆，1 = 摆 */
    lxOk: 1,
    /* 当前实际显示的入口（过滤后的列表，索引与绘制/命中一致） */
    items: []
};

/* 悬停提示：theme_common 的 oCursor 只记坐标，oTooltip 负责真正的原生 tooltip。
   折叠态只有图标，提示就是那排图标唯一的文字说明。 */
var g_cursor = new oCursor();
var g_tooltip = new oTooltip('rail');

/* 按属性过滤入口：洛雪音源被「设置... → 隐藏洛雪音源面板」关掉时，这一项直接不出现在侧栏 */
function railVisibleItems() {
    var list = [];
    for (var i = 0; i < RAIL_ITEMS.length; ++i) {
        var it = RAIL_ITEMS[i];
        if (it.mode === 3 && g_rail.lxOk === 0) continue;
        list.push(it);
    }
    return list;
}

var g_rail_glyphOk = true;
try { g_rail_glyphOk = !!utils.CheckFont('Segoe Fluent Icons'); } catch (eGlyph) { g_rail_glyphOk = true; }
/* 图标字体缓存：on_paint 每帧 new 一个 gdi.Font 开销太大，只在字号变化时重建 */
var g_rail_iconFont = null;
var g_rail_iconFontSize = -1;

function railIconFontSize() {
    try {
        if (typeof g_font !== 'undefined' && g_font.plus1 && g_font.plus1.Size > 0)
            return g_font.plus1.Size + 5;
    } catch (eSize) {}
    return 20;
}

function railEnsureIconFont() {
    if (!g_rail_glyphOk) return null;
    var size = railIconFontSize();
    if (!g_rail_iconFont || g_rail_iconFontSize !== size) {
        try {
            g_rail_iconFont = gdi.Font('Segoe Fluent Icons', size);
            g_rail_iconFontSize = size;
        } catch (eIF) {
            g_rail_iconFont = null;
            g_rail_iconFontSize = -1;
        }
    }
    return g_rail_iconFont;
}

/* 字体的实际高度才是纵向间距的下限：只按宽度放大，短窗口/高倍率会叠字 */
function railIconHeight() {
    var f = railEnsureIconFont(), h = 0;
    try { h = f ? Number(f.Height) : 0; } catch (eIH) { h = 0; }
    if (!(h > 0)) h = Math.round(railIconFontSize() * 1.2);
    return h;
}

function get_colors() {
    get_colors_global();
    /* 激活条用主题自己的提香红（图标同一色），深浅两套都不换 */
    colors.rail_accent = RGB(176, 91, 36);
    if (properties.darklayout || properties.stick2darklayout) {
        colors.rail_hover = GetGrey(255, 42);
        colors.rail_active = GetGrey(255, 26);
        colors.rail_scroll = GetGrey(255, 55);
        /* 折叠态灰圆与控制栏完全同色：悬停 255/50、按下档 255/80 */
        colors.rail_circle_hover = GetGrey(255, 50);
        colors.rail_circle_active = GetGrey(255, 80);
        /* 底部过渡带：与控制栏的接缝，参数与 graphicbrowser 一致（深色 0/70、高 65） */
        colors.rail_fade_1 = GetGrey(0, 70);
        colors.rail_fade_2 = GetGrey(0, 0);
        colors.rail_fade_h = 65;
    } else {
        colors.rail_hover = GetGrey(0, 22);
        colors.rail_active = GetGrey(0, 12);
        colors.rail_scroll = GetGrey(0, 110);
        colors.rail_circle_hover = GetGrey(0, 27);
        colors.rail_circle_active = GetGrey(0, 45);
        /* 底部过渡带：浅色比深色轻得多，高度也矮一半 */
        colors.rail_fade_1 = GetGrey(0, 10);
        colors.rail_fade_2 = GetGrey(0, 0);
        colors.rail_fade_h = 30;
    }
    colors.rail_txt = colors.normal_txt;
    colors.rail_txt_dim = colors.faded_txt;
}

/* 折叠态悬停阴影：与控制栏同一套做法——Segoe Fluent Icons 的 CircleFill（E978）字形淡显。
   E9A0 在字体里不存在（官方表里 E9A1 是 TapAndSend），误用会画成方框。
   系数按「和控制栏的圆一样大」定：折叠方块约 34px × 1.06 ≈ 36px，与控制栏 41×0.88 同直径。 */
var RAIL_HOVER_CIRCLE_GLYPH = '\uE978';
var RAIL_HOVER_CIRCLE_SCALE = 1.06;
var g_rail_circleFonts = {};

function railCircleFont(px) {
    px = Math.max(2, Math.round(px));
    if (typeof g_rail_circleFonts[px] === 'undefined') {
        try { g_rail_circleFonts[px] = g_rail_glyphOk ? gdi.Font('Segoe Fluent Icons', px) : null; }
        catch (eRC) { g_rail_circleFonts[px] = null; }
    }
    return g_rail_circleFonts[px];
}

/* 圆画在方块中心：绘制矩形放大到容得下字形布局盒，否则圆会被方块矩形裁掉上下边。
   字体缺字时返回 false，调用方退回原来的圆角矩形底色。 */
function railDrawHoverCircle(gr, r, col) {
    var px = Math.min(r.w, r.h) * RAIL_HOVER_CIRCLE_SCALE;
    var f = railCircleFont(px);
    if (!f) return false;
    var box = Math.ceil(Math.max(px * 1.6, r.w, r.h));
    var cx = r.x + r.w / 2, cy = r.y + r.h / 2;
    gr.DrawText(RAIL_HOVER_CIRCLE_GLYPH, f, col, cx - box / 2, cy - box / 2, box, box,
        DT_CENTER | DT_VCENTER | DT_SINGLELINE | DT_NOPREFIX);
    return true;
}

/* 展开态文字下划线：参考设置页「图标下方一条线」的口径——2px 高、宽度随文字实测、
   颜色用主题赭红，纵向压在文字底边之下、收在行内不越界。 */
function railDrawTextUnderline(gr, tx, text, font, r) {
    if (!font) return;
    var tw = 0;
    try { tw = Number(gr.CalcTextWidth(text, font)) || 0; } catch (eUW) { tw = 0; }
    if (!(tw > 0)) return;
    var maxW = Math.max(1, r.x + r.w - tx - 8);
    if (tw > maxW) tw = maxW;
    var th = 0;
    try { th = Number(gr.CalcTextHeight(text, font)) || 0; } catch (eUH) { th = 0; }
    if (!(th > 0)) { try { th = Number(font.Height) || 0; } catch (eUH2) { th = 0; } }
    if (!(th > 0)) th = Math.round((g_rail.iconH || 20) * 0.8);
    var lh = Math.max(2, Math.round(2 * (g_rail.scale || 1)));
    var ly = r.y + Math.round((r.h + th) / 2) + 2;
    if (ly + lh > r.y + r.h) ly = r.y + r.h - lh;
    gr.FillSolidRect(tx, ly, tw, lh, colors.rail_accent);
}

/* ---------------------------------------------------------------- 尺寸/布局 */

var RAIL_TOP_PAD = 10;

/* 字号倍率：100% 时 g_fsize≈12。侧栏行高、图标盒和间距都按它同比放大，
   不能只按侧栏宽度放大，否则高 DPI 下图标会挤在一起。 */
function railScale() {
    try {
        if (typeof g_fsize === 'number' && g_fsize > 0) return g_fsize / 12;
    } catch (eRS) {}
    var s = railIconFontSize() / 18;
    return s > 0 ? s : 1;
}

/* 展开宽度：100% 基准 110；每 +25% 加 20px，
   即 125/150/175/200 = 130/150/170/190。
   布局面板不在本脚本里，算好后主动上报，由 Eole_layout 重摆。 */
function railExpandedWidth() {
    var base = (typeof RAIL_W_EXPANDED === 'number') ? RAIL_W_EXPANDED : 110;
    var scale = railScale();
    return Math.max(base, Math.round(base + (scale - 1) * 80));
}
function railSyncExpandedWidth(force) {
    var want = railExpandedWidth();
    if (!force && want === g_rail.expandedW) return;
    g_rail.expandedW = want;
    try { window.NotifyOthers('rail_expanded_w', want); } catch (eRW) {}
}

/* 折叠态：间距同时跟随宽度、字号倍率和图标字高；展开态维持 2px。 */
function railItemGap(iconH, scale) {
    if (railExpanded() || ww <= 0) return 2;
    var base = (typeof RAIL_W_COLLAPSED === 'number' ? RAIL_W_COLLAPSED : 47);
    var byWidth = 2 * ww / Math.max(1, base);
    var byScale = 2 * (scale || 1);
    var byIcon = (iconH || railIconHeight()) * 0.08;
    return Math.max(2, Math.round(Math.max(byWidth, byScale, byIcon) * 10) / 10);
}

function railRecalc() {
    g_rail.items = railVisibleItems();
    var n = g_rail.items.length;
    var expanded = railExpanded();
    var scale = railScale();
    var iconH = railIconHeight();
    /* 图标盒按字高放大：固定 24px 在高倍率下会把字形左右裁掉 */
    var iconBox = Math.max(24, Math.round(iconH * 1.05));
    var gap = expanded ? 2 : railItemGap(iconH, scale);
    var rowH = Math.max(44, Math.round(44 * scale), iconH + 8);
    /* 折叠态优先把 8 行塞进当前高度，避免最后几个图标被面板底边遮住；
       实在塞不下（窗口极矮）再退回滚动，但不把行高压到图标以下 */
    if (!expanded) {
        var fitRowH = Math.floor((wh - n * gap) / (n + 1));
        if (fitRowH >= iconH + 8) rowH = Math.min(rowH, fitRowH);
    }
    g_rail.iconH = iconH;
    g_rail.iconBox = iconBox;
    g_rail.scale = scale;
    g_rail.gap = gap;
    g_rail.rowH = rowH;
    /* 折叠态：折叠按钮 + n 个入口作为一整列，从顶部起排；内容超出才滚动。
       展开态保持原来的顶部起排。 */
    var total = expanded
        ? rowH + RAIL_TOP_PAD + n * rowH + (n - 1) * gap
        : (n + 1) * rowH + n * gap;
    g_rail.scrollMax = Math.max(0, total - wh);
    if (g_rail.scroll > g_rail.scrollMax) g_rail.scroll = g_rail.scrollMax;
    if (g_rail.scroll < 0) g_rail.scroll = 0;
    if (g_rail.hover >= n) g_rail.hover = -1;
    railSyncExpandedWidth(false);
}

/* 折叠态每个入口的底块是圆角正方形：100% 32px 基准，
   按字号倍率同比放大，但折叠栏不跟着变宽，所以到「侧栏宽-4」封顶；
   行高不够时同样封顶，保证不盖住下一行。 */
function railCellSize() {
    var box = g_rail.iconBox || 24;
    var scale = g_rail.scale || railScale();
    var ideal = Math.max(32, Math.round(32 * scale), box + 4);
    var maxW = Math.max(1, ww - 4);
    var maxH = Math.max(1, g_rail.rowH || 44);
    return Math.max(1, Math.min(ideal, maxW, maxH));
}

function railCollapsedRowX() {
    return Math.max(0, Math.round((ww - railCellSize()) / 2));
}

/* 方形底块在整行里的垂直偏移：行高比方块大时上下留等量空隙 */
function railCellOffsetY() {
    return Math.max(0, Math.round(((g_rail.rowH || 44) - railCellSize()) / 2));
}

function railCellRadius(r) {
    return Math.max(6, Math.round((r.w || 24) * 0.22));
}

/* 展开态底块是整行，圆角也要跟字号一起放大，不能一直固定 6px */
function railExpandedRadius() {
    var rad = Math.round(6 * railScale());
    var rowH = g_rail.rowH || 44;
    return Math.max(6, Math.min(rad, Math.floor(rowH / 2)));
}

/* 展开态文字列宽度：用当前字体实测 8 项里最宽的一项（含顶部按钮）。
   只按字体签名缓存，字号或入口数量变化时重算。 */
function railMeasureLabels(gr, font) {
    if (!font) { g_rail.labelW = 0; g_rail.labelSig = ''; return; }
    var sig = '';
    try { sig = String(font.Size || 0) + '|' + String(font.Name || ''); } catch (eLS) { sig = ''; }
    sig += '|' + g_rail.items.length + '|' + g_rail.lxOk;
    if (sig === g_rail.labelSig) return;
    var maxW = 0;
    try {
        for (var i = 0; i < g_rail.items.length; ++i) {
            maxW = Math.max(maxW, gr.CalcTextWidth(g_rail.items[i].label, font));
        }
        maxW = Math.max(maxW, gr.CalcTextWidth('折叠边栏', font));
    } catch (eLC) {}
    g_rail.labelW = Math.max(0, Math.round(maxW));
    g_rail.labelSig = sig;
}

/* 展开态把「图标盒 + 10px 间距 + 最长文字」当作一个整体水平居中；
   8 行共用同一个左缘，所以图标列和文字左缘不会每行乱跳。 */
function railContentX() {
    var iconBox = g_rail.iconBox || 24;
    var total = iconBox + 10 + (g_rail.labelW || 0);
    return Math.max(8, Math.round((ww - total) / 2));
}

/* 图标盒：折叠态在方形底块内居中；展开态随「图标+文字」整组居中 */
function railIconX() {
    if (railExpanded()) return railContentX();
    var box = g_rail.iconBox || 24;
    var cell = railCellSize();
    return Math.max(0, Math.round((ww - cell) / 2 + (cell - box) / 2));
}

function railHeaderRect() {
    if (!railExpanded()) {
        var c = railCellSize();
        return { x: railCollapsedRowX(), y: railCellOffsetY() - g_rail.scroll, w: c, h: c };
    }
    return { x: 8, y: 0, w: Math.max(32, ww - 8), h: g_rail.rowH };
}

function railItemRect(i) {
    if (!railExpanded()) {
        var c = railCellSize();
        return {
            x: railCollapsedRowX(),
            y: (i + 1) * (g_rail.rowH + g_rail.gap) - g_rail.scroll + railCellOffsetY(),
            w: c, h: c
        };
    }
    return {
        x: 8,
        y: g_rail.rowH + RAIL_TOP_PAD + i * (g_rail.rowH + g_rail.gap) - g_rail.scroll,
        w: Math.max(1, ww - 8), h: g_rail.rowH
    };
}

/* 顶部折叠按钮的命中区：折叠态与圆角方形一致，展开态图标 + 文字整条都算按钮 */
function railHeaderHit(x, y) {
    var r = railHeaderRect();
    if (y < r.y || y >= r.y + r.h) return false;
    /* 折叠态命中区与圆角方形底块一致，展开态仍是整行按钮 */
    return (x >= r.x && x < r.x + r.w);
}

/* 展开 / 折叠只看自己被摆成多宽：布局给展开宽度（110/130/150/170/190）就带文字，
   给折叠宽度（47/54/72）就只留图标 */
function railExpanded() { return ww >= 100; }

function railItemAt(x, y) {
    if (x < 0 || x >= ww || y < 0 || y >= wh) return -1;
    for (var i = 0; i < g_rail.items.length; ++i) {
        var r = railItemRect(i);
        if (y >= r.y && y < r.y + r.h &&
            (railExpanded() || (x >= r.x && x < r.x + r.w))) return i;
    }
    return -1;
}

/* ---------------------------------------------------------------- 绘制 */

function railDrawItem(gr, i, iconFont, labelFont) {
    var item = g_rail.items[i];
    if (!item) return;
    var r = railItemRect(i);
    if (r.y + r.h < 0 || r.y > wh) return;

    var mode = (typeof main_panel_state !== 'undefined') ? Number(main_panel_state.value) : -1;
    var active = (mode === item.mode);
    var hover = (g_rail.hover === i);
    /* 折叠态：圆角正方形底块；展开态：整行文字条，圆角随字号放大 */
    var rad = railExpanded() ? railExpandedRadius() : railCellRadius(r);
    var iconBox = g_rail.iconBox || 24;
    var iconX = railIconX();

    if (railExpanded()) {
        /* 展开态：阴影只垫在图标那一块，直径取折叠态同一个方块边长，两态完全一样大 */
        var cs = railCellSize();
        var iconRect = {
            x: Math.round(iconX + (iconBox - cs) / 2),
            y: Math.round(r.y + (r.h - cs) / 2),
            w: cs, h: cs
        };
        if (active) railDrawHoverCircle(gr, iconRect, colors.rail_circle_active);
        else if (hover) railDrawHoverCircle(gr, iconRect, colors.rail_circle_hover);
    } else {
        if (active) {
            /* 选中态底色同样字符化：折叠态画灰圆 */
            if (!railDrawHoverCircle(gr, r, colors.rail_circle_active))
                gr.FillRoundRect(r.x, r.y, r.w, r.h, rad, rad, colors.rail_active);
        } else if (hover) {
            if (!railDrawHoverCircle(gr, r, colors.rail_circle_hover))
                gr.FillRoundRect(r.x, r.y, r.w, r.h, rad, rad, colors.rail_hover);
        }
    }
    /* 左侧激活条：与 Win11 播放器同款，3px、上下各缩 6px */
    if (active) gr.FillSolidRect(0, r.y + 6, 3, Math.max(1, r.h - 12), colors.rail_accent);

    var txt = active ? colors.normal_txt : colors.rail_txt;
    /* 折叠态图标盒就是方形底块；展开态仍是左侧图标盒 + 右侧文字 */
    var drawX = railExpanded() ? iconX : r.x;
    var drawW = railExpanded() ? iconBox : r.w;
    var drawY = railExpanded() ? r.y + Math.round((r.h - iconBox) / 2) : r.y;
    var drawH = railExpanded() ? iconBox : r.h;
    if (iconFont) {
        gr.DrawText(item.glyph, iconFont, txt, drawX, drawY, drawW, drawH,
            DT_CENTER | DT_VCENTER | DT_SINGLELINE | DT_NOPREFIX);
    }
    if (railExpanded() && labelFont) {
        var tx = iconX + iconBox + 10;
        var tw = Math.max(10, r.x + r.w - tx - 8);
        /* 展开态把整行底色换成文字下划线（悬停 / 选中都画） */
        if (active || hover) railDrawTextUnderline(gr, tx, item.label, labelFont, r);
        gr.DrawText(item.label, labelFont, txt, tx, r.y, tw, r.h,
            DT_LEFT | DT_VCENTER | DT_SINGLELINE | DT_NOPREFIX | DT_END_ELLIPSIS);
    }
}

function railDrawScrollbar(gr) {
    if (g_rail.scrollMax <= 0) return;
    var w = 4, x = ww - 6;
    var total = wh + g_rail.scrollMax;
    var thumbH = Math.max(24, Math.round(wh * wh / total));
    var thumbY = Math.round((wh - thumbH) * (g_rail.scroll / g_rail.scrollMax));
    try { gr.FillRoundRect(x, thumbY, w, thumbH, 2, 2, colors.rail_scroll); } catch (eSB) {
        gr.FillSolidRect(x, thumbY, w, thumbH, colors.rail_scroll);
    }
}

function on_paint(gr) {
    try {
        if (typeof fw_sharedOn === 'function' && fw_sharedOn() &&
            window.SupportPseudoTransparency !== true) window.SupportPseudoTransparency = true;
    } catch (ePT) {}
    if (!ww || !wh || ww < 8 || wh < 8) return;

    /* 有全屏壁纸时跟其它面板一样透出去；否则自己铺面板底色 */
    if (window.SupportPseudoTransparency !== true) {
        try { gr.FillSolidRect(0, 0, ww, wh, colors.normal_bg); } catch (eBG) {}
    }
    gr.SetTextRenderingHint(globalProperties.TextRendering);

    var labelFont = (typeof g_font !== 'undefined' && g_font.plus1) ? g_font.plus1 : null;
    /* 字体倍率变化时 on_size 不一定触发，按实际字高补一次重排 */
    var iconHNow = railIconHeight();
    var scaleNow = railScale();
    if (g_rail.iconH !== iconHNow || g_rail.scale !== scaleNow) railRecalc();
    /* 展开态先量一次最长文字，供「图标+文字」整组居中 */
    railMeasureLabels(gr, labelFont);
    var iconFont = railEnsureIconFont();
    for (var i = 0; i < g_rail.items.length; ++i) railDrawItem(gr, i, iconFont, labelFont);
    railDrawHeader(gr, iconFont, labelFont);
    /* 底部过渡带：和 graphicbrowser 一样盖在内容上，凸显与控制栏的边界 */
    try {
        var fadeH = Math.min(colors.rail_fade_h, wh);
        if (fadeH > 0)
            gr.FillGradRect(0, wh - fadeH, ww, fadeH, 90, colors.rail_fade_2, colors.rail_fade_1, 1);
    } catch (eFade) {}
    railDrawScrollbar(gr);
}

/* ---------------------------------------------------------------- 鼠标 */

function railWarn(kind) {
    var msg = (kind === 'milkdrop')
        ? 'MilkDrop 入口不可用：这套布局里没有 caption 为 MilkDrop 的 JS 面板。'
        : '视频面板入口不可用：未安装 foo_ui_webview2 组件，或布局里没有 caption 为 video 的视频面板。';
    try { fb.ShowPopupMessage(msg, '折叠侧边栏'); } catch (eWarn) { console.log('[sidebar] ' + msg); }
}

/* 顶部折叠按钮：与 7 个入口共用一行高度；折叠态图标随侧栏宽度左右居中 */
function railDrawHeader(gr, iconFont, labelFont) {
    var r = railHeaderRect();
    var iconX = railIconX();
    var iconBox = g_rail.iconBox || 24;
    /* 展开态：阴影只垫图标那一块（与折叠态同一套字符灰圆），文字用下划线表示悬停；
       折叠态：只剩图标，用一个和入口一致的字符灰圆底块 */
    if (g_rail.hoverHeader) {
        if (railExpanded()) {
            /* 与折叠态同直径：方块边长取 railCellSize() */
            var csH = railCellSize();
            var hIconRect = {
                x: Math.round(iconX + (iconBox - csH) / 2),
                y: Math.round(r.y + (r.h - csH) / 2),
                w: csH, h: csH
            };
            railDrawHoverCircle(gr, hIconRect, colors.rail_circle_hover);
        } else {
            var rad = railCellRadius(r);
            /* 折叠态与入口同一套字符灰圆（与控制栏同色），字体缺字才退回圆角方块 */
            if (!railDrawHoverCircle(gr, r, colors.rail_circle_hover))
                gr.FillRoundRect(r.x, r.y, r.w, r.h, rad, rad, colors.rail_hover);
        }
    }
    var drawX = railExpanded() ? iconX : r.x;
    var drawW = railExpanded() ? iconBox : r.w;
    var drawY = railExpanded() ? r.y + Math.round((r.h - iconBox) / 2) : r.y;
    var drawH = railExpanded() ? iconBox : r.h;
    if (iconFont) {
        gr.DrawText(RAIL_HEADER_GLYPH, iconFont, colors.rail_txt, drawX, drawY, drawW, drawH,
            DT_CENTER | DT_VCENTER | DT_SINGLELINE | DT_NOPREFIX);
    }
    /* 展开态在图标右侧补一行字，起点与下面各入口的文字同一条竖线 */
    if (railExpanded() && labelFont) {
        var tx = iconX + iconBox + 10;
        if (g_rail.hoverHeader) railDrawTextUnderline(gr, tx, '折叠边栏', labelFont, r);
        gr.DrawText('折叠边栏', labelFont, colors.rail_txt, tx, r.y, Math.max(10, ww - tx - 8), r.h,
            DT_LEFT | DT_VCENTER | DT_SINGLELINE | DT_NOPREFIX | DT_END_ELLIPSIS);
    }
}

/* 点击顶部按钮：写折叠偏好 + 通知布局重排。展开前挡一下过窄的窗口（同标题栏原先的口径） */
function railToggleCollapse() {
    var pref = 0;
    try { pref = (typeof railCollapsePref === 'function') ? railCollapsePref() : 0; } catch (eP0) { pref = 0; }
    if (pref < 0) pref = 0;
    var next = (pref === 1) ? 0 : 1;
    if (next === 0) {
        var winW = 0;
        try { winW = Number(fb.Window.Width) || 0; } catch (eWW) { winW = 0; }
        var want = railExpandedWidth();
        var baseW = (typeof RAIL_W_EXPANDED === 'number') ? RAIL_W_EXPANDED : 110;
        var brk = (typeof RAIL_BREAK_W === 'number' ? RAIL_BREAK_W : 800) +
            Math.max(0, want - baseW);
        if (winW > 0 && winW < brk) {
            try {
                fb.ShowPopupMessage('窗口太窄：展开 ' + want + 'px 侧栏会让主区过窄。\n请把窗口拉宽到 ' +
                    brk + 'px 以上再展开。', '折叠侧边栏');
            } catch (ePM) {}
            return;
        }
    }
    try { if (typeof railCollapsePrefSet === 'function') railCollapsePrefSet(next); } catch (ePS) {}
    try { window.NotifyOthers('eole_layout', true); } catch (eEL) {}
    window.Repaint();
}

function railSelect(i) {
    var item = g_rail.items[i];
    if (!item) return;
    /* 未安装的入口只提示、不切模式（切过去也只会看到一块兜底空面板） */
    if (item.mode === 4 && g_rail.mdOk === 0) { railWarn('milkdrop'); return; }
    if (item.mode === 5 && g_rail.mpvOk === 0) { railWarn('mpv'); return; }
    if (typeof main_panel_state === 'undefined') return;
    if (Number(main_panel_state.value) === item.mode) return;
    try { main_panel_state.setValue(item.mode); } catch (eSet) {}
    window.Repaint();
}

/* 悬停提示。展开态本来就有文字标签，不弹；折叠成图标条后才靠它补文字。
   未安装的可视效果 / 视频面板顺带标一句，省得点了才发现切不过去。 */
function railTooltipRefresh(hdr, idx) {
    try {
        if (!g_tooltip) return;
        /* 展开态本来就有文字标签，不用再提示；只有折叠成图标条时才需要 */
        if (railExpanded()) { g_tooltip.Deactivate(); return; }
        var delay = 500;
        try { if (globalProperties && globalProperties.tooltip_button_delay > 0) delay = globalProperties.tooltip_button_delay; } catch (eDelay) {}
        if (hdr) {
            g_tooltip.ActivateDelay('展开侧边栏',
                g_cursor.x + 10, g_cursor.y + 20, delay, 0, false, 'rail_header');
            return;
        }
        if (idx >= 0 && idx < g_rail.items.length) {
            var it = g_rail.items[idx];
            var txt = it.label;
            if (it.mode === 4 && g_rail.mdOk === 0) txt += '（未安装）';
            else if (it.mode === 5 && g_rail.mpvOk === 0) txt += '（未安装）';
            g_tooltip.ActivateDelay(txt, g_cursor.x + 10, g_cursor.y + 20, delay, 0, false, 'rail_item_' + it.mode);
            return;
        }
        g_tooltip.Deactivate();
    } catch (eTip) {}
}

function on_mouse_move(x, y) {
    try { g_cursor.onMouse('move', x, y); } catch (eCur0) {}
    var hdr = railHeaderHit(x, y);
    var h = hdr ? -1 : railItemAt(x, y);
    if (hdr !== g_rail.hoverHeader || h !== g_rail.hover) {
        g_rail.hoverHeader = hdr;
        g_rail.hover = h;
        railTooltipRefresh(hdr, h);
        window.Repaint();
    }
    try { window.SetCursor((hdr || h >= 0) ? IDC_HAND : IDC_ARROW); } catch (eCur) {}
}

function on_mouse_leave() {
    try { g_cursor.onMouse('leave', 0, 0); } catch (eCur1) {}
    try { if (g_tooltip) g_tooltip.Deactivate(); } catch (eTip0) {}
    if (g_rail.hover !== -1 || g_rail.hoverHeader) {
        g_rail.hover = -1;
        g_rail.hoverHeader = false;
        window.Repaint();
    }
}

function on_mouse_lbtn_up(x, y) {
    /* 点下去就收起提示，别让它在切换动静里挂着 */
    try { if (g_tooltip) g_tooltip.Deactivate(); } catch (eTip1) {}
    if (railHeaderHit(x, y)) { railToggleCollapse(); return; }
    var i = railItemAt(x, y);
    if (i >= 0) railSelect(i);
}

function on_mouse_wheel(step) {
    if (g_rail.scrollMax <= 0) return;
    var delta = (typeof step === 'number') ? step : 0;
    if (!delta) return;
    g_rail.scroll -= delta * 40;
    if (g_rail.scroll < 0) g_rail.scroll = 0;
    if (g_rail.scroll > g_rail.scrollMax) g_rail.scroll = g_rail.scrollMax;
    window.Repaint();
}

/* ---------------------------------------------------------------- 回调 */

function on_size(w, h) {
    ww = w;
    wh = h;
    railRecalc();
    window.Repaint();
}

function on_font_changed() {
    g_rail_iconFont = null;
    g_rail_iconFontSize = -1;
    try { get_font(); } catch (eF) {}
    railRecalc();
    window.Repaint();
}

function on_notify_data(name, info) {
    /* 模式 / 面板私有状态从别的面板同步过来（含 main_panel_state） */
    if (typeof syncStateFromNotify === 'function' && syncStateFromNotify(name, info)) {
        window.Repaint();
    }
    /* Eole_layout 问「展开态实际要多宽」：强制回一次，避免布局先加载时丢掉初值 */
    if (name === 'rail_width_query') {
        railSyncExpandedWidth(true);
        return;
    }
    /* Eole_layout 报「MilkDrop / MPV 在不在」：格式 "md|mpv" */
    if (name === 'rail_panels') {
        var s = String(info === undefined ? '' : info);
        var parts = s.split('|');
        g_rail.mdOk = (parts[0] === '1') ? 1 : (parts[0] === '0' ? 0 : -1);
        g_rail.mpvOk = (parts.length > 1) ? ((parts[1] === '1') ? 1 : (parts[1] === '0' ? 0 : -1)) : -1;
        window.Repaint();
        return;
    }
    /* 标题栏报「洛雪音源入口要不要摆」（对应「设置... → 隐藏洛雪音源面板」）：
       关掉时这一项从侧栏里拿掉，其余入口顺势上移，而不是留在那儿点了没反应。 */
    if (name === 'rail_lxbox_visible') {
        var lxOn = (info === true || String(info) === '1' || Number(info) === 1) ? 1 : 0;
        if (lxOn !== g_rail.lxOk) {
            g_rail.lxOk = lxOn;
            railRecalc();
            window.Repaint();
        }
        return;
    }
    switch (name) {
        case 'eole_layout':
            window.Repaint();
            break;
        case 'set_font':
            globalProperties.fontAdjustement = info;
            window.SetProperty("全局·字体调整", globalProperties.fontAdjustement);
            try { get_font(); } catch (eSF) {}
            railRecalc();
            window.Repaint();
            break;
        case 'global_dark_theme':
        case 'wayne_dark_theme':
            properties.darklayout = !!info;
            window.SetProperty("显示·深色布局", properties.darklayout);
            get_colors();
            window.Repaint();
            break;
        case 'colors':
            globalProperties.colorsMainPanel = info;
            window.SetProperty("全局·主面板配色", globalProperties.colorsMainPanel);
            get_colors();
            window.Repaint();
            break;
        case 'fullscreenWallpaper':
            try { window.SupportPseudoTransparency = !!info; } catch (eFS) {}
            window.Repaint();
            break;
        case 'fullscreenWallpaperRepaint':
            window.Repaint();
            break;
        case 'fw_values':
            try { fw_adopt(info); } catch (eFV) {}
            window.Repaint();
            break;
    }
}

/* ---------------------------------------------------------------- 启动 */

function railEnsureMarker() {
    try {
        if (typeof railCollapsePref === 'function' && railCollapsePref() < 0) {
            if (typeof railCollapsePrefSet === 'function') railCollapsePrefSet(0);
            try { window.NotifyOthers('eole_layout', true); } catch (eEL) {}
        }
    } catch (eMk) {}
}

(function railInit() {
    try { get_font(); } catch (eF0) {}
    /* 深浅初值：优先问公共库（和各面板同一套判定），拿不到再退回面板属性 */
    try { if (typeof fw_isDark === 'function') properties.darklayout = !!fw_isDark(); } catch (eDk) {}
    get_colors();
    /* 标记文件：本面板一加载就补一份，Eole_layout 的双保险判断才稳定 */
    railEnsureMarker();
    /* 问 Eole_layout「MilkDrop / MPV 在不在」，答复随时会来 */
    try { window.NotifyOthers('rail_query', true); } catch (eQ) {}
    /* 问标题栏一次「显示可视效果标签页」：决定「洛雪音源」这一项摆不摆 */
    try { window.NotifyOthers('rail_lxbox_query', true); } catch (eQ3) {}
    window.SetTimeout(function () { try { window.NotifyOthers('rail_query', true); } catch (eQ2) {} }, 900);
    window.SetTimeout(function () { try { window.NotifyOthers('rail_lxbox_query', true); } catch (eQ4) {} }, 900);
    railRecalc();
    window.Repaint();
})();
