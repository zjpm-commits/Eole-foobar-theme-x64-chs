// Restore Eole header controls hidden in the original FCL preset.
// ---------------------------------------------------------------------------
var HEADER_BTN_KEYS = [
    ["显示·显示明暗切换按钮", "_DISPLAY: show light switch btn"],
    ["显示·显示全屏按钮",     "_DISPLAY: show fullscreen btn"],
    ["显示·显示布局配置按钮", "_DISPLAY: show configure layout btn"],
    ["显示·显示右侧栏按钮",   "_DISPLAY: show right sidebar btn"],
    ["显示·显示正在播放按钮", "_DISPLAY: show now playing btn"]
];

if (!window.GetProperty("Eole 标题栏控制项 v1", false)) {
    HEADER_BTN_KEYS.forEach(function (pair) { window.SetProperty(pair[0], true); });
    window.SetProperty("显示·迷你主菜单按钮", false);
    window.SetProperty("Eole 标题栏控制项 v1", true);
}

try {
    HEADER_BTN_KEYS.forEach(function (pair) {
        var oldVal = window.GetProperty(pair[1], null);
        if (oldVal === null || oldVal === undefined) return;
        var cur = window.GetProperty(pair[0], null);
        if (cur === null || cur === undefined) window.SetProperty(pair[0], oldVal);
        window.SetProperty(pair[1], null);
    });
} catch (e) {}
var colors = {};

var properties = {
	panelName: 'title_bar',
	Remember_previous_state: window.GetProperty("启动时恢复面板状态(可视效果页除外)", false),
	background_color: window.GetProperty("背景颜色", "255-255-255"),
	fullMode_savedwidth: window.GetProperty("完整模式·保存宽度", 1100),
	fullMode_pmanagerheight: window.GetProperty("完整模式·播放列表管理器保存高度", 820),
	miniMode_savedwidth: window.GetProperty("迷你模式·保存宽度", 300),
	miniMode_playlistheight: window.GetProperty("迷你模式·播放列表保存高度", 380),
	autosearch: window.GetProperty("显示·自动搜索", true),
	miniMode_defaultwidth:300,
	miniMode_defaultheight:380,
	fullMode_defaultwidth:1100,
	fullMode_defaultheight:820,
	fullMode_minwidth:600,
	fullMode_minheight:500,
	fullcontrolsHeight:72,
	compactNoTrackcontrolsHeight:47,
	compactcontrolsHeight:54,
	minicontrolsHeight:51,
	miniNoTrackcontrolsHeight:43,
	full_titlebar_height:64,
	minimode_titlebar_height:64,
	compact_titlebar_height:36,
	compact_titlebar_big_height:50,	
	searchHistory_max_items: window.GetProperty("搜索历史最大条数", 6),
	library_dark_theme: window.GetProperty("媒体库·深色主题", false),
	playlists_dark_theme: window.GetProperty("播放列表·深色主题", false),
	bio_dark_theme: window.GetProperty("艺术家简介·深色主题", false),
	bio_stick2darklayout: window.GetProperty("艺术家简介·跟随深色布局",false),
	visualization_dark_theme: window.GetProperty("可视效果·深色主题", false),
	minimode_dark_theme: window.GetProperty("迷你模式·深色主题", false),
	show_visualization: window.GetProperty("属性·显示可视效果标签页", true),
	showwallpaper: window.GetProperty("显示·显示壁纸", false),
	wallpapermode: window.GetProperty("系统·壁纸模式", 0),
	wallpaperblurred: window.GetProperty("显示·壁纸模糊", true),
	wallpaperdisplay: window.GetProperty("显示·壁纸(0=填充 1=适应 2=拉伸)", 0),
	darklayout: window.GetProperty("显示·深色布局", false),
	darklayout_follow_cui: window.GetProperty("显示·深色布局跟随CUI", false),
	tracktitle_ontop: window.GetProperty("显示·曲目标题", true),
	tracktitle_format: window.GetProperty("显示·曲目标题格式", "[%artist%  -  ][%album%[  -  %tracknumber%] : ]%title%[  -  %date%]"),
	showRightSidebarBtn: window.GetProperty("显示·显示右侧栏按钮", true),
	showConfigLayoutBtn: window.GetProperty("显示·显示布局配置按钮", true),	
	showLightswitchBtn: window.GetProperty("显示·显示明暗切换按钮", true),
	showPanelBtnText: window.GetProperty("显示·显示面板按钮文字", true),
	showNowPlayingBtn: window.GetProperty("显示·显示正在播放按钮", true),
	showFullscreenBtn: window.GetProperty("显示·显示全屏按钮", true),
	/* 主题设置按钮：快捷进主区模式 6（设置面板）。默认显示，和其它按钮同源开关 */
	showThemeSettingsBtn: window.GetProperty("显示·显示主题设置按钮", true),
	LightswitchBtnGlobal: window.GetProperty("显示·全局明暗切换按钮", true),
	savedFilterState: window.GetProperty("属性·已保存的筛选状态", -1),
	SuperCompact_titlebar: window.GetProperty("属性·精简面板按钮", false),
	panelFontAdjustement: 0,      /* 各自 -1：1 → 0 */
	toUpperCase: window.GetProperty("显示·面板按钮文字大写", false),
	alwaysShowSearch: window.GetProperty("显示·始终显示搜索框", true),
	/* 框外那颗“显示/隐藏搜索框”按钮：勾选＝显示，不勾＝不显示。默认不显示——
	   标题栏搜索使用率低、各子面板自带搜索栏；需要时到“设置... → 按钮...”
	   或主题设置页「标题栏按钮」里点亮。与 alwaysShowSearch 是两件事，互不控制。 */
	showSearchBtn: window.GetProperty("显示·搜索按钮", false),
	mini_mainmenu_button: window.GetProperty("显示·迷你主菜单按钮", false),
}
if(globalProperties.deleteDiskCache) {
	delete_full_cache();
}

/* ============================================================================
   第 4 种标题栏形态：折叠侧边栏（左侧 Sidebar 面板 + 单行标题栏）
   ----------------------------------------------------------------------------
   四种形态由 compacttitlebar 一个值决定：0 标准两行(64) / 1 常规紧凑(36) /
   2 加宽紧凑(50) / 3 折叠侧边栏。第 4 种的标题栏就是「紧凑标题栏减掉主区入口
   按钮」：同一套按钮、同一套字体与内距、同样的 36 / 4K 适配 50 高度，左侧多一个
   折叠侧栏的箭头，主菜单按钮随之后移。实现上不另画一套，而是把 compact 的读写
   在 rail 态虚拟成 1 或 2（见下面的 isEqual 补丁），让 pss 原有那套紧凑绘制
   原样跑起来，再藏掉 Library / Playlists / Artist_Bio / Visualization 四个入口。
   ============================================================================ */
var g_railMode = false;
var g_railPanelState = -1;  /* 布局里有没有 Sidebar 面板：-1 未知 / 0 没有 / 1 有 */
var g_railAnswer = -1;      /* 布局对「是不是第 4 种形态」的回答：-1 还没答 / 0 不是 / 1 是 */

/* 第 4 种形态在视觉上等同于「常规紧凑」或「加宽紧凑」：
   把 compact_titlebar 的比较函数在 rail 态虚拟成 1 / 2，pss 那套紧凑绘制就会
   按同一套高度、字号、内距、窗口键尺寸跑，不需要另写一份。 */
function railWideNow() {
	try { return (typeof railWidePref === 'function') && railWidePref() === 1; } catch (eRW) { return false; }
}
/* 第 4 种形态的判定：设置里选 3、不在迷你布局、且布局没有明确答复「没有 Sidebar」。
   以前这里靠 g_railMode，而它要等布局答复，首帧必然还是 false，紧凑栏就会先把四个
   主区入口画出来再隐藏。现在直接看设置 + 三态答复（-1 未知也按第 4 形态画），
   标题栏从第一帧起就是最终档位，不需要"先画后擦"。 */
function railTitleMode() {
	try {
		if (Number(compact_titlebar.value) !== 3) return false;
		if (layout_state.isEqual(1)) return false;
		return g_railAnswer !== 0;
	} catch (eRTM) { return false; }
}
(function () {
	try {
		var _railEq = compact_titlebar.isEqual, _railAct = compact_titlebar.isActive;
		compact_titlebar.isEqual = function (v) {
			var n = Number(v);
			/* 3 是真实档位，必须原样回答，否则 railTitleMode 自己会判不出来 */
			if (n === 3) return (Number(this.value) === 3);
			if (railTitleMode()) return (n === (railWideNow() ? 2 : 1));
			return _railEq.apply(this, arguments);
		};
		compact_titlebar.isActive = function () {
			if (railTitleMode()) return true;
			return _railAct.apply(this, arguments);
		};
	} catch (eRailPatch) {}
})();

function railAskState() {
	try { window.NotifyOthers('rail_query', true); } catch (eRQ) {}
}

/* 同步问布局「有没有 Sidebar 面板」。NotifyOthers 是同步派发，发完就能读到答案；
   布局脚本没应答（-1）时按"有"处理，让用户自己去试，别把能用的布局拦下来。 */
function railPanelQuery() {
	g_railPanelState = -1;
	try { window.NotifyOthers('rail_panel_query', true); } catch (eRPQ) {}
	return g_railPanelState;
}

/* 本机现在的侧栏标题栏高度：36（同常规紧凑）/ 50（4K 适配后同加宽紧凑） */
function railBarH() {
	try {
		if (railWideNow()) return (properties.compact_titlebar_big_height || 50);
		return (properties.compact_titlebar_height || 36);
	} catch (eBH) { return railWideNow() ? 50 : 36; }
}

/* 折叠按钮已经搬到侧栏面板顶部（见 sidebar_rail.js），标题栏只留曲目信息。
   按钮、窗口键、右侧小开关图标全部由 pss 那套紧凑绘制负责，这里不再另画。 */
function railPaintExtras(gr) {
	var h = railBarH();
	/* 搜索框展开时：曲目信息让位给输入框 */
	var searchOpen = false;
	try { searchOpen = !!(g_searchbox && !g_searchbox.hide); } catch (eSO0) { searchOpen = false; }
	var txt = (colors && colors.normal_txt) ? colors.normal_txt : GetGrey(0);

	/* 曲目信息：紧凑栏原来不画文字，这里补在左侧按钮组与右侧开关之间 */
	var leftW = 0;
	try { leftW = rail_btns.getWidth(); } catch (eLW) { leftW = 0; }
	var rightW = 0;
	try { rightW = window_btns.getWidth(); } catch (eRW2) { rightW = 0; }
	var infoX = leftW + 12;
	var infoW = Math.max(0, ww - rightW - infoX - 12);
	var infoFont = null;
	try { infoFont = railWideNow() ? g_font.plus1 : g_font.normal; } catch (eIF) { infoFont = null; }
	/* 搜索框展开时整条让给输入框：曲目信息不画，就和紧凑栏「点搜索后藏入口」同一个口径；
	   曲目信息开关（菜单 1800）在 rail 态可点，关掉就只剩按钮 */
	if (infoFont && infoW > 30 && properties.tracktitle_ontop && !searchOpen) {
		gr.GdiDrawText(caption_title, infoFont, txt, infoX, 0, infoW, h,
			DT_LEFT | DT_VCENTER | DT_SINGLELINE | DT_NOPREFIX | DT_END_ELLIPSIS);
	}
}

/* 第一次进第 4 种形态时补一次「显示曲目信息」：之前紧凑模式把这项置灰，
   很多人的属性是关的，切过来就整条空白。只初始化一次，之后完全听用户开关。 */
var RAIL_PROP_INIT = '显示·折叠侧边栏·标题信息已初始化';
function railFirstInit() {
	try {
		if (Number(window.GetProperty(RAIL_PROP_INIT, 0)) === 1) return;
		window.SetProperty(RAIL_PROP_INIT, 1);
		if (!properties.tracktitle_ontop) {
			properties.tracktitle_ontop = true;
			window.SetProperty("显示·曲目标题", true);
		}
		window.Repaint();
	} catch (eRFI) {}
}

var scheduler = {
	shutdown_after_current: false,
	shutdown_after_playlist: false,
	hibernate_after_current: false,
	hibernate_after_playlist: false
}
var g_searchbox = null;
var g_fsize=12;
var cSearchBox = {};
var g_genre_cache = null;
var main_panel_btns = null;
var rail_btns = null;        /* 第 4 种形态自己的按钮组（不含四个主区入口） */
/* 明暗切换按钮的连击闸门：双击事件已取消，但双击仍会产生第二次 lbtn_up。 */
var g_lightswitchAt = 0;

/* 标题栏不一定加载了 JStheme_common.js，所以壁纸深浅这套状态在这里自己写一份、
   只靠 window.SetProperty / NotifyOthers 落地（属性名必须与 JStheme_common 里的一致）。 */
function fwWallPropName() {
    return (typeof FW_PROP_DARK === 'string') ? FW_PROP_DARK : "显示·全屏壁纸深色(-1=跟随 0=浅 1=深)";
}
function fwWallRefName() {
    return (typeof FW_PROP_DARK_REF === 'string') ? FW_PROP_DARK_REF : "显示·全屏壁纸深色·fb2k基准";
}
/* fb2k 当前界面背景是深还是浅（同 fw_bgIsDark 的算法，独立一份以免拿不到公共库） */
function fwWallBgDark() {
    if (typeof fw_bgIsDark === 'function') { try { return fw_bgIsDark(); } catch (e0) {} }
    var c = 0;
    try { c = (window.InstanceType === 1) ? window.GetColourDUI(1) : window.GetColourCUI(3); } catch (e) { return false; }
    try { c = Number(c) & 0xffffff; } catch (e2) { return false; }
    if (!c) return false;
    var r = (c >> 16) & 0xff, g = (c >> 8) & 0xff, b = c & 0xff;
    return (0.299 * r + 0.587 * g + 0.114 * b) < 0x80;
}
/* 写下"壁纸该用深还是浅"，再广播给宿主（壁纸由 Eole_x64_layout 画整窗背景）。 */
function fwWriteWallDark(dark) {
    dark = !!dark;
    try { window.SetProperty(fwWallPropName(), dark ? 1 : 0); } catch (e1) {}
    try { window.SetProperty(fwWallRefName(), fwWallBgDark() ? 1 : 0); } catch (e2) {}
    /* 写入时刻：各面板重载后会读回旧覆盖，只有带本次会话时间戳的才作数 */
    try { window.SetProperty("显示·全屏壁纸深色·写入时刻", (new Date()).getTime()); } catch (eAt) {}
    try { if (typeof fw_setThemeDark === 'function') fw_setThemeDark(dark); } catch (e3) {}
    try { window.NotifyOthers("fw_theme_dark", dark); } catch (e4) {}
    return dark;
}

/* 搜索框轮廓：占位字“搜索...”比输入文字大一号，所以框也要跟着高一点。
   marginTop 就是框顶到标题栏顶的距离，减 4 等于把框（连同右侧那条竖线）
   向上长高 4px；paddingTop 不动，文字在更高的框里自动垂直居中。 */
var cSearchBoxMainLight = {
	width:240,
	marginRight:128,
	marginLeft:5,
	marginTop:31,
	marginBottom:0,
	paddingLeft:37,
	paddingRight:40,
	paddingTop:5,
	paddingBottom:6
};
var cSearchBoxCompact = {
	width:240,
	marginRight:190,
	marginRightSmall:185,	
	marginRightBig:198,	
	marginLeft:5,
	marginTop:1,
	marginBottom:0,
	paddingLeft:27,
	paddingRight:40,
	paddingTop:5,
	paddingBottom:6
};
var cSearchBoxMainDark = {
	width:240,
	marginRight:128,
	marginLeft:5,
	marginTop:31,
	marginBottom:0,
	paddingLeft:37,
	paddingRight:40,
	paddingTop:5,
	paddingBottom:6
};
var cSearchBoxMini = {
	width:300,
	marginRight:34,
	marginLeft:5,
	marginTop:30,
	marginBottom:4,
	paddingLeft:37,
	paddingRight:40,
	paddingTop:6,
	paddingBottom:4
};
var btn = {
	width:85,
	width_small_btns:27,
	width_small_btns_compact:36,
	width_small_btns_compact_big:43,	
	width_window_btns:40,
	width_window_btns_big:46,
	width_window_close_mini:32,
	width_window_btns_mini:28,
	width_window_restore_mini:32,
	height_window_btns:29,
	height_window_btns_mini:28,
	height_window_btns_compact:36,
	height_window_btns_big:50,
	height:33,
	height_small:33,		
	height_big:47,	
	padding:[0,7,0,0],
	top_m:31,
	top_m_to_uppercase:32,
	top_m_compact:1,
	top_padding:1,
	left_m:23,
	left_m_compact:56,
	left_m_compact_mini:50,
	left_m_hide_search_compact:26,
	left_m_hide_search_compact_mini:20,
	margin:15,
};


var ww = 0, wh = 0;
var caption_title_default = "无音频输出（未播放音乐）";
var caption_title = caption_title_default;

var Settings_width = 102;
var btn_initialized = false;

function setScheduler(schedulerState, dontNotify) {
	dontNotify = typeof dontNotify !== 'undefined' ? dontNotify : false;
	!dontNotify && window.NotifyOthers("schedulerState", schedulerState);

	scheduler.hibernate_after_current = false;
	scheduler.shutdown_after_current = false;
	scheduler.hibernate_after_playlist = false;
	scheduler.shutdown_after_playlist = false;
	fb.StopAfterCurrent=false;

	switch (schedulerState) {
		case 0:
			break;
		case 1:
			fb.StopAfterCurrent=true;
			break;
		case 2:
			scheduler.hibernate_after_current = true;
			fb.StopAfterCurrent=true;
			break;
		case 3:
			scheduler.shutdown_after_current = true;
			fb.StopAfterCurrent=true;
			break;
		case 4:
			scheduler.hibernate_after_playlist = true;
			break;
		case 5:
			scheduler.shutdown_after_playlist = true;
			break;
	}
}

var images = {}

/* 标题栏图标已全部字形化：这里只保留布局尺寸盒，不再加载 PNG。
   noImage 让 JSButton 在字体缺失时不尝试 DrawImage，而是留空。 */
function tb_icon_box(w, h) {
	var s = themeUiScale();
	return { Width: Math.max(1, Math.round(w * s)), Height: Math.max(1, Math.round(h * s)), noImage: true };
}

function build_images() {
	properties.darklayout ? (colors.icons_folder = "white") : (colors.icons_folder = "");

	images = {
		config_layout_img: tb_icon_box(27, 25),
		artist_bio_img: tb_icon_box(27, 25),
		playlist_img: tb_icon_box(27, 25),
		visualization_img: tb_icon_box(27, 25),
		trackinfos_on: tb_icon_box(27, 25),
		trackinfos_off: tb_icon_box(27, 25),
		fullscreen_img: tb_icon_box(27, 25),
		theme_settings_img: tb_icon_box(27, 25),
		search_toggle_img: tb_icon_box(27, 25),
		lightswitch_img: tb_icon_box(27, 25),
		minimode_on_img: tb_icon_box(27, 25),
		minimode_off_img: tb_icon_box(27, 25),
		library_img: tb_icon_box(27, 25),
		global_settings_img: tb_icon_box(27, 25),
		global_settings_big_img: tb_icon_box(27, 25),
		nowplaying_off_icon: tb_icon_box(27, 25),
		nowplaying_off_hover_icon: tb_icon_box(27, 25),
		nowplaying_on_icon: tb_icon_box(27, 25),
		nowplaying_on_hover_icon: tb_icon_box(45, 29),
		nowplaying_on_hover_icon_hover: tb_icon_box(45, 29),
		max_icon: tb_icon_box(45, 29),
		maxon_icon: tb_icon_box(45, 29),
		reduce_icon: tb_icon_box(45, 29),
		mini_icon: tb_icon_box(45, 29)
	}

	build_buttons();
}

function setDarkLayout(){
	switch(true){
		case (main_panel_state.isEqual(0) && properties.library_dark_theme && layout_state.isEqual(0)):
		case (main_panel_state.isEqual(1) && properties.playlists_dark_theme && layout_state.isEqual(0)):
		case (main_panel_state.isEqual(2) && properties.bio_dark_theme && layout_state.isEqual(0)):
		case ((main_panel_state.isEqual(3) || main_panel_state.isEqual(4) || main_panel_state.isEqual(5) || main_panel_state.isEqual(6)) && properties.visualization_dark_theme && layout_state.isEqual(0)):
		/* 模式 4（MilkDrop）/ 模式 5（MPV 视频）/ 模式 6（主题设置）标题栏与模式 3 共用「可视效果·深色主题」，按钮可切换 */
		case (properties.minimode_dark_theme && layout_state.isEqual(1)):
			properties.darklayout = true;
		break;
		default:
			properties.darklayout = false;
		break;
	}
}

function get_colors(){
	setDarkLayout();
	get_colors_global();
	if (properties.darklayout) {
		colors.wallpaper_overlay = GetGrey(0,180);
		colors.wallpaper_overlay_blurred = GetGrey(0,132);
		colors.albumartbg_overlay = GetGrey(0,80);

		colors.btn_inactive_opacity = 110;
		colors.active_tab = GetGrey(255);
		colors.active_tab_line_height = 1;

		colors.inactive_txt = GetGrey(175);
		colors.faded_txt = GetGrey(240);

		colors.search_txt = GetGrey(240);
		colors.search_reset_icon = GetGrey(255);
		colors.bottom_line = GetGrey(255,35);
		colors.icons_folder = "white";

		colors.titlebar_btn_hover_bg = GetGrey(255,50);
		colors.settings_btn_hover_bg = GetGrey(255,30);
		if(compact_titlebar.isActive()) {
			colors.settings_btn_line = GetGrey(255,35);
			colors.search_line = GetGrey(255,35);
		} else {
			colors.settings_btn_line = GetGrey(255,45);
			colors.search_line = GetGrey(255,35);
		}
		cSearchBox.marginBottom = 3;
	}
	else {
		colors.wallpaper_overlay = GetGrey(255,212);
		colors.wallpaper_overlay_blurred = GetGrey(255,212);
		colors.albumartbg_overlay = GetGrey(0,80);

		colors.btn_inactive_opacity = 255;
		colors.inactive_txt = GetGrey(0);
		colors.active_tab = GetGrey(0);
		colors.active_tab_line_height = 2;

		colors.faded_txt = GetGrey(0);

		colors.search_txt = GetGrey(70);

		colors.search_line=GetGrey(0,49);
		colors.search_reset_icon = GetGrey(0);
		colors.bottom_line =  colors.sidesline;
		colors.icons_folder = "";

		colors.titlebar_btn_hover_bg = GetGrey(0,27);
		colors.settings_btn_hover_bg = GetGrey(0,7);
		if(compact_titlebar.isActive()) {
			colors.settings_btn_line = GetGrey(210);
			colors.search_line = GetGrey(210);
		} else {
			colors.settings_btn_line = GetGrey(210);
			colors.search_line = GetGrey(0,49);
		}
	}
	build_images();
	/* 深浅色一换，太阳/月亮和主区图标的选中亮度都要跟着重算 */
	try { tb_apply_glyphs(); } catch(eTBG) {}
}

function Lightswitch(switch_all,new_state){
	switch_all = typeof switch_all !== 'undefined' ? switch_all : false;
	new_state = typeof new_state !== 'undefined' ? new_state : !properties.darklayout;

	if(layout_state.isEqual(1) || switch_all){
		if(switch_all) properties.minimode_dark_theme=new_state;
		else properties.minimode_dark_theme=!properties.minimode_dark_theme;
        window.NotifyOthers("minimode_dark_theme",properties.minimode_dark_theme);
		window.SetProperty("迷你模式·深色主题", properties.minimode_dark_theme);
		on_notify_data("minimode_dark_theme",properties.minimode_dark_theme);
        if(!switch_all){get_colors();g_searchbox.adapt_look_to_layout();window.Repaint();}
	}
	if((main_panel_state.isEqual(0) && layout_state.isEqual(0)) || switch_all){
		if(switch_all) properties.library_dark_theme=new_state;
		else properties.library_dark_theme=!properties.library_dark_theme;
        window.NotifyOthers("library_dark_theme",properties.library_dark_theme);
		window.SetProperty("媒体库·深色主题", properties.library_dark_theme);
		on_notify_data("library_dark_theme",properties.library_dark_theme);
        if(!switch_all) window.Repaint();
	}
	if((main_panel_state.isEqual(1) && layout_state.isEqual(0)) || switch_all){
		if(switch_all) properties.playlists_dark_theme=new_state;
		else properties.playlists_dark_theme=!properties.playlists_dark_theme;
        window.NotifyOthers("playlists_dark_theme",properties.playlists_dark_theme);
		window.SetProperty("播放列表·深色主题", properties.playlists_dark_theme);
		on_notify_data("playlists_dark_theme",properties.playlists_dark_theme);
		runMainMenuCommand("View/ElPlaylist/Refresh");
        if(!switch_all) window.Repaint();
	}
	if((main_panel_state.isEqual(2) && layout_state.isEqual(0)) || switch_all){
		if(switch_all) properties.bio_dark_theme=new_state;
		else properties.bio_dark_theme=!properties.bio_dark_theme;
        window.NotifyOthers("bio_dark_theme",properties.bio_dark_theme);
		window.SetProperty("艺术家简介·深色主题", properties.bio_dark_theme);
		on_notify_data("bio_dark_theme",properties.bio_dark_theme);
        if(!switch_all) window.Repaint();
	}
	if(((main_panel_state.isEqual(3) || main_panel_state.isEqual(4) || main_panel_state.isEqual(5) || main_panel_state.isEqual(6)) && layout_state.isEqual(0)) || switch_all){
		/* 模式 4/5/6 与模式 3 共用「可视效果·深色主题」一个开关 */
		if(switch_all) properties.visualization_dark_theme=new_state;
		else properties.visualization_dark_theme=!properties.visualization_dark_theme;
        window.NotifyOthers("visualization_dark_theme",properties.visualization_dark_theme);
		window.SetProperty("可视效果·深色主题", properties.visualization_dark_theme);
		on_notify_data("visualization_dark_theme",properties.visualization_dark_theme);
	}
	if(switch_all){
		get_colors();
		g_searchbox.adapt_look_to_layout();
		window.NotifyOthers("global_dark_theme", new_state);
		/* 面板配色已经切完了，把全屏壁纸的深 / 浅也定下来。
		   壁纸由 Eole_x64_layout 画整窗背景，它不听 global_dark_theme，
		   所以这里单独写一份显式状态再发一条专属广播。 */
		try { fwWriteWallDark(new_state); } catch(eD1){}
		window.Repaint();
	}
}
function toggleNowPlayingState(switch_all,new_state, refresh_panel){
	switch_all = typeof switch_all !== 'undefined' ? switch_all : false;
	new_state = typeof new_state !== 'undefined' ? new_state : false;
	refresh_panel = typeof refresh_panel !== 'undefined' ? refresh_panel : true;
	if(switch_all){
		if(new_state===false) {
			nowplayinglib_state.toggleValue(refresh_panel);
			nowplayingplaylist_state.toggleValue(refresh_panel);
			nowplayingbio_state.toggleValue(refresh_panel);
			nowplayinglxbox_state.toggleValue(refresh_panel);
			nowplayingmdrop_state.toggleValue(refresh_panel);
			nowplayingmpv_state.toggleValue(refresh_panel);
			nowplayingtheme_state.toggleValue(refresh_panel);
		} else {
			nowplayinglib_state.setValue(new_state,refresh_panel);
			nowplayingplaylist_state.setValue(new_state,refresh_panel);
			nowplayingbio_state.setValue(new_state,refresh_panel);
			nowplayinglxbox_state.setValue(new_state,refresh_panel);
			nowplayingmdrop_state.setValue(new_state,refresh_panel);
			nowplayingmpv_state.setValue(new_state,refresh_panel);
			nowplayingtheme_state.setValue(new_state,refresh_panel);
		}
	} else {
		switch(main_panel_state.value){
			case 0:
				if(new_state!==false) nowplayinglib_state.setValue(new_state,refresh_panel);
				else nowplayinglib_state.toggleValue(refresh_panel);
			break;
			case 1:
				if(new_state!==false) nowplayingplaylist_state.setValue(new_state,refresh_panel);
				else nowplayingplaylist_state.toggleValue(refresh_panel);
			break;
			case 2:
				if(new_state!==false) nowplayingbio_state.setValue(new_state,refresh_panel);
				else nowplayingbio_state.toggleValue(refresh_panel);
			break;
			case 3:
				if(new_state!==false) nowplayinglxbox_state.setValue(new_state,refresh_panel);
				else nowplayinglxbox_state.toggleValue(refresh_panel);
			break;
			case 4:
				/* 模式 4（MilkDrop）：右栏开关走 MDROP 键，与其它模式同款行为 */
				if(new_state!==false) nowplayingmdrop_state.setValue(new_state,refresh_panel);
				else nowplayingmdrop_state.toggleValue(refresh_panel);
			break;
			case 5:
				/* 模式 5（视频）：右栏开关走 MPV 键 */
				if(new_state!==false) nowplayingmpv_state.setValue(new_state,refresh_panel);
				else nowplayingmpv_state.toggleValue(refresh_panel);
			break;
			case 6:
				/* 模式 6（主题设置）：右栏照常保留，独立一份开关 */
				if(new_state!==false) nowplayingtheme_state.setValue(new_state,refresh_panel);
				else nowplayingtheme_state.toggleValue(refresh_panel);
			break;
		}
	}
	build_buttons();
	window.Repaint();
}
function toggleTrackInfosState(switch_all,new_state, refresh_panel){
	switch_all = typeof switch_all !== 'undefined' ? switch_all : false;
	new_state = typeof new_state !== 'undefined' ? new_state : false;
	refresh_panel = typeof refresh_panel !== 'undefined' ? refresh_panel : true;

	if(switch_all){
		if(new_state===false) {
			trackinfoslib_state.cycleIncrement(1,refresh_panel);
			trackinfosplaylist_state.cycleIncrement(1,refresh_panel);
			trackinfosbio_state.cycleIncrement(1,refresh_panel);
			trackinfoslxbox_state.cycleIncrement(1,refresh_panel);
			trackinfosmdrop_state.cycleIncrement(1,refresh_panel);
			trackinfosmpv_state.cycleIncrement(1,refresh_panel);
			trackinfostheme_state.cycleIncrement(1,refresh_panel);
		} else {
			trackinfoslib_state.setValue(new_state,refresh_panel);
			trackinfosplaylist_state.setValue(new_state,refresh_panel);
			trackinfosbio_state.setValue(new_state,refresh_panel);
			trackinfoslxbox_state.setValue(new_state,refresh_panel);
			trackinfosmdrop_state.setValue(new_state,refresh_panel);
			trackinfosmpv_state.setValue(new_state,refresh_panel);
			trackinfostheme_state.setValue(new_state,refresh_panel);
		}
	} else {
		switch(main_panel_state.value){
			case 0:
				if(new_state!==false) trackinfoslib_state.setValue(new_state,refresh_panel);
				else trackinfoslib_state.cycleIncrement(1,refresh_panel);
			break;
			case 1:
				if(new_state!==false) trackinfosplaylist_state.setValue(new_state,refresh_panel);
				else trackinfosplaylist_state.cycleIncrement(1,refresh_panel);
			break;
			case 2:
				if(new_state!==false) trackinfosbio_state.setValue(new_state,refresh_panel);
				else trackinfosbio_state.cycleIncrement(1,refresh_panel);
			break;
			case 3:
				if(new_state!==false) trackinfoslxbox_state.setValue(new_state,refresh_panel);
				else trackinfoslxbox_state.cycleIncrement(1,refresh_panel);
			break;
			case 4:
				/* 模式 4（MilkDrop）：曲目信息三态（顶部/底部/关）走 MDROP 键 */
				if(new_state!==false) trackinfosmdrop_state.setValue(new_state,refresh_panel);
				else trackinfosmdrop_state.cycleIncrement(1,refresh_panel);
			break;
			case 5:
				/* 模式 5（视频）：曲目信息三态走 MPV 键 */
				if(new_state!==false) trackinfosmpv_state.setValue(new_state,refresh_panel);
				else trackinfosmpv_state.cycleIncrement(1,refresh_panel);
			break;
			case 6:
				/* 模式 6（主题设置）：曲目信息三态走 THEME 键 */
				if(new_state!==false) trackinfostheme_state.setValue(new_state,refresh_panel);
				else trackinfostheme_state.cycleIncrement(1,refresh_panel);
			break;
		}
	}
	build_buttons();
	window.Repaint();
}
function saveFilterState(){
	properties.savedFilterState = filters_panel_state.value;
	window.SetProperty("属性·已保存的筛选状态", properties.savedFilterState);
	window.NotifyOthers("save_filter_state",properties.savedFilterState);
}
function setMaxButton(){
	if(g_uihacks.getMainWindowState()==WindowState.Normal) buttons.Max.H_img = images.max_icon;
	else buttons.Max.H_img = images.maxon_icon;
	buttons.Max.N_img = buttons.Max.H_img;
	buttons.Max.D_img = buttons.Max.H_img;	
	tb_apply_glyphs();
}

/* 标题栏整套图标改用 Segoe Fluent Icons 字形。
   主菜单/主区导航/右侧功能键/窗口键全部走同一字体；
   字体不可用时按钮仍用原 PNG，不影响旧行为。 */
var TB_GLYPHS = {
	menu: '\uE700',          /* GlobalNavButton */
	library: '\uE8F1',       /* Library */
	playlists: '\uE90B',     /* 播放列表（侧栏同款） */
	artistBio: '\uE779',     /* ContactInfo（简介歌词，侧栏同款） */
	visualization: '\uE8D6', /* 洛雪音源（侧栏同款） */
	nowPlayingOff: '\uE8A0', /* 右侧栏收起：面板+左箭头 */
	nowPlayingOn: '\uE89F',  /* 右侧栏展开：面板+右箭头 */
	configLayout: '\uE8C0',  /* 多分栏 */
	themeSettings: '\uE713', /* Settings（侧栏同款） */
	rightSidebar: '\uE77B',  /* 曲目信息 */
	lightswitchLight: '\uE706', /* Brightness：浅色太阳 */
	lightswitchDark: '\uE708',  /* QuietHours：深色月亮 */
	fullscreen: '\uE9E3',    /* ArrowExpand：四向展开 */
	search: '\uE721',        /* Search */
	minimize: '\uE921',      /* ChromeMinimize */
	maximize: '\uE922',      /* ChromeMaximize：常规窗口 */
	restoreMax: '\uE923',    /* ChromeRestore：最大化后 */
	close: '\uE8BB',         /* ChromeClose */
	mini: '\uE73F',          /* BackToWindow：向内斜箭头 */
	standard: '\uE93A'       /* MiniExpand：窗口+向外箭头 */
};
var g_tb_glyph_checked = false;
var g_tb_glyph_ok = false;
var g_tb_glyph_font = null;
var g_tb_glyph_font_size = -1;
var g_tb_scale = 1;
function tb_glyph_ready(){
	if(!g_tb_glyph_checked){
		g_tb_glyph_checked = true;
		try { g_tb_glyph_ok = !!utils.CheckFont('Segoe Fluent Icons'); } catch(eTB0) { g_tb_glyph_ok = false; }
	}
	return g_tb_glyph_ok;
}
function tb_glyph_px(){
	/* 标题栏字形跟主题的“屏幕显示·适配倍率”走，而不是只看系统 DPI：
	   100% 时 14px 比原 PNG 略大；125/150/175/200% 或 Ctrl+滚轮放大时
	   按同一倍率放大。 */
	var s = 1;
	try {
		if(g_tb_scale > 1) {
			/* 设置页“适配倍率”广播过来的精确档位，优先于字号反推 */
			s = g_tb_scale;
		} else {
			var baseF = 0;
			try { baseF = g_fsize - globalProperties.fontAdjustement - properties.panelFontAdjustement; } catch(eTBB) { baseF = 0; }
			if(baseF > 8 && g_fsize > baseF) {
				s = g_fsize / baseF;
			} else {
				var idx = Number(window.GetProperty("屏幕显示·适配倍率", 0)) || 0;
				var preset = [0, 1, 1.25, 1.5, 1.75, 2];
				if(idx > 0 && idx < preset.length) {
					s = preset[idx];
				} else {
					var d = 96;
					try { d = (typeof window.DPI !== 'undefined' && window.DPI) ? Number(window.DPI) : 96; } catch(eTBDPI) { d = 96; }
					if(!(d > 0)) d = 96;
					s = d / 96;
				}
			}
		}
	} catch(eTBS) { s = 1; }
	if(!(s > 1)) s = 1;
	var px = Math.round(14 * s);
	/* 主菜单图标槽位只有 27px，31px 是字形不压到右侧文字的上限 */
	var maxPx = 31;
	if(px > maxPx) px = maxPx;
	if(px < 9) px = 9;
	return px;
}
/* 标题栏图标按钮的横向节奏跟着字形一起缩放：
   100% 时 27px 格子 / 9px 间隔，125% 时约 35px / 12px。
   字形字体不可用时退回原 PNG，间距也保持原样。 */
function tb_ui_scale(){
	var s = 1;
	try {
		if(tb_glyph_ready()) s = tb_glyph_px() / 14;
	} catch(eTUS) { s = 1; }
	if(!(s > 1)) s = 1;
	return s;
}
function tb_ui_px(n){
	return Math.max(1, Math.round(n * tb_ui_scale()));
}
function tb_set_group_gap(group, gap){
	if(!group || !group.buttons) return;
	for(var k in group.buttons){
		try { group.buttons[k].margins[1] = gap; } catch(eTGG) {}
	}
}
function tb_glyph_font(){
	if(!tb_glyph_ready()) return null;
	var s = tb_glyph_px();
	if(!g_tb_glyph_font || g_tb_glyph_font_size !== s){
		try {
			g_tb_glyph_font = gdi.Font('Segoe Fluent Icons', s);
			g_tb_glyph_font_size = s;
		} catch(eTB1) {
			g_tb_glyph_font = null;
			g_tb_glyph_font_size = -1;
		}
	}
	return g_tb_glyph_font;
}
/* 窗口键用单独小一号的字形：基准 12px，仍按同一 DPI 倍率放大。
   右侧功能键保持 14px，窗口键缩一点，避免盖过主图标。 */
var g_tb_small_glyph_fonts = {};
function tb_glyph_font_at(px){
	if(!tb_glyph_ready()) return null;
	px = Math.max(8, Math.round(px));
	var key = 'f' + px;
	if(!g_tb_small_glyph_fonts[key]){
		try { g_tb_small_glyph_fonts[key] = gdi.Font('Segoe Fluent Icons', px); }
		catch(eTGF) { g_tb_small_glyph_fonts[key] = null; }
	}
	return g_tb_small_glyph_fonts[key] || null;
}
function tb_window_glyph_px(){
	var s = 1;
	try { s = tb_ui_scale(); } catch(eTWU) { s = 1; }
	var px = Math.round(12 * s);
	if(px > 27) px = 27;
	if(px < 8) px = 8;
	return px;
}
function tb_set_glyph(btn, glyph, hover_color, inline, px){
	if(!btn) return;
	var f = (typeof px !== 'undefined') ? tb_glyph_font_at(px) : tb_glyph_font();
	if(!f) return;
	btn.glyph = glyph;
	btn.glyph_font = f;
	btn.glyph_color = null;
	btn.glyph_hover_color = (typeof hover_color !== 'undefined') ? hover_color : null;
	btn.glyph_inline = !!inline;
}
function tb_set_mini_glyph(isMini){
	if(!buttons || !buttons.Mini) return;
	tb_set_glyph(buttons.Mini, isMini ? TB_GLYPHS.standard : TB_GLYPHS.mini,
		null, false, tb_window_glyph_px());
}
function tb_apply_glyphs(){
	if(!tb_glyph_ready() || !buttons) return;
	var g = TB_GLYPHS;
	/* 带文字的主区按钮：字形只占原图标槽位，标签继续画在右边 */
	tb_set_glyph(buttons.Settings, g.menu, null, true);
	tb_set_glyph(buttons.Library, g.library, null, true);
	tb_set_glyph(buttons.Playlists, g.playlists, null, true);
	tb_set_glyph(buttons.Artist_Bio, g.artistBio, null, true);
	tb_set_glyph(buttons.Visualization, g.visualization, null, true);
	/* 右侧功能键 */
	var npGlyph = g.nowPlayingOff;
	try { if(getNowPlayingState()==1) npGlyph = g.nowPlayingOn; } catch(eNP) {}
	tb_set_glyph(buttons.NowPlaying, npGlyph);
	tb_set_glyph(buttons.ConfigLayout, g.configLayout);
	tb_set_glyph(buttons.ThemeSettings, g.themeSettings);
	tb_set_glyph(buttons.RightSidebar, g.rightSidebar);
	tb_set_glyph(buttons.Lightswitch, properties.darklayout ? g.lightswitchDark : g.lightswitchLight);
	tb_set_glyph(buttons.Fullscreen, g.fullscreen);
	tb_set_glyph(buttons.ShowSearch, g.search);
	/* 窗口键：字号单独小一号，按钮盒子也略窄 */
	var winPx = tb_window_glyph_px();
	tb_set_glyph(buttons.Reduce, g.minimize, null, false, winPx);
	tb_set_glyph(buttons.Close, g.close, RGB(255,255,255), false, winPx);
	var maxed = false;
	try { maxed = g_uihacks.getMainWindowState() != WindowState.Normal; } catch(eTB2) { maxed = false; }
	tb_set_glyph(buttons.Max, maxed ? g.restoreMax : g.maximize, null, false, winPx);
	tb_set_mini_glyph(layout_state.isEqual(1));
}

function build_buttons(){
	if(btn_initialized){
		buttons.Library.N_img = images.library_img;
		buttons.Library.H_img = images.library_img;
		buttons.Library.D_img = buttons.Library.H_img;

		buttons.Playlists.N_img = images.playlist_img;
		buttons.Playlists.H_img = images.playlist_img;
		buttons.Playlists.D_img = buttons.Playlists.H_img;

		buttons.Artist_Bio.H_img = images.artist_bio_img;
		buttons.Artist_Bio.N_img = images.artist_bio_img;
		buttons.Artist_Bio.D_img = buttons.Artist_Bio.H_img;

		buttons.Visualization.H_img = images.visualization_img;
		buttons.Visualization.N_img = images.visualization_img;
		buttons.Visualization.D_img = buttons.Visualization.H_img;

		buttons.Lightswitch.H_img = images.lightswitch_img;
		buttons.Lightswitch.N_img = images.lightswitch_img;
		buttons.Lightswitch.D_img = buttons.Lightswitch.H_img;

		if(getNowPlayingState()==1) buttons.NowPlaying.H_img = images.nowplaying_on_icon;
		else buttons.NowPlaying.H_img = images.nowplaying_off_icon;
		buttons.NowPlaying.N_img = buttons.NowPlaying.H_img;
		buttons.NowPlaying.D_img = buttons.NowPlaying.H_img;
		
		buttons.ConfigLayout.H_img = images.config_layout_img;
		buttons.ConfigLayout.N_img = images.config_layout_img;
		buttons.ConfigLayout.D_img = buttons.ConfigLayout.H_img;

		/* 主题设置按钮也要跟着主题重取图标：原来这段没写，深浅切换后它一直
		   用建按钮那一刻的图（浅色下还是白图标），看着像没变色 */
		buttons.ThemeSettings.H_img = images.theme_settings_img;
		buttons.ThemeSettings.N_img = images.theme_settings_img;
		buttons.ThemeSettings.D_img = buttons.ThemeSettings.H_img;

		var tinfo_img = (getTrackInfosState()>=1) ? images.trackinfos_off : images.trackinfos_on;
		if(!tinfo_img) tinfo_img = images.nowplaying_off_icon;
		buttons.RightSidebar.H_img = tinfo_img;
		buttons.RightSidebar.N_img = tinfo_img;
		buttons.RightSidebar.D_img = tinfo_img;

		buttons.ShowSearch.H_img = images.search_toggle_img;
		buttons.ShowSearch.N_img = images.search_toggle_img;
		buttons.ShowSearch.D_img = buttons.ShowSearch.H_img;

		buttons.Fullscreen.H_img = images.fullscreen_img;
		buttons.Fullscreen.N_img = images.fullscreen_img;
		buttons.Fullscreen.D_img = buttons.Fullscreen.H_img;
		if(compact_titlebar.isEqual(2) && layout_state.isEqual(0)){
			buttons.Settings.H_img = images.global_settings_big_img;
			buttons.Settings.N_img = images.global_settings_big_img;
		} else {
			buttons.Settings.H_img = images.global_settings_img;
			buttons.Settings.N_img = images.global_settings_img;			
		}
		buttons.Settings.D_img = buttons.Settings.H_img;

		buttons.Close.N_img = images.nowplaying_on_hover_icon;
		buttons.Close.H_img = images.nowplaying_on_hover_icon_hover;
		buttons.Close.D_img = buttons.Close.H_img;

		setMaxButton();
		buttons.Max.hover_color = colors.titlebar_btn_hover_bg;

		/* Mini 槽位双角色：标准模式＝进迷你（mini_icon）；迷你模式＝恢复标准（minimode_off_img）。
		   图标与提示文字在 adapt_buttons_to_layout 里按布局再校准。 */
		buttons.Mini.N_img = layout_state.isEqual(1) ? images.minimode_off_img : images.mini_icon;
		buttons.Mini.H_img = buttons.Mini.N_img;
		buttons.Mini.D_img = buttons.Mini.H_img;
		buttons.Mini.hover_color = colors.titlebar_btn_hover_bg;

		buttons.Reduce.H_img = images.reduce_icon;
		buttons.Reduce.N_img = images.reduce_icon;
		buttons.Reduce.D_img = buttons.Reduce.H_img;
		buttons.Reduce.hover_color = colors.titlebar_btn_hover_bg;
	} else {
		btn_initialized = true;
		if(compact_titlebar.isEqual(2) && layout_state.isEqual(0)){
			btn.height = btn.height_big;
		} else {
			btn.height = btn.height_small;			
		}
		var smallW = tb_ui_px(btn.width_small_btns);
		buttons = {
			Library: new JSButton(btn.left_m+btn.margin*0, btn.top_m, btn.width, btn.height, "本地音乐", "Library", "", function () {
				main_panel_state.setValue(0);
				get_colors();g_searchbox.adapt_look_to_layout();
			}, false,false,images.library_img,images.library_img,0, false, false, true,(compact_titlebar.isEqual(2)?'plus1':'normal')),
			Playlists: new JSButton(btn.left_m+btn.width+btn.margin*1, btn.top_m, btn.width, btn.height, "播放列表", "Playlists", "", function () {
				main_panel_state.setValue(1);
				get_colors();g_searchbox.adapt_look_to_layout();
			}, false,false,images.playlist_img,images.playlist_img,1, false, false, true,(compact_titlebar.isEqual(2)?'plus1':'normal')),
			Artist_Bio: new JSButton(btn.left_m+btn.width+btn.width+btn.margin*2, btn.top_m, btn.width, btn.height, "简介歌词", "Now playing", "", function () {
				main_panel_state.setValue(2);
				get_colors();g_searchbox.adapt_look_to_layout();
			}, false,false,images.artist_bio_img,images.artist_bio_img,2, false, false, true,(compact_titlebar.isEqual(2)?'plus1':'normal')),
			Visualization: new JSButton(btn.left_m+btn.width+btn.width+btn.width+btn.margin*3, btn.top_m, btn.width, btn.height, "洛雪音源", "Visualization", "", function () {
				main_panel_state.setValue(3);
				get_colors();g_searchbox.adapt_look_to_layout();
			}, false,false,images.visualization_img,images.visualization_img,3, false, false, true,(compact_titlebar.isEqual(2)?'plus1':'normal')),
			NowPlaying: new JSButton(-38, btn.top_m, smallW, btn.height, "", "nowplaying", "隐藏/显示右侧栏", function () {
				toggleNowPlayingState();
			}, false, false,images.nowplaying_off_icon,images.nowplaying_off_icon,-1, false, false, true,(compact_titlebar.isEqual(2)?'plus1':'normal')),
			ConfigLayout: new JSButton(-38, btn.top_m, smallW, btn.height, "", "Configlayout", "布局配置", function () {
				draw_layout_menu(this.x+this.w,this.y+this.h-1);
			}, false, false,images.config_layout_img,images.config_layout_img,-1, false, false, true,(compact_titlebar.isEqual(2)?'plus1':'normal')),
			/* 主题设置按钮：直接落到主区模式 6；迷你布局没有主区，先切回完整布局 */
			ThemeSettings: new JSButton(-38, btn.top_m, smallW, btn.height, "", "themesettings", "打开主题设置面板", function () {
				openThemeSettingsPanel();
			}, false, false,images.theme_settings_img,images.theme_settings_img,-1, false, false, true,(compact_titlebar.isEqual(2)?'plus1':'normal')),			
			RightSidebar: new JSButton(-38, btn.top_m, smallW, btn.height, "", "rightsidebar", "隐藏/显示曲目信息", function () {
				if(getNowPlayingState()==1) {
					toggleTrackInfosState();
				} else {
					if(getTrackInfosState()==0) toggleTrackInfosState(false,1,false);
					toggleNowPlayingState();
				}
			}, false, false,images.nowplaying_off_icon,images.nowplaying_off_icon,-1, false, false, true),
			Lightswitch: new JSButton(-38, btn.top_m, smallW, btn.height, "", "lightswitch", "深色与浅色切换按钮"+"\n"+"切换全部面板和壁纸", false, function () {
				/* 单击：全部面板 + 全屏壁纸一起切。双击已取消，但 Windows 的双击
				   仍然会发出第二次 lbtn_up，这里用 300ms 闸门保证一次操作只切一次。 */
				var now = (new Date()).getTime();
				if (now - g_lightswitchAt < 300) return;
				g_lightswitchAt = now;
				/* 目标状态取"壁纸当前实际的深浅"再取反：拿得到公共库就用它的判定
				   （能反映上一次点击的结果），拿不到就退回当前页的深浅状态。 */
				var target = !properties.darklayout;
				try { if (typeof fw_themeDark === 'function') target = !fw_themeDark(); } catch (e0) {}
				Lightswitch(true, target);   /* 全切分支内部会连壁纸一起写并广播 */
			}, false, images.lightswitch_img,images.lightswitch_img,-1, false, false, true),
			Fullscreen: new JSButton(-112, btn.top_m, smallW, btn.height, "", "fullscreen", "全屏", function () {
				g_uihacks.toggleFullscreen();
			}, false,false,images.fullscreen_img,images.fullscreen_img,-1, false, false, true),
			ShowSearch: new JSButton(-150, btn.top_m, smallW, btn.height, "", "search", "显示搜索输入框", function () {
				toggleSearch();
				g_cursor.setCursor(IDC_ARROW,2);
			}, false,false,images.search_toggle_img,images.search_toggle_img,-1, false, false, true),
			Settings: new JSButton(2, -1, Settings_width, btn.height-3, "Foobar Eole", "Foobar", "主菜单", function () {
				g_tooltip.Deactivate();
				draw_main_menu(0, 28);
			}, false,false,((compact_titlebar.isEqual(2) && layout_state.isEqual(0))?images.global_settings_big_img:images.global_settings_img),((compact_titlebar.isEqual(2) && layout_state.isEqual(0))?images.global_settings_big_img:images.global_settings_img),-1, false, false, false,'normal'),
			Close: new JSButton(-45, 0, btn.width_window_btns, btn.height_window_btns, "", "close", "", false, function () {
				/* 优先 jsplitter 原生关闭命令：与系统 X 同一条关闭路径，核心按「Close hides」
				   偏好决定藏托盘还是退出；异步投递，不在面板回调里强退进程（上游 issue #365
				   的 Win11 崩溃）。接口不存在时回退 fb.Exit，不劣于旧行为。 */
				if (typeof fb.Window !== 'undefined' && fb.Window && typeof fb.Window.Close === 'function') fb.Window.Close();
				else fb.Exit();
			},false,images.nowplaying_on_hover_icon,images.nowplaying_on_hover_icon_hover,-1,false,RGB(232,17,35),true),
			Max: new JSButton(-90, 0, btn.width_window_btns, btn.height_window_btns, "", "max", "最大化/还原", false, function () {
				/* 最大化键永远只做窗口最大化/还原，不再兼顾恢复标准布局；
				   迷你布局下「恢复标准播放器」由 Mini 按钮槽位单独承担。 */
				if(g_uihacks.getMainWindowState()==WindowState.Normal)
					g_uihacks.setMainWindowState(WindowState.Maximized);
				else
					g_uihacks.setMainWindowState(WindowState.Normal);
				/* 窗口状态切换后补刷一次：只靠 on_size 时，有些路径会先收到尺寸、
				   后更新 IsMaximized，最大化键会停在 E922 不切 E923。 */
				setMaxButton();
				window.Repaint();
				window.SetTimeout(function () {
					setMaxButton();
					window.Repaint();
				}, 120);
			},false,images.max_icon,images.max_icon,-1,false,colors.titlebar_btn_hover_bg,true),
			Mini: new JSButton(-135, 0, btn.width_window_btns, btn.height_window_btns, "", "mini", "迷你播放器", false, function () {
				toggleLayoutMode();get_colors();g_searchbox.adapt_look_to_layout();
			},false,images.mini_icon,images.mini_icon,-1,false,colors.titlebar_btn_hover_bg,true),
			Reduce: new JSButton(-180, 0, btn.width_window_btns, btn.height_window_btns, "", "reduce", "", false, function () {
				g_uihacks.setMainWindowState(WindowState.Minimized);
			},false,images.reduce_icon,images.reduce_icon,-1,false,colors.titlebar_btn_hover_bg,true)
		}

		var tinfo_img_first = (getTrackInfosState()>=1) ? images.trackinfos_off : images.trackinfos_on;
		if(!tinfo_img_first) tinfo_img_first = images.nowplaying_off_icon;
		buttons.RightSidebar.H_img = tinfo_img_first;
		buttons.RightSidebar.N_img = tinfo_img_first;
		buttons.RightSidebar.D_img = tinfo_img_first;

		all_btns = new JSButtonGroup("top-left", 0, 0, 'all_btns', false);
		all_btns.addButtons(buttons, [0,0,0,0]);

		topleft_btns = new JSButtonGroup("top-left", 0, 0, 'topleft_btns', true);
		topleft_btns.addButtons([buttons.Settings], [0,0,0,0]);
		topleft_btns.setPadding([0,7,0,2]);

		main_panel_btns = new JSButtonGroup("top-left", btn.left_m, btn.top_m, 'main_panel_btns', true);
		main_panel_btns.addButtons([buttons.Library,buttons.Playlists,buttons.Artist_Bio,buttons.Visualization], [0,btn.margin+2,0,0]);
		main_panel_btns.setPadding(btn.padding);

		window_btns = new JSButtonGroup("top-right", 0, 0, 'window_btns', false);
		window_btns.addButtons([buttons.Close,buttons.Max,buttons.Mini,buttons.Reduce], [0,0,0,0]);

		additional_btns = new JSButtonGroup("top-right", 11, btn.top_m, 'additional_btns', true);
		additional_btns.addButtons([buttons.NowPlaying,buttons.ConfigLayout,buttons.ThemeSettings,buttons.RightSidebar,buttons.Fullscreen,buttons.Lightswitch,buttons.ShowSearch], [0,5,0,0]);

		compact_btns = new JSButtonGroup("top-left", 0, -1, 'compact_btns', true);
		compact_btns.addButtons([buttons.Settings,buttons.NowPlaying,buttons.ConfigLayout,buttons.ThemeSettings,buttons.RightSidebar,buttons.Lightswitch,buttons.Fullscreen,buttons.ShowSearch], [0,0,0,0]);
		compact_btns.addButtons([buttons.Library], [0,0,0,btn.margin+5]);
		compact_btns.addButtons([buttons.Playlists,buttons.Artist_Bio,buttons.Visualization], [0,0,0,btn.margin]);

		/* 第 4 种形态自己的按钮组：和紧凑栏同一批按钮对象（悬停/点击状态不用分家），
		   但不登记 Library / Playlists / Artist_Bio / Visualization —— 四个主区入口
		   从结构上就不存在，不需要"先加进组里、再按 g_railMode 隐藏"。 */
		rail_btns = new JSButtonGroup("top-left", 0, -1, 'rail_btns', true);
		rail_btns.addButtons([buttons.Settings,buttons.NowPlaying,buttons.ConfigLayout,buttons.ThemeSettings,buttons.RightSidebar,buttons.Lightswitch,buttons.Fullscreen,buttons.ShowSearch], [0,0,0,0]);
	}
	tb_apply_glyphs();
}
function toggleSearch(new_search_state){
	g_searchbox.toggleVisibility();
	if(!g_searchbox.hide) g_searchbox.inputbox.activate(0,0);
}

/* JSplitter 的 on_char 只有在窗口 DlgCode 带 DLGC_WANTCHARS(0x0080) 时才会收到 WM_CHAR；
   没有这个标志时只有 on_key_down 进来，表现就是「能粘贴（Ctrl+V 走 key_down）、打不了字」。
   搜索框开着时补上这个标志，关掉再恢复原值，免得抢走空格=播放/暂停这类全局快捷键。 */
var g_dlgCodeBase = null;
function searchDlgCodeSync() {
	try {
		if (g_dlgCodeBase === null) g_dlgCodeBase = Number(window.DlgCode) || 0;
		var open = false;
		try { open = !!(g_searchbox && !g_searchbox.hide); } catch (eSD1) { open = false; }
		window.DlgCode = open ? (g_dlgCodeBase | 0x0080) : g_dlgCodeBase;
	} catch (eSD) {}
}
// ---------------------------------------------------------------------------
var MINI_MODE_WIDTH = 300;

function setFoobarWindowWidth(newWidth) {
	newWidth = Math.round(newWidth);
	if (!(newWidth > 0)) return false;
	/* JSplitter 4.4.2：改窗口尺寸走 fb.Window（FbWindow 实例）——Width 是它的可写属性。
	   旧版的 window.FbWindow / FoobarWindowWidth / MoveFoobarWindow 在这个版本里都不生效，
	   但它们不会报错、只会静默无效，所以每个分支都要读回校验。 */
	function widthApplied(target) {
		var got = 0;
		try { got = Number(target.Width); } catch (e) { got = 0; }
		return (got > 0 && Math.abs(got - newWidth) <= 2);
	}
	try {
		if (fb.Window) {
			fb.Window.Width = newWidth;
			if (widthApplied(fb.Window)) return true;
			console.log("迷你模式：fb.Window.Width 写入未生效（目标 " + newWidth + "，实际 " + fb.Window.Width + "）");
		}
	} catch (eFbW) {}
	try {
		if (window.FbWindow) {
			window.FbWindow.Width = newWidth;
			if (widthApplied(window.FbWindow)) return true;
			console.log("迷你模式：FbWindow.Width 写入未生效（目标 " + newWidth + "，实际 " + window.FbWindow.Width + "）");
		}
	} catch (eFb) {}
	try {
		window.FoobarWindowWidth = newWidth;
		return true;
	} catch (e) {}
	try {
		if (typeof window.MoveFoobarWindow === 'function') {
			window.MoveFoobarWindow(window.FoobarWindowX, window.FoobarWindowY,
				newWidth, window.FoobarWindowHeight);
			return true;
		}
	} catch (e) {}
	console.log("迷你模式：当前 JSplitter 不支持修改窗口宽度，请在 DUI 里手动调整");
	return false;
}

function toggleLayoutMode(new_layout_state, main_window_state){
	new_layout_state = typeof new_layout_state !== 'undefined' ? new_layout_state : 1-layout_state.value;
	main_window_state = typeof main_window_state !== 'undefined' ? main_window_state : 0;

	if(new_layout_state == 1) {
		if(!g_uihacks.getFullscreenState() && g_uihacks.getMainWindowState()==0){
			properties.fullMode_savedwidth=window.Width;
			window.SetProperty("完整模式·保存宽度", properties.fullMode_savedwidth);
		} else {
			g_uihacks.setFullscreenState(false);
			g_uihacks.setMainWindowState(main_window_state);
		}
		layout_state.setValue(1);
		/* 先在本地退出第 4 种形态：否则布局那边广播 rail_answer 会立刻触发一次重排，
          正好落在下面 enableMaxSize 的 100ms 窗口里，把强制宽度顶掉。 */
		if (g_railMode) {
			g_railMode = false;
			try { adapt_buttons_to_layout(); } catch (eRailMini) {}
		}
		g_uihacks.setMinWidth(globalProperties.miniMode_minwidth);
		g_uihacks.setMinHeight(globalProperties.miniMode_minwidth);
		g_uihacks.setMaxWidth(properties.miniMode_savedwidth);

		var miniWidth = properties.miniMode_savedwidth;
		if (!(miniWidth >= globalProperties.miniMode_minwidth) || miniWidth > 600) {
			miniWidth = MINI_MODE_WIDTH;
		}
		properties.miniMode_savedwidth = miniWidth;
		window.SetProperty("迷你模式·保存宽度", miniWidth);
		setFoobarWindowWidth(miniWidth);

		g_uihacks.enableMaxSize();
		maxsize_disabling = setTimeout(function(){
			clearTimeout(maxsize_disabling);
			maxsize_disabling = false;
			g_uihacks.disableMaxSize();
			setFoobarWindowWidth(miniWidth);
		}, 100);
		/* DUI 重排、标题栏重算都可能把刚设好的宽度顶回来：再补两拍 */
		window.SetTimeout(function () { try { setFoobarWindowWidth(miniWidth); } catch (eMW2) {} }, 300);
		window.SetTimeout(function () { try { setFoobarWindowWidth(miniWidth); } catch (eMW3) {} }, 600);
		adapt_buttons_to_layout();
	} else {
		var restoreWidth = properties.fullMode_savedwidth;
		if (!(restoreWidth >= globalProperties.fullMode_minwidth)) restoreWidth = properties.fullMode_defaultwidth;

		if(layout_state.isEqual(1) && !g_uihacks.getFullscreenState() && g_uihacks.getMainWindowState()==0){
			properties.miniMode_savedwidth=window.Width;
			window.SetProperty("迷你模式·保存宽度", properties.miniMode_savedwidth);
		} else if(!g_uihacks.getFullscreenState() && g_uihacks.getMainWindowState()==0){
			properties.fullMode_savedwidth=window.Width;
			window.SetProperty("完整模式·保存宽度", properties.fullMode_savedwidth);
			restoreWidth = window.Width;
		} else {
			g_uihacks.setFullscreenState(false);
			g_uihacks.setMainWindowState(main_window_state);
		}
		layout_state.setValue(0);
		g_uihacks.enableMinSize();
		g_uihacks.setMinWidth(Math.max(properties.fullMode_savedwidth,globalProperties.fullMode_minwidth));
		try{
			g_uihacks.setMinHeight(Math.max(properties.fullMode_pmanagerheight+(mini_controlbar.isActive()?(showtrackinfo_big.isActive()?properties.compactcontrolsHeight:properties.compactNoTrackcontrolsHeight):properties.fullcontrolsHeight)+(compact_titlebar.isActive()?(compact_titlebar.isEqual(2)?properties.compact_titlebar_big_height:properties.compact_titlebar_height):properties.full_titlebar_height),globalProperties.fullMode_minheight) + 1);
		} catch (e) {
			g_uihacks.setMinHeight(window.Height);
		}
		minsize_disabling = setTimeout(function(){
			clearTimeout(minsize_disabling);
			minsize_disabling = false;
			g_uihacks.setMinWidth(650);
			g_uihacks.setMinHeight(300);
			setFoobarWindowWidth(restoreWidth);
		}, 100);
		setFoobarWindowWidth(restoreWidth);
		window.SetTimeout(function () { try { setFoobarWindowWidth(restoreWidth); } catch (eRW2) {} }, 300);
		window.SetTimeout(function () { try { setFoobarWindowWidth(restoreWidth); } catch (eRW3) {} }, 600);
		adapt_buttons_to_layout();
		set_main_btns_visibility();
	}
}
/* 框外“显示/隐藏搜索框”那颗按钮的显隐判定，收在这一处：
   搜索框展开时让位（原有行为），再叠加“搜索按钮”开关（勾选＝允许显示）。
   两行栏常显搜索框时按钮本来就不出现，所以开关和 1801 互不影响。 */
function syncSearchBtn(){
	try { buttons.ShowSearch.setVisibility(!!properties.showSearchBtn && g_searchbox.hide); } catch (eSSB) {}
}
function adapt_buttons_to_layout(){
	if (railTitleMode()) {
		btn.height = railWideNow() ? btn.height_big : btn.height_small;
	} else if(compact_titlebar.isEqual(2) && layout_state.isEqual(0)){
		btn.height = btn.height_big;
	} else {
		btn.height = btn.height_small;			
	}	
	/* 右侧 7 个功能键之间的间隔也跟着字形缩放：100% 为 5px，125% 约 6px */
	try { tb_set_group_gap(additional_btns, tb_ui_px(5)); } catch(eTBGap) {}
	if(layout_state.isEqual(1)) {
		main_panel_btns.hide = true;
		buttons.Fullscreen.setVisibility(false);
		/* 迷你模式：Mini 槽位改为「恢复标准播放器」按钮（点击仍 toggleLayoutMode 回标准） */
		buttons.Mini.setVisibility(true);
		buttons.Mini.w = btn.width_window_restore_mini;
		buttons.Mini.N_img = images.minimode_off_img;
		buttons.Mini.H_img = buttons.Mini.N_img;
		buttons.Mini.D_img = buttons.Mini.H_img;
		buttons.Mini.tooltip_text = "恢复标准播放器";
		tb_set_mini_glyph(true);
		buttons.ConfigLayout.setVisibility(false);		
		buttons.NowPlaying.setVisibility(false);
		buttons.RightSidebar.setVisibility(false);
		buttons.ThemeSettings.setVisibility(false);   /* 迷你布局没有主区，主题设置按钮无意义 */
		buttons.Settings.calculate_size = true;

		g_searchbox.toggleVisibility(true);
		syncSearchBtn();

		if(!properties.showLightswitchBtn)
			buttons.Lightswitch.setVisibility(false);
		else buttons.Lightswitch.setVisibility(true);

		additional_btns.x = 5;

		topleft_btns.setBtnsHeight(btn.height-4);
		topleft_btns.setPadding([0,7,0,2]);
		additional_btns.setBtnsHeight(btn.height-1);
		additional_btns.setBtnsWidth(tb_ui_px(btn.width_small_btns_compact));
		cSearchBoxMini.marginRight = ((properties.showLightswitchBtn)?32:0);

		buttons.Close.w = btn.width_window_close_mini;
		window_btns.setBtnsHeight(btn.height_window_btns_mini);
		buttons.Max.w = buttons.Reduce.w = btn.width_window_btns_mini;

		/* 迷你播放器模式：主菜单按钮固定用常规形态（图标 + Foobar Eole 文字），
		   不再跟随「显示·迷你主菜单按钮」缩成纯图标。 */
		buttons.Settings.w = 41+buttons.Settings.N_img.Width+btn.padding[1]/2;
		buttons.Settings.displayLabel(true);
	} else {
		main_panel_btns.hide = false;
		if((!(properties.alwaysShowSearch && !compact_titlebar.isActive())) && g_searchbox.inputbox.text.length == 0) {
			g_searchbox.toggleVisibility(false);
		} else g_searchbox.toggleVisibility(true);
		syncSearchBtn();

		buttons.Mini.setVisibility(true);
		buttons.Mini.N_img = images.mini_icon;
		buttons.Mini.H_img = buttons.Mini.N_img;
		buttons.Mini.D_img = buttons.Mini.H_img;
		buttons.Mini.tooltip_text = "迷你播放器";
		tb_set_mini_glyph(false);

		if(!properties.showFullscreenBtn)
			buttons.Fullscreen.setVisibility(false);
		else buttons.Fullscreen.setVisibility(true);

		buttons.Settings.calculate_size = true;
		
		if(!properties.showConfigLayoutBtn)
			buttons.ConfigLayout.setVisibility(false);
		else buttons.ConfigLayout.setVisibility(true);
		
		if(!properties.showRightSidebarBtn)
			buttons.RightSidebar.setVisibility(false);
		else buttons.RightSidebar.setVisibility(true);		

		if(!properties.showLightswitchBtn)
			buttons.Lightswitch.setVisibility(false);
		else buttons.Lightswitch.setVisibility(true);

		if(!properties.showNowPlayingBtn)
			buttons.NowPlaying.setVisibility(false);
		else buttons.NowPlaying.setVisibility(true);

		/* 主题设置按钮：与「设置... → 按钮...」里的同名勾选同源 */
		if(!properties.showThemeSettingsBtn)
			buttons.ThemeSettings.setVisibility(false);
		else buttons.ThemeSettings.setVisibility(true);

		additional_btns.x = 14;

		if(compact_titlebar.isEqual(2))
			window_btns.setBtnsWidth(btn.width_window_btns_big);
		else
			window_btns.setBtnsWidth(btn.width_window_btns);			
		if(properties.mini_mainmenu_button) {
			buttons.Settings.w = buttons.Settings.N_img.Width+5+(compact_titlebar.isEqual(2)?19:0);
			buttons.Settings.displayLabel(false);
		} else {
			buttons.Settings.w = 43+buttons.Settings.N_img.Width+btn.padding[1]/2;
			buttons.Settings.displayLabel(true);
		}
		if (railTitleMode()) {
			/* 第 4 种形态独立档位：按钮组 rail_btns 从结构上就没有四个主区入口，
			   内距 / 窗口键高度按侧栏那两档（36 常规、50 4K）走。 */
			if (rail_btns) rail_btns.setBtnsHeight(btn.height+4);
			if (railWideNow()) {
				topleft_btns.setPadding([0,18,0,14]);
				if(properties.mini_mainmenu_button) {
					topleft_btns.setPadding([0,18,0,14]);
					topleft_btns.imgXAdjust(0);
				} else {
					topleft_btns.setPadding([0,18,0,18]);
					topleft_btns.imgXAdjust(-4);
				}
				window_btns.setBtnsHeight(btn.height_window_btns_big);
				additional_btns.setBtnsWidth(tb_ui_px(btn.width_small_btns_compact_big));
			} else {
				topleft_btns.setPadding([0,8,0,4]);
				window_btns.setBtnsHeight(btn.height_window_btns_compact);
				additional_btns.setBtnsWidth(tb_ui_px(btn.width_small_btns_compact));
			}
			try { rail_btns.x = 0; } catch (eRailX) {}
			/* 按钮实例是共用的：这四个入口在其它组里也不该亮着，统一关掉 */
			buttons.Library.setVisibility(false);
			buttons.Playlists.setVisibility(false);
			buttons.Artist_Bio.setVisibility(false);
			buttons.Visualization.setVisibility(false);
		} else if(compact_titlebar.isActive()) {
			compact_btns.setBtnsHeight(btn.height+4);
			if(compact_titlebar.isEqual(1)){
				topleft_btns.setPadding([0,8,0,4]);
				window_btns.setBtnsHeight(btn.height_window_btns_compact);
				additional_btns.setBtnsWidth(tb_ui_px(btn.width_small_btns_compact));
			} else {		
				topleft_btns.setPadding([0,18,0,14]);
				if(properties.mini_mainmenu_button) {
					topleft_btns.setPadding([0,18,0,14]);					
					topleft_btns.imgXAdjust(0);
				} else {
					topleft_btns.setPadding([0,18,0,18]);					
					topleft_btns.imgXAdjust(-4);						
				}
				window_btns.setBtnsHeight(btn.height_window_btns_big);		
				additional_btns.setBtnsWidth(tb_ui_px(btn.width_small_btns_compact_big));				
			}
			compact_btns.x = 0;
			
		} else {
			compact_btns.x = 0;
			topleft_btns.setBtnsHeight(btn.height-3);
			topleft_btns.setPadding([0,7,0,2]);
			main_panel_btns.x = 17;
			main_panel_btns.setBtnsHeight(btn.height);
			additional_btns.setBtnsHeight(btn.height);
			window_btns.setBtnsHeight(btn.height_window_btns);
			additional_btns.setBtnsWidth(tb_ui_px(btn.width_small_btns));
		}
		/* 右边界按按钮的实际可见性算：不显示搜索按钮时不能还按“框收起”的旧口径留位，
		   否则框右边会空出约 30px；getWidth(true) 本身已排除不可见按钮。
		   初始化早期 buttons 可能还没建，用 try 兜一下，取不到就按 0 算 */
		var _showSearchW = 0;
		try { if (buttons.ShowSearch.isVisible()) _showSearchW = buttons.ShowSearch.w + 5; } catch (eSSW) {}
		cSearchBoxMainDark.marginRight = cSearchBoxMainLight.marginRight = 18 + additional_btns.getWidth(true) - _showSearchW;

		if(!properties.showRightSidebarBtn && !properties.showLightswitchBtn && !properties.showFullscreenBtn && !properties.showNowPlayingBtn && !properties.showConfigLayoutBtn && !properties.showThemeSettingsBtn){
			cSearchBoxMainLight.marginRight -= 10;
			cSearchBoxMainDark.marginRight -= 10;
		}
		main_panel_btns.txtYAdjust(compact_titlebar.isEqual(2)?0:1);
		if(properties.toUpperCase) main_panel_btns.toUpperCase(true);
		if(!properties.showPanelBtnText) main_panel_btns.displayLabel(false);
		/* 从第 4 种形态退回老三种：把为侧栏藏掉的入口按钮按宽度规则放回来 */
		if (!railTitleMode()) { try { set_main_btns_visibility(); } catch (eSMV) {} }
	}
	g_searchbox.adapt_look_to_layout();
	if(!properties.show_visualization) buttons.Visualization.setVisibility(false);
	g_panel.on_size_changed();
	/* 按钮组一换位置，拖拽区（伪标题栏）和 Win11 最大化按钮命中区都跟着变，
	   这在迷你/完整、侧栏折叠、紧凑标题栏切换时都可能不伴随窗口尺寸变化，
	   所以在这里主动重注册一次（两个函数内部都按 key 去重，重复调用无成本）。 */
	try { SetPseudoCaption(); } catch (ePCadp) {}
	try { syncSnapArea(); } catch (eSNAadp) {}
	tb_apply_glyphs();
}
function SetCaptionTitleSize(){
	if(layout_state.isEqual(1)) {
		caption_title_x = topleft_btns.getWidth()+15;
		caption_title_w = window.Width-window_btns.getWidth()-topleft_btns.getWidth()-20;
	} else {
		caption_title_x = topleft_btns.getWidth()+13;
		caption_title_w = window.Width-window_btns.getWidth()-topleft_btns.getWidth()-20;
	}
}
function oPanel(name, firstPaintCallback){
	this.name = name;
	this.firstPaintCallback = firstPaintCallback;
	this.firstPaint = true;
	this.on_size_changed = function(){
		this.firstPaint = true;
	}
	this.draw = function(){
		if(this.firstPaint){
			this.firstPaintCallback && this.firstPaintCallback();
			this.firstPaint = false;
		}
	};
}
/* Win11 Snap Layouts：把自绘最大化按钮的矩形注册成原生命中区（fb.Window.SetMaximizeButtonArea，面板客户区坐标）。
   只注册命中区，绘制/点击仍走原按钮逻辑；坐标是当前面板客户区像素。
   必须在 window_btns.draw 之后调用：JSButton.draw 会把实际位置写回 x/y。
   矩形没变就不重复调接口，避免每帧重绘都注册一次。 */
var g_snapAreaKey = null;
function syncSnapArea(){
	try {
		if (typeof fb === 'undefined' || !fb.Window || typeof fb.Window.SetMaximizeButtonArea !== 'function') return;
		var key = 'off', x = 0, y = 0, w = 0, h = 0;
		if (window_btns && !window_btns.hide && buttons && buttons.Max && buttons.Max.isVisible()) {
			x = Math.round(buttons.Max.x); y = Math.round(buttons.Max.y);
			w = Math.round(buttons.Max.w); h = Math.round(buttons.Max.h);
			if (x >= 0 && y >= 0 && w > 0 && h > 0) key = 'fb:' + x + ',' + y + ',' + w + ',' + h;
		}
		if (key === g_snapAreaKey) return;
		g_snapAreaKey = key;
		if (key === 'off') fb.Window.ClearMaximizeButtonArea();
		else fb.Window.SetMaximizeButtonArea(x, y, w, h);
	} catch (eSnap) {}
}

function drawAllButtons(gr) {
	if (railTitleMode()) {
		/* 第 4 形态独立绘制：窗口键 + rail_btns，四个主区入口不在这个组里 */
		try {
			window_btns.draw(gr);
			if (rail_btns) rail_btns.draw(gr);
		} catch (eRailDraw) {}
		syncSnapArea();
		return;
	}
	if(compact_titlebar.isActive() && layout_state.isEqual(0)){
		window_btns.draw(gr);
		compact_btns.draw(gr);
	} else {
		topleft_btns.draw(gr);
		main_panel_btns.draw(gr);
		window_btns.draw(gr);
		additional_btns.draw(gr);
	}
	syncSnapArea();
}

function set_main_btns_visibility(){
	/* 第 4 种形态：主区入口按钮固定不画（7 个入口都在左侧侧栏里） */
	if (railTitleMode()) {
		buttons.Playlists.setVisibility(false);
		buttons.Artist_Bio.setVisibility(false);
		buttons.Library.setVisibility(false);
		buttons.Visualization.setVisibility(false);
		return;
	}
	if((compact_titlebar.isActive() && !g_searchbox.hide) || layout_state.isEqual(1)) {
		buttons.Playlists.setVisibility(false);
		buttons.Artist_Bio.setVisibility(false);
		buttons.Library.setVisibility(false);
		buttons.Visualization.setVisibility(false);
		return;
	}

	if(!g_searchbox.hide) var searchbox_width = cSearchBox.width;
	else var searchbox_width = 0;

	if(properties.show_visualization){
		if(ww-cSearchBox.marginRight-searchbox_width<btn.left_m+btn.width*4+btn.padding*3) buttons.Visualization.setVisibility(false);
		else buttons.Visualization.setVisibility(true);
	}
	if(ww-cSearchBox.marginRight-searchbox_width<btn.left_m+btn.width*3+btn.padding*2) buttons.Artist_Bio.setVisibility(false);
	else buttons.Artist_Bio.setVisibility(true);
	if(ww-cSearchBox.marginRight-searchbox_width<btn.left_m+btn.width*2+btn.padding*1) buttons.Playlists.setVisibility(false);
	else buttons.Playlists.setVisibility(true);
	buttons.Library.setVisibility(true);
}
// -------------------------------- WSH Callbacks -------------------------------------------
function on_size(w, h) {
    ww = Math.max(w,globalProperties.miniMode_minwidth);
    wh = h;
	try {
		if (typeof EOLE_TRACE_ON !== 'undefined' && EOLE_TRACE_ON) {
			var _tf = fb.ProfilePath + 'Eole\\eole-settings\\resize_trace.log';
			var _now = Date.now();
			var _gap = (typeof g_tbLastSizeTime !== 'undefined' && g_tbLastSizeTime) ? (_now - g_tbLastSizeTime) : -1;
			g_tbLastSizeTime = _now;
			var _old = '';
			try { _old = utils.ReadTextFile(_tf) || ''; } catch (eR0) {}
			if (_old.length > 20000) _old = _old.slice(_old.length - 12000);
			utils.WriteTextFile(_tf, _old + 'titlebar.on_size size=' + ww + 'x' + wh + ' gap=' + _gap + '\n');
		}
	} catch (eR1) {}
	/* 最小化/恢复途中会收到退化尺寸（如 150x36、8x36），这时算按钮位置没有意义，
	   而且会把尺寸记进 fullMode_savedwidth 之类的属性里。等真实尺寸再算。 */
	try {
		if (fb.Window.IsMinimized || w < 40 || h < 40) return;
	} catch (eDeg) {}
	/* 第 4 种形态是独立档位：按钮组换成 rail_btns，不再右移 */
	if (railTitleMode()) {
		try { rail_btns.x = 0; } catch (eRailShift) {}
	}
	var fullscreen =  g_uihacks.getFullscreenState();
	var mainWindowState =  g_uihacks.getMainWindowState();
	if(layout_state.isEqual(0)){
		if(!fullscreen && mainWindowState==0) properties.fullMode_savedwidth=ww;
		set_main_btns_visibility();
	} else {
		/* 迷你布局允许保持最大化：不再因窗口最大化而自动弹回标准布局；
		   「恢复标准播放器」由 Mini 槽位按钮手动触发。 */
	}
	setMaxButton();
	g_panel.on_size_changed();
}
var PSEUDO_CAPTION_TOP = 4;
var PSEUDO_CAPTION_ROW1_H = 27;
var PSEUDO_CAPTION_USE_GAP = true;
var PSEUDO_CAPTION_GAP_MIN_WIDTH = 80;
var PSEUDO_CAPTION_FOLLOW_CURSOR = true;

var PC_ZONE_NONE = 0, PC_ZONE_ROW1 = 1, PC_ZONE_GAP = 2;
var g_pc_zone = PC_ZONE_NONE;
var g_pc_key = "";

function pseudoCaptionGap(){
	var l, r;
	try {
		l = main_panel_btns.x + main_panel_btns.getWidth(true);
	} catch (e) { return null; }
	try {
		r = ww - window_btns.getWidth();
		if(additional_btns && additional_btns.getWidth(true) > 0)
			r = Math.min(r, ww - additional_btns.x - additional_btns.getWidth(true));
		if(g_searchbox && !g_searchbox.hide)
			r = Math.min(r, ww - g_searchbox.w - cSearchBox.marginRight);
	} catch (e) { return null; }
	if(!(r > l)) return null;
	return {x: l, w: r - l};
}

function pseudoCaptionRow1(){
	var x, r;
	try {
		x = topleft_btns.getWidth();
		r = ww - window_btns.getWidth();
	} catch (e) { return null; }
	if(!(r > x)) return null;
	return {x: x, y: PSEUDO_CAPTION_TOP, w: r - x, h: PSEUDO_CAPTION_ROW1_H};
}

function pseudoCaptionGapRect(){
	if(!PSEUDO_CAPTION_USE_GAP) return null;
	var gap = pseudoCaptionGap();
	if(!gap || gap.w < PSEUDO_CAPTION_GAP_MIN_WIDTH) return null;
	return {x: gap.x, y: PSEUDO_CAPTION_TOP, w: gap.w,
		h: Math.max(PSEUDO_CAPTION_ROW1_H, wh - PSEUDO_CAPTION_TOP)};
}

function pcHit(r, x, y){
	return !!r && x >= r.x && x < r.x + r.w && y >= r.y && y < r.y + r.h;
}

function pcApply(zone, r){
	if(!r) r = {x: 0, y: 0, w: 0, h: 0};
	var key = zone + ":" + Math.round(r.x) + "," + Math.round(r.y) + "," +
		Math.round(r.w) + "," + Math.round(r.h);
	if(key === g_pc_key) return;
	g_pc_key = key;
	g_pc_zone = zone;
	try { g_uihacks.SetPseudoCaption(r.x, r.y, Math.max(0, r.w), r.h); } catch (e) {}
}

function pseudoCaptionFollow(x, y){
	if(!PSEUDO_CAPTION_FOLLOW_CURSOR) return;
	if(!layout_state.isEqual(0) || compact_titlebar.isActive()) return;
	var row1 = pseudoCaptionRow1();
	if(pcHit(row1, x, y)) { pcApply(PC_ZONE_ROW1, row1); return; }
	var gap = pseudoCaptionGapRect();
	if(pcHit(gap, x, y)) { pcApply(PC_ZONE_GAP, gap); return; }
}

function SetPseudoCaption(){
	g_pc_key = "";
	if (railTitleMode()) {
		/* 第 4 种形态：拖动区让出 rail_btns 的宽度 */
		g_pc_zone = PC_ZONE_NONE;
		if (g_searchbox && g_searchbox.hide) {
			var railLeftW = 0, railRightW = 0;
			try { railLeftW = rail_btns.getWidth(); } catch (eRLW) { railLeftW = 0; }
			try { railRightW = window_btns.getWidth(); } catch (eRRW) { railRightW = 0; }
			try {
				g_uihacks.SetPseudoCaption(railLeftW, 8,
					Math.max(0, ww - railLeftW - railRightW), railBarH() - 8);
			} catch (ePCrail) {}
		} else {
			try { g_uihacks.SetPseudoCaption(0, 8, 0, 28); } catch (ePCrail2) {}
		}
		return;
	}
	if(layout_state.isEqual(0)) {
		if(!compact_titlebar.isActive()){
			var gap = pseudoCaptionGapRect();
			if(gap) pcApply(PC_ZONE_GAP, gap);
			else pcApply(PC_ZONE_ROW1, pseudoCaptionRow1());
		} else {
			if(g_searchbox.hide) {
				var compact_btns_w = compact_btns.getWidth();
				var window_btns_w = window_btns.getWidth();
				g_pc_zone = PC_ZONE_NONE;
				g_uihacks.SetPseudoCaption(compact_btns_w, 8, ww - compact_btns_w - window_btns_w,
					(compact_titlebar.isEqual(2)?42:28));
			} else {
				g_pc_zone = PC_ZONE_NONE;
				g_uihacks.SetPseudoCaption(0, 8, 0, 28);
			}
		}
	} else {
		var window_btns_w = window_btns.getWidth();
		var topleft_btns_w = topleft_btns.getWidth();
		g_pc_zone = PC_ZONE_NONE;
		g_uihacks.SetPseudoCaption(topleft_btns_w, 8, ww - window_btns_w - topleft_btns_w, 28);
	}
}

function on_paint(gr) {
	try {
		if (typeof fw_sharedOn === 'function' && fw_sharedOn() &&
			window.SupportPseudoTransparency !== true) window.SupportPseudoTransparency = true;
	} catch (ePT) {}
	gr.SetTextRenderingHint(globalProperties.TextRendering);

	/* 第 4 种形态：走紧凑栏同一套绘制（虚拟 compact=1/2），最后叠箭头与曲目信息 */
    drawAllButtons(gr);
	g_panel.draw();

	if(properties.tracktitle_ontop && !layout_state.isEqual(1) && !(compact_titlebar.isActive() && layout_state.isEqual(0))){
		gr.GdiDrawText(caption_title, g_font.normal, colors.normal_txt, caption_title_x, 0, caption_title_w, 29, DT_LEFT| DT_VCENTER | DT_CALCRECT | DT_NOPREFIX | DT_END_ELLIPSIS);
	}

	if(layout_state.isEqual(0)){
		/* 第 4 种形态：搜索框左边让出箭头位、右边界不动——宽度已在 on_size 里减掉，
		   这里不能再额外加偏移，否则右边界会顶到窗口键 */
		g_searchbox.draw(gr, ww - g_searchbox.w - cSearchBox.marginRight, cSearchBox.marginTop);
	} else {
		g_searchbox.draw(gr, cSearchBox.marginLeft, cSearchBox.marginTop);
	}

	if (railTitleMode()) { try { railPaintExtras(gr); } catch (eRPE) {} }

}
/* ===== 模式 5：视频面板自动切换 =====
   装了 foo_ui_webview2、布局里有 caption 为 "video" 的面板、且当前曲目是视频文件 → 自动进模式 5；
   换到音频曲目或停止 → 回到进之前的模式。
   用户手动把模式从 5 切走以后，本曲不再被拉回（见 onPanelSettingChanged）。
   迷你布局、MilkDrop 全屏时不动作。没有 video 面板时模式 5 只手动进入，不再退化成歌词页。
   曲目扩展名只认 Chromium 能解的容器：mp4 / m4v / mov / webm / ogv。
   mkv、avi、ts 这类 web 端解不了，自动切过去只会得到一块黑屏，所以不触发。 */
var MPV_VIDEO_EXT = ['mp4','m4v','mov','webm','ogv'];
var mpvAutoPrev = -1;           /* 自动进入前的模式号；-1 = 当前不是自动进入的 */
var mpvAutoTimer = 0;
var mdFullscreenHere = false;   /* 跟随 Eole_layout 的 MilkDrop 全屏广播 */

function mpvPluginOn() {
	try { return !!utils.CheckComponent('foo_ui_webview2', true); } catch(e) { return false; }
}
/* 布局里有没有那个视频面板：caption 固定为 "video"，不做候选名也不遍历兜底。
   没有就不自动切，否则会把用户从正在看的界面上拉到一块空白上。 */
function mpvPanelPresent() {
	try { return !!window.GetPanel('video'); } catch(e) { return false; }
}
/* 布局里是否已有主题设置面板。
   先按 caption 问一次；找不到就遍历子面板，用 PanelObject.Name / Text 兜底——
   新建的面板 DUI 标题常常还停在插件默认名（"JS 分离器"），caption 对不上，
   但 Name 会是 DefinePanel 里那个 ThemeSettings。
   最后还有一条硬兜底：ThemeSettings 面板启动时会广播 ts_panel_ready。 */
var g_themeSettingsReady = false;
function themeSettingsPanelFind() {
	try { var p = window.GetPanel('ThemeSettings'); if (p) return p; } catch(e) {}
	var n = 0;
	try { n = window.GetPanelCount(); } catch(e2) { n = 0; }
	for(var i = 0; i < n; ++i) {
		var q = null;
		try { q = window.GetPanelByIndex(i); } catch(e3) { q = null; }
		if(!q) continue;
		var t = '', nm = '';
		try { t = String(q.Text === undefined ? '' : q.Text).replace(/^\s+|\s+$/g, ''); } catch(e4) {}
		try { nm = String(q.Name === undefined ? '' : q.Name).replace(/^\s+|\s+$/g, ''); } catch(e5) {}
		if(t.toLowerCase() === 'themesettings' || nm.toLowerCase() === 'themesettings') return q;
	}
	return null;
}
/* 同步握手：NotifyOthers 会同步调用其它面板的 on_notify_data。
   先发 ts_panel_query，若 theme_settings.js 已加载，其处理器会立刻
   回 ts_panel_ready 把 g_themeSettingsReady 置真——返回时状态已新。
   专治"面板后加载错过自报信 / GetPanel 枚举看不见面板"两种情况。 */
function themeSettingsHandshake() {
	try { window.NotifyOthers('ts_panel_query', 1); } catch (eHandshake) {}
}
function themeSettingsPanelOn() {
	if (!g_themeSettingsReady) themeSettingsHandshake();
	return !!themeSettingsPanelFind() || g_themeSettingsReady;
}
/* 打开主题设置面板（主区模式 6）。主菜单 id 10 与标题栏那个齿轮按钮共用这一处：
   迷你布局没有主区，先切回完整布局；toggleLayoutMode 会改窗口尺寸，
   所以要等一拍再切模式。 */
/* 退出主题设置面板：回到进入前的主区模式；异常或首次使用回媒体库（模式 0）。
   设置面板右上角的「退出设置」和标题栏按钮的二次点击共用这一处。 */
function exitThemeSettingsPanel() {
	var prev = 0;
	try {
		prev = parseInt(window.GetProperty("属性·主题设置返回模式", 0));
		if (!isFinite(prev) || prev < 0 || prev > 5) prev = 0;
	} catch(eEP) { prev = 0; }
	main_panel_state.setValue(prev);
	get_colors(); g_searchbox.adapt_look_to_layout();
}

function openThemeSettingsPanel() {
	/* 二次点击同一个入口 = 退出：已经停在模式 6 就直接回上一次的界面 */
	try {
		var nowMode = parseInt(main_panel_state.value);
		if (isFinite(nowMode) && nowMode === 6) {
			exitThemeSettingsPanel();
			return;
		}
	} catch(eTM) {}
	/* 先记住当前主区模式，设置面板点「退出设置」时原路返回；
	   已经就在模式 6 时不覆盖，免得把记忆写成 6 之后回不去 */
	try {
		var curMode = parseInt(main_panel_state.value);
		if (isFinite(curMode) && curMode >= 0 && curMode <= 5) {
			window.SetProperty("属性·主题设置返回模式", curMode);
		}
	} catch(eRS) {}
	if(layout_state.isEqual(1)) {
		toggleLayoutMode(0);
		window.SetTimeout(function(){
			try {
				main_panel_state.setValue(6);
				get_colors(); g_searchbox.adapt_look_to_layout();
			} catch(eOTS) {}
		}, 200);
	} else {
		main_panel_state.setValue(6);
		get_colors(); g_searchbox.adapt_look_to_layout();
	}
}
function mpvTrackIsVideo() {
	var np = null;
	try { np = fb.GetNowPlaying(); } catch(e0) { np = null; }
	if(!np) return false;
	var path = '';
	try { path = String(np.Path || ''); } catch(e1) { path = ''; }
	if(!path) return false;
	var dot = path.lastIndexOf('.');
	if(dot < 0) return false;
	var ext = path.slice(dot + 1).toLowerCase();
	var q = ext.search(/[?#]/);
	if(q >= 0) ext = ext.slice(0, q);
	for(var i=0;i<MPV_VIDEO_EXT.length;++i) if(MPV_VIDEO_EXT[i]===ext) return true;
	return false;
}
function mpvAutoApply() {
	if(layout_state.isEqual(1)) return;          /* 迷你布局：没有主区 */
	if(mdFullscreenHere) return;                 /* MilkDrop 全屏：先别动 */
	/* 没装 foo_ui_webview2、布局里没有 caption 为 video 的面板、或当前曲目不是视频
	   → 退出自动进入的模式 5 */
	if(!mpvPluginOn() || !mpvPanelPresent() || !mpvTrackIsVideo()) { mpvAutoLeave(); return; }
	var mode = parseInt(main_panel_state.value);
	if(!isFinite(mode)) mode = 0;
	/* 正在主题设置页时不抢：用户主动停在这里，视频让它自己播 */
	if(mode === 6) { mpvAutoLeave(); return; }
	if(mode === 5 || mpvAutoPrev >= 0) return;
	mpvAutoPrev = mode;
	main_panel_state.setValue(5);
	try { get_colors(); g_searchbox.adapt_look_to_layout(); } catch(e2) {}
}
/* 只在「本次模式 5 是自动进入的」情况下回退，用户手动选的模式 5 不受影响 */
function mpvAutoLeave() {
	if(mpvAutoPrev < 0) return;
	var back = mpvAutoPrev;
	mpvAutoPrev = -1;
	main_panel_state.setValue(back);
	try { get_colors(); g_searchbox.adapt_look_to_layout(); } catch(e2) {}
}
function mpvAutoSoon() {
	if(mpvAutoTimer) { clearTimeout(mpvAutoTimer); mpvAutoTimer = 0; }
	mpvAutoTimer = setTimeout(function(){
		mpvAutoTimer = 0;
		try { mpvAutoApply(); } catch(e) {}
	}, 250);
}
function mpvAutoCancel() {
	mpvAutoPrev = -1;
	if(mpvAutoTimer) { clearTimeout(mpvAutoTimer); mpvAutoTimer = 0; }
}
/* pss_switch.js 的 setValue 钩子：用户把模式从 5 手动改走 → 本曲不再自动拉回 */
function onPanelSettingChanged(name, value) {
	if(name !== "main_panel_state") return;
	if(Number(value) === 5) return;
	if(mpvAutoPrev >= 0) mpvAutoCancel();
}

function on_playback_new_track(metadb){
	eval_caption_title(metadb);
	if(properties.showwallpaper && properties.wallpapermode == 0) {
	};
	try { mpvAutoSoon(); } catch(eMpv) {}
	window.Repaint();
}
function eval_caption_title(metadb){
	if(metadb)
		caption_title = fb.TitleFormat(lxFillFormat(properties.tracktitle_format)).EvalWithMetadb(metadb).replace(/\r?\n/gm, ' ');
}
/* 广播到了以后重算一次标题；洛雪元数据推送很密，100ms 合并一次重绘 */
var lx_refresh_timer = 0;
function lxRefresh() {
	try { eval_caption_title(fb.GetNowPlaying()); } catch (e) { return; }
	if (lx_refresh_timer) return;
	lx_refresh_timer = setTimeout(function() {
		lx_refresh_timer = 0;
		window.Repaint();
	}, 100);
}
function on_playback_stop(reason) {
	switch(reason) {
	case 0: // user stop
	case 1: // eof (e.g. end of playlist)
		caption_title = caption_title_default;
		break;
	case 2: // starting_another (only called on user action, i.e. click on next button)
		break;
	};
	/* 停止/播完时直接回退（reason 2 是「马上开始下一首」，交给 on_playback_new_track 判断） */
	if(reason !== 2) { try { mpvAutoLeave(); } catch(eMpv) {} }
	window.Repaint();
}

function on_mouse_move(x,y,m){
	if(g_cursor.x==x && g_cursor.y==y) return;
	pseudoCaptionFollow(x, y);
	g_cursor.onMouse("move", x, y, m);
    g_searchbox.on_mouse("move", x, y);
	topleft_btns.on_mouse("move",x,y);
	main_panel_btns.on_mouse("move",x,y);
	window_btns.on_mouse("move",x,y);
	compact_btns.on_mouse("move",x,y);
	all_btns.on_mouse("move",x,y);
}

function on_mouse_leave() {
    g_searchbox.on_mouse("leave", 0, 0);
	topleft_btns.on_mouse("leave");
	main_panel_btns.on_mouse("leave");
	window_btns.on_mouse("leave");
	compact_btns.on_mouse("leave");
	all_btns.on_mouse("leave");
}

function on_mouse_lbtn_down(x,y){
	g_searchbox.on_mouse("lbtn_down", x, y);
	all_btns.on_mouse("lbtn_down",x, y);
}

function on_mouse_lbtn_up(x,y){
	g_searchbox.on_mouse("lbtn_up", x, y);
	all_btns.on_mouse("lbtn_up",x, y);
}
function on_mouse_lbtn_dblclk(x, y) {
	all_btns.on_mouse("dble_click",x, y);
}
function on_mouse_rbtn_down(x, y, mask) {
	g_searchbox.on_mouse("rbtn_down", x, y);
}
function on_mouse_wheel(step, stepstrait, delta){
	if(typeof(stepstrait) == "undefined" || typeof(delta) == "undefined") intern_step = step;
	else intern_step = stepstrait/delta;
	if(utils.IsKeyPressed(VK_CONTROL)) { // zoom all elements
		var zoomStep = 1;
		var previous = globalProperties.fontAdjustement;
		if(!timers.mouseWheel) {
			if(intern_step > 0) {
				globalProperties.fontAdjustement += zoomStep;
				if(globalProperties.fontAdjustement > globalProperties.fontAdjustement_max) globalProperties.fontAdjustement = globalProperties.fontAdjustement_max;
			} else {
				globalProperties.fontAdjustement -= zoomStep;
				if(globalProperties.fontAdjustement < globalProperties.fontAdjustement_min) globalProperties.fontAdjustement = globalProperties.fontAdjustement_min;
			};
			if(previous != globalProperties.fontAdjustement) {
				timers.mouseWheel = setTimeout(function() {
					on_notify_data('set_font',globalProperties.fontAdjustement);
					window.NotifyOthers('set_font',globalProperties.fontAdjustement);
					timers.mouseWheel && clearTimeout(timers.mouseWheel);
					timers.mouseWheel = false;
				}, 100);
			};
		};
	}
}
function on_mouse_rbtn_up(x, y){
        var _menu = window.CreatePopupMenu();
        var idx;

		_menu.AppendMenuItem(MF_STRING, 103, "设置...");

		if(layout_state.isEqual(0)) {
			_menu.AppendMenuItem(MF_STRING, 1, "本地音乐");
			_menu.AppendMenuItem(MF_STRING, 2, "播放列表");
			_menu.AppendMenuItem(MF_STRING, 3, "简介歌词");
			if(properties.show_visualization) _menu.AppendMenuItem(MF_STRING, 4, "洛雪音源");
			/* MilkDrop 主面板（模式 4）。单选标记分开处理：1~4 是连续的主区模式，
			   8 在主菜单 id 里被 5/6/7（全屏、迷你、切回标准）隔开，塞不进同一个 radio 区间 */
			_menu.AppendMenuItem(MF_STRING, 8, "可视效果");
			/* 模式 5：固定显示「视频」，面板 caption 就是 video */
			_menu.AppendMenuItem(MF_STRING, 9, "视频面板");
			/* 模式 6：主题设置页。布局里还没加 ThemeSettings 元素时置灰，避免点进去只看到媒体库 */
			_menu.AppendMenuItem(themeSettingsPanelOn() ? MF_STRING : MF_GRAYED, 10, "主题设置");
			if(!themeSettingsPanelOn()) _menu.AppendMenuItem(MF_GRAYED, 0, "   （布局里还没有 ThemeSettings 面板）");
			var _mpIdx = parseInt(main_panel_state.value);
			if(!isFinite(_mpIdx)) _mpIdx = 0;
			if(_mpIdx <= 3) _menu.CheckMenuRadioItem(1, 4, _mpIdx+1);
			else if(_mpIdx === 4) _menu.CheckMenuItem(8, true);
			else if(_mpIdx === 5) _menu.CheckMenuItem(9, true);
			else _menu.CheckMenuItem(10, true);
			/* 折叠侧边栏布局没有「迷你播放器」形态（侧栏只属于完整布局），置灰 */
			_menu.AppendMenuItem(railTitleMode() ? MF_GRAYED : MF_STRING, 6, "迷你播放器");
			if(g_uihacks.getFullscreenState())
				_menu.AppendMenuItem(MF_STRING, 5, "退出全屏");
			else
				_menu.AppendMenuItem(MF_STRING, 5, "全屏");
		} else {
			_menu.AppendMenuItem(MF_STRING, 7, "切换到标准播放器");
		}

		if(utils.IsKeyPressed(VK_SHIFT)) {
			_menu.AppendMenuItem(MF_STRING, 100, "属性 ");
			_menu.AppendMenuItem(MF_STRING, 101, "配置...");
			_menu.AppendMenuItem(MF_STRING, 102, "重新加载");
		}
        idx = _menu.TrackPopupMenu(x,y);
        switch(true) {
            case (idx == 1):
				main_panel_state.setValue(0);
				get_colors();g_searchbox.adapt_look_to_layout();
                break;
            case (idx == 2):
				main_panel_state.setValue(1);
				get_colors();g_searchbox.adapt_look_to_layout();
                break;
            case (idx == 3):
				main_panel_state.setValue(2);
				get_colors();g_searchbox.adapt_look_to_layout();
                break;
            case (idx == 4):
				main_panel_state.setValue(3);
				get_colors();g_searchbox.adapt_look_to_layout();
                break;
            case (idx == 8):
				main_panel_state.setValue(4);
				get_colors();g_searchbox.adapt_look_to_layout();
                break;
            case (idx == 9):
				main_panel_state.setValue(5);
				get_colors();g_searchbox.adapt_look_to_layout();
                break;
            case (idx == 10):
				/* 主题设置页在主区里，迷你布局没有主区：与标题栏齿轮按钮同源 */
				openThemeSettingsPanel();
                break;
            case (idx == 5):
				g_uihacks.toggleFullscreen();
                break;
            case (idx == 6):
				toggleLayoutMode(1);get_colors();g_searchbox.adapt_look_to_layout();
                break;
            case (idx == 7):
				toggleLayoutMode(0);get_colors();g_searchbox.adapt_look_to_layout();
                break;
            case (idx == 100):
                window.ShowProperties();
                break;
            case (idx == 101):
                window.ShowConfigure();
                break;
            case (idx == 102):
                reloadPanelSafe();
                break;
			case (idx == 103):
				draw_settings_menu(x,y);
                break;
            default:
				return true;
        }
        /* 设置…菜单里的开关改过了：让主题设置页重查一次缓存 */
        try { window.NotifyOthers("ts_titlebar_refresh", 1); } catch (eTR1) {}
        _menu = undefined;
        return true;
}
/* ===== 窗口外观控制项：原生边框与标题栏 / 原生菜单栏 / 原生状态栏 =====
   实现已下沉到 theme_common.js（chromeRead / chromeApply），
   主题设置页与标题栏共用同一份逻辑和同一个配置文件。 */
function draw_settings_menu(x,y){
        var _menu = window.CreatePopupMenu();
		var _menu3 = window.CreatePopupMenu();
		var _menu3A = window.CreatePopupMenu();
		var _menu_button = window.CreatePopupMenu();
        var idx;

		/* 四种标题栏形态：前三种是原来的 0/1/2，第四种「折叠侧边栏」= 3。
           四种之间可以随便切，切到 3 时布局会把 Sidebar 面板摆到左侧、标题栏变 40px；
           切回 0/1/2 时布局把 Sidebar 收起来，完全回到原来的样子。 */
		_menu.AppendMenuItem(MF_STRING, 1811, "标准两行标题栏");
		_menu.AppendMenuItem(MF_STRING, 1812, "常规紧凑标题栏");
		_menu.AppendMenuItem(MF_STRING, 1813, "加宽紧凑标题栏");
		_menu.AppendMenuItem(MF_STRING, 1815, "折叠侧边栏模式");
		var tbMode = parseInt(compact_titlebar.getValue());
		if (isNaN(tbMode)) tbMode = 0;
		if (tbMode === 3) _menu.CheckMenuItem(1815, true);
		else _menu.CheckMenuRadioItem(1811, 1813, tbMode + 1811);
		
		/* 侧栏形态既有入口按钮没有、又有曲目信息，所以这两项在 rail 态要能点：
		   真·紧凑 1/2 才置灰（那两种栏本来就不画曲目信息） */
		var tbInfoGray = compact_titlebar.isActive() && layout_state.isEqual(0) && !railTitleMode();
		_menu.AppendMenuItem(tbInfoGray?MF_GRAYED:MF_STRING, 1800, "标题栏显示曲目信息");
		_menu.CheckMenuItem(1800, properties.tracktitle_ontop)
		_menu.AppendMenuItem(tbInfoGray?MF_GRAYED:MF_STRING, 1809, "标题栏曲目信息格式...");
		_menu.AppendMenuItem(MF_STRING, 1805, "面板按钮文字大写");
		_menu.CheckMenuItem(1805, properties.toUpperCase)
		_menu.AppendMenuItem(MF_STRING, 1810, "迷你主菜单按钮");
		_menu.CheckMenuItem(1810, properties.mini_mainmenu_button)

		_menu.AppendMenuItem(compact_titlebar.isActive() ? MF_GRAYED : MF_STRING, 1801, "始终显示搜索框");
		_menu.CheckMenuItem(1801, properties.alwaysShowSearch)

		_menu.AppendMenuItem(MF_STRING, 1900, "启动时恢复面板状态");
		_menu.CheckMenuItem(1900, properties.Remember_previous_state)

		_menu.AppendMenuItem(MF_STRING, 1901, "隐藏洛雪音源面板");
		_menu.CheckMenuItem(1901, !properties.show_visualization)
		_menu_button.AppendMenuItem(MF_STRING, 1806, "右侧栏可见性");
		_menu_button.CheckMenuItem(1806, properties.showNowPlayingBtn);
		_menu_button.AppendMenuItem(MF_STRING, 1808, "面板布局");
		_menu_button.CheckMenuItem(1808, properties.showConfigLayoutBtn);		
		_menu_button.AppendMenuItem(MF_STRING, 1807, "右侧栏功能");
		_menu_button.CheckMenuItem(1807, properties.showRightSidebarBtn);
		_menu_button.AppendMenuItem(MF_STRING, 1803, "明暗切换");
		_menu_button.CheckMenuItem(1803, properties.showLightswitchBtn);
		_menu_button.AppendMenuItem(MF_STRING, 1804, "全屏");
		_menu_button.CheckMenuItem(1804, properties.showFullscreenBtn);
		_menu_button.AppendMenuItem(MF_STRING, 1814, "主题设置");
		_menu_button.CheckMenuItem(1814, properties.showThemeSettingsBtn);
		/* 框外搜索按钮：与“始终显示搜索框”分开，勾选＝显示那颗放大镜按钮 */
		_menu_button.AppendMenuItem(MF_STRING, 1816, "搜索按钮");
		_menu_button.CheckMenuItem(1816, properties.showSearchBtn);
		_menu_button.AppendTo(_menu,MF_STRING, "按钮...");




        idx = _menu.TrackPopupMenu(x,y);
        switch(true) {
			case (idx == 1800):
				properties.tracktitle_ontop = !properties.tracktitle_ontop;
				window.SetProperty("显示·曲目标题", properties.tracktitle_ontop);
				adapt_buttons_to_layout();
				window.Repaint();
				break;
			case (idx == 1801):
				properties.alwaysShowSearch = !properties.alwaysShowSearch;
				window.SetProperty("显示·始终显示搜索框", properties.alwaysShowSearch);
				g_searchbox.toggleVisibility(true);
				adapt_buttons_to_layout();
				window.Repaint();
				break;
			case (idx == 1803):
				properties.showLightswitchBtn = !properties.showLightswitchBtn;
				window.SetProperty("显示·显示明暗切换按钮", properties.showLightswitchBtn);
				adapt_buttons_to_layout();
				window.Repaint();
				/* 菜单里改了按钮显隐：广播一次，让主题设置页即时对齐 */
				 try { window.NotifyOthers("ts_titlebar_refresh", 1); } catch(eNRT) {}
				break;
			case (idx == 1804):
				properties.showFullscreenBtn = !properties.showFullscreenBtn;
				window.SetProperty("显示·显示全屏按钮", properties.showFullscreenBtn);
				adapt_buttons_to_layout();
				window.Repaint();
				/* 菜单里改了按钮显隐：广播一次，让主题设置页即时对齐 */
				 try { window.NotifyOthers("ts_titlebar_refresh", 1); } catch(eNRT) {}
				break;
			case (idx == 1805):
				properties.toUpperCase = !properties.toUpperCase;
				window.SetProperty("显示·面板按钮文字大写", properties.toUpperCase);
				on_font_changed();
				main_panel_btns.toUpperCase(properties.toUpperCase);
				adapt_buttons_to_layout();
				window.Repaint();
				break;
			case (idx == 1806):
				properties.showNowPlayingBtn = !properties.showNowPlayingBtn;
				window.SetProperty("显示·显示正在播放按钮", properties.showNowPlayingBtn);
				adapt_buttons_to_layout();
				window.Repaint();
				/* 菜单里改了按钮显隐：广播一次，让主题设置页即时对齐 */
				 try { window.NotifyOthers("ts_titlebar_refresh", 1); } catch(eNRT) {}
				break;
			case (idx == 1814):
				properties.showThemeSettingsBtn = !properties.showThemeSettingsBtn;
				window.SetProperty("显示·显示主题设置按钮", properties.showThemeSettingsBtn);
				adapt_buttons_to_layout();
				window.Repaint();
				try { window.NotifyOthers("ts_titlebar_refresh", 1); } catch(eNRT2) {}
				break;
			case (idx == 1816):
				/* 只压框外那颗按钮，不动“始终显示搜索框”；框的显隐照旧由 1801 管 */
				properties.showSearchBtn = !properties.showSearchBtn;
				window.SetProperty("显示·搜索按钮", properties.showSearchBtn);
				adapt_buttons_to_layout();
				syncSearchBtn();
				g_searchbox.on_size();
				window.Repaint();
				try { window.NotifyOthers("ts_titlebar_refresh", 1); } catch(eHSB) {}
				break;
			case (idx == 1807):
				properties.showRightSidebarBtn = !properties.showRightSidebarBtn;
				window.SetProperty("显示·显示右侧栏按钮", properties.showRightSidebarBtn);
				adapt_buttons_to_layout();
				window.Repaint();
				/* 菜单里改了按钮显隐：广播一次，让主题设置页即时对齐 */
				 try { window.NotifyOthers("ts_titlebar_refresh", 1); } catch(eNRT) {}
				break;
			case (idx == 1808):
				properties.showConfigLayoutBtn = !properties.showConfigLayoutBtn;
				window.SetProperty("显示·显示布局配置按钮", properties.showConfigLayoutBtn);
				adapt_buttons_to_layout();
				window.Repaint();
				/* 菜单里改了按钮显隐：广播一次，让主题设置页即时对齐 */
				 try { window.NotifyOthers("ts_titlebar_refresh", 1); } catch(eNRT) {}
				break;				
			case (idx == 1809):
				try {
					new_caption_format = utils.InputBox(window.ID, "请输入标题格式化脚本。\n此处可使用完整的 foobar2000 标题格式化语法。\n\n有关 foobar 标题格式化的信息，请参阅 http://tinyurl.com/lwhay6f", "自定义窗口标题", properties.tracktitle_format, true);
					if (!(new_caption_format == "" || typeof new_caption_format == 'undefined')) {
						properties.tracktitle_format = new_caption_format;
						window.SetProperty("显示·曲目标题格式", properties.tracktitle_format);
						eval_caption_title(fb.GetNowPlaying());
					}
				} catch(e) {
				}
				window.Repaint();
				break;
			case (idx == 1810):
				properties.mini_mainmenu_button = !properties.mini_mainmenu_button;
				window.SetProperty("显示·迷你主菜单按钮", properties.mini_mainmenu_button);
				adapt_buttons_to_layout();
				g_searchbox.on_size();
				window.Repaint();
				break;
			case (idx == 1811):
				btn_initialized = false;
				compact_titlebar.setValue(0);
				get_colors();
				adapt_buttons_to_layout();
				window.Repaint();
				/* 模式切换后按钮组要等下一次 paint 才重建，延迟重算伪标题栏拖动区，
				   否则紧凑模式下会残留上一模式的拖拽条盖住按钮。 */
				window.SetTimeout(function () { try { SetPseudoCaption(); } catch (ePC) {} }, 200);
				break;
			case (idx == 1812):
				btn_initialized = false;
				compact_titlebar.setValue(1);
				get_colors();
				adapt_buttons_to_layout();
				window.Repaint();
				window.SetTimeout(function () { try { SetPseudoCaption(); } catch (ePC) {} }, 200);
				break;
			case (idx == 1813):
				btn_initialized = false;
				compact_titlebar.setValue(2);
				get_colors();
				adapt_buttons_to_layout();
				window.Repaint();
				window.SetTimeout(function () { try { SetPseudoCaption(); } catch (ePC) {} }, 200);
				break;
			case (idx == 1815):
				/* 第 4 种形态：先问布局有没有 Sidebar 面板。没有就别切，
				   否则会切成一张标题栏 40px、左侧却空一块的布局。 */
				if (railPanelQuery() === 0) {
					try {
						fb.ShowPopupMessage('这套布局里还没有 Sidebar 面板，暂时切不到「折叠侧边栏」形态。\n\n' +
							'做法：在 DUI 里加一个 JSplitter，Name 填 Sidebar，脚本照 profile\\Eole\\面板列表.txt ' +
							'里「左侧折叠侧边栏」那一段（theme_common.js → DefinePanel(\'Sidebar\') → pss_switch.js ' +
							'→ sidebar_rail.js），保存布局后再切这一档。', '折叠侧边栏');
					} catch (ePM) {}
					break;
				}
				btn_initialized = false;
				compact_titlebar.setValue(3);
				get_colors();
				adapt_buttons_to_layout();
				window.Repaint();
				railAskState();
				window.SetTimeout(function () { try { SetPseudoCaption(); } catch (ePC) {} }, 200);
				window.SetTimeout(function () { try { railAskState(); } catch (eRAS) {} }, 600);
				break;
			case (idx == 1820):
				var _cs0 = chromeRead();
				_cs0.frame = !_cs0.frame;
				chromeApply(_cs0);
				window.Repaint();
				break;
			case (idx == 1821):
				var _cs1 = chromeRead();
				_cs1.menu = !_cs1.menu;
				chromeApply(_cs1);
				window.Repaint();
				break;
			case (idx == 1822):
				var _cs2 = chromeRead();
				_cs2.status = !_cs2.status;
				chromeApply(_cs2);
				window.Repaint();
				break;
			case (idx == 1823):
				/* 以上全隐藏：三项一起关，回到主题默认的无边框无菜单无状态栏 */
				var _cs23 = chromeRead();
				_cs23.frame = false;
				_cs23.menu = false;
				_cs23.status = false;
				chromeApply(_cs23);
				window.Repaint();
				break;
			case (idx == 1900):
				properties.Remember_previous_state = !properties.Remember_previous_state;
				window.SetProperty("启动时恢复面板状态(可视效果页除外)", properties.Remember_previous_state);
				window.Repaint();
				break;
			case (idx == 1901):
				properties.show_visualization = !properties.show_visualization;
				window.SetProperty("属性·显示可视效果标签页", properties.show_visualization);
				if(main_panel_state.isEqual(3)) main_panel_state.setValue(0);
				/* 侧栏里的「洛雪音源」入口跟着这条属性走：广播一次，侧栏据此增删那一项 */
				try { window.NotifyOthers('rail_lxbox_visible', properties.show_visualization ? 1 : 0); } catch (eLXN) {}
				get_colors();
				adapt_buttons_to_layout();
				window.Repaint();
				break;
			case (idx == 2000):
				properties.showwallpaper = !properties.showwallpaper;
				window.SetProperty("显示·显示壁纸", properties.showwallpaper);
				get_colors();
				window.Repaint();
				break;
            default:
				return true;
        }

        /* 设置…菜单里的开关改过了：让主题设置页重查一次缓存 */
        try { window.NotifyOthers("ts_titlebar_refresh", 1); } catch (eTR1) {}
        _menu = undefined;
		_menu3 = undefined;
		_menu3A = undefined;
		_menu_button = undefined;
        return true;
}
function draw_layout_menu(x,y){
    var basemenu = window.CreatePopupMenu();
	library_menu = window.CreatePopupMenu();
	playlists_menu = window.CreatePopupMenu();
	bio_menu = window.CreatePopupMenu();
	visu_menu = window.CreatePopupMenu();
	minimode_menu = window.CreatePopupMenu();
	right_menu_trackdetails = window.CreatePopupMenu();
	
	wallpaper_visibility = window.CreatePopupMenu();
	wallpaper_visibility.AppendMenuItem(MF_STRING, 4005, "启用");
	wallpaper_visibility.AppendMenuItem(MF_STRING, 4006, "禁用");
	wallpaper_blur = window.CreatePopupMenu();
	wallpaper_blur.AppendMenuItem(MF_STRING, 4007, "启用");
	wallpaper_blur.AppendMenuItem(MF_STRING, 4008, "禁用");

	nowplaying = window.CreatePopupMenu();
	var now_playing_state = getNowPlayingState();
	if(now_playing_state==1) nowplaying.AppendMenuItem(MF_STRING, 4027, "隐藏");
	else nowplaying.AppendMenuItem(MF_STRING, 4027, "显示、隐藏");
	
	right_menu_trackdetails.AppendMenuItem(MF_STRING, 202, "顶部");	
	right_menu_trackdetails.AppendMenuItem(MF_STRING, 203, "底部");			
	right_menu_trackdetails.AppendMenuItem(MF_STRING, 204, "隐藏");
	var track_infos_state = getTrackInfosState();
	if(track_infos_state==0) var checked = 204;
	else if(track_infos_state==1) var checked = 202;
	else if(track_infos_state==2) var checked = 203;
	right_menu_trackdetails.CheckMenuRadioItem(202, 204, checked);				
	right_menu_trackdetails.AppendTo(nowplaying,MF_STRING, "封面、属性");	
	nowplaying.AppendMenuItem((now_playing_state?MF_STRING:MF_GRAYED), 4030, "增加宽度");
	nowplaying.AppendMenuItem((now_playing_state?MF_STRING:MF_GRAYED), 4031, "减小宽度");
	nowplaying.AppendMenuItem((now_playing_state?MF_STRING:MF_GRAYED), 4033, "自定义宽度...");
	nowplaying.AppendMenuItem((now_playing_state?MF_STRING:MF_GRAYED), 4032, "重置");

	if(main_panel_state.isEqual(0)){
		basemenu.AppendMenuItem(MF_GRAYED, 0, "媒体库布局");
		nowplaying.AppendTo(basemenu,MF_STRING, "右侧列表");
		left_menu = window.CreatePopupMenu();
		left_menu.AppendTo(basemenu,MF_STRING, "左侧菜单");
		if(libraryfilter_state.isActive()) left_menu.AppendMenuItem(MF_STRING, 4028, "隐藏");
		else left_menu.AppendMenuItem(MF_STRING, 4028, "显示");
		left_menu.AppendMenuItem((libraryfilter_state.isActive()?MF_STRING:MF_GRAYED), 4034, "增加宽度");
		left_menu.AppendMenuItem((libraryfilter_state.isActive()?MF_STRING:MF_GRAYED), 4035, "减小宽度");
		left_menu.AppendMenuItem((libraryfilter_state.isActive()?MF_STRING:MF_GRAYED), 4037, "自定义宽度...");
		left_menu.AppendMenuItem((libraryfilter_state.isActive()?MF_STRING:MF_GRAYED), 4036, "重置");
	} else if(main_panel_state.isEqual(1)){
		basemenu.AppendMenuItem(MF_GRAYED, 0, "播放列表布局");
		nowplaying.AppendTo(basemenu,MF_STRING, "右侧播放列表");
		playlistpanel_menu = window.CreatePopupMenu();
		playlistpanel_menu.AppendTo(basemenu,MF_STRING, "左侧列表管理");
		playlistpanel_menu.AppendMenuItem(MF_STRING, 4038, "增加宽度");
		playlistpanel_menu.AppendMenuItem(MF_STRING, 4039, "减小宽度");
		playlistpanel_menu.AppendMenuItem(MF_STRING, 4041, "自定义宽度...");
		playlistpanel_menu.AppendMenuItem(MF_STRING, 4040, "重置");
		var FiltersMenu = window.CreatePopupMenu();
		if(filters_panel_state.value>0)
			FiltersMenu.AppendMenuItem(MF_STRING, 4990, "隐藏");
		else
			FiltersMenu.AppendMenuItem(MF_STRING, 4988, "显示");
		FiltersMenu.AppendMenuItem(MF_STRING, 4992, "增加高度");
		FiltersMenu.AppendMenuItem((filters_panel_state.isActive()? MF_STRING : MF_GRAYED), 4991, "减小高度");
		FiltersMenu.AppendMenuItem((filters_panel_state.isActive() ? MF_STRING : MF_GRAYED | MF_DISABLED), 4993, "启用第 1 个筛选器");
		FiltersMenu.CheckMenuItem(4993, (filter1_state.isActive()));
		FiltersMenu.AppendMenuItem((filters_panel_state.isActive() ? MF_STRING : MF_GRAYED | MF_DISABLED), 4994, "启用第 2 个筛选器");
		FiltersMenu.CheckMenuItem(4994, (filter2_state.isActive()));
		FiltersMenu.AppendMenuItem((filters_panel_state.isActive() ? MF_STRING : MF_GRAYED | MF_DISABLED), 4995, "启用第 3 个筛选器");
		FiltersMenu.CheckMenuItem(4995, (filter3_state.isActive()));
		FiltersMenu.AppendTo(basemenu, MF_STRING, "筛选器");
		if(!filters_panel_state.isMaximumValue()) basemenu.AppendMenuItem(MF_STRING, 4996, "隐藏底部播放列表");
		else basemenu.AppendMenuItem(MF_STRING, 4997, "显示底部播放列表");
	} else if(main_panel_state.isEqual(2)){
		basemenu.AppendMenuItem(MF_GRAYED, 0, "正在播放布局");
		nowplaying.AppendTo(basemenu,MF_STRING, "右侧播放列表");

		if(!lyrics_state.isActive()){
			basemenu.AppendMenuItem(MF_STRING, 4999, "显示歌词");
		} else {
			var LyricsMenu = window.CreatePopupMenu();
			LyricsMenu.AppendMenuItem(MF_STRING, 5000, "隐藏");
			LyricsMenu.AppendMenuItem((!lyrics_state.isMaximumValue())?MF_STRING:MF_GRAYED, 4999, "增加宽度");
			LyricsMenu.AppendMenuItem(MF_STRING, 4998, "减小宽度");
			LyricsMenu.AppendTo(basemenu, MF_STRING, "歌词面板");
			LyricsMenu.AppendMenuItem(MF_STRING, 6000, "显示切换按钮");
			LyricsMenu.AppendMenuItem(MF_STRING, 6001, "隐藏切换按钮");			
		}
	} else if(main_panel_state.isEqual(3)){
		basemenu.AppendMenuItem(MF_GRAYED, 0, "洛雪音源布局");
		nowplaying.AppendTo(basemenu,MF_STRING, "右侧播放列表");
	} else if(main_panel_state.isEqual(4)){
		/* 模式 4（MilkDrop）：右栏开关、宽度调整与其它模式同款 */
		basemenu.AppendMenuItem(MF_GRAYED, 0, "MilkDrop 布局");
		nowplaying.AppendTo(basemenu,MF_STRING, "右侧播放列表");
	} else if(main_panel_state.isEqual(5)){
		/* 模式 5（视频）：同上，面板 caption 是 video */
		basemenu.AppendMenuItem(MF_GRAYED, 0, "视频布局");
		nowplaying.AppendTo(basemenu,MF_STRING, "右侧播放列表");
	} else if(main_panel_state.isEqual(6)){
		/* 模式 6（主题设置）：右栏照常保留 */
		basemenu.AppendMenuItem(MF_GRAYED, 0, "主题设置布局");
		nowplaying.AppendTo(basemenu,MF_STRING, "右侧播放列表");
	}

    idx = basemenu.TrackPopupMenu(x, y, 0x0008);

    if (fw_handle_menu(idx)) return true;

    switch (true) {
	case (idx == 202):
		if(getNowPlayingState()==1) {
			toggleTrackInfosState(false,1,true);
		} else {
			toggleTrackInfosState(false,1,false);
			toggleNowPlayingState();
		}
		window.Repaint();
		break;
	case (idx == 203):
		if(getNowPlayingState()==1) {
			toggleTrackInfosState(false,2,true);
		} else {
			toggleTrackInfosState(false,2,false);
			toggleNowPlayingState();
		}			
		window.Repaint();
		break;	
	case (idx == 204):
		if(getNowPlayingState()==1) {
			toggleTrackInfosState(false,0,true);
		} else {
			toggleTrackInfosState(false,0,false);
		}				
		window.Repaint();
		break;			
   case (idx == 4000):
		properties.library_dark_theme=!properties.library_dark_theme;
        window.NotifyOthers("library_dark_theme",properties.library_dark_theme);
		window.SetProperty("媒体库·深色主题", properties.library_dark_theme);
		on_notify_data("library_dark_theme",properties.library_dark_theme);
        window.Repaint();
        break;
   case (idx == 4001):
		properties.playlists_dark_theme=!properties.playlists_dark_theme;
        window.NotifyOthers("playlists_dark_theme",properties.playlists_dark_theme);
		window.SetProperty("播放列表·深色主题", properties.playlists_dark_theme);
		on_notify_data("playlists_dark_theme",properties.playlists_dark_theme);
		runMainMenuCommand("View/ElPlaylist/Refresh");
        window.Repaint();
        break;
   case (idx == 4002):
		properties.bio_dark_theme=!properties.bio_dark_theme;
        window.NotifyOthers("bio_dark_theme",properties.bio_dark_theme);
		window.SetProperty("艺术家简介·深色主题", properties.bio_dark_theme);
		on_notify_data("bio_dark_theme",properties.bio_dark_theme);
        window.Repaint();
        break;
   case (idx == 4003):
		properties.visualization_dark_theme=!properties.visualization_dark_theme;
        window.NotifyOthers("visualization_dark_theme",properties.visualization_dark_theme);
		window.SetProperty("可视效果·深色主题", properties.visualization_dark_theme);
		on_notify_data("visualization_dark_theme",properties.visualization_dark_theme);
        break;
	case (idx == 4012):
		/* 与设置页按钮/滚轮同源，统一走 theme_common 的实现 */
		tsFontStepGlobal(+1);
		on_font_changed();
		break;
	case (idx == 4013):
		/* 与设置页按钮/滚轮同源，统一走 theme_common 的实现 */
		tsFontStepGlobal(-1);
		on_font_changed();
		break;
	case (idx == 4014):
		/* 与设置页按钮/滚轮同源，统一走 theme_common 的实现 */
		tsFontStepGlobal(0);
		on_font_changed();
		break;
	case (idx == 4021):
		Lightswitch(true,true);
		break;
	case (idx == 4022):
		Lightswitch(true,false);
		break;
	case (idx == 4027):
		toggleNowPlayingState();
		break;
	case (idx == 4028):
		libraryfilter_state.toggleValue();
		build_buttons();
		window.Repaint();
		break;
	case (idx == 4030):
		rightplaylist_width.increment(10);
		break;
	case (idx == 4031):
		rightplaylist_width.decrement(10);
		break;
	case (idx == 4032):
		rightplaylist_width.setDefault();
		break;
	case (idx == 4033):
		rightplaylist_width.userInputValue("请输入所需的宽度（像素）。\n默认宽度为 270 像素。\n最小宽度：100 像素。最大宽度：900 像素", "自定义播放列表宽度");
		break;
	case (idx == 4034):
		libraryfilter_width.increment(10);
		break;
	case (idx == 4035):
		libraryfilter_width.decrement(10);
		break;
	case (idx == 4036):
		libraryfilter_width.setDefault();
		break;
	case (idx == 4037):
		libraryfilter_width.userInputValue("请输入所需的宽度（像素）。\n默认宽度为 210 像素。\n最小宽度：100 像素。最大宽度：900 像素", "自定义左侧菜单宽度");
		break;
	case (idx == 4038):
		playlistpanel_width.increment(10);
		break;
	case (idx == 4039):
		playlistpanel_width.decrement(10);
		break;
	case (idx == 4040):
		playlistpanel_width.setDefault();
		break;
	case (idx == 4041):
		playlistpanel_width.userInputValue("请输入所需的宽度（像素）。\n默认宽度为 180 像素。\n最小宽度：100 像素。最大宽度：900 像素", "自定义左侧菜单宽度");
		break;
    case (idx == 4988):
		if(properties.savedFilterState>=0 && !properties.displayToggleBtns) filters_panel_state.setValue(properties.savedFilterState);
		else filters_panel_state.setValue(1);
        break;
    case (idx == 4990):
		saveFilterState();
		filters_panel_state.setValue(0);
        break;
    case (idx == 4991):
		filters_panel_state.decrement(1);
        break;
    case (idx == 4992):
		filters_panel_state.increment(1);
        break;
    case (idx == 4993):
		if(!filter2_state.isActive() && !filter3_state.isActive()) filters_panel_state.setValue(0);
		else filter1_state.toggleValue();
        break;
    case (idx == 4994):
		if(!filter1_state.isActive() && !filter3_state.isActive()) filters_panel_state.setValue(0);
		else filter2_state.toggleValue();
        break;
    case (idx == 4995):
		if(!filter1_state.isActive() && !filter2_state.isActive()) filters_panel_state.setValue(0);
		else filter3_state.toggleValue();
        break;
    case (idx == 4996):
		saveFilterState();
		filters_panel_state.setValue(filters_panel_state.max_value);
        break;
    case (idx == 4997):
		if(properties.savedFilterState>=0) filters_panel_state.setValue(properties.savedFilterState);
		else filters_panel_state.setValue(1);
        break;
    case (idx == 4998):
		lyrics_state.decrement(1);
        break;
    case (idx == 4999):
		lyrics_state.increment(1);
        break;
    case (idx == 6000):
		window.NotifyOthers("show_lyrics_btns",true);
        break;		
    case (idx == 6001):
		window.NotifyOthers("show_lyrics_btns",false);
        break;			
    case (idx == 5000):
		lyrics_state.setValue(0);
        break;
    }

    try { window.NotifyOthers("ts_titlebar_refresh", 1); } catch (eTR2) {}
    basemenu = undefined;
    contextman = undefined;
    menuman1 = undefined;
    menuman2 = undefined;
    menuman3 = undefined;
    menuman4 = undefined;
    menuman5 = undefined;
    menuman6 = undefined;
	minimode_menu = undefined;
	font_size = undefined;
	if(FiltersMenu) FiltersMenu = undefined;
	right_menu_trackdetails = undefined;
    library_menu = undefined;
    playlists_menu = undefined;
    bio_menu = undefined;
    wallpaper_visibility = undefined;
    wallpaper_blur = undefined;
	return true;
}
function draw_main_menu(x,y){

    var basemenu = window.CreatePopupMenu();
    var contextman = fb.CreateContextMenuManager();

    contextman.InitNowPlaying();

    var child1 = window.CreatePopupMenu(); //File
    var child2 = window.CreatePopupMenu(); //Edit
    var child3 = window.CreatePopupMenu(); //View
    var child4 = window.CreatePopupMenu(); //Playback
    var child5 = window.CreatePopupMenu(); //Library
    var child6 = window.CreatePopupMenu(); //Help
    var child7 = window.CreatePopupMenu(); //Now playing
	
    var menuman1 = fb.CreateMainMenuManager();
    var menuman2 = fb.CreateMainMenuManager();
    var menuman3 = fb.CreateMainMenuManager();
    var menuman4 = fb.CreateMainMenuManager();
    var menuman5 = fb.CreateMainMenuManager();
    var menuman6 = fb.CreateMainMenuManager();

    child1.AppendTo(basemenu, MF_STRING, "文件");
    child2.AppendTo(basemenu, MF_STRING, "编辑");
    child3.AppendTo(basemenu, MF_STRING, "视图");
    child4.AppendTo(basemenu, MF_STRING, "播放");
    child5.AppendTo(basemenu, MF_STRING, "媒体库");
    child6.AppendTo(basemenu, MF_STRING, "帮助");
	if(fb.IsPlaying) child7.AppendTo(basemenu, MF_STRING, "正在播放");

	skin_settings_menu = window.CreatePopupMenu();
	/* 全屏壁纸置顶（子菜单内容由 fwGetMenu() 内部即时重建） */
	fwGetMenu().AppendTo(skin_settings_menu, MF_STRING, "全屏壁纸");
	library_menu = window.CreatePopupMenu();
	playlists_menu = window.CreatePopupMenu();
	bio_menu = window.CreatePopupMenu();
	visu_menu = window.CreatePopupMenu();
	minimode_menu = window.CreatePopupMenu();

	wallpaper_visibility = window.CreatePopupMenu();
	wallpaper_visibility.AppendMenuItem(MF_STRING, 4005, "启用");
	wallpaper_visibility.AppendMenuItem(MF_STRING, 4006, "禁用");
	wallpaper_blur = window.CreatePopupMenu();
	wallpaper_blur.AppendMenuItem(MF_STRING, 4007, "启用");
	wallpaper_blur.AppendMenuItem(MF_STRING, 4008, "禁用");

	nowplaying = window.CreatePopupMenu();
	var now_playing_state = getNowPlayingState();
	if(now_playing_state==1) nowplaying.AppendMenuItem(MF_STRING, 4027, "隐藏");
	else nowplaying.AppendMenuItem(MF_STRING, 4027, "显示");
	nowplaying.AppendMenuItem((now_playing_state?MF_STRING:MF_GRAYED), 4030, "增加宽度");
	nowplaying.AppendMenuItem((now_playing_state?MF_STRING:MF_GRAYED), 4031, "减小宽度");
	nowplaying.AppendMenuItem((now_playing_state?MF_STRING:MF_GRAYED), 4033, "自定义宽度...");
	nowplaying.AppendMenuItem((now_playing_state?MF_STRING:MF_GRAYED), 4032, "重置");

	if(layout_state.isEqual(1)){
		minimode_menu.AppendTo(skin_settings_menu,MF_STRING, "面板布局");
	} else if(main_panel_state.isEqual(0)){
		library_menu.AppendTo(skin_settings_menu,MF_STRING, "面板布局");
		nowplaying.AppendTo(library_menu,MF_STRING, "右侧列表");
		left_menu = window.CreatePopupMenu();
		left_menu.AppendTo(library_menu,MF_STRING, "左侧菜单");
		if(libraryfilter_state.isActive()) left_menu.AppendMenuItem(MF_STRING, 4028, "隐藏");
		else left_menu.AppendMenuItem(MF_STRING, 4028, "显示");
		left_menu.AppendMenuItem((libraryfilter_state.isActive()?MF_STRING:MF_GRAYED), 4034, "增加宽度");
		left_menu.AppendMenuItem((libraryfilter_state.isActive()?MF_STRING:MF_GRAYED), 4035, "减小宽度");
		left_menu.AppendMenuItem((libraryfilter_state.isActive()?MF_STRING:MF_GRAYED), 4037, "自定义宽度...");
		left_menu.AppendMenuItem((libraryfilter_state.isActive()?MF_STRING:MF_GRAYED), 4036, "重置");
	} else if(main_panel_state.isEqual(1)){
		playlists_menu.AppendTo(skin_settings_menu,MF_STRING, "面板布局");
		nowplaying.AppendTo(playlists_menu,MF_STRING, "右侧播放列表");
		playlistpanel_menu = window.CreatePopupMenu();
		playlistpanel_menu.AppendTo(playlists_menu,MF_STRING, "左侧列表管理");
		playlistpanel_menu.AppendMenuItem(MF_STRING, 4038, "增加宽度");
		playlistpanel_menu.AppendMenuItem(MF_STRING, 4039, "减小宽度");
		playlistpanel_menu.AppendMenuItem(MF_STRING, 4041, "自定义宽度...");
		playlistpanel_menu.AppendMenuItem(MF_STRING, 4040, "重置");
		var FiltersMenu = window.CreatePopupMenu();
		if(filters_panel_state.value>0)
			FiltersMenu.AppendMenuItem(MF_STRING, 4990, "隐藏");
		else
			FiltersMenu.AppendMenuItem(MF_STRING, 4988, "显示");
		FiltersMenu.AppendMenuItem(MF_STRING, 4992, "增加高度");
		FiltersMenu.AppendMenuItem((filters_panel_state.isActive()? MF_STRING : MF_GRAYED), 4991, "减小高度");
		FiltersMenu.AppendMenuItem((filters_panel_state.isActive() ? MF_STRING : MF_GRAYED | MF_DISABLED), 4993, "启用第 1 个筛选器");
		FiltersMenu.CheckMenuItem(4993, (filter1_state.isActive()));
		FiltersMenu.AppendMenuItem((filters_panel_state.isActive() ? MF_STRING : MF_GRAYED | MF_DISABLED), 4994, "启用第 2 个筛选器");
		FiltersMenu.CheckMenuItem(4994, (filter2_state.isActive()));
		FiltersMenu.AppendMenuItem((filters_panel_state.isActive() ? MF_STRING : MF_GRAYED | MF_DISABLED), 4995, "启用第 3 个筛选器");
		FiltersMenu.CheckMenuItem(4995, (filter3_state.isActive()));
		FiltersMenu.AppendTo(playlists_menu, MF_STRING, "筛选器");
		if(!filters_panel_state.isMaximumValue()) playlists_menu.AppendMenuItem(MF_STRING, 4996, "隐藏底部播放列表");
		else playlists_menu.AppendMenuItem(MF_STRING, 4997, "显示底部播放列表");
	} else if(main_panel_state.isEqual(2)){
		bio_menu.AppendTo(skin_settings_menu,MF_STRING, "面板布局");

		nowplaying.AppendTo(bio_menu,MF_STRING, "右侧播放列表");

		if(!lyrics_state.isActive()){
			bio_menu.AppendMenuItem(MF_STRING, 4999, "显示歌词");
		} else {
			var LyricsMenu = window.CreatePopupMenu();
			LyricsMenu.AppendMenuItem(MF_STRING, 5000, "隐藏");
			LyricsMenu.AppendMenuItem((!lyrics_state.isMaximumValue())?MF_STRING:MF_GRAYED, 4999, "增加宽度");
			LyricsMenu.AppendMenuItem(MF_STRING, 4998, "减小宽度");
			LyricsMenu.AppendTo(bio_menu, MF_STRING, "歌词面板");
		}

	} else if(main_panel_state.isEqual(3)){
		visu_menu.AppendTo(skin_settings_menu,MF_STRING, "面板布局");
		nowplaying.AppendTo(visu_menu,MF_STRING, "右侧播放列表");
	} else if(main_panel_state.isEqual(4)){
		/* 模式 4（MilkDrop）：复用可视效果面板布局，右栏开关与深色开关同模式 3 */
		visu_menu.AppendTo(skin_settings_menu,MF_STRING, "面板布局");
		nowplaying.AppendTo(visu_menu,MF_STRING, "右侧播放列表");
	} else if(main_panel_state.isEqual(5)){
		/* 模式 5（视频）：复用可视效果面板布局与深色开关 */
		visu_menu.AppendTo(skin_settings_menu,MF_STRING, "面板布局");
		nowplaying.AppendTo(visu_menu,MF_STRING, "右侧播放列表");
	} else if(main_panel_state.isEqual(6)){
		/* 模式 6（主题设置）：复用可视效果面板布局与深色开关 */
		visu_menu.AppendTo(skin_settings_menu,MF_STRING, "面板布局");
		nowplaying.AppendTo(visu_menu,MF_STRING, "右侧播放列表");
	}

	font_size = window.CreatePopupMenu();
	font_size.AppendTo(skin_settings_menu,MF_STRING, "字体大小");

	/* 边框开关：原「设置...」菜单里的「边框控制项开关」整体挪到这里，
	   放在「字体大小」下面；三个隐藏开关 + 一键全隐藏。边框统一由 uie_jsplitter 控制。 */
	var chrome_menu = window.CreatePopupMenu();
	var _cst = chromeRead();
	var _cok = chromeAvailable();
	chrome_menu.AppendMenuItem(_cok ? MF_STRING : (MF_STRING | MF_GRAYED), 4062, "隐藏边框标题栏");
	chrome_menu.CheckMenuItem(4062, !_cst.frame);
	chrome_menu.AppendMenuItem(_cok ? MF_STRING : (MF_STRING | MF_GRAYED), 4063, "隐藏原生菜单栏");
	chrome_menu.CheckMenuItem(4063, !_cst.menu);
	chrome_menu.AppendMenuItem(_cok ? MF_STRING : (MF_STRING | MF_GRAYED), 4064, "隐藏原生状态栏");
	chrome_menu.CheckMenuItem(4064, !_cst.status);
	chrome_menu.AppendMenuItem(_cok ? MF_STRING : (MF_STRING | MF_GRAYED), 4065, "隐藏以上全部栏");
	chrome_menu.AppendTo(skin_settings_menu, MF_STRING, "边框开关");
	font_size.AppendMenuItem(MF_STRING, 4012, "增大");
	font_size.AppendMenuItem(MF_STRING, 4013, "减小");
	font_size.AppendMenuItem(MF_STRING, 4014, "重置");
	font_size.AppendMenuItem(MF_DISABLED, 0, "提示：按住 CTRL 并在（几乎）");
	font_size.AppendMenuItem(MF_DISABLED, 0, "任意面板上滚动鼠标滚轮！");

	skin_settings_menu.AppendMenuItem(MF_STRING, 4029, "封面内存占用");
	skin_settings_menu.AppendMenuItem(MF_STRING, 4026, "重置图像缓存");

	var ratingMenu = window.CreatePopupMenu();
	ratingMenu.AppendMenuItem(MF_STRING, 4047, "保存到文件标签");
	ratingMenu.AppendMenuItem(MF_STRING, 4048, "保存到统计信息");
		var checked_item = 0;
		if (globalProperties.use_ratings_file_tags)
			checked_item = 4047;
		else
			checked_item = 4048;
	ratingMenu.CheckMenuRadioItem(4047, 4048, checked_item);
	ratingMenu.AppendTo(skin_settings_menu, MF_STRING, "评级保存设置");

	var schedulerMenu = window.CreatePopupMenu();
	schedulerMenu.AppendMenuItem(MF_STRING, 3018, "不做任何操作");
	schedulerMenu.AppendMenuItem(MF_STRING, 3019, "播完当前后停止");
	schedulerMenu.AppendMenuItem(MF_STRING, 3020, "播完当前后休眠");
	schedulerMenu.AppendMenuItem(MF_STRING, 3021, "播完当前后关机");
	schedulerMenu.AppendMenuItem(MF_STRING, 3022, "播放列表结束后休眠");
	schedulerMenu.AppendMenuItem(MF_STRING, 3023, "播放列表结束后关机");
		checked_item=0;
		switch (true) {
			case (scheduler.hibernate_after_current):
				checked_item=3020
				break;
			case (scheduler.shutdown_after_current):
				checked_item=3021
				break;
			case (scheduler.hibernate_after_playlist):
				checked_item=3022
				break;
			case (scheduler.shutdown_after_playlist):
				checked_item=3023
				break;
			case (fb.StopAfterCurrent):
				checked_item=3019
				break;
			default:
				checked_item=3018
				break;
		}
	schedulerMenu.CheckMenuRadioItem(3018, 3023, checked_item);
	schedulerMenu.AppendTo(skin_settings_menu, MF_STRING, "电源计划设置");

	if(layout_state.isEqual(0)) {
		skin_settings_menu.AppendMenuItem(MF_STRING, 4010, "迷你播放器");
		if(g_uihacks.getFullscreenState())
			skin_settings_menu.AppendMenuItem(MF_STRING, 4009, "退出全屏");
		else
			skin_settings_menu.AppendMenuItem(MF_STRING, 4009, "全屏");
	} else {
		skin_settings_menu.AppendMenuItem(MF_STRING, 4011, "标准播放器");
	}
	skin_settings_menu.AppendMenuItem(MF_GRAYED, 0, "Eole v"+globalProperties.theme_version);

	skin_settings_menu.AppendTo(basemenu, MF_STRING, "主题...");

    menuman1.Init("file");
    menuman2.Init("edit");
    menuman3.Init("View");
    menuman4.Init("playback");
    menuman5.Init("library");
    menuman6.Init("help");

    menuman1.BuildMenu(child1, 1001, 200);
    menuman2.BuildMenu(child2, 1201, 200);
    menuman3.BuildMenu(child3, 1401, 200);
    menuman4.BuildMenu(child4, 1601, 300);
    menuman5.BuildMenu(child5, 1901, 300);
    menuman6.BuildMenu(child6, 2201, 100);

    contextman.InitNowPlaying();
    contextman.BuildMenu(child7, 2301, -1);
    idx = 0;

    idx = basemenu.TrackPopupMenu(x, y);

    if (fw_handle_menu(idx)) return true;

    switch (true) {
    case(idx >= 1001 && idx < 1201):
        menuman1.ExecuteByID(idx - 1001);
        break;

    case (idx >= 1201 && idx < 1401):
        menuman2.ExecuteByID(idx - 1201);
        break;

    case (idx >= 1401 && idx < 1601):
        menuman3.ExecuteByID(idx - 1401);
        break;

    case (idx >= 1601 && idx < 1901):
        menuman4.ExecuteByID(idx - 1601);
        break;

    case (idx >= 1901 && idx < 2201):
        menuman5.ExecuteByID(idx - 1901);
        break;

    case (idx >= 2201 && idx < 2301):
        menuman6.ExecuteByID(idx - 2201);
        break;

    case (idx >= 2301 && idx < 3000):
        contextman.ExecuteByID(idx - 2301);
        break;
	case (idx == 3018):
		setScheduler(0);
		break;
	case (idx == 3019):
		setScheduler(1);
		break;
	case (idx == 3020):
		setScheduler(2);
		break;
	case (idx == 3021):
		setScheduler(3);
		break;
	case (idx == 3022):
		setScheduler(4);
		break;
	case (idx == 3023):
		setScheduler(5);
		break;
   case (idx == 4000):
		properties.library_dark_theme=!properties.library_dark_theme;
        window.NotifyOthers("library_dark_theme",properties.library_dark_theme);
		window.SetProperty("媒体库·深色主题", properties.library_dark_theme);
		on_notify_data("library_dark_theme",properties.library_dark_theme);
        window.Repaint();
        break;
   case (idx == 4001):
		properties.playlists_dark_theme=!properties.playlists_dark_theme;
        window.NotifyOthers("playlists_dark_theme",properties.playlists_dark_theme);
		window.SetProperty("播放列表·深色主题", properties.playlists_dark_theme);
		on_notify_data("playlists_dark_theme",properties.playlists_dark_theme);
		runMainMenuCommand("View/ElPlaylist/Refresh");
        window.Repaint();
        break;
   case (idx == 4002):
		properties.bio_dark_theme=!properties.bio_dark_theme;
        window.NotifyOthers("bio_dark_theme",properties.bio_dark_theme);
		window.SetProperty("艺术家简介·深色主题", properties.bio_dark_theme);
		on_notify_data("bio_dark_theme",properties.bio_dark_theme);
        window.Repaint();
        break;
   case (idx == 4003):
		properties.visualization_dark_theme=!properties.visualization_dark_theme;
        window.NotifyOthers("visualization_dark_theme",properties.visualization_dark_theme);
		window.SetProperty("可视效果·深色主题", properties.visualization_dark_theme);
		on_notify_data("visualization_dark_theme",properties.visualization_dark_theme);
        break;
   case (idx == 4007):
        window.NotifyOthers("wallpaperBlur",true);
		on_notify_data("wallpaperBlur",true);
        break;
   case (idx == 4008):
        window.NotifyOthers("wallpaperBlur",false);
		on_notify_data("wallpaperBlur",false);
        break;
	case (idx == 4009):
		g_uihacks.toggleFullscreen();
		break;
	case (idx == 4010):
		toggleLayoutMode(1);get_colors();g_searchbox.adapt_look_to_layout();
		break;
	case (idx == 4011):
		toggleLayoutMode(0);get_colors();g_searchbox.adapt_look_to_layout();
		break;
	case (idx == 4012):
		/* 与设置页按钮/滚轮同源，统一走 theme_common 的实现 */
		tsFontStepGlobal(+1);
		on_font_changed();
		break;
	case (idx == 4013):
		/* 与设置页按钮/滚轮同源，统一走 theme_common 的实现 */
		tsFontStepGlobal(-1);
		on_font_changed();
		break;
	case (idx == 4014):
		/* 与设置页按钮/滚轮同源，统一走 theme_common 的实现 */
		tsFontStepGlobal(0);
		on_font_changed();
		break;
	case (idx == 4021):
		Lightswitch(true,true);
		break;
	case (idx == 4022):
		Lightswitch(true,false);
		break;
	case (idx == 4023):
		enableCoversAtStartupGlobally();
		break;
	case (idx == 4024):
		enableArtistImgAtStartupGlobally();
		break;
	case (idx == 4025):
		enableDiskCacheGlobally();
		break;
	case (idx == 4026):
		delete_full_cache();
		break;
	case (idx == 4062):
		var _cm2 = chromeRead();
		_cm2.frame = !_cm2.frame;
		chromeApply(_cm2);
		window.Repaint();
		break;
	case (idx == 4063):
		var _cm3 = chromeRead();
		_cm3.menu = !_cm3.menu;
		chromeApply(_cm3);
		window.Repaint();
		break;
	case (idx == 4064):
		var _cm4 = chromeRead();
		_cm4.status = !_cm4.status;
		chromeApply(_cm4);
		window.Repaint();
		break;
	case (idx == 4065):
		/* 以上全隐藏：三项一起关 */
		var _cm5 = chromeRead();
		_cm5.frame = false;
		_cm5.menu = false;
		_cm5.status = false;
		chromeApply(_cm5);
		window.Repaint();
		break;
	case (idx == 4029):
		chooseMemorySettings(" ", "<div class='titleBig'>封面与内存占用</div><div class='separator'></div><br/>为了根据您计算机的速度和音乐库的大小来调整内存占用，请在下方选择一个封面与内存设置。\n\n如果之后遇到性能问题或内存不足错误，可以降低设置。相反，如果一切运行正常，则可以调高设置。",'<br/>注意：Eole 使用封面缓存。封面缓存是一点一点建立的：当显示封面时，如果尚未存入缓存，就会加入缓存，因此首次显示任意封面时会稍慢，但第二次显示会快得多。<br/><br/>此缓存基于 %album artist% 与 %album% 标签。<br/><br/>更新已有封面后，必须在 foobar 中手动刷新：右键单击需要刷新的封面，会出现相应菜单项。<br/><br/>','MemoryDialog','您还可以在下方减小内存中封存的封面宽度。此数值越低，此皮肤的内存占用就越低。注意：如果降得太低，封面可能会显得模糊。<u>警告：更改此值将重置封面缓存。</u>');
		break;
	case (idx == 4027):
		toggleNowPlayingState();
		break;
	case (idx == 4028):
		libraryfilter_state.toggleValue();
		build_buttons();
		window.Repaint();
		break;
	case (idx == 4030):
		rightplaylist_width.increment(10);
		break;
	case (idx == 4031):
		rightplaylist_width.decrement(10);
		break;
	case (idx == 4032):
		rightplaylist_width.setDefault();
		break;
	case (idx == 4033):
		rightplaylist_width.userInputValue("请输入所需的宽度（像素）。\n默认宽度为 270 像素。\n最小宽度：100 像素。最大宽度：900 像素", "自定义播放列表宽度");
		break;
	case (idx == 4034):
		libraryfilter_width.increment(10);
		break;
	case (idx == 4035):
		libraryfilter_width.decrement(10);
		break;
	case (idx == 4036):
		libraryfilter_width.setDefault();
		break;
	case (idx == 4037):
		libraryfilter_width.userInputValue("请输入所需的宽度（像素）。\n默认宽度为 210 像素。\n最小宽度：100 像素。最大宽度：900 像素", "自定义左侧菜单宽度");
		break;
	case (idx == 4038):
		playlistpanel_width.increment(10);
		break;
	case (idx == 4039):
		playlistpanel_width.decrement(10);
		break;
	case (idx == 4040):
		playlistpanel_width.setDefault();
		break;
	case (idx == 4041):
		playlistpanel_width.userInputValue("请输入所需的宽度（像素）。\n默认宽度为 180 像素。\n最小宽度：100 像素。最大宽度：900 像素", "自定义左侧菜单宽度");
		break;
	case (idx == 4042):
		setMemoryUsageGlobally(0);
		break;
	case (idx == 4043):
		setMemoryUsageGlobally(1);
		break;
	case (idx == 4044):
		setMemoryUsageGlobally(2);
		break;
	case (idx == 4045):
		setMemoryUsageGlobally(3);
		break;
	case (idx == 4047):
		if (typeof ConfirmRatingFileMode === 'function' && !ConfirmRatingFileMode()) break;
		globalProperties.use_ratings_file_tags = true;
		WriteRatingMode(true);
		window.SetProperty("全局·评级存入文件标签", globalProperties.use_ratings_file_tags);
		window.NotifyOthers("use_ratings_file_tags",globalProperties.use_ratings_file_tags);
		break;
	case (idx == 4048):
		globalProperties.use_ratings_file_tags = false;
		WriteRatingMode(false);
		window.SetProperty("全局·评级存入文件标签", globalProperties.use_ratings_file_tags);
		window.NotifyOthers("use_ratings_file_tags",globalProperties.use_ratings_file_tags);
		break;
    case (idx == 4988):
		if(properties.savedFilterState>=0 && !properties.displayToggleBtns) filters_panel_state.setValue(properties.savedFilterState);
		else filters_panel_state.setValue(1);
        break;
    case (idx == 4990):
		saveFilterState();
		filters_panel_state.setValue(0);
        break;
    case (idx == 4991):
		filters_panel_state.decrement(1);
        break;
    case (idx == 4992):
		filters_panel_state.increment(1);
        break;
    case (idx == 4993):
		if(!filter2_state.isActive() && !filter3_state.isActive()) filters_panel_state.setValue(0);
		else filter1_state.toggleValue();
        break;
    case (idx == 4994):
		if(!filter1_state.isActive() && !filter3_state.isActive()) filters_panel_state.setValue(0);
		else filter2_state.toggleValue();
        break;
    case (idx == 4995):
		if(!filter1_state.isActive() && !filter2_state.isActive()) filters_panel_state.setValue(0);
		else filter3_state.toggleValue();
        break;
    case (idx == 4996):
		saveFilterState();
		filters_panel_state.setValue(filters_panel_state.max_value);
        break;
    case (idx == 4997):
		if(properties.savedFilterState>=0) filters_panel_state.setValue(properties.savedFilterState);
		else filters_panel_state.setValue(1);
        break;
    case (idx == 4998):
		lyrics_state.decrement(1);
        break;
    case (idx == 4999):
		lyrics_state.increment(1);
        break;
    case (idx == 5000):
		lyrics_state.setValue(0);
        break;
	case (idx == 5105):
		globalProperties.colorsControls = 4;
		window.SetProperty("全局·控制栏配色",globalProperties.colorsControls);
		window.NotifyOthers("colorsControls",globalProperties.colorsControls);
		get_colors();g_searchbox.adapt_look_to_layout();
		window.Repaint();
		break;
	case (idx == 5301):
		properties.darklayout_follow_cui = !properties.darklayout_follow_cui;
		window.SetProperty("显示·深色布局跟随CUI", properties.darklayout_follow_cui);
		on_colours_changed();
		break;
    }

    try { window.NotifyOthers("ts_titlebar_refresh", 1); } catch (eTR2) {}
    basemenu = undefined;
    contextman = undefined;
    menuman1 = undefined;
    menuman2 = undefined;
    menuman3 = undefined;
    menuman4 = undefined;
    menuman5 = undefined;
    menuman6 = undefined;
	minimode_menu = undefined;
	font_size = undefined;
	if(FiltersMenu) FiltersMenu = undefined;
    library_menu = undefined;
    playlists_menu = undefined;
    bio_menu = undefined;
    wallpaper_visibility = undefined;
    wallpaper_blur = undefined;
	return true;
}
function on_font_changed() {
	get_font();
	themeRebuildImages();
	g_searchbox.onFontChanged();
    all_btns.calculateSize(true);
	adapt_buttons_to_layout();
	window.Repaint();
};
function on_metadb_changed(metadbs, fromhook) {
	if(fromhook) return;
	try{
		var nowplaying_rawpath = fb.GetNowPlaying().RawPath;
		for(var i=0; i < metadbs.Count; i++) {
			if(fb.IsPlaying && metadbs[i].RawPath==nowplaying_rawpath) {
				eval_caption_title(fb.GetNowPlaying());
				window.Repaint();
				return;
			}
		}
	} catch(e){}
}
function on_key_up(vkey) {
	g_searchbox.on_key("up", vkey);
}
function on_char(code) {
	g_searchbox.on_char(code);

}
function on_key_down(vkey) {
	g_searchbox.on_key("down", vkey);
	switch (vkey) {
	case VK_ESCAPE:
		if(g_uihacks.getFullscreenState()) g_uihacks.toggleFullscreen();
		break;
	};
}
function on_focus(is_focused) {
	if(!is_focused && g_searchbox.inputbox.text.length > 3){
		g_searchHistory.add(g_searchbox.inputbox.text);
		g_searchHistory.writeSearchHistoryIni();
	}
	g_searchbox.on_focus(is_focused)
}
function on_notify_data(name, info) {
	/* 状态对象同步 + 本面板的收尾动作：
	   紧凑标题栏 / 迷你控制栏 / 模式这类状态一变，按钮组、配色、拖动区都要重算 */
	if (typeof syncStateFromNotify === 'function' && syncStateFromNotify(name, info)) {
		try {
			btn_initialized = false;
			get_colors();
			adapt_buttons_to_layout();
			window.Repaint();
			window.SetTimeout(function () { try { SetPseudoCaption(); } catch (eSynPC) {} }, 200);
		} catch (eSyncTB) {}
	}
	/* 洛雪音源广播（流播项的歌手 / 歌名）由公共文件统一处理 */
	if (lxNotify(name, info)) return;
	/* 布局回答「有没有 Sidebar 面板」：切第 4 种形态前用得到 */
	if (name === 'rail_panel_answer') {
		g_railPanelState = (info === true || String(info) === '1' || Number(info) === 1) ? 1 : 0;
		return;
	}
	/* 侧栏问「洛雪音源入口要不要摆」：答案就是标题栏这条 show_visualization 属性 */
	if (name === 'rail_lxbox_query') {
		try { window.NotifyOthers('rail_lxbox_visible', properties.show_visualization ? 1 : 0); } catch (eLXQ) {}
		return;
	}
	/* Eole_layout 回答「这套布局是不是第 4 种（折叠侧边栏）」：
	   是就整条自己画 40px 单行栏，不是就继续走原来的三形态，一行不动。 */
	if (name === 'rail_answer') {
		var railOn = (info === true || String(info) === '1' || Number(info) === 1);
		/* 三态记忆：首帧 -1 时按第 4 形态画；布局明确回答 0 才退回原来三形态 */
		var railAnswerNow = railOn ? 1 : 0;
		var railAnswerChanged = (railAnswerNow !== g_railAnswer);
		g_railAnswer = railAnswerNow;
		if (railOn !== g_railMode || railAnswerChanged) {
			g_railMode = railOn;
			btn_initialized = false;
			if (railOn) { try { railFirstInit(); } catch (eRF) {} }
			try { get_colors(); } catch (eRG) {}
			try { adapt_buttons_to_layout(); } catch (eRAd) {}
			try { SetPseudoCaption(); } catch (eRC) {}
			window.Repaint();
		}
		return;
	}
	/* 主题设置面板点「退出设置」时来这里：模式记忆写在标题栏自己的面板属性里，
	   设置面板用 window.GetProperty 读不到（属性是按面板隔离的），
	   所以只能由标题栏按记忆值把主区模式切回去。 */
	if (name === "ts_exit_theme_settings") {
		try { exitThemeSettingsPanel(); } catch (eXTS) {}
		return;
	}
    switch(name) {
		case "fw_theme_request": {
			/* 简介 / Lxbox 这类外部面板启动时会来问一次当前深浅（它们读不到本主题的
			   面板属性），回一条它们认识的广播；正常由 Eole_x64_layout 应这一声，
			   这里只是布局脚本没跟上时的兜底。取值和 fw_isDark() 一致：
			   有明确覆盖就用覆盖，否则看 fb2k 当前的界面底色。 */
			var dReq = false;
			try {
				var vReq = Number(window.GetProperty(fwWallPropName(), -1));
				dReq = (vReq === 0 || vReq === 1) ? (vReq === 1) : fwWallBgDark();
			} catch (eReq) { dReq = !!properties.darklayout; }
			window.NotifyOthers("fw_theme_dark", dReq);
			break;
		}
		case "use_ratings_file_tags":
			globalProperties.use_ratings_file_tags = info;
			window.SetProperty("全局·评级存入文件标签", globalProperties.use_ratings_file_tags);
			reloadPanelSafe();
		break;
		case "ts_panel_ready":
			/* 主题设置面板加载完成的自报信：caption 对不上时的硬兜底 */
			g_themeSettingsReady = true;
		break;
		case "ts_lightswitch":
			/* 主题设置页的「全局深色主题」开关：走和标题栏明暗按钮完全相同的
			   Lightswitch(true, v) 分支——一次改四份深浅状态 + 壁纸深浅 + 广播。 */
			Lightswitch(true, !!info);
		break;
		case "ts_info_get":
			/* 主题设置页读取「封面、属性」三态：直接用本面板的 getTrackInfosState()，
			   与「布局配置 → 右侧播放列表 → 封面、属性」菜单同源，不受各面板
			   本地状态副本是否过期影响。 */
			try { window.NotifyOthers("ts_info_state", getTrackInfosState()); } catch(eTIG) {}
		break;
		case "ts_info_set":
			/* 写入同样走菜单用的 toggleTrackInfosState(false, v)：
			   右栏隐藏时会先打开右栏（和菜单 202/203 分支一致），再设三态。 */
			try {
				var iv = parseInt(info, 10);
				if (!isNaN(iv)) {
					if (iv !== 0 && getNowPlayingState() != 1) toggleNowPlayingState();
					toggleTrackInfosState(false, iv, true);
					window.NotifyOthers("ts_info_state", iv);
				}
			} catch(eTIS) {}
		break;
		case "ts_titlebar_get":			/* 主题设置页读取标题栏「设置...」菜单里的全部开关（同步应答） */
			try {
				window.NotifyOthers("ts_titlebar_state", {
					titleinfo: properties.tracktitle_ontop ? 1 : 0,
					uppercase: properties.toUpperCase ? 1 : 0,
					minimenu: properties.mini_mainmenu_button ? 1 : 0,
					search: properties.alwaysShowSearch ? 1 : 0,
					remember: properties.Remember_previous_state ? 1 : 0,
					hide_lxbox: properties.show_visualization ? 0 : 1,
					btn_nowplaying: properties.showNowPlayingBtn ? 1 : 0,
					btn_configlayout: properties.showConfigLayoutBtn ? 1 : 0,
					btn_rightsidebar: properties.showRightSidebarBtn ? 1 : 0,
					btn_lightswitch: properties.showLightswitchBtn ? 1 : 0,
					btn_fullscreen: properties.showFullscreenBtn ? 1 : 0,
					btn_themesettings: properties.showThemeSettingsBtn ? 1 : 0,
					btn_search: properties.showSearchBtn ? 1 : 0,
					duifollow: properties.darklayout_follow_cui ? 1 : 0
				});
			} catch(eTBG) {}
		break;
		case "ts_titlebar":
			/* 主题设置页写入：逐项等价于「设置...」菜单里的对应命令 */
			try {
				var tbKey = (info && info.key) ? String(info.key) : "";
				var tbVal = info ? info.value : 0;
				var tbFlush = function () {
					adapt_buttons_to_layout();
					window.Repaint();
				};
				if (tbKey === "titleinfo") {
					properties.tracktitle_ontop = !!tbVal;
					window.SetProperty("显示·曲目标题", properties.tracktitle_ontop);
					tbFlush();
				} else if (tbKey === "uppercase") {
					properties.toUpperCase = !!tbVal;
					window.SetProperty("显示·面板按钮文字大写", properties.toUpperCase);
					on_font_changed();
					main_panel_btns.toUpperCase(properties.toUpperCase);
					tbFlush();
				} else if (tbKey === "minimenu") {
					properties.mini_mainmenu_button = !!tbVal;
					window.SetProperty("显示·迷你主菜单按钮", properties.mini_mainmenu_button);
					adapt_buttons_to_layout();
					g_searchbox.on_size();
					window.Repaint();
				} else if (tbKey === "search") {
					properties.alwaysShowSearch = !!tbVal;
					window.SetProperty("显示·始终显示搜索框", properties.alwaysShowSearch);
					g_searchbox.toggleVisibility(true);
					tbFlush();
				} else if (tbKey === "remember") {
					properties.Remember_previous_state = !!tbVal;
					window.SetProperty("启动时恢复面板状态(可视效果页除外)", properties.Remember_previous_state);
					window.Repaint();
				} else if (tbKey === "hide_lxbox") {
					/* 与菜单 1901「洛雪音源」完全一致：
					   关掉可视效果标签页时，若当前正停在洛雪音源模式（main_panel_state=3），
					   必须立刻切走，否则要重启才会生效 */
					properties.show_visualization = !tbVal;
					window.SetProperty("属性·显示可视效果标签页", properties.show_visualization);
					if (main_panel_state.isEqual(3)) main_panel_state.setValue(0);
					get_colors();
					adapt_buttons_to_layout();
					window.Repaint();
				} else if (tbKey === "btn_nowplaying") {
					properties.showNowPlayingBtn = !!tbVal;
					window.SetProperty("显示·显示正在播放按钮", properties.showNowPlayingBtn);
					tbFlush();
				} else if (tbKey === "btn_configlayout") {
					properties.showConfigLayoutBtn = !!tbVal;
					window.SetProperty("显示·显示布局配置按钮", properties.showConfigLayoutBtn);
					tbFlush();
				} else if (tbKey === "btn_rightsidebar") {
					properties.showRightSidebarBtn = !!tbVal;
					window.SetProperty("显示·显示右侧栏按钮", properties.showRightSidebarBtn);
					tbFlush();
				} else if (tbKey === "btn_lightswitch") {
					properties.showLightswitchBtn = !!tbVal;
					window.SetProperty("显示·显示明暗切换按钮", properties.showLightswitchBtn);
					tbFlush();
				} else if (tbKey === "btn_fullscreen") {
					properties.showFullscreenBtn = !!tbVal;
					window.SetProperty("显示·显示全屏按钮", properties.showFullscreenBtn);
					tbFlush();
				} else if (tbKey === "btn_themesettings") {
					properties.showThemeSettingsBtn = !!tbVal;
					window.SetProperty("显示·显示主题设置按钮", properties.showThemeSettingsBtn);
					tbFlush();
				} else if (tbKey === "btn_search") {
					/* 主题设置页「标题栏按钮」里的搜索按钮：勾选＝显示，正语义，
					   与菜单 1816 同源；框展开时仍自动让位 */
					properties.showSearchBtn = !!tbVal;
					window.SetProperty("显示·搜索按钮", properties.showSearchBtn);
					syncSearchBtn();
					tbFlush();
				} else if (tbKey === "duifollow") {
					/* 等价于全屏壁纸菜单 5301「监视DUI深浅色」 */
					properties.darklayout_follow_cui = !!tbVal;
					window.SetProperty("显示·深色布局跟随CUI", properties.darklayout_follow_cui);
					on_colours_changed();
				} else if (tbKey === "mainmode") {
					/* 主题设置页切主区模式：等价于主菜单里的模式 1/2/3/4/8/9/10 */
					var mm = parseInt(tbVal, 10);
					if (mm >= 0 && mm <= 6) {
						if (mm === 6 && layout_state.isEqual(1)) {
							toggleLayoutMode(0);
							window.SetTimeout(function () {
								try { main_panel_state.setValue(6); get_colors(); g_searchbox.adapt_look_to_layout(); } catch (eMM) {}
							}, 200);
						} else {
							main_panel_state.setValue(mm);
							get_colors(); g_searchbox.adapt_look_to_layout();
						}
					}
				} else if (tbKey === "compacttitlebar") {
					/* 标题栏形态（标准两行 / 常规紧凑 / 加宽紧凑 / 折叠侧边栏）：与菜单
					   1811/1812/1813/1815 那一整套动作对齐 —— 状态文件已经由设置页的
					   setValue 移好，这里只写本地 .value（再 setValue 会二次移动文件、
					   还会把旧文件搬错）；顺便补上菜单里那几步：重建按钮、重算配色、
					   重排布局、重设伪标题栏拖动区。 */
					var cm = parseInt(tbVal, 10);
					if (isNaN(cm) || cm < 0 || cm > 3) cm = 0;
					if (cm === 3 && railPanelQuery() === 0) {
						/* 选第 4 种但布局里没有 Sidebar：提示并把状态改回能用的形态，
						   否则下次启动还停在 3、标题栏却是标准两行。 */
						try {
							fb.ShowPopupMessage('这套布局里还没有 Sidebar 面板，切不到「折叠侧边栏」形态。\n\n' +
								'做法：在 DUI 里加一个 JSplitter，Name 填 Sidebar，脚本照 profile\\Eole\\面板列表.txt ' +
								'里「左侧折叠侧边栏」那一段，保存布局后再切这一档。', '折叠侧边栏');
						} catch (ePMc) {}
						cm = parseInt(compact_titlebar.getValue(), 10);
						if (isNaN(cm) || cm < 0 || cm > 2) cm = 0;
						try { compact_titlebar.setValue(cm); } catch (eCMb) {}
					}
					btn_initialized = false;
					try { compact_titlebar.value = cm; } catch (eCMv) {}
					get_colors();
					adapt_buttons_to_layout();
					window.Repaint();
					if (cm === 3) railAskState();
					window.SetTimeout(function () { try { SetPseudoCaption(); } catch (ePCx) {} }, 200);
				} else if (tbKey === "titleformat") {
					/* 同菜单 1809：弹输入框改「标题栏曲目信息格式」 */
					try {
						var newfmt = utils.InputBox(window.ID,
							"请输入标题格式化脚本。\n此处可使用完整的 foobar2000 标题格式化语法。\n\n有关 foobar 标题格式化的信息，请参阅 http://tinyurl.com/lwhay6f",
							"自定义窗口标题", properties.tracktitle_format, true);
						if (!(newfmt === "" || typeof newfmt === 'undefined' || newfmt === null)) {
							properties.tracktitle_format = newfmt;
							window.SetProperty("显示·曲目标题格式", properties.tracktitle_format);
							eval_caption_title(fb.GetNowPlaying());
						}
					} catch (eTF) {}
					window.Repaint();
				}
				/* 回广播一次：把「设置...」菜单的勾选状态推回主题设置页，
                   避免设置页图标条与菜单勾选各显各的 */
				try { window.NotifyOthers("ts_titlebar_refresh", 1); } catch(eTBR) {}
			} catch(eTBS) {}
		break;
		case "toggleLayoutMode":
			toggleLayoutMode();get_colors();g_searchbox.adapt_look_to_layout();
		break;
		case "MemSolicitation":
			applyMemoryParametersLocally(info);
		break;
		case "thumbnailWidthMax":
			globalProperties.thumbnailWidthMax = Number(info);
			window.SetProperty("全局·缩略图最大宽度", globalProperties.thumbnailWidthMax);
		break;
		case "coverCacheWidthMax":
			globalProperties.coverCacheWidthMax = Number(info);
			window.SetProperty("全局·封面缓存最大宽度", globalProperties.coverCacheWidthMax);
		break;
		case "history_previous":
			g_searchbox.clearInputbox(false);
			window.Repaint();
		break;
		case "libraryfilter_width":
			libraryfilter_width.value=info;
		break;
		case "rightplaylist_width":
			rightplaylist_width.value = info;
			break;
		case "playlistpanel_width":
			playlistpanel_width.value = info;
			break;
		case "nowplayinglib_state":
			nowplayinglib_state.value=info;
			build_buttons();
			window.Repaint();
		break;
		case "nowplayingplaylist_state":
			nowplayingplaylist_state.value=info;
			build_buttons();
			window.Repaint();
		break;
		case "nowplayingbio_state":
			nowplayingbio_state.value=info;
			build_buttons();
			window.Repaint();
		break;
		case "nowplayinglxbox_state":
			nowplayinglxbox_state.value=info;
			build_buttons();
			window.Repaint();
		break;
		case "lyrics_state":
			lyrics_state.value = info;
		break;
		case "wallpaperVisibility":
			toggleWallpaper(info);
		break;
		case "wallpaperBlur":
			toggleBlurWallpaper(info);
		break;
		case "fw_values": try { fw_adopt(info); } catch (eFV) {} window.Repaint(); break;
		case "fullscreenWallpaper":
			fw_setOn(info);
			try { window.SupportPseudoTransparency = !!info; } catch(e) {}
			window.Repaint();
		break;
		case "fullscreenWallpaperRepaint":
			window.Repaint();
		break;
		case "WSH_panels_reload":
			reloadPanelSafe();
		break;
		case "mini_controlbar":
			mini_controlbar.value = info;
		break;
		case "ts_dpi_preset":
			/* 设置页「屏幕显示」的适配倍率：标题栏字形按同一档位走 */
			try {
				var tsc = (info && Number(info.scale) > 0) ? Number(info.scale) : 1;
				g_tb_scale = (tsc > 1) ? tsc : 1;
			} catch(eTDP) { g_tb_scale = 1; }
			tb_apply_glyphs();
			window.Repaint();
		break;
		case "set_font":
			g_tb_scale = 1;
			globalProperties.fontAdjustement = info;
			window.SetProperty("全局·字体调整", globalProperties.fontAdjustement),
			on_font_changed();
			window.Repaint();
		break;
		case "library_dark_theme":
			properties.library_dark_theme=info;
			window.SetProperty("媒体库·深色主题", properties.library_dark_theme);
			darklib_state.setValue((properties.library_dark_theme)?1:0);
			get_colors()
			g_searchbox.adapt_look_to_layout();
			window.Repaint();
		break;
		case "bio_stick_to_dark_theme":
			properties.bio_stick2darklayout=info;
			window.SetProperty("艺术家简介·跟随深色布局", properties.bio_stick2darklayout);
			darkbiostick_state.setValue((properties.bio_stick2darklayout)?1:0);
			window.Repaint();
		break;
		case "libraryfilter_state":
			libraryfilter_state.value=info;
		break;
		case "playlists_dark_theme":
			properties.playlists_dark_theme=info;
			window.SetProperty("播放列表·深色主题", properties.playlists_dark_theme);
			darkplaylist_state.setValue((properties.playlists_dark_theme)?1:0);
			get_colors()
			g_searchbox.adapt_look_to_layout();
			window.Repaint();
		break;
		case "bio_dark_theme":
			properties.bio_dark_theme=info;
			window.SetProperty("艺术家简介·深色主题", properties.bio_dark_theme);
			darkbio_state.setValue((properties.bio_dark_theme)?1:0);
			get_colors();
			g_searchbox.adapt_look_to_layout();
			window.Repaint();
		break;	
		case "visualization_dark_theme":
			properties.visualization_dark_theme=info;
			window.SetProperty("可视效果·深色主题", properties.visualization_dark_theme);
			darklxbox_state.setValue((properties.visualization_dark_theme)?1:0);
			get_colors();
			g_searchbox.adapt_look_to_layout();
			window.Repaint();
		break;
		case "layout_state":
			layout_state = info;
			g_searchbox.adapt_look_to_layout();
			get_colors()
			window.Repaint();
		break;
		case "eole_set_layout":
			/* 主题设置页请求切布局：迷你/完整要改窗口尺寸，只有标题栏能做。
			   切迷你前先回媒体库，否则设置页会停在"主区不存在"的迷你布局里。 */
			if(Number(info) === 1) {
				try { main_panel_state.setValue(0); } catch(eSL0) {}
				if(!layout_state.isEqual(1)) toggleLayoutMode(1);
			} else {
				if(layout_state.isEqual(1)) toggleLayoutMode(0);
			}
		break;
		case "filters_panel_state":
			filters_panel_state.value=info;
			window.Repaint();
		break;
		case "save_filter_state":
			properties.savedFilterState = info;
			window.SetProperty("属性·已保存的筛选状态", properties.savedFilterState);
		break;
		case "filter1_state":
			filter1_state.value=info;
		break;
		case "filter2_state":
			filter2_state.value=info;
		break;
		case "filter3_state":
			filter3_state.value=info;
		break;
		case"DiskCacheState":
			globalProperties.enableDiskCache = info;
			window.SetProperty("封面·磁盘缓存", globalProperties.enableDiskCache);
		break;
		case"LoadAllCoversState":
			globalProperties.load_covers_at_startup = info;
			window.SetProperty("封面·启动时全部加载", globalProperties.load_covers_at_startup);
		break;
		case"LoadAllArtistImgState":
			globalProperties.load_artist_img_at_startup = info;
			window.SetProperty("艺术家图片·启动时全部加载", globalProperties.load_artist_img_at_startup);
		break;
		case "pmanager_height":
			if(!g_uihacks.getFullscreenState() && g_uihacks.getMainWindowState()==0){
				properties.fullMode_pmanagerheight=info;
				window.SetProperty("完整模式·播放列表管理器保存高度", properties.fullMode_pmanagerheight);
			}
		break;
		case "schedulerState":
			setScheduler(info,true);
		break;
		case "playlist_height":
			if(!g_uihacks.getFullscreenState() && g_uihacks.getMainWindowState()==0){
				properties.miniMode_playlistheight=info;
				window.SetProperty("迷你模式·播放列表保存高度", properties.miniMode_playlistheight);
			}
		break;
		case "minimode_dark_theme":
			if(layout_state.isEqual(1)){
				properties.minimode_dark_theme=info;
				window.SetProperty("迷你模式·深色主题", properties.minimode_dark_theme);
				darkmini_state.setValue((properties.minimode_dark_theme)?1:0);
				get_colors()
				window.Repaint();
			}
		break;
		case "main_panel_state":
			if(main_panel_state!=info) {
				main_panel_state.value = info;
				if(mpvAutoPrev >= 0 && Number(info) !== 5) mpvAutoCancel();
				get_colors()
				window.Repaint();
			}
		break;
		case "milkdrop_fullscreen":
			/* MilkDrop 全屏期间不抢主区；退出全屏后补一次判断 */
			mdFullscreenHere = (info === true || Number(info) === 1);
			if(mdFullscreenHere) mpvAutoCancel(); else mpvAutoSoon();
		break;
		case "giveMeGenreList":
			if(!g_genre_cache.isEmpty()){
				window.NotifyOthers("hereIsGenreList",JSON_stringify(g_genre_cache));
			}
		break;
	}
}

// ----------------------- Search Object ---------------------------
oSearch = function() {
	this.w = 0;
	this.h = 0;
	this.x = 0;
	this.y = 0;
	this.isHover = false;
	this.hide = false;
	this.images = {
        magnify: null,
        resetIcon_off: null,
        resetIcon_ov: null
	};
	this.repaint = function() {window.Repaint()}
    this.getImages = function() {
		var gb;
        var button_size = 18;
		this.images.search_icon = { glyph: 0xE721, size: 14, Width: 27, Height: 25 };
		this.search_bt = new button(this.images.search_icon, this.images.search_icon, this.images.search_icon,"search_bt","搜索整个媒体库");

		this.images.search_history_icon = { glyph: 0xE70D, size: 12, Width: 24, Height: 20 };
		this.images.search_history_hover_icon = { glyph: 0xE70D, size: 12, Width: 24, Height: 20 };
		this.search_history_bt = new button(this.images.search_history_icon, this.images.search_history_hover_icon, this.images.search_history_hover_icon,"search_history_bt","搜索历史");

        this.images.resetIcon_off = gdi.CreateImage(button_size, button_size);
        gb = this.images.resetIcon_off.GetGraphics();
            gb.SetSmoothingMode(2);
			var resetIcon_off_size=5;
            gb.DrawLine(resetIcon_off_size, resetIcon_off_size, button_size-resetIcon_off_size, button_size-resetIcon_off_size, 1.0, colors.search_reset_icon);
            gb.DrawLine(resetIcon_off_size, button_size-resetIcon_off_size, button_size-resetIcon_off_size, resetIcon_off_size, 1.0, colors.search_reset_icon);
            gb.SetSmoothingMode(0);
        this.images.resetIcon_off.ReleaseGraphics(gb);

        this.images.resetIcon_ov = gdi.CreateImage(button_size, button_size);
        gb = this.images.resetIcon_ov.GetGraphics();
            gb.SetSmoothingMode(2);
			var resetIcon_ov_size=3;
            gb.DrawLine(resetIcon_ov_size, resetIcon_ov_size, button_size-resetIcon_ov_size, button_size-resetIcon_ov_size, 1.0, colors.search_reset_icon);
            gb.DrawLine(resetIcon_ov_size, button_size-resetIcon_ov_size, button_size-resetIcon_ov_size, resetIcon_ov_size, 1.0, colors.search_reset_icon);
            gb.SetSmoothingMode(0);
        this.images.resetIcon_ov.ReleaseGraphics(gb);

        this.images.resetIcon_dn = gdi.CreateImage(button_size, button_size);
        gb = this.images.resetIcon_dn.GetGraphics();
            gb.SetSmoothingMode(2);
			var resetIcon_dn_size=5;
            gb.DrawLine(resetIcon_dn_size, resetIcon_dn_size, button_size-resetIcon_dn_size, button_size-resetIcon_dn_size, 1.0, RGB(255,50,50));
            gb.DrawLine(resetIcon_dn_size, button_size-resetIcon_dn_size, button_size-resetIcon_dn_size, resetIcon_dn_size, 1.0, RGB(255,50,50));
            gb.SetSmoothingMode(0);
        this.images.resetIcon_dn.ReleaseGraphics(gb);

        this.reset_bt = new button(this.images.resetIcon_off, this.images.resetIcon_ov, this.images.resetIcon_dn,"reset_bt","重置搜索");
	};
	this.getImages();
    this.reset_colors = function() {
        this.inputbox.textcolor = colors.normal_txt;
        this.inputbox.backselectioncolor = colors.selected_bg;
		this.getImages();
    };

    this.setSize = function(w, h, font_size) {
		this.w = w;
		this.h = h;
        this.inputbox.setSize(w-this.images.search_history_icon.Width*4.5, h-cSearchBox.paddingTop-cSearchBox.paddingBottom, font_size);
    };
	this.on_size = function() {
		if(layout_state.isEqual(0) && compact_titlebar.isActive()){
			var btns_width = ((properties.showLightswitchBtn)?buttons.Lightswitch.w:0) + ((properties.showConfigLayoutBtn)?buttons.ConfigLayout.w:0) + ((properties.showThemeSettingsBtn)?buttons.ThemeSettings.w:0) + ((properties.showRightSidebarBtn)?buttons.RightSidebar.w:0) + ((properties.showFullscreenBtn)?buttons.Fullscreen.w:0) + ((properties.showNowPlayingBtn)?buttons.NowPlaying.w:0);
			/* 第 4 种形态：搜索框与紧凑栏同一公式，不再让出箭头位 */
			this.setSize(ww - window_btns.getWidth() - buttons.Settings.w - 10 - btns_width, wh-cSearchBox.marginTop-cSearchBox.marginBottom, g_fsize);
		} else if(layout_state.isEqual(0)){
			this.setSize(cSearchBox.width, wh-cSearchBox.marginTop-cSearchBox.marginBottom, g_fsize);
		} else {
			this.setSize(ww-cSearchBox.marginRight-cSearchBox.marginLeft, wh-cSearchBox.marginTop-cSearchBox.marginBottom, g_fsize);
		}
	}
	this.onFontChanged = function() {
		this.inputbox.onFontChanged();
		this.on_size();
	}
	this.toggleVisibility = function(new_state) {
		if(typeof new_state !== 'undefined') this.hide = !new_state;
		else this.hide = !this.hide;
		if(this.hide) {
			if(!properties.alwaysShowSearch) g_cursor.setCursor(IDC_ARROW,1);
			this.clearInputbox(true);
		}
		/* 框展开时按钮本就该让位，再叠加“搜索按钮”开关（勾选＝显示）：
		   显隐只在这里统一判一次，免得两处各写一份互相打架 */
		syncSearchBtn();
		if(compact_titlebar.isActive())	g_panel.on_size_changed();
		set_main_btns_visibility();
		try { searchDlgCodeSync(); } catch (eSDT) {}
		g_searchbox.repaint();
	}
    this.adapt_look_to_layout = function() {
		this.reset_colors();
		if(layout_state.isEqual(1)){
			for (var c in cSearchBoxMini)
				if(cSearchBoxMini.hasOwnProperty(c))
					cSearchBox[c] = cSearchBoxMini[c]
		} else {
			switch(true){
				case (compact_titlebar.isActive()):
					for (var c in cSearchBoxCompact)
						if(cSearchBoxCompact.hasOwnProperty(c))
							cSearchBox[c] = cSearchBoxCompact[c];
					if(compact_titlebar.isEqual(2))
							cSearchBox.marginRight = cSearchBoxCompact.marginRightBig;
					else
							cSearchBox.marginRight = cSearchBoxCompact.marginRightSmall;
						/* 紧凑栏搜索框右边界跟窗口键实际总宽走：窗口键缩窄后，
						   固定 185/198 会让搜索框向左多伸一截，左边退出图标压到全屏等按钮。 */
						try {
							var winW = window_btns.getWidth(true);
							if(winW > 0) cSearchBox.marginRight = winW + 10;
						} catch(eCBW) {}						
				break;
				case (main_panel_state.isEqual(0) && properties.library_dark_theme):
				case (main_panel_state.isEqual(1) && properties.playlists_dark_theme):
				case (main_panel_state.isEqual(2) && properties.bio_dark_theme):
				case (main_panel_state.isEqual(3) && properties.visualization_dark_theme):
				/* 模式 4（MilkDrop）搜索框与模式 3 同开关，不再强制深色 */
				case (main_panel_state.isEqual(4) && properties.visualization_dark_theme):
				/* 模式 5（视频）同上 */
				case (main_panel_state.isEqual(5) && properties.visualization_dark_theme):
				/* 模式 6（主题设置）同上 */
				case (main_panel_state.isEqual(6) && properties.visualization_dark_theme):
					for (var c in cSearchBoxMainDark)
						if(cSearchBoxMainDark.hasOwnProperty(c))
							cSearchBox[c] = cSearchBoxMainDark[c]
				break;
				default:
					for (var c in cSearchBoxMainLight)
						if(cSearchBoxMainLight.hasOwnProperty(c))
							cSearchBox[c] = cSearchBoxMainLight[c]
				break;
			}
		}
		this.on_size();
	}
    this.clearInputbox = function(reset_filters) {
        if(this.inputbox.text.length > 0) {
			this.inputbox.text = "";
			this.inputbox.offset = 0;
			this.reset_bt.state=ButtonStates.normal;
			if(reset_filters) window.NotifyOthers("reset_filters",0);
        };
    };

	this.draw = function(gr, x, y) {
		this.x = x;
		this.y = y;
		if(this.hide) return;

		this.search_history_bt.draw(gr, this.x+this.w-Math.round(cSearchBox.paddingRight/2 + this.images.search_history_icon.Width/2), this.y+Math.round(this.h/2 - this.images.search_history_icon.Height/2)-2, 255);

        if(this.inputbox.text.length > 0 || (!(properties.alwaysShowSearch && !compact_titlebar.isActive()) && layout_state.isEqual(0))) {
            this.reset_bt.draw(gr, this.x+cSearchBox.paddingLeft-this.images.search_icon.Width-4, this.y+Math.floor((this.h-cSearchBox.paddingBottom)/2-this.reset_bt.img[0].Height/2)+2 + (compact_titlebar.isActive()?1:0), 255);
        } else {
			this.search_bt.draw(gr, this.x+cSearchBox.paddingLeft-this.images.search_icon.Width-4, this.y+Math.floor((this.h-cSearchBox.paddingBottom)/2-this.images.search_icon.Height/2)+2, 255);
        };

		this.inputbox.draw(gr, this.x+cSearchBox.paddingLeft, this.y+cSearchBox.paddingTop, 0, 0);
		if(layout_state.isEqual(0)){
			var grad_width = 10;
			var grad_hadd = 2;
			gr.FillSolidRect(this.x+this.w-1, this.y+1+grad_width-grad_hadd, 1, this.h-2-grad_width+grad_hadd, colors.search_line); //right line
			gr.FillGradRect(this.x+this.w-1, this.y+1-grad_hadd, 1, grad_width, 90, colors.normal_bg, colors.search_line, 1.0); //right line
		}
    };
	this.resetSearch = function() {
		if(fb.IsPlaying && this.inputbox.text.length > 0) showNowPlaying();
		this.clearInputbox(true);
		if(!(properties.alwaysShowSearch && !compact_titlebar.isActive()) && layout_state.isEqual(0)) g_searchbox.toggleVisibility(false);
		g_searchbox.repaint();
	}
    this.on_mouse = function(event, x, y, delta) {
        switch(event) {
            case "lbtn_down":
				if(this.isHover){
					var reset_btn_state = this.reset_bt.checkstate("down", x, y);
					var search_btn_state = this.search_bt.checkstate("down", x, y);
					var search_history_btn_state = this.search_history_bt.checkstate("down", x, y);
					if(reset_btn_state!=ButtonStates.down && !search_history_btn_state) this.inputbox.check("down", x, y);
					if(search_history_btn_state) draw_searchHistory_menu(this.x+this.w,this.h+this.y-1);
				}
				else if(!(properties.alwaysShowSearch && !compact_titlebar.isActive()) && this.inputbox.text.length == 0 && layout_state.isEqual(0) && !this.hide){
					this.toggleVisibility(false);
				} else {
					this.on_focus(false);
				}
                break;
            case "lbtn_up":
                if((this.inputbox.text.length > 0 || (!(properties.alwaysShowSearch && !compact_titlebar.isActive()) && layout_state.isEqual(0))) &&  !this.hide) {
                    if(this.reset_bt.checkstate("up", x, y) == ButtonStates.hover && !this.inputbox.drag) {
						this.resetSearch();
                    };
                } else if((properties.alwaysShowSearch && !compact_titlebar.isActive())) {
					if(this.search_bt.checkstate("up", x, y) == ButtonStates.hover && !this.inputbox.drag) {
						this.inputbox.activate(x,y);
						this.inputbox.repaint();
					};
				}
				this.inputbox.check("up", x, y);
                break;
            case "lbtn_dblclk":
				if(!this.hide)
					this.inputbox.check("dblclk", x, y);
                break;
            case "rbtn_down":
				if(!this.hide)
					this.inputbox.check("right", x, y);
                break;
            case "move":
				this.isHoverHistoryOld = this.isHoverHistory;
				this.checkHover(x,y);
				if(!this.hide) this.inputbox.check("move", x, y);

				this.search_history_bt.checkstate("move", x, y);
                if((this.inputbox.text.length > 0 || (!(properties.alwaysShowSearch && !compact_titlebar.isActive()) && layout_state.isEqual(0))) && !this.hide) this.reset_bt.checkstate("move", x, y);
				else this.search_bt.checkstate("move", x, y);


                break;
            case "leave":
				this.search_history_bt.changeState(ButtonStates.normal);
                break;
        };
    };
    this.checkHover = function(x, y) {
		this.isHover = (x < this.x+this.w && x > this.x && y <  this.y+this.h &&  y > this.y && !this.hide);
	}
    this.on_key = function(event, vkey) {
        switch(event) {
            case "down":
				if(!this.hide) {
					switch (vkey) {
							case VK_ESCAPE:
								this.resetSearch();
								break;
							default:
								this.inputbox.on_key_down(vkey);
								break;
							}
				}
                break;
        };
    };

    this.on_char = function(code) {
		if(this.hide) return;
		if(!this.inputbox.isActive()) return;
		if(code==13) {
			if(this.inputbox.text.length < 3)
				return;
			g_launchSearch(properties.autosearch);
			g_searchHistory.add(this.inputbox.text);
			g_searchHistory.writeSearchHistoryIni();
		} else if(code!="")	{
			this.inputbox.on_char(code);
			if(this.inputbox.text.length==0) window.NotifyOthers("reset_filters",0);
		}
		if(properties.autosearch || code==13) this.showSearchResults();
    };
    this.showSearchResults = function() {
		if(!main_panel_state.isEqual(0) && !main_panel_state.isEqual(1) && layout_state.isEqual(0)){
			main_panel_state.setValue(0);
			get_colors();g_searchbox.adapt_look_to_layout();
		}
	}
	this.on_focus = function(is_focused) {
		this.inputbox.on_focus(is_focused);
		if(!is_focused && (!properties.alwaysShowSearch || compact_titlebar.isActive()) && this.inputbox.text.length == 0 && layout_state.isEqual(0)){
			this.toggleVisibility(false);
		}
		if(is_focused && this.isHover && this.inputbox.edit && (!main_panel_state.isEqual(0) && !main_panel_state.isEqual(1)) && layout_state.isEqual(0)){
			main_panel_state.setValue(0);
			get_colors();g_searchbox.adapt_look_to_layout();
		}
	};
	this.on_init = function() {
		/* 输入文字从 min1 上调一档到 normal（与占位字同号），占位文字仍用 normal */
		this.inputbox = new oInputbox(this.w, this.h, "", "点击输入搜索词...", colors.search_txt , 0, 0, colors.selected_bg, g_launchSearch, "g_searchbox", undefined, "g_font.normal", "g_font.normal");
        this.inputbox.autovalidation = properties.autosearch;
		this.adapt_look_to_layout();
    };
	this.on_init();
};
function g_launchSearch(play_results) {
	var library_list = fb.GetLibraryItems();
	var play_results = typeof play_results !== 'undefined' ? play_results : false;
	if(g_searchbox.inputbox.text.length < 3)
		return;
	try {
		var search_results = fb.GetQueryItems(library_list, g_searchbox.inputbox.text);
	}
	catch {
		var search_results = fb.GetQueryItems(library_list, g_searchbox.inputbox.text.toLowerCase());
	}
	apply_playlist(search_results,play_results,true,false);
	search_results = undefined;
	window.NotifyOthers("refresh_filters",0);
	g_searchbox.repaint();
	if (library_list) library_list = undefined;

	return;
};

// ---------- Search history ------------------
searchHistory = function () {
    this.historyList = Array();
    this.searchExist = function (search_item) {
		for (var i = 0; i < this.historyList.length; i++) {
			if(this.historyList[i][0]==search_item) return true;
		}
		return false;
    };
    this.add = function (search_item, datetime) {
		if(!this.searchExist(search_item)) {
			var currentdate = new Date();
			datetime = typeof datetime !== 'undefined' ? datetime : currentdate.getDate() + "/"	+ (currentdate.getMonth()+1)  + "/"	+ currentdate.getFullYear() + " @ "
							+ currentdate.getHours() + ":" + currentdate.getMinutes() + ":" + currentdate.getSeconds();
			this.historyList[this.historyList.length] = Array(search_item,datetime);
			if(this.historyList.length>properties.searchHistory_max_items) this.historyList.shift();
			return true;
		}
		return false;
    };
	this.onFinish = function (genre) {
		this.sort();
	}
	this.sort = function () {
	}
	this.reset = function () {
		this.historyList = Array();
		try {
			if(g_files.FileExists(SettingsPath + "SearchHistory.ini")) g_files.DeleteFile(SettingsPath + "SearchHistory.ini");
		} catch(e) {}
	}
    this.trace = function (genre) {
		for (var i = 0; i < this.historyList.length; i++) {
		}
    };
    this.readSearchHistoryIni = function () {
		if(g_files.FileExists(SettingsPath + "SearchHistory.ini")) {
			historyFile = g_files.OpenTextFile(SettingsPath + "SearchHistory.ini", 1);
			// Read from the file and add the results.
			while (!historyFile.AtEndOfStream){
				read_history = historyFile.ReadLine();
				var args = read_history.split(" ## ");
				this.add(args[0],args[1]);
			}
			this.onFinish();
			historyFile.Close();
		}
	}
    this.writeSearchHistoryIni = function () {
		if(this.historyList.length>0){
			try {
				var MyFile = g_files.CreateTextFile(SettingsPath+"SearchHistory.ini", true);
				for (var i = 0; i <this.historyList.length; i++) {
					MyFile.WriteLine(this.historyList[i][0]+" ## "+this.historyList[i][1]);
					if(i==properties.searchHistory_max_items) break;
				}
				MyFile.Close();
			} catch(e) {}
		}
	}
}

function draw_searchHistory_menu(x, y) {
    var basemenu = window.CreatePopupMenu();
	if (typeof x == "undefined") x=ww;
	if (typeof y == "undefined") y=30;

    basemenu.AppendMenuItem(MF_GRAYED, 0, "搜索历史：");

	for (var i = g_searchHistory.historyList.length-1; i >=0; i--) {
		basemenu.AppendMenuItem(MF_STRING, i+1, g_searchHistory.historyList[i][0].replace("&","&&"));
	}
	if(g_searchHistory.historyList.length==0) {
		basemenu.AppendMenuItem(MF_GRAYED, 0, "搜索历史为空");
	} else {
		basemenu.AppendMenuItem(MF_STRING, properties.searchHistory_max_items+10, "清除历史");
	}
	basemenu.AppendMenuItem(MF_STRING, 1000, "输入时搜索");
	basemenu.CheckMenuItem(1000, properties.autosearch);
	
    idx = 0;
    idx = basemenu.TrackPopupMenu(x, y, 0x0008);

    switch (true) {
		case (idx==1000):
			properties.autosearch = !properties.autosearch;
			window.SetProperty("显示·自动搜索", properties.autosearch);
			g_searchbox.on_init();
		break;
		case (idx > 0 && idx <= properties.searchHistory_max_items+1):
			g_searchbox.inputbox.text = g_searchHistory.historyList[idx-1][0];
			g_searchbox.inputbox.Cpos = g_searchbox.inputbox.text.length;
			g_launchSearch(false);
			g_searchbox.showSearchResults();
			window.Repaint();
		break;
		case (idx == properties.searchHistory_max_items+10):
			g_searchHistory.reset();
		break;
    }
    try { window.NotifyOthers("ts_titlebar_refresh", 1); } catch (eTR2) {}
    basemenu = undefined;
}
function toggleWallpaper(wallpaper_state){
	wallpaper_state = typeof wallpaper_state !== 'undefined' ? wallpaper_state : !properties.showwallpaper;
	properties.showwallpaper = wallpaper_state;
	window.SetProperty("显示·显示壁纸", properties.showwallpaper);
	if(properties.showwallpaper) {
	};
	get_colors();
	window.Repaint();
}
function toggleBlurWallpaper(wallpaper_blur_state){
	wallpaper_blur_state = typeof wallpaper_blur_state !== 'undefined' ? wallpaper_blur_state : !properties.wallpaperblurred;
	properties.wallpaperblurred = !properties.wallpaperblurred;
	window.SetProperty("显示·壁纸模糊", properties.wallpaperblurred);
	window.Repaint();
}

var fw_menu = null;

function fwGetMenu() {
    /* 每次右键都重建：img\Background 里可能刚放了新图，缓存住菜单就永远看不到。
       重建只是一次 Glob 加几十条 AppendMenuItem，代价可以忽略。 */
    fw_menu = null;
    try { build_fw_menu(); } catch (e) { fw_menu = null; }
    if (!fw_menu) { try { fw_menu = window.CreatePopupMenu(); } catch (e2) {} }
    return fw_menu;
}

function build_fw_menu() {
	fw_menu = window.CreatePopupMenu();

	var on = fw_enabled();
	fw_menu.AppendMenuItem(MF_STRING, FW_ID_ON, "启用");
	fw_menu.CheckMenuItem(FW_ID_ON, on);
	fw_menu.AppendMenuItem(MF_STRING, FW_ID_OFF, "禁用");
	fw_menu.CheckMenuItem(FW_ID_OFF, !on);

	var src_menu = window.CreatePopupMenu();
	src_menu.AppendMenuItem(MF_STRING, FW_ID_SRC0, "跟随封面");
	src_menu.AppendMenuItem(MF_STRING, FW_ID_SRC1, "本地图片");
	src_menu.AppendMenuItem(MF_STRING, FW_ID_SRC2, "封面优先");
	var src = fw_source();
	src_menu.CheckMenuRadioItem(FW_ID_SRC0, FW_ID_SRC2,
		src === 1 ? FW_ID_SRC1 : (src === 2 ? FW_ID_SRC2 : FW_ID_SRC0));
	var p = fw_imagePath();
	src_menu.AppendMenuItem(MF_STRING, FW_ID_PICK, "选择图片");

	/* 预置背景：img\Background 下的图片直接列成子菜单，点一下就换 */
	var presets = [];
	try { presets = fw_presetFiles(); } catch (ePR) { presets = []; }
	fw_presetCache = presets;
	var pre_menu = window.CreatePopupMenu();
	if (presets.length) {
		var curLow = String(fw_imagePath() || "").toLowerCase();
		var nPre = Math.min(presets.length, FW_PRESET_MAX);
		for (var pi = 0; pi < nPre; pi++) {
			var pid = FW_ID_PRESET_BASE + pi;
			pre_menu.AppendMenuItem(MF_STRING, pid, presets[pi].name);
			if (presets[pi].path.toLowerCase() === curLow) pre_menu.CheckMenuItem(pid, true);
		}
		if (presets.length > FW_PRESET_MAX) {
			pre_menu.AppendMenuItem(MF_GRAYED, 0, "（还有 " + (presets.length - FW_PRESET_MAX) + " 张未列出）");
		}
	} else {
		pre_menu.AppendMenuItem(MF_GRAYED, 0, "（先把图片放进 img\\Background）");
	}
	pre_menu.AppendTo(src_menu, MF_STRING, "预置背景");
	src_menu.AppendMenuItem(MF_STRING, FW_ID_CLEAR, "清除已选图片");
	src_menu.AppendMenuItem((p ? MF_STRING : MF_GRAYED), 0, p ? ("当前：" + p.split("\\").pop()) : "当前：未选择");
	src_menu.AppendTo(fw_menu, MF_STRING, "壁纸来源");

	var blur_menu = window.CreatePopupMenu();
	var b = Math.round(fw_blurValue());
	blur_menu.AppendMenuItem(MF_STRING, FW_ID_BLUR_INC, "增强 +5");
	blur_menu.AppendMenuItem(MF_STRING, FW_ID_BLUR_DEC, "减弱 -5");
	blur_menu.AppendMenuItem(MF_GRAYED, 0, "当前 " + b + " · " + (fw_isDark() ? "深色" : "浅色"));
	blur_menu.AppendMenuItem(MF_STRING, FW_ID_BLUR_0, "不模糊");
	blur_menu.AppendMenuItem(MF_STRING, FW_ID_BLUR_20, "轻微 20");
	blur_menu.AppendMenuItem(MF_STRING, FW_ID_BLUR_40, "中等 40");
	blur_menu.AppendMenuItem(MF_STRING, FW_ID_BLUR_70, "强烈 70");
	blur_menu.AppendTo(fw_menu, MF_STRING, "模糊强度");

	var mask_menu = window.CreatePopupMenu();
	/* 与设置面板同源：读原始属性，不用 fw_maskAlpha()——后者在没有真实
	   壁纸图时会把值折成 1/3，用它显示/加减会和设置面板的数值对不上。 */
	var a = fw_maskRaw();
	mask_menu.AppendMenuItem(MF_STRING, FW_ID_MASK_INC, "加深 +10");
	mask_menu.AppendMenuItem(MF_STRING, FW_ID_MASK_DEC, "减淡 -10");
	mask_menu.AppendMenuItem(MF_GRAYED, 0, "当前 " + a + " · " + (fw_isDark() ? "深色" : "浅色"));
	mask_menu.AppendMenuItem(MF_STRING, FW_ID_MASK_0, "无蒙版");
	mask_menu.AppendMenuItem(MF_STRING, FW_ID_MASK_120, "轻 120");
	mask_menu.AppendMenuItem(MF_STRING, FW_ID_MASK_180, "中 180");
	mask_menu.AppendMenuItem(MF_STRING, FW_ID_MASK_230, "重 230");
	mask_menu.AppendTo(fw_menu, MF_STRING, "蒙版浓度");

	var q_menu = window.CreatePopupMenu();
	q_menu.AppendMenuItem(MF_STRING, FW_ID_Q1, "标准");
	q_menu.AppendMenuItem(MF_STRING, FW_ID_Q2, "高 1.5x");
	q_menu.AppendMenuItem(MF_STRING, FW_ID_Q3, "极高 2x");
	q_menu.CheckMenuRadioItem(FW_ID_Q1, FW_ID_Q3,
		FW_ID_Q1 + (fw_quality() - 1));
	q_menu.AppendTo(fw_menu, MF_STRING, "壁纸质量");
	fw_menu.AppendMenuItem(MF_STRING, FW_ID_REFRESH, "刷新壁纸");
	fw_menu.AppendMenuItem(MF_STRING, 5301, "监视DUI深浅色");
	fw_menu.CheckMenuItem(5301, properties.darklayout_follow_cui);
	fw_menu.AppendMenuItem(MF_STRING, 5105, "控制栏跟随面板");
	fw_menu.CheckMenuItem(5105, globalProperties.colorsControls==4);
	return fw_menu;
}

function fw_handle_menu(idx) {
	var dirty = false;

	switch (true) {
		case (idx == FW_ID_ON):
			fw_broadcast(true); dirty = true;
			break;
		case (idx == FW_ID_OFF):
			fw_broadcast(false); dirty = true;
			break;

		case (idx == FW_ID_SRC0): window.SetProperty(FW_PROP_SOURCE, 0); dirty = true; break;
		case (idx == FW_ID_SRC1): window.SetProperty(FW_PROP_SOURCE, 1); dirty = true; break;
		case (idx == FW_ID_SRC2): window.SetProperty(FW_PROP_SOURCE, 2); dirty = true; break;
		case (idx == FW_ID_PICK): {
			/* SMP / JSplitter 的 utils 里没有 OpenFileDialog：原来那句一调用就抛
			   TypeError，又被下面的 catch 吞掉，所以点了菜单完全没有反应。
			   这里改成输入框粘贴路径（同一主题里别处也这么用，API 稳）。 */
			var cur0 = fw_imagePath();
			var inp = null;
			try {
				inp = utils.InputBox(window.ID,
					"粘贴图片完整路径（jpg / png / bmp / gif / webp 均可）。\n\n" +
					"支持三种写法：\n" +
					"  绝对路径      C:\\Pictures\\wall.jpg\n" +
					"  带变量        %profile%\\Eole\\img\\wall.jpg\n" +
					"  相对 profile  Eole\\img\\wall.jpg",
					"全屏壁纸图片", cur0 || "", true);
			} catch (eIB) { inp = null; }
			if (inp === null || inp === undefined) break;                  /* 取消 */
			var pnew = String(inp).replace(/^\s+|\s+$/g, "").replace(/^"|"$/g, "");
			if (pnew === cur0) break;                                      /* 没改 */
			if (!pnew) { fw_setImagePath(""); dirty = true; break; }        /* 清空 = 回默认壁纸 */
			var pabs = fw_absImagePath(pnew);
			if (!pabs) {
				fb.ShowPopupMessage("找不到这个图片文件：\n" + pnew +
					"\n\n可以填绝对路径，或用 %profile%\\ 开头的路径。", "全屏壁纸");
				break;
			}
			fw_setImagePath(pabs);
			if (fw_source() === 0) window.SetProperty(FW_PROP_SOURCE, 1);
			dirty = true;
			break;
		}
		case (idx == FW_ID_CLEAR):
			fw_setImagePath("");
			dirty = true;
			break;

		case (idx == FW_ID_BLUR_INC): fw_setBlur(fw_blurValue() + 5); dirty = true; break;
		case (idx == FW_ID_BLUR_DEC): fw_setBlur(fw_blurValue() - 5); dirty = true; break;
		case (idx == FW_ID_BLUR_0):  fw_setBlur(0);  dirty = true; break;
		case (idx == FW_ID_BLUR_20): fw_setBlur(20); dirty = true; break;
		case (idx == FW_ID_BLUR_40): fw_setBlur(40); dirty = true; break;
		case (idx == FW_ID_BLUR_70): fw_setBlur(70); dirty = true; break;

		case (idx == FW_ID_MASK_INC): fw_setMask(fw_maskRaw() + 10); dirty = true; break;
		case (idx == FW_ID_MASK_DEC): fw_setMask(fw_maskRaw() - 10); dirty = true; break;
		case (idx == FW_ID_MASK_0):   fw_setMask(0);   dirty = true; break;
		case (idx == FW_ID_MASK_120): fw_setMask(120); dirty = true; break;
		case (idx == FW_ID_MASK_180): fw_setMask(180); dirty = true; break;
		case (idx == FW_ID_MASK_230): fw_setMask(230); dirty = true; break;

		case (idx == FW_ID_Q1): window.SetProperty(FW_PROP_QUALITY, 1); dirty = true; break;
		case (idx == FW_ID_Q2): window.SetProperty(FW_PROP_QUALITY, 2); dirty = true; break;
		case (idx == FW_ID_Q3): window.SetProperty(FW_PROP_QUALITY, 3); dirty = true; break;

		case (idx == FW_ID_REFRESH):
			dirty = true;
			break;

		default: {
			/* 预置背景：ID 是基址 + 序号，序号对应 build 时的缓存顺序 */
			if (idx >= FW_ID_PRESET_BASE && idx < FW_ID_PRESET_BASE + FW_PRESET_MAX) {
				var pit = fw_presetCache[idx - FW_ID_PRESET_BASE];
				if (pit && pit.path) {
					fw_setImagePath(pit.path);
					if (fw_source() === 0) window.SetProperty(FW_PROP_SOURCE, 1);
					dirty = true;
				}
			}
			break;
		}
	}
	if (!dirty) return false;

	if (dirty) { try { fw_cfgWrite(); } catch (eW) {} }
	try { fw_publish(); } catch (eP) {}      /* 同步给设置面板等其他面板 */
	try { window.NotifyOthers("fullscreenWallpaperRefit", true); } catch (e) {}
	fw_setOn(fw_enabled());
	window.Repaint();
	return true;
}
function on_init(){
	/* 启动时恢复上次的主区模式：0 媒体库 / 1 播放列表 / 2 简介歌词 / 3 洛雪音源可恢复；
	   4 MilkDrop / 5 MPV / 6 主题设置属于可视效果或临时页，一律回落到 0。
	   洛雪音源在「隐藏可视效果标签页」时也回落，否则会停在一个看不见的标签上。 */
	if(properties.Remember_previous_state) {
		if(main_panel_state.isEqual(4) || main_panel_state.isEqual(5) || main_panel_state.isEqual(6)
			|| (main_panel_state.isEqual(3) && !properties.show_visualization)) {
			main_panel_state.setValue(0);
		}
	} else {
		main_panel_state.setValue(0);
	}
	get_font();
	get_colors();
	g_panel = new oPanel(properties.panelName,function(){
		SetPseudoCaption();
		SetCaptionTitleSize();
		g_searchbox.on_size();
	});
	g_cursor = new oCursor();
	g_tooltip = new oTooltip();
    g_searchbox = new oSearch();
	try { searchDlgCodeSync(); } catch (eSD0) {}
	g_searchHistory = new searchHistory;
	g_searchHistory.readSearchHistoryIni();
	adapt_buttons_to_layout();
	g_genre_cache = new oGenreCache();
	g_genre_cache.build_from_library();
	/* 窗口外观（边框/标题栏/菜单/状态栏）由「边框控制项」决定，启动时按共享配置恢复 */
	chromeApply(chromeRead());
	setTimeout(function () { chromeApply(chromeRead()); }, 600);
	g_uihacks.setAeroEffect(2);
	g_uihacks.setAero(0,0,1,0);

	if(fb.IsPlaying) caption_title = fb.TitleFormat(lxFillFormat("[%artist%  -  ][%album%[  -  %tracknumber%] : ]%title%[  -  %date%]")).Eval();
	if(settings_file_not_found){
		var welcome_msg_timer = setTimeout(function(){
			chooseMemorySettings(" ", "<div class='titleBig'>看起来您刚刚安装了此主题？</div><div class='separator'></div><br/>请完整阅读此弹窗，尤其是底部文字，以了解 Eole 图像缓存的工作方式。\n\n下方设置会影响性能、封面分辨率以及此皮肤的内存占用。\n\n如果之后遇到性能问题或内存不足错误，可以前往 Foobar > 皮肤设置 > 封面与内存占用 将其调低。相反，如果一切运行正常，则可以调高。如果您不完全理解这些内容，请保留默认设置。",'<br/>实用提示：大多数面板都可右键单击打开设置菜单。<br/><br/>注意：Eole 使用封面缓存。封面缓存是一点一点建立的：当显示封面时，如果尚未存入缓存，就会加入缓存，因此首次显示任意封面时会稍慢，但第二次显示会快得多。<br/><br/>此缓存基于 %album artist% 与 %album% 标签。<br/><br/>如果更新了已有封面，需要触发缓存刷新：右键单击需要刷新的封面，会出现相应菜单项。<br/><br/>','MemoryDialog','您可以在下方减小内存中封存的封面宽度。此数值越低，此皮肤的内存占用就越低。注意：如果降得太低，封面会显得模糊。');
			theme_version.setValue(globalProperties.theme_version);
			clearTimeout(welcome_msg_timer);
			welcome_msg_timer=false;
		}, 200);
		RefreshPSS();
	} else if(versionCompare(theme_version.getValue(),globalProperties.lastest_breaking_version)<0
		&& window.GetProperty("全局·已确认配置版本")!==globalProperties.theme_version) {
		window.SetProperty("全局·已确认配置版本", globalProperties.theme_version);
		theme_version.setValue(globalProperties.theme_version, false);
		var welcome_msg_timer = setTimeout(function(){
			NoticeBox(" ","<div class='titleBig'>导入 fcl 文件，Eole v"+(globalProperties.lastest_breaking_version)+" 及更高版本</div><div class='separator'></div><br/>看起来您的 Columns UI 配置文件已过时，需要导入新的配置文件。您可能会丢失对此主题所做的一些自定义，但之后可以快速恢复。<br/><br/>在首选项页面（Foobar > 文件 > 首选项）中，前往<br/>显示 > Columns UI > 主选项卡 > 导入配置...<br/><br/>然后导入此文件：[YOUR_FOOBAR_DIRECTORY]/themes/eole/columnsUI_eole.fcl", "知道了，打开首选项","以后再说",'runMainMenuCommand("File/Preferences")');
			clearTimeout(welcome_msg_timer);
			welcome_msg_timer=false;
		}, 200);
	}
	setTimeout(on_colours_changed, 100);
	/* 侧栏要按「显示可视效果标签页」决定要不要摆「洛雪音源」入口：先答一次问，再主动广播一次 */
	try { window.NotifyOthers('rail_lxbox_visible', properties.show_visualization ? 1 : 0); } catch (eLX0) {}
	/* 问一次「是不是第 4 种布局」：多问几拍，等布局把 Sidebar 面板和状态键都摆好 */
	railAskState();
	setTimeout(function () { railAskState(); }, 400);
	setTimeout(function () { railAskState(); }, 1500);
	setTimeout(function () {
		window.NotifyOthers("library_dark_theme", properties.library_dark_theme);
		window.NotifyOthers("playlists_dark_theme", properties.playlists_dark_theme);
		window.NotifyOthers("bio_dark_theme", properties.bio_dark_theme);
		window.NotifyOthers("visualization_dark_theme", properties.visualization_dark_theme);
		/* 这四项的共享状态文件只在“切换”时落盘，首次启动可能是旧值。
		   主题设置页（模式 6）读状态文件显示开关，这里按标题栏的真实属性对齐一次。 */
		try { darklib_state.setValue(properties.library_dark_theme ? 1 : 0, false); } catch (eDL) {}
		try { darkplaylist_state.setValue(properties.playlists_dark_theme ? 1 : 0, false); } catch (eDP) {}
		try { darkbio_state.setValue(properties.bio_dark_theme ? 1 : 0, false); } catch (eDB) {}
		try { darklxbox_state.setValue(properties.visualization_dark_theme ? 1 : 0, false); } catch (eDV) {}
	}, 800);
	/* 启动时若已在播视频（程序关闭前在播、或命令行直接打开文件），自动进模式 5。
	   开头会把 3/4/5 复位成 0，所以等布局摆完再判断。 */
	setTimeout(function () {
		try { mpvAutoApply(); } catch(eMpv) {}
	}, 1200);
}
on_init();

function on_colours_changed() {
	/* fb2k 的界面深浅变了：之前明暗按钮写下的壁纸覆盖到此作废，
	   重新交回 fw_isDarkRaw() 的自动判定（也就是"跟着 fb2k 走"）。 */
	try { if (typeof fw_themeStale === 'function' && fw_themeStale()) fw_clearThemeDark(); } catch (eS) {}
	if (!properties.darklayout_follow_cui) return;
    var col = (window.InstanceType === 1) ? window.GetColourDUI(1) : window.GetColourCUI(3);
    var r = (col >> 16) & 0xFF;
    var g = (col >> 8) & 0xFF;
    var b = col & 0xFF;
    var cuiDark = r + g + b < 383;
    if (cuiDark !== properties.darklayout) {
        Lightswitch(true);
        /* Lightswitch 内部会按新的深浅再写一次覆盖，这里清掉，
           让壁纸完全走回自动跟随，不留下"看起来像手动设置"的状态。 */
        try { if (typeof fw_clearThemeDark === 'function') fw_clearThemeDark(); } catch (eC) {}
        try { if (typeof fw_isDark === 'function') fw_isDark(true); } catch (eD) {}
    }
}
