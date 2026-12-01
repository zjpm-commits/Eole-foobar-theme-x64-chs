var properties = {
	panelName: 'playlistheader',
	darklayout: window.GetProperty("显示·深色布局", false),
	displayToggleBtns: window.GetProperty("显示·切换按钮", true),
	showGroupToggle: window.GetProperty("显示·分组开关", true),
	showTemplateToggle: window.GetProperty("显示·乐章开关", true),
	showAutoToggle: window.GetProperty("显示·自动开关", true),
	showStats: window.GetProperty("显示·统计", true),
	savedFilterState: window.GetProperty("属性·已保存的筛选状态", -1),
    filtred_playlist_idx: window.GetProperty("属性·筛选结果播放列表索引", -1),		
	panelFontAdjustement: -2,     /* 各自 -1：-1 → -2（最小档） */
	TFsorting: window.GetProperty("主面板·播放列表排序格式",""),
	showwallpaper: window.GetProperty("显示·显示壁纸", true),
	wallpaperblurred: window.GetProperty("显示·壁纸模糊", true),
	wallpapermode: window.GetProperty("系统·壁纸模式", 0),
	wallpaperdisplay: window.GetProperty("显示·壁纸(0=填充 1=适应 2=拉伸)", 0)
}

var b_img;
var ww = 0, wh = 0;
var g_avoid_on_playlist_items_removed = false;
var settings_off,settings_hover;
var showTitleTooltip = false;
var g_pinfo = null;
var margin_left=28;
var rightpadding=6;
/* 「分组标题」切换按钮状态：由播放列表面板广播 showGroupHeaders_state 回传，
   这里只做缓存，用于画开/关两态。 */
var sgState = window.GetProperty("主面板·分组标题状态", true);
/* 「古典分组」切换按钮状态：由播放列表面板广播 groupTemplate_state 回传（0=按专辑（默认），1=按专辑（古典）） */
var sgClassical = window.GetProperty("主面板·古典分组状态", false);
var group_toggle_imgs = { off: null, on: null, hover_on: null, hover_off: null };
/* 药丸开关几何：左侧文字 + 右侧 38×18 胶囊轨道，滑块直径 12 */
var sgSwitchW = 38, sgSwitchH = 18, sgSwitchArc = 9, sgSwitchGap = 6, sgKnobD = 12, sgKnobPad = 3;
var sgLabelW = 28, sgLabelTxt = "分组";
var sgTemplateLabelW = 28, sgTemplateLabelTxt = "乐章";
var sgAutoLabelW = 28, sgAutoLabelTxt = "自动";
var sgToggleW = 72, sgToggleH = 22, sgToggleShift = 24, sgToggleGap = 10;
var sgTemplateToggleW = 72, sgAutoToggleW = 72;
/* 自动分组：默认关闭，只控制 BottomPlaylist；NowPlayingPlaylist 不跟随 */
var sgAuto = window.GetProperty("主面板·自动分组状态", false);
var sgTemplateRetry1 = false, sgTemplateRetry2 = false;
var sgToggleNeedRebuild = true;

var black_images = {
	playlist_increase_icon : themeImg(theme_img_path + "\\icons\\playlist_increase.png", false, 28),
	playlist_increase_hover_icon : themeImg(theme_img_path + "\\icons\\playlist_increase_hover.png", false, 28),
	playlist_decrease_icon : themeImg(theme_img_path + "\\icons\\playlist_decrease_icon.png", false, 28),
	playlist_decrease_hover_icon : themeImg(theme_img_path + "\\icons\\playlist_decrease_hover_icon.png", false, 28),

	nowplaying_off_icon : themeImg(theme_img_path + "\\icons\\nowplaying_off.png", false, 28),
	nowplaying_off_hover_icon : themeImg(theme_img_path + "\\icons\\nowplaying_off_hover.png", false, 28),
	nowplaying_on_icon : themeImg(theme_img_path + "\\icons\\nowplaying_on.png", false, 28),
	nowplaying_on_hover_icon : themeImg(theme_img_path + "\\icons\\nowplaying_on_hover.png", false, 28)
}
var white_images = {
	playlist_increase_icon : themeImg(theme_img_path + "\\icons\\white\\playlist_increase.png", false, 28),
	playlist_increase_hover_icon : themeImg(theme_img_path + "\\icons\\white\\playlist_increase_hover.png", false, 28),
	playlist_decrease_icon : themeImg(theme_img_path + "\\icons\\white\\playlist_decrease_icon.png", false, 28),
	playlist_decrease_hover_icon : themeImg(theme_img_path + "\\icons\\white\\playlist_decrease_hover_icon.png", false, 28),

	nowplaying_off_icon : themeImg(theme_img_path + "\\icons\\white\\nowplaying_off.png", false, 28),
	nowplaying_off_hover_icon : themeImg(theme_img_path + "\\icons\\white\\nowplaying_off_hover.png", false, 28),
	nowplaying_on_icon : themeImg(theme_img_path + "\\icons\\white\\nowplaying_on.png", false, 28),
	nowplaying_on_hover_icon : themeImg(theme_img_path + "\\icons\\white\\nowplaying_on_hover.png", false, 28)
}

function get_images() {
	black_images = {
		playlist_increase_icon : themeImg(theme_img_path + "\\icons\\playlist_increase.png", false, 28),
		playlist_increase_hover_icon : themeImg(theme_img_path + "\\icons\\playlist_increase_hover.png", false, 28),
		playlist_decrease_icon : themeImg(theme_img_path + "\\icons\\playlist_decrease_icon.png", false, 28),
		playlist_decrease_hover_icon : themeImg(theme_img_path + "\\icons\\playlist_decrease_hover_icon.png", false, 28),
		nowplaying_off_icon : themeImg(theme_img_path + "\\icons\\nowplaying_off.png", false, 28),
		nowplaying_off_hover_icon : themeImg(theme_img_path + "\\icons\\nowplaying_off_hover.png", false, 28),
		nowplaying_on_icon : themeImg(theme_img_path + "\\icons\\nowplaying_on.png", false, 28),
		nowplaying_on_hover_icon : themeImg(theme_img_path + "\\icons\\nowplaying_on_hover.png", false, 28)
	};
	white_images = {
		playlist_increase_icon : themeImg(theme_img_path + "\\icons\\white\\playlist_increase.png", false, 28),
		playlist_increase_hover_icon : themeImg(theme_img_path + "\\icons\\white\\playlist_increase_hover.png", false, 28),
		playlist_decrease_icon : themeImg(theme_img_path + "\\icons\\white\\playlist_decrease_icon.png", false, 28),
		playlist_decrease_hover_icon : themeImg(theme_img_path + "\\icons\\white\\playlist_decrease_hover_icon.png", false, 28),
		nowplaying_off_icon : themeImg(theme_img_path + "\\icons\\white\\nowplaying_off.png", false, 28),
		nowplaying_off_hover_icon : themeImg(theme_img_path + "\\icons\\white\\nowplaying_off_hover.png", false, 28),
		nowplaying_on_icon : themeImg(theme_img_path + "\\icons\\white\\nowplaying_on.png", false, 28),
		nowplaying_on_hover_icon : themeImg(theme_img_path + "\\icons\\white\\nowplaying_on_hover.png", false, 28)
	};
}

function setSettingsBtn() {
	settings_off = gdi.CreateImage(23, 23);
	gb = settings_off.GetGraphics();
		gb.SetSmoothingMode(0);
		gb.FillSolidRect(11,6,2,2,colors.faded_txt);
		gb.FillSolidRect(11,11,2,2,colors.faded_txt);
		gb.FillSolidRect(11,16,2,2,colors.faded_txt);
	settings_off.ReleaseGraphics(gb);

	settings_hover = gdi.CreateImage(23, 23);
	gb = settings_hover.GetGraphics();
		gb.SetSmoothingMode(2);
		gb.FillEllipse(0,0,23,23,colors.settings_hover_bg);
		gb.SetSmoothingMode(0);
		gb.FillSolidRect(11,6,2,2,colors.normal_txt);
		gb.FillSolidRect(11,11,2,2,colors.normal_txt);
		gb.FillSolidRect(11,16,2,2,colors.normal_txt);
	settings_hover.ReleaseGraphics(gb);
}
function get_colors() {
	get_colors_global();
	if(properties.darklayout){
		colors.settings_hover_bg = GetGrey(255,40);
		colors.headerbar_line = GetGrey(51);
	} else {
		colors.settings_hover_bg = GetGrey(230);
	}
	setSettingsBtn();
	setGroupToggleBtn();
	refreshGroupToggleBtn();
	if (typeof buttons !== 'undefined' && buttons && buttons.groupToggle) positionButtons();
} get_colors();
/* ===== 分组标题切换按钮：文字“分组” + 药丸开关（开=轨道填充、滑块靠右；关=灰轨道、滑块靠左） =====
   不做预渲染图，直接在 draw 里用 FillRoundRect/FillEllipse 画；宽度按字体实际宽度算，紧随主题字体变化。 */
function setGroupToggleBtn() {
	var px_h = 22;                       /* 按钮高度，文字仍按 plus2 字号排 */
	var fnt = null;
	try {
		if (typeof g_fname !== 'undefined' && g_fname) fnt = g_font.plus2;
	} catch (eFT0) { fnt = null; }
	sgToggleNeedRebuild = !(fnt && typeof g_fname !== 'undefined' && g_fname);
	if (!fnt) { try { fnt = gdi.Font("Microsoft YaHei UI", 14); } catch (eFT1) { fnt = null; } }
	if (!fnt) { try { fnt = gdi.Font("Segoe UI", 14); } catch (eFT2) { fnt = null; } }
	var wl = 0, w_shift = 0, wl2 = 0, wl3 = 0;
	try {
		var tmp = gdi.CreateImage(1, 1);
		var gtm = tmp.GetGraphics();
		wl = gtm.CalcTextWidth(sgLabelTxt, fnt);
		wl2 = gtm.CalcTextWidth(sgTemplateLabelTxt, fnt);
		wl3 = gtm.CalcTextWidth(sgAutoLabelTxt, fnt);
		/* 按钮整体右移 2 个字距（即“分组”二字宽） */
		w_shift = gtm.CalcTextWidth(sgLabelTxt, fnt);
		tmp.ReleaseGraphics(gtm);
	} catch (eMW) { wl = 0; w_shift = 0; wl2 = 0; wl3 = 0; }
	if (!isFinite(wl) || wl <= 0) wl = 28;
	if (!isFinite(wl2) || wl2 <= 0) wl2 = wl;
	if (!isFinite(wl3) || wl3 <= 0) wl3 = wl;
	if (!isFinite(w_shift) || w_shift <= 0) w_shift = 28;
	sgLabelW = wl;
	sgTemplateLabelW = wl2;
	sgAutoLabelW = wl3;
	/* 偏移量不参与按钮自身宽度，但绘制时以自增后的 x 为准 */
	sgToggleShift = w_shift;
	/* 总宽 = 文字 + 间距 + 轨道 */
	sgToggleW = sgLabelW + sgSwitchGap + sgSwitchW;
	if (!isFinite(sgToggleW) || sgToggleW < 40) sgToggleW = 72;
	sgTemplateToggleW = sgTemplateLabelW + sgSwitchGap + sgSwitchW;
	if (!isFinite(sgTemplateToggleW) || sgTemplateToggleW < 40) sgTemplateToggleW = sgToggleW;
	sgAutoToggleW = sgAutoLabelW + sgSwitchGap + sgSwitchW;
	if (!isFinite(sgAutoToggleW) || sgAutoToggleW < 40) sgAutoToggleW = sgToggleW;
	sgToggleH = px_h;
}
function refreshTemplateToggleBtn() {
	if (typeof buttons === 'undefined' || !buttons || !buttons.templateToggle) return;
	buttons.templateToggle.w = sgTemplateToggleW;
	buttons.templateToggle.h = sgToggleH;
	buttons.templateToggle.tooltip_text = "分组方式：" + (sgClassical ? "按专辑（古典）" : "按专辑（默认）") + "（点击切换）";
}
function refreshGroupToggleBtn() {
	if (typeof buttons === 'undefined' || !buttons || !buttons.groupToggle) return;
	buttons.groupToggle.w = sgToggleW;
	buttons.groupToggle.h = sgToggleH;
	buttons.groupToggle.tooltip_text = "分组标题：" + (sgState ? "开" : "关") + "（点击切换）";
}
function refreshAutoToggleBtn() {
	if (typeof buttons === 'undefined' || !buttons || !buttons.autoToggle) return;
	buttons.autoToggle.w = sgAutoToggleW;
	buttons.autoToggle.h = sgToggleH;
	buttons.autoToggle.tooltip_text = "自动分组：" + (sgAuto ? "开" : "关") + "（仅底部播放列表）";
}
buttons = {
    Settings: new SimpleButton(0, 8, 21, 21, "Settings", "设置...", function () {
        if(plman.PlaylistItemCount(plman.ActivePlaylist)>0) draw_menu(buttons.Settings.x+25,buttons.Settings.y+25);
    },false,settings_off,settings_hover,ButtonStates.normal),
    groupToggle: new SimpleButton(1, 8, 20, 20, "groupToggle", "分组标题：开（点击切换）", function () {
        sgState = !sgState;
        try { window.SetProperty("主面板·分组标题状态", sgState); } catch (eSGS0) {}
        refreshGroupToggleBtn();
        window.Repaint();
        try { window.NotifyOthers("showGroupHeaders_set", sgState); } catch (eSGS1) {}
    },false,group_toggle_imgs.off || settings_off,group_toggle_imgs.hover_off || settings_hover,ButtonStates.normal),
    autoToggle: new SimpleButton(1, 8, 20, 20, "autoToggle", "自动分组：关（仅底部播放列表）", function () {
        sgAuto = !sgAuto;
        try { window.SetProperty("主面板·自动分组状态", sgAuto); } catch (eSGA0) {}
        refreshAutoToggleBtn();
        window.Repaint();
        try { window.NotifyOthers("autoGroup_set", sgAuto); } catch (eSGA1) {}
    },false,settings_off,settings_hover,ButtonStates.normal),
    templateToggle: new SimpleButton(1, 8, 20, 20, "templateToggle", "分组方式：按专辑（默认）（点击切换）", function () {
        sgClassical = !sgClassical;
        try { window.SetProperty("主面板·古典分组状态", sgClassical); } catch (eSGT0) {}
        refreshTemplateToggleBtn();
        window.Repaint();
        /* 真正切分组方式是各播放列表面板：BottomPlaylist 与 NowPlayingPlaylist 都要切。
           目标面板可能正忙着重建立表而丢掉这次通知，所以隔一会儿再补发两次。 */
        var sgSendTemplateState = function () {
            try { window.NotifyOthers("groupTemplate_set", sgClassical); } catch (eSGT1) {}
        };
        sgSendTemplateState();
        if (sgTemplateRetry1) clearTimeout(sgTemplateRetry1);
        sgTemplateRetry1 = setTimeout(function () {
            sgSendTemplateState();
            clearTimeout(sgTemplateRetry1);
            sgTemplateRetry1 = false;
            if (sgTemplateRetry2) clearTimeout(sgTemplateRetry2);
            sgTemplateRetry2 = setTimeout(function () {
                sgSendTemplateState();
                clearTimeout(sgTemplateRetry2);
                sgTemplateRetry2 = false;
            }, 150);
        }, 60);
    },false,settings_off,settings_hover,ButtonStates.normal),
    filtersToggle: new SimpleButton(18, 8, 50, 21, "filtersToggle", "加宽筛选器", function () {
		if(filters_panel_state.isMaximumValue()) filters_panel_state.decrement(1);
		else filters_panel_state.increment(1);
		positionButtons();
		window.Repaint();
    },function () {
		filters_panel_state.setValue(filters_panel_state.max_value);
		positionButtons();
		window.Repaint();
    },black_images.playlist_decrease_icon,black_images.playlist_decrease_hover_icon,ButtonStates.normal,224),
}

/* 文字 + 药丸开关自绘：开态轨道填充主题强调色、滑块靠右；关态灰轨道、滑块靠左。
   两个开关（分组标题 / 古典分组）共用这套画法，只是文字与状态不同。 */
function sgDrawPillToggle(gr, btn, label, label_w, on) {
	if (btn.state == ButtonStates.hide) return;
	var hovered = (btn.state == ButtonStates.hover);
	var sh = sgSwitchH, arc = sgSwitchArc;
	var tx = btn.x, ty = btn.y, th = btn.h;
	/* DT_LEFT | DT_VCENTER | DT_SINGLELINE | DT_NOPREFIX */
	gr.GdiDrawText(label, g_font.plus2, colors.normal_txt, tx, ty, label_w, th,
		0x00000004 | 0x00000020 | 0x00000010);
	/* 轨道 */
	var x0 = tx + label_w + sgSwitchGap;
	var y0 = ty + Math.round((th - sh) / 2);
	var track_col;
	if (on) {
		track_col = colors.selected_bg;                       /* 主题强调色（深浅布局都定义了） */
	} else {
		track_col = properties.darklayout ? GetGrey(255, hovered ? 78 : 46) : GetGrey(0, hovered ? 78 : 46);
	}
	try { gr.SetSmoothingMode(2); } catch (eSM0) {}
	gr.FillRoundRect(x0, y0, sgSwitchW, sh, arc, arc, track_col);
	/* 滑块：纯白，深浅主题上都立得住；轨道内上下左右留 sgKnobPad */
	var kd = sgKnobD;
	var kx = on ? x0 + sgSwitchW - sgKnobPad - kd : x0 + sgKnobPad;
	var ky = y0 + Math.round((sh - kd) / 2);
	gr.FillEllipse(kx, ky, kd, kd, GetGrey(255));
	try { gr.SetSmoothingMode(0); } catch (eSM1) {}
}
buttons.groupToggle.draw = function (gr) {
	sgDrawPillToggle(gr, this, sgLabelTxt, sgLabelW, sgState);
};
buttons.templateToggle.draw = function (gr) {
	sgDrawPillToggle(gr, this, sgTemplateLabelTxt, sgTemplateLabelW, sgClassical);
};
buttons.autoToggle.draw = function (gr) {
	sgDrawPillToggle(gr, this, sgAutoLabelTxt, sgAutoLabelW, sgAuto);
};

function positionButtons(){
	/* 图标已按字号放大并封顶 28px，命中区同步放大并垂直居中 */
	var hdr_icon = 28;
	buttons.Settings.w = hdr_icon;
	buttons.Settings.h = hdr_icon;
	buttons.Settings.y = Math.max(0, Math.round((wh - hdr_icon) / 2));
	buttons.filtersToggle.h = hdr_icon;
	buttons.filtersToggle.y = buttons.Settings.y;
	buttons.filtersToggle.x=ww-38;
	buttons.Settings.x=ww-40;
	/* 三个胶囊按可见状态重新排；隐藏的不占位 */
	var bx = 1;
	buttons.groupToggle.y = Math.round((wh - sgToggleH) / 2);
	buttons.templateToggle.y = buttons.groupToggle.y;
	buttons.autoToggle.y = buttons.groupToggle.y;
	if(properties.showGroupToggle){
		buttons.groupToggle.x = bx + sgToggleShift;
		bx = buttons.groupToggle.x + sgToggleW + sgToggleGap;
	}
	if(properties.showTemplateToggle){
		buttons.templateToggle.x = bx;
		bx = buttons.templateToggle.x + sgTemplateToggleW + sgToggleGap;
	}
	if(properties.showAutoToggle){
		buttons.autoToggle.x = bx;
		bx = buttons.autoToggle.x + sgAutoToggleW + sgToggleGap;
	}
	/* 标题文字起点跟随最后一个可见开关 */
	margin_left = bx + 8;
	buttons.groupToggle.state = properties.showGroupToggle ? ButtonStates.normal : ButtonStates.hide;
	buttons.templateToggle.state = properties.showTemplateToggle ? ButtonStates.normal : ButtonStates.hide;
	buttons.autoToggle.state = properties.showAutoToggle ? ButtonStates.normal : ButtonStates.hide;
	refreshGroupToggleBtn();
	refreshTemplateToggleBtn();
	refreshAutoToggleBtn();

	if(properties.darklayout){

		buttons.filtersToggle.N_img = white_images.playlist_decrease_icon;
		buttons.filtersToggle.H_img = white_images.playlist_decrease_hover_icon;

		buttons.Settings.N_img = settings_off
		buttons.Settings.H_img = settings_hover
	} else {

		buttons.filtersToggle.N_img = black_images.playlist_decrease_icon;
		buttons.filtersToggle.H_img = black_images.playlist_decrease_hover_icon;

		buttons.Settings.N_img = settings_off
		buttons.Settings.H_img = settings_hover
	}
	if(!properties.displayToggleBtns){
		buttons.filtersToggle.changeState(ButtonStates.hide);
		buttons.Settings.changeState(ButtonStates.normal);
	} else {
		buttons.filtersToggle.changeState(ButtonStates.normal);
		buttons.Settings.changeState(ButtonStates.hide);
	}
}

//=================================================// Titleformat field
var TF = {
	genre: "$if(%length%,%Genre%,'流媒体')",
	artist: "$if(%length%,%artist%,'流媒体')",
	album: "$if2(%album% ['('%date%')'],$if(%length%,'单曲','网络电台'))",
	date: "$if2($year(%date%),)",
	/* 真实专辑键：专辑名 + 专辑艺术家；缺失时退回文件路径，避免所有单曲并成一张 */
	album_key: "$if2(%album% ^^ %album artist%,$if2(%path%,'?'))",
}
TF.genre_artist_album_date = TF.genre + ' ^^ ' + TF.artist + ' ^^ ' + TF.album + ' ^^ ' + TF.date;

for (var t in TF)
	if(TF.hasOwnProperty(t))
		TF[t] = fb.TitleFormat(TF[t]);

var timers = {
	callback_avoid_populate:false
}
//Mouse events
var cur_btn = null;
var g_down = false;

function SimpleButton(x, y, w, h, text, tooltip_text, fonClick, fonDbleClick, N_img, H_img, state,opacity) {
    this.state = state ? state : ButtonStates.normal;
    this.x = x;
    this.y = y;
    this.w = w;
    this.h = h;
    this.text = text;
    this.tooltip_text = tooltip_text;
    this.fonClick = fonClick;
    this.fonDbleClick = fonDbleClick;
    this.N_img = N_img;
    this.H_img = H_img;
	this.opacity = opacity;
	if (typeof opacity == "undefined") this.opacity = 255;
	else this.opacity = opacity;
	this.tooltip_activated = false;
    this.containXY = function (x, y) {
        return (this.x <= x) && (x <= this.x + this.w) && (this.y <= y) && (y <= this.y + this.h);
    }
    this.changeState = function (state) {
        var old_state = this.state;
        this.state = state;
		if(old_state!=ButtonStates.hover && this.state==ButtonStates.hover) g_cursor.setCursor(IDC_HAND, this.text);
		else g_cursor.setCursor(IDC_ARROW,39);
        return old_state;
    }
    this.draw = function (gr) {
        if (this.state == ButtonStates.hide) return;
        b_img=this.N_img;
        switch (this.state)
        {
        case ButtonStates.normal:
            b_img=this.N_img;
            break;
        case ButtonStates.hover:
            b_img=this.H_img;
            break;
        case ButtonStates.down:
            break;

        case ButtonStates.hide:
            return;
        }
        switch (this.state)
        {
        case ButtonStates.hover:
        default:
			gr.DrawImage(b_img, this.x, this.y, b_img.Width, b_img.Height, 0, 0, b_img.Width, b_img.Height,0,this.opacity);
            break;
        }

    }

    this.onClick = function () {
        this.fonClick && this.fonClick();
    }
    this.onDbleClick = function () {
        if(this.fonDbleClick) {this.fonDbleClick && this.fonDbleClick();}
    }
    this.onMouse = function (state,x,y) {
		switch(state){
			case 'lbtn_down':
				this.fonDown && this.fonDown();
			break;
			case 'lbtn_up':
				this.fonUp && this.fonUp();
				if (this.containXY(x, y) && this.state != ButtonStates.hide && !this.hide){
					this.changeState(ButtonStates.hover);
				}
			break;
			case 'dble_click':
				if(this.fonDbleClick) {this.fonDbleClick && this.fonDbleClick();}
				else this.onMouse('lbtn_up',x,y);
			break;
			case 'leave':
				if(this.tooltip_activated){
					this.tooltip_activated = false;
					g_tooltip.Deactivate();
				}
			break;
			case 'move':
				if(this.tooltip_text!='' && g_tooltip.activeZone != this.text){
					var tooltip_text = this.tooltip_text;
					g_tooltip.ActivateDelay(tooltip_text, x+10, y+20, globalProperties.tooltip_button_delay, 1200, false, this.text);
					this.tooltip_activated = true;
				} else if(this.tooltip_activated && this.state!=ButtonStates.hover && g_tooltip.activeZone == this.text){
					this.tooltip_activated = false;
					g_tooltip.Deactivate();
				}
			break;
		}
    }
}
function buildDisplayMenu(parent) {
	var m = window.CreatePopupMenu();
	m.AppendMenuItem(MF_STRING, 4960, "分组");
	m.CheckMenuItem(4960, properties.showGroupToggle);
	m.AppendMenuItem(MF_STRING, 4961, "乐章");
	m.CheckMenuItem(4961, properties.showTemplateToggle);
	m.AppendMenuItem(MF_STRING, 4962, "自动");
	m.CheckMenuItem(4962, properties.showAutoToggle);
	m.AppendMenuItem(MF_STRING, 4989, "切换");
	m.CheckMenuItem(4989, properties.displayToggleBtns);
	m.AppendMenuItem(MF_STRING, 4970, "统计");
	m.CheckMenuItem(4970, properties.showStats);
	m.AppendTo(parent, MF_STRING, "显示");
}
function toggleHeaderVisible(id) {
	switch(id) {
	case 4960: properties.showGroupToggle = !properties.showGroupToggle; window.SetProperty("显示·分组开关", properties.showGroupToggle); break;
	case 4961: properties.showTemplateToggle = !properties.showTemplateToggle; window.SetProperty("显示·乐章开关", properties.showTemplateToggle); break;
	case 4962: properties.showAutoToggle = !properties.showAutoToggle; window.SetProperty("显示·自动开关", properties.showAutoToggle); break;
	case 4989:
		properties.displayToggleBtns = !properties.displayToggleBtns;
		window.NotifyOthers("display_toggle_buttons", properties.displayToggleBtns);
		window.SetProperty("显示·切换按钮", properties.displayToggleBtns);
		break;
	case 4970: properties.showStats = !properties.showStats; window.SetProperty("显示·统计", properties.showStats); g_pinfo.items_width = -1; break;
	}
	positionButtons();
	window.Repaint();
}
function draw_settings_menu(x, y) {
    var basemenu = window.CreatePopupMenu();
	if (typeof x == "undefined") x=20;
	if (typeof y == "undefined") y=29;

    if(!nowplayingplaylist_state.isActive()) basemenu.AppendMenuItem(MF_STRING, 4999, "显示右侧播放列表");
	else basemenu.AppendMenuItem(MF_STRING, 4999, "隐藏右侧播放列表");
    if(!filters_panel_state.isMaximumValue()) basemenu.AppendMenuItem(MF_STRING, 4996, "隐藏底部播放列表");
	else {basemenu.AppendMenuItem(MF_STRING, 4996, "显示底部播放列表");}

	var FiltersMenu = window.CreatePopupMenu();
	FiltersMenu.AppendTo(basemenu, MF_STRING, "筛选器");

	if(filters_panel_state.isActive())
		FiltersMenu.AppendMenuItem(MF_STRING, 4990, "隐藏");
	else
		FiltersMenu.AppendMenuItem(MF_STRING, 4988, "显示");

	FiltersMenu.AppendMenuItem((filters_panel_state.isActive())? MF_STRING : MF_GRAYED, 4991, "减小高度");
	FiltersMenu.AppendMenuItem(MF_STRING, 4992, "增加高度");
	FiltersMenu.AppendMenuItem((filters_panel_state.isActive() ? MF_STRING : MF_GRAYED | MF_DISABLED), 4993, "启用第 1 个筛选器");
	FiltersMenu.CheckMenuItem(4993, (filter1_state.isActive()));
	FiltersMenu.AppendMenuItem((filters_panel_state.isActive() ? MF_STRING : MF_GRAYED | MF_DISABLED), 4994, "启用第 2 个筛选器");
	FiltersMenu.CheckMenuItem(4994, (filter2_state.isActive()));
	FiltersMenu.AppendMenuItem((filters_panel_state.isActive() ? MF_STRING : MF_GRAYED | MF_DISABLED), 4995, "启用第 3 个筛选器");
	FiltersMenu.CheckMenuItem(4995, (filter3_state.isActive()));
	buildDisplayMenu(basemenu);

    idx = 0;
    idx = basemenu.TrackPopupMenu(x, y, 0x0008);

    switch (true) {
    case (idx == 4960): case (idx == 4961): case (idx == 4962): case (idx == 4970):
		toggleHeaderVisible(idx);
        break;
    case (idx == 4989):
		properties.displayToggleBtns=!properties.displayToggleBtns;
        window.NotifyOthers("display_toggle_buttons",properties.displayToggleBtns);
		window.SetProperty("显示·切换按钮", properties.displayToggleBtns);
		positionButtons();
        window.Repaint();
        break;
    case (idx == 4988):
		if(properties.savedFilterState>=0 && !properties.displayToggleBtns) filters_panel_state.setValue(properties.savedFilterState);
		else filters_panel_state.setValue(1);
		positionButtons();
		window.Repaint();
        break;
    case (idx == 4990):
		saveFilterState();
		filters_panel_state.setValue(0);
		positionButtons();
		window.Repaint();
        break;
    case (idx == 4991):
		filters_panel_state.decrement(1);
		positionButtons();
		window.Repaint();
        break;
    case (idx == 4992):
		filters_panel_state.increment(1);
		positionButtons();
		window.Repaint();
        break;
    case (idx == 4993):
		if(!filter2_state.isActive() && !filter3_state.isActive()) filters_panel_state.setValue(0);
		else filter1_state.toggleValue();
		positionButtons();
		window.Repaint();
        break;
    case (idx == 4994):
		if(!filter1_state.isActive() && !filter3_state.isActive()) filters_panel_state.setValue(0);
		else filter2_state.toggleValue();
		positionButtons();
		window.Repaint();
        break;
    case (idx == 4995):
		if(!filter1_state.isActive() && !filter2_state.isActive()) filters_panel_state.setValue(0);
		else filter3_state.toggleValue();
		positionButtons();
		window.Repaint();
        break;
    case (idx == 4996):
		saveFilterState();
		filters_panel_state.setValue(filters_panel_state.max_value);
		positionButtons();
		window.Repaint();
        break;
    case (idx == 4999):
		nowplayingplaylist_state.toggleValue();
		positionButtons();
		window.Repaint();
        break;
    }
    basemenu = undefined;
    if(typeof genrePopupMenu != "undefined") genrePopupMenu = undefined;
    if (typeof SortMenu != "undefined") SortMenu = undefined;
	FiltersMenu = undefined;
}
function draw_menu(x, y) {
    var basemenu = window.CreatePopupMenu();
	if (typeof x == "undefined") x=20;
	if (typeof y == "undefined") y=29;
	var panelsMenu = window.CreatePopupMenu();

    if(!nowplayingplaylist_state.isActive()) panelsMenu.AppendMenuItem(MF_STRING, 4999, "显示右侧播放列表");
	else panelsMenu.AppendMenuItem(MF_STRING, 4999, "隐藏右侧播放列表");
    if(!filters_panel_state.isMaximumValue()) panelsMenu.AppendMenuItem(MF_STRING, 4996, "隐藏底部播放列表");
	else panelsMenu.AppendMenuItem(MF_STRING, 4996, "显示底部播放列表");

	var FiltersMenu = window.CreatePopupMenu();
	if(filters_panel_state.isActive())
		FiltersMenu.AppendMenuItem(MF_STRING, 4990, "隐藏");
	else
		FiltersMenu.AppendMenuItem(MF_STRING, 4988, "显示");

	FiltersMenu.AppendMenuItem((filters_panel_state.isActive())? MF_STRING : MF_GRAYED, 4991, "减小高度");
	FiltersMenu.AppendMenuItem(MF_STRING, 4992, "增加高度");
	FiltersMenu.AppendMenuItem((filters_panel_state.isActive() ? MF_STRING : MF_GRAYED | MF_DISABLED), 4993, "启用第 1 个筛选器");
	FiltersMenu.CheckMenuItem(4993, (filter1_state.isActive()));
	FiltersMenu.AppendMenuItem((filters_panel_state.isActive() ? MF_STRING : MF_GRAYED | MF_DISABLED), 4994, "启用第 2 个筛选器");
	FiltersMenu.CheckMenuItem(4994, (filter2_state.isActive()));
	FiltersMenu.AppendMenuItem((filters_panel_state.isActive() ? MF_STRING : MF_GRAYED | MF_DISABLED), 4995, "启用第 3 个筛选器");
	FiltersMenu.CheckMenuItem(4995, (filter3_state.isActive()));
	FiltersMenu.AppendTo(panelsMenu, MF_STRING, "筛选器");
	panelsMenu.AppendTo(basemenu, MF_STRING, "面板位置");
	buildDisplayMenu(basemenu);

	if(!plman.IsAutoPlaylist(plman.ActivePlaylist)){
		var SortMenu = window.CreatePopupMenu(); //Custom Entries
		SortMenu.AppendTo(basemenu, MF_STRING, "排序方式");
		
		SortMenu.AppendMenuItem(MF_STRING, 3001, "艺术家 / 专辑 / 音轨号");
		SortMenu.AppendMenuItem(MF_STRING, 3002, "专辑 / 音轨号");
		SortMenu.AppendMenuItem(MF_STRING, 3003, "音轨号");
		SortMenu.AppendMenuItem(MF_STRING, 3004, "文件路径");
		SortMenu.AppendMenuItem(MF_STRING, 3005, "标题");
		SortMenu.AppendMenuItem(MF_STRING, 3006, "日期");
		SortMenu.AppendMenuItem(MF_STRING, 3007, "从短到长");
		SortMenu.AppendMenuItem(MF_STRING, 3008, "从长到短");
		SortMenu.AppendMenuItem(MF_STRING, 3009, "评级");
		SortMenu.AppendMenuItem(MF_STRING, 3010, "自定义标题格式...");
		SortMenu.AppendMenuItem(MF_STRING, 3011, "随机排列");
	}
    basemenu.AppendMenuItem(MF_STRING, 3000, "全选");
    basemenu.AppendMenuItem(MF_STRING, 2998, "全部移除");
	metadblist_selection = plman.GetPlaylistSelectedItems(plman.ActivePlaylist);
	if(metadblist_selection.Count > 0) {
		var Context = fb.CreateContextMenuManager();
		var Context_root = window.CreatePopupMenu();
		Context_root.AppendTo(basemenu, MF_STRING, "选择（"+metadblist_selection.Count+" 张专辑）");
		Context.InitContext(metadblist_selection);
		Context.BuildMenu(Context_root, 2, -1);
		Context_root.AppendMenuItem(MF_STRING, 2997, "移除");
	}
	basemenu.AppendMenuItem(MF_STRING, 2000, "曲目属性");

	if(utils.IsKeyPressed(VK_SHIFT)) {
		basemenu.AppendMenuItem(MF_STRING, 5100, "属性 ");
		basemenu.AppendMenuItem(MF_STRING, 5101, "配置...");
		basemenu.AppendMenuItem(MF_STRING, 5102, "重新加载");
	}

    idx = 0;
    idx = basemenu.TrackPopupMenu(x, y, 0x0008);
	
    switch (true) {
	case(idx > 1 && idx < 800) :
		Context.ExecuteByID(idx - 2);
		 break;
	case (idx == 1999):
		draw_settings_menu(x,y);
		break;
	case (idx == 2000):
		runContextCommand("Properties", plman.GetPlaylistItems(plman.ActivePlaylist), 0);
		break;
    case (idx == 2997):
		removeItems(metadblist_selection,plman.ActivePlaylist);
        break;
    case (idx == 2998):
        removeItems(false,plman.ActivePlaylist);
        break;
    case (idx == 4960): case (idx == 4961): case (idx == 4962): case (idx == 4970):
		toggleHeaderVisible(idx);
        break;
    case (idx == 2989):
		properties.displayToggleBtns=!properties.displayToggleBtns;
        window.NotifyOthers("display_toggle_buttons",properties.displayToggleBtns);
		window.SetProperty("显示·切换按钮", properties.displayToggleBtns);
		positionButtons();
        window.Repaint();
        break;
    case (idx == 2988):
		filters_panel_state.setValue(1);
		positionButtons();
		window.Repaint();
        break;
    case (idx == 2990):
		filters_panel_state.setValue(0);
		positionButtons();
		window.Repaint();
        break;
    case (idx == 2991):
		filters_panel_state.decrement(1);
		positionButtons();
		window.Repaint();
        break;
    case (idx == 2992):
		filters_panel_state.increment(1);
		positionButtons();
		window.Repaint();
        break;
    case (idx == 2993):
		if(!filter2_state.isActive() && !filter3_state.isActive()) filters_panel_state.setValue(1);
		else filter1_state.toggleValue();
		positionButtons();
		window.Repaint();
        break;
    case (idx == 2994):
		if(!filter1_state.isActive() && !filter3_state.isActive()) filters_panel_state.setValue(0);
		else filter2_state.toggleValue();
		positionButtons();
		window.Repaint();
        break;
    case (idx == 2995):
		if(!filter1_state.isActive() && !filter2_state.isActive()) filters_panel_state.setValue(0);
		else filter3_state.toggleValue();
		positionButtons();
		window.Repaint();
        break;
    case (idx == 2999):
		nowplayingplaylist_state.toggleValue();
		positionButtons();
		window.Repaint();
        break;
	case (idx == 3000):
		runMainMenuCommand("Edit/Select all");
		break;
	case (idx == 3001):
		plman.SortByFormat(plman.ActivePlaylist,sort_by_album_artist);
		break;
	case (idx == 3002):
		plman.SortByFormatV2(plman.ActivePlaylist,sort_by_album);
		break;
	case (idx == 3003):
		plman.SortByFormat(plman.ActivePlaylist,sort_by_tracknumber);
		break;
	case (idx == 3004):
		plman.SortByFormatV2(plman.ActivePlaylist,sort_by_path,1);
		break;
	case (idx == 3005):
		plman.SortByFormat(plman.ActivePlaylist,sort_by_title);
		break;
	case (idx == 3006):
		plman.SortByFormatV2(plman.ActivePlaylist,sort_by_date);
		break;
	case (idx == 3007):
		plman.SortByFormatV2(plman.ActivePlaylist,sort_by_time,1);
		break;
	case (idx == 3008):
		plman.SortByFormatV2(plman.ActivePlaylist,sort_by_time,-1);
		break;
	case (idx == 3009):
		plman.SortByFormatV2(plman.ActivePlaylist,sort_by_rating,1);
		break;
	case (idx == 3010):
		try {
			new_TFsorting = utils.InputBox(window.ID, "请输入标题格式化脚本。\n此处可使用完整的 foobar2000 标题格式化语法。\n\n有关 foobar 标题格式化的信息，请参阅 http://tinyurl.com/lwhay6f", "自定义排序顺序", properties.TFsorting, true);
			if (!(new_TFsorting == "" || typeof new_TFsorting == 'undefined')) {
				properties.TFsorting = new_TFsorting;
				window.SetProperty("主面板·播放列表排序格式", properties.TFsorting);
				window.NotifyOthers("playlist_titleformat", properties.TFsorting);
				plman.SortByFormat(plman.ActivePlaylist, properties.TFsorting);
			}
		}
		catch(e) {}
		break;
	case (idx == 3011):
		plman.SortByFormat(plman.ActivePlaylist,"");
		break;
    case (idx == 4960): case (idx == 4961): case (idx == 4962): case (idx == 4970):
		toggleHeaderVisible(idx);
        break;
    case (idx == 4989):
		toggleHeaderVisible(4989);
        break;
    case (idx == 4988):
		if(properties.savedFilterState>=0 && !properties.displayToggleBtns) filters_panel_state.setValue(properties.savedFilterState);
		else filters_panel_state.setValue(1);
		positionButtons();
		window.Repaint();
        break;
    case (idx == 4990):
		saveFilterState();
		filters_panel_state.setValue(0);
		positionButtons();
		window.Repaint();
        break;
    case (idx == 4991):
		filters_panel_state.decrement(1);
		positionButtons();
		window.Repaint();
        break;
    case (idx == 4992):
		filters_panel_state.increment(1);
		positionButtons();
		window.Repaint();
        break;
    case (idx == 4993):
		if(!filter2_state.isActive() && !filter3_state.isActive()) filters_panel_state.setValue(0);
		else filter1_state.toggleValue();
		positionButtons();
		window.Repaint();
        break;
    case (idx == 4994):
		if(!filter1_state.isActive() && !filter3_state.isActive()) filters_panel_state.setValue(0);
		else filter2_state.toggleValue();
		positionButtons();
		window.Repaint();
        break;
    case (idx == 4995):
		if(!filter1_state.isActive() && !filter2_state.isActive()) filters_panel_state.setValue(0);
		else filter3_state.toggleValue();
		positionButtons();
		window.Repaint();
        break;
    case (idx == 4996):
		saveFilterState();
		filters_panel_state.setValue(filters_panel_state.max_value);
		positionButtons();
		window.Repaint();
        break;
    case (idx == 4999):
		nowplayingplaylist_state.toggleValue();
		positionButtons();
		window.Repaint();
        break;
    case (idx == 5100):
        window.ShowProperties();
        break;
    case (idx == 5101):
        window.ShowConfigure();
        break;
    case (idx == 5102):
        reloadPanelSafe();
        break;
    }
    basemenu = undefined;
    if(typeof genrePopupMenu != "undefined") genrePopupMenu = undefined;
    if (typeof SortMenu != "undefined") SortMenu = undefined;
	if (typeof FiltersMenu != "undefined") FiltersMenu = undefined;
}
function on_mouse_rbtn_up(x, y){
		draw_menu(x,y);
        return true;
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
function drawAllButtons(gr) {
    for (var i in buttons) {
        buttons[i].draw(gr);
    }
}

function chooseButton(x, y) {
    for (var i in buttons) {
        if (buttons[i].containXY(x, y) && buttons[i].state != ButtonStates.hide) return buttons[i];
    }
    return null;
}
function saveFilterState(){
	properties.savedFilterState = filters_panel_state.value;
	window.SetProperty("属性·已保存的筛选状态", properties.savedFilterState);
	window.NotifyOthers("save_filter_state",properties.savedFilterState);
}

// START

playlistInfo = function(){
	this.selected_count = 0;
	this.selected_albums_count = 0;
	this.refresh_needed = 0;
	this.populate = function() {
		this.playlist_name=plman.GetPlaylistName(plman.ActivePlaylist);
		this.plist_items = plman.GetPlaylistItems(plman.ActivePlaylist);
		this.items_count=this.plist_items.Count;
		this.album_map = {};
		this.albums_count = 0;
		if (this.items_count === 0) {
			this.time_txt = '';
			this.setTexts();
			return;
		}
		if (this.playlist_name!=globalProperties.playing_playlist && this.playlist_name!=globalProperties.selection_playlist && this.playlist_name!=globalProperties.filter_playlist) {
			i=0;this.totalTime=0;
			while (i < this.items_count) {
				this.totalTime += this.plist_items[i].Length;
				this.album_map[TF.album_key.EvalWithMetadb(this.plist_items[i])] = true;
				i++;
			}
			this.albums_count = Object.keys(this.album_map).length;
			this.setTexts(); 
			return;
		}

		multiples_genres = false;
		multiples_artist = false;
		multiples_albums = false;
		multiples_dates = false;

		this.genres = "";
		this.artists = "";
		this.albums = "";
		this.dates = "";
		this.totalTime = this.plist_items[0].Length;

		all_metas = TF.genre_artist_album_date.EvalWithMetadb(this.plist_items[0]).split(" ^^ ");

		this.genres = all_metas[0];
		this.artists = all_metas[1];
		this.albums = all_metas[2];
		this.dates = all_metas[3];
		this.album_map[TF.album_key.EvalWithMetadb(this.plist_items[0])] = true;

		i=1;
		while(i < this.items_count){

			if(!multiples_genres){
				genre_name=TF.genre.EvalWithMetadb(this.plist_items[i]);
				if(this.genres!=genre_name) multiples_genres=true;
			}
			if(!multiples_artist){
				artist_name=TF.artist.EvalWithMetadb(this.plist_items[i]);
				if(this.artists.toLowerCase()!=artist_name.toLowerCase()) multiples_artist=true;
			}
			if(!multiples_albums){
				album_name=TF.album.EvalWithMetadb(this.plist_items[i]);
				if(this.albums.toLowerCase()!=album_name.toLowerCase()) multiples_albums=true;
			}
			if(!multiples_dates){
				album_date=TF.date.EvalWithMetadb(this.plist_items[i]);
				if(this.dates!=album_date) multiples_dates=true;
			}

			this.totalTime+=this.plist_items[i].Length;
			this.album_map[TF.album_key.EvalWithMetadb(this.plist_items[i])] = true;
			i++;
		}
		this.albums_count = Object.keys(this.album_map).length;

		if(multiples_genres) {
			this.genres="";
		}
		if(multiples_artist) {
			this.artists="";
		}
		if(multiples_albums) {
			this.albums="";
		}
		if(multiples_dates) {
			this.dates="";
		}
		this.setTexts();
		this.plist_items = undefined;
	}
	this.setTexts = function() {
		this.time_txt="";

		if(this.selected_count>1) {
			var timetodraw = this.selected_time;
			var displayed_count = this.selected_count;
			var displayed_albums = this.selected_albums_count;
		} else {
			var timetodraw = this.totalTime;
			var displayed_count = this.items_count;
			var displayed_albums = this.albums_count;
		}
		if(displayed_count>0) {
			
			totalMth=Math.floor(timetodraw/2592000); r_timetodraw=timetodraw-totalMth*2592000;
			totalW=Math.floor(r_timetodraw/604800); r_timetodraw=r_timetodraw-totalW*604800;
			totalD=Math.floor(r_timetodraw/86400); r_timetodraw=r_timetodraw-totalD*86400;
			totalH=Math.floor(r_timetodraw/3600); r_timetodraw=r_timetodraw-totalH*3600;
			totalM=Math.floor(r_timetodraw/60); r_timetodraw=r_timetodraw-totalM*60;
			totalS=Math.round(r_timetodraw);
			totalS = (totalS > 9) ? totalS : '0' + totalS;
			
			txt_month = (totalMth > 0) ? `${totalMth}个月，`: '';
			txt_week = (totalW > 0) ? `${totalW}周 ` : '';
			txt_day = (totalD > 0) ? `${totalD}天 ` : '';
			txt_hour = (totalH > 0) ? `${totalH}小时 ` : '';
            txt_mins = (totalM > 0) ? `${totalM}分钟 ` : '';

			this.time_txt = `${txt_month}${txt_week}${txt_day}${txt_hour}${txt_mins}${totalS}秒`;
			this.items_txt=displayed_albums+'张专辑';

			// Main Text, Left justified
			var filtered_playlist = "";
			if(this.playlist_name==globalProperties.filter_playlist && properties.filtred_playlist_idx>-1){
				var filtered_playlist = plman.GetPlaylistName(properties.filtred_playlist_idx);
			}
			if(filtered_playlist!="" && filtered_playlist!=globalProperties.selection_playlist){				
				this.main_txt='播放列表：'+plman.GetPlaylistName(properties.filtred_playlist_idx)+'（已筛选）';	
			} else if(this.playlist_name!=globalProperties.playing_playlist && this.playlist_name!=globalProperties.selection_playlist && this.playlist_name!=globalProperties.filter_playlist){
				this.main_txt='播放列表：'+this.playlist_name;
			} else if(this.albums!=""){
				if(this.artists!="") this.main_txt=this.albums+' - '+this.artists
				else this.main_txt='多位艺术家 - '+this.albums;
			} else if(this.artists!="") {
				this.main_txt=this.artists+' - 多张专辑';
			} else if(this.genres!="") {
				this.main_txt=this.genres;
			} else if(this.dates!="") {
				this.main_txt="日期："+this.dates;
			} else if(this.playlist_name==globalProperties.playing_playlist || this.playlist_name==globalProperties.selection_playlist){
				this.main_txt='综合选择';
			} else {
				this.main_txt='播放列表：'+this.playlist_name;
			}

		} else {
			this.main_txt='播放列表：'+this.playlist_name;
			this.items_txt='空播放列表';
		}
		this.items_width = -1;
		this.main_txt_width = -1;
	}
	this.refresh = function(populate_list,call_id) {
		if(populate_list) {
			this.populate();
		} else {
			if(this.selected_count>1){
				for(i=0;i<this.selected_count;i++){
					this.selected_time+=selected_items[i].Length;
				}
			}
			this.setTexts();
			selected_items = undefined;
			window.Repaint();
		}
	}
	this.selectionChanged = function() {
		var old_selected_count = this.selected_count;
		selected_items = plman.GetPlaylistSelectedItems(plman.ActivePlaylist);
		this.selected_time = 0;
		this.selected_count = selected_items.Count;
		this.selected_albums_count = 0;
		if(this.selected_count>0) {
			var sg_sel_albums = {};
			for(var si=0;si<this.selected_count;si++) sg_sel_albums[TF.album_key.EvalWithMetadb(selected_items[si])] = true;
			this.selected_albums_count = Object.keys(sg_sel_albums).length;
		}
		if(this.selected_count>1 || old_selected_count>1 ) g_pinfo.refresh(false,3);
		selected_items = undefined;
	}
}

function on_size(w, h) {
    ww = w;
    wh = h;
	positionButtons();
}


function on_paint(gr) {
	/* include 阶段主题字体还没就绪，首帧补建一次文字按钮 */
	if (sgToggleNeedRebuild) {
		try {
			if (typeof g_fname !== 'undefined' && g_fname) {
				sgToggleNeedRebuild = false;
				setGroupToggleBtn();
				refreshGroupToggleBtn();
				refreshTemplateToggleBtn();
				positionButtons();
			}
		} catch (eTRB) {}
	}
	try {
		if (typeof fw_sharedOn === 'function' && fw_sharedOn() &&
			window.SupportPseudoTransparency !== true) window.SupportPseudoTransparency = true;
	} catch (ePT) {}
	if(g_pinfo.refresh_needed > 0) {
		g_pinfo.refresh(true, 10 + g_pinfo.refresh_needed);
		g_pinfo.refresh_needed = 0;
	}



	if(properties.showStats) {
		if(g_pinfo.items_width < 0) {
			g_pinfo.items_width = gr.CalcTextWidth(`${g_pinfo.time_txt} ${g_pinfo.items_txt}`, g_font.plus1);
		}
	} else {
		g_pinfo.items_width = 0;
	}
	if(g_pinfo.main_txt_width < 0) {
		g_pinfo.main_txt_width = gr.CalcTextWidth(g_pinfo.main_txt, g_font.plus2);
	}

	if (properties.displayToggleBtns) {
		main_txt_space = ww-70-margin_left-rightpadding-buttons.filtersToggle.w-g_pinfo.items_width;
		time_txt_right_margin = rightpadding+buttons.filtersToggle.w+59;
	} else {
		main_txt_space = ww-70-margin_left-rightpadding-buttons.Settings.w-g_pinfo.items_width;
		time_txt_right_margin = 115;
	}

	gr.GdiDrawText(g_pinfo.main_txt, g_font.plus2, colors.normal_txt, margin_left, 1, main_txt_space, wh - 2, DT_VCENTER | DT_END_ELLIPSIS | DT_CALCRECT | DT_NOPREFIX);
	if(properties.showStats) gr.GdiDrawText(g_pinfo.time_txt+((g_pinfo.time_txt !== "") ? ", " : "") + g_pinfo.items_txt, g_font.plus1, colors.faded_txt, 53, 0, ww - time_txt_right_margin, wh, DT_VCENTER | DT_END_ELLIPSIS | DT_RIGHT | DT_CALCRECT | DT_NOPREFIX);

	showTitleTooltip = (g_pinfo.main_txt_width >  main_txt_space);

	drawAllButtons(gr);

}
var callback_avoid_populate=false;
function on_playlist_items_added(playlist){
	if(!callback_avoid_populate){
		g_avoid_on_playlist_items_removed=true;
		if(playlist == plman.ActivePlaylist){
			if(window.IsVisible) {
				callback_avoid_populate=true;
				g_pinfo.refresh(true,0);
				window.Repaint();
				g_pinfo.refresh_needed = 0;
				timers.callback_avoid_populate = setTimeout(function() {
					callback_avoid_populate=false;
					clearTimeout(timers.callback_avoid_populate);
				}, 30);
			} else g_pinfo.refresh_needed = 1;
		}
	}
}

function on_playlist_items_removed(playlist){
	if(playlist == plman.ActivePlaylist && !callback_avoid_populate){
		if(window.IsVisible) {
			callback_avoid_populate=true;
			g_pinfo.refresh(true,2);
			window.Repaint();
			g_pinfo.refresh_needed = 0;
			timers.callback_avoid_populate = setTimeout(function() {
				callback_avoid_populate=false;
				clearTimeout(timers.callback_avoid_populate);
			}, 30);
		} else g_pinfo.refresh_needed = 2;
	}
}

function on_playlist_switch(){
	if(window.IsVisible) {
		if(!callback_avoid_populate){
			callback_avoid_populate=true;
			g_pinfo.refresh(true,1);
			window.Repaint();
			g_pinfo.refresh_needed = 0;
			timers.callback_avoid_populate = setTimeout(function() {
				callback_avoid_populate=false;
				clearTimeout(timers.callback_avoid_populate);
			}, 30);
		}
	} else g_pinfo.refresh_needed = 3;
}
function on_playlist_items_selection_change() {
	if(window.IsVisible){
		g_pinfo.selectionChanged();
	} else g_pinfo.refresh_needed = 4;
}

function on_key_down(vkey) {
    var mask = GetKeyboardMask();
	if (mask == KMask.none) {
		switch (vkey) {
			case VK_ESCAPE:
				if(g_uihacks.getFullscreenState()) g_uihacks.toggleFullscreen();
				break;
		};
	}
};
function repaintHeaderButtons(a, b) {
	var rects = [];
	var list = [a, b];
	for (var i = 0; i < list.length; i++) {
		var btn = list[i];
		if (!btn) continue;
		if (!(btn.w > 0) || !(btn.h > 0) || btn.x < 0 || btn.y < 0) { window.Repaint(); return; }
		rects.push([btn.x, btn.y, btn.w, btn.h]);
	}
	for (var j = 0; j < rects.length; j++) {
		window.RepaintRect(rects[j][0], rects[j][1], rects[j][2], rects[j][3]);
	}
}
function on_mouse_move(x, y, m) {
	if(g_cursor.x==x && g_cursor.y==y) return;
	g_cursor.onMouse("move", x, y, m);

    var old = cur_btn;
    cur_btn = chooseButton(x, y);

	if(showTitleTooltip){
		if(is_hover_title(x,y))	g_tooltip.ActivateDelay(g_pinfo.main_txt, x+10, y+20, globalProperties.tooltip_delay);
		else g_tooltip.Deactivate();
	}

    if (old == cur_btn) {
		cur_btn && cur_btn.onMouse("move", x, y);
        if (g_down) return;
    } else if (g_down && cur_btn && cur_btn.state != ButtonStates.down) {
		cur_btn.onMouse("move", x, y);
        cur_btn.changeState(ButtonStates.down);
        return;
    } else if(plman.PlaylistItemCount(plman.ActivePlaylist)>0) {
        if(old){
			old.changeState(ButtonStates.normal);
			old.onMouse("move", x, y);
		}
        if(cur_btn){
			cur_btn.changeState(ButtonStates.hover);
			cur_btn.onMouse("move", x, y);
		}
		else g_tooltip.Deactivate();
        repaintHeaderButtons(old, cur_btn);
    }
}
function is_hover_title(x,y){
	return (x > margin_left && x < margin_left + main_txt_space)
}
function on_mouse_leave() {
	g_cursor.onMouse("leave", -1, -1);
    g_down = false;
	g_tooltip.Deactivate();
    if (cur_btn) {
        cur_btn.changeState(ButtonStates.normal);
		cur_btn.onMouse("leave", -1, -1);
        repaintHeaderButtons(cur_btn, null);
        cur_btn=null;
    }
}
function on_mouse_lbtn_down(x, y) {
    cur_btn_down = chooseButton(x, y);
    if (cur_btn_down && plman.PlaylistItemCount(plman.ActivePlaylist)>0) {
		g_down = true;
        cur_btn_down.changeState(ButtonStates.down);
        repaintHeaderButtons(cur_btn_down, null);
    }
}
function on_mouse_lbtn_up(x, y) {
    g_down = false;
    cur_btn = chooseButton(x, y);
    if (typeof cur_btn_down === 'object' && cur_btn_down != null) {
        cur_btn_down.onClick();
    }
	if (typeof cur_btn === 'object' && cur_btn != null && plman.PlaylistItemCount(plman.ActivePlaylist)>0) {
        cur_btn.changeState(ButtonStates.hover);
         window.Repaint();
    }
}
function on_mouse_mbtn_down(x, y, mask) {
    runContextCommand("Properties",plman.GetPlaylistItems(plman.ActivePlaylist));
}
function on_mouse_lbtn_dblclk(x,y){
    var b = chooseButton(x, y);
    if (b && (b.text === "groupToggle" || b.text === "templateToggle")) return;   /* 双击切换按钮不要顺带播放第一首 */
    plman.ExecutePlaylistDefaultAction(plman.ActivePlaylist,0);
}
function on_playback_new_track(metadb) {
	window.Repaint();
}

function on_playback_stop(reason) {
	window.Repaint();
}

function on_notify_data(name, info) {
	/* 状态对象同步：别的面板改了某个 oPanelSetting（模式/宽度/滤镜/迷你控制栏…），
	   本地这份 .value 必须跟上，否则本面板还在按旧状态画。 */
	if (typeof syncStateFromNotify === 'function' && syncStateFromNotify(name, info)) {
		try { window.Repaint(); } catch (eSyncRp) {}
	}
    switch(name) {
		case "fw_values": try { fw_adopt(info); } catch (eFV) {} window.Repaint(); break;
		case "fullscreenWallpaper":
			fw_setOn(info);
			try { window.SupportPseudoTransparency = !!info; } catch(e) {}
			window.Repaint();
		break;
		case "fullscreenWallpaperRepaint":
			window.Repaint();
		break;
		case "colors":
			globalProperties.colorsMainPanel = info;
			window.SetProperty("全局·主面板配色", globalProperties.colorsMainPanel);
			get_colors();
			positionButtons();
			window.Repaint();
		break;
		case "use_ratings_file_tags":
			globalProperties.use_ratings_file_tags = info;
			window.SetProperty("全局·评级存入文件标签", globalProperties.use_ratings_file_tags);
			reloadPanelSafe();
		break;
		case "WSH_panels_reload":
			reloadPanelSafe();
		break;
		case "set_font":
			globalProperties.fontAdjustement = info;
			window.SetProperty("全局·字体调整", globalProperties.fontAdjustement),
			get_font();
			themeRebuildImages();
			/* 字体族变了，组头/分组切换按钮的文字宽度要重测，否则按钮错位 */
			setGroupToggleBtn();
			refreshGroupToggleBtn();
			if (typeof setSettingsBtn !== 'undefined') setSettingsBtn();
			if (typeof buttons !== 'undefined' && buttons && buttons.groupToggle) positionButtons();
			window.Repaint();
		break;
		case "nowplayinglib_state":
			nowplayinglib_state.value=info;
		break;
		case "nowplayingplaylist_state":
			nowplayingplaylist_state.value=info;
		break;
		case "nowplayingbio_state":
			nowplayingbio_state.value=info;
		break;
		case "nowplayinglxbox_state":
			nowplayinglxbox_state.value=info;
		break;
		case "filters_panel_state":
			filters_panel_state.value=info;
			positionButtons();
			window.Repaint();
			timer_repaint = setTimeout(function(){
				window.Repaint();
				clearTimeout(timer_repaint);
				timer_repaint = false;
			},150);			
		break;
		case "save_filter_state":
			properties.savedFilterState = info;
			window.SetProperty("属性·已保存的筛选状态", properties.savedFilterState);
			positionButtons();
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
		case "main_panel_state":
			main_panel_state.value = info;
		break;
		case"playlists_dark_theme":
			properties.darklayout = info;
			window.SetProperty("显示·深色布局", properties.darklayout);
			get_colors();
			positionButtons();
			window.Repaint();
		break;
		case "refresh_filters":
			if(typeof info[1] !== 'undefined') {
				properties.filtred_playlist_idx = info[1];
				window.SetProperty("属性·筛选结果播放列表索引", properties.filtred_playlist_idx);
			} else if(properties.filtred_playlist_idx>-1 && plman.GetPlaylistName(plman.ActivePlaylist)!=globalProperties.filter_playlist) {
				properties.filtred_playlist_idx = -1;
				window.SetProperty("属性·筛选结果播放列表索引", properties.filtred_playlist_idx)
			}
		break;
		case "playlist_titleformat":
			properties.TFsorting = info;
			window.SetProperty("主面板·播放列表排序格式", properties.TFsorting);
		break;		
		case "showGroupHeaders_state_bottom":
			sgState = !!info;
			try { window.SetProperty("主面板·分组标题状态", sgState); } catch (eSGS2) {}
			refreshGroupToggleBtn();
			window.Repaint();
		break;
		case "autoGroup_state_bottom":
			sgAuto = !!info;
			try { window.SetProperty("主面板·自动分组状态", sgAuto); } catch (eSGA2) {}
			refreshAutoToggleBtn();
			window.Repaint();
		break;
		case "groupTemplate_state":
			/* 播放列表面板回传的真实分组方式：info 为 {index, classical}，也兼容直接传布尔 */
			if (info && typeof info === 'object') sgClassical = !!info.classical;
			else sgClassical = !!info;
			try { window.SetProperty("主面板·古典分组状态", sgClassical); } catch (eSGT2) {}
			refreshTemplateToggleBtn();
			window.Repaint();
		break;
    };
};
function on_init(){
    get_font();
	get_images();
	g_cursor = new oCursor();
	g_tooltip = new oTooltip();
	g_pinfo = new playlistInfo();
	g_pinfo.refresh_needed = 4;
	positionButtons();
	/* 问一次播放列表面板的真实状态，按钮才不会和面板脱节 */
	try { window.NotifyOthers("showGroupHeaders_query", true); } catch (eSGQ) {}
	try { window.NotifyOthers("groupTemplate_query", true); } catch (eGTQ) {}
	try { window.NotifyOthers("autoGroup_query", true); } catch (eAGQ) {}
	/* 播放列表面板可能比表头晚加载，补发一次已保存的自动状态 */
	if (sgAuto) setTimeout(function(){
		try { window.NotifyOthers("autoGroup_set", true); } catch (eAGS) {}
	}, 400);
}
on_init();
