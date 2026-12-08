/* ==========================================================================
   Lxbox · 洛雪音源 JSplitter 面板
   发布页：https://github.com/zjpm-commits/foobar-Lxbox-for-jsplitter
   一、这是什么
     运行在 foobar2000 的 foo_uie_jsplitter 面板中，用来浏览、搜索和播放
     多平台在线音乐。数据可来自 QQ、网易云、酷我、酷狗、咪咕；实际播放
     直链由音源脚本提供，可按加载顺序自动选择，也可为每个平台指定脚本。
     播放前默认先缓存到本地；同名、同扩展名的音频已存在时直接播放，
     不重复取链、下载或写入标签。关掉「检测扩展名」后，同名文件不论
   二、安装与目录
     1. 将 main.js、crypto.js、lx.js、providers.js 放在同一模块目录，
        通常为 JSplitter\net；tagwriter.js 可选，建议一起放置以支持
        更完整的音频标签 / 封面写入。
     2. 模块目录也可通过面板属性 lx.moduleDir 指定。
     3. 音源脚本放在自动探测到的 sources 目录；如未识别，在
        设置 → 音源 → 音源目录 中手动指定，然后重载音源。
     4. 默认本地目录（均可在设置中修改）：
          mp3 音频       <profile>\Lxbox\mp3
          flac 音频      <profile>\Lxbox\flac
          索引 / 封面等  <profile>\Lxbox\cache
        <profile> 指 foobar2000 的配置目录。
   三、快捷键与鼠标
     Ctrl+V         向搜索框粘贴剪贴板文字
     F3             开关歌曲评论浮层
     F4             开关艺人介绍浮层
     Esc            关闭浮层
     Shift + 滚轮   调整列表文字行间距（每格 2px，范围 -12～+36）
     Ctrl + 滚轮    调整面板字号（每格 1px，范围 9～18；改为手动字号）
     鼠标中键       展开 / 收起左栏（设置、浮层等无左栏界面不适用）
     Shift + 点击   在曲目多选框中连续选择
   ========================================================================== */
var APP_VERSION = '2.2.2';
window.DefineScript('Lxbox', { version: APP_VERSION });

function getP(k, d) {
  try { return window.GetProperty(k, d); } catch (e) { return d; }
}

function setP(k, v) {
  try { window.SetProperty(k, v); } catch (e) {}
}

var MODULE_DIRS = [];
var MODULE_NAMES = ['crypto.js', 'tagwriter.js', 'apple-tags.js', 'lx.js', 'providers.js', 'main.js'];

function addModuleDir(p) {
  p = String(p || '').replace(/[\\\/]+$/, '');
  if (p && MODULE_DIRS.indexOf(p) < 0) MODULE_DIRS.push(p);
}

function joinPath(a, b) {
  a = String(a == null ? '' : a).replace(/[\\\/]+$/, '');
  b = String(b == null ? '' : b).replace(/^[\\\/]+/, '');
  if (!a) return b;
  if (!b) return a;
  return a + '\\' + b;
}

function collectModuleDirs() {
  addModuleDir(getP('lx.moduleDir', ''));
  try { if (fb.ComponentPath) addModuleDir(joinPath(fb.ComponentPath, 'net')); } catch (e) {}
  try { if (fb.ComponentPath) addModuleDir(joinPath(fb.ComponentPath, 'net\\sources')); } catch (e) {}

  var prof = '';
  try { prof = String(fb.ProfilePath || ''); } catch (e) { prof = ''; }
  if (prof) {
    addModuleDir(joinPath(prof, 'Lxbox'));
    addModuleDir(joinPath(prof, 'Lxbox\\sources'));

    ['crypto.js', '*\\crypto.js', '*\\*\\crypto.js', '*\\*\\*\\crypto.js'].forEach(function (pat) {
      try {
        (utils.Glob(joinPath(prof, pat)) || []).forEach(function (p) {
          var dir = String(p).replace(/[\\\/][^\\\/]*$/, '');
          addModuleDir(dir);
          addModuleDir(joinPath(dir, 'sources'));
        });
      } catch (e) {}
    });
  }
}

function isModuleFile(name) {
  return MODULE_NAMES.indexOf(String(name || '').toLowerCase()) >= 0;
}

function hasSourceScript(dir) {
  var dirs = [dir, joinPath(dir, 'resources'), joinPath(dir, 'sources')];
  for (var d = 0; d < dirs.length; d++) {
    var files = [];
    try { files = utils.Glob(dirs[d] + '\\*.js') || []; } catch (e) { files = []; }
    for (var i = 0; i < files.length; i++) {
      if (!isModuleFile(String(files[i]).replace(/^.*[\\\/]/, ''))) return true;
    }
  }
  return false;
}

function sourcesDirFor(dir) {
  return dir ? joinPath(dir, 'resources') : '';
}

function detectModuleDir() {
  var fallback = '';
  for (var i = 0; i < MODULE_DIRS.length; i++) {
    var d = MODULE_DIRS[i];
    var ok = false;
    try { ok = utils.FileExists(d + '\\crypto.js'); } catch (e) {}
    if (!ok) continue;
    if (hasSourceScript(d)) return d;
    if (!fallback) fallback = d;
  }
  return fallback;
}

function loadModule(name) {
  try {
    include(name, { always_evaluate: true });
    return '';
  } catch (e) {
  }

  for (var i = 0; i < MODULE_DIRS.length; i++) {
    var p = MODULE_DIRS[i] + '\\' + name;
    var exists = false;
    try { exists = utils.FileExists(p); } catch (e) {}
    if (!exists) continue;
    try {
      include(p, { always_evaluate: true });
      return MODULE_DIRS[i];
    } catch (e2) {
      throw new Error('加载模块失败 ' + p + '：' + ((e2 && e2.message) || e2));
    }
  }

  throw new Error('找不到模块 ' + name +
    '（已尝试默认路径与：' + (MODULE_DIRS.join('；') || '无') +
    '）。请把脚本放在 JSplitter\\net 下，或在面板属性 lx.moduleDir 指定目录。');
}

collectModuleDirs();
var moduleDir = '';
['crypto.js', 'lx.js', 'providers.js'].forEach(function (name) {
  var d = loadModule(name);
  if (!moduleDir && d) moduleDir = d;
});

var tagWriterDir = '';
try {
  tagWriterDir = loadModule('tagwriter.js');
} catch (eTag) {
  try { console.log('[LX] tagwriter.js 未加载，封面嵌入退化为兜底路径：' + ((eTag && eTag.message) || eTag)); } catch (eL) {}
}
if (!moduleDir && tagWriterDir) moduleDir = tagWriterDir;

/* 苹果标签源可选：没这个文件时面板照常跑，只是设置页里那一块变成灰的 */
var appleSrcDir = '';
try {
  appleSrcDir = loadModule('apple-tags.js');
} catch (eApple) {
  try { console.log('[LX] apple-tags.js 未加载，苹果标签源不可用：' + ((eApple && eApple.message) || eApple)); } catch (eA) {}
}
if (!moduleDir && appleSrcDir) moduleDir = appleSrcDir;

var NM = window.NM;
if (!NM) {
  throw new Error('模块已加载但 NM 未初始化（检查 crypto.js / lx.js / providers.js 是否完整）');
}

if (!moduleDir) moduleDir = detectModuleDir();
if (moduleDir) {
  try { setP('lx.moduleDir', moduleDir); } catch (e) {}
  NM.moduleDir = moduleDir;
}

var PAD = 10;
var HEAD_H = 62;
var FOOT_H = 24;
var ROW_H = 44;
var ROW_H_ONE = 30;
var BOARD_W = 130;           /* 左栏默认宽度，可拖拽，实际值存在 lx.sideW */
var BOARD_ROW_H = 27;
var SIDE_RAIL_W = 26;
var RIGHT_W = 260;            /* 右侧播放列表栏展开宽度 */
var RIGHT_ROW_H = 40;               /* 双行行高：歌名/时长 + 歌手/专辑（跟随字号 + lx.rightRowGap） */
var RIGHT_GAP_MIN = -8;
var RIGHT_GAP_MAX = 36;
var rightRowGapCache = null;

function rightRowGap() {
  if (rightRowGapCache === null || rightRowGapCache === undefined) {
    var v = parseInt(getP('lx.rightRowGap', 0), 10);
    if (!isFinite(v)) v = 0;
    rightRowGapCache = clamp(v, RIGHT_GAP_MIN, RIGHT_GAP_MAX);
  }
  return rightRowGapCache;
}

function rightRowBase() {
  return Math.max(36, Math.round((FONT_BASE || 12) * 3.25));
}

/* 两行文本的最小容身高度：再紧就裁字 */
function rightRowMinH() {
  var lineH = Math.max(14, Math.min(24, Math.round((FONT_BASE || 12) * 1.35)));
  return lineH * 2 + 4;
}

function rightRowHeight() {
  return Math.max(rightRowMinH(), rightRowBase() + rightRowGap());
}
var RIGHT_HEAD_H = 26;        /* 栏标题区高度，和左栏一致 */
var RIGHT_MIN_W = 700;        /* 窗口窄于这个就不显示右栏 */
/* 两个面板专用播放列表：
   - 洛雪缓存音乐：本地缓存文件（边下边播 / 下完再播 / 已缓存直接播）
   - 洛雪试听音乐：在线流播的单曲直链（走桥 /lx/play 或面板 txResolve）
   两者分开存，右侧两个视图分别显示它们。 */
var PLAYLIST_NAME = '洛雪缓存音乐';
var PLAYLIST_TRY = '洛雪试听音乐';
var PLAYLIST_OLD = '洛雪音源';           /* 老名字，启动时迁移一次 */
var TRY_LIST_MAX = 100;                  /* 试听列表上限：超了删最旧的 */

var TAB_DEFS = [
  { key: 'board', label: '排行榜' },
  { key: 'search', label: '搜索' },
  { key: 'playlist', label: '歌单' },
  { key: 'podcast', label: '播客' },
  { key: 'artist', label: '歌手' }
];
var TAB_GAP = 6;

function hdRow1H() { return Math.max(26, FONT_BASE + 8); }
function hdRow2H() { return clamp(FONT_BASE + 10, 22, 28); }
function brandW() { return Math.max(58, FONT_BASE * 4 + 12); }

function tabsX() { return 12 + brandW() + 12; }

function headGrid() {
  var gap = W >= 400 ? TAB_GAP : 4;
  var right = Math.min(W - PAD, bioRect().x - 12);
  var avail = Math.max(0, right - tabsX());
  var cw = Math.floor((avail - gap * (TAB_DEFS.length - 1)) / TAB_DEFS.length);
  cw = Math.max(34, Math.min(54, cw));
  return { x: tabsX(), w: cw, gap: gap };
}

function tabRect(i) {
  var g = headGrid();
  return { x: g.x + i * (g.w + g.gap), y: 8, w: g.w, h: hdRow1H() };
}

function tabsEnd() {
  var r = tabRect(TAB_DEFS.length - 1);
  return r.x + r.w;
}

function clampTab(n) {
  n = parseInt(n, 10);
  if (!(n >= 0)) n = 0;
  return n > TAB_DEFS.length - 1 ? TAB_DEFS.length - 1 : n;
}

function isBrowseTab() {
  return tab >= 2;
}

var rowLinesCache = 0;

function rowLines() {
  if (!rowLinesCache) {
    rowLinesCache = Number(getP('lx.rowLines', 2)) === 1 ? 1 : 2;
  }
  return rowLinesCache;
}

var ROW_GAP_MIN = -12;
var ROW_GAP_MAX = 36;
var rowGapCache = null;

function rowGap() {
  if (rowGapCache === null) {
    var v = parseInt(getP('lx.rowGap', 0), 10);
    if (isNaN(v)) v = 0;
    rowGapCache = clamp(v, ROW_GAP_MIN, ROW_GAP_MAX);
  }
  return rowGapCache;
}

function boardRowH() {
  return Math.max(18, BOARD_ROW_H + rowGap());
}

function rowH() {
  var f = FONT_BASE || 12;
  var base = rowLines() === 1 ? Math.max(ROW_H_ONE, Math.round(f * 2.3))
                              : Math.max(ROW_H, trackLineH1() + trackLineH2() + 6);
  return Math.max(18, base + rowGap());
}

function toggleRowLines() {
  var next = rowLines() === 1 ? 2 : 1;
  rowLinesCache = 0;
  setProp('lx.rowLines', next);
  trackScroll = 0;
  clampScroll();
  setStatus('曲目清单：' + (next === 1 ? '单行显示' : '双行显示'));
  repaint();
}

var multiSel = {};
var multiAnchor = -1;
var multiOwner = null;

function syncMulti() {
  if (multiOwner === tracks) return;
  multiOwner = tracks;
  multiSel = {};
  multiAnchor = -1;
}

function multiCount() {
  syncMulti();
  var n = 0;
  for (var k in multiSel) { if (multiSel[k]) n++; }
  return n;
}

function multiList() {
  var out = [];
  for (var i = 0; i < tracks.length; i++) if (multiSel[i]) out.push(tracks[i]);
  return out;
}

function multiClear(silent) {
  multiSel = {};
  multiAnchor = -1;
  if (!silent) { setStatus('已取消全部勾选'); repaint(); }
}

function multiSelectAll() {
  syncMulti();
  multiSel = {};
  for (var i = 0; i < tracks.length; i++) multiSel[i] = true;
  multiAnchor = tracks.length ? 0 : -1;
  setStatus(tracks.length ? ('已勾选 ' + tracks.length + ' 首，右键可批量加入播放列表 / 下载') : '列表是空的');
  repaint();
}

function checkRect(i) {
  var rh = rowH();
  var cr = trackColRect(trackColOf(i));
  var ry = L.track.y + (trackRowOf(i) - trackScroll) * rh;
  return { x: cr.x + 9, y: ry + Math.round((rh - 12) / 2), w: 12, h: 12 };
}

function checkAt(x, y) {
  var i = trackAt(x, y);
  if (i < 0) return -1;
  var r = checkRect(i);
  if (x >= r.x - 4 && x <= r.x + r.w + 4 && y >= r.y - 4 && y <= r.y + r.h + 4) return i;
  return -1;
}

function multiToggle(i, range) {
  syncMulti();
  if (i < 0 || i >= tracks.length) return;
  if (range && multiAnchor >= 0 && multiAnchor < tracks.length) {
    var a = Math.min(multiAnchor, i), b = Math.max(multiAnchor, i);
    var want = !multiSel[i];
    for (var k = a; k <= b; k++) {
      if (want) multiSel[k] = true;
      else delete multiSel[k];
    }
  } else if (multiSel[i]) {
    delete multiSel[i];
  } else {
    multiSel[i] = true;
  }
  multiAnchor = i;
  var n = multiCount();
  setStatus(n ? ('已勾选 ' + n + ' 首，右键可批量加入播放列表 / 下载') : '已取消勾选');
  repaint();
}

var BATCH_PARALLEL = 2;
var BATCH_ITEM_TIMEOUT = 45000;

function addManyToPlaylist(list, opts) {
  list = (list || []).slice();
  if (!list.length) { setStatus('没有勾选曲目'); return; }
  opts = opts || {};
  var pname = opts.playlistName || PLAYLIST_NAME;

  var total = list.length;
  var batch = ++batchSeq;
  var next = 0, running = 0, okCount = 0, fails = [];
  var finished = false;

  setStatus('正在加入「' + pname + '」：0/' + total + ' …');
  pump();

  function progress() {
    var done = okCount + fails.length;
    setStatus('正在加入「' + pname + '」：' + done + '/' + total +
      (fails.length ? '（失败 ' + fails.length + '）' : '') + ' …');
    repaint();
  }

  function pump() {
    while (running < BATCH_PARALLEL && next < total) start(list[next], next++);
    if (!running && next >= total) done();
  }

  function start(track, pos) {
    running++;
    var settled = false;
    var timer = setTimeout(function () { settle(false, '超时（' + Math.round(BATCH_ITEM_TIMEOUT / 1000) + 's）'); }, BATCH_ITEM_TIMEOUT);

    function settle(ok, err) {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      running--;
      if (ok) okCount++;
      else {
        fails.push((track.title || '未知曲目') + '：' + (err || '失败'));
        NM.lx.pushLog('warn', '入列失败（' + (pos + 1) + '/' + total + '）' + (track.title || '') + '：' + (err || ''));
      }
      if (batch !== batchSeq) return;
      progress();
      pump();
    }

    try {
      /* 「播放全部」：第 1 首按普通播放走（链一取到就开播），其余并发入列 */
      if (opts.autoplay && pos === 0) {
        playTrack(track, false, { silent: true, batch: batch, playlistName: pname, onDone: settle });
      } else {
        playTrack(track, true, { silent: true, batch: batch, playlistName: pname, onDone: settle });
      }
    } catch (e) {
      settle(false, (e && e.message) || '异常');
    }
  }

  function done() {
    if (finished) return;
    finished = true;
    if (batch !== batchSeq) return;
    multiClear(true);
    if (!fails.length) {
      setStatus('已加入「' + pname + '」：' + okCount + ' 首');
    } else {
      setLastProblem('批量加入完成：成功 ' + okCount + ' 首，失败 ' + fails.length + ' 首\n' +
        fails.map(function (s, i) { return (i + 1) + '. ' + s; }).join('\n'));
      setStatus('已加入 ' + okCount + ' 首，' + fails.length + ' 首失败（点状态栏看原因）', true);
    }
    repaint();
  }
}


var DT_SINGLELINE = 0x20;
var DT_NOPREFIX = 0x800;
var DT_END_ELLIPSIS = 0x8000;
var DT_VCENTER = 0x4;
var DT_CENTER = 0x1;
var DT_RIGHT = 0x2;
var DT_CALCRECT = 0x400;

var FLAG_LEFT = DT_SINGLELINE | DT_NOPREFIX | DT_END_ELLIPSIS | DT_VCENTER;
var FLAG_CENTER = DT_SINGLELINE | DT_NOPREFIX | DT_END_ELLIPSIS | DT_VCENTER | DT_CENTER;
var FLAG_RIGHT = DT_SINGLELINE | DT_NOPREFIX | DT_END_ELLIPSIS | DT_VCENTER | DT_RIGHT;

var MF_STRING = 0x00000000;
var MF_GRAYED = 0x00000001;
var MF_CHECKED = 0x00000008;

var PALETTE = {
  dark: {
    bg: 0xFF0B0E14,
    panel: 0xFF11151D,
    panel2: 0xFF171D27,
    hover: 0xFF1E2633,
    sel: 0xFF14303A,
    line: 0xFF232A36,
    text: 0xFFC8C8C8,
    dim: 0xFF8A96A8,
    accent: 0xFF4CD6FF,
    accentDim: 0xFF163642,
    warn: 0xFFFFB86B,
    err: 0xFFFF7B8A,
    btn: 0xFF1B2230,
    btnHot: 0xFF244052,
    scroll: 0xFFFFFFFF
  },
  light: {
    bg: 0xFFF2F4F8,
    panel: 0xFFFDFEFF,
    panel2: 0xFFE8EDF5,
    hover: 0xFFE2E9F3,
    sel: 0xFFD3EBF7,
    line: 0xFFD3DBE6,
    text: 0xFF1B2028,
    dim: 0xFF66707F,
    accent: 0xFF0E7BA6,
    accentDim: 0xFFCBE7F3,
    warn: 0xFFA96300,
    err: 0xFFC0392B,
    btn: 0xFFEDF1F7,
    btnHot: 0xFFD8E7F2,
    scroll: 0xFF000000
  }
};

var THEME = '';
var C = {};

/* 0xAARRGGBB */
function A(colour, alpha) {
  alpha = clamp(Math.round(alpha), 0, 255);
  return ((alpha << 24) | (colour & 0x00FFFFFF)) >>> 0;
}

var F = {};

var W = 0;
var H = 0;
var L = {};

var tab = clampTab(getP('lx.tab', 0));
var hidePlatformRow = !!Number(getP('lx.hidePlatformRow', 0) || 0);
/* 底部渐隐带：默认开；参数与 Eole 其它列表面板一致（深色 70/50，浅色 10/30） */
var fadeBottom = !!Number(getP('lx.fadeBottom', 1) || 0);
var fixedPlatform = String(getP('lx.fixedPlatform', 'wy') || 'wy');

function platformKnown(p) {
  var order = (NM && NM.providers && NM.providers.order) || [];
  var i;
  for (i = 0; i < order.length; i++) if (order[i] === p) return p;
  for (i = 0; i < order.length; i++) if (order[i] === 'wy') return 'wy';
  return order[0] || p;
}

var platform = platformKnown(hidePlatformRow
  ? fixedPlatform
  : String(getP('lx.platform', 'tx') || 'tx'));
fixedPlatform = platformKnown(fixedPlatform);
var qualityAll = String(getP('lx.quality', '320k') || '320k');
var qualityHidden = String(getP('lx.qualityHidden', '') || '');
var quality = qualityEff();

function qualityEff() {
  return (hidePlatformRow && qualityHidden) ? qualityHidden : qualityAll;
}

function syncQuality() {
  quality = qualityEff();
  return quality;
}

function qualityName(q) {
  return QUALITY_LABEL[q] || q || '自动';
}

var searchKeyword = '';

var editKind = '';
var editText = '';
var editPos = 0;
var editAll = false;
var editBlinkOn = true;
var editBlinkTimer = 0;
var setEditRow = null;
var boards = [];
var boardIndex = 0;
var tracks = [];
var trackTitle = '';
var viewMode = 'board';
var trackScroll = 0;
var boardScroll = 0;
var selected = -1;
var hoverRow = -1;
var hoverKind = '';
var hoverBtn = '';
var mouseX = 0;

var sideCollapsed = !!Number(getP('lx.sideCollapsed', 0));
var sideTogHot = false;
var hbtnHot = false;
var rightCollapsed = !!Number(getP('lx.rightCollapsed', 1));
/* 两栏宽度都可以拖，值分别存 lx.sideW / lx.rightW */
var sideWUser = Math.max(100, Number(getP('lx.sideW', BOARD_W)) || BOARD_W);
var rightWUser = Math.max(160, Number(getP('lx.rightW', RIGHT_W)) || RIGHT_W);
var colDrag = null;          /* { side:'left'|'right', x0, w0 } */
var colHotEdge = '';         /* 鼠标停在哪个边缘上，用来改光标 */
var rightTogHot = false;
var rightScroll = 0;
var rightHoverRow = -1;
var rightSel = -1;
var mouseY = 0;
var cursorHand = false;
var busy = false;
var status = '正在加载音源脚本…';
var lastProblem = '';
var footHot = false;
function setLastProblem(text) {
  lastProblem = String(text == null ? '' : text);
}
var reqSeq = 0;
var playSeq = 0;
var batchSeq = 0;

function tokenAlive(t) {
  if (t == null) return true;
  if (typeof t === 'number') return t === playSeq;
  if (t.kind === 'batch') return t.id === batchSeq;
  return t.id === playSeq;
}

function finishOnce(opts, ok, err) {
  if (!opts || typeof opts.onDone !== 'function') return;
  if (opts.__done) return;
  opts.__done = true;
  try { opts.onDone(!!ok, err ? String(err) : ''); } catch (e) {}
}

var lastTrack = null;

var collMode = 'top';
var collKeyword = '';
var collItems = [];
var collIndex = -1;
var collScroll = 0;
var collLoading = false;
var collTopCache = {};
var COLL_TOP_TTL = 10 * 60 * 1000;

var HOT_BOARDS = {
  tx: [{ id: '26', name: 'QQ音乐热歌榜' }, { id: '27', name: 'QQ音乐新歌榜' }, { id: '62', name: 'QQ音乐飙升榜' }],
  wy: [{ id: '3778678', name: '网易云热歌榜' }, { id: '3779629', name: '网易云新歌榜' }, { id: '19723756', name: '网易云飙升榜' }],
  kw: [{ id: '16', name: '酷我热歌榜' }, { id: '17', name: '酷我新歌榜' }, { id: '93', name: '酷我飙升榜' }],
  kg: [{ id: '8888', name: '酷狗TOP500' }, { id: '6666', name: '酷狗飙升榜' }, { id: '52144', name: '酷狗抖音热歌榜' }],
  mg: [{ id: '27186466', name: '咪咕尖叫热歌榜' }, { id: '27553319', name: '咪咕尖叫新歌榜' }, { id: '27553408', name: '咪咕尖叫原创榜' }]
};
var hotBoardIndex = parseInt(getP('lx.hotBoard', 0), 10);
var hotTracks = [];
var hotPlatform = '';
var hotAt = 0;
var hotLoading = false;
var hotMode = false;
var HOT_TTL = 10 * 60 * 1000;

var collKeywordMem = {};

function collKeywordOf(kind) {
  return String(collKeywordMem[kind] || '');
}

function setCollKeywordOf(kind, kw) {
  collKeywordMem[kind] = String(kw || '');
}

var overlay = '';          /* '' | 'comments' | 'bio' */
var overlaySrc = '';       /* 源切换：''=默认链 | 'wy' | 'tx'(评论) | 'apple'(简介)，浮层打开后手动切换仅本次生效 */
var overlayName = '';
var overlaySubject = '';
var overlayHot = '';
var overlayItems = null;
var overlayText = '';
var overlayCols = [];
var overlayWrapKey = '';
var overlayScroll = 0;
var overlayLoading = false;
var overlayError = '';
var overlayCommentsKey = '';
var overlayBioName = '';
var bioViewToken = 0;

var BIO_PAGE = 15;
var bioTracks = [];
var bioTotal = 0;
var bioShow = BIO_PAGE;
var bioSongScroll = 0;
var bioMoreHot = false;
var bioSongSel = -1;
var bioPicPath = '';
var bioPic = null;
var bioPicFor = '';
var bioPicLoading = false;
var bioPicClickTimer = 0;
var bioPicDblAt = 0;
var bioId = 0;
var bioSongsFile = '';
var bioSongsBusy = false;
var bioSongsFull = false;


var QUALITIES = ['auto', '128k', '320k', 'flac', 'flac24bit',
                 'hires', 'atmos', 'atmos_plus', 'master'];
var QUALITY_LABEL = { auto: '自动', '128k': '128K', '320k': '320K', flac: 'FLAC',
                      'flac24bit': 'FLAC 24', hires: 'Hi-Res',
                      atmos: '全景声', 'atmos_plus': '全景声+', master: '母带' };

var QUALITY_DESC = {
  auto: '按脚本能力挑最高的',
  '128k': '低码率 mp3',
  '320k': '高码率 mp3',
  flac: '16bit 无损',
  'flac24bit': '24bit 无损',
  hires: '24bit 以上高解析',
  atmos: '杜比空间音频',
  'atmos_plus': '杜比全景声增强',
  master: '平台最高规格'
};

function qualityHint(q) {
  return QUALITY_DESC[q] || '';
}

var UI_S = 1;
var UI_AUTO = 1;

function quantUiScale(v) {
  var steps = [1, 1.1, 1.25, 1.3, 1.5, 1.6, 1.75, 2, 2.25, 2.5, 2.75, 3];
  var best = 1, d = 1e9;
  for (var i = 0; i < steps.length; i++) {
    var dd = Math.abs(v - steps[i]);
    if (dd < d) { d = dd; best = steps[i]; }
  }
  return best;
}

function detectUiScale() {
  var s = 0;

  try {
    var d = window.DlgFont;
    var n = d ? Number(d.Size) : 0;
    if (n >= 12 && n <= 48) s = Math.max(s, n / 12);
    else if (n >= 8 && n < 12) s = Math.max(s, n / 9);
  } catch (e) {}

  try {
    var v = Number(utils.GetSystemMetrics(2));
    if (v >= 10 && v <= 80) s = Math.max(s, v / 17);
  } catch (e) {}

  try {
    var ic = Number(utils.GetSystemMetrics(49));
    if (ic >= 10 && ic <= 96) s = Math.max(s, ic / 16);
  } catch (e) {}

  if (!(s > 0.5)) s = 1;
  return quantUiScale(clamp(s, 1, 3));
}

function uiScaleProp() {
  var v = String(getP('lx.uiScale', 'auto') || 'auto').toLowerCase();
  if (v === 'auto') return 'auto';
  var n = parseFloat(v);
  if (!(n >= 80 && n <= 300)) return 'auto';
  return String(Math.round(n));
}

function uiScale() {
  var p = uiScaleProp();
  if (p === 'auto') return detectUiScale();
  return clamp(parseInt(p, 10) / 100, 0.8, 3);
}

var FONT_BASE = 12;
var FONT_MIN = 9;
var FONT_MAX = 18;
var FONT_DEF = 12;

function fbDlgFont() {
  var size = 0, name = '';
  try {
    var o = window.DlgFont;
    if (o) {
      size = Number(o.Size) || 0;
      try { name = String(o.Name || o.Face || o.Family || ''); } catch (e2) { name = ''; }
    }
  } catch (e) {}
  if (size >= 8 && size < 12) size = size * 96 / 72;
  if (!(size >= 8 && size <= 60)) size = 0;
  return { size: Math.round(size), name: name };
}

function fbFontName() {
  var n = fbDlgFont().name;
  return (n && n.length >= 2 && n.length <= 64) ? n : 'Microsoft YaHei UI';
}

/* 字体样式：def = 微软雅黑 UI（主题内置）；dui = 跟随 foobar2000 界面字体；
   custom = 用户填的字体族（无效时回退跟随 DUI）。默认 dui 与历史行为一致。 */
function fontSrcMode() {
  var v = '';
  try { v = String(getP('lx.fontSrc', '') || '').trim().toLowerCase(); } catch (e) { v = ''; }
  return (v === 'def' || v === 'dui' || v === 'custom') ? v : 'dui';
}

function fontSrcName(m) {
  return m === 'def' ? '默认' : m === 'custom' ? '自定义' : '跟随DUI';
}

function customFontName() {
  var n = '';
  try { n = String(getP('lx.fontCustom', '') || '').trim(); } catch (e) { n = ''; }
  return (n.length >= 2 && n.length <= 64) ? n : '';
}

function uiFontName() {
  var m = fontSrcMode();
  if (m === 'def') return 'Microsoft YaHei UI';
  if (m === 'custom') return customFontName() || fbFontName();
  return fbFontName();
}

function fontSizeProp() {
  /* 字号独立于字体样式三选：默认 12 号，滑杆 / Ctrl + 滚轮手动调整后记忆 */
  var n = parseInt(getP('lx.fontSize', -1), 10);
  if (n >= FONT_MIN && n <= FONT_MAX) return n;
  return FONT_DEF;
}

function fpx(v) {
  return Math.max(6, Math.round(v * UI_S));
}

function trackLineH1() { return Math.round(FONT_BASE * 1.7); }
function trackLineH2() { return Math.round(FONT_BASE * 1.4); }

function overlayLineH() { return Math.max(14, Math.round(FONT_BASE * 1.6)); }

function refreshUiScale() {
  var s = uiScale(), old = UI_S;
  UI_S = s;
  var f = fontSizeProp();
  UI_AUTO = detectUiScale();
  if (Math.abs(s - old) < 0.005 && f === FONT_BASE) { UI_S = old; return false; }
  FONT_BASE = f;
  initTheme();
  return true;
}
function scaledGraphics(g) {
  var s = UI_S;
  if (!g) return g;
  if (Math.abs(s - 1) < 0.005) return g;

  function X(v) {
    v = Number(v);
    if (!isFinite(v)) return 0;
    return v * s;
  }
  function LW(v) {
    var w = X(v == null ? 1 : v);
    return w < 1 ? 1 : w;
  }

  var p = {
    FillSolidRect: function (x, y, w, h, c) {
      return g.FillSolidRect(X(x), X(y), X(w), X(h), c);
    },
    /* 代理最后那段 for-in 会把没列出的方法原样转发（参数不缩放），
       渐变位置就会跟着 UI 缩放跑偏，这里显式补一个。 */
    FillGradRect: function (x, y, w, h, ang, c1, c2, gamma) {
      return g.FillGradRect(X(x), X(y), X(w), X(h), ang, c1, c2, gamma);
    },
    DrawRect: function (x, y, w, h, lw, c) {
      return g.DrawRect(X(x), X(y), X(w), X(h), LW(lw), c);
    },
    DrawLine: function (x1, y1, x2, y2, lw, c) {
      return g.DrawLine(X(x1), X(y1), X(x2), X(y2), LW(lw), c);
    },
    GdiDrawText: function (t, f, c, x, y, w, h, fl) {
      var r = g.GdiDrawText(t, f, c, X(x), X(y), X(w), X(h), fl);
      if (r && typeof r.length === 'number' && r.length >= 4) {
        return [r[0] / s, r[1] / s, r[2] / s, r[3] / s];
      }
      return r;
    },
    GdiDrawBitmap: function (img, dx, dy, dw, dh, sx, sy, sw, sh) {
      return g.GdiDrawBitmap(img, X(dx), X(dy), X(dw), X(dh), sx, sy, sw, sh);
    },
    DrawImage: function (img, dx, dy, dw, dh, sx, sy, sw, sh, ang, a) {
      return g.DrawImage(img, X(dx), X(dy), X(dw), X(dh), sx, sy, sw, sh, ang, a);
    },
    CalcTextWidth: function (t, f) {
      return g.CalcTextWidth(t, f) / s;
    },
    CalcTextHeight: function (t, f) {
      return g.CalcTextHeight(t, f) / s;
    },
    SetTextRenderingHint: function (v) { return g.SetTextRenderingHint(v); },
    SetSmoothingMode: function (v) { return g.SetSmoothingMode(v); },
    SetInterpolationMode: function (v) { return g.SetInterpolationMode(v); },
    SetTextContrast: function (v) { return g.SetTextContrast(v); }
  };

  try {
    for (var k in g) {
      if (p[k]) continue;
      var v = g[k];
      if (typeof v === 'function') p[k] = (function (fn) {
        return function () { return fn.apply(g, arguments); };
      })(v);
      else p[k] = v;
    }
  } catch (e) {}

  return p;
}

/* 浮层按钮：关闭用系统 Segoe Fluent Icons 的 ChromeClose（E8BB）；
   简介 / 评论源切换改用文字（网易云 / 腾讯 / 苹果），不再依赖 RemixIcon 字体 */
var IC_CLOSE = '\uE8BB';

function initTheme() {
  var name = uiFontName();
  var px = fpx(FONT_BASE);

  ['head', 'hdrB', 'normal', 'small', 'tiny', 'hdr', 'mdl2', 'rowSub', 'rx'].forEach(function (k) {
    disposeObj(F[k]);
    F[k] = null;
  });

  function mk(face, bold) {
    var w = bold ? 1 : 0;
    try { return gdi.Font(face, px, w); }
    catch (e) { return gdi.Font('Segoe UI', px, w); }
  }

  F.head = mk(name, true);
  F.hdrB = mk(name, true);
  F.normal = mk(name, false);
  F.small = mk(name, false);
  F.tiny = mk(name, false);
  F.hdr = mk(name, false);

  /* 顶栏播放控制按钮用的符号字体（Win11 自带 Fluent Icons，码点与 MDL2 兼容） */
  try { F.mdl2 = gdi.Font('Segoe Fluent Icons', Math.max(10, Math.round((FONT_BASE || 12) * 1.25)), 0); }
  catch (eM) { F.mdl2 = F.hdr; }

  /* 双行列表的第二行 / 时长比标题小一档即可。 */
  try { F.rowSub = gdi.Font(name, Math.max(9, px - 1), 0); }
  catch (eRS) { F.rowSub = F.small; }

  /* 双行列表跟着字体大小走：12px 约 39，18px 约 59；再叠加 lx.rightRowGap。 */
  RIGHT_ROW_H = rightRowHeight();
  HEAD_H = headHeight();
}

function clamp(v, lo, hi) {
  return v < lo ? lo : (v > hi ? hi : v);
}

var ColorTypeCUI = {
  text: 0, selection_text: 1, inactive_selection_text: 2,
  background: 3, selection_background: 4,
  inactive_selection_background: 5, active_item_frame: 6
};
var ColorTypeDUI = { text: 0, background: 1, highlight: 2, selection: 3 };
var COLOR_WINDOW = 5;
function luminanceOf(colour) {
  var r = (colour >> 16) & 0xFF;
  var g = (colour >> 8) & 0xFF;
  var b = colour & 0xFF;
  return (0.299 * r + 0.587 * g + 0.114 * b) / 255;
}

function readColour(getter) {
  if (typeof getter !== 'function') return null;
  try {
    var c = getter();
    if (typeof c === 'number' && isFinite(c) && c !== 0) return c;
  } catch (e) {}
  return null;
}

function uiBackgroundColour() {
  var inst = -1;
  try { inst = Number(window.InstanceType); } catch (e) { inst = -1; }

  var c = null;
  if (inst === 0) {
    c = readColour(function () { return window.GetColourCUI(ColorTypeCUI.background); });
  } else if (inst === 1) {
    c = readColour(function () { return window.GetColourDUI(ColorTypeDUI.background); });
  }
  if (c == null) c = readColour(function () { return window.GetColourCUI(ColorTypeCUI.background); });
  if (c == null) c = readColour(function () { return window.GetColourDUI(ColorTypeDUI.background); });
  if (c == null) c = readColour(function () { return utils.GetSysColour(COLOR_WINDOW); });
  return c;
}

function themeMode() {
  var m = String(getP('lx.theme', 'auto') || 'auto').toLowerCase();
  return (m === 'dark' || m === 'light') ? m : 'auto';
}

function themeLabel(mode) {
  return mode === 'dark' ? '深色' : (mode === 'light' ? '浅色' : '跟随系统');
}

function detectTheme() {
  var mode = themeMode();
  if (mode !== 'auto') return mode;
  /* Eole 的深浅按钮优先于 fb2k 的界面配色 */
  if (eoleTheme === 'dark' || eoleTheme === 'light') return eoleTheme;
  var c = uiBackgroundColour();
  if (c == null) return 'dark';
  return luminanceOf(c) >= 0.5 ? 'light' : 'dark';
}

function mixColour(a, b, t) {
  t = clamp(t, 0, 1);
  var ar = (a >>> 16) & 0xFF, ag = (a >>> 8) & 0xFF, ab = a & 0xFF;
  var br = (b >>> 16) & 0xFF, bg2 = (b >>> 8) & 0xFF, bb = b & 0xFF;
  var r = Math.round(ar + (br - ar) * t);
  var g = Math.round(ag + (bg2 - ag) * t);
  var bl = Math.round(ab + (bb - ab) * t);
  return (0xFF000000 | (r << 16) | (g << 8) | bl) >>> 0;
}

function fbUiColours() {
  var inst = -1;
  try { inst = Number(window.InstanceType); } catch (e) { inst = -1; }
  function dui(t) { return readColour(function () { return window.GetColourDUI(t); }); }
  function cui(t) { return readColour(function () { return window.GetColourCUI(t); }); }

  var bg = null, fg = null, sel = null;
  if (inst === 1) {
    bg = dui(ColorTypeDUI.background);
    fg = dui(ColorTypeDUI.text);
    sel = dui(ColorTypeDUI.selection);
  } else if (inst === 0) {
    bg = cui(ColorTypeCUI.background);
    fg = cui(ColorTypeCUI.text);
    sel = cui(ColorTypeCUI.selection_background);
  }
  if (bg == null) bg = cui(ColorTypeCUI.background);
  if (bg == null) bg = dui(ColorTypeDUI.background);
  if (fg == null) fg = cui(ColorTypeCUI.text);
  if (fg == null) fg = dui(ColorTypeDUI.text);
  if (sel == null) sel = cui(ColorTypeCUI.selection_background);
  if (sel == null) sel = dui(ColorTypeDUI.selection);
  if (bg == null) bg = readColour(function () { return utils.GetSysColour(COLOR_WINDOW); });
  if (bg == null) return null;

  bg = bg & 0xFFFFFF;
  if (fg == null) fg = luminanceOf(bg) >= 0.5 ? 0x1B2028 : 0xE8EEF7;
  return { bg: bg, fg: fg & 0xFFFFFF, sel: sel ? (sel & 0xFFFFFF) : 0 };
}

function paletteFromFb(fbc) {
  var bg = fbc.bg, fg = fbc.fg;
  var light = luminanceOf(bg) >= 0.5;

  var accent = 0;
  if (fbc.sel && Math.abs(luminanceOf(fbc.sel) - luminanceOf(bg)) >= 0.12) accent = fbc.sel;
  if (!accent) accent = light ? 0x0E7BA6 : 0x4CD6FF;

  return {
    bg: (0xFF000000 | bg) >>> 0,
    panel: mixColour(bg, fg, light ? 0.045 : 0.07),
    panel2: mixColour(bg, fg, light ? 0.085 : 0.115),
    hover: mixColour(bg, fg, light ? 0.13 : 0.16),
    sel: mixColour(bg, accent, light ? 0.26 : 0.32),
    line: mixColour(bg, fg, light ? 0.16 : 0.2),
    text: (0xFF000000 | fg) >>> 0,
    dim: mixColour(fg, bg, 0.42),
    accent: (0xFF000000 | accent) >>> 0,
    accentDim: mixColour(bg, accent, 0.28),
    btn: mixColour(bg, fg, light ? 0.06 : 0.09),
    btnHot: mixColour(bg, fg, light ? 0.14 : 0.17),
    scroll: light ? 0xFF000000 : 0xFFFFFFFF
  };
}

var THEME_SIG = '';

var eoleTheme = null;

function fbTextColour() {
  var fbc = fbUiColours();
  if (fbc && typeof fbc.fg === 'number' && fbc.fg > 0) return fbc.fg & 0xFFFFFF;
  return -1;
}

function applyFontColour() {
  var fc = fbTextColour();
  if (fc < 0) return;
  var bg = C.bg & 0xFFFFFF;
  if (Math.abs(luminanceOf(fc) - luminanceOf(bg)) < 0.25) return;
  C.text = (0xFF000000 | fc) >>> 0;
  C.dim = mixColour(fc, bg, 0.35);
}

function applyTheme(force) {
  var t = detectTheme();
  THEME = t;

  var eole = (themeMode() === 'auto' && (eoleTheme === 'dark' || eoleTheme === 'light'));
  var fbc = null;
  var sig;
  if (bgArtEnabled()) {
    sig = 'art|' + t;
  } else {
    fbc = fbUiColours();
    sig = fbc ? ('fb|' + fbc.bg + ',' + fbc.fg + ',' + fbc.sel) : ('own|' + t);
  }
  sig += '|h' + bgHue();
  sig += '|t' + fbTextColour();
  sig += '|e' + (eole ? eoleTheme : '');
  if (!force && sig === THEME_SIG && C.text) return false;
  THEME_SIG = sig;

  var p = PALETTE[t] || PALETTE.dark;
  for (var k in p) { if (p.hasOwnProperty(k)) C[k] = p[k]; }

  if (fbc && !eole) {
    var fp = paletteFromFb(fbc);
    for (var k2 in fp) { if (fp.hasOwnProperty(k2)) C[k2] = fp[k2]; }
  }
  applyHueTint();
  if (!eole) applyFontColour();
  return true;
}

var bgArt = null;
var bgBackdrop = null;
var bgBackdropKey = '';
var bgArtKey = '';

function bgArtEnabled() {
  return String(getP('lx.bgArt', '1')) !== '0';
}

function bgHue() {
  var v = parseInt(getP('lx.bgHue', -1), 10);
  if (!(v >= 0 && v <= 359)) return -1;
  return v;
}

function bgArtAlpha() {
  var v = parseInt(getP('lx.bgArtAlpha', -1), 10);
  if (!(v >= 0)) return -1;
  return clamp(v, 0, 255);
}

function bgVeil() {
  var v = parseInt(getP('lx.bgVeil', -1), 10);
  if (v >= 0) return clamp(v, 0, 100);
  var old = bgArtAlpha();
  if (old >= 0) return clamp(Math.round(100 - old / 255 * 100), 0, 100);
  return 50;
}

function bgBlur() {
  var v = parseInt(getP('lx.bgBlur', 20), 10);
  if (!(v >= 0)) v = 20;
  return clamp(v, 0, 40);
}

function bgLum() {
  var v = parseInt(getP('lx.bgLum', 100), 10);
  if (!(v >= 40)) v = 100;
  return clamp(v, 40, 160);
}

function bgSat() {
  var v = parseInt(getP('lx.bgSat', 50), 10);
  if (!(v >= 0)) v = 50;
  return clamp(v, 0, 100);
}

function bgClear() {
  var v = parseInt(getP('lx.bgClear', -1), 10);
  if (v >= 0) return clamp(v, 0, 100);
  var g = parseInt(getP('lx.bgGlass', -1), 10);
  if (!(g >= 0)) return 0;           // 新面板：内容区不额外压暗
  var glass = 0.35 + clamp(g, 0, 100) / 100 * 0.65;
  return clamp(Math.round((1 - glass) * 100), 0, 100);
}

function bgTint() {
  var v = parseInt(getP('lx.bgTint', 0), 10);
  if (!(v >= 0)) return 0;
  return clamp(v, 0, 30);
}

function hslToRgb(h, s, l) {
  h = ((h % 360) + 360) % 360 / 360;
  var q = l < 0.5 ? l * (1 + s) : l + s - l * s;
  var p = 2 * l - q;
  function f(t) {
    if (t < 0) t += 1;
    if (t > 1) t -= 1;
    if (t < 1 / 6) return p + (q - p) * 6 * t;
    if (t < 1 / 2) return q;
    if (t < 2 / 3) return p + (q - p) * (2 / 3 - t) * 6;
    return p;
  }
  var r = Math.round(f(h + 1 / 3) * 255);
  var g = Math.round(f(h) * 255);
  var b = Math.round(f(h - 1 / 3) * 255);
  return ((r << 16) | (g << 8) | b) >>> 0;
}

function hueBase(hue) {
  return THEME === 'light' ? hslToRgb(hue, 0.30, 0.92) : hslToRgb(hue, 0.45, 0.16);
}

function hueSwatch(hue) {
  return THEME === 'light' ? hslToRgb(hue, 0.42, 0.86) : hslToRgb(hue, 0.50, 0.34);
}

var HUE_BG_KEYS = ['bg', 'panel', 'panel2', 'hover', 'sel', 'line',
                   'btn', 'btnHot', 'accentDim', 'scroll'];
var HUE_FG_KEYS = ['text', 'dim', 'accent', 'warn', 'err'];

function applyHueTint() {
  var hue = bgHue();
  if (hue < 0) return;
  var base = hueBase(hue);
  var i, k, a, c;
  for (i = 0; i < HUE_BG_KEYS.length; i++) {
    k = HUE_BG_KEYS[i];
    if (C[k] == null) continue;
    a = (C[k] >>> 24) & 0xFF;
    c = mixColour(C[k] & 0xFFFFFF, base, 0.5);
    C[k] = A(c, a);
  }
  for (i = 0; i < HUE_FG_KEYS.length; i++) {
    k = HUE_FG_KEYS[i];
    if (C[k] == null) continue;
    a = (C[k] >>> 24) & 0xFF;
    c = mixColour(C[k] & 0xFFFFFF, base, 0.12);
    C[k] = A(c, a);
  }
}

function handleKey(h) {
  if (!h) return '';
  var p = '';
  try { p = h.RawPath || h.Path || h.rawpath || h.path || ''; } catch (e) { p = ''; }
  return String(p || '');
}

function nowPlayingHandle() {
  try { return fb.GetNowPlaying(); } catch (e) { return null; }
}

function imageSize(img) {
  var w = 0, h = 0;
  if (!img) return [0, 0];
  try { w = img.Width || img.width || 0; } catch (e) {}
  try { h = img.Height || img.height || 0; } catch (e) {}
  return [w, h];
}

function backdropKeyOf() {
  return bgArtKey + '@' + W + 'x' + H + '#' + THEME +
         '|b' + bgBlur() + '|h' + bgHue() +
         '|v' + bgVeil() + '|l' + bgLum() + '|s' + bgSat();
}

var artAvg = 0x808080;
function artAverage() {
  var c = -1;
  try {
    var one = bgArt.Resize(1, 1, 2);
    if (one) {
      var px = 0;
      try { px = one.GetPixel(0, 0); } catch (e1) { px = -1; }
      if (!(px >= 0)) {
        try { px = one.GetPixel(0, 0, true); } catch (e2) { px = -1; }
      }
      if (px >= 0) c = px & 0xFFFFFF;
    }
  } catch (e) { c = -1; }
  return c >= 0 ? c : 0x808080;
}

function paintFallbackBg(g, w, h) {
  var hue = bgHue();
  var top, bot;
  if (hue >= 0) {
    top = hslToRgb(hue, THEME === 'light' ? 0.30 : 0.42, THEME === 'light' ? 0.94 : 0.26);
    bot = hslToRgb((hue + 38) % 360, THEME === 'light' ? 0.34 : 0.46, THEME === 'light' ? 0.86 : 0.13);
  } else {
    top = THEME === 'light' ? 0xE8ECF4 : 0x1B2536;
    bot = THEME === 'light' ? 0xD2DAE8 : 0x0A0F19;
  }
  var steps = Math.max(8, Math.min(64, Math.round(h / 6)));
  for (var i = 0; i < steps; i++) {
    var t = steps <= 1 ? 0 : i / (steps - 1);
    var y0 = Math.round(h * i / steps);
    var y1 = Math.round(h * (i + 1) / steps);
    var c = mixColour(top, bot, t);
    g.FillSolidRect(0, y0, w, Math.max(1, y1 - y0), A(c, 255));
  }
}

function buildBackdrop() {
  if (!bgArtEnabled() || W <= 0 || H <= 0) { dropBackdrop(); return; }

  var bmp = null, small = null, cover = null;
  try {
    bmp = gdi.CreateImage(W, H);
    if (!bmp) return;
    var g = bmp.GetGraphics();

    if (bgArt) {
      var size = imageSize(bgArt);
      var iw = size[0], ih = size[1];
      if (iw && ih) {
        var sc = 192 / Math.max(iw, ih);
        var bw = Math.max(16, Math.round(iw * sc));
        var bh = Math.max(16, Math.round(ih * sc));
        small = bgArt.Resize(bw, bh, 2);
        if (small) {
          var blur = bgBlur();
          if (blur > 0) {
            try { small.StackBlur(clamp(blur, 1, 40)); } catch (eB) {}
          }
          cover = small.Resize(W, H, 2);
        }
        artAvg = artAverage();
      }
    }

    if (cover) {
      g.FillSolidRect(0, 0, W, H, A(artAvg, 255));
      var satA = Math.round(bgSat() / 100 * 255);
      if (satA > 0) g.DrawImage(cover, 0, 0, W, H, 0, 0, W, H, 0, satA);

      var lum = bgLum();
      if (lum < 100) {
        g.FillSolidRect(0, 0, W, H, A(0x000000, Math.round((100 - lum) / 100 * 210)));
      } else if (lum > 100) {
        g.FillSolidRect(0, 0, W, H, A(0xFFFFFF, Math.round((lum - 100) / 60 * 210)));
      }
    } else {
      paintFallbackBg(g, W, H);
    }

    var veil = bgVeil();
    if (veil > 0) {
      g.FillSolidRect(0, 0, W, H, A(C.bg, Math.round(clamp(veil, 0, 100) / 100 * 238)));
    }
    bmp.ReleaseGraphics(g);

    var prevBmp = bgBackdrop;
    bgBackdrop = bmp;
    bgBackdropKey = backdropKeyOf();
    bmp = null;
    disposeObj(prevBmp);
  } catch (e) {
    try { console.log('[LX-UI] 生成背景失败：' + ((e && e.message) || e)); } catch (e2) {}
  } finally {
    disposeObj(small);
    disposeObj(cover);
    disposeObj(bmp);
  }
}

function disposeObj(o) {
  try { if (o && typeof o.Dispose === 'function') o.Dispose(); } catch (e) {}
}

var bgFxTimer = 0;

function queueBackdrop(ms) {
  if (bgFxTimer) return;
  bgFxTimer = setTimeout(function () {
    bgFxTimer = 0;
    buildBackdrop();
    repaint();
  }, ms == null ? 90 : ms);
}

function flushBackdrop() {
  if (bgFxTimer) {
    try { clearTimeout(bgFxTimer); } catch (e) {}
    bgFxTimer = 0;
  }
  buildBackdrop();
  repaint();
}

function dropBackdrop() {
  var prev = bgBackdrop;
  bgBackdrop = null;
  bgBackdropKey = '';
  disposeObj(prev);
}

function ensureBackdrop() {
  if (!bgArtEnabled()) return;
  if (bgFxTimer) return;
  if (bgBackdropKey !== backdropKeyOf()) buildBackdrop();
}

function refreshBackground(force) {
  if (!bgArtEnabled()) {
    var oldArt = bgArt;
    bgArt = null; bgArtKey = '';
    disposeObj(oldArt);
    dropBackdrop();
    return;
  }

  var h = nowPlayingHandle();
  var path = handleKey(h);
  var low = path.toLowerCase();
  var img = null;
  var bgFileKey = '';

  if (coverFile && coverPath && low && low === coverPath && fileReady(coverFile)) {
    img = loadImageFile(coverFile);
  }
  if (!img) img = albumArtOf(h);
  /* 直链没有缓存路径：按当前播放 handle 的地址匹配流播封面，
     不再要求 lastTrack / lxCurrentIsOurs 都命中；右侧列表直接播、队列轮播
     和 Eole 的 lx_play_url 都走这条。 */
  if (!img && h && (pathIsStream(low) || isStreamHandle(h))) {
    var streamCf = '';
    if (LAST_STREAM_COVER && LAST_STREAM_COVER_PATH === low && fileReady(LAST_STREAM_COVER)) {
      streamCf = LAST_STREAM_COVER;
    }
    if (!streamCf && lastTrack && lxCurrentIsOurs(h)) {
      streamCf = coverFileForTrack(lastTrack);
    }
    if (streamCf) {
      img = loadImageFile(streamCf);
      if (img) bgFileKey = streamCf;
    }
  }
  if (!img && coverFile && fileReady(coverFile)) {
    if (inCacheDir(low) || sameTitle(h)) img = loadImageFile(coverFile);
  }

  var key = low + '|' + (img ? (bgFileKey || (coverFile && fileReady(coverFile) ? coverFile : 'tag')) : 'none');
  if (!force && key === bgArtKey) {
    disposeObj(img);
    ensureBackdrop();
    return;
  }

  bgArtKey = key;
  var prevArt = bgArt;
  bgArt = img;
  disposeObj(prevArt);
  buildBackdrop();
  repaint();
}

function sameTitle(h) {
  if (!h || !coverTitle) return false;
  var t = '';
  try { t = fb.TitleFormat('%title%').EvalWithMetadb(h) || ''; } catch (e) { t = ''; }
  return !!t && t === coverTitle;
}

var themeTimer = 0;

function watchTheme() {
  if (!applyTheme(false)) return;
  buildBackdrop();
  setStatus(bgArtEnabled()
    ? ('配色已切换：' + themeLabel(THEME))
    : '配色已跟随 foobar2000');
  repaint();
}

function startThemeWatch() {
  stopThemeWatch();
  themeTimer = setTimeout(function () {
    themeTimer = 0;
    try { watchTheme(); } catch (e) {}
    startThemeWatch();
  }, 1200);
}

function stopThemeWatch() {
  if (!themeTimer) return;
  try { clearTimeout(themeTimer); } catch (e) {}
  themeTimer = 0;
}

var coverUrl = '';
var coverFile = '';
var coverPath = '';
var coverTitle = '';

function coverCacheDir() {
  var dir = '';
  try { dir = cacheDir(); } catch (e) { dir = ''; }
  if (!dir) return '';
  var d = dir + '\\covers';
  try { utils.CreateFolder(d); } catch (e) {}
  return d;
}

function coverHash(url) {
  var s = String(url || '');
  try { if (NM.crypto && NM.crypto.md5) return NM.crypto.md5(s); } catch (e) {}
  var h = 0;
  for (var i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0;
  return 'c' + (h >>> 0).toString(16);
}

function loadImageFile(file) {
  var img = null;
  try { img = gdi.Image(file); } catch (e) { img = null; }
  return img || null;
}

function albumArtOf(handle) {
  if (!handle) return null;
  var img = null;
  try { img = utils.GetAlbumArtV2(handle, 0, false); } catch (e) { img = null; }
  if (!img) { try { img = utils.GetAlbumArtV2(handle, 4, false); } catch (e) {} }
  return img || null;
}

function inCacheDir(path) {
  if (!path) return false;
  var low = String(path).toLowerCase();
  var dirs = [];
  try { if (cacheRoot()) dirs.push(cacheRoot()); } catch (e) {}
  try { dirs = dirs.concat(cacheAllDirs()); } catch (e) { return false; }
  for (var i = 0; i < dirs.length; i++) {
    if (low.indexOf(dirs[i].toLowerCase()) === 0) return true;
  }
  return false;
}

var coverPending = {};

var coverMem = Object.create(null);
var coverMemDirty = false;
var coverMemFile = '';
var coverMemSaveTimer = 0;

function coverCacheFile() {
  if (coverMemFile) return coverMemFile;
  var dir = coverCacheDir();
  coverMemFile = dir ? dir + '\\urls.json' : '';
  return coverMemFile;
}

function coverCacheLoad() {
  if (coverCacheFile() === '') return;
  if (coverMem._loaded) return;
  coverMem._loaded = true;
  try {
    var f = coverCacheFile();
    if (!f || !utils.FileExists(f)) return;
    var j = JSON.parse(String(utils.ReadTextFile(f, 65001) || '{}').replace(/^\uFEFF/, ''));
    if (j && typeof j === 'object') {
      Object.keys(j).forEach(function (k) {
        if (k !== '_loaded' && typeof j[k] === 'string') coverMem[k] = j[k];
      });
    }
  } catch (e) {}
}

function coverCacheSave() {
  coverMemSaveTimer = 0;
  if (!coverMemDirty) return;
  coverMemDirty = false;
  var f = coverCacheFile();
  if (!f) return;
  try {
    var keys = Object.keys(coverMem).filter(function (k) { return k !== '_loaded'; });
    if (keys.length > 500) {
      keys.slice(0, keys.length - 500).forEach(function (k) { delete coverMem[k]; });
    }
    utils.WriteTextFile(f, JSON.stringify(coverMem));
  } catch (e) {}
}

function scheduleCoverCacheSave() {
  coverMemDirty = true;
  if (coverMemSaveTimer) return;
  coverMemSaveTimer = setTimeout(coverCacheSave, 1200);
}

function coverCacheKeyOf(track) {
  if (!track) return '';
  var id = track.songmid || track.hash || track.rid || track.id || '';
  if (!id && !track.title) return '';
  return String(track.source || '') + '|' + id + '|' + String(track.title || '');
}

function trackCoverUrl(track) {
  if (track && track._coverP) return track._coverP;

  var ck = coverCacheKeyOf(track);
  if (ck) {
    coverCacheLoad();
    if (coverMem[ck]) {
      track.pic = coverMem[ck];
      var pk = Promise.resolve(coverMem[ck]);
      track._coverP = pk;
      return pk;
    }
  }

  var p = Promise.resolve('');
  try {
    p = NM.providers.cover(track);
  } catch (e) {
    p = Promise.resolve(String((track && track.pic) || ''));
  }
  p = p.then(function (u) {
    if (u) track.pic = u;
    var out = String((track && track.pic) || '');
    if (out && ck && /^https?:\/\//i.test(out)) {
      coverMem[ck] = out;
      scheduleCoverCacheSave();
    }
    return out;
  }, function () {
    return String((track && track.pic) || '');
  });
  if (track) track._coverP = p;
  return p;
}

function isJpegFile(file) {
  try {
    var b = utils.ReadBinaryFile(file);
    return !!(b && b.length > 3 && b[0] === 0xFF && b[1] === 0xD8 && b[2] === 0xFF);
  } catch (e) {
    return false;
  }
}

function fitCoverWidth(file, target) {
  var img = loadImageFile(file);
  if (!img) return file;

  var w = 0, h = 0, out = null;
  try { w = img.Width; h = img.Height; } catch (e) { w = 0; }

  if (!w || !h) {
    try { img.Dispose(); } catch (e) {}
    return file;
  }

  var needResize = (w !== target);
  var needJpeg = !isJpegFile(file);
  if (!needResize && !needJpeg) {
    try { img.Dispose(); } catch (e) {}
    return file;
  }

  var nh = needResize ? Math.max(1, Math.round(h * target / w)) : h;
  if (needResize) {
    try { out = img.Resize(target, nh, 2); } catch (e) { out = null; }
  }
  var src = out || img;

  var tmp = file + '.fit';
  var ok = false;
  try { src.SaveAs(tmp, 'jpg'); } catch (e) { ok = false; }
  try { ok = !!ok && utils.FileExists(tmp); } catch (e) { ok = false; }

  if (ok) {
    try { utils.RemovePath(file); } catch (e) {}
    try {
      if (!utils.RenamePath(tmp, file)) file = tmp;
    } catch (e) {
      file = tmp;
    }
  } else {
    try { utils.RemovePath(tmp); } catch (e) {}
  }

  if (out) { try { out.Dispose(); } catch (e) {} }
  try { img.Dispose(); } catch (e) {}
  return file;
}

function coverDownload(url, target) {
  url = String(url || '');
  if (!url) return Promise.resolve('');
  var dir = coverCacheDir();
  if (!dir) return Promise.resolve('');

  /* target：目标宽度。默认 600（老封面就是这么存的）；
     苹果 1200px封面传 1200，不然下完先被缩到 600 就白折腾了。 */
  var tw = Number(target) > 0 ? Math.max(120, Math.min(2400, Math.round(target))) : 600;

  var file = dir + '\\' + coverHash(url) + '.jpg';
  if (fileReady(file)) return Promise.resolve(fitCoverWidth(file, tw));
  if (coverPending[url]) return coverPending[url];

  var part = file + '.' + String(Date.now() % 100000) + '.part';
  var p = NM.lx.download(safeUrl(url), part).then(function () {
    var ok = false;
    try { ok = utils.RenamePath(part, file); } catch (e) {}
    if (!ok) {
      try { utils.RemovePath(part); } catch (e2) {}
      return '';
    }
    return fitCoverWidth(file, tw);
  }, function () {
    try { utils.RemovePath(part); } catch (e) {}
    return '';
  });

  coverPending[url] = p;
  p.then(function () { delete coverPending[url]; }, function () { delete coverPending[url]; });
  return p;
}

/* ===========================================================================
 * 封面文本索引（歌手 - 歌名 → 缓存文件）+ 列表预热
 *
 * 列表里是 http 直链，foobar 手上没有内嵌图，只有把图挂到 metadb handle 上
 * 才有封面。原来要等播到那一首才下载、才挂，前面几十条一直是空白。
 *
 * 这里在列表加载/推送完成时做两件事：
 *   ① 按「歌手 - 歌名」把封面下载进 covers\，并写一张 index.json
 *      图片实体仍然是 coverHash(url).jpg 那一份，索引只记哈希，不复制文件
 *   ② 前 20 项立即挂到各自的 handle 上，其余进后台队列，下一张挂一张
 *
 * 时长差超过 3 秒视为同名不同版本（Live/Remix/重录），不认这张图，重新下载。
 * 目录总量超过 100MB 时按最后使用时间淘汰最旧的文件。
 * =========================================================================== */
var CVR_IDX = null;
var CVR_IDX_FILE = '';
var CVR_IDX_TIMER = 0;
var CVR_IDX_DIRTY = false;

var CVR_LIMIT_BYTES = 100 * 1024 * 1024;   /* 封面目录上限 */
var CVR_LIMIT_AT = 0;                      /* 上次限额扫描时间 */
var CVR_WARM_MAX = 500;                    /* 一次最多预热多少首，超出等播放时再下 */
var CVR_MAX = 3;                           /* 并发下载数 */
var CVR_ACTIVE = 0;
var CVR_Q = [];
var CVR_Q_KEYS = Object.create(null);
var CVR_FAIL = Object.create(null);      /* 取图失败的键：10 分钟内不反复重试 */
var CVR_FAIL_MS = 10 * 60 * 1000;
var CVR_ATTACHED = Object.create(null);    /* 已挂过的「路径|文件」 */
var CVR_PATH_TR = Object.create(null);     /* 小写播放地址 → 曲目，供右栏取缩略图 */

var CVR_WARM_LEFT = 0;        /* 本轮前 N 首还有几首没处理完 */
var CVR_ANNOUNCE_TIMER = 0;   /* 兜底通知定时器 */
var CVR_ANNOUNCE_AT = 0;      /* 上次通知时间，5 秒节流 */
var CVR_DONE_ALL = 0;         /* 累计处理数，每 50 首补一次通知 */

/* 告诉 Eole 各面板：封面已就位，把占位行放回待取状态。
   传布尔而不是 handle —— 跨组件传 metadb 对象不可靠。 */
function cvrAnnounce(force) {
  var now = Date.now();
  if (!force && now - CVR_ANNOUNCE_AT < 5000) return;
  CVR_ANNOUNCE_AT = now;

  /* 表由 cvrWriteMap 在每次索引落盘时持续刷新，这里只把路径递过去，
     再喊一声让 Eole 立刻复位一次。真正「逐步出现」靠 Eole 那边轮询文件。 */
  var mf = '';
  try { mf = cvrWriteMap(); } catch (eW) { mf = ''; }
  if (mf) { try { window.NotifyOthers('lx_cover_map_file', mf); } catch (e1) {} }

  try { window.NotifyOthers('lx_cover_warm', true); } catch (e) {}
}

function cvrWarmDone() {
  if (CVR_WARM_LEFT > 0) CVR_WARM_LEFT--;
  if (CVR_WARM_LEFT > 0) return;
  if (CVR_ANNOUNCE_TIMER) { clearTimeout(CVR_ANNOUNCE_TIMER); CVR_ANNOUNCE_TIMER = 0; }
  cvrAnnounce(true);
}

function cvrIndexFile() {
  if (CVR_IDX_FILE) return CVR_IDX_FILE;
  var d = coverCacheDir();
  CVR_IDX_FILE = d ? (d + '\\index.json') : '';
  return CVR_IDX_FILE;
}

/* 归一化：全角转半角、小写、去零宽字符、合并空白。
   故意不去括号 —— 歌名本身常带 (Live) / (Remix)，去掉会误判成同一首。 */
function cvrNorm(s) {
  s = String(s == null ? '' : s);
  if (!s) return '';
  s = s.replace(/[\uFF01-\uFF5E]/g, function (c) {
    return String.fromCharCode(c.charCodeAt(0) - 0xFEE0);
  }).replace(/\u3000/g, ' ');
  s = s.replace(/[\u200B-\u200D\uFEFF]/g, '');
  s = s.toLowerCase();
  s = s.replace(/\s+/g, ' ');
  return s.replace(/^\s+|\s+$/g, '');
}

function cvrKey(track) {
  if (!track) return '';
  var t = cvrNorm(track.title);
  if (!t) return '';
  var a = cvrNorm(track.artist);
  return (a || '未知歌手') + ' - ' + t;
}

var CVR_DIR = '';   /* 缓存目录缓存一份，cvrPathOf 会被查表高频调用 */

function cvrPathOf(hash) {
  if (!hash) return '';
  if (!CVR_DIR) {
    try { CVR_DIR = coverCacheDir(); } catch (e) { CVR_DIR = ''; }
  }
  return CVR_DIR ? (CVR_DIR + '\\' + hash + '.jpg') : '';
}

function cvrIndexLoad() {
  if (CVR_IDX) return CVR_IDX;
  CVR_IDX = { v: 1, m: Object.create(null) };
  var f = cvrIndexFile();
  if (!f) return CVR_IDX;
  try {
    if (!utils.FileExists(f)) return CVR_IDX;
    var j = JSON.parse(String(utils.ReadTextFile(f, 65001) || '{}').replace(/^\uFEFF/, ''));
    if (j && j.m && typeof j.m === 'object') CVR_IDX.m = j.m;
    else if (j && typeof j === 'object') CVR_IDX.m = j;   /* 容错：裸映射表 */
  } catch (e) {
    CVR_IDX = { v: 1, m: Object.create(null) };
  }
  return CVR_IDX;
}

/* 一个「歌手 - 歌名」可能对应多个版本（Live / Remix / 重录），
   索引值统一按数组存，最多留 3 个；老格式的单对象读出来也认。 */
function cvrEntriesOf(e) {
  if (!e) return [];
  if (Object.prototype.toString.call(e) === '[object Array]') return e;
  return e.h ? [e] : [];
}

function cvrLatestT(e) {
  var arr = cvrEntriesOf(e), m = 0;
  for (var i = 0; i < arr.length; i++) {
    var t = Number(arr[i] && arr[i].t) || 0;
    if (t > m) m = t;
  }
  return m;
}

function cvrIndexSave() {
  if (!CVR_IDX_DIRTY) return;
  CVR_IDX_DIRTY = false;
  var f = cvrIndexFile();
  if (!f || !CVR_IDX) return;
  var idx = CVR_IDX;
  var keys = Object.keys(idx.m);
  /* 索引别无限长：超 5000 条按最后使用时间砍掉最旧的 1000 条 */
  if (keys.length > 5000) {
    keys.sort(function (a, b) { return cvrLatestT(idx.m[a]) - cvrLatestT(idx.m[b]); });
    keys.slice(0, 1000).forEach(function (k) { delete idx.m[k]; });
  }
  try { utils.WriteTextFile(f, JSON.stringify(idx)); } catch (e) {}
  /* 索引一变就同步导出地址表，Eole 那边轮询文件，不再等广播 */
  try { cvrWriteMap(); } catch (eW2) {}
}

/* 把「播放地址 → 本地封面文件」导出成 map.json。Eole 轮询这一份，
   每下好一张图这里就会多一条，不依赖任何通知。
   刻意不走 cvrLookup —— 那个会更新 LRU 时间戳并重新标脏，会形成保存死循环。 */
function cvrWriteMap() {
  if (!CVR_DIR || !CVR_IDX) return '';
  var m = {}, n = 0;

  try {
    Object.keys(CVR_PATH_TR).forEach(function (p) {
      if (n >= 800) return;
      var arr = cvrEntriesOf(CVR_IDX.m[cvrKey(CVR_PATH_TR[p])]);
      for (var i = 0; i < arr.length; i++) {
        var e = arr[i];
        if (!e || !e.h) continue;
        var f = cvrPathOf(e.h);
        if (!f || !fileReady(f)) continue;
        m[p] = f;
        n++;
        var km = /\/lx\/play\/([^?]+)/i.exec(p);
        if (km) {
          var k2 = km[1];
          try { k2 = decodeURIComponent(k2).toLowerCase(); } catch (eD) { k2 = k2.toLowerCase(); }
          m['@' + k2] = f;
        }
        break;
      }
    });
  } catch (e) {}

  if (!n) return '';
  var mf = CVR_DIR + '\\map.json';
  var tmp = mf + '.tmp';
  try {
    if (utils.WriteTextFile(tmp, JSON.stringify(m)) === false) return '';
    try { utils.RemovePath(mf); } catch (eR) {}
    if (!utils.RenamePath(tmp, mf)) return '';
    return mf;
  } catch (e2) { return ''; }
}

function cvrIndexDirty() {
  CVR_IDX_DIRTY = true;
  if (CVR_IDX_TIMER) return;
  CVR_IDX_TIMER = setTimeout(function () {
    CVR_IDX_TIMER = 0;
    cvrIndexSave();
  }, 1500);
}

/* 命中返回本地文件路径；文件没了或版本对不上返回 '' */
function cvrLookup(track) {
  var key = cvrKey(track);
  if (!key) return '';
  var idx = cvrIndexLoad();
  var arr = cvrEntriesOf(idx.m[key]);
  if (!arr.length) return '';

  var d2 = Number(track && track.duration) || 0;
  var dead = false, hit = '', hitAt = 0;

  for (var i = 0; i < arr.length; i++) {
    var e = arr[i];
    if (!e || !e.h) { dead = true; continue; }
    var f = cvrPathOf(e.h);
    if (!f || !fileReady(f)) { dead = true; continue; }

    /* 同名不同版本：两边时长都有效且差超过 3 秒就不认这一条 */
    var d1 = Number(e.d) || 0;
    if (d1 > 0 && d2 > 0 && Math.abs(d1 - d2) > 3) continue;

    hit = f; hitAt = i;
    break;
  }

  if (dead) {
    var keep = arr.filter(function (e0) {
      var p0 = (e0 && e0.h) ? cvrPathOf(e0.h) : '';
      return !!(p0 && fileReady(p0));
    });
    if (keep.length) idx.m[key] = keep; else delete idx.m[key];
    cvrIndexDirty();
  }
  if (!hit) return '';

  var now = Date.now();
  var e1 = arr[hitAt];
  if (e1 && now - (Number(e1.t) || 0) > 3600000) {   /* LRU 时间戳一小时更新一次就够 */
    e1.t = now;
    cvrIndexDirty();
  }
  return hit;
}

function cvrRemember(track, url, file) {
  var key = cvrKey(track);
  if (!key || !url || !file) return;
  /* fitCoverWidth 改名失败时会给回 .fit 路径，那种情况不记，免得索引指向临时文件 */
  var hash = coverHash(url);
  var want = (hash + '.jpg').toLowerCase();
  if (baseName(file).toLowerCase() !== want) return;

  var idx = cvrIndexLoad();
  var arr = cvrEntriesOf(idx.m[key]).slice(0);
  var d = Math.max(0, Math.round(Number(track && track.duration) || 0));

  /* 同版本（时长差 3 秒内）就覆盖那一条，否则追加；最多留 3 个版本 */
  var slot = -1;
  for (var i = 0; i < arr.length; i++) {
    var e = arr[i];
    if (!e || !e.h) continue;
    var d1 = Number(e.d) || 0;
    if (e.h === hash || (d1 > 0 && d > 0 && Math.abs(d1 - d) <= 3)) { slot = i; break; }
  }
  var rec = { h: hash, d: d, t: Date.now() };
  if (slot >= 0) arr[slot] = rec; else arr.push(rec);
  if (arr.length > 3) arr = arr.slice(arr.length - 3);

  idx.m[key] = arr;
  cvrIndexDirty();
  cvrEnforceLimit();
}

function cvrAttach(track, handle, file) {
  if (!handle || !file) return;
  var hp = '';
  try { hp = String(handle.Path || ''); } catch (e) { hp = ''; }
  var k = hp ? (hp.toLowerCase() + '|' + String(file).toLowerCase()) : '';
  if (k) {
    if (CVR_ATTACHED[k]) return;
    CVR_ATTACHED[k] = true;
  }
  attachToHandle(handle, file, '列表预挂', true);   /* quiet：只挂 metadb，不广播抢当前封面 */

  /* AttachImage 要过几百毫秒才真正生效：等它落定再清掉这一行的缩略图缓存，
     否则右栏还拿着挂图之前缓存的 null，封面一直不出现 */
  setTimeout(function () {
    try {
      var k2 = handleKey(handle);
      if (k2 && Object.prototype.hasOwnProperty.call(rightCoverCache, k2)) {
        disposeObj(rightCoverCache[k2]);
        delete rightCoverCache[k2];
      }
      try { window.Repaint(); } catch (eR) {}
    } catch (e1) {}
  }, 900);
}

function cvrQueuePush(track, handle, pri) {
  var key = cvrKey(track);
  if (!key) return false;
  if (CVR_Q_KEYS[key]) return false;
  var failAt = Number(CVR_FAIL[key]) || 0;
  if (failAt && Date.now() - failAt < CVR_FAIL_MS) return false;
  CVR_Q_KEYS[key] = true;
  var job = { track: track, handle: handle || null, key: key, warm: !!pri };
  if (pri) CVR_Q.unshift(job); else CVR_Q.push(job);
  return true;
}

function cvrDoOne(job) {
  var tr = job.track;
  var f0 = cvrLookup(tr);
  if (f0) { cvrAttach(tr, job.handle, f0); return Promise.resolve(true); }

  return trackCoverUrl(tr).then(function (url) {
    if (!url) { CVR_FAIL[job.key] = Date.now(); return false; }
    /* 索引是后加的，老缓存里的图没有对应条目：文件已在就直接补一条，不再下载 */
    var f1 = cvrPathOf(coverHash(url));
    if (f1 && fileReady(f1)) {
      try { cvrRemember(tr, url, f1); } catch (eR0) {}
      cvrAttach(tr, job.handle, f1);
      return true;
    }
    return coverDownload(url).then(function (f) {
      if (!f) { CVR_FAIL[job.key] = Date.now(); return false; }
      try { cvrRemember(tr, url, f); } catch (eR) {}
      cvrAttach(tr, job.handle, f);
      return true;
    }, function () { CVR_FAIL[job.key] = Date.now(); return false; });
  }, function () { CVR_FAIL[job.key] = Date.now(); return false; });
}

function cvrPump() {
  while (CVR_ACTIVE < CVR_MAX && CVR_Q.length) {
    (function (job) {
      CVR_ACTIVE++;
      var done = function () {
        CVR_ACTIVE--;
        delete CVR_Q_KEYS[job.key];
        if (job.warm) cvrWarmDone();
        CVR_DONE_ALL++;
        /* 每完成 5 首补发一次，不然前面只挂了 2 张就一直停在那儿 */
        if (CVR_DONE_ALL % 5 === 0) cvrAnnounce(false);
        cvrPump();
      };
      cvrDoOne(job).then(done, done);
    })(CVR_Q.shift());
  }
}

/* 目录超限：按索引里的最后使用时间淘汰，索引里没有的（孤儿文件）最先删 */
function cvrEnforceLimit() {
  var dir = coverCacheDir();
  if (!dir) return;
  var now = Date.now();
  if (now - CVR_LIMIT_AT < 60000) return;    /* 一分钟最多扫一次 */
  CVR_LIMIT_AT = now;

  /* 顺手清掉过期的失败记录，别让这张表无限长 */
  try {
    Object.keys(CVR_FAIL).forEach(function (k) {
      if (now - (Number(CVR_FAIL[k]) || 0) > CVR_FAIL_MS) delete CVR_FAIL[k];
    });
  } catch (eF) {}

  var files = [];
  try { files = utils.Glob(dir + '\\*.jpg') || []; } catch (e) { files = []; }
  if (!files.length) return;

  var total = 0, rows = [];
  for (var i = 0; i < files.length; i++) {
    var sz = 0;
    try { sz = Number(utils.GetFileSize(files[i])) || 0; } catch (e1) { sz = 0; }
    if (!sz) continue;
    total += sz;
    rows.push({ f: files[i], s: sz });
  }
  if (total <= CVR_LIMIT_BYTES) return;

  var idx = cvrIndexLoad();
  var lastOf = Object.create(null);
  Object.keys(idx.m).forEach(function (k) {
    var arr = cvrEntriesOf(idx.m[k]);
    for (var i = 0; i < arr.length; i++) {
      var e = arr[i];
      if (!e || !e.h) continue;
      var fk = (e.h + '.jpg').toLowerCase();
      var t = Number(e.t) || 0;
      if (!lastOf[fk] || t > lastOf[fk]) lastOf[fk] = t;
    }
  });

  rows.sort(function (a, b) {
    var ka = baseName(a.f).toLowerCase(), kb = baseName(b.f).toLowerCase();
    return (lastOf[ka] || 0) - (lastOf[kb] || 0);
  });

  var over = total - CVR_LIMIT_BYTES;
  for (var k = 0; k < rows.length && over > 0; k++) {
    var ok = false;
    try { ok = !!utils.RemovePath(rows[k].f); } catch (e2) { ok = false; }
    if (ok) over -= rows[k].s;
  }

  /* 删掉的文件对应索引项一并摘掉 */
  Object.keys(idx.m).forEach(function (key) {
    var arr = cvrEntriesOf(idx.m[key]);
    var keep = arr.filter(function (e) {
      var p = (e && e.h) ? cvrPathOf(e.h) : '';
      if (!p) return false;
      try { return utils.FileExists(p); } catch (e3) { return false; }
    });
    if (keep.length) idx.m[key] = keep; else delete idx.m[key];
  });
  cvrIndexDirty();
}

/* 列表项到位后调用：前 preN 项优先，其余排队 */
function cvrWarmPlaylist(idx, preN) {
  if (idx == null || idx < 0) return;
  preN = Number(preN) > 0 ? Number(preN) : 20;

  var handles = [], paths = [];
  var list = null;
  try { list = plman.GetPlaylistItems(idx); } catch (e) { list = null; }

  if (list) {
    try {
      var arr = (typeof list.Convert === 'function') ? list.Convert() : null;
      if (arr && typeof arr.length === 'number' && arr.length > 0) {
        for (var a = 0; a < arr.length; a++) {
          handles.push(arr[a]);
          paths.push(lxPathOfHandle(arr[a]));
        }
      }
    } catch (e1) {}
    if (!handles.length) {
      var cnt = -1;
      try { cnt = lxItemCount(idx); } catch (e2) { cnt = -1; }
      for (var i = 0; i < cnt; i++) {
        var h = null;
        try { h = plman.GetPlaylistItemHandle(idx, i); } catch (e3) { h = null; }
        handles.push(h);
        paths.push(lxPathOfHandle(h));
      }
    }
  }
  if (!handles.length) return;

  var info = null;
  try { info = nowInfoRead(); } catch (e4) { info = null; }
  var items = (info && info.items) || {};

  var queued = 0;
  var warmHit = 0;      /* 前 N 首中命中缓存、已经直接挂上的数量 */
  CVR_WARM_LEFT = 0;
  /* 整表扫一遍会做几千次文件查询，卡 UI；2000 条以外的不预热，播到时再补 */
  var scanMax = Math.min(handles.length, 2000);
  for (var k = 0; k < scanMax; k++) {
    var h = handles[k];
    var p = String(paths[k] || '').toLowerCase();
    var tr = null;
    try { tr = lxUrlMapGet(paths[k]); } catch (e5) { tr = null; }
    if (!tr) {
      var it = items[p];
      if (it && it.title) {
        tr = {
          title: it.title, artist: it.artist || '', album: it.album || '',
          pic: it.cover || '', duration: Number(it.duration) || 0
        };
      }
    }
    if (!tr || !tr.title) continue;
    if (p) CVR_PATH_TR[p] = tr;   /* 右栏缩略图直接用这条映射查缓存，不必等 attach */

    var f = cvrLookup(tr);
    if (f) {
      if (k < preN) { cvrAttach(tr, h, f); warmHit++; }
      continue;
    }
    if (queued >= CVR_WARM_MAX) continue;
    if (cvrQueuePush(tr, h, k < preN)) {
      queued++;
      if (k < preN) CVR_WARM_LEFT++;
    }
  }
  if (queued) cvrPump();

  /* 通知 Eole：命中且已在场的先立刻喊一次；还在下的等前 N 首挂完再喊，
     最多等 8 秒，网络慢也不能让列表一直停在占位图上 */
  if (CVR_WARM_LEFT > 0) {
    if (CVR_ANNOUNCE_TIMER) clearTimeout(CVR_ANNOUNCE_TIMER);
    CVR_ANNOUNCE_TIMER = setTimeout(function () {
      CVR_ANNOUNCE_TIMER = 0;
      cvrAnnounce(true);
    }, 8000);
  } else if (warmHit > 0) {
    cvrAnnounce(true);
  }

  /* 映射刚建好：之前缓存的空缩略图全部作废，重画一次就能用缓存文件出图 */
  try { rightCoverCacheClear(); } catch (eRC) {}
  try { window.Repaint(); } catch (eRP) {}
}

/* coverFile 是全局共用的，切歌时会先清空再异步赋值；这里给每次 rememberCover 发一个
   递增 token，并记在曲目对象上。挂封面时比对 token，才能确认「这张图就是这首歌的」，
   不然网络慢的时候容易把上一首的图挂到新播放项上。 */
var coverToken = 0;
var coverFileToken = 0;

function rememberCover(track, audioPath) {
  if (audioPath) coverPath = String(audioPath).toLowerCase();
  coverTitle = String((track && track.title) || '');

  var tok = ++coverToken;
  if (track) {
    /* 不可枚举：track 有时会整对象丢给音源脚本，别多带一个字段出去 */
    try {
      Object.defineProperty(track, '__coverToken',
        { value: tok, writable: true, configurable: true, enumerable: false });
    } catch (e) { try { track.__coverToken = tok; } catch (e2) {} }
  }

  trackCoverUrl(track).then(function (url) {
    if (!url) return;
    if (lastTrack && lastTrack !== track) return;
    if (url === coverUrl) {
      if (coverFile) {
        coverFileToken = tok;
        if (lastTrack === track) {
          if (LAST_PLAY_URL) {
            LAST_STREAM_COVER = coverFile;
            LAST_STREAM_COVER_PATH = String(LAST_PLAY_URL).toLowerCase();
          }
          try { notifyCoverReady(coverFile); } catch (eNC0) { }
        }
        refreshBackground(true);
      }
      return;
    }
    coverUrl = url;
    coverFile = '';
    coverDownload(url).then(function (f) {
      if (!f) return;
      if (url !== coverUrl) return;
      coverFile = f;
      coverFileToken = tok;
      /* 封面文件一就绪就广播，别的面板不必等 AttachImage 成功 */
      if (lastTrack === track) {
        if (LAST_PLAY_URL) {
          LAST_STREAM_COVER = f;
          LAST_STREAM_COVER_PATH = String(LAST_PLAY_URL).toLowerCase();
        }
        try { notifyCoverReady(f); } catch (eNC) { }
      }
      refreshBackground(true);
    });
  });
}

/* 只有确认是这首歌的图才返回，否则空串 */
function coverFileForTrack(track) {
  if (!track || !coverFile || !fileReady(coverFile)) return '';
  var tok = track.__coverToken || 0;
  if (!tok || tok !== coverFileToken) return '';
  return coverFile;
}

/* ===========================================================================
 * 流播封面推送（在线流播 / 边下边播时用）
 * 播的是 http 直链，foobar2000 手上没有文件、也没有内嵌图，它自带的封面读取一律空着。
 * 做法：把当前曲目的封面固定写成 <缓存目录>\nowplaying\cover.jpg，
 * 再在 fb2k「首选项 → 显示 → 专辑封面 → 前封面」里加上这个完整路径，
 * 之后任何播放项（包括流）都能读到这里最新的封面。
 * 播本地文件时把这个文件撤掉，免得盖到没有内嵌封面的本地曲目上。
 * =========================================================================== */
var NOWPLAY_KEY = '';

function streamCoverOn() {
  return false;   /* 备用 cover.jpg 留档已随设置项移除，不再写文件 */
}

function nowPlayDir() {
  var d = '';
  try { d = cacheDir(); } catch (e) { d = ''; }
  if (!d) return '';
  d = d + '\\nowplaying';
  try { utils.CreateFolder(d); } catch (e2) {}
  return d;
}

function nowPlayCoverFile() {
  var d = nowPlayDir();
  return d ? (d + '\\cover.jpg') : '';
}

function streamCoverKey(track) {
  if (!track) return '';
  return String(track.source || '') + '|' +
         String(track.songmid || track.hash || track.rid || track.id || '') + '|' +
         String(track.title || '');
}

function pushStreamCover(track) {
  if (!streamCoverOn()) return;
  var dest = nowPlayCoverFile();
  if (!dest) return;

  if (!track) {                       /* 回到本地播放：撤掉，别盖住别人的封面 */
    ATTACH_KEY = '';
    if (!NOWPLAY_KEY) return;
    NOWPLAY_KEY = '';
    try { utils.RemovePath(dest); } catch (e) {}
    return;
  }

  var key = streamCoverKey(track);
  if (key === NOWPLAY_KEY) return;
  NOWPLAY_KEY = key;

  ensureCoverFile(track).then(function (cf) {
    if (!cf || key !== NOWPLAY_KEY) return;
    if (copyBytesFile(cf, dest)) {
      NM.lx.pushLog('info', '流播封面已推送：' + baseName(dest) + ' ← ' + baseName(cf));
      attachToHandle(nowPlayingHandle(), dest, '推送后');
    } else {
      NOWPLAY_KEY = '';
      NM.lx.pushLog('warn', '流播封面推送失败（写不进 ' + dest + '）');
    }
  }, function () {});
}

/* ---------------------------------------------------------------------------
 * 流播封面挂载（metadb 附着）
 *
 * 纯流播的播放项就是一个 http 直链：没有目录、没有内嵌标签，fb2k 自带的封面
 * 读取一律是空的。以前的办法是写一张固定的 cover.jpg，再让人去
 * 「首选项 → 显示 → 专辑封面 → 前封面」里加这个路径 —— 那是全局单图，属于
 * album art 优先级链最弱的一档，会盖住本地曲目自己的封面，还得手动配一次。
 *
 * 这里改成把图挂到播放项的 metadb handle 上（attached image，优先级链第一档）：
 * 图跟着这一条播放项走，不是全局图；之后任何 JSplitter 面板读 album art
 * 都能直接拿到（Eole、播放列表缩略图、系统媒体控制都一样），
 * 不用在 fb2k 里填任何地址，也不用改任何面板的代码。
 *
 * 本地曲目一律不挂 —— 它们自己有内嵌图和 sidecar，挂了反而串图。
 * ------------------------------------------------------------------------- */
var ATTACH_KEY = '';
var ATTACH_PENDING = Object.create(null);
var PRE_ATTACH_KEYS = Object.create(null);
var LAST_STREAM_COVER = '';
var LAST_STREAM_COVER_PATH = '';
var LAST_PLAY_URL = '';

function attachOn() {
  return true;    /* 自动执行，设置项已移除 */
}

function pathIsStream(p) {
  var s = String(p || '').toLowerCase();
  return s.indexOf('http://') === 0 || s.indexOf('https://') === 0 ||
         s.indexOf('rtsp://') === 0 || s.indexOf('mms://') === 0;
}

/* 流播判定：URL 前缀最直接；%length% 为空兜底（流没有总时长） */
function isStreamHandle(handle) {
  if (!handle) return false;
  var p = '';
  try { p = String(handle.Path || ''); } catch (e) { p = ''; }
  if (p && pathIsStream(p)) return true;
  var len = null;
  try { len = fb.TitleFormat('%length%').EvalWithMetadb(handle); } catch (e) { return false; }
  return String(len || '') === '';
}

function attachToHandle(handle, file, why, quiet) {
  if (!attachOn() || !handle || !file) return;
  if (!fileReady(file)) return;
  if (!isStreamHandle(handle)) return;

  var hp = '';
  try { hp = String(handle.Path || ''); } catch (e) { hp = ''; }
  var hCur = nowPlayingHandle();
  var curPath = '';
  try { curPath = hCur ? String(hCur.Path || '').toLowerCase() : ''; } catch (eCur) { curPath = ''; }
  var isCurrent = !!curPath && curPath === hp.toLowerCase();

  var key = String(file).toLowerCase() + '|' + hp;
  if (key === ATTACH_KEY || ATTACH_PENDING[key]) {
    if (isCurrent) {
      LAST_STREAM_COVER = String(file);
      LAST_STREAM_COVER_PATH = hp.toLowerCase();
    }
    return;
  }
  ATTACH_PENDING[key] = true;
  if (isCurrent) {
    LAST_STREAM_COVER = String(file);
    LAST_STREAM_COVER_PATH = hp.toLowerCase();
  }

  /* 先广播：Eole 的子面板和宿主壁纸都是直接读这个文件，不依赖 attach 成不成功；
     attach 只是让 foobar2000 自己的 album art（播放列表缩略图、系统媒体控制）也有。
     预挂整张列表时传 quiet —— 否则 20 次广播会把别的面板的当前封面一路带到最后一首。 */
  if (!quiet) notifyCoverReady(file);

  attachImageAsync(handle, file, why || '').then(function (r) {
    delete ATTACH_PENDING[key];
    if (r && r.ok) {
      ATTACH_KEY = key;
      /* 预挂整表时不写日志，20 条一样的记录会把日志刷满 */
      if (!quiet) NM.lx.pushLog('info', '封面已挂到播放项（' + (r.how || 'AttachImage') + '）：' + baseName(file));
    } else {
      /* 不记 ATTACH_KEY：失败后下一次切歌 / 补挂还能再试 */
      if (!quiet) NM.lx.pushLog('warn', '封面挂载失败：' + ((r && r.reason) || '未知原因') + '（面板仍可直接读文件）');
    }
    if (!quiet) {
      try { refreshBackground(false); } catch (eBG) { }
    }
    repaint();
  }, function () {
    delete ATTACH_PENDING[key];
  });
}

/* 通用广播：别的面板实现了 on_notify_data('lx_cover_ready') 就能自己刷新，
   没实现的直接忽略，不会有副作用。 */
function notifyCoverReady(file) {
  var p = String(file || '');
  try { window.NotifyOthers('lx_cover_ready', { path: p, how: 'attach' }); } catch (e) {}
  /* 再发一条纯字符串：跨组件传对象不一定通，字符串一定通 */
  try { window.NotifyOthers('lx_cover_path', p); } catch (e2) {}
  if (propStr('lx.streamWake', '0') !== '1') return;
  /* 可选唤醒：有些面板（比如 Eole 的右侧栏）只在切歌事件里取一次图，
     流播换曲时 handle 不变就不会重取。这里借它已有的消息名让它重走一遍，
     不改它代码；代价是可能有界面跳动，所以默认关，需要时把 lx.streamWake 设 1。 */
  try { window.NotifyOthers('rigthsidebar_shownowplaying', true); } catch (e2) {}
}

/* 抢跑：播放列表项刚加好、fb.Play() 还没发出去时先挂。
   别的面板在 on_playback_new_track 里是同步取图的，晚一步就赶不上。 */
function preAttachCover(track, handle) {
  if (!attachOn() || !handle) return;
  var f = coverFileForTrack(track);
  if (!f) return;
  attachToHandle(handle, f, '抢跑');
}

/* 兜底：当前播放项是流播、封面要现取，取到了再挂（手动开关也会用它）。
   必须先确认播放项确实是 Lxbox 刚点的这首，否则手动在 fb2k 里播别的流会串图。 */
function attachLastTrack(why) {
  if (!attachOn()) return;
  var tr = lastTrack;
  var h = nowPlayingHandle();
  if (!h || !isStreamHandle(h)) return;

  var hp = '';
  try { hp = String(h.Path || ''); } catch (e) { hp = ''; }
  /* 当前项不是「刚点的那首」时，按播放项地址从直链映射认回来：
     队列轮播、从别的列表点洛雪直链都靠这一步，否则挂载入口直接跳过。 */
  var mapped = null;
  if (hp && (!tr || !lxCurrentIsOurs(h))) {
    try { mapped = lxUrlMapGet(hp); } catch (eMap) { mapped = null; }
    if (mapped) tr = mapped;
  }

  var want = String((tr && tr.title) || '');
  var own = (!!tr && !!NOWPLAY_KEY && NOWPLAY_KEY === streamCoverKey(tr));

  /* 最准的一条：这条播放项的地址就是上次点播的直链 */
  var urlOk = !!LAST_PLAY_URL && !!hp &&
              (hp === LAST_PLAY_URL || hp.indexOf(LAST_PLAY_URL) >= 0 ||
               LAST_PLAY_URL.indexOf(hp) >= 0);

  var t = '';
  try { t = String(fb.TitleFormat('%title%').EvalWithMetadb(h) || ''); } catch (e) { t = ''; }
  var titleOk = !!want && !!t && (t === want || t.indexOf(want) >= 0);

  var info0 = null;
  try { info0 = lxInfoOf(h); } catch (eI0) { info0 = null; }
  var cu0 = String((info0 && info0.cover) || '');

  if (!own && !urlOk && !titleOk && !mapped) {
    tr = null;
    if (!/^https?:\/\//i.test(cu0)) return;
  }

  var f = own ? nowPlayCoverFile() : '';
  if (f && fileReady(f)) { attachToHandle(h, f, why || ''); return; }
  var cf0 = coverFileForTrack(tr);
  if (cf0) { attachToHandle(h, cf0, why || ''); return; }
  if (!tr) {
    /* 连曲目映射都没有时，仍可以从 nowplaying/info.json 的封面字段兜底 */
    if (/^https?:\/\//i.test(cu0)) {
      coverDownload(cu0).then(function (cfI) {
        if (cfI) attachToHandle(h, cfI, why || '');
      }, function () {});
    }
    return;
  }
  ensureCoverFile(tr).then(function (cf) {
    if (!cf) return;
    attachToHandle(h, cf, why || '');
  }, function () {});
}

/* ===== 下一首封面预加载 =====
   直链没有内嵌图，等切到下一首再下载就会慢一拍。这里在当前曲目开始后，
   提前把播放列表里的下一项（如果是直链）的封面下载好，并挂到它自己的
   handle 上；只挂图不广播，避免其他面板在当前曲目还没结束时提前换图。 */
var NEXT_COVER_KEY = '';

function playingItemLoc() {
  var pl = -1, it = -1;
  try {
    var loc = plman.GetPlayingItemLocation();
    if (loc && loc.IsValid && Number(loc.PlaylistIndex) >= 0) {
      pl = Number(loc.PlaylistIndex);
      /* 不同 JSplitter 版本这个字段叫 PlaylistItemIndex / ItemIndex 两种 */
      it = Number(loc.PlaylistItemIndex);
      if (!(it >= 0)) it = Number(loc.ItemIndex);
      if (!(it >= 0)) { pl = -1; it = -1; }
    }
  } catch (e0) { }
  if (pl < 0 || it < 0) {
    try {
      if (!!fb.IsPlaying) {
        pl = Number(plman.PlayingPlaylist);
        it = Number(plman.PlayingItemIndex);
      }
    } catch (e1) { }
  }
  return { pl: pl, it: it };
}

function attachPreload(handle, file, key) {
  if (!handle || !fileReady(file) || !isStreamHandle(handle)) return;
  var hp = '';
  try { hp = String(handle.Path || ''); } catch (e0) { hp = ''; }
  if (!hp) return;
  var k = String(key || '') + '|' + hp.toLowerCase();
  if (PRE_ATTACH_KEYS[k]) return;
  PRE_ATTACH_KEYS[k] = true;
  attachImageAsync(handle, file, '预加载下一首').then(function (r) {
    if (r && r.ok) {
      NM.lx.pushLog('info', '下一首封面已预挂：' + baseName(file));
    } else {
      delete PRE_ATTACH_KEYS[k];
    }
  }, function () {
    delete PRE_ATTACH_KEYS[k];
  });
}

function prefetchNextCover() {
  var loc = playingItemLoc();
  if (loc.pl < 0 || loc.it < 0) return;
  var n = lxItemCount(loc.pl);
  if (n < 0 || loc.it + 1 >= n) return;

  var h = null;
  try { h = plman.GetPlaylistItemHandle(loc.pl, loc.it + 1); } catch (e0) { h = null; }
  if (!h) return;

  var path = '';
  try { path = lxPathOfHandle(h); } catch (e1) { path = ''; }
  if (!path || !pathIsStream(path)) return;

  var tr = null;
  try {
    var hit = lxUrlMapLookup(path);
    tr = (hit && hit.tr) || null;
  } catch (e2) { tr = null; }

  var info = null;
  try { info = lxInfoOf(h); } catch (e3) { info = null; }

  var coverUrl = '';
  if (!tr && info) coverUrl = String(info.cover || '');
  if (!tr && !/^https?:\/\//i.test(coverUrl)) return;

  var key = String((tr && (tr.source || '')) || '') + '|' +
            String((tr && (tr.id || tr.songmid || tr.hash || tr.rid || '')) || '') + '|' +
            String((tr && tr.title) || (info && info.title) || '') + '|' + path.toLowerCase();
  if (key === NEXT_COVER_KEY) return;
  NEXT_COVER_KEY = key;

  var p;
  if (tr) p = ensureCoverFile(tr);
  else p = coverDownload(coverUrl);

  p.then(function (cf) {
    if (key !== NEXT_COVER_KEY) return;
    var hp = '';
    try { hp = String(h.Path || ''); } catch (e4) { hp = ''; }
    if (!hp || hp.toLowerCase() !== path.toLowerCase()) return;   /* 列表在这期间变了，别挂错项 */
    if (!cf || !fileReady(cf)) { if (key === NEXT_COVER_KEY) NEXT_COVER_KEY = ''; return; }
    attachPreload(h, cf, key);
  }, function () {
    if (key === NEXT_COVER_KEY) NEXT_COVER_KEY = '';
  });
}

function openNowPlayDir() {
  var dir = nowPlayDir();
  if (!dir) { setStatus('缓存目录还没确定，先在「音源」页选缓存目录', true); return; }
  if (openDirWithShell(dir)) {
    setStatus('已打开流播封面文件夹：' + dir + '（封面由面板自动挂到播放项，这里只是留档）');
    return;
  }
  setStatus('打不开目录：' + dir, true);
}

/* ===========================================================================
 * 曲目信息广播：把「歌手 / 歌名」交给皮肤里的其他 JSplitter 面板
 *
 * 流播项在 fb2k 里没有标签，面板只要是从 metadb 取字段（%artist% / %title%），
 * 拿到的永远是空和 URL 末段。好在 JSplitter 面板之间可以直接通话：
 *     window.NotifyOthers(名字, 数据)  →  对面 on_notify_data(名字, 数据)
 * 于是面板把自己手上准确的歌手 / 歌名广播出去，皮肤接住就能显示。
 *
 * 三条消息，按可靠程度排，接收方实现其中一条即可：
 *   lx_now_info    对象 {url, artist, title, album, cover, ts}
 *   lx_now_json    同上，JSON 字符串（跨组件传对象不一定通，字符串一定通）
 *   lx_now_text    "歌手 - 歌名" 纯文本
 *   lx_now_clear   切到本地文件 / 停止时发，表示「回到 metadb 自己取」
 * 另外落一份 <缓存目录>\nowplaying\info.json：
 *   { v:1, now:{...}, items:{ "<播放项路径小写>": {artist,title,album,cover,ts} } }
 * items 是给「列表每一行」用的：行渲染时拿 handle.Path 查表，查得到就覆盖显示。
 * 文件同时是兜底 —— 面板晚加载、或没收到消息，读一次文件就能补齐。
 * =========================================================================== */
var NOW_INFO_VER = 1;
var NOW_INFO_KEY = '';
var LX_REQ_LAST = 0;
var LX_CACHE_REQ_LAST = 0;
var NOW_ITEMS_MAX = 400;

function broadcastOn() {
  return true;    /* 自动执行，设置项已移除 */
}

function nowInfoFile() {
  var d = '';
  try { d = nowPlayDir(); } catch (e) { d = ''; }
  return d ? (d + '\\info.json') : '';
}

function nowInfoRead() {
  var out = { v: NOW_INFO_VER, now: null, items: {} };
  var f = nowInfoFile();
  if (!f) return out;
  try {
    if (!utils.FileExists(f)) return out;
    var j = JSON.parse(String(utils.ReadTextFile(f, 65001) || '{}').replace(/^\uFEFF/, ''));
    if (j && j.items && typeof j.items === 'object') {
      Object.keys(j.items).forEach(function (k) {
        var v = j.items[k];
        if (v && (v.title || v.artist)) out.items[k] = v;
      });
    }
    if (j && j.now && (j.now.title || j.now.artist)) out.now = j.now;
  } catch (e2) {}
  return out;
}

/* 流播 handle 的曲目信息：查 lxPublishNow 维护的广播落盘表（info.json 的
   items，键是小写路径）。流播项的 %artist% 恒为空，右列表的歌手/歌名
   全靠这张表补；查不到返回 null，调用方退回 TitleFormat。
   （此前这个函数被调用但从未定义，try/catch 把 ReferenceError 吞掉后
   静默走了纯 TitleFormat 兜底 —— 流播行的广播补信息整条链路失效。） */
function lxInfoOf(h) {
  var p = '';
  try { p = String(h && h.Path || ''); } catch (e0) { p = ''; }
  if (!p) return null;
  var db = null;
  try { db = nowInfoRead(); } catch (e1) { db = null; }
  if (!db || !db.items) return null;
  return db.items[p.toLowerCase()] || null;
}

/* 固定投放一份给皮肤读：<profile>\Lxbox\nowplaying\info.json
   皮肤不知道缓存目录被改到哪儿去，所以这份不跟着 lx.cacheDir 走。 */
function lxInfoSharedFile() {
  var prof = '';
  try { prof = String(fb.ProfilePath || ''); } catch (e) { prof = ''; }
  if (!prof) return '';
  return prof.replace(/[\\\/]+$/, '') + '\\Lxbox\\nowplaying\\info.json';
}

function nowInfoWrite(obj) {
  var txt = JSON.stringify(obj);
  var ok = false;
  var f = nowInfoFile();
  if (f) { try { ok = utils.WriteTextFile(f, txt) !== false; } catch (e) { } }
  var f2 = lxInfoSharedFile();
  if (f2) {
    try { ensureFolder(dirOfFile(f2)); utils.WriteTextFile(f2, txt); } catch (e2) { }
  }
  return ok;
}

/* 当前播放项是不是 Lxbox 刚点的那首 —— 别人的流不能被我们按上一首的信息顶掉 */
function lxCurrentIsOurs(h) {
  if (!h || !lastTrack) return false;
  var hp = '';
  try { hp = String(h.Path || ''); } catch (e) { hp = ''; }
  if (LAST_PLAY_URL && hp &&
      (hp === LAST_PLAY_URL || hp.indexOf(LAST_PLAY_URL) >= 0 || LAST_PLAY_URL.indexOf(hp) >= 0)) return true;
  var shown = '';
  try { shown = String(fb.TitleFormat('%title%').EvalWithMetadb(h) || ''); } catch (e2) { shown = ''; }
  var want = String(lastTrack.title || '');
  return !!(want && shown && shown.indexOf(want) >= 0);
}

function lxPublishNow(tries) {
  if (!broadcastOn()) return;
  tries = tries || 0;

  var h = nowPlayingHandle();
  if (!h) { lxClearNow(); return; }
  if (!isStreamHandle(h)) { lxClearNow(); return; }   /* 本地文件有真标签，交回给 metadb */
  if (!lastTrack) return;

  if (!lxCurrentIsOurs(h)) {
    if (tries < 2) setTimeout(function () { try { lxPublishNow(tries + 1); } catch (e) {} }, 1500);
    return;
  }

  var hp = '';
  try { hp = String(h.Path || ''); } catch (e2) { hp = ''; }
  var artist = '';
  try { artist = String(artistText(lastTrack) || ''); } catch (e3) { artist = ''; }
  var info = {
    url: hp,
    artist: artist,
    title: String(lastTrack.title || ''),
    album: String(lastTrack.album || ''),
    cover: '',
    file: nowInfoFile(),      /* 皮肤那边照这个路径读 items，补齐历史行 */
    ts: Date.now()
  };
  try { info.cover = coverFileForTrack(lastTrack) || ''; } catch (e4) {}

  var key = hp + '|' + info.title;
  if (key === NOW_INFO_KEY) return;                   /* 同一首重复触发就别再发 */
  NOW_INFO_KEY = key;

  /* 先落盘：晚加载的面板读文件也能补齐 */
  var db = nowInfoRead();
  db.now = info;
  if (hp) db.items[hp.toLowerCase()] = { artist: info.artist, title: info.title, album: info.album, cover: info.cover, ts: info.ts };
  var keys = Object.keys(db.items);
  if (keys.length > NOW_ITEMS_MAX) {
    keys.sort(function (a, b) { return Number(db.items[b].ts || 0) - Number(db.items[a].ts || 0); });
    keys.slice(NOW_ITEMS_MAX).forEach(function (k) { delete db.items[k]; });
  }
  nowInfoWrite(db);

  /* 再三路广播：对象 / JSON 字符串 / 纯文本，接收方挑好实现的用 */
  try { window.NotifyOthers('lx_now_info', info); } catch (e5) {}
  try { window.NotifyOthers('lx_now_json', JSON.stringify(info)); } catch (e6) {}
  try { window.NotifyOthers('lx_now_text', (info.artist ? info.artist + ' - ' : '') + info.title); } catch (e7) {}

  NM.lx.pushLog('info', '已广播曲目信息：' + (info.artist ? info.artist + ' - ' : '') + info.title);
}

function lxClearNow() {
  if (NOW_INFO_KEY === '') return;
  NOW_INFO_KEY = '';
  var db = nowInfoRead();
  if (!db.now) return;
  db.now = null;
  nowInfoWrite(db);
  try { window.NotifyOthers('lx_now_clear', true); } catch (e) {}
}

function lxBroadcastNow() {
  if (!broadcastOn()) { setStatus('先打开「把曲目信息广播给皮肤面板」', true); return; }
  var h = nowPlayingHandle();
  if (!h) { setStatus('现在没有在播放的曲目', true); return; }
  if (!isStreamHandle(h)) { setStatus('当前是本地文件，皮肤直接读 metadb 就行，不需要广播', true); return; }
  if (!lastTrack || !lxCurrentIsOurs(h)) { setStatus('当前播放项不是从 Lxbox 点的，没有歌手 / 歌名可发', true); return; }
  NOW_INFO_KEY = '';
  lxPublishNow();
  var info = nowInfoRead().now;
  setStatus(info ? ('已广播：' + (info.artist ? info.artist + ' - ' : '') + info.title)
                 : '广播没发出（看诊断日志）');
}

/* ===========================================================================
 * 让 ESLyric 按面板自己的歌手 / 歌名搜词
 *
 * 流播项在 fb2k 里没有标签，%artist% 恒空，ESLyric 的自动搜词拿不到歌手，
 * 搜索框两个字段永远是空的。而 ESLyric 的 COM 接口里正好有一个直接吃字符串的
 *     IESLyricControl.RequestLyric(title, artist)
 * 于是根本不用绕 metadb：面板手上本来就有准确的歌手和歌名，直接喂给它。
 * 只对「流播」生效 —— 本地文件有真标签，插手反而可能用错值。
 * =========================================================================== */
var ESL_CTL = null;
var ESL_TRIED = false;
var ESL_VER = '';
var ESL_KEY = '';
var ESL_AT = 0;

function eslRequestOn() {
  return true;    /* 自动执行，设置项已移除 */
}

function eslControl() {
  if (ESL_TRIED) return ESL_CTL;
  ESL_TRIED = true;
  /* 脚本接口默认是关的：这个 titleformat 会把它临时打开（皮肤改配色也是这么干的） */
  try { fb.TitleFormat('%esl_expose_api%').Eval(true); } catch (e) {}
  try { ESL_CTL = new ActiveXObject('ESLyric'); } catch (e2) { ESL_CTL = null; }
  if (ESL_CTL) {
    try { ESL_VER = String(ESL_CTL.Version || ''); } catch (e3) { ESL_VER = ''; }
    NM.lx.pushLog('info', 'ESLyric 控制接口已连上' + (ESL_VER ? '（版本 ' + ESL_VER + '）' : ''));
  } else {
    NM.lx.pushLog('warn', '连不上 ESLyric 控制接口（没装 / 脚本接口没开），流播时不会代搜歌词');
  }
  return ESL_CTL;
}

function eslRequestLyric(track, force) {
  if (!eslRequestOn() || !track) return false;
  var t = String(track.title || '').trim();
  var a = '';
  try { a = String(artistText(track) || '').trim(); } catch (e) { a = ''; }
  if (!t && !a) return false;

  var key = a + '|' + t;
  /* 同一次起播可能被两处触发，4 秒内只发一遍 */
  if (!force && key === ESL_KEY && Date.now() - ESL_AT < 4000) return true;

  var ctl = eslControl();
  if (!ctl) return false;

  try {
    ctl.RequestLyric(t, a);
    ESL_KEY = key;
    ESL_AT = Date.now();
    NM.lx.pushLog('info', 'ESLyric 按面板信息搜词：' + (a ? a + ' - ' : '') + t);
    return true;
  } catch (e2) {
    NM.lx.pushLog('warn', 'ESLyric RequestLyric 调用失败（' + (ESL_VER || '版本未知') + '）：' +
                  ((e2 && e2.message) || e2) + '；很老的版本没有这个接口');
    return false;
  }
}

/* 只在这条播放项确实是 Lxbox 刚点的那首流时才发，免得手动在 fb2k 里播别的流
   也被我们按上一首的信息去搜词。判定：地址一致 → %title% 里含歌名。 */
function eslAutoRequest(tries) {
  if (!eslRequestOn()) return;
  tries = tries || 0;
  var h = nowPlayingHandle();
  if (!h || !isStreamHandle(h)) return;
  if (!lastTrack) return;

  if (!lxCurrentIsOurs(h)) {
    /* 列表项还没就位、标题还没算出来，隔一会儿再问一次 */
    if (tries < 2) setTimeout(function () { try { eslAutoRequest(tries + 1); } catch (e3) {} }, 1500);
    return;
  }
  eslRequestLyric(lastTrack);
}

function eslRequestNow() {
  if (!eslRequestOn()) { setStatus('先打开「流播时让 ESLyric 按面板信息搜词」', true); return; }
  var h = nowPlayingHandle();
  if (!h) { setStatus('现在没有在播放的曲目', true); return; }
  if (!isStreamHandle(h)) { setStatus('当前是本地文件，ESLyric 自己有标签可读，不需要代搜', true); return; }
  if (!lastTrack) { setStatus('当前播放项不是从 Lxbox 点的，没有歌手 / 歌名可发', true); return; }
  if (!eslControl()) { setStatus('连不上 ESLyric 控制接口（检查是否安装 / 脚本接口是否开启）', true); return; }
  if (eslRequestLyric(lastTrack, true)) {
    setStatus('已让 ESLyric 按「' + (artistText(lastTrack) || '') + ' - ' + (lastTrack.title || '') + '」搜词');
  } else {
    setStatus('ESLyric 搜词调用失败，详情看诊断日志', true);
  }
}

var AUDIO_EXT = ['mp3', 'flac', 'm4a', 'aac', 'ogg', 'wav', 'ape'];

function dirOfFile(p) {
  var s = String(p || '');
  var i = Math.max(s.lastIndexOf('\\'), s.lastIndexOf('/'));
  return i > 0 ? s.slice(0, i) : '';
}

function ensureFolder(dir) {
  if (!dir) return false;
  try { if (utils.IsDirectory(dir)) return true; } catch (e) {}
  try { utils.CreateFolder(dir); return true; } catch (e) { return false; }
}

function copyBytesFile(from, to) {
  if (!from || !to) return false;
  var ok = false;
  try { if (typeof utils.CopyFile === 'function') ok = utils.CopyFile(from, to) !== false; } catch (e) { ok = false; }
  if (ok) return true;
  try {
    var data = utils.ReadBinaryFile(from);
    if (!data) return false;
    return utils.WriteBinaryFile(to, data) !== false;
  } catch (e2) { return false; }
}

function dirAudioCount(dir) {
  if (!dir) return 0;
  var n = 0;
  for (var i = 0; i < AUDIO_EXT.length; i++) {
    var hit = [];
    try { hit = utils.Glob(dir + '\\*.' + AUDIO_EXT[i]) || []; } catch (e) { hit = []; }
    n += hit.length;
  }
  return n;
}

function writeCoverSidecar(audioPath, coverFile) {
  if (!PUSH_COVER) return 0;
  if (!audioPath || !coverFile) return 0;
  if (!fileReady(coverFile)) return 0;

  var dir = dirOfFile(audioPath);
  if (!dir) return 0;

  var base = baseName(audioPath).replace(/\.[^.\\\/]+$/, '');
  if (!base) return 0;
  var dst = dir + '\\' + base + '.jpg';
  if (fileReady(dst)) return 1;
  return copyBytesFile(coverFile, dst) ? 1 : 0;
}

var TAG_WRITER = (NM && NM.tag) ? NM.tag : null;
var APPLE = (NM && NM.apple) ? NM.apple : null;

function embedCoverToFile(track, path, coverFile, fields) {
  if (!TAG_WRITER) {
    return { ok: false, unsupported: true, reason: '没有加载 tagwriter.js' };
  }
  return TAG_WRITER.embedCoverToFile(track, path, coverFile, fields);
}

function pushCoverTo(track, dest, handle) {
  if (!PUSH_COVER || !dest) return Promise.resolve(0);

  var path = String(dest).toLowerCase();
  var title = String((track && track.title) || '');
  var p;
  if (coverFile && fileReady(coverFile) && (path === coverPath || (!!title && title === coverTitle))) {
    p = Promise.resolve(coverFile);
  } else {
    try { p = ensureCoverFile(track); } catch (e) { p = Promise.resolve(''); }
  }

  return p.then(function (cf) {
    var n = writeCoverSidecar(dest, cf);
    if (n) { try { if (handle) handle.RefreshStats(); } catch (e) {} }
    return n;
  }, function () { return 0; });
}

function pushCoverForHandle(handle) {
  if (!PUSH_COVER || !handle) return false;
  if (!coverFile || !fileReady(coverFile)) return false;

  var path = '';
  try { path = String(handle.Path || ''); } catch (e) { path = ''; }
  if (!path) return false;
  var low = path.toLowerCase();
  if (!inCacheDir(low)) return false;
  if (!(low === coverPath || sameTitle(handle))) return false;

  var n = writeCoverSidecar(path, coverFile);
  if (n) { try { handle.RefreshStats(); } catch (e) {} }
  return n > 0;
}

function reembedCurrentCover() {
  if (!EMBED_COVER) {
    setStatus('封面嵌入已关掉（lx.embedCover=0）', true);
    return;
  }

  var h = null;
  try { h = fb.GetNowPlaying(); } catch (e) { h = null; }
  if (!h) { setStatus('没有正在播放的曲目', true); return; }

  var path = '';
  try { path = String(h.Path || ''); } catch (e) { path = ''; }
  if (!path) { setStatus('拿不到当前曲目的文件路径', true); return; }

  var ext = extOfPath(path);
  if (ext !== '.mp3' && ext !== '.flac') {
    setStatus('内嵌只支持 mp3 / flac，当前是 ' + (ext || '未知格式'), true);
    return;
  }

  var track = lastTrack;
  if (!track) {
    setStatus('先点一首网络歌曲播起来，再对这个文件补封面', true);
    return;
  }

  setStatus('正在重新嵌入封面：' + (track.title || baseName(path)) + ' …');
  var p;
  try { p = ensureCoverFile(track); } catch (e) { p = Promise.resolve(''); }
  p.then(function (cf) {
    if (!cf || !fileReady(cf)) {
      setStatus('没取到封面图（网络没拿到），稍后再试', true);
      return;
    }
    var fields = {
      TITLE: String(track.title || ''),
      ARTIST: artistText(track),
      ALBUM: String(track.album || ''),
      DATE: dateOf(track),
      GENRE: genreOf(track),
      LYRICS: ''
    };
    var r = embedCoverToFile(track, path, cf, fields);
    if (r && r.ok) {
      try { h.RefreshStats(); } catch (e) {}
      var key = cacheKeyOf(track, quality);
      var hit = indexGet(key);
      if (hit) indexPut(key, hit.f, 1, 1);
      NM.lx.pushLog('ok', '手动重嵌封面成功（' + r.how + '）：' + baseName(path));
      setStatus('封面已嵌入（' + r.how + '）：' + baseName(path));
    } else {
      NM.lx.pushLog('err', '手动重嵌封面失败：' + ((r && r.reason) || '未知'));
      setStatus('嵌入失败：' + ((r && r.reason) || '未知'), true);
    }
  }, function (e) {
    setStatus('取封面失败：' + ((e && e.message) || e), true);
  });
}

var BG_A = {
  header: 112,
  side: 108,
  field: 116,
  fieldHot: 150,
  tabHot: 116,
  chip: 140,
  btnHot: 208,
  rowSel: 186,
  rowHot: 140
};

var FR = { art: false, hover: false };

function beginFrame() {
  FR.art   = bgArtEnabled() && !!bgBackdrop;
  FR.hover = hoverPaintProp();
}

function hoverPaintProp() {
  try { return String(getP('lx.hoverPaint', '0')) === '1'; } catch (e) { return false; }
}

function hoverOn(r) {
  if (!FR.hover || !r) return false;
  return inRect(r, mouseX, mouseY);
}

function tint(colour, alpha) {
  if (!FR.art) return colour;      // 没封面背景时这些块本来就是实心
  return A(colour, clamp(Math.round(alpha), 0, 255));
}

function solidTint(colour, alpha) {
  return A(colour, clamp(Math.round(alpha), 0, 255));
}

var SEL_FADE = 13;
var SEL_LINE_A = 150;

function selLine(gr, x, y, w, col) {
  if (!(w > 0)) return;
  var c = A(col, SEL_LINE_A), t = A(col, 0);
  var f = Math.min(SEL_FADE, Math.floor(w / 3));
  if (f < 3) { gr.FillSolidRect(x, y, w, 1, c); return; }
  gr.FillGradRect(x, y, f, 1, 0, t, c, 1.0);
  gr.FillSolidRect(x + f, y, w - f * 2, 1, c);
  gr.FillGradRect(x + w - f, y, f, 1, 0, c, t, 1.0);
}

function drawSelFrame(gr, x, y, w, h, col) {
  selLine(gr, x, y, w, col);
  selLine(gr, x, y + h - 1, w, col);
}

function contentVeil() {
  var r = L.content;
  if (!r || r.w <= 0 || r.h <= 0) return null;
  var a = Math.round(255 * (1 - bgClear() / 100));
  if (a <= 0) return null;
  var col = C.bg & 0xFFFFFF;
  var k = bgTint();
  if (k > 0 && FR.art) col = mixColour(col, artAvg, k / 100);
  return { x: r.x, y: r.y, w: r.w, h: r.h, colour: A(col, a) };
}

function paintContentVeil(gr) {
  var v = contentVeil();
  if (!v) return;
  gr.FillSolidRect(v.x, v.y, v.w, v.h, v.colour);
}

var SURF_CLEAR_PROPS = {
  head:   'lx.clearHead',
  search: 'lx.clearSearch',
  side:   'lx.clearSide',
  right:  'lx.clearRight'
};

function surfClear(surf) {
  var k = SURF_CLEAR_PROPS[surf];
  if (!k) return 0;
  var v = parseInt(getP(k, -1), 10);
  if (!(v >= 0)) {
    /* 右侧栏是后加的独立项：老配置里没有 lx.clearRight，
       首次升级先沿用左侧栏的值，免得观感和以前对不上 */
    if (surf === 'right') return surfClear('side');
    return 50;
  }
  return clamp(v, 0, 100);
}

function surfA(surf, alpha) {
  return Math.round(alpha * (1 - surfClear(surf) / 100));
}

function bgOverlayPct() {
  var v = parseInt(getP('lx.bgOverlay', 90), 10);
  if (!(v >= 0)) v = 90;
  return clamp(v, 0, 100);          // 0 = 完全透，100 = 和面板外同色
}

function overlayFill(colour, alpha) {
  var pct = bgOverlayPct() / 100;
  var a = (alpha === undefined || !(alpha >= 0)) ? 252 : alpha;
  return solidTint(colour === undefined ? C.bg : colour, Math.round(a * pct));
}

function bgOverlayScrimPct() {
  var v = parseInt(getP('lx.bgOverlayScrim', 80), 10);
  if (!(v >= 0)) v = 80;
  return clamp(v, 0, 100);
}

/* 浮层背景来源：follow = 跟随主界面底图（复用主界面已糊好的那张）；solid = 纯色 */
function ovBgSrc() {
  var v = String(getP('lx.ovBgSrc', 'follow') || 'follow');
  if (v !== 'solid') v = 'follow';
  return v;
}

/* 纯色模式下的浮层色调：同背景调色那套预设，-1 = 不染色 */
function ovHue() {
  var v = parseInt(getP('lx.ovHue', -1), 10);
  if (!(v >= 0)) v = -1;
  return clamp(v, -1, 360);
}

/* 纯色实色层颜色：按色调给 C.bg 掺色（同 applyHueTint 的做法） */
function ovSolidColour() {
  var c = C.bg & 0xFFFFFF;
  var hue = ovHue();
  if (hue >= 0) c = mixColour(c, hueBase(hue), 0.5);
  return c;
}

function ovFollowOn() {
  return propOn('lx.ovFollow', 1);
}

function overlayScrim(colour) {
  /* 遮罩厚度再乘「浮层不透明度」：不透明度对整个浮层统一生效，
     0% 时浮层只剩底图，100% 时遮罩拉满 */
  var op = bgOverlayPct() / 100;
  return solidTint(colour, Math.round(bgOverlayScrimPct() * 2.55 * op));
}

function overlayArtOn() {
  if (ovBgSrc() === 'solid') return false;
  return !!bgBackdrop;
}

function blitBackdropRect(gr, x, y, w, h, alpha) {
  if (w <= 0 || h <= 0) return false;
  var src = bgBackdrop;               // 直接复用主界面按「背景模糊」糊好的那张
  if (!src) return false;
  var a = (alpha === undefined || !(alpha >= 0)) ? 255 : clamp(Math.round(alpha), 0, 255);
  if (a >= 255) {
    try {
      gr.GdiDrawBitmap(src, x, y, w, h, x, y, w, h);
      return true;
    } catch (e) {}
  }
  try {
    gr.DrawImage(src, x, y, w, h, x, y, w, h, 0, a);
    return true;
  } catch (e2) {}
  return false;
}

// ---------------------------------------------------------------------------
// 全屏壁纸（宿主 Eole_x64_layout.js 铺的那一整张）打开时，本面板整体变玻璃：
// 封面背景和底色都不画，让宿主画好的像素透出来。
// 这是 Lxbox 自己的独立开关（"Lxbox·全屏透明"），与 Eole 的"显示·全屏壁纸"
// 互相独立 —— 但只有 Eole 那边也开着，宿主才会真的铺图，单独开这个只会看到
// 一片空白（所以设置面板里会提示）。
// ---------------------------------------------------------------------------
var FW_LXB_PROP = 'Lxbox·全屏透明';
/* 「全屏透明」只表示本面板愿意变玻璃，真正有没有壁纸可透取决于宿主。
   宿主（Eole 布局）关掉全屏壁纸后 on_paint 只填一层纯色，这边要是仍按
   玻璃模式整帧不铺底（drawBackdrop 直接 return），滚动时旧行就一直压在
   新行上，表现为文字重影 / 黑底花屏。所以这里再读一次宿主的共享开关文件，
   宿主没开壁纸就当玻璃模式没开、照常铺底。600ms 缓存，绘制路径读一次不心疼。 */
var g_lxHostFw = null, g_lxHostFwAt = 0;
function lxHostFwOn() {
  var now = (new Date()).getTime();
  if (g_lxHostFw !== null && (now - g_lxHostFwAt) < 600) return g_lxHostFw;
  var v = null;
  try {
    var files = utils.Glob(fb.ProfilePath + 'Eole\\eole-settings\\FULLSCREENWALLPAPER_*');
    if (files && files.length) {
      var nm = String(files[0]);
      v = (nm.substring(nm.lastIndexOf('_') + 1) === '1');
    }
  } catch (e) { v = null; }
  if (typeof v !== 'boolean') v = false;   /* 读不到就按“宿主没铺壁纸”处理：宁可铺底，也不能花屏 */
  g_lxHostFw = v;
  g_lxHostFwAt = now;
  return v;
}
function lxFwOn() {
  try { if (!getP(FW_LXB_PROP, false)) return false; } catch (e) { return false; }
  return lxHostFwOn();
}
function lxSetFwOn(v) {
  try { setP(FW_LXB_PROP, !!v); } catch (e) {}
  setVer++;
  setLayoutCache = null;
  repaint();
}

function drawBackdrop(gr) {
  if (lxFwOn()) return;   // 玻璃模式：什么都不画，交给宿主的整张壁纸
  if (bgArtEnabled()) {
    ensureBackdrop();
    if (bgBackdrop) {
      try {
        gr.GdiDrawBitmap(bgBackdrop, 0, 0, W, H, 0, 0, W, H);
        return;
      } catch (e) {
        try { gr.DrawImage(bgBackdrop, 0, 0, W, H, 0, 0, W, H, 0, 255); return; } catch (e2) {}
      }
    }
  }
  try { gr.FillSolidRect(0, 0, W, H, C.bg); } catch (e3) {}
}
function sideW() {
  return sideCollapsed ? SIDE_RAIL_W : sideWUser;
}

/* 两栏边缘的拖拽热区。收在边界前后 4px 里，别往栏内伸太多 ——
   内容区的滚动条就贴在边上，热区宽了会把滚动条的点击抢走。 */
function colEdgeAt(x, y) {
  if (L.board && !sideCollapsed && L.board.w > SIDE_RAIL_W + 10) {
    var ex = L.board.x + L.board.w;
    if (x >= ex - 1 && x <= ex + 3 && y >= L.board.y && y <= L.board.y + L.board.h) return 'left';
  }
  if (L.right && !rightCollapsed && L.right.w > SIDE_RAIL_W + 10) {
    var ex2 = L.right.x;
    if (x >= ex2 - 1 && x <= ex2 + 3 && y >= L.right.y && y <= L.right.y + L.right.h) {
      var rt = rightToggleRect();
      if (rt && inRect(rt, x, y)) return '';   /* 右栏折叠按钮在这条带上，先让给它 */
      return 'right';
    }
  }
  return '';
}

function colDragTo(x) {
  if (!colDrag) return;
  var d = Math.round(x - colDrag.x0);

  if (colDrag.side === 'left') {
    /* 左栏：留 200 给内容区，再留出右栏 */
    var maxL = Math.min(420, Math.max(120, W - rightW() - 200));
    sideWUser = clamp(colDrag.w0 + d, 100, maxL);
  } else {
    var maxR = Math.min(560, Math.max(180, W - sideW() - 200));
    rightWUser = clamp(colDrag.w0 - d, 160, maxR);
  }

  computeLayout();
  clampScroll();
  repaint();
}

function endColDrag() {
  if (!colDrag) return;
  if (colDrag.side === 'left') setP('lx.sideW', Math.round(sideWUser));
  else setP('lx.rightW', Math.round(rightWUser));
  colDrag = null;
  sbGeom = {};
  sbDrag = null;
  repaint();
}

/* 右侧播放列表栏：宽度 0 表示不显示（窗口太窄） */
/* 鼠标中键的四种去向。'off' 是彻底不参与：连坐标都不转换、直接 return false，
   让事件留给别的面板（jsplaylist 那套列表也注册了中键）。 */
function mbtnMode() {
  var v = String(getP('lx.mbtn', 'left'));
  return (v === 'right' || v === 'none' || v === 'off') ? v : 'left';
}

function mbtnLabel(v) {
  if (v === 'right') return '弹右栏';
  if (v === 'none') return '都不弹';
  if (v === 'off') return '禁用';
  return '弹左栏';
}

function rightW() {
  if (!(W >= RIGHT_MIN_W)) return 0;
  return rightCollapsed ? SIDE_RAIL_W : rightWUser;
}

function rightToggleRect() {
  if (!L.right || L.right.w <= 0) return null;
  /* 贴右边界，按钮放左边缘，和左栏的右边缘按钮对称 */
  return { x: L.right.x + 4, y: L.right.y + 3, w: 18, h: 18 };
}

function toggleRight() {
  rightCollapsed = !rightCollapsed;
  try { setP('lx.rightCollapsed', rightCollapsed ? 1 : 0); } catch (e) {}
  computeLayout();
  clampScroll();
  sbGeom = {};
  sbDrag = null;
  var r = rightToggleRect();
  rightTogHot = !!(r && inRect(r, mouseX, mouseY));
  repaint();
}

/* 在 computeLayout 末尾调用：把内容区右侧让出来 */
function applyRightPanel() {
  var rw = rightW();
  if (rw <= 0) { L.right = null; return 0; }

  L.right = {
    x: Math.max(0, W - rw),
    y: L.bodyTop,
    w: rw,
    h: Math.max(0, L.bodyBottom - L.bodyTop)
  };
  L.rightHeadY = L.bodyTop;
  L.rightListY = L.bodyTop + RIGHT_HEAD_H;
  L.rightListH = Math.max(0, L.bodyBottom - L.rightListY);

  if (L.search) L.search.w = Math.max(80, L.search.w - rw);
  if (L.track) L.track.w = Math.max(80, L.track.w - rw);
  return rw;
}

function sideToggleRect() {
  if (!L.board || L.board.w <= 0) return null;
  return { x: L.board.x + L.board.w - 22, y: L.board.y + 3, w: 18, h: 18 };
}

function toggleSide() {
  sideCollapsed = !sideCollapsed;
  try { setP('lx.sideCollapsed', sideCollapsed ? 1 : 0); } catch (e) {}
  computeLayout();
  clampScroll();
  sbGeom = {};
  sbDrag = null;
  var r = sideToggleRect();
  sideTogHot = !!(r && inRect(r, mouseX, mouseY));
  repaint();
}

function computeLayout() {
  L.bodyTop = HEAD_H;
  L.bodyBottom = Math.max(HEAD_H, H - FOOT_H);

  L.search = { x: 0, y: L.bodyTop, w: Math.max(80, W), h: 34 };

  if (tab === 0) {
    var sw0 = sideW();
    L.board = { x: 0, y: L.bodyTop, w: sw0, h: Math.max(0, L.bodyBottom - L.bodyTop) };
    L.boardListY = L.bodyTop + 26;
    L.boardListH = Math.max(0, L.bodyBottom - L.boardListY);
    L.track = {
      x: sw0,
      y: L.boardListY,
      w: Math.max(80, W - sw0),
      h: Math.max(0, L.bodyBottom - L.boardListY)
    };
    L.trackHeaderY = L.bodyTop;
  } else if (isBrowseTab()) {
    L.search = { x: 0, y: L.bodyTop, w: Math.max(80, W), h: 30 };
    var top = L.bodyTop + 30;
    var sw1 = sideW();
    L.board = { x: 0, y: top, w: sw1, h: Math.max(0, L.bodyBottom - top) };
    L.boardListY = top + 26;
    L.boardListH = Math.max(0, L.bodyBottom - L.boardListY);
    L.track = {
      x: sw1,
      y: L.boardListY,
      w: Math.max(80, W - sw1),
      h: Math.max(0, L.bodyBottom - L.boardListY)
    };
    L.trackHeaderY = top;
  } else {
    L.board = null;
    L.search = { x: 0, y: L.bodyTop, w: Math.max(80, W), h: 32 };
    if (hotMode) {
      L.trackHeaderY = null;
      L.track = {
        x: 0,
        y: L.bodyTop + 32,
        w: Math.max(80, W),
        h: Math.max(0, L.bodyBottom - (L.bodyTop + 32))
      };
    } else {
      L.trackHeaderY = L.bodyTop + 32;
      L.track = {
        x: 0,
        y: L.bodyTop + 58,
        w: Math.max(80, W),
        h: Math.max(0, L.bodyBottom - (L.bodyTop + 58))
      };
    }
  }

  /* 右侧播放列表栏：先算它，内容区再让位 */
  var rw = 0;
  try { rw = applyRightPanel(); } catch (eRP) { rw = 0; }

  // 内容区：左侧栏右边那一整块（底部状态栏不归它管）
  var cx0 = (L.board ? L.board.x + L.board.w : 0);
  var cy0 = (tab === 0) ? L.bodyTop : L.bodyTop + L.search.h;
  L.content = { x: cx0, y: cy0, w: Math.max(0, W - cx0 - rw), h: Math.max(0, L.bodyBottom - cy0) };

  /* 内容区标题行右端的「播放全部」按钮（缓存音乐同款配色）：榜单、歌单、播客、
     歌手页有，搜索页（含热门试听）没有。放在右栏让位之后算，位置才贴得住标题行右端 */
  L.hbtnPlay = null;
  if (tab !== 1 && L.trackHeaderY != null && L.track) {
    var hpad = sideCollapsed ? PAD : 0;
    var hby = L.trackHeaderY + 1;
    var hright = L.track.x + L.track.w - hpad - 2;
    L.hbtnPlay = { x: hright - 86, y: hby, w: 86, h: 24 };
  }

  /* 搜索页没有标题行：把「播放全部」放在搜索框右端、「搜索」文字的右边。
     搜索框让出按钮的宽度，点击区域也跟着缩短，避免点按钮时弹出搜索框。 */
  L.hbtnSearch = null;
  if (tab === 1 && L.search) {
    var sbw = 86, sgap = 8;
    var sx = L.search.x + L.search.w - 8 - sbw;
    if (sx > L.search.x + 140) {
      L.hbtnSearch = { x: sx, y: L.search.y + 4, w: sbw, h: 24 };
      L.search.w = Math.max(120, sx - sgap - L.search.x);
    }
  }


  /* 三个浮层统一占「左栏 + 搜索栏 + 内容区」：标题栏、右栏、状态栏露出来 */
  var ovRight = (L.right && L.right.w > 0) ? L.right.x : W;
  L.overlay = { x: 0, y: L.bodyTop, w: Math.max(80, Math.min(W, ovRight)), h: Math.max(0, L.bodyBottom - L.bodyTop) };
}

var TRACK_COL_MIN_W = 620;

function trackColCount() {
  if (tab !== 1 || !L.track) return 1;
  return L.track.w >= TRACK_COL_MIN_W ? 2 : 1;
}

function trackRowOf(i) {
  var n = trackColCount();
  return n > 1 ? Math.floor(i / n) : i;
}

function trackColOf(i) {
  var n = trackColCount();
  return n > 1 ? (i % n) : 0;
}

function trackRowCount() {
  var n = trackColCount();
  return n > 1 ? Math.ceil(tracks.length / n) : tracks.length;
}

function trackColRect(col) {
  var n = trackColCount();
  if (n <= 1) return L.track;
  var cw = Math.floor(L.track.w / n);
  var w = (col === n - 1) ? (L.track.w - cw * (n - 1)) : cw;
  return { x: L.track.x + col * cw, y: L.track.y, w: w, h: L.track.h };
}

function visTrackRows() {
  return Math.max(0, Math.floor(L.track.h / rowH()));
}

function visBoardRows() {
  if (!L.board) return 0;
  return Math.max(0, Math.floor(L.boardListH / boardRowH()));
}

function clampScroll() {
  var maxT = Math.max(0, trackRowCount() - visTrackRows());
  trackScroll = clamp(trackScroll, 0, maxT);
  var list = tab === 0 ? boards : collItems;
  var maxB = Math.max(0, list.length - visBoardRows());
  boardScroll = clamp(boardScroll, 0, maxB);
  collScroll = clamp(collScroll, 0, maxB);
  var maxO = Math.max(0, overlayRowCount() - visOverlayLines());
  overlayScroll = clamp(overlayScroll, 0, maxO);
  var maxR = Math.max(0, rightTotal - (L.right ? rightVisRows() : 1));
  rightScroll = clamp(rightScroll, 0, maxR);
}

function repaint() {
  window.Repaint();
}

var statusIsError = false;

function setStatus(text, isError) {
  status = String(text == null ? '' : text);
  statusIsError = !!isError;
  try { console.log('[LX-UI] ' + status); } catch (e) {}
  repaint();
}

function refreshBoards() {
  boards = (NM.providers.boards[platform] || []).slice();
  boardIndex = clamp(boardIndex, 0, Math.max(0, boards.length - 1));
  boardScroll = 0;
}

function loadBoard() {
  if (tab !== 0) return;
  var b = boards[boardIndex];
  if (!b) return;

  var token = ++reqSeq;
  busy = true;
  viewMode = 'board';
  setStatus('正在加载「' + b.name + '」…');
  NM.providers.loadBoard(platform, b.id, 100).then(function (res) {
    if (token !== reqSeq) return;
    busy = false;
    trackTitle = b.name;
    if (!res || !res.ok) {
      tracks = [];
      selected = -1;
      setStatus('榜单加载失败：' + ((res && res.error) || '未知错误'), true);
      return;
    }
    tracks = res.tracks || [];
    trackScroll = 0;
    selected = tracks.length ? 0 : -1;
    setStatus(b.name + ' · ' + tracks.length + ' 首');
  }, function (e) {
    if (token !== reqSeq) return;
    busy = false;
    tracks = [];
    selected = -1;
    setStatus('榜单加载失败：' + ((e && e.message) || e), true);
  });
}

function hotBoardList() {
  return HOT_BOARDS[platform] || HOT_BOARDS.wy;
}

function hotBoardDef() {
  var list = hotBoardList();
  if (!(hotBoardIndex >= 0 && hotBoardIndex < list.length)) hotBoardIndex = 0;
  var b = list[hotBoardIndex];
  return { platform: platform, id: b.id, name: b.name };
}

function hotTitle() {
  return '热门推荐 · ' + hotBoardDef().name;
}

function loadHot(force) {
  if (tab !== 1) return;
  var b = hotBoardDef();
  var fresh = hotTracks.length && hotPlatform === platform && (Date.now() - hotAt) < HOT_TTL;

  if (fresh && !force) {
    hotMode = true;
    viewMode = 'search';
    tracks = hotTracks.slice();
    trackScroll = 0;
    computeLayout();
    if (selected < 0 || selected >= tracks.length) selected = tracks.length ? 0 : -1;
    trackTitle = hotTitle();
    setStatus(hotTitle() + ' · ' + tracks.length + ' 首');
    repaint();
    return;
  }

  var token = ++reqSeq;
  busy = true;
  hotLoading = true;
  hotMode = true;
  viewMode = 'search';
  computeLayout();
  tracks = [];
  trackTitle = hotTitle();
  selected = -1;
  trackScroll = 0;
  setStatus('正在加载热门推荐（' + b.name + '）…');
  repaint();

  NM.providers.loadBoard(b.platform, b.id, 60).then(function (res) {
    if (token !== reqSeq) return;
    busy = false;
    hotLoading = false;
    if (!res || !res.ok) {
      tracks = [];
      selected = -1;
      setLastProblem('热门推荐加载失败（' + b.name + '）\n' + ((res && res.error) || '没有返回原因'));
      setStatus('热门推荐加载失败：' + String((res && res.error) || '').slice(0, 30) + '（点状态栏看原因）', true);
      return;
    }
    hotTracks = res.tracks || [];
    hotPlatform = platform;
    hotAt = Date.now();
    tracks = hotTracks.slice();
    trackScroll = 0;
    selected = tracks.length ? 0 : -1;
    setStatus(hotTitle() + ' · ' + tracks.length + ' 首');
    repaint();
  }, function (e) {
    if (token !== reqSeq) return;
    busy = false;
    hotLoading = false;
    tracks = [];
    selected = -1;
    setStatus('热门推荐加载失败：' + ((e && e.message) || e), true);
  });
}

function switchHotBoard() {
  hotBoardIndex = (hotBoardIndex + 1) % hotBoardList().length;
  try { setP('lx.hotBoard', String(hotBoardIndex)); } catch (e) {}
  hotTracks = [];
  hotAt = 0;
  loadHot(true);
}

function textWidthOf(gr, s, font) {
  s = String(s == null ? '' : s);
  try {
    if (gr && typeof gr.CalcTextWidth === 'function') return gr.CalcTextWidth(s, font);
  } catch (e) {}
  var w = 0;
  for (var i = 0; i < s.length; i++) w += s.charCodeAt(i) > 0x2E80 ? 13 : 7;
  return w;
}

function scheduleEditBlink() {
  if (editBlinkTimer) return;
  editBlinkTimer = setTimeout(function () {
    editBlinkTimer = 0;
    if (!editKind) return;
    editBlinkOn = !editBlinkOn;
    repaint();
    scheduleEditBlink();
  }, 520);
}

function stopEditBlink() {
  if (editBlinkTimer) {
    try { clearTimeout(editBlinkTimer); } catch (e) {}
    editBlinkTimer = 0;
  }
}

function startEdit(kind) {
  editKind = kind === 'coll' ? 'coll' : 'search';
  enableCharInput();

  if (editKind === 'search') {
    if (tab !== 1) {
      tab = 1;
      try { setP('lx.tab', tab); } catch (e) {}
      tracks = [];
      trackTitle = '';
      selected = -1;
      trackScroll = 0;
      computeLayout();
      clampScroll();
    }
    editText = searchKeyword;
  } else {
    editText = collKeywordOf(browseKind());
  }

  editPos = editText.length;
  editAll = editText.length > 0;
  editBlinkOn = true;
  scheduleEditBlink();
  setStatus(panelFocused()
    ? '直接打字，回车搜索；中文打不进面板时用右键「输入关键词」'
    : '点一下面板再打字；中文用右键「输入关键词（中文输入法）」');
  repaint();
}

function endEdit() {
  editKind = '';
  editText = '';
  editPos = 0;
  editAll = false;
  setEditRow = null;
  stopEditBlink();
  repaint();
}

function startSettingEdit(row) {
  editKind = 'setting';
  setEditRow = row;
  enableCharInput();
  editText = String(row.value == null ? '' : row.value);
  editPos = editText.length;
  editAll = editText.length > 0;
  editBlinkOn = true;
  scheduleEditBlink();
  setStatus('改完回车生效，Esc 取消');
  repaint();
}

function cancelEdit() {
  if (!editKind) return;
  endEdit();
  setStatus('已取消输入');
}

function commitEdit() {
  if (!editKind) return;
  var kind = editKind;
  var row = setEditRow;
  var text = String(editText || '').replace(/\s+/g, ' ').trim();
  endEdit();

  if (kind === 'setting') {
    if (row && typeof row.onCommit === 'function') row.onCommit(text);
    return;
  }

  if (kind === 'search') {
    if (!text) { setStatus('关键词为空，没有搜索'); return; }
    searchKeyword = text;
    runSearch(text);
    return;
  }

  if (!text) { loadRecommend(true); return; }
  collKeyword = text;
  setCollKeywordOf(browseKind(), text);
  runBrowseSearch();
}

function editInsert(ch) {
  if (!editKind || !ch) return;
  if (editAll) { editText = ''; editPos = 0; editAll = false; }
  editText = editText.slice(0, editPos) + ch + editText.slice(editPos);
  editPos += ch.length;
  editBlinkOn = true;
  repaint();
}

var DLGC_WANTARROWS = 0x0001;
var DLGC_WANTCHARS = 0x0080;

function enableCharInput() {
  var code = DLGC_WANTARROWS | DLGC_WANTCHARS;
  try {
    if (typeof window.DlgCode === 'function') { window.DlgCode(code); return true; }
  } catch (e) {}
  try {
    var cur = 0;
    try { cur = Number(window.DlgCode) || 0; } catch (e0) {}
    window.DlgCode = cur | code;
    return true;
  } catch (e2) {}
  return false;
}

function panelFocused() {
  try { if (typeof window.IsFocused !== 'undefined') return !!window.IsFocused; } catch (e) {}
  return true;
}

var shiftDown = false;
var ctrlDown = false;
var keyGuard = '';
var imeHinted = false;

function keyPressed(vk) {
  try {
    if (typeof utils !== 'undefined' && utils && typeof utils.IsKeyPressed === 'function') {
      return !!utils.IsKeyPressed(vk);
    }
  } catch (e) {}
  if (vk === 0x10) return shiftDown;
  if (vk === 0x11) return ctrlDown;
  return false;
}

var VK_CHARS = {
  0x20: [' ', ' '], 0xBA: [';', ':'], 0xBB: ['=', '+'], 0xBC: [',', '<'],
  0xBD: ['-', '_'], 0xBE: ['.', '>'], 0xBF: ['/', '?'], 0xC0: ['`', '~'],
  0xDB: ['[', '{'], 0xDC: ['\\', '|'], 0xDD: [']', '}'], 0xDE: ["'", '"'],
  0x6A: ['*', '*'], 0x6B: ['+', '+'], 0x6D: ['-', '-'], 0x6E: ['.', '.'], 0x6F: ['/', '/']
};
var VK_SHIFT_DIGITS = ')!@#$%^&*(';

function vkChar(vkey) {
  var sh = keyPressed(0x10);
  if (vkey >= 0x41 && vkey <= 0x5A) {                 /* A-Z */
    var c = String.fromCharCode(vkey);
    return sh ? c : c.toLowerCase();
  }
  if (vkey >= 0x30 && vkey <= 0x39) {                 /* 0-9 */
    return sh ? VK_SHIFT_DIGITS.charAt(vkey - 0x30) : String.fromCharCode(vkey);
  }
  if (vkey >= 0x60 && vkey <= 0x69) return String.fromCharCode(vkey - 0x30);
  var p = VK_CHARS[vkey];
  return p ? (sh ? p[1] : p[0]) : '';
}

function clipboardText() {
  var s = '';
  try {
    if (typeof utils !== 'undefined' && utils && typeof utils.GetClipboardText === 'function') {
      s = utils.GetClipboardText() || '';
    }
  } catch (e) { s = ''; }
  return String(s).replace(/[\r\n\t]+/g, ' ').trim();
}

function editKey(vkey) {
  if (!editKind) return false;

  if (vkey === 0x0D) { commitEdit(); return true; }
  if (vkey === 0x1B) { cancelEdit(); return true; }

  if (vkey === 0x08) {          /* Backspace */
    if (editAll) { editText = ''; editPos = 0; editAll = false; }
    else if (editPos > 0) {
      editText = editText.slice(0, editPos - 1) + editText.slice(editPos);
      editPos--;
    }
    editBlinkOn = true; repaint(); return true;
  }
  if (vkey === 0x2E) {          /* Delete */
    if (editAll) { editText = ''; editPos = 0; editAll = false; }
    else if (editPos < editText.length) {
      editText = editText.slice(0, editPos) + editText.slice(editPos + 1);
    }
    editBlinkOn = true; repaint(); return true;
  }
  if (vkey === 0x25) { editPos = Math.max(0, editPos - 1); editAll = false; editBlinkOn = true; repaint(); return true; }
  if (vkey === 0x27) { editPos = Math.min(editText.length, editPos + 1); editAll = false; editBlinkOn = true; repaint(); return true; }
  if (vkey === 0x24) { editPos = 0; editAll = false; editBlinkOn = true; repaint(); return true; }
  if (vkey === 0x23) { editPos = editText.length; editAll = false; editBlinkOn = true; repaint(); return true; }

  if (vkey === 0x56 && keyPressed(0x11)) {
    var pasted = clipboardText();
    if (pasted) { editInsert(pasted); setStatus('已粘贴：' + pasted); }
    return true;
  }

  if (vkey === 0xE5) {
    if (!imeHinted) {
      imeHinted = true;
      setStatus('中文输入法打不进面板：请切英文输入法，或右键「输入关键词（输入法）」', true);
    }
    return true;
  }

  var ch = vkChar(vkey);
  if (ch) { editInsert(ch); keyGuard = ch; return true; }

  return true;
}

function runSearch(kw) {
  tab = 1;
  hotMode = false;
  try { setP('lx.tab', tab); } catch (e) {}
  computeLayout();
  tracks = [];
  trackTitle = '';
  selected = -1;
  trackScroll = 0;

  var token = ++reqSeq;
  busy = true;
  viewMode = 'search';
  setStatus('正在搜索「' + kw + '」…');
  NM.providers.search([platform], kw, 1, 50).then(function (list) {
    if (token !== reqSeq) return;
    busy = false;
    var res = list && list[0];
    trackTitle = '搜索：' + kw;
    if (!res) {
      tracks = [];
      selected = -1;
      setStatus('搜索没有返回结果', true);
      return;
    }
    if (!res.ok) {
      tracks = [];
      selected = -1;
      setLastProblem('搜索「' + kw + '」失败（平台：' + platform + '）\n' + (res.error || '没有返回原因'));
      setStatus('搜索失败：' + String(res.error || '').slice(0, 40) + '（点状态栏看原因）', true);
      return;
    }
    tracks = res.tracks || [];
    trackScroll = 0;
    selected = tracks.length ? 0 : -1;
    if (!tracks.length) {
      setLastProblem('搜索「' + kw + '」没有结果（平台：' + platform + '）\n' +
        '平台接口返回空列表，通常是限流；换个关键词、换平台或稍后重试。');
      setStatus('「' + kw + '」 · 0 首（点状态栏看原因）', true);
      return;
    }
    setStatus('「' + kw + '」 · ' + tracks.length + ' 首');
  }, function (e) {
    if (token !== reqSeq) return;
    busy = false;
    tracks = [];
    selected = -1;
    setStatus('搜索失败：' + ((e && e.message) || e), true);
  });
}

function openSearch() {
  startEdit('search');
}

function promptKeyword(kind) {
  var owner = 0;
  try { owner = window.ID || 0; } catch (e) {}
  var def = kind === 'coll' ? collKeywordOf(browseKind()) : searchKeyword;
  var v = '';
  try {
    v = utils.InputBox(owner, '输入关键词（可以用输入法打中文）：', '搜索', def || '', false) || '';
  } catch (e) {
    v = '';
  }
  v = String(v).replace(/^\s+|\s+$/g, '');
  if (!v) { setStatus('已取消输入'); return; }
  if (kind === 'coll') {
    collKeyword = v;
    setCollKeywordOf(browseKind(), v);
    runBrowseSearch();
  } else {
    searchKeyword = v;
    runSearch(v);
  }
}

function browseKind() {
  return tab === 2 ? 'playlist' : (tab === 3 ? 'podcast' : 'artist');
}

function browseLabel() {
  return tab === 2 ? '歌单' : (tab === 3 ? '播客' : '歌手');
}

function browseHint() {
  return platformName() + ' · ' + collTopName() + '，点搜索框可输入' + browseLabel() + '关键词';
}

function collTopName(kind) {
  kind = kind || browseKind();
  return kind === 'playlist' ? '推荐歌单' : (kind === 'podcast' ? '推荐播客' : '推荐歌手');
}

function platformName(p) {
  var m = (NM.providers.meta || {})[p || platform];
  return (m && m.name) || (p || platform);
}

function collTopLoader(kind) {
  if (kind === 'playlist') return NM.providers.topPlaylists(platform, 30);
  if (kind === 'podcast') return NM.providers.topPodcasts(platform, 30);
  return NM.providers.topArtists(platform, 60);
}

function applyCollItems(items) {
  collItems = items || [];
  collIndex = collItems.length ? 0 : -1;
  collScroll = 0;
  setStatus(platformName() + collTopName() + ' · ' + collItems.length + ' 个');
  repaint();
  if (collIndex >= 0) loadCollTracks(collIndex);
}

function loadRecommend(force) {
  var kind = browseKind();
  var cacheKey = platform + ':' + kind;
  var cache = collTopCache[cacheKey];
  var fresh = cache && (Date.now() - cache.at) < COLL_TOP_TTL && (cache.items || []).length;

  collMode = 'top';
  collKeyword = '';
  viewMode = 'browse';

  if (fresh && !force) {
    tracks = [];
    trackTitle = '';
    selected = -1;
    trackScroll = 0;
    applyCollItems(cache.items);
    return;
  }

  var token = ++reqSeq;
  busy = true;
  collLoading = true;
  collItems = [];
  collIndex = -1;
  collScroll = 0;
  tracks = [];
  trackTitle = '';
  selected = -1;
  trackScroll = 0;
  setStatus('正在拉取' + platformName() + collTopName() + '…');
  repaint();

  Promise.resolve(collTopLoader(kind)).then(function (items) {
    if (token !== reqSeq) return;
    busy = false;
    collLoading = false;
    collTopCache[cacheKey] = { at: Date.now(), items: items || [] };
    applyCollItems(items);
  }, function (e) {
    if (token !== reqSeq) return;
    busy = false;
    collLoading = false;
    collItems = [];
    collIndex = -1;
    setStatus(((e && e.message) || (collTopName() + '加载失败')), true);
  });
}

function openBrowseSearch() {
  startEdit('coll');
}

function runBrowseSearch() {
  var kw = collKeyword;
  if (!kw) {
    setStatus(browseHint());
    return;
  }
  var kind = browseKind();
  var collPlats = NM.providers.collectionPlatforms || [];
  if (kind === 'playlist' && collPlats.indexOf(platform) < 0) {
    setStatus(platformName() + '暂不支持搜索歌单，切到 QQ / 网易云 试试', true);
    repaint();
    return;
  }
  if (kind !== 'playlist' && platform !== 'wy') {
    setStatus(platformName() + (kind === 'podcast' ? '没有播客' : '暂不支持搜索歌手') + '，切到网易云 试试', true);
    repaint();
    return;
  }

  var token = ++reqSeq;
  collMode = 'search';
  busy = true;
  collLoading = true;
  viewMode = 'browse';
  collItems = [];
  collIndex = -1;
  collScroll = 0;
  tracks = [];
  trackTitle = '';
  selected = -1;
  trackScroll = 0;
  setStatus('正在搜索' + browseLabel() + '「' + kw + '」…');
  repaint();

  var p;
  if (kind === 'playlist') {
    p = NM.providers.searchPlaylists(platform, kw, 1, 30).then(function (r) {
      if (!r || (!r.ok && !(r.items || []).length)) throw new Error((r && r.error) || '没有结果');
      return (r.items || []).map(function (it) { it.platform = it.platform || r.platform; return it; });
    });
  } else if (kind === 'podcast') {
    p = NM.providers.searchPodcasts(kw, 30);
  } else {
    p = NM.providers.searchArtists(kw, 30);
  }

  Promise.resolve(p).then(function (items) {
    if (token !== reqSeq) return;
    busy = false;
    collLoading = false;
    collItems = items || [];
    collIndex = collItems.length ? 0 : -1;
    collScroll = 0;
    setStatus(browseLabel() + '「' + kw + '」 · ' + collItems.length + ' 个');
    repaint();
    if (collIndex >= 0) loadCollTracks(collIndex);
  }, function (e) {
    if (token !== reqSeq) return;
    busy = false;
    collLoading = false;
    setStatus(browseLabel() + '搜索失败：' + ((e && e.message) || e), true);
  });
}

var PLAYLIST_DETAIL_PLATFORMS = ['tx', 'wy', 'kg'];

function loadCollTracks(i) {
  var item = collItems[i];
  if (!item) return;
  var kind = browseKind();

  if (kind === 'playlist' && PLAYLIST_DETAIL_PLATFORMS.indexOf(item.platform || platform) < 0) {
    tracks = [];
    trackTitle = item.name || '';
    selected = -1;
    setStatus(platformName(item.platform) + '没有公开的歌单内容接口，切到 QQ / 网易云 / 酷狗 可以打开', true);
    repaint();
    return;
  }

  var token = ++reqSeq;
  busy = true;
  setStatus('正在加载：' + (item.name || '') + ' …');

  var p;
  if (kind === 'playlist') p = NM.providers.playlistTracks(item);
  else if (kind === 'podcast') p = NM.providers.podcastEpisodes(item.id);
  else p = NM.providers.artistSongs(item);

  Promise.resolve(p).then(function (r) {
    if (token !== reqSeq) return;
    busy = false;
    tracks = (r && r.tracks) || [];
    trackTitle = (r && r.name) || item.name || '';
    trackScroll = 0;
    selected = tracks.length ? 0 : -1;
    setStatus(trackTitle + ' · ' + tracks.length + ' 首');
  }, function (e) {
    if (token !== reqSeq) return;
    busy = false;
    tracks = [];
    selected = -1;
    setStatus('加载失败：' + ((e && e.message) || e), true);
  });
}

function formatDuration(sec) {
  sec = Math.max(0, parseInt(sec, 10) || 0);
  var m = Math.floor(sec / 60);
  var s = sec % 60;
  return m + ':' + (s < 10 ? '0' : '') + s;
}

function subtitleOf(t) {
  var parts = [];
  if (t.artist) parts.push(t.artist);
  if (t.album) parts.push(t.album);
  if (t.duration) parts.push(formatDuration(t.duration));
  return parts.join(' · ');
}

function buildMusicInfo(track) {
  if (!track) return null;
  var base = track.raw && typeof track.raw === 'object' ? track.raw : {};
  var info = {};

  Object.keys(base).forEach(function (k) {
    var v = base[k];
    if (v == null || typeof v === 'object') return;
    info[k] = v;
  });

  info.source = track.source;
  info.name = track.title;
  info.songName = track.title;
  info.title = track.title;
  info.singer = track.artist;
  info.singerName = track.artist;
  info.albumName = track.album;
  info.album = track.album;
  info.interval = String(track.duration || 0);
  info.duration = track.duration || 0;
  info.picUrl = track.pic || '';

  if (track.source === 'tx') {
    info.songmid = track.songmid;
    info.songId = track.songId || track.songmid;
    info.mediaMid = track.mediaMid;
    info.strMediaMid = track.mediaMid;
    info.media_mid = track.mediaMid;
    info.albumId = track.albumId;
    info._types = track.types || {};
  } else if (track.source === 'wy') {
    info.id = track.id;
    info.songmid = track.id;
    info.songId = track.id;
    info.albumId = track.albumId;
    info._types = track.types || {};
  } else if (track.source === 'kg') {
    info.hash = track.hash;
    info.songmid = track.hash;
    info.albumId = track.albumId;
    info._types = track.types || { '128k': { hash: track.hash } };
  } else if (track.source === 'kw') {
    info.rid = track.rid;
    info.musicrid = 'MUSIC_' + track.rid;
    info.songmid = track.rid;
    info.albumId = track.albumId;
    info._types = track.types || {};
  } else if (track.source === 'mg') {
    info.songmid = track.songmid;
    info.id = track.id;
    info.copyrightId = track.songmid;
    info.albumId = track.albumId;
    info._types = track.types || {};
  }

  Object.keys(info).forEach(function (k) {
    if (info[k] === '' || info[k] == null) delete info[k];
  });

  return info;
}

function safeUrl(url) {
  var u = String(url || '');
  return /[^\x00-\x7F]/.test(u) ? encodeURI(u) : u;
}

var CACHE_ROOT = '';
var CACHE_DIR = '';
var CACHE_INDEX = null;

/* 播放方式三选一（lx.playMode）：
     stream = 在线流播：只播直链，不落盘、不写标签
     hybrid = 边下边播：立刻播直链（foobar 自己边缓冲边放），后台再落一份缓存并补标签
     cache  = 下完再播：先缓存到本地、写完标签再播（原来的行为）
   旧属性 lx.download（1 / 0）仍然认：1 → cache，0 → stream。 */
var PLAY_MODES = ['stream', 'hybrid', 'cache'];

function playMode() {
  var v = '';
  try { v = String(getP('lx.playMode', '') || '').trim(); } catch (e) { v = ''; }
  if (PLAY_MODES.indexOf(v) >= 0) return v;
  return String(getP('lx.download', '0')) !== '0' ? 'cache' : 'stream';
}

function playModeName(v) {
  v = v || playMode();
  return v === 'stream' ? '在线流播' : (v === 'hybrid' ? '边下边播' : '下完再播');
}

/* 会落盘（缓存 + 写标签）的模式：取链失败回退本地缓存、清缓存等处按它判断 */
function downloadEnabled() {
  return playMode() !== 'stream';
}

function cacheRoot() {
  if (CACHE_ROOT) return CACHE_ROOT;

  var custom = String(getP('lx.cacheDir', '') || '').trim();
  if (custom) {
    CACHE_ROOT = custom.replace(/[\\\/]+$/, '');
  } else {
    var prof = '';
    try { prof = String(fb.ProfilePath || ''); } catch (e) { prof = ''; }
    CACHE_ROOT = prof ? joinPath(prof, 'Lxbox') : '';
  }
  return CACHE_ROOT;
}

function cacheDir() {
  if (CACHE_DIR) return CACHE_DIR;

  var custom = String(getP('lx.cacheDir', '') || '').trim();
  if (custom) {
    CACHE_DIR = custom.replace(/[\\\/]+$/, '');
  } else {
    var root = cacheRoot();
    CACHE_DIR = root ? joinPath(root, 'cache') : '';
  }

  if (CACHE_DIR) {
    try { utils.CreateFolder(CACHE_DIR); } catch (e) {}
  }
  return CACHE_DIR;
}

var AUDIO_DIRS = { mp3: '', flac: '' };

function audioKindForExt(ext) {
  return String(ext || '').toLowerCase() === '.flac' ? 'flac' : 'mp3';
}

function audioDirProp(kind) {
  return (kind === 'flac') ? 'lx.cacheDirFlac' : 'lx.cacheDirMp3';
}

function audioDir(kind) {
  kind = (kind === 'flac') ? 'flac' : 'mp3';
  if (AUDIO_DIRS[kind]) return AUDIO_DIRS[kind];

  var custom = String(getP(audioDirProp(kind), '') || '').trim();
  var dir = '';
  if (custom) {
    dir = custom.replace(/[\\\/]+$/, '');
  } else {
    var root = cacheRoot();
    dir = root ? joinPath(root, kind) : '';
  }

  AUDIO_DIRS[kind] = dir;
  if (dir) { try { utils.CreateFolder(dir); } catch (e) {} }
  return dir;
}

function audioDirForExt(ext) {
  return audioDir(audioKindForExt(ext));
}

function resetCachePaths() {
  CACHE_ROOT = '';
  CACHE_DIR = '';
  AUDIO_DIRS.mp3 = '';
  AUDIO_DIRS.flac = '';
  CACHE_INDEX = null;
  coverMemFile = '';
  CVR_IDX = null;
  CVR_IDX_FILE = '';
  CVR_DIR = '';
  try { if (coverMem) coverMem._loaded = false; } catch (e) {}
}

function cacheAllDirs() {
  var out = [];
  [cacheDir(), audioDir('mp3'), audioDir('flac')].forEach(function (d) {
    d = String(d || '').replace(/[\\\/]+$/, '');
    if (!d) return;
    var low = d.toLowerCase();
    for (var i = 0; i < out.length; i++) if (out[i].toLowerCase() === low) return;
    out.push(d);
  });
  return out;
}

function cacheSubDir(name) {
  var dir = cacheDir();
  if (!dir) return '';
  var p = dir + '\\' + name;
  try { utils.CreateFolder(p); } catch (e) {}
  return p;
}

/* 把艺术家缓存目录告诉 Eole 等其它面板（支持自定义 lx.cacheDir）。 */
function publishCacheDir() {
  var dir = '';
  try { dir = cacheSubDir('artist'); } catch (e) { dir = ''; }
  try { window.NotifyOthers('lx_cache_dir', dir || ''); } catch (e2) {}
}

function cleanName(s, max) {
  var t = String(s == null ? '' : s)
    .replace(/[\\\/:*?"<>|]/g, ' ')
    .replace(/[\x00-\x1F]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .replace(/[. ]+$/, '');
  max = max || 60;
  if (t.length > max) t = t.slice(0, max).replace(/[. ]+$/, '');
  if (/^(con|prn|aux|nul|com[1-9]|lpt[1-9])$/i.test(t)) t = '_' + t;
  return t;
}

function artistText(track) {
  var a = String((track && track.artist) || '').trim();
  return a || '未知歌手';
}

function docBase(track) {
  var raw = artistText(track).replace(/\s*[\/]\s*/g, '、').replace(/\s*、\s*/g, '、');
  var a = cleanName(raw, 40) || '未知歌手';
  var t = cleanName((track && track.title) || '', 60) || '未知曲目';
  return a + ' - ' + t;
}

function baseName(p) {
  return String(p == null ? '' : p).replace(/^.*[\\\/]/, '');
}

/* 无损档：flac / flac24bit / hires / master 都是 flac 容器，缓存都落在 flac 目录；
   atmos / atmos_plus 是有损的 m4a，跟 mp3 一起放 */
function losslessQuality(q) {
  var s = String(q || '');
  return s === 'flac' || s === 'flac24bit' || s === 'hires' || s === 'master';
}

function extFor(q, url) {
  var m = /\.(flac|mp3|m4a|aac|ogg|wav|ape)(?:$|[?#])/i.exec(String(url || ''));
  if (m) return '.' + m[1].toLowerCase();
  if (/^(flac|flac24bit|hires|master)$/i.test(q)) return '.flac';
  if (/^atmos/i.test(q)) return '.m4a';
  return '.mp3';
}

function cacheKeyOf(track, q) {
  var id = (track && (track.songmid || track.hash || track.rid || track.id)) || '';
  return String((track && track.source) || '') + '|' + id + '|' + (q || 'auto');
}

function cacheIndexFile() {
  var dir = cacheDir();
  return dir ? dir + '\\index.json' : '';
}

function cacheIndex() {
  if (CACHE_INDEX) return CACHE_INDEX;
  CACHE_INDEX = {};

  var f = cacheIndexFile();
  if (!f) return CACHE_INDEX;

  var txt = null;
  try { if (utils.FileExists(f)) txt = utils.ReadTextFile(f, 65001); } catch (e) { txt = null; }

  if (txt == null) {
    var legacy = '';
    try {
      var root = cacheRoot();
      legacy = root ? root + '\\index.json' : '';
    } catch (e2) { legacy = ''; }
    if (legacy && legacy.toLowerCase() !== f.toLowerCase()) {
      try { if (utils.FileExists(legacy)) txt = utils.ReadTextFile(legacy, 65001); } catch (e3) { txt = null; }
    }
  }

  if (txt == null) return CACHE_INDEX;
  try {
    var j = JSON.parse(String(txt).replace(/^\uFEFF/, '') || '{}');
    if (j && typeof j === 'object' && !(j instanceof Array)) CACHE_INDEX = j;
  } catch (e) {
    CACHE_INDEX = {};
  }
  return CACHE_INDEX;
}

function saveCacheIndex() {
  var f = cacheIndexFile();
  if (!f) return;
  try { utils.WriteTextFile(f, JSON.stringify(cacheIndex())); } catch (e) {}
}

function pruneCacheIndex() {
  var dir = cacheDir();
  if (!dir) return;
  var idx = cacheIndex();
  var dirty = 0;
  Object.keys(idx).forEach(function (k) {
    var f = String((idx[k] && idx[k].f) || '');
    if (!f) { delete idx[k]; dirty++; return; }
    var p = cacheAbsPath(f);
    var s = 0;
    try { s = utils.GetFileSize(p); } catch (e) { s = 0; }
    if (s <= 0) { delete idx[k]; dirty++; }
  });
  if (dirty) {
    saveCacheIndex();
    try { NM.lx.pushLog('info', '缓存索引清掉 ' + dirty + ' 条失效记录'); } catch (e2) {}
  }
}

function indexGet(key) {
  var it = cacheIndex()[key];
  return it && it.f ? it : null;
}

function indexPut(key, file, tagged, art) {
  var idx = cacheIndex();
  var it = idx[key] || {};
  it.f = file;
  it.tagged = tagged ? 1 : 0;
  it.v = TAG_VERSION;
  it.at = Date.now();
  if (art != null) it.art = art ? 1 : 0;
  idx[key] = it;
  saveCacheIndex();
}

function indexOwnerOf(name) {
  var idx = cacheIndex();
  var low = String(name || '').toLowerCase();
  if (!low) return '';
  var keys = Object.keys(idx);
  var dirty = false;
  for (var i = 0; i < keys.length; i++) {
    var f = String((idx[keys[i]] && idx[keys[i]].f) || '');
    if (!f || baseName(f).toLowerCase() !== low) continue;
    if (!fileReady(cacheAbsPath(f))) { delete idx[keys[i]]; dirty = true; continue; }
    if (dirty) saveCacheIndex();
    return keys[i];
  }
  if (dirty) saveCacheIndex();
  return '';
}

function cachePathFor(track, q, url) {
  var ext = extFor(q, url);
  var dir = audioDirForExt(ext);
  if (!dir) return '';
  var key = cacheKeyOf(track, q);

  var hit = indexGet(key);
  if (hit && hit.f) {
    var cur = cacheAbsPath(hit.f);
    if (cur && fileReady(cur)) {
      if (dirOfFile(cur).toLowerCase() === dir.toLowerCase()) return cur;
      var moved0 = adoptOldCache(track, hit, key);
      return moved0 || cur;
    }

    var moved = adoptOldCache(track, hit, key);
    if (moved) return moved;
  }

  var base = docBase(track);
  var same = dir + '\\' + base + ext;
  var exists = false;
  try { exists = utils.FileExists(same); } catch (e) { exists = false; }
  if (exists && fileReady(same) && sniffAudio(same).ok) {
    try { NM.lx.pushLog('info', '缓存里已有同名同扩展名的文件，直接复用：' + baseName(same)); } catch (e0) {}
    return reuseCacheFile(track, q, same);
  }

  // 关掉「检测扩展名」时，同目录下同名的别的扩展名也拿来用
  if (!checkExtOn()) {
    var any = sameNameInDir(dir, base, ext);
    if (any) {
      try { NM.lx.pushLog('info', '不检测扩展名，直接复用同名文件：' + baseName(any)); } catch (e1) {}
      return reuseCacheFile(track, q, any);
    }
  }

  return dir + '\\' + targetName(track, ext, key);
}

function reuseCacheFile(track, q, path) {
  try {
    indexPut(cacheKeyOf(track, q), relCachePath(path), 1, EMBED_COVER ? 1 : 0);
  } catch (e) {}
  return path;
}

function targetName(track, ext, key) {
  var base = docBase(track);
  var name = base + ext;
  var n = 1;
  while (n < 50) {
    var owner = indexOwnerOf(name);
    if (!owner || owner === key) return name;
    n++;
    name = base + ' (' + n + ')' + ext;
  }
  return base + ext;
}

function relCachePath(p) {
  var s = String(p || '');
  if (!s) return '';

  var root = '', dir = '';
  try { root = String(cacheRoot() || ''); } catch (e) { root = ''; }
  try { dir = String(cacheDir() || ''); } catch (e) { dir = ''; }

  if (root) {
    var pre = root.replace(/[\\\/]+$/, '') + '\\';
    if (s.toLowerCase().indexOf(pre.toLowerCase()) === 0) {
      var rel = s.slice(pre.length);
      if (/^cache[\\\/]/i.test(rel)) rel = rel.slice(6);
      return rel;
    }
  }
  if (dir) {
    var pre2 = dir.replace(/[\\\/]+$/, '') + '\\';
    if (s.toLowerCase().indexOf(pre2.toLowerCase()) === 0) s = s.slice(pre2.length);
  }
  return s.replace(/^[\\\/]+/, '');
}

function cacheAbsPath(f) {
  var s = String(f || '');
  if (!s) return '';
  if (/^[a-zA-Z]:[\\\/]/.test(s)) return s;

  if (/^(mp3|flac|cache)[\\\/]/i.test(s)) {
    var root = '';
    try { root = String(cacheRoot() || ''); } catch (e) { root = ''; }
    if (root) return root.replace(/[\\\/]+$/, '') + '\\' + s;
  }

  var dir = '';
  try { dir = String(cacheDir() || ''); } catch (e) { dir = ''; }
  return dir ? dir + '\\' + s : s;
}

function adoptOldCache(track, hit, key) {
  var file = String((hit && hit.f) || '');
  if (!file) return '';

  var cdir = cacheDir();
  if (!cdir) return '';
  var root = cacheRoot();
  var leaf = baseName(file);

  var cands = [cacheAbsPath(file), cdir + '\\' + file];
  if (leaf !== file) cands.push(cdir + '\\' + leaf);
  if (root) {
    cands.push(root + '\\' + file);
    cands.push(root + '\\music\\' + file);
    if (leaf !== file) cands.push(root + '\\music\\' + leaf);
  }

  var src = '';
  for (var i = 0; i < cands.length; i++) {
    if (fileReady(cands[i])) { src = cands[i]; break; }
  }
  if (!src) return '';

  var m = /\.[^.\\\/]+$/.exec(leaf);
  var ext = m ? m[0].toLowerCase() : '.mp3';
  var tdir = audioDirForExt(ext);
  if (!tdir) return src;

  var srcDir = dirOfFile(src);
  if (srcDir.toLowerCase() === tdir.toLowerCase()) return src;

  var name = targetName(track, ext, key);
  var dst = tdir + '\\' + name;
  if (!ensureFolder(tdir)) return src;

  if (!fileReady(dst)) {
    var ok = false;
    try { ok = utils.RenamePath(src, dst); } catch (e) { ok = false; }
    if (!ok || !fileReady(dst)) {
      if (!copyBytesFile(src, dst) || !fileReady(dst)) return src;
    }
  }

  cleanupOldDir(srcDir);
  try { indexPut(key, relCachePath(dst), Number(hit.tagged || 0) === 1, hit.art); } catch (e2) {}
  return dst;
}

function cleanupOldDir(dir) {
  if (!dir) return;

  var low = dir.toLowerCase();
  var cdir = String(cacheDir() || '').toLowerCase();
  var root = String(cacheRoot() || '').toLowerCase();
  if (!cdir || !root) return;
  if (low === cdir || low === root || low === root + '\\music') return;
  var a1 = String(audioDir('mp3') || '').toLowerCase();
  var a2 = String(audioDir('flac') || '').toLowerCase();
  if (low === a1 || low === a2) return;
  if (low.indexOf(cdir + '\\') !== 0 && low.indexOf(root + '\\') !== 0) return;

  if (dirAudioCount(dir) > 0) return;

  var exts = ['jpg', 'jpeg', 'png'];
  for (var i = 0; i < exts.length; i++) {
    var list = [];
    try { list = utils.Glob(dir + '\\*.' + exts[i]) || []; } catch (e) { list = []; }
    for (var k = 0; k < list.length; k++) {
      try { utils.RemovePath(list[k]); } catch (e2) {}
    }
  }

  removeTree(dir);
}

function fileReady(p) {
  var size = 0;
  try { size = utils.GetFileSize(p); } catch (e) { size = 0; }
  return size > 1024;
}

var AUDIO_MIN_BYTES = 4096;
var AUDIO_READ_MAX = 96 * 1024 * 1024;

var AUDIO_EXT_KIND = {
  '.mp3': 'mp3', '.flac': 'flac', '.m4a': 'm4a', '.mp4': 'm4a',
  '.aac': 'aac', '.ogg': 'ogg', '.oga': 'ogg', '.opus': 'ogg',
  '.wav': 'wav', '.ape': 'ape', '.wv': 'wv', '.aiff': 'aiff', '.aif': 'aiff',
  '.wma': 'wma'
};
var AUDIO_KIND_EXT = {
  mp3: '.mp3', flac: '.flac', m4a: '.m4a', aac: '.aac',
  ogg: '.ogg', wav: '.wav', ape: '.ape', wv: '.wv', aiff: '.aiff', wma: '.wma'
};

function extOfPath(p) {
  var m = /\.([a-z0-9]+)$/i.exec(String(p || ''));
  return m ? '.' + m[1].toLowerCase() : '';
}

function audioKindOf(b) {
  if (!b || b.length < 4) return '';
  var b0 = b[0] & 0xFF, b1 = b[1] & 0xFF, b2 = b[2] & 0xFF, b3 = b[3] & 0xFF;
  if (b0 === 0x49 && b1 === 0x44 && b2 === 0x33) return 'mp3';        /* ID3 */
  if (b0 === 0x66 && b1 === 0x4C && b2 === 0x61 && b3 === 0x43) return 'flac';  /* fLaC */
  if (b0 === 0x4F && b1 === 0x67 && b2 === 0x67 && b3 === 0x53) return 'ogg';   /* OggS */
  if (b0 === 0x52 && b1 === 0x49 && b2 === 0x46 && b3 === 0x46) return 'wav';   /* RIFF */
  if (b0 === 0x4D && b1 === 0x41 && b2 === 0x43 && b3 === 0x20) return 'ape';   /* MAC  */
  if (b0 === 0x77 && b1 === 0x76 && b2 === 0x70 && b3 === 0x6B) return 'wv';    /* wvpk */
  if (b0 === 0x46 && b1 === 0x4F && b2 === 0x52 && b3 === 0x4D) return 'aiff';  /* FORM */
  if (b0 === 0x30 && b1 === 0x26 && b2 === 0xB2 && b3 === 0x75) return 'wma';   /* ASF  */
  if (b0 === 0xFF && (b1 & 0xE0) === 0xE0) return 'mp3';
  if (b.length >= 12 && b[4] === 0x66 && b[5] === 0x74 && b[6] === 0x79 && b[7] === 0x70) return 'm4a';
  return '';
}

function sniffHint(b) {
  var s = '';
  for (var i = 0; i < Math.min(16, b.length); i++) {
    var c = b[i] & 0xFF;
    s += (c >= 0x20 && c < 0x7F) ? String.fromCharCode(c) : '.';
  }
  var low = s.toLowerCase().replace(/^[.\s]+/, '');
  if (low.indexOf('<!do') === 0 || low.indexOf('<htm') === 0 || low.indexOf('<?xm') === 0) return '网页';
  if (low.charAt(0) === '{' || low.charAt(0) === '[') return 'JSON';
  if (/[a-z]/i.test(s)) return '文本「' + s.trim() + '」';
  return '未知数据 ' + s;
}

function readHead(p, n) {
  n = n || 64;
  try {
    if (typeof utils.OpenBinaryReader !== 'function') return null;
    var rd = utils.OpenBinaryReader(p);
    if (!rd) return null;
    var buf = new Uint8Array(n);
    var got = 0;
    try { got = Number(rd.Read(buf, 0, n)) || 0; } catch (e0) { got = 0; }
    try { rd.Close(); } catch (e1) {}
    if (got <= 0) return null;
    return got >= n ? buf : buf.subarray(0, got);
  } catch (e) { return null; }
}

function sniffAudio(p) {
  var size = 0;
  try { size = utils.GetFileSize(p); } catch (e) { size = 0; }
  if (!size) return { ok: false, size: 0, why: '文件是 0 字节' };
  if (size < AUDIO_MIN_BYTES) return { ok: false, size: size, why: '文件只有 ' + size + ' 字节' };

  var ext = extOfPath(p);
  var extKind = AUDIO_EXT_KIND[ext] || '';

  var b = readHead(p, 64);
  if (!b) {
    if (size > AUDIO_READ_MAX) {
      if (extKind) return { ok: true, size: size, kind: extKind };
      return { ok: false, size: size, why: '文件很大但扩展名不是音频（' + (ext || '无') + '）' };
    }
    try { b = utils.ReadBinaryFile(p); } catch (e) { b = null; }
  }
  if (!b || !b.length) {
    if (extKind) return { ok: true, size: size, kind: extKind };
    return { ok: false, size: size, why: '读不了文件内容，扩展名也不是音频' };
  }

  var kind = audioKindOf(b);
  if (kind) return { ok: true, size: size, kind: kind };
  return { ok: false, size: size, why: '内容不是音频（开头是' + sniffHint(b) + '）' };
}

function ensureAudioExt(track, path, kind, q) {
  var want = AUDIO_KIND_EXT[kind] || '';
  if (!want) return path;
  var cur = extOfPath(path);
  if (cur === want) return path;

  var src = String(path);
  var stem = cur ? src.slice(0, src.length - cur.length) : src;
  var next = stem + want;
  var n = 1;
  while (n < 20) {
    var exists = false;
    try { exists = utils.FileExists(next); } catch (e) { exists = false; }
    if (!exists || next.toLowerCase() === src.toLowerCase()) break;
    n++;
    next = stem + ' (' + n + ')' + want;
  }

  var ok = false;
  try { ok = utils.RenamePath(src, next); } catch (e) { ok = false; }
  if (!ok) return path;

  var key = cacheKeyOf(track, q);
  var idx = cacheIndex();
  if (idx[key]) { idx[key].f = relCachePath(next); saveCacheIndex(); }
  try {
    NM.lx.pushLog('info', '扩展名与内容不符，已改名：' + baseName(src) + ' → ' + baseName(next));
  } catch (e2) {}
  return next;
}

function dropCacheFile(path, key) {
  var rel = relCachePath(path).toLowerCase();
  try { utils.RemovePath(path); } catch (e) {}
  var idx = cacheIndex();
  var dirty = false;
  Object.keys(idx).forEach(function (k) {
    var f = String((idx[k] && idx[k].f) || '').toLowerCase();
    if ((key && k === key) || (rel && f === rel)) { delete idx[k]; dirty = true; }
  });
  if (dirty) saveCacheIndex();
}

function cachePlaylistIndex() {
  try {
    if (!plman || typeof plman.FindPlaylist !== 'function') return -1;
    return plman.FindPlaylist(PLAYLIST_NAME);
  } catch (e) { return -1; }
}

function cleanPlaylistDeadCache() {
  var dirs = cacheAllDirs();
  var idx = cachePlaylistIndex();
  if (!dirs.length || idx < 0) return;

  var prefixes = [];
  for (var d = 0; d < dirs.length; d++) prefixes.push((dirs[d] + '\\').toLowerCase());
  var total = 0;
  try { total = lxItemCount(idx); } catch (e) { return; }
  if (!total) return;

  var dead = [];
  for (var i = 0; i < total; i++) {
    var p = '';
    try {
      var h = plman.GetPlaylistItemHandle(idx, i);
      p = h ? String(h.Path || '') : '';
    } catch (e) { p = ''; }
    if (!p) continue;
    var low = p.toLowerCase();
    var inCache = false;
    for (var q2 = 0; q2 < prefixes.length; q2++) {
      if (low.indexOf(prefixes[q2]) === 0) { inCache = true; break; }
    }
    if (!inCache) continue;
    if (fileReady(p)) continue;
    dead.push(i);
  }
  if (!dead.length) return;

  try { if (plman.UndoBackup) plman.UndoBackup(idx); } catch (e) {}

  var selSnap = lxSnapshotSelection(idx);
  try {
    plman.ClearPlaylistSelection(idx);
    dead.forEach(function (n) { plman.SetPlaylistSelectionSingle(idx, n, true); });
    plman.RemovePlaylistSelection(idx);
    NM.lx.pushLog('info', '已从「' + PLAYLIST_NAME + '」清掉 ' + dead.length + ' 条失效缓存条目');
  } catch (e) {
    NM.lx.pushLog('warn', '清理失效播放列表条目失败：' + ((e && e.message) || e));
  }
  lxRestoreSelection(selSnap);
}

function cachedFileFor(track, q) {
  var dir = cacheDir();
  if (!dir) return null;
  var id = String((track && (track.songmid || track.hash || track.rid || track.id)) || '');
  if (!id) return null;
  var head = String((track && track.source) || '') + '|' + id + '|';
  var idx = cacheIndex();
  var keys = Object.keys(idx);
  var exact = [], other = [];
  for (var i = 0; i < keys.length; i++) {
    var k = keys[i];
    if (k.indexOf(head) !== 0) continue;
    if (k === head + (q || 'auto')) exact.push(k); else other.push(k);
  }
  var all = exact.concat(other);
  for (var j = 0; j < all.length; j++) {
    var f = String((idx[all[j]] && idx[all[j]].f) || '');
    if (!f) continue;
    var p = cacheAbsPath(f);
    if (!p || !fileReady(p)) continue;
    if (!sniffAudio(p).ok) { dropCacheFile(p, all[j]); continue; }
    return { path: p, quality: String(all[j]).slice(head.length) || q };
  }
  return null;
}

// 本地已有检测是否连扩展名一起比。默认开（老行为），关掉后同名文件不管扩展名都算命中。
function checkExtOn() {
  return propStr('lx.checkExt', '1') !== '0';
}

var SAME_NAME_EXTS = ['.mp3', '.flac', '.m4a', '.aac', '.ogg', '.wav', '.ape',
                      '.mp4', '.oga', '.opus', '.wv', '.aiff', '.aif', '.wma'];

// 在 dir 里找 base + 任意音频扩展名的文件；preferExt 先试，命中就返回绝对路径
function sameNameInDir(dir, base, preferExt) {
  if (!dir || !base) return '';
  var first = String(preferExt || '').toLowerCase();
  var exts = [], i;
  if (first) exts.push(first);
  for (i = 0; i < SAME_NAME_EXTS.length; i++) {
    if (SAME_NAME_EXTS[i] !== first) exts.push(SAME_NAME_EXTS[i]);
  }
  for (i = 0; i < exts.length; i++) {
    var p = dir + '\\' + base + exts[i];
    var exists = false;
    try { exists = utils.FileExists(p); } catch (e) { exists = false; }
    if (!exists || !fileReady(p)) continue;
    if (!sniffAudio(p).ok) continue;
    return p;
  }
  return '';
}

function cachedByName(track) {
  if (!track) return null;
  var base = docBase(track);
  if (!base) return null;

  var preferFlac = losslessQuality(quality);
  /* 当前档位该下的扩展名（flac / hires / master → .flac，atmos → .m4a），先试它 */
  var wantExt = extFor(quality, '');

  // 不检测扩展名：mp3 / flac 两个目录都翻，文件名对上就播，扩展名随便
  if (!checkExtOn()) {
    var kinds = preferFlac ? ['flac', 'mp3'] : ['mp3', 'flac'];
    for (var d = 0; d < kinds.length; d++) {
      var dirAny = audioDir(kinds[d]);
      if (!dirAny) continue;
      var got = sameNameInDir(dirAny, base, wantExt);
      if (got) return { path: got, ext: extOfPath(got) };
    }
    return null;
  }

  var order = [wantExt];
  (preferFlac ? ['.flac'] : ['.mp3', '.flac']).forEach(function (e) {
    if (order.indexOf(e) < 0) order.push(e);
  });
  for (var i = 0; i < order.length; i++) {
    var dir = audioDirForExt(order[i]);
    if (!dir) continue;
    var p = dir + '\\' + base + order[i];
    var exists = false;
    try { exists = utils.FileExists(p); } catch (e) { continue; }
    if (!exists || !fileReady(p)) continue;
    if (!sniffAudio(p).ok) continue;
    return { path: p, ext: order[i] };
  }
  return null;
}

function queryValue(url, name) {
  var m = new RegExp('[?&]' + name + '=([^&#]*)', 'i').exec(String(url || ''));
  return m ? m[1] : null;
}

function urlLacksTicket(url) {
  var vk = queryValue(url, 'vkey');
  return vk !== null && !vk;
}

function looksTrialUrl(url) {
  return /RS0[12][0-9A-Za-z]{5,}/i.test(String(url || ''));
}

function shortUrl(url) {
  var u = String(url || '');
  var q = u.indexOf('?');
  if (q < 0) return u.length > 100 ? u.slice(0, 100) + '…' : u;
  return u.slice(0, Math.min(q, 96)) + '?…（' + (u.length - q - 1) + ' 字节参数）';
}

function badMediaHint(track, url) {
  var src = platformName(track && track.source);
  var out = [];
  out.push('这条直链拿回来的不是能播的音频，' + src + ' 那边多半已经拒绝（HTTP 403 / 需要登录 / 会员专享 / 链接过期）。');
  if (urlLacksTicket(url)) {
    out.push('直链里的 vkey 是空的 —— 平台根本没下发播放凭据，这种链接在 CDN 上必然 403。');
  }
  var enc = (NM.lx && typeof NM.lx.encryptedExt === 'function')
    ? NM.lx.encryptedExt(url) : '';
  if (enc) {
    out.push('这条链接是 QQ 音乐加密格式（' + enc + '），只有 QQ 音乐客户端能解，foobar2000 播不了。');
    out.push('换一个音源脚本，或右键「换源」到别的平台。');
  }
  out.push('坏缓存已经删掉，下次点播会重新下载，不会一直卡在这份坏文件上。');
  out.push('链接：' + shortUrl(url));
  return out.join('\n');
}

function removeTree(p) {
  if (!p) return false;
  var isDir = false;
  try { isDir = !!utils.IsDirectory(p); } catch (e) { isDir = false; }
  if (isDir) {
    var kids = [];
    try { kids = utils.Glob(p + '\\*') || []; } catch (e) { kids = []; }
    for (var i = 0; i < kids.length; i++) removeTree(kids[i]);
  }
  try { return !!utils.RemovePath(p); } catch (e) { return false; }
}

function clearCache() {
  var mainDir = String(cacheDir() || '').replace(/[\\\/]+$/, '');
  var dirs = cacheAllDirs();
  if (!dirs.length) {
    setStatus('缓存目录不可用', true);
    return;
  }

  var n = 0;
  dirs.forEach(function (dir) {
    var inMain = !!mainDir && dir.toLowerCase() === mainDir.toLowerCase();
    var items = [];
    try { items = utils.Glob(dir + '\\*') || []; } catch (e) { items = []; }
    items.forEach(function (p) {
      var low = String(p).toLowerCase();
      if (/[\\\/](review|bio|artist|covers)([\\\/]|$)/.test(low)) return;
      if (/[\\\/]index\.json$/.test(low)) return;
      if (!inMain) {
        var ext = extOfPath(low);
        var exts = /\.(mp3|flac|m4a|aac|ogg|oga|opus|wav|ape|wv|aiff|aif|wma|part)$/;
        if (!exts.test(ext || low)) return;
      }
      if (removeTree(p)) n++;
    });
  });

  var idx = cacheIndexFile();
  if (idx) { try { utils.RemovePath(idx); } catch (e) {} }
  CACHE_INDEX = null;
  setStatus('已清空播放缓存：' + n + ' 项');
}


var withTimeout = NM.lx.withTimeout;

var TAG_TOOL = null;

function tagScriptPath() {
  if (TAG_TOOL !== null) return TAG_TOOL;
  var dirs = [];
  if (moduleDir) dirs.push(moduleDir);
  var md = String(getP('lx.moduleDir', '') || '').replace(/[\\\/]+$/, '');
  if (md && dirs.indexOf(md) < 0) dirs.push(md);
  for (var i = 0; i < dirs.length; i++) {
    var cands = [dirs[i] + '\\tools\\lx_tag.ps1', dirs[i] + '\\lx_tag.ps1'];
    for (var j = 0; j < cands.length; j++) {
      var exists = false;
      try { exists = utils.FileExists(cands[j]); } catch (e) {}
      if (exists) { TAG_TOOL = cands[j]; return TAG_TOOL; }
    }
  }
  TAG_TOOL = '';
  return '';
}

function powershellExe() {
  var p = 'C:\\Windows\\System32\\WindowsPowerShell\\v1.0\\powershell.exe';
  try { if (utils.FileExists(p)) return p; } catch (e) {}
  return 'powershell.exe';
}

function dateOf(track) {
  if (track && track.source === 'wy') return '';
  var raw = (track && track.raw) || {};
  var album = raw.album || {};
  var list = [raw.time_public, raw.publishTime, raw.publish_time, raw.releaseDate, raw.publish_date,
              album.time_public, album.publishTime, album.publish_time, album.releaseDate];
  for (var i = 0; i < list.length; i++) {
    var v = niceDate(list[i]);
    if (v) return v;
  }
  return '';
}

/* 日期归一：字符串日期 / 10 位秒戳 / 13 位毫秒戳 都收，认不出来或年份离谱就返回空 */
function niceDate(v) {
  var s = String(v == null ? '' : v).trim();
  if (!s || s === '0' || s === 'null' || s === 'undefined') return '';
  var y = 0, mo = 0, d = 0, m;

  if (/^\d{13}$/.test(s)) {
    var dt = new Date(Number(s));
    if (!isNaN(dt.getTime())) { y = dt.getFullYear(); mo = dt.getMonth() + 1; d = dt.getDate(); }
  } else if (/^\d{10}$/.test(s)) {
    var dt2 = new Date(Number(s) * 1000);
    if (!isNaN(dt2.getTime())) { y = dt2.getFullYear(); mo = dt2.getMonth() + 1; d = dt2.getDate(); }
  } else if ((m = /^(\d{4})[-.\/](\d{1,2})[-.\/](\d{1,2})/.exec(s))) {
    y = Number(m[1]); mo = Number(m[2]); d = Number(m[3]);
  } else if ((m = /^(\d{4})(\d{2})(\d{2})$/.exec(s))) {
    y = Number(m[1]); mo = Number(m[2]); d = Number(m[3]);
  } else if ((m = /^(\d{4})$/.exec(s))) {
    y = Number(m[1]);
  } else if ((m = /^(\d{4})[-.\/](\d{1,2})/.exec(s))) {
    y = Number(m[1]); mo = Number(m[2]);
  }

  var nowY = new Date().getFullYear();
  if (!y || y < 1900 || y > nowY + 1) return '';
  if (mo < 1 || mo > 12) mo = 0;
  if (d < 1 || d > 31) d = 0;
  if (!mo) return String(y);
  var mm = (mo < 10 ? '0' : '') + mo;
  if (!d) return y + '-' + mm;
  return y + '-' + mm + '-' + ((d < 10 ? '0' : '') + d);
}

function genreOf(track) {
  var raw = (track && track.raw) || {};
  var album = raw.album || {};
  var list = [raw.genre, raw.genreName, album.genre, (track && track.genre)];
  for (var i = 0; i < list.length; i++) {
    var v = String(list[i] == null ? '' : list[i]).trim();
    if (v) return v;
  }
  return '';
}

var TAG_FIELD_KEYS = ['genre', 'track', 'disc', 'albumartist', 'composer',
                      'classical', 'copyright', 'album', 'date', 'title', 'artist'];
var TAG_FIELD_LABEL = {
  genre: '流派', track: '音轨号', disc: '碟号', albumartist: '专辑艺人',
  composer: '作曲', classical: '作品/乐章（古典）', copyright: '版权',
  album: '专辑', date: '年份', title: '标题', artist: '歌手'
};

function appleOn() { return !!APPLE && propStr('lx.appleTags', '0') !== '0'; }
function appleAuto() { return !!APPLE && propStr('lx.appleAuto', '0') !== '0'; }
function appleCoverOn() { return !!APPLE && propStr('lx.appleCover', '0') !== '0'; }

function appleFields() {
  var csv = propStr('lx.appleFields', '');
  var out = [];
  csv.split(',').forEach(function (k) {
    k = String(k || '').trim();
    if (k && TAG_FIELD_KEYS.indexOf(k) >= 0 && out.indexOf(k) < 0) out.push(k);
  });
  return out;
}

function setAppleFields(list) {
  var out = [];
  (list || []).forEach(function (k) {
    if (TAG_FIELD_KEYS.indexOf(k) >= 0 && out.indexOf(k) < 0) out.push(k);
  });
  setProp('lx.appleFields', out.join(','));
}

function appleFieldsText() {
  var f = appleFields();
  if (!f.length) return '全不选（只用音源值）';
  var names = f.map(function (k) { return TAG_FIELD_LABEL[k] || k; });
  if (names.length <= 3) return names.join('、');
  return names.slice(0, 3).join('、') + ' 等 ' + names.length + ' 项';
}

/* ---------------- 腾讯补日期 / 专辑名 ---------------- */
var txMetaCache = Object.create(null);
var txMetaInflight = Object.create(null);
var TX_META_TTL = 7 * 24 * 3600 * 1000;

function txMetaOf(track) {
  if (!track || !track.title) return Promise.resolve(null);
  var key = normLoose(track.title) + '|' + normLoose(track.artist || '');
  var hit = txMetaCache[key];
  if (hit && (Date.now() - hit.at) < TX_META_TTL) return Promise.resolve(hit);
  if (txMetaInflight[key]) return txMetaInflight[key];
  if (!NM.providers || typeof NM.providers.searchOne !== 'function') return Promise.resolve(null);

  var kw = [track.title, track.artist].filter(Boolean).join(' ');
  var p = null;
  try { p = NM.providers.searchOne('tx', kw, 1, 8); } catch (e) { return Promise.resolve(null); }
  if (!p || typeof p.then !== 'function') return Promise.resolve(null);

  p = p.then(function (list) {
    list = list || [];
    var t1 = normLoose(track.title);
    var a2 = normLoose(track.artist || '');
    var d2 = Number(track.duration) || 0;
    var best = null, bestScore = 0;
    for (var i = 0; i < list.length; i++) {
      var t = list[i] || {};
      var tname = normLoose(t.title);
      var score = 0;
      if (tname && tname === t1) score += 2.2;
      else if (tname && t1 && tname.indexOf(t1) >= 0) score += 1.2;
      var a1 = normLoose(t.artist || '');
      if (a1 && a2 && (a1.indexOf(a2) >= 0 || a2.indexOf(a1) >= 0)) score += 1.0;
      var d1 = Number(t.duration) || 0;
      if (d1 && d2) {
        var dd = Math.abs(d1 - d2);
        score += dd <= 3 ? 1.0 : (dd <= 8 ? 0.3 : -1.2);
      }
      if (score > bestScore) { bestScore = score; best = t; }
    }
    if (!best || bestScore < 1.8) return null;
    var raw = best.raw || {};
    var alb = raw.album || {};
    var rec = {
      at: Date.now(),
      DATE: niceDate(raw.time_public || raw.publishTime),
      ALBUM: String(alb.name || '').replace(/<[^>]+>/g, '').trim()
    };
    if (!rec.DATE && !rec.ALBUM) return null;
    txMetaCache[key] = rec;
    return rec;
  }, function () { return null; });

  txMetaInflight[key] = p;
  p.then(function () { delete txMetaInflight[key]; }, function () { delete txMetaInflight[key]; });
  return p;
}

/* ---------------- 进度与批量 ---------------- */
var appleJob = null;

function appleJobText() {
  if (!APPLE) return '没加载 apple-tags.js，苹果标签源不可用（把它放到和 main.js 同一个目录）。';
  if (appleJob && appleJob.on) {
    return '批量补标签：' + appleJob.done + '/' + appleJob.total +
           ' · 命中 ' + appleJob.hit + ' · 未找到 ' + appleJob.miss +
           ' · 失败 ' + appleJob.fail + '（点「停止」可中断）';
  }
  if (appleJob && appleJob.total) {
    return '上次批量：' + appleJob.total + ' 首 · 命中 ' + appleJob.hit +
           ' · 未找到 ' + appleJob.miss + ' · 失败 ' + appleJob.fail;
  }
  if (!appleOn()) return '苹果标签开着才生效。关着的时候，写标签只用音源自带的值（默认写入%artist%、%title%、%date%、COVER）。';
  if (!appleFields().length && !appleCoverOn()) return '勾几个字段再补，否则苹果查了也不会写。';
  return '只补勾选的字段；查不到就保留原值，不影响播放。';
}

function trackOfHandle(handle) {
  function fv(fmt) {
    try { return String(fb.TitleFormat(fmt).EvalWithMetadb(handle) || ''); } catch (e) { return ''; }
  }
  var dur = 0;
  try { dur = Math.round(Number(fv('%length_seconds%')) || 0); } catch (e) { dur = 0; }
  return {
    title: fv('%title%').trim(),
    artist: fv('%artist%').trim(),
    album: fv('%album%').trim(),
    duration: dur,
    source: '',
    raw: {}
  };
}

function playlistTagTargets(onlySelected) {
  var idx = -1;
  try { idx = plman.ActivePlaylist; } catch (e) { idx = -1; }
  if (idx == null || idx < 0) return { idx: -1, list: [] };
  var n = 0;
  try { n = lxItemCount(idx) || 0; } catch (e) { n = 0; }
  var list = [], anySel = false, i, sel;
  for (i = 0; i < n; i++) {
    sel = false;
    try { sel = !!plman.IsPlaylistItemSelected(idx, i); } catch (e) { sel = false; }
    if (sel) anySel = true;
  }
  for (i = 0; i < n; i++) {
    sel = false;
    try { sel = !!plman.IsPlaylistItemSelected(idx, i); } catch (e) { sel = false; }
    /* 只处理选中项；但一个都没选时，批量就当成整张列表 */
    if (onlySelected && anySel && !sel) continue;
    if (onlySelected && !sel && !anySel) continue;
    list.push(i);
  }
  return { idx: idx, list: list };
}

function appleTagOne(handle) {
  var tr = trackOfHandle(handle);
  if (!tr.title) return Promise.resolve({ ok: false, reason: '没有曲名' });

  /* 文件里的 DATE 是空的或者明显错的（历史上的 1749-05-28 那种）→ 让腾讯先补一次 */
  var oldDate = '';
  try { oldDate = String(fb.TitleFormat('%date%').EvalWithMetadb(handle) || ''); } catch (e) { oldDate = ''; }
  if (!niceDate(oldDate)) tr._needTxDate = true;
  return appleMetaOf(tr, true).then(function (m) {
    var f = (m && m.fields) || {};
    var hasField = Object.keys(f).length > 0;
    if (!hasField && !(m && m.cover)) return { ok: false, reason: (m && m.reason) || 'Apple 没找到' };
    var w = writeTagsByFoobar(handle, tr, { fields: f });
    if (w && !w.ok) return { ok: false, reason: w.reason || '写入失败' };
    if (m && m.cover && EMBED_COVER) {
      coverDownload(m.cover, 1200).then(function (cf) {
        if (!cf || !fileReady(cf)) return;
        var path = '';
        try { path = String(handle.Path || ''); } catch (e) { path = ''; }
        if (!path) return;
        try { embedCoverToFile(tr, path, cf, f); } catch (e) {}
      }, function () {});
    }
    return { ok: true, fields: f, match: m && m.match };
  }, function (e) {
    return { ok: false, reason: (e && e.message) || '查询失败' };
  });
}

function appleTagCurrent() {
  if (!APPLE) { setStatus('没加载 apple-tags.js', true); return; }
  if (!appleOn()) { setStatus('先打开「苹果标签」', true); return; }
  var h = nowPlayingHandle();
  if (!h) h = null;
  if (!h) {
    try {
      var pl = plman.ActivePlaylist;
      var fi = plman.GetPlaylistFocusItemIndex(pl);
      if (fi >= 0) h = plman.GetPlaylistItemHandle(pl, fi);
    } catch (e) { h = null; }
  }
  if (!h) { setStatus('没有正在播放或选中的曲目', true); return; }
  setStatus('正在问苹果要标签：' + (trackOfHandle(h).title || '') + ' …');
  appleTagOne(h).then(function (r) {
    if (r.ok) {
      var n = Object.keys(r.fields || {}).length;
      setStatus('已写入 ' + n + ' 个字段' + (r.match ? '（' + r.match.title + '）' : ''));
      NM.lx.pushLog('ok', '苹果标签已写入：' + (trackOfHandle(h).title || '') + ' · ' + n + ' 项');
    } else {
      setStatus('没写成：' + (r.reason || '未知'), true);
      NM.lx.pushLog('warn', '苹果标签没写成（' + (r.reason || '未知') + '）');
    }
    repaint();
  });
}

function appleTagBatch(onlySelected) {
  if (!APPLE) { setStatus('没加载 apple-tags.js', true); return; }
  if (!appleOn()) { setStatus('先打开「苹果标签」', true); return; }
  if (!appleFields().length && !appleCoverOn()) { setStatus('先在「苹果补哪些」里勾几个字段', true); return; }
  if (appleJob && appleJob.on) { setStatus('正在补标签，先点「停止」', true); return; }

  var t = playlistTagTargets(onlySelected);
  if (t.idx < 0 || !t.list.length) {
    setStatus(onlySelected ? '播放列表里没有选中的曲目' : '播放列表是空的', true);
    return;
  }

  var job = { on: true, total: t.list.length, done: 0, hit: 0, miss: 0, fail: 0 };
  appleJob = job;
  setStatus('开始补标签：0/' + job.total);
  repaint();

  (function next(k) {
    if (!job.on || k >= t.list.length) {
      job.on = false;
      setStatus('补标签结束：命中 ' + job.hit + ' · 未找到 ' + job.miss + ' · 失败 ' + job.fail);
      NM.lx.pushLog('info', '批量补标签结束：' + job.total + ' 首，命中 ' + job.hit +
                            '，未找到 ' + job.miss + '，失败 ' + job.fail);
      repaint();
      return;
    }
    var h = null;
    try { h = plman.GetPlaylistItemHandle(t.idx, t.list[k]); } catch (e) { h = null; }
    if (!h) {
      job.fail++; job.done++; setTimeout(function () { next(k + 1); }, 60); return;
    }
    appleTagOne(h).then(function (r) {
      if (r && r.ok) job.hit++;
      else if (r && /没找到|没有曲名/.test(String(r.reason || ''))) job.miss++;
      else job.fail++;
      job.done++;
      if (job.done % 5 === 0 || job.done === job.total) {
        setStatus('补标签：' + job.done + '/' + job.total + ' · 命中 ' + job.hit);
        repaint();
      }
      setTimeout(function () { next(k + 1); }, 120);
    }, function () {
      job.fail++; job.done++;
      setTimeout(function () { next(k + 1); }, 120);
    });
  })(0);
}

/* ---------------- 设置页：字段多选菜单 ---------------- */
function appleFieldHint(k) {
  if (k === 'genre') return '（音源基本拿不到）';
  if (k === 'track' || k === 'disc') return '（苹果专辑页的曲序）';
  if (k === 'albumartist') return '（专辑艺人）';
  if (k === 'composer') return '（古典才有，取本地化全名）';
  if (k === 'classical') return '（作品 / 乐章 / 乐章号，走古典站）';
  if (k === 'copyright') return '（专辑版权行）';
  if (k === 'title' || k === 'artist') return '（会把苹果写法盖上来）';
  if (k === 'album') return '（默认用音源）';
  if (k === 'date') return '（默认用音源）';
  return '';
}

function openAppleFieldMenu(x, y) {
  if (!APPLE) { setStatus('没加载 apple-tags.js', true); return; }
  var f = appleFields();
  for (var guard = 0; guard < 40; guard++) {
    var m = window.CreatePopupMenu();
    for (var i = 0; i < TAG_FIELD_KEYS.length; i++) {
      var k = TAG_FIELD_KEYS[i];
      m.AppendMenuItem(MF_STRING | (f.indexOf(k) >= 0 ? MF_CHECKED : 0), 10 + i,
                       TAG_FIELD_LABEL[k] + appleFieldHint(k));
    }
    try { m.AppendMenuSeparator(); } catch (e) {}
    m.AppendMenuItem(MF_STRING, 1, '全不选（只用音源值）');
    m.AppendMenuItem(MF_GRAYED, 2, '勾上的字段会用苹果的值覆盖');
    var sel = m.TrackPopupMenu(x, y);
    if (!sel) break;
    if (sel === 1) { f = []; setAppleFields(f); continue; }
    var kk = TAG_FIELD_KEYS[sel - 10];
    if (!kk) break;
    var at = f.indexOf(kk);
    if (at >= 0) f.splice(at, 1); else f.push(kk);
    setAppleFields(f);
  }
  repaint();
}

/* 设置页里「苹果标签」这一组行 */
function tagSourceRows() {
  if (!APPLE) {
    return [{ kind: 'note', text: '没找到 apple-tags.js：把它和 main.js 放在同一个目录就能用苹果标签源。' }];
  }
  return [
    { kind: 'seg', id: 'appleTags', label: '苹果标签源', value: appleOn() ? '1' : '0',
      options: [['1', '开'], ['0', '关']],
      onPick: function (v) {
        setProp('lx.appleTags', v);
        setStatus(v === '1' ? '苹果标签已开（只补你勾的字段）' : '苹果标签已关，只用音源值');
      } },
    { kind: 'pick', id: 'appleFields', label: '苹果补哪些', disp: appleFieldsText },
    { kind: 'seg', id: 'appleCover', label: '1200px封面', value: appleCoverOn() ? '1' : '0',
      options: [['1', '开'], ['0', '关']],
      onPick: function (v) {
        setProp('lx.appleCover', v);
        setStatus(v === '1' ? '会用苹果 1200×1200封面替换' : '封面保持现在的来源');
      } },
    { kind: 'seg', id: 'appleAuto', label: '播放后自动补', value: appleAuto() ? '1' : '0',
      options: [['1', '开'], ['0', '关']],
      onPick: function (v) {
        setProp('lx.appleAuto', v);
        setStatus(v === '1' ? '每次播放写标签时顺带问苹果（每首多 1~2 次请求）' : '只在手动点「补标签」时问苹果');
      } },
    { kind: 'btns', items: [
      { id: 'appleNow', label: '补当前曲目' },
      { id: 'appleSel', label: '补选中曲目' }
    ] },
    { kind: 'btns', items: [
      { id: 'appleBatch', label: '批量补播放列表' },
      { id: 'appleStop', label: '停止' }
    ] },
    { kind: 'note', text: appleJobText },
    { kind: 'btn', id: 'appleClear', label: '清空苹果匹配缓存' },
    { kind: 'note', text: '只查中国区（music.apple.com/cn）；每首最多 2 次请求，结果缓存 7 天。' +
        '勾了「作品/乐章」且这张像古典专辑时，会多问一次古典站（classical.music.apple.com）。' +
        '苹果没有的歌、或匹配分太低时一律不写，保留音源原值。' }
  ];
}

/* ---------------- 合并：腾讯 → 苹果 ---------------- */
var appleCacheReady = false;

function appleEnsureCache() {
  if (appleCacheReady || !APPLE) return;
  appleCacheReady = true;
  try {
    var dir = cacheDir();
    if (dir) {
      NM.appleCacheDir = dir;
      APPLE.loadCache();
    }
  } catch (e) {}
}

function appleMetaOf(track, useApple) {
  appleEnsureCache();
  var out = { fields: {}, cover: '', source: '', reason: '', match: null };
  var want = useApple ? appleFields() : [];
  var wantCover = useApple && appleCoverOn();
  /* 网易来源，或者批量补标签时发现文件里的日期是坏的（_needTxDate）→ 去腾讯问 */
  var needTx = !!(track && (track.source === 'wy' || track._needTxDate));

  var p0 = needTx ? txMetaOf(track) : Promise.resolve(null);
  return p0.then(function (tx) {
    if (tx) {
      /* 只补音源没有的：专辑名音源有就保留音源名，别被腾讯的写法顶掉 */
      if (tx.DATE && !dateOf(track)) out.fields.DATE = tx.DATE;
      if (tx.ALBUM && !String((track && track.album) || '').trim()) out.fields.ALBUM = tx.ALBUM;
      if (out.fields.DATE || out.fields.ALBUM) out.source = 'tx';
    }
    if (!useApple || (!want.length && !wantCover)) return out;
    if (typeof APPLE.lookup !== 'function') { out.reason = 'apple-tags.js 没加载'; return out; }

    /* 只勾了 1200px封面时，fields 传空会让模块把全部字段都吐出来，这里兜一下 */
    var ask = want.length ? want.slice() : ['cover'];
    return APPLE.lookup(track, { fields: ask }).then(function (r) {
      if (!r || !r.ok) { out.reason = (r && r.reason) || 'Apple 没找到'; return out; }
      var got = r.fields || {};
      Object.keys(got).forEach(function (k) {
        if (got[k] == null || got[k] === '') return;
        if (out.fields[k]) return;              /* 腾讯已经给了（DATE / ALBUM） */
        out.fields[k] = String(got[k]);
      });
      if (wantCover && r.cover) out.cover = r.cover;
      out.match = r.match || null;
      out.source = out.source ? (out.source + '+apple') : 'apple';
      return out;
    }, function (e) {
      out.reason = (e && e.message) || 'Apple 查询失败';
      return out;
    });
  }, function () { return out; });
}

function fetchLyricText(track) {
  if (!track || !track.source) return Promise.resolve('');
  var p;
  try { p = NM.providers.lyric(track); } catch (e) { return Promise.resolve(''); }
  return withTimeout(p, 9000, '取歌词').then(function (r) {
    var lrc = String((r && r.lyric) || '');
    var tr = String((r && r.translation) || '');
    var out = lrc;
    if (tr) out += (out ? '\n\n' : '') + tr;
    return out.trim();
  }, function () { return ''; });
}

function ensureCoverFile(track) {
  return trackCoverUrl(track).then(function (url) {
    if (!url) return '';
    return coverDownload(url);
  });
}

/* 给「播放后自动补」用：超时就先不写，别把首播卡住；模块那边会继续跑完并进缓存 */
function softTimeout(pr, ms) {
  return new Promise(function (resolve) {
    var done = false;
    var t = setTimeout(function () {
      if (done) return;
      done = true;
      resolve(null);
    }, ms);
    pr.then(function (v) {
      if (done) return;
      done = true;
      clearTimeout(t);
      resolve(v);
    }, function () {
      if (done) return;
      done = true;
      clearTimeout(t);
      resolve(null);
    });
  });
}

function prepareTagData(track) {
  var lyr = Promise.resolve('');
  var cov = Promise.resolve('');
  try { lyr = fetchLyricText(track); } catch (e) { lyr = Promise.resolve(''); }
  try { cov = (EMBED_COVER || PUSH_COVER) ? ensureCoverFile(track) : Promise.resolve(''); } catch (e) { cov = Promise.resolve(''); }
  lyr = lyr.then(null, function () { return ''; });
  cov = cov.then(null, function () { return ''; });

  /* 网易来源要补日期；勾了苹果且开了「播放后自动补」时顺带问苹果 */
  var useApple = appleOn() && appleAuto();
  var wantF = useApple ? appleFields() : [];
  var needMeta = !!(track && track.source === 'wy') ||
                 (useApple && (wantF.length > 0 || appleCoverOn()));
  /* 勾了古典要多问一次古典站，一次跳转也要时间，预算放宽到 6.5s；
     超时只是这次不写，模块会继续跑完并把结果进缓存，下次播放就快了。 */
  var budget = (wantF.indexOf('classical') >= 0) ? 6500 : 4500;
  var metaP = needMeta ? softTimeout(appleMetaOf(track, useApple), budget) : Promise.resolve(null);

  return Promise.all([lyr, cov, metaP]).then(function (a) {
    var m = a[2] || null;
    var lyric = String(a[0] || '');
    var cover = String(a[1] || '');
    var fields = (m && m.fields) || {};
    if (!m || !m.cover) return { lyric: lyric, cover: cover, fields: fields };
    /* 勾了 1200px封面：换成苹果图，下载失败就退回原封面 */
    return coverDownload(m.cover, 1200).then(function (f) {
      return { lyric: lyric, cover: String(f || cover || ''), fields: fields };
    }, function () {
      return { lyric: lyric, cover: cover, fields: fields };
    });
  }, function () {
    return { lyric: '', cover: '', fields: {} };
  });
}

function writeTags(track, dest, preset) {
  var tool = tagScriptPath();
  if (!tool) return Promise.resolve({ ok: false, missing: true, reason: '未找到 tools\\lx_tag.ps1' });
  var dir = cacheDir();
  if (!dir) return Promise.resolve({ ok: false, reason: '缓存目录不可用' });

  var work = dir + '\\.tag';
  try { utils.CreateFolder(work); } catch (e) {}
  var jobFile = work + '\\job.json';
  var lyricFile = work + '\\lyric.txt';

  preset = preset || {};
  var lyrP = (typeof preset.lyric === 'string')
    ? Promise.resolve(preset.lyric)
    : fetchLyricText(track);
  var covP = (typeof preset.cover === 'string')
    ? Promise.resolve(preset.cover)
    : (EMBED_COVER ? ensureCoverFile(track) : Promise.resolve(''));

  return lyrP.then(function (lrc) {
    var lf = '';
    if (lrc) {
      try { if (utils.WriteTextFile(lyricFile, lrc) !== false) lf = lyricFile; } catch (e) { lf = ''; }
    }
    return covP.then(function (c) {
      return { lf: lf, cover: c || '' };
    });
  }).then(function (f) {
    var job = {
      file: dest,
      title: String(track.title || ''),
      artist: artistText(track),
      album: String(track.album || ''),
      date: dateOf(track),
      genre: genreOf(track),
      lyricFile: f.lf,
      coverFile: f.cover
    };
    try {
      if (utils.WriteTextFile(jobFile, JSON.stringify(job)) === false) throw new Error('写入失败');
    } catch (e) {
      return { ok: false, reason: '写 job.json 失败' };
    }

    return NM.sys.run(powershellExe(),
      ['-NoProfile', '-NonInteractive', '-ExecutionPolicy', 'Bypass', '-File', tool, '-job', jobFile],
      45000).then(function (r) {
      var out = String((r && r.stdout) || '');
      var errText = String((r && r.stderr) || '');
      if (/^OK/m.test(out)) {
        var mc = /cover=(\d+)/.exec(out);
        return { ok: true, cover: !!(mc && Number(mc[1]) > 0) };
      }
      if (/^SKIP/m.test(out)) {
        var m2 = /^SKIP:?\s*(.*)$/m.exec(out);
        return { ok: false, skip: true, reason: (m2 && m2[1]) || '该格式暂不支持写标签' };
      }
      return {
        ok: false,
        reason: (out || errText || ('powershell exit ' + (r && r.exitCode))).replace(/\s+/g, ' ').slice(0, 160)
      };
    }, function (e) {
      return { ok: false, reason: (e && e.message) || String(e) };
    });
  });
}

function embedCoverEnabled() {
  try { return Number(getP('lx.embedCover', 1)) !== 0; } catch (e) { return true; }
}
var EMBED_COVER = embedCoverEnabled();

function pushCoverEnabled() {
  try { return Number(getP('lx.pushCover', 0)) !== 0; } catch (e) { return false; }
}
var PUSH_COVER = pushCoverEnabled();

var TAG_VERSION = 4;

function fbHandleListOf(handle) {
  var hl = null;
  /* JSplitter 里 FbMetadbHandleList(handle) 不一定把 handle 装进去；
     先建空列表再显式 Add，AttachImage / UpdateFileInfo 才不会作用在空列表上。 */
  try { hl = new FbMetadbHandleList(); } catch (e) { hl = null; }
  if (hl && handle) {
    var added = false;
    try { if (typeof hl.Add === 'function') { hl.Add(handle); added = true; } } catch (eAdd) { }
    if (!added) hl = null;
  }
  if (!hl) {
    try {
      hl = fb.CreateHandleList();
      if (hl && handle) hl.Add(handle);
    } catch (e2) { hl = null; }
  }
  return hl;
}

function fbTagName(k) {
  if (k === 'TRACK') return 'TRACKNUMBER';
  if (k === 'TRACKTOTAL') return 'TOTALTRACKS';
  if (k === 'DISCTOTAL') return 'TOTALDISCS';
  return k;
}

/* 标签字段：写文件（内置写入器）和写 metadb 两边共用，避免两处对不上 */
function buildTagFields(track, data) {
  var fields = {};
  var title = String((track && track.title) || '').trim();
  var artist = artistText(track).trim();
  var album = String((track && track.album) || '').trim();
  var date = dateOf(track);
  var genre = genreOf(track);
  var lyric = String((data && data.lyric) || '').trim();
  if (title) fields.TITLE = title;
  if (artist) fields.ARTIST = artist;
  if (album) fields.ALBUM = album;
  if (date) fields.DATE = date;
  if (genre) fields.GENRE = genre;
  if (lyric) fields.LYRICS = lyric;

  /* 苹果 / 腾讯补出来的字段覆盖在上面（勾了哪个就只来哪个）。
     foobar 认的是 TRACKNUMBER / TOTALTRACKS / TOTALDISCS，不是 Mp3tag 那套
     TRACK / TRACKTOTAL，这里转一道，免得多出一堆自定义字段。 */
  var extra = (data && data.fields) || null;
  if (extra) {
    Object.keys(extra).forEach(function (k) {
      var v = extra[k] == null ? '' : String(extra[k]).trim();
      if (v) fields[fbTagName(k)] = v;
    });
  }

  return fields;
}

function writeTagsByFoobar(handle, track, data) {
  if (!handle) return { ok: false, reason: '还没进播放列表' };
  if (typeof FbMetadbHandleList === 'undefined') {
    return { ok: false, reason: '当前 JSplitter 没有 FbMetadbHandleList' };
  }

  var fields = buildTagFields(track, data);
  var keys = Object.keys(fields);
  if (!keys.length) return { ok: false, reason: '没有可写的字段' };

  var hl = fbHandleListOf(handle);
  if (!hl) return { ok: false, reason: '拿不到 FbMetadbHandleList' };

  try {
    hl.UpdateFileInfoFromJSON(JSON.stringify(fields));
  } catch (e) {
    return { ok: false, reason: 'UpdateFileInfoFromJSON：' + ((e && e.message) || e) };
  }

  return { ok: true, fields: keys.length };
}

function embedCover(handle, track, dest, data) {
  if (!EMBED_COVER) return Promise.resolve({ ok: false, skipped: true, reason: '没开启封面嵌入（lx.embedCover=0）' });
  var cf = String((data && data.cover) || '');
  if (!cf || !fileReady(cf)) return Promise.resolve({ ok: false, reason: '没取到封面（网络没拿到图）' });

  var path = String(dest || '');
  if (!path) {
    try { path = String(handle && handle.Path || ''); } catch (e) { path = ''; }
  }
  if (!path) return attachImageAsync(handle, cf, '没有缓存文件路径');

  var fields = {
    TITLE: String((track && track.title) || ''),
    ARTIST: artistText(track),
    ALBUM: String((track && track.album) || ''),
    DATE: dateOf(track),
    GENRE: genreOf(track),
    LYRICS: String((data && data.lyric) || '')
  };
  var xf = (data && data.fields) || null;
  if (xf) {
    Object.keys(xf).forEach(function (k) {
      var v = xf[k] == null ? '' : String(xf[k]).trim();
      if (v) fields[k] = v;
    });
  }

  return new Promise(function (resolve) {
    var tries = 0;
    (function attempt() {
      var js = null;
      try { js = embedCoverToFile(track, path, cf, fields); }
      catch (e) { js = { ok: false, reason: (e && e.message) || String(e) }; }
      if (js && js.ok) { resolve(js); return; }

      if (js && js.busy && ++tries < 3) { setTimeout(attempt, 180); return; }

      NM.lx.pushLog('warn', '内置写入器没成功（' + ((js && js.reason) || '未知') + '），改试 PowerShell');

      if (tagScriptPath()) {
        writeTags(track, path, data).then(function (r) {
          if (r && r.ok && r.cover) resolve({ ok: true, how: 'PowerShell 写入器' });
          else resolve(attachImageAsync(handle, cf, (r && r.reason) || 'PowerShell 写入器没写入封面'));
        }, function (e) {
          resolve(attachImageAsync(handle, cf, (e && e.message) || 'PowerShell 写入器异常'));
        });
        return;
      }

      resolve(attachImageAsync(handle, cf, '内置写入器：' + ((js && js.reason) || '失败')));
    })();
  });
}

function attachImageAsync(handle, coverFile, why) {
  var pre = why ? why + '；' : '';
  if (!handle || typeof FbMetadbHandleList === 'undefined') {
    return Promise.resolve({ ok: false, reason: pre + '没有 FbMetadbHandleList' });
  }
  var hl = fbHandleListOf(handle);
  if (!hl || typeof hl.AttachImage !== 'function') {
    return Promise.resolve({ ok: false, reason: pre + '组件没有 AttachImage' });
  }

  var ok = false;
  try { ok = hl.AttachImage(coverFile, 0) !== false; } catch (e) { ok = false; }
  if (!ok) return Promise.resolve({ ok: false, reason: pre + 'AttachImage 调用失败' });

  return new Promise(function (resolve) {
    setTimeout(function () {
      try { hl.RefreshStats(); } catch (e) {}
      resolve({ ok: true, how: 'AttachImage（异步）' });
    }, 700);
  });
}

/* 播放列表项数。各家宿主签名不一样，这里依次试：
     Spider Monkey Panel : plman.PlaylistItemCount(playlistIndex)  方法
     JScript Panel       : plman.PlaylistItemCount                 属性（当前列表）
                           plman.GetPlaylistItemCount(playlistIndex) 方法
   原来直接写 plman.PlaylistItemCount(idx)，属性型的宿主会在这一步抛异常，
   被外面的 try/catch 吞掉后一律返回 -1 —— 于是「查找已有项」永远查不到，
   每次播放都当成新的一项加进列表，这就是同名项越堆越多的根因。
   返回 -1 表示拿不到（调用方按 0 处理）。 */
function lxItemCount(idx) {
  var n = null;
  try { n = plman.GetPlaylistItemCount(idx); } catch (e1) { n = null; }
  if (typeof n === 'number' && n >= 0) return n;
  try { n = plman.PlaylistItemCount(idx); } catch (e2) { n = null; }
  if (typeof n === 'number' && n >= 0) return n;
  try { n = plman.PlaylistItemCount; } catch (e3) { n = null; }
  if (typeof n === 'number' && n >= 0) return n;
  return -1;
}

/* 一次取出这个播放列表里所有项的路径。
   GetPlaylistItems 返回的不是 JS 数组，而是 FbMetadbHandleList 这类容器对象
   （有 Count / Item(i)，有的还提供 Convert() 转成数组）—— 直接取 .length
   永远拿不到东西，这就是之前「项数读得到、路径全是空」的原因。
   所以依次试：Convert() → Count/Item → 逐个 GetPlaylistItemHandle。 */

function lxPathOfHandle(h) {
  var p = '';
  try { p = h ? String(h.Path || '') : ''; } catch (e0) { p = ''; }
  if (!p) { try { p = h ? String(h.RawPath || '') : ''; } catch (e1) { p = ''; } }
  return p;
}

function lxPlaylistPaths(idx) {
  var out = [];
  if (idx == null || idx < 0) return out;

  var list = null;
  try { list = plman.GetPlaylistItems(idx); } catch (eL) { list = null; }

  if (list) {
    /* ① Convert() → JS 数组 */
    try {
      var arr = (typeof list.Convert === 'function') ? list.Convert() : null;
      if (arr && typeof arr.length === 'number' && arr.length > 0) {
        out = [];
        for (var a = 0; a < arr.length; a++) out.push(lxPathOfHandle(arr[a]));
        if (out.length) return out;
      }
    } catch (e1) { }

    /* ② Count + Item(i) */
    try {
      var cnt = 0;
      try { cnt = Number(list.Count); } catch (e2) { cnt = 0; }
      if (!(cnt > 0)) { try { cnt = Number(list.Count()); } catch (e3) { cnt = 0; } }
      if (cnt > 0) {
        out = [];
        for (var i = 0; i < cnt; i++) {
          var h = null;
          try { h = list.Item(i); } catch (e4) { h = null; }
          if (!h) { try { h = list.get_Item(i); } catch (e5) { h = null; } }
          out.push(lxPathOfHandle(h));
        }
        if (out.length) return out;
      }
    } catch (e6) { }
  }

  /* ③ 逐个取 */
  var n = lxItemCount(idx);
  if (n < 0) n = 0;
  out = [];
  for (var k = 0; k < n; k++) {
    var pth = '';
    try { pth = lxPathOfHandle(plman.GetPlaylistItemHandle(idx, k)); } catch (e7) { pth = ''; }
    out.push(pth);
  }
  return out;
}

function playlistIndexOfPath(idx, path) {
  var low = String(path || '').toLowerCase();
  if (!low) return -1;
  var paths = lxPlaylistPaths(idx);
  for (var i = 0; i < paths.length; i++) {
    if (paths[i] && paths[i].toLowerCase() === low) return i;
  }
  return -1;
}

/* 从路径里取文件名并去掉扩展名。缓存文件名就是 docBase(track)，所以
   同名 = 同一首歌，这条对应关系不依赖 index.json，最可靠。 */
function lxBaseOfPath(p) {
  var s = String(p || '');
  if (!s) return '';
  s = s.replace(/[?#].*$/, '');          /* URL 的查询串 / 锚点不该算进文件名 */
  var i = Math.max(s.lastIndexOf('\\'), s.lastIndexOf('/'));
  var name = i >= 0 ? s.slice(i + 1) : s;
  return name.replace(/\.[A-Za-z0-9]{1,5}$/, '');
}

/* 按文件名找列表项。路径字符串比较会因为编码、分隔符、尾部差异整条走空，
   那时每次播放都当成新的一项加进去 —— 这就是同名项越堆越多的直接原因。 */
function playlistIndexOfBase(idx, base) {
  var b = String(base || '').toLowerCase();
  if (!b) return -1;
  var paths = lxPlaylistPaths(idx);
  for (var i = 0; i < paths.length; i++) {
    var pth = paths[i];
    if (!pth) continue;
    if (/^https?:\/\//i.test(pth)) continue;
    if (lxBaseOfPath(pth).toLowerCase() === b) return i;
  }
  return -1;
}

/* ===== 直链 -> 曲目 映射 =====
   播放列表里存的是带签名的直链，签名过期后再点就是 403，URL 本身救不回来。
   唯一能做的是「换一条新链播同一首歌」，前提是能反查出这是哪首。
   写进播放列表的那一刻 URL 和 track 都在手上，顺手记一条就够了。 */
var LX_URL_MAP = null;
var LX_URL_MAP_BASE = null;

function lxUrlMapFile() {
  var d = cacheDir();
  return d ? (d + '\\urlmap.json') : '';
}

function lxUrlMapLoad() {
  if (LX_URL_MAP) return LX_URL_MAP;
  LX_URL_MAP = {};
  LX_URL_MAP_BASE = null;
  var f = lxUrlMapFile();
  if (!f) return LX_URL_MAP;
  try {
    if (!utils.FileExists(f)) return LX_URL_MAP;
    var j = JSON.parse(String(utils.ReadTextFile(f, 65001) || '{}').replace(/^﻿/, ''));
    if (j && j.items && typeof j.items === 'object') LX_URL_MAP = j.items;
  } catch (e) { }
  return LX_URL_MAP;
}

/* 路径里去掉查询串后的文件名。只给媒体扩展名建索引，避免 tx.php 这类
   同名接口把不同歌曲串到一条记录上。 */
function lxUrlFileKey(u) {
  var s = String(u || '');
  if (!s) return '';
  s = s.replace(/[?#].*$/, '');
  try { s = decodeURIComponent(s); } catch (e0) { }
  var i = Math.max(s.lastIndexOf('\\'), s.lastIndexOf('/'));
  var n = (i >= 0 ? s.slice(i + 1) : s).toLowerCase();
  if (!n || !/\.(mp3|flac|m4a|aac|ogg|opus|wav|wma|ape)$/.test(n)) return '';
  return n;
}

function lxUrlMapBaseIndex() {
  if (LX_URL_MAP_BASE) return LX_URL_MAP_BASE;
  var out = {};
  var m = lxUrlMapLoad();
  Object.keys(m).forEach(function (k) {
    var b = lxUrlFileKey(k);
    if (b && !out[b]) out[b] = k;
  });
  LX_URL_MAP_BASE = out;
  return out;
}

/* 同一张直链可能因为编码 / 大小写 / 查询串写法不同对不上。
   先按原串、大小写、解码/编码变体找；静态媒体再按文件名兜底。 */
function lxUrlMapLookup(url) {
  var m = lxUrlMapLoad();
  var p = String(url || '');
  if (!p) return null;
  var cands = [p, p.toLowerCase()];
  try {
    var dec = decodeURIComponent(p);
    if (dec !== p) cands.push(dec, dec.toLowerCase());
  } catch (e1) { }
  try {
    var enc = encodeURI(p);
    if (enc !== p) cands.push(enc, enc.toLowerCase());
  } catch (e2) { }
  for (var i = 0; i < cands.length; i++) {
    var hit = m[cands[i]];
    if (hit && hit.tr) return hit;
  }
  var b = lxUrlFileKey(p);
  if (b) {
    var bk = lxUrlMapBaseIndex()[b];
    if (bk) {
      var hit2 = m[bk];
      if (hit2 && hit2.tr) return hit2;
    }
  }
  return null;
}

function lxUrlMapSave() {
  var f = lxUrlMapFile();
  if (!f) return;
  try {
    ensureFolder(dirOfFile(f));
    utils.WriteTextFile(f, JSON.stringify({ v: 1, items: LX_URL_MAP }));
  } catch (e) { }
}

/* 只留取链用得到的字段：raw 里是平台原始 JSON，不能丢 */
function lxSlimTrack(t) {
  var o = {};
  ['source', 'songmid', 'songId', 'mediaMid', 'albumId', 'id', 'hash', 'rid', 'types',
   'title', 'artist', 'album', 'duration', 'pic', 'cover', 'raw'].forEach(function (k) {
    if (t[k] != null) o[k] = t[k];
  });
  return o;
}

/* 把一条直链的曲目信息写进 nowplaying/info.json。
   以前只有桥推的 m3u8 会批量写这张表，单曲试听只进 urlmap；
   右栏 / Eole 的 lxInfoOf 按 info.json 的 items 找歌手歌名，单曲试听因此查不到。 */
function nowInfoRemember(url, track) {
  var u = String(url || '');
  if (!u || !/^https?:\/\//i.test(u) || !track) return;
  var artist = '';
  try { artist = String(track.artist || ''); } catch (e0) { artist = ''; }
  var title = String(track.title || '');
  if (!artist && !title) return;
  var db = nowInfoRead();
  if (!db.items) db.items = {};
  db.items[u.toLowerCase()] = {
    artist: artist,
    title: title,
    album: String(track.album || ''),
    cover: String(track.cover || track.pic || ''),
    ts: Date.now()
  };
  var keys = Object.keys(db.items);
  if (keys.length > NOW_ITEMS_MAX) {
    keys.sort(function (a, b) { return (Number(db.items[b].ts) || 0) - (Number(db.items[a].ts) || 0); });
    keys.slice(NOW_ITEMS_MAX).forEach(function (k) { delete db.items[k]; });
  }
  try { nowInfoWrite(db); } catch (e1) { }
}

/* 入队时记一份「地址 -> 曲目」。
   入队的歌不是「刚点的那首」，LAST_PLAY_URL 不会指向它；等队列轮到它时，
   广播判定和封面挂载都靠 LAST_PLAY_URL 比对，一律判不过，于是就出现
   「能播、但没歌手歌名也没封面」。这里按地址反查，切歌时把它认回来。 */
var LX_QUEUED = {};
var LX_QUEUED_MAX = 300;

function lxQueueRemember(url, track) {
  var k = String(url || '').toLowerCase();
  if (!k || !track) return;
  try { LX_QUEUED[k] = lxSlimTrack(track); } catch (e) { return; }
  var keys = Object.keys(LX_QUEUED);
  var over = keys.length - LX_QUEUED_MAX;
  if (over > 0) {
    for (var i = 0; i < over && i < keys.length; i++) delete LX_QUEUED[keys[i]];
  }
}

function lxUrlMapPut(url, track) {
  var u = String(url || '');
  if (!track || !/^https?:\/\//i.test(u)) return;
  var m = lxUrlMapLoad();
  try {
    m[u] = { t: Date.now(), tr: lxSlimTrack(track) };
  } catch (e) { return; }
  LX_URL_MAP_BASE = null;
  var keys = Object.keys(m);
  if (keys.length > 400) {
    keys.sort(function (a, b) { return (m[b].t || 0) - (m[a].t || 0); });
    keys.slice(400).forEach(function (k) { delete m[k]; });
  }
  lxUrlMapSave();
}

/* 直链有效期：各平台短则 20 分钟、长不过两三小时。留着过期的项，
   点它就是 403，所以超过 30 分钟就当成可能失效，直接从播放列表摘掉。 */
var LX_URL_TTL = 30 * 60 * 1000;
var LX_URL_MAP_MAX = 100;
var lxSweepAt = 0;

/* ===== 选中状态保护 =====
   「洛雪音源」这个列表的几处清理（过期直链 / 只留最近 N 条 / 失效缓存）
   都是 ClearPlaylistSelection + RemovePlaylistSelection 干的，顺手就把用户
   在这个列表里点选的项整体抹掉了 —— 而且这几处都在切歌后被触发，
   所以表现是「刚点中，切首歌就全没了」，看上去就像项目点不上。
   做法：清理前记住被选中的路径，删完按路径找回新索引重新选上。 */
function lxSnapshotSelection(idx) {
  var snap = { idx: idx, paths: [], focusPath: '' };
  if (idx == null || idx < 0) return snap;
  try {
    var n = lxItemCount(idx);
    if (n <= 0) return snap;
    for (var i = 0; i < n; i++) {
      var sel = false;
      try { sel = plman.IsPlaylistItemSelected(idx, i); } catch (e1) { sel = false; }
      if (!sel) continue;
      var h = null;
      try { h = plman.GetPlaylistItemHandle(idx, i); } catch (e2) { h = null; }
      var p = lxPathOfHandle(h);
      if (p) snap.paths.push(p);
    }
    try {
      var fi = plman.GetPlaylistFocusItemIndex(idx);
      if (fi >= 0 && fi < n) snap.focusPath = lxPathOfHandle(plman.GetPlaylistItemHandle(idx, fi));
    } catch (e3) { }
  } catch (e4) { }
  return snap;
}

function lxRestoreSelection(snap) {
  if (!snap || !snap.paths.length) return 0;
  var idx = snap.idx;
  var restored = 0, focusRow = -1;
  try {
    if (idx == null || idx < 0 || idx >= plman.PlaylistCount) return 0;
    var want = {};
    for (var k = 0; k < snap.paths.length; k++) want[snap.paths[k]] = 1;
    var n = lxItemCount(idx);
    for (var i = 0; i < n; i++) {
      var h = null;
      try { h = plman.GetPlaylistItemHandle(idx, i); } catch (e1) { h = null; }
      var p = lxPathOfHandle(h);
      if (!p || !want[p]) continue;
      try { plman.SetPlaylistSelectionSingle(idx, i, true); } catch (e2) { continue; }
      if (focusRow < 0 || (snap.focusPath && p === snap.focusPath)) focusRow = i;
      restored++;
    }
    if (focusRow > -1) {
      try { plman.SetPlaylistFocusItem(idx, focusRow); } catch (e3) { }
    }
  } catch (e4) { }
  return restored;
}

function lxSweepStaleUrls(force) {
  var now = Date.now();
  if (!force && now - lxSweepAt < 60 * 1000) return;   /* 一分钟内不重复扫 */
  lxSweepAt = now;

  var m = lxUrlMapLoad();
  var keys = Object.keys(m);
  if (!keys.length) return;

  /* 试听列表里的 URL 即便过了 30 分钟也不删它的曲目映射：
    点它时还要靠这份记录重新取链（见 playTryPath） */
  var keepTry = {};
  try {
    var tidx = playlistIndexByName(PLAYLIST_TRY, false);
    if (tidx >= 0) {
      var tps = lxPlaylistPaths(tidx);
      for (var ti = 0; ti < tps.length; ti++) {
        var tu = String(tps[ti] || '').toLowerCase();
        if (tu) keepTry[tu] = 1;
      }
    }
  } catch (eTK) { }

  var idx = -1;
  try { idx = plman.FindPlaylist(PLAYLIST_NAME); } catch (e0) { idx = -1; }

  /* 正在播的那一项永远留着：单曲循环超过 30 分钟时把它删掉会打乱列表状态 */
  var playingPath = '';
  if (idx >= 0) {
    try {
      if (plman.PlayingPlaylist === idx && plman.PlayingItemIndex >= 0) {
        var ph = plman.GetPlaylistItemHandle(idx, plman.PlayingItemIndex);
        if (ph) playingPath = String(ph.Path || '');
      }
    } catch (e1) { }
  }

  var dead = {};
  keys.forEach(function (k) {
    if (k === playingPath) return;
    var it = m[k] || {};
    if (now - (Number(it.t) || 0) > LX_URL_TTL) dead[k] = 1;
  });

  /* 超出上限的按时间从旧到新补刀 */
  var alive = [];
  keys.forEach(function (k) { if (!dead[k]) alive.push(k); });
  if (alive.length > LX_URL_MAP_MAX) {
    alive.sort(function (a, b) { return (Number(m[a].t) || 0) - (Number(m[b].t) || 0); });
    var over = alive.length - LX_URL_MAP_MAX;
    for (var oi = 0; oi < over; oi++) {
      if (alive[oi] === playingPath) continue;
      if (keepTry[String(alive[oi]).toLowerCase()]) continue;   /* 试听项要留着映射 */
      dead[alive[oi]] = 1;
    }
  }

  var deadKeys = Object.keys(dead);
  if (!deadKeys.length) return;

  /* 从「洛雪音源」播放列表里摘掉 */
  var removed = 0;
  if (idx >= 0) {
    var n = 0;
    try { n = lxItemCount(idx); } catch (e2) { n = 0; }
    var bad = [];
    for (var i = 0; i < n; i++) {
      var h = null;
      try { h = plman.GetPlaylistItemHandle(idx, i); } catch (e3) { h = null; }
      if (!h) continue;
      var pth = '';
      try { pth = String(h.Path || ''); } catch (e4) { pth = ''; }
      if (pth && dead[pth]) bad.push(i);
    }
    if (bad.length) {
      var selSnap = lxSnapshotSelection(idx);
      try {
        plman.UndoBackup(idx);
        plman.ClearPlaylistSelection(idx);
        for (var b = 0; b < bad.length; b++) {
          try { plman.SetPlaylistSelectionSingle(idx, bad[b], true); } catch (e5) { }
        }
        plman.RemovePlaylistSelection(idx, false);
        removed = bad.length;
      } catch (e6) { removed = 0; }
      lxRestoreSelection(selSnap);
    }
  }

  deadKeys.forEach(function (k) {
    if (!keepTry[String(k).toLowerCase()]) delete m[k];
  });
  LX_URL_MAP_BASE = null;
  lxUrlMapSave();

  if (removed) {
    try {
      NM.lx.pushLog('info', '清理过期直链：' + removed + ' 条（超过 ' + Math.round(LX_URL_TTL / 60000) + ' 分钟）');
    } catch (e7) { }
  }
}

/* 播放列表里「我们自己写的项」只保留最近 N 条。
   本地文件（下完再播 / 边下边播第二次）没有过期时间，听一张专辑就堆十几条，
   而 TTL 那条只认 http 直链，管不到它们 —— 所以这里改成按条数裁：
   本地项 + 直链项一起算，超出上限的从最老的开始删。 */
var LX_LIST_KEEP = 30;
var lxTrimBusy = false;

/* 这一项是不是面板自己加进去的：直链查 urlmap，本地文件查缓存索引。
   都不是（用户自己拖进来的）就一律不动。 */
function lxItemIsOurs(path, um, paths) {
  var pth = String(path || '');
  if (!pth) return false;

  /* 这个列表是面板专用的（PLAYLIST_NAME，面板自己 FindOrCreate 出来的），
     里面的直链项一律算我们的 —— urlmap 只记录升级之后播过的，
     更早的项查不到，不这样兜一层就永远清不掉。 */
  if (/^https?:\/\//i.test(pth)) return true;

  var low = pth.toLowerCase();
  if (paths[low]) return true;

  /* 索引里没有也别放过：老版本下的文件、索引被清过的文件都查不到 key，
     但它们的路径就在缓存目录下面，那必然是面板放的。 */
  var dirs = [];
  try { dirs.push(String(cacheDir() || '')); } catch (e1) { }
  try { dirs.push(String(cacheRoot() || '')); } catch (e2) { }
  for (var i = 0; i < dirs.length; i++) {
    var d = dirs[i].replace(/[\\\/]+$/, '').toLowerCase();
    if (d.length < 4) continue;                 /* 光秃秃的盘符不当依据 */
    if (low.indexOf(d + '\\') === 0 || low.indexOf(d + '/') === 0) return true;
  }
  return false;
}

function lxTrimPlaylist(idx) {
  if (idx == null || idx < 0 || lxTrimBusy) return 0;

  var allPaths = lxPlaylistPaths(idx);
  var n = allPaths.length;
  if (n <= LX_LIST_KEEP) return 0;

  var um = null, paths = null;
  try { um = lxUrlMapLoad(); } catch (eU) { um = {}; }
  try { paths = lxPathKeyMap(); } catch (eP) { paths = {}; }

  /* 正在播的那一项永远不删：删掉它会让列表状态错乱 */
  var playingItem = -1;
  try {
    if (plman.PlayingPlaylist === idx) playingItem = plman.PlayingItemIndex;
  } catch (e1) { }

  var ours = [];
  for (var i = 0; i < n; i++) {
    var pth = allPaths[i] || '';
    if (!pth) continue;
    if (lxItemIsOurs(pth, um, paths)) ours.push(i);
  }

  var over = ours.length - LX_LIST_KEEP;
  if (over <= 0) return 0;

  /* ours 是按列表顺序升序的，也就是从老到新 —— 从前面拿就是要删的 */
  var bad = [];
  for (var k = 0; k < ours.length && bad.length < over; k++) {
    if (ours[k] === playingItem) continue;
    bad.push(ours[k]);
  }
  if (!bad.length) return 0;

  lxTrimBusy = true;
  var removed = 0;
  var selSnap = lxSnapshotSelection(idx);
  try {
    var cntBefore = 0;
    try { cntBefore = lxItemCount(idx); } catch (eB) { cntBefore = 0; }
    plman.UndoBackup(idx);
    plman.ClearPlaylistSelection(idx);
    for (var b = 0; b < bad.length; b++) {
      try { plman.SetPlaylistSelectionSingle(idx, bad[b], true); } catch (e3) { }
    }
    plman.RemovePlaylistSelection(idx, false);
    /* 回读确认：删完不数一遍，删失败也会当成成功，下次又加一条，越堆越多 */
    var cntAfter = cntBefore;
    try { cntAfter = lxItemCount(idx); } catch (eA) { cntAfter = cntBefore; }
    removed = cntBefore - cntAfter;
  } catch (e4) { removed = 0; }
  lxTrimBusy = false;
  lxRestoreSelection(selSnap);

  if (removed > 0) {
    try {
      NM.lx.pushLog('info', '播放列表只保留最近 ' + LX_LIST_KEEP + ' 条，已清掉 ' + removed + ' 条');
    } catch (e5) { }
    try { lxPathKeyCache = null; } catch (e6) { }
  } else if (bad.length) {
    try { NM.lx.pushLog('warn', '播放列表裁剪没生效（选中 ' + bad.length + ' 条，实际删掉 0 条）'); } catch (e7) { }
  }
  return removed;
}

function lxUrlMapGet(url) {
  var hit = lxUrlMapLookup(url);
  if (!hit || !hit.tr) return null;
  var tr = hit.tr;
  return (tr.songmid || tr.id || tr.hash || tr.rid) ? tr : null;
}

/* ===== 同一首歌在列表里只留一条 =====
   本地项原来只按「完整路径」去重，可同一首曲目可能落下好几个文件：
   换过音质、扩展名被修正过、或者旧直链和本地各一条 —— 路径不同就匹配不上，
   于是列表里堆一串同名项。这里改成按曲目身份（source + songmid）去重。 */
var lxPathKeyCache = null, lxPathKeyAt = 0;

/* 本地路径(小写) -> "source|songmid|quality"，来源是缓存索引 */
function lxPathKeyMap() {
  var now = Date.now();
  if (lxPathKeyCache && now - lxPathKeyAt < 30000) return lxPathKeyCache;
  var out = {};
  try {
    var ci = cacheIndex();
    Object.keys(ci).forEach(function (k) {
      var it = ci[k];
      if (!it || !it.f) return;
      var abs = '';
      try { abs = cacheAbsPath(it.f); } catch (e) { abs = ''; }
      if (abs) out[abs.toLowerCase()] = k;
    });
  } catch (e) { }
  lxPathKeyCache = out;
  lxPathKeyAt = now;
  return out;
}

function lxTrackIdOf(t) {
  if (!t) return '';
  var id = t.songmid || t.id || t.hash || t.rid || '';
  return id ? (String(t.source || '') + '|' + id) : '';
}

/* 删掉列表里「同一首歌、但不是 keepPath 那一条」的项，正在播的永远跳过 */
function lxDedupeTrack(idx, track, keepPath) {
  var id = lxTrackIdOf(track);
  if (!id) return 0;
  var allPaths = lxPlaylistPaths(idx);
  var n = allPaths.length;
  if (n < 2) return 0;

  var um = lxUrlMapLoad();
  var paths = lxPathKeyMap();
  var keepLow = String(keepPath || '').toLowerCase();
  /* 本地文件名就是 docBase(track)，所以这个比对不依赖缓存索引 */
  var baseWanted = '';
  try { baseWanted = docBase(track).toLowerCase(); } catch (eBW) { baseWanted = ''; }

  var playingItem = -1;
  try {
    if (plman.PlayingPlaylist === idx) playingItem = plman.PlayingItemIndex;
  } catch (e0) { }

  var bad = [];
  var keepIdx = -1;            /* 同路径的第一条要留着，其余同路径的才删 */

  /* 正在播的那条如果就是 keepPath，它本身就是「要留的那条」，
     别再另外保一条，否则同路径会剩两条 */
  if (playingItem >= 0 && keepLow) {
    var ppth = allPaths[playingItem] || '';
    if (ppth && ppth.toLowerCase() === keepLow) keepIdx = playingItem;
  }

  for (var i = 0; i < n; i++) {
    if (i === playingItem) continue;
    var pth = allPaths[i] || '';
    if (!pth) continue;

    if (pth.toLowerCase() === keepLow) {
      if (keepIdx < 0) { keepIdx = i; continue; }
      bad.push(i);             /* 同一条路径被加了好几遍 */
      continue;
    }

    var other = '';
    if (/^https?:\/\//i.test(pth)) {
      var rec = um[pth];
      if (rec && rec.tr) other = lxTrackIdOf(rec.tr);
    } else {
      var ck = paths[pth.toLowerCase()];
      if (ck) {
        var seg = String(ck).split('|');
        other = seg[0] + '|' + seg[1];
      } else if (baseWanted && lxBaseOfPath(pth).toLowerCase() === baseWanted) {
        /* 索引里没有这个文件（老版本下的、索引被清过）也要认得出来：
           缓存文件名就是 docBase(track)，一样就是同一首 */
        other = id;
      }
    }
    if (other && other === id) bad.push(i);
  }
  if (!bad.length) return 0;

  var removed = 0;
  var selSnap = lxSnapshotSelection(idx);
  try {
    var cntBefore = 0;
    try { cntBefore = lxItemCount(idx); } catch (eB) { cntBefore = 0; }
    plman.UndoBackup(idx);
    plman.ClearPlaylistSelection(idx);
    for (var b = 0; b < bad.length; b++) {
      try { plman.SetPlaylistSelectionSingle(idx, bad[b], true); } catch (e2) { }
    }
    plman.RemovePlaylistSelection(idx, false);
    /* 回读确认：原来直接 removed = bad.length 是「以为删了」，
       删失败时日志照样报成功，而下一次又会 AddLocations 一条，越堆越多 */
    var cntAfter = cntBefore;
    try { cntAfter = lxItemCount(idx); } catch (eA) { cntAfter = cntBefore; }
    removed = cntBefore - cntAfter;
    if (removed < bad.length) {
      NM.lx.pushLog('warn', '去重只删掉 ' + removed + '/' + bad.length + ' 条（列表可能正在播放或被锁定）');
    }
  } catch (e3) { removed = 0; }
  lxRestoreSelection(selSnap);
  return removed;
}

/* 本次新增的那一段整体挪到列表头（后加入的排前面）。
   from = 加之前的条数；返回新增项的新索引（挪成功就是 0，失败退回原位置）。 */
function playlistNewestFirst(idx, from) {
  try {
    var cnt = lxItemCount(idx);
    if (!(cnt > from) || from <= 0) return from;
    var items = [], i;
    for (i = from; i < cnt; i++) items.push(i);
    plman.ClearPlaylistSelection(idx);
    plman.SetPlaylistSelection(idx, items, true);
    var ok = plman.MovePlaylistSelection(idx, -from);
    if (ok === false) return from;
    return 0;
  } catch (e) {
    NM.lx.pushLog('warn', '列表置顶失败：' + ((e && e.message) || e));
    return from;
  }
}

/* 列表超过上限就从尾部（最旧）删掉多余的；正在播的那一项跳过 */
function playlistTrimOver(idx, max) {
  try {
    var cnt = lxItemCount(idx);
    if (!(max > 0) || cnt <= max) return 0;
    var playIdx = -1;
    try {
      if (Number(plman.PlayingPlaylist) === Number(idx)) playIdx = Number(plman.PlayingItemIndex);
    } catch (eP) { playIdx = -1; }
    var items = [], i;
    for (i = max; i < cnt; i++) { if (i !== playIdx) items.push(i); }
    if (!items.length) return 0;
    plman.ClearPlaylistSelection(idx);
    plman.SetPlaylistSelection(idx, items, true);
    plman.RemovePlaylistSelection(idx, false);
    return items.length;
  } catch (e) { return 0; }
}

var OLD_MIGRATED = false;

/* 启动迁移：老的「洛雪音源」直接改名成「洛雪缓存音乐」 */
function migrateOldPlaylist() {
  if (OLD_MIGRATED) return;
  OLD_MIGRATED = true;
  try {
    if (plman.FindPlaylist(PLAYLIST_NAME) >= 0) return;
    var old = plman.FindPlaylist(PLAYLIST_OLD);
    if (old < 0) return;
    if (plman.RenamePlaylist(old, PLAYLIST_NAME)) {
      NM.lx.pushLog('info', '播放列表「' + PLAYLIST_OLD + '」已改名「' + PLAYLIST_NAME + '」');
    }
  } catch (e) {}
}

function addToFoobar(url, enqueue, track, q, local, opts) {
  opts = opts || {};
  /* 显式指定的推送列表优先；否则按播放目标分：本地文件进缓存列表，直链进试听列表 */
  var pname = opts.playlistName || (local ? PLAYLIST_NAME : PLAYLIST_TRY);
  var idx;
  try {
    idx = plman.FindOrCreatePlaylist(pname, true);
  } catch (e) {
    setStatus('创建播放列表失败：' + ((e && e.message) || e), true);
    finishOnce(opts, false, '创建播放列表失败');
    return;
  }

  /* 缓存列表去重（同名/扩展名感知）；试听列表按要求只追加、不去重 */
  if (pname === PLAYLIST_NAME) {
    try {
      var dd = lxDedupeTrack(idx, track, url);
      if (dd) {
        NM.lx.pushLog('info', '播放列表去重：清掉 ' + dd + ' 条同名项（' + (track.title || '') + '）');
        lxPathKeyCache = null;
      }
    } catch (eDD) { }
  }

  if (local) {
    var at = playlistIndexOfPath(idx, url);
    /* 完整路径没对上时再按文件名找一次：同一个缓存文件不该因为路径写法有差异
       就被反复当成新的一项加进去 */
    if (at < 0) {
      try { at = playlistIndexOfBase(idx, docBase(track)); } catch (eFB) { at = -1; }
    }
    if (at >= 0) {
      if (!tokenAlive(opts.token)) { finishOnce(opts, false, '已被新的播放请求取消'); return; }
      try {
        plman.SetPlaylistFocusItem(idx, at);
        plman.SetPlaylistSelectionSingle(idx, at, true);
      } catch (e) {}
      if (!enqueue) {
        try {
          var rr = plman.ExecutePlaylistDefaultAction(idx, at);
          if (rr === -1) fb.Play();
        } catch (e2) { try { fb.Play(); } catch (e3) {} }
        setStatus('播放（缓存）：' + track.title + ' · ' + (QUALITY_LABEL[q] || q || ''));
        setTimeout(function () { refreshBackground(false); }, 80);
      } else if (!opts.silentStatus) {
        setStatus('已在「' + pname + '」里：' + track.title);
      }
      finishOnce(opts, true);
      return;
    }
  }

  var before = 0;
  try { before = lxItemCount(idx); } catch (e) {}

  /* 要加进列表的地址。入队和播放用的是同一个值，区别只在 LAST_PLAY_URL
     要不要记 —— 那是「我刚点的是哪首」的标记，纯入队不该改它。
     原来这里写成先判断再取 LAST_PLAY_URL 去 AddLocations，入队时
     LAST_PLAY_URL 还是上一首的值，于是队列里加进去的是上一首的地址，
     点它自然播不了（直链还会过期）。 */
  var addUrl = local ? String(url) : safeUrl(url);
  /* 记映射和广播曲目信息都用真正写进列表的 addUrl：
     播放器回读的 Path 是它，不是编码前的原串。 */
  if (!local) {
    try { lxUrlMapPut(addUrl, track); } catch (eUM) { }
    try { nowInfoRemember(addUrl, track); } catch (eNI) { }
  }
  if (!enqueue) LAST_PLAY_URL = addUrl;
  if (!enqueue && lastTrack === track) {
    var cfAdd = coverFileForTrack(track);
    if (cfAdd && fileReady(cfAdd)) {
      LAST_STREAM_COVER = cfAdd;
      LAST_STREAM_COVER_PATH = String(addUrl).toLowerCase();
    }
  }
  try {
    plman.AddLocations(idx, [addUrl], !enqueue);
  } catch (e) {
    setStatus('加入播放列表失败：' + ((e && e.message) || e), true);
    finishOnce(opts, false, '加入播放列表失败');
    return;
  }

  if (enqueue) {
    if (!opts.silentStatus) setStatus('已加入「' + pname + '」：' + track.title);
    /* 记下来，轮到它播时才能认出是哪首歌（见 lxQueueRemember 注释） */
    try {
      lxQueueRemember(url, track);
      if (addUrl !== url) lxQueueRemember(addUrl, track);
    } catch (eQR) { }
    /* 顺手把封面挂到刚加的那一项上：队列轮播时没有「刚点」这个时机，
       等它开播再挂就慢了半拍，别的面板早取过图了。 */
    setTimeout(function () {
      try {
        var cnt = lxItemCount(idx);
        if (cnt > before) {
          /* 入队的也要排到最前面，索引跟着变 */
          var top = playlistNewestFirst(idx, before);
          var hq = plman.GetPlaylistItemHandle(idx, top);
          if (hq) preAttachCover(track, hq);
          if (pname === PLAYLIST_TRY) {
            var cut = playlistTrimOver(idx, TRY_LIST_MAX);
            if (cut > 0) NM.lx.pushLog('info', '试听列表超上限，清掉最旧 ' + cut + ' 首');
          }
          rightInvalidate();
        }
      } catch (eQC) { }
    }, 300);
    finishOnce(opts, true);
    return;
  }

  /* 加完项再排一次裁剪。放在 3 秒后是因为此刻 item 索引还在用，
     这会儿删前面的项会让 afterAdded 里的 handle 取错 */
  setTimeout(function () {
    try {
      if (pname === PLAYLIST_TRY) {
        var cut = playlistTrimOver(idx, TRY_LIST_MAX);
        if (cut > 0) NM.lx.pushLog('info', '试听列表超上限，清掉最旧 ' + cut + ' 首');
      } else {
        lxTrimPlaylist(idx);
      }
    } catch (eTp3) { }
    try { rightInvalidate(); } catch (eRI) { }
  }, 3000);

  setStatus('正在添加到播放列表…');
  var tries = 0;
  (function waitAdded() {
    var count = 0;
    try { count = lxItemCount(idx); } catch (e) {}
    if (count > before) {
      /* 后加入的排最前面 */
      var top = playlistNewestFirst(idx, before);
      try { rightInvalidate(); } catch (eRI2) { }
      afterAdded(idx, top);
      return;
    }
    if (++tries > 50) {
      setStatus('加入播放列表超时，请检查播放列表状态', true);
      finishOnce(opts, false, '加入播放列表超时');
      return;
    }
    setTimeout(waitAdded, 100);
  })();

  function afterAdded(idx, item) {
    var handle = null;
    try { handle = plman.GetPlaylistItemHandle(idx, item); } catch (e) { handle = null; }

    function playNow() {
      if (!tokenAlive(opts.token)) { finishOnce(opts, false, '已被新的播放请求取消'); return; }
      try {
        plman.SetPlaylistFocusItem(idx, item);
        plman.SetPlaylistSelectionSingle(idx, item, true);
      } catch (e) {}
      try {
        var r = plman.ExecutePlaylistDefaultAction(idx, item);
        if (r === -1) fb.Play();
      } catch (e) {
        try { fb.Play(); } catch (e2) {}
      }
      setStatus((local ? '播放（缓存）：' : '播放：') + track.title + ' · ' + (QUALITY_LABEL[q] || q || ''));
      setTimeout(function () { refreshBackground(false); }, 80);
      finishOnce(opts, true);
    }

    /* 抢跑：列表项已就位、fb.Play() 还没发出去，先把封面挂上。
       别的面板是在 on_playback_new_track 里同步取图的，晚一步就赶不上；
       这里提前挂好，它那一问就有图。 */
    try { preAttachCover(track, handle); } catch (ePA) {}

    if (!opts.prep) { playNow(); return; }

    setStatus('正在写入标签：' + track.title + ' …');
    opts.prep.then(function (d) {
      if (!tokenAlive(opts.token)) { finishOnce(opts, false, '已被新的播放请求取消'); return; }

      if (PUSH_COVER && d && d.cover && opts.dest) {
        if (writeCoverSidecar(opts.dest, d.cover)) {
          NM.lx.pushLog('ok', '封面已推到音轨目录（cover.jpg）：' + (opts.name || ''));
        }
      }

      var r = writeTagsByFoobar(handle, track, { lyric: d && d.lyric });
      if (r && !r.ok) {
        NM.lx.pushLog('warn', 'foobar2000 写文本标签失败（' + ((r.reason) || '') + '）：' + opts.name);
      }

      var hadCover = !!(d && d.cover);
      if (!EMBED_COVER) {
        finish(r, { ok: true, skipped: true, how: '未嵌入封面' });
        return;
      }
      if (!hadCover) {
        finish(r, { ok: true, how: '无封面可写' });
        return;
      }
      setStatus('正在嵌入封面：' + track.title + ' …');
      embedCover(handle, track, opts.dest, d).then(function (c) {
        finish(r, c);
      }, function (e) {
        finish(r, { ok: false, reason: (e && e.message) || '嵌入封面异常' });
      });

      function finish(tr, c) {
        if (!tokenAlive(opts.token)) { finishOnce(opts, false, '已被新的播放请求取消'); return; }
        var byWriter = !!(c && c.ok && String(c.how || '').indexOf('AttachImage') < 0);
        var textOk = !!((tr && tr.ok) || byWriter);
        var coverOk = !!(c && c.ok);
        var coverSkipped = !!(c && c.skipped);
        if (opts.key != null) {
          var taggedOk = textOk && (coverSkipped || coverOk || !hadCover) ? 1 : 0;
          indexPut(opts.key, opts.rel || opts.name, taggedOk, (coverOk || !EMBED_COVER) ? 1 : 0);
        }
        if (coverSkipped) {
          if (textOk) NM.lx.pushLog('ok', '已写入标签（不嵌封面）：' + opts.name);
          else NM.lx.pushLog('warn', '标签写入失败（不影响播放）：' + ((tr && tr.reason) || ''));
        } else if (textOk && coverOk) {
          NM.lx.pushLog('ok', '已写入标签 + 内嵌封面（' + c.how + '）：' + opts.name);
        } else if (textOk) {
          NM.lx.pushLog('warn', '标签已写，封面未嵌入（' + ((c && c.reason) || '') + '）：' + opts.name);
        } else {
          NM.lx.pushLog('warn', '标签写入失败（不影响播放）：' + ((tr && tr.reason) || ''));
        }
        try { if (handle) handle.RefreshStats(); } catch (e) {}
        playNow();
      }
    }, function () {
      playNow();
    });
  }
}

function playCachedFile(track, dest, quality, enqueue, token, onDone, extra) {
  extra = extra || {};
  if (!enqueue) pushStreamCover(null);   /* 真的在播本地文件才撤掉流播那张封面 */
  var key = cacheKeyOf(track, quality);
  var hit = indexGet(key);
  var rel = relCachePath(dest);
  var name = baseName(dest);

  var ready = !!(hit && hit.tagged && Number(hit.v || 0) === TAG_VERSION &&
                 (hit.art || !EMBED_COVER));

  if (ready) {
    pushCoverTo(track, dest, null);
    addToFoobar(dest, enqueue, track, quality, true,
                { token: token, onDone: onDone, playlistName: extra.playlistName });
    return;
  }

  if (enqueue) {
    indexPut(key, rel, 0, 0);
    addToFoobar(dest, true, track, quality, true,
                { token: token, onDone: onDone, playlistName: extra.playlistName });
    return;
  }

  setStatus('正在准备封面与歌词：' + track.title + ' …');
  addToFoobar(dest, false, track, quality, true, {
    token: token,
    onDone: onDone,
    playlistName: extra.playlistName,
    key: key,
    name: name,
    rel: rel,
    dest: dest,
    prep: prepareTagData(track)
  });
}

function txNativeEnabled() {
  return String(getP('lx.txNative', '1')) !== '0';
}

function txTrialEnabled() {
  return String(getP('lx.txTrial', '1')) !== '0';
}

function raceTimeout(pr, ms) {
  return new Promise(function (resolve, reject) {
    var t = setTimeout(function () { reject(new Error('超时')); }, ms);
    pr.then(function (v) { clearTimeout(t); resolve(v); },
            function (e) { clearTimeout(t); reject(e); });
  });
}

function txResolve(track, want) {
  function byScript() {
    return NM.lx.resolve(track.source, buildMusicInfo(track), want || quality);
  }

  if (!track || track.source !== 'tx') return byScript();
  if (!txNativeEnabled()) return byScript();
  if (!NM.providers || typeof NM.providers.txUrl !== 'function') return byScript();

  return NM.providers.txUrl(track, want).then(function (nat) {
    if (!nat) return byScript();

    if (!nat.trial) {
      NM.lx.pushLog('ok', '内置取链 ' + nat.quality + '（' + track.title + '）');
      if (want && want !== 'auto' && want !== nat.quality) {
        NM.lx.pushLog('info', '腾讯免登录只给到 ' + nat.quality + '，想要 ' + want + ' 需要登录或换音源');
      }
      return nat;
    }

    if (!txTrialEnabled()) {
      var eNoTrial = new Error('这首歌腾讯只给 30 秒试听（VIP 专享），已关闭试听兜底');
      throw eNoTrial;
    }

    return raceTimeout(byScript(), 12000).then(function (r) {
      if (looksTrialUrl(r.url)) {
        NM.lx.pushLog('warn', '脚本也只给到 30 秒试听，改用官方试听：' + track.title);
        return nat;
      }
      NM.lx.pushLog('ok', '脚本取到了完整版，用脚本的：' + track.title);
      return r;
    }, function (e) {
      NM.lx.pushLog('warn', '脚本没解锁（' + ((e && e.message) || e) + '），改播 30 秒试听');
      return nat;
    });
  }, function (e) {
    NM.lx.pushLog('warn', '内置取链失败（' + ((e && e.message) || e) + '），改用音源脚本');
    return byScript();
  });
}

function playTrack(track, enqueue, opts) {
  if (!track) return;
  opts = opts || {};
  var token = opts.silent
    ? { kind: 'batch', id: (opts.batch != null ? opts.batch : batchSeq) }
    : { kind: 'play', id: ++playSeq };
  lastTrack = track;
  if (!enqueue) rememberCover(track, '');

  function dead() {
    if (tokenAlive(token)) return false;
    finishOnce(opts, false, '已被新的请求取消');
    return true;
  }

  /* 在线流播不查缓存（直链最快）；边下边播 / 下完再播优先播本地同名文件 */
  var pre0 = (playMode() === 'stream') ? null : cachedByName(track);
  if (pre0) {
    var q0 = quality;
    reuseCacheFile(track, q0, pre0.path);
    if (!enqueue) rememberCover(track, pre0.path);
    NM.lx.pushLog('info', '本地已有同名同扩展名缓存，直接播放：' + baseName(pre0.path));
    setStatus('播放缓存：' + track.title + ' · ' + baseName(pre0.path));
    playCachedFile(track, pre0.path, q0, enqueue, token, opts.onDone, { playlistName: opts.playlistName });
    return;
  }

  setStatus('正在取链：' + track.title + ' …');
  txResolve(track, quality).then(function (res) {
    if (dead()) return;

    if (res && looksTrialUrl(res.url)) res.trial = true;

    var enc = (NM.lx && typeof NM.lx.encryptedExt === 'function')
      ? NM.lx.encryptedExt(res.url) : '';
    if (enc) {
      NM.lx.pushLog('err', '取链返回加密格式 ' + enc + ' ' + (track.title || '') +
                    '：' + shortUrl(res.url));
      setLastProblem('音源返回的是加密格式 ' + enc + '，foobar2000 播不了：' +
                     (track.title || '') + '\n换一个音源脚本，或右键「换源」到别的平台。');
      setStatus('音源返回的是加密格式（' + enc + '），foobar2000 播不了（点底栏看原因）', true);
      finishOnce(opts, false, '加密格式 ' + enc);
      return;
    }

    var dest = (res.trial ? '' : (downloadEnabled() ? cachePathFor(track, res.quality, res.url) : ''));
    if (dest) ensureFolder(dirOfFile(dest));
    if (!enqueue) rememberCover(track, dest);

    if (dest) {
      var has = false;
      try { has = !!utils.FileExists(dest); } catch (e) { has = false; }
      if (has) {
        var sn0 = sniffAudio(dest);
        if (sn0.ok) {
          var fixed0 = ensureAudioExt(track, dest, sn0.kind, res.quality);
          playCachedFile(track, fixed0, res.quality, enqueue, token, opts.onDone, { playlistName: opts.playlistName });
          return;
        }
        NM.lx.pushLog('warn', '缓存不是音频（' + sn0.why + '），删掉重下：' + baseName(dest));
        dropCacheFile(dest, cacheKeyOf(track, res.quality));
      }
    }

    if (urlLacksTicket(res.url)) {
      var tmsg = badMediaHint(track, res.url);
      NM.lx.pushLog('err', '取链无效（vkey 为空）' + (track.title || '') + '：' + shortUrl(res.url));
      setLastProblem('取链无效：' + (track.title || '') + '\n' + tmsg);
      setStatus('平台没下发播放凭据（vkey 为空），链接必然 403（点底栏看原因）', true);
      finishOnce(opts, false, 'vkey 为空');
      return;
    }

    if (!dest) {
      if (res.trial) {
        NM.lx.pushLog('warn', 'VIP 歌曲，只播 30 秒试听：' + (track.title || ''));
        setStatus('VIP 歌曲：只播放 30 秒试听（换平台可听完整版）', true);
      }
      addToFoobar(res.url, enqueue, track, res.quality, false, { token: token, onDone: opts.onDone, playlistName: opts.playlistName });
      if (!enqueue) pushStreamCover(track);
      return;
    }

    if (playMode() === 'hybrid') {
      /* 边下边播：直链先丢进列表立刻响（foobar 对 http 源本来就是边缓冲边放），
         后台再落一份缓存 + 补标签，下次播这首就走本地文件。
         本次播放不受后台下载失败影响。 */
      NM.lx.pushLog('info', '边下边播，后台缓存：' + (track.title || ''));
      /* 边下边播算缓存音乐，进「洛雪缓存音乐」而不是试听列表 */
      addToFoobar(res.url, enqueue, track, res.quality, false,
                  { token: token, onDone: opts.onDone, playlistName: opts.playlistName || PLAYLIST_NAME });
      if (!enqueue) pushStreamCover(track);
      bgCacheTrack(track, res.url, dest, res.quality);
      return;
    }

    setStatus('正在缓存：' + track.title + ' …');
    var part = dest + '.part';
    NM.lx.download(safeUrl(res.url), part).then(function () {
      if (dead()) return;
      var ok = false;
      try { ok = utils.RenamePath(part, dest); } catch (e) {}
      if (!ok) {
        NM.lx.pushLog('warn', '缓存文件改名失败，改为直接播放');
        try { utils.RemovePath(part); } catch (e2) {}
        /* 这次本来就是「下完再播」，即便降级成直链，也留在缓存列表里 */
        addToFoobar(res.url, enqueue, track, res.quality, false,
                    { token: token, onDone: opts.onDone, playlistName: opts.playlistName || PLAYLIST_NAME });
        return;
      }

      var sn = sniffAudio(dest);
      if (!sn.ok) {
        NM.lx.pushLog('err', '缓存校验失败 ' + (track.title || '') + '：' + sn.why + '，' + shortUrl(res.url));
        dropCacheFile(dest, cacheKeyOf(track, res.quality));
        setLastProblem('下载回来的不是音频：' + (track.title || '') + '\n' +
                       sn.why + '\n\n' + badMediaHint(track, res.url));
        setStatus('平台返回的不是音频文件（点底栏看原因）', true);
        finishOnce(opts, false, sn.why);
        return;
      }
      playCachedFile(track, ensureAudioExt(track, dest, sn.kind, res.quality),
                     res.quality, enqueue, token, opts.onDone, { playlistName: opts.playlistName });
    }, function (e) {
      if (dead()) return;
      var emsg = (e && e.message) || String(e);
      NM.lx.pushLog('warn', '缓存失败：' + emsg + '，' + shortUrl(res.url));
      try { utils.RemovePath(part); } catch (e2) {}

      if (queryValue(res.url, 'vkey') !== null) {
        setLastProblem('下载失败：' + (track.title || '') + '\n' + emsg + '\n\n' + badMediaHint(track, res.url));
        setStatus('缓存失败，链接很可能被平台拒绝了（点底栏看原因）', true);
        finishOnce(opts, false, emsg);
        return;
      }
      /* 缓存模式下下载失败、降级播直链：仍归缓存列表 */
      addToFoobar(res.url, enqueue, track, res.quality, false,
                  { token: token, onDone: opts.onDone, playlistName: opts.playlistName || PLAYLIST_NAME });
    });
  }, function (e) {
    if (dead()) return;

    var pre = downloadEnabled() ? cachedFileFor(track, quality) : null;
    if (pre) {
      NM.lx.pushLog('warn', '取链失败，改播本地缓存：' + baseName(pre.path));
      setStatus('平台取链失败，播放本地缓存：' + track.title);
      playCachedFile(track, pre.path, pre.quality, enqueue, token, opts.onDone, { playlistName: opts.playlistName });
      return;
    }

    var msg = (e && e.message) || String(e);
    NM.lx.pushLog('err', '取链失败 ' + (track.title || '') + '（' + (track.source || '?') + '）：' + msg);
    setLastProblem('取链失败：' + (track.title || '') + '（' + (track.source || '?') + '）\n' + msg +
      (track.source === 'tx'
        ? '\n\n腾讯这次连内置取链也没给直链，通常是 VIP 专享 / 已下架 / 地区限制。\n'
          + '可以右键「换源」到其它平台播放，或者换一个音源脚本试试。'
        : ''));
    setStatus('取链失败：' + (track.title || '') + '（点状态栏看原因）', true);
    finishOnce(opts, false, msg);
  });
}

/* ===========================================================================
 * 后台缓存（边下边播用）
 * 播的是直链，下载器不支持进度/取消，所以这里只做「下完 → 校验 → 入索引 → 补标签」，
 * 不参与本次播放。同时最多两个任务，切歌再快也不会把带宽和硬盘拖死。
 * =========================================================================== */
var BG_CACHE_MAX = 2;
var bgActive = 0;
var bgQueue = [];
var bgInflight = {};

function bgCacheTrack(track, url, dest, quality, cb) {
  if (!track || !url || !dest) return false;
  var k = String(dest).toLowerCase();
  if (bgInflight[k]) return false;    /* 同一首连点两次，排一个就够了 */
  bgInflight[k] = 1;
  bgQueue.push({ track: track, url: url, dest: dest, quality: quality, cb: cb });
  bgPump();
  return true;
}

function bgPump() {
  while (bgActive < BG_CACHE_MAX && bgQueue.length) {
    bgActive++;
    (function (job) {
      // 成功、失败、甚至同步抛错都要把名额还回去，否则队列会卡死
      function release() {
        bgActive--;
        try { delete bgInflight[String(job.dest).toLowerCase()]; } catch (e) {}
        bgPump();
      }
      var pr;
      try { pr = bgRun(job); } catch (e) { pr = Promise.resolve(); }
      pr.then(release, release);
    })(bgQueue.shift());
  }
}

function bgRun(job) {
  var track = job.track, dest = job.dest;
  var key = cacheKeyOf(track, job.quality);
  var part = dest + '.bgpart';
  try { ensureFolder(dirOfFile(dest)); } catch (eE) {}

  return NM.lx.download(safeUrl(job.url), part).then(function () {
    var ok = false;
    try { ok = utils.RenamePath(part, dest); } catch (e) {}
    if (!ok) {
      try { utils.RemovePath(part); } catch (e2) {}
      NM.lx.pushLog('warn', '缓存文件改名失败：' + (track.title || ''));
      if (job.cb) job.cb(false, '改名失败');
      return;
    }

    var sn = sniffAudio(dest);
    if (!sn.ok) {
      dropCacheFile(dest, key);
      NM.lx.pushLog('warn', '缓存的不是音频（' + sn.why + '）：' + (track.title || ''));
      if (job.cb) job.cb(false, sn.why);
      return;
    }

    var path = ensureAudioExt(track, dest, sn.kind, job.quality);
    var rel = relCachePath(path);
    indexPut(key, rel, 0, 0);          // 先登记「文件在」，标签随后补
    NM.lx.pushLog('ok', '已缓存：' + baseName(path));
    setStatus('已缓存：' + (track.title || '') + '（下次直接播本地）');
    bgTagFile(track, path, key, rel, job.cb);
  }, function (e) {
    var msg = (e && e.message) || String(e);
    /* 别人正在下同一条时别去删它的临时文件，否则那边改名必然失败 */
    if (msg.indexOf('正在下载') < 0) {
      try { utils.RemovePath(part); } catch (e2) {}
    }
    NM.lx.pushLog('warn', '缓存失败（' + msg + '）：' + (track.title || ''));
    if (job.cb) job.cb(false, msg);
  });
}

/* 播的是直链，手上没有 metadb handle，所以走内置写入器直接改文件；
   内置写入器不认的格式（m4a 等）就留 tagged=0，下次播这首时用原来的链路补。 */
function bgTagFile(track, path, key, rel, cb) {
  function fin() { if (cb) { var f = cb; cb = null; f(true); } }
  if (!EMBED_COVER && !PUSH_COVER) { fin(); return; }
  prepareTagData(track).then(function (d) {
    if (PUSH_COVER && d && d.cover) {
      try { writeCoverSidecar(path, d.cover); } catch (eS) {}
    }
    if (!EMBED_COVER || !d || !d.cover) { fin(); return; }

    var r = null;
    try { r = embedCoverToFile(track, path, d.cover, buildTagFields(track, d)); }
    catch (e) { r = { ok: false, reason: (e && e.message) || String(e) }; }

    if (r && r.ok) {
      indexPut(key, rel, 1, 1);
      NM.lx.pushLog('ok', '已写入标签 + 封面：' + baseName(path));
    } else {
      NM.lx.pushLog('warn', '标签没写成（' + ((r && r.reason) || '内置写入器不支持') +
                    '），下次播放时再补：' + baseName(path));
    }
    fin();
  }, function () { fin(); });
}

/* ===========================================================================
 * 右键 / 行内「下载」：把曲目存进缓存目录并补标签，不播放；
 * 下载完成（或本来就在缓存）后计入「洛雪缓存音乐」，方便统一管理。
 * 和边下边播的后台缓存共用一条流水线（排队 / 最多两路 / 同名去重），
 * 区别只是不需要先把直链丢进播放列表。
 * =========================================================================== */
/* 右键「下载」之前先挑一档音质：只影响这一次下载，不动全局音质设置；
   上次挑的那档会记住（lx.dlQuality），下次默认勾在它上面。 */
function pickDownloadQuality(x, y, cb) {
  var last = propStr('lx.dlQuality', '');
  if (QUALITIES.indexOf(last) < 0) last = '';
  var cur = last || quality;

  var m = window.CreatePopupMenu();
  m.AppendMenuItem(MF_STRING | MF_GRAYED, 0, '选择下载音质（只影响这次下载）');
  for (var i = 0; i < QUALITIES.length; i++) {
    var q = QUALITIES[i];
    var label = (q === 'auto')
      ? '自动（按脚本能力挑最高的）'
      : (qualityName(q) + (qualityHint(q) ? '　' + qualityHint(q) : ''));
    if (q === qualityAll) label += '　← 跟全局一样';
    m.AppendMenuItem(MF_STRING | (q === cur ? MF_CHECKED : 0), 10 + i, label);
  }
  var sel = m.TrackPopupMenu(x, y);
  var idx = sel - 10;
  if (idx < 0 || idx >= QUALITIES.length) return false;
  var pick = QUALITIES[idx];
  setProp('lx.dlQuality', pick);
  cb(pick);
  return true;
}

/* 下载进缓存的曲目顺手记进「洛雪缓存音乐」：只加入、不播放。
   走 addToFoobar(local=true, enqueue=true)：它自带同名去重 / 置顶 / 封面挂载，
   开静默状态，避免刷屏。 */
function addCachedFileToPlaylist(path, track, q) {
  path = String(path || '');
  if (!path || !track) return false;
  try {
    addToFoobar(path, true, track, q || quality, true, { silentStatus: true });
    return true;
  } catch (e) {
    NM.lx.pushLog('warn', '缓存入列表失败：' + ((e && e.message) || e));
    return false;
  }
}

/* 下载完成后按曲目反查落盘路径再入列表；knownPath 有就直接用 */
function addCachedTrackToList(track, q, knownPath) {
  if (!track) return false;
  var path = String(knownPath || '');
  var realQ = q || quality;
  if (!path) {
    var hit = null;
    try { hit = cachedFileFor(track, realQ) || cachedByName(track); } catch (e) { hit = null; }
    if (hit && hit.path) {
      path = String(hit.path);
      if (hit.quality) realQ = hit.quality;
    }
  }
  if (!path) return false;
  return addCachedFileToPlaylist(path, track, realQ);
}

function downloadTracks(list, wantQ) {
  var q0 = wantQ || quality;
  list = (list || []).filter(function (t) { return t && t.title; });
  if (!list.length) { setStatus('没有可下载的曲目', true); return; }

  var todo = [], skippedItems = [];
  list.forEach(function (t) {
    var hit = null;
    try { hit = cachedFileFor(t, q0) || cachedByName(t); } catch (e) { hit = null; }
    if (hit) {
      skippedItems.push({ t: t, path: String(hit.path || ''), q: hit.quality || q0 });
      NM.lx.pushLog('info', '缓存里已有，跳过下载：' + (t.title || ''));
      return;
    }
    todo.push(t);
  });
  var skipped = skippedItems.length;

  /* 已经在缓存里的也要保证在「洛雪缓存音乐」里有一项 */
  skippedItems.forEach(function (it) {
    try { addCachedFileToPlaylist(it.path, it.t, it.q); } catch (eS) { }
  });

  if (!todo.length) {
    setStatus('已在缓存里，不用再下：' + skipped + ' 首（已加入「' + PLAYLIST_NAME + '」）');
    return;
  }

  var total = todo.length, done = 0, okN = 0, failN = 0;

  function finishOne(ok) {
    if (ok) okN++; else failN++;
    done++;
    if (done < total) {
      setStatus('下载中 ' + done + '/' + total + '（成功 ' + okN + '，失败 ' + failN + '）…');
      return;
    }
    var msg = '下载完成（' + qualityName(q0) + '）：成功 ' + okN + ' 首' +
              (failN ? '，失败 ' + failN + ' 首' : '') +
              (skipped ? '，已在缓存 ' + skipped + ' 首' : '');
    NM.lx.pushLog(failN ? 'warn' : 'ok', msg + '（' + (cacheDir() || '?') + '）');
    setStatus(msg, failN > 0);
  }

  var i = 0;
  function next() {
    if (i >= todo.length) return;
    var t = todo[i++];
    var fired = false;
    function once(ok) {
      if (fired) return;
      fired = true;
      /* 下载成功（含已在下载队列里被跳过的）→ 记进缓存列表，不自动播放 */
      if (ok) { try { addCachedTrackToList(t, q0); } catch (eAdd) { } }
      finishOne(ok);
    }
    /* 进队列之前就失败的（取链 / 试听 / 加密 / 没目录）在这里记一笔；
       真正下载失败的日志由后台缓存那边写，别重复 */
    function fail(why) {
      NM.lx.pushLog('warn', '下载失败（' + why + '）：' + (t.title || ''));
      once(false);
    }

    function queue(url, q) {
      var dest = '';
      try { dest = cachePathFor(t, q, url); } catch (e) { dest = ''; }
      if (!dest) { fail('缓存目录没定'); next(); return; }
      try { ensureFolder(dirOfFile(dest)); } catch (e2) {}
      if (!bgCacheTrack(t, url, dest, q, once)) {
        /* 这首正好已经在下载队列里了，不用再排一次 */
        NM.lx.pushLog('info', '这首正在下载，跳过：' + (t.title || ''));
        once(true);
      }
      next();
    }

    txResolve(t, q0).then(function (res) {
      if (!res || !res.url) { fail('没取到直链'); next(); return; }
      if (looksTrialUrl(res.url)) { fail('VIP 只有 30 秒试听'); next(); return; }
      var enc = (NM.lx && typeof NM.lx.encryptedExt === 'function') ? NM.lx.encryptedExt(res.url) : '';
      if (enc) { fail('加密格式 ' + enc); next(); return; }
      if (urlLacksTicket(res.url)) { fail('平台没下发 vkey'); next(); return; }
      queue(res.url, res.quality);
    }, function (e) {
      fail((e && e.message) || String(e));
      next();
    });
  }

  setStatus('开始下载 ' + total + ' 首到缓存（' + qualityName(q0) + '）' +
            (skipped ? '，另 ' + skipped + ' 首已在缓存' : '') + ' …');
  NM.lx.pushLog('info', '手动下载 ' + total + ' 首（' + qualityName(q0) + '）→ ' + (cacheDir() || '?'));
  next();
}

/* 行内「下载」按钮：一曲一按，直接开下。
   音质优先用右键下载时记住的那一档，没记过就跟全局音质；
   想临时换档仍走右键「下载到缓存」那条（会先弹音质菜单）。 */
function downloadOne(t) {
  if (!t || !t.title) { setStatus('这首没有歌名，下不了', true); return; }
  var q = propStr('lx.dlQuality', '');
  if (QUALITIES.indexOf(q) < 0) q = quality;
  downloadTracks([t], q);
}

function sourcesFailText() {
  var st = (NM.lx && NM.lx.state) || {};
  var out = [];
  out.push('音源脚本目录：' + (st.dir || '（没找到）'));
  try {
    out.push('模块目录：' + (NM.moduleDir || getP('lx.moduleDir', '') || '（没找到）'));
  } catch (e) {}
  if (st.error) out.push('加载错误：' + st.error);
  (st.runtimes || []).forEach(function (r) {
    if (!r.sources) out.push('× ' + r.name + '：' + (r.error || r.status || '未初始化'));
  });
  out.push('');
  out.push('排查：面板属性 lx.scriptDir / lx.moduleDir 可手动指定；');
  out.push('或把音源脚本放到「模块目录\resources」下，再右键「重新加载音源脚本」。');
  return out.join('\n');
}

function reloadSources(doneText) {
  setStatus('正在重新加载音源脚本…');
  NM.lx.loadAll({ delay: 30 }).then(function (runtimes) {
    var ok = (runtimes || []).filter(function (r) { return r.sources; }).length;
    if (ok) {
      setStatus((doneText ? doneText + '，' : '') + '音源已就绪：' + ok + ' 个脚本可用');
    } else {
      setLastProblem('没有可用的音源脚本\n' + sourcesFailText());
      setStatus((doneText ? doneText + '，但没有可用音源' : '没有可用的音源脚本') + '（点状态栏看原因）', true);
    }
    repaint();
  }, function (e) {
    setStatus('音源加载失败：' + ((e && e.message) || e), true);
  });
}

function trimDirPath(p) {
  return String(p == null ? '' : p).replace(/[\\\/]+$/, '');
}

function importTargetDir() {
  var custom = trimDirPath(String(getP('lx.scriptDir', '') || '').trim());
  if (custom) return custom;
  var active = trimDirPath(NM.lx.state && NM.lx.state.dir);
  if (active && /[\\\/](resources|sources)$/i.test(active)) return active;
  var mod = trimDirPath(NM.moduleDir || moduleDir || '');
  var std = sourcesDirFor(mod);
  if (std) return std;
  return active || mod;
}

function scriptDirForOpen() {
  var cands = [];
  var add = function (p) {
    var v = trimDirPath(String(p == null ? '' : p).trim());
    if (v && cands.indexOf(v) < 0) cands.push(v);
  };
  try { add(NM.lx && NM.lx.state && NM.lx.state.dir); } catch (e) {}
  try { add(getP('lx.scriptDir', '')); } catch (e2) {}
  try { add(importTargetDir()); } catch (e3) {}
  for (var i = 0; i < cands.length; i++) {
    var ok = false;
    try { ok = !!utils.IsDirectory(cands[i]); } catch (e4) { ok = false; }
    if (ok) return cands[i];
  }
  return cands[0] || '';
}

function openScriptDirAction() {
  var dir = scriptDirForOpen();
  var dirOk = false;
  try { dirOk = !!utils.IsDirectory(cleanPath(dir)); } catch (e) { dirOk = false; }
  if (!dir) {
    setStatus('没找到音源脚本目录，可在 设置 → 音源 → 音源目录 里指定', true);
    return;
  }
  if (!dirOk) {
    setStatus('音源脚本目录不存在：' + dir, true);
    return;
  }
  if (openDirWithShell(dir)) {
    setStatus('已打开音源脚本目录：' + dir);
    return;
  }
  try { console.log('[LX] 打不开目录：' + dir); } catch (e2) {}
  setStatus('打不开目录：' + dir, true);
}

function importSourceScript() {
  var dir = importTargetDir();
  if (!dir) {
    setStatus('找不到音源脚本目录，请先在属性 lx.scriptDir 指定', true);
    return;
  }
  try { if (!utils.IsDirectory(dir)) utils.CreateFolder(dir); } catch (e) {}

  var owner = 0;
  try { owner = window.ID || 0; } catch (e2) {}

  var picked = '';
  if (typeof utils.FilePicker === 'function') {
    try {
      picked = utils.FilePicker('选择音源脚本（.js）', dir,
                                '音源脚本 (*.js)|*.js|所有文件 (*.*)|*.*', 0, owner) || '';
    } catch (e3) {
      setStatus('打开文件选择框失败：' + ((e3 && e3.message) || e3), true);
      return;
    }
  } else {
    var input = '';
    try {
      input = utils.InputBox(owner, '输入音源脚本的完整路径：', '导入音源脚本', dir + '\\', false) || '';
    } catch (e4) {
      input = '';
    }
    picked = String(input).replace(/^"|"$/g, '').trim();
  }

  picked = String(picked || '').trim();
  if (!picked) { setStatus('已取消导入'); return; }

  var name = baseName(picked);
  if (!/\.js$/i.test(name)) {
    setStatus('只支持 .js 音源脚本：' + name, true);
    return;
  }
  if (MODULE_NAMES.indexOf(name.toLowerCase()) >= 0) {
    setStatus('这是面板模块文件，不能作为音源导入：' + name, true);
    return;
  }

  var exists = false;
  try { exists = utils.FileExists(picked); } catch (e5) {}
  if (!exists) { setStatus('文件不存在：' + picked, true); return; }

  var text = '';
  try { text = utils.ReadTextFile(picked, 65001); } catch (e6) { text = ''; }
  if (typeof text !== 'string') text = String(text == null ? '' : text);
  if (!text.replace(/^\uFEFF/, '').replace(/\s+/g, '')) {
    setStatus('脚本内容为空或无法读取：' + name, true);
    return;
  }

  var dest = dir + '\\' + name;
  if (picked.toLowerCase() === dest.toLowerCase()) {
    setStatus('该脚本已在音源目录中：' + name);
    return;
  }

  if (utils.FileExists(dest)) {
    var overwrite = true;
    if (typeof utils.MessageBox === 'function') {
      try {
        overwrite = utils.MessageBox('音源目录已有同名脚本：\n' + name + '\n\n是否覆盖？',
                                     '导入音源脚本', 4, 32) === 6;
      } catch (e7) { overwrite = true; }
    }
    if (!overwrite) { setStatus('已取消导入'); return; }
  }

  var copied = false;
  try { copied = utils.CopyFile(picked, dest, true) !== false; } catch (e8) { copied = false; }
  if (!copied) {
    try { copied = utils.WriteTextFile(dest, text) !== false; } catch (e9) { copied = false; }
  }
  if (!copied) {
    setStatus('写入失败（可能没有权限）：' + dir, true);
    return;
  }

  setProp('lx.scriptDir', dir);
  reloadSources('已导入 ' + name);
}

var onlineCheckBusy = false;

function onlineScriptUrl() {
  return String(propStr('lx.onlineScriptUrl', '') || '').trim();
}

function onlineScriptName(url) {
  var s = String(url || '').replace(/[?#].*$/, '');
  var name = s.replace(/^.*[\\\/]/, '');
  try { name = decodeURIComponent(name); } catch (e) {}
  name = String(name || '').replace(/[<>:"\/\\|?*\x00-\x1F]/g, '_')
                            .replace(/^\.+/, '').replace(/[. ]+$/, '');
  if (!name) name = 'online-source.js';
  if (!/\.js$/i.test(name)) name += '.js';
  if (isModuleFile(name)) name = 'online-' + name;
  return name;
}

function onlineScriptBody(text) {
  return String(text == null ? '' : text).replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n');
}

function onlineHeader(headers, name) {
  if (!headers) return '';
  var want = String(name || '').toLowerCase();
  var keys = Object.keys(headers);
  for (var i = 0; i < keys.length; i++) {
    if (String(keys[i]).toLowerCase() === want) return String(headers[keys[i]] || '');
  }
  return '';
}

function reloadAfterOnline(text) {
  var loading = NM.lx && NM.lx.state && NM.lx.state.loading;
  if (loading && typeof loading.then === 'function') {
    loading.then(function () { reloadSources(text); },
                 function () { reloadSources(text); });
    return;
  }
  reloadSources(text);
}

function checkOnlineScript(opt) {
  opt = opt || {};
  var url = onlineScriptUrl();
  if (!url) {
    if (opt.manual) setStatus('在线音源网址为空，已关闭自动更新');
    return;
  }
  if (!/^https?:\/\//i.test(url)) {
    setStatus('在线音源网址必须以 http:// 或 https:// 开头', true);
    return;
  }
  if (onlineCheckBusy) {
    if (opt.manual) setStatus('正在检查在线音源，请稍候…');
    return;
  }
  if (!NM.http || typeof NM.http.request !== 'function') {
    setStatus('当前组件不支持网络请求，无法检查在线音源', true);
    return;
  }

  var name = onlineScriptName(url);
  var dir = importTargetDir();
  if (!dir) {
    setStatus('找不到音源脚本目录，无法保存在线音源', true);
    return;
  }
  try { if (!utils.IsDirectory(dir)) utils.CreateFolder(dir); } catch (e) {}

  onlineCheckBusy = true;
  if (opt.manual) setStatus('正在检查在线音源：' + name + ' …');

  NM.http.request({
    url: url,
    timeout: 30000,
    headers: {
      'Accept': 'application/javascript,text/javascript,*/*',
      'Cache-Control': 'no-cache',
      'Pragma': 'no-cache'
    }
  }).then(function (r) {
    var code = (r && r.status) || 0;
    if (code && (code < 200 || code > 299)) throw new Error('HTTP ' + code);

    var body = String((r && r.body) || '').replace(/^\uFEFF/, '');
    var ctype = onlineHeader(r && r.headers, 'content-type');
    if (/text\/html|application\/xhtml/i.test(ctype) ||
        /^\s*<(?:!doctype|html|head|body|!--)/i.test(body)) {
      throw new Error('网址返回的是网页，不是音源脚本');
    }
    if (/application\/json/i.test(ctype)) {
      throw new Error('网址返回的是 JSON，不是音源脚本');
    }
    var head0 = body.replace(/^\s+/, '');
    if (head0.charAt(0) === '{' || head0.charAt(0) === '[') {
      var isJson = false;
      try { JSON.parse(head0); isJson = true; } catch (eJson) {}
      if (isJson) throw new Error('网址返回的是 JSON，不是音源脚本');
    }

    var text = onlineScriptBody(body);
    if (!text.replace(/\s+/g, '')) throw new Error('网址返回空内容');
    if (text.length > 2 * 1024 * 1024) throw new Error('脚本太大（超过 2 MB）');

    if (onlineScriptUrl() !== url) {
      onlineCheckBusy = false;
      setTimeout(function () { checkOnlineScript({ manual: true }); }, 0);
      return;
    }

    var dest = joinPath(dir, name);
    var old = '';
    try {
      if (utils.FileExists(dest)) old = String(utils.ReadTextFile(dest, 65001) || '');
    } catch (e2) { old = ''; }

    if (old && onlineScriptBody(old) === text) {
      onlineCheckBusy = false;
      if (opt.manual) setStatus('在线音源已是最新：' + name);
      else if (NM.lx && NM.lx.pushLog) NM.lx.pushLog('info', '在线音源已是最新：' + name);
      return;
    }

    var wrote = false;
    var part = dest + '.part';
    try {
      wrote = utils.WriteTextFile(part, text) !== false;
      if (wrote) {
        try { wrote = utils.CopyFile(part, dest, true) !== false; } catch (e3) { wrote = false; }
      }
    } catch (e4) { wrote = false; }
    try { if (utils.FileExists(part)) utils.RemovePath(part); } catch (e5) {}
    if (!wrote) {
      try { wrote = utils.WriteTextFile(dest, text) !== false; } catch (e6) { wrote = false; }
    }
    if (!wrote) throw new Error('写入失败（可能没有权限）：' + dest);

    onlineCheckBusy = false;
    reloadAfterOnline((old ? '在线音源已更新：' : '在线音源已下载：') + name);
  }).then(null, function (e) {
    onlineCheckBusy = false;
    if (onlineScriptUrl() !== url) {
      setTimeout(function () { checkOnlineScript({ manual: true }); }, 0);
      return;
    }
    var msg = (e && e.message) || String(e);
    if (NM.lx && NM.lx.pushLog) NM.lx.pushLog('warn', '在线音源检查失败：' + msg);
    if (opt.manual) setStatus('在线音源检查失败：' + msg, true);
    else if (opt.startup) setStatus('在线音源检查失败，继续使用本地脚本（详情见诊断日志）');
  });
}

function sourceCount() {
  var n = 0;
  (NM.lx.state.runtimes || []).forEach(function (r) { if (r.sources) n++; });
  return n;
}

var COMMENT_TTL = 7 * 24 * 3600 * 1000;
var BIO_TTL = 30 * 24 * 3600 * 1000;
var BIO_PREFETCH_TIMER = 0;
var BIO_PREFETCH_LAST_AT = 0;
var BIO_PREFETCH_INFLIGHT = {};
var BIO_PREFETCH_DONE_AT = {};
var BIO_PREFETCH_FAIL_AT = {};

function bioAutoOn() {
  return String(getP('lx.bioAuto', '1')) !== '0';
}

function artistPicFresh(picFile) {
  if (!fileReady(picFile)) return false;
  var meta = picFile + '.meta';
  var txt = '';
  try { txt = String(utils.ReadTextFile(meta, 65001) || ''); } catch (e) { }
  if (!txt) {
    /* 旧图没有时间戳：从现在开始计时，避免一次性全部重下 */
    try { utils.WriteTextFile(meta, String(Date.now())); } catch (e2) { }
    return true;
  }
  var t = parseInt(txt, 10);
  if (!t || isNaN(t)) return true;
  return (Date.now() - t) < BIO_TTL;
}

/* 后台给当前播放的歌手补简介文本和头像；不打开 F4 浮层也会写缓存。 */
function prefetchArtistBioNow(handle) {
  if (!bioAutoOn()) return;
  var name = '';
  try { name = String(fb.TitleFormat('%artist%').EvalWithMetadb(handle) || '').trim(); } catch (e) { }
  if (!name) {
    try { if (lastTrack && lastTrack.artist) name = String(lastTrack.artist).trim(); } catch (e2) { }
  }
  if (!name) return;
  var safe = cleanName(name, 40);
  if (!safe) return;
  var bioDir = cacheSubDir('bio');
  var artDir = cacheSubDir('artist');
  if (!bioDir || !artDir) return;
  var bioFile = bioDir + '\\' + safe + '.txt';
  var picFile = artDir + '\\' + safe + '.jpg';
  var needBio = !readCacheText(bioFile, BIO_TTL);
  var picFresh = artistPicFresh(picFile);
  var needPic = !picFresh;
  if (!needBio && !needPic) return;
  var now = Date.now();
  if (BIO_PREFETCH_INFLIGHT[name]) return;
  if (BIO_PREFETCH_DONE_AT[name] && now - BIO_PREFETCH_DONE_AT[name] < 6 * 3600 * 1000) return;
  if (BIO_PREFETCH_FAIL_AT[name] && now - BIO_PREFETCH_FAIL_AT[name] < 10 * 60 * 1000) return;
  if (now - BIO_PREFETCH_LAST_AT < 30 * 1000) return;
  if (!NM || !NM.providers || typeof NM.providers.artistInfo !== 'function') return;
  BIO_PREFETCH_LAST_AT = now;
  BIO_PREFETCH_INFLIGHT[name] = true;
  withTimeout(NM.providers.artistInfo(name), 25000, '预取艺人资料').then(function (info) {
    delete BIO_PREFETCH_INFLIGHT[name];
    if (!info) {
      BIO_PREFETCH_FAIL_AT[name] = Date.now();
      return;
    }
    if (!info.name) info.name = name;
    if (needBio) {
      try { var text = formatBio(info); if (text) writeCacheText(bioFile, text); } catch (eB) { }
    }
    if (needPic) {
      var picScheduled = false;
      try {
        var url = artistPicUrl(info && info.pic);
        if (url) { downloadBioPic(url, picFile, name, !picFresh); picScheduled = true; }
      } catch (eP) { }
      if (!picScheduled) {
        BIO_PREFETCH_FAIL_AT[name] = Date.now();
        return;
      }
    }
    BIO_PREFETCH_DONE_AT[name] = Date.now();
  }, function () {
    delete BIO_PREFETCH_INFLIGHT[name];
    BIO_PREFETCH_FAIL_AT[name] = Date.now();
  });
}

function scheduleBioPrefetch() {
  if (!bioAutoOn()) return;
  if (BIO_PREFETCH_TIMER) clearTimeout(BIO_PREFETCH_TIMER);
  BIO_PREFETCH_TIMER = setTimeout(function () {
    BIO_PREFETCH_TIMER = 0;
    try {
      var h = fb.GetNowPlaying();
      if (h) prefetchArtistBioNow(h);
    } catch (e) { }
  }, 2500);
}

var commentLoadId = 0;

function readCacheJson(file, ttl) {
  if (!file) return null;
  try {
    if (!utils.FileExists(file)) return null;
    var txt = utils.ReadTextFile(file, 65001);
    var j = JSON.parse(String(txt == null ? '' : txt).replace(/^\uFEFF/, ''));
    if (!j || typeof j !== 'object') return null;
    if (ttl && j.at && (Date.now() - j.at) > ttl) return null;
    return j;
  } catch (e) {
    return null;
  }
}

function writeCacheJson(file, obj) {
  if (!file) return;
  try { utils.WriteTextFile(file, JSON.stringify(obj)); } catch (e) {}
}

function readCacheText(file, ttl) {
  if (!file) return null;
  try {
    if (!utils.FileExists(file)) return null;
    var size = 0;
    try { size = utils.GetFileSize(file); } catch (e) {}
    if (!size) return null;
    if (ttl) {
      var txt0 = String(utils.ReadTextFile(file, 65001) || '');
      var m = /^#lx-at:(\d+)\r?\n/.exec(txt0);
      if (m && (Date.now() - Number(m[1])) > ttl) return null;
      return txt0.replace(/^#lx-at:\d+\r?\n/, '');
    }
    return String(utils.ReadTextFile(file, 65001) || '');
  } catch (e) {
    return null;
  }
}

function writeCacheText(file, text) {
  if (!file) return;
  try {
    utils.WriteTextFile(file, '#lx-at:' + Date.now() + '\n' + String(text == null ? '' : text));
  } catch (e) {}
}

function normLoose(s) {
  return String(s == null ? '' : s).toLowerCase()
    .replace(/[\s·・.\-_'’"“”()（）\[\]【】、,，;；\/&＋+]/g, '');
}

function sameTrackAs(a, b) {
  if (!a || !b) return false;
  var t1 = normLoose(a.title);
  var t2 = normLoose(b.title);
  if (!t1 || !t2 || t1 !== t2) return false;
  var a1 = normLoose(a.artist);
  var a2 = normLoose(b.artist);
  if (a1 && a2 && a1 !== a2) return false;
  return true;
}

function targetTrack() {
  var h = nowPlayingHandle();
  /* 流播项的 %title% 往往只是 URL 末段，不能拿它当歌名；
     当前项确认是 Lxbox 点的，直接返回带歌手 / 歌名 / 封面的原曲目。 */
  if (h && lastTrack && isStreamHandle(h) && lxCurrentIsOurs(h)) return lastTrack;
  if (h && isStreamHandle(h)) {
    var hp = '';
    try { hp = String(h.Path || ''); } catch (e0) { hp = ''; }
    if (hp) {
      try {
        var hit = lxUrlMapLookup(hp);
        if (hit && hit.tr) return hit.tr;
      } catch (e1) { }
      try {
        var info = lxInfoOf(h);
        if (info && (info.artist || info.title)) {
          return {
            title: String(info.title || ''), artist: String(info.artist || ''),
            album: String(info.album || ''), source: '', id: '', songmid: '', hash: '', rid: ''
          };
        }
      } catch (e2) { }
    }
  }
  var cur = null;
  if (h) {
    var t = '', a = '', al = '';
    try { t = String(fb.TitleFormat('%title%').EvalWithMetadb(h) || ''); } catch (e) { t = ''; }
    try { a = String(fb.TitleFormat('%artist%').EvalWithMetadb(h) || ''); } catch (e) { a = ''; }
    try { al = String(fb.TitleFormat('%album%').EvalWithMetadb(h) || ''); } catch (e) { al = ''; }
    if (t || a) cur = { title: t, artist: a, album: al, source: '', id: '', songmid: '', hash: '', rid: '' };
  }
  if (cur && lastTrack && sameTrackAs(cur, lastTrack)) return lastTrack;
  if (cur) return cur;
  return lastTrack;
}

function openOverlay(kind, name, subject) {
  if (editKind) endEdit();
  if (overlay === 'probe' && kind !== 'probe' && probeBusy) probeCancel();
  setOpen = false;                 /* 浮层与设置互斥：开浮层先关设置 */
  if (kind !== 'comments') overlayCommentsKey = '';
  if (kind !== 'bio') overlayBioName = '';
  overlay = kind;
  overlaySrc = '';
  overlayName = name || '';
  overlaySubject = subject || '';
  overlayItems = null;
  overlayText = '';
  overlayCols = [];
  overlayWrapKey = '';
  overlayScroll = 0;
  overlayError = '';
  overlayLoading = true;
  overlayHot = '';
  resetBioState();
  /* 浮层打开时再对齐一次背景，避免封面在切歌后才到位、背景还停在旧帧 */
  try { refreshBackground(false); } catch (eBG0) { }
  repaint();
}

function resetBioState() {
  bioTracks = [];
  bioTotal = 0;
  bioShow = BIO_PAGE;
  bioSongScroll = 0;
  bioMoreHot = false;
  bioSongSel = -1;
  bioId = 0;
  bioPicLoading = false;
  bioPicPath = '';
  bioSongsBusy = false;
  bioSongsFull = false;
}

function closeOverlay() {
  if (overlay === 'probe') {
    if (probeBusy) probeCancel();
    probeHot = false;
    probePickHot = false;
    probeStopHot = false;
  }
  commentLoadId++;
  bioViewToken++;
  overlayCommentsKey = '';
  overlayBioName = '';
  overlay = '';
  overlaySrc = '';
  overlayItems = null;
  overlayText = '';
  overlayCols = [];
  overlayWrapKey = '';
  overlayScroll = 0;
  overlayLoading = false;
  overlayError = '';
  overlayHot = '';
  if (bioPicClickTimer) { clearTimeout(bioPicClickTimer); bioPicClickTimer = 0; }
  scriptHot = false;
  resetBioState();
  repaint();
}

function openDiagnostics() {
  openOverlay('logs', '诊断 / 日志', lastProblem ? '含最近一次失败原因' : '当前没有失败记录');
  overlayLoading = false;
  rebuildOverlayLines(true);
  repaint();
}

var PROBE_SRC = ['tx', 'wy', 'kw', 'kg', 'mg'];
/* 检测四档，跟播放音质同名：128k / 320k / flac / hires。
   判定照 LX-M 的「音源音质检测」：脚本给出 http 直链即算这一档可用（✓）；
   文件头探测只当备注，不再因为探测被拒就判死。但反向严格：
   要无损却给有损、Hi-Res 只给 16bit、只给试听、加密格式，一律判 ✗。 */
var PROBE_Q = ['128k', '320k', 'flac', 'hires'];
/* 列头两套写法：宽裕时用长的（128Kbps / Hi-Res），列窄了换短的，免得被省略号吃掉 */
var PROBE_Q_LABEL = { '128k': '128Kbps', '320k': '320Kbps', flac: 'FLAC',
                      hires: 'Hi-Res' };
var PROBE_Q_SHORT = { '128k': '128K', '320k': '320K', flac: 'FLAC',
                      hires: 'Hi-Res' };
var PROBE_SAMPLES = 2;
var PROBE_KEYWORD = '两只老虎';
var PROBE_TIMEOUT = 15000;

var probeRun = 0;
var probeBusy = false;
var probeAt = 0;
var probeFromSaved = false;      /* 现在表格里的是「上次」存下来的结果 */
var probeRes = {};
var probeSampleCache = {};
var probeMsg = '还没检测过';
var probeNote = '';
var probeHot = false;
var probePickHot = false;
var probeStopHot = false;

/* ---- 勾选：测哪几档、测哪几个平台 ----------------------------------------
   存在 lx.probeQ / lx.probeSrc 里，值形如 "128k,flac" / "tx,wy"；
   属性为空 = 全勾（老配置和第一次用都是这个状态）。
   一个都不勾也允许，只是「开始检测」会提示没东西可测。            */
function probeSel(key, list) {
  var raw = propStr(key, '').trim();
  if (!raw) return list.slice();
  var parts = raw.split(',');
  var out = [];
  for (var i = 0; i < list.length; i++) {
    if (parts.indexOf(list[i]) >= 0) out.push(list[i]);
  }
  return out;
}

function probeQTiers() { return probeSel('lx.probeQ', PROBE_Q); }
function probePSrcs() { return probeSel('lx.probeSrc', PROBE_SRC); }
function probeQOn(q) { return probeQTiers().indexOf(q) >= 0; }
function probePOn(p) { return probePSrcs().indexOf(p) >= 0; }

function probeSaveSel(key, on, list) {
  var out = [];
  for (var i = 0; i < list.length; i++) {
    if (on.indexOf(list[i]) >= 0) out.push(list[i]);
  }
  setProp(key, out.join(','));
}

function probeToggleQ(q) {
  if (probeBusy) { setStatus('正在检测，等这一轮跑完再改勾选', true); return; }
  var on = probeQTiers();
  var i = on.indexOf(q);
  if (i >= 0) {
    if (on.length <= 1) { setStatus('至少要留一档，全不勾就没东西可测了', true); return; }
    on.splice(i, 1);
  } else {
    on.push(q);
  }
  probeSaveSel('lx.probeQ', on, PROBE_Q);
  var lab = on.map(function (x) { return PROBE_Q_LABEL[x] || x; });
  setStatus('检测档位：' + (lab.length ? lab.join(' / ') : '一档都没勾'));
  repaint();
}

function probeToggleP(p) {
  if (probeBusy) { setStatus('正在检测，等这一轮跑完再改勾选', true); return; }
  var on = probePSrcs();
  var i = on.indexOf(p);
  if (i >= 0) {
    if (on.length <= 1) { setStatus('至少要留一个平台，全不勾就没东西可测了', true); return; }
    on.splice(i, 1);
  } else {
    on.push(p);
  }
  probeSaveSel('lx.probeSrc', on, PROBE_SRC);
  var lab = on.map(probeName);
  setStatus('检测平台：' + (lab.length ? lab.join(' / ') : '一个都没勾'));
  repaint();
}

/* ---- 上次检测结果落盘 ----------------------------------------------------
   面板重载 / 切分类回来还能看到上次那张表。一个「检测音源」一个文件，
   装在 cache\probe\<脚本 id | all>.json。                                */
function probeSavedFile() {
  var dir = cacheSubDir('probe');
  if (!dir) return '';
  var id = probeScriptId();
  if (id) id = id.replace(/[\\\/:*?"<>|\s]/g, '_');
  return dir + '\\' + (id || 'all') + '.json';
}

function probeSaveRes() {
  try {
    var file = probeSavedFile();
    if (!file) return;
    var cells = [];
    PROBE_SRC.forEach(function (p) {
      PROBE_Q.forEach(function (q) {
        var c = probeCell(p, q);
        if (c.st === 'wait' || c.st === 'run' || c.st === 'na') return;
        cells.push([p, q, c.st, Math.round(c.ms || 0), c.via || '']);
      });
    });
    if (!cells.length) return;
    writeCacheJson(file, { at: probeAt || Date.now(), qs: PROBE_Q.join(','), cells: cells });
  } catch (e) {}
}

function probeLoadSaved() {
  probeResetRes();
  probeAt = 0;
  probeFromSaved = false;
  probeNote = '';
  probeMsg = '还没检测过';

  var j = readCacheJson(probeSavedFile(), 0);
  if (!j || !j.at || !j.cells || !j.cells.length) return false;
  /* 档位定义换过（例如 FLAC 24bit 改成 Hi-Res）就不再拿旧表当结果，
     否则旧数据里的格会被当成新档位的结论，看着像测过。 */
  if (String(j.qs || '') !== PROBE_Q.join(',')) return false;

  probeAt = Number(j.at) || 0;
  probeFromSaved = true;
  probeMsg = '上次检测';
  j.cells.forEach(function (a) {
    if (!a) return;
    var p = a[0], q = a[1];
    if (!probeRes[p] || !probeRes[p][q]) return;
    var st = a[2] || 'na';
    if (st === 'addr') st = 'ok';     /* 旧版本存的是「仅地址」，现在按 LX-M 算可用 */
    probeRes[p][q] = { st: st, ms: Number(a[3]) || 0,
                       why: '', via: a[4] || '', url: '' };
  });
  return true;
}

function probeResetRes() {
  var qs = probeQTiers(), ps = probePSrcs();
  probeRes = {};
  PROBE_SRC.forEach(function (p) {
    probeRes[p] = {};
    var pOn = ps.indexOf(p) >= 0;
    PROBE_Q.forEach(function (q) {
      probeRes[p][q] = { st: (pOn && qs.indexOf(q) >= 0) ? 'wait' : 'na',
                         ms: 0, why: '', via: '', url: '' };
    });
  });
}
probeResetRes();

function probeName(p) {
  var meta = (NM.providers && NM.providers.meta) || {};
  return (meta[p] && (meta[p].short || meta[p].name)) || p;
}

function probeCell(p, q) {
  return (probeRes[p] || {})[q] || { st: 'na', ms: 0, why: '', via: '', url: '' };
}

function probeReady() {
  return !!(NM.lx && typeof NM.lx.probeUrl === 'function' &&
            NM.providers && typeof NM.providers.search === 'function');
}

function probeScriptId() {
  try { return String(getP('lx.probeScript', '') || ''); } catch (e) { return ''; }
}

function probeScriptRuntime() {
  var id = probeScriptId();
  if (!id) return null;
  var list = scriptRuntimes();
  for (var i = 0; i < list.length; i++) if (list[i].id === id) return list[i];
  return null;
}

function probeScriptLabel() {
  var id = probeScriptId();
  if (!id) return '全部脚本';
  var rt = probeScriptRuntime();
  return rt ? scriptName(rt) : ('已移除的脚本：' + id);
}

function setProbeScript(id) {
  setProp('lx.probeScript', id || '');
  probeRun++;
  probeBusy = false;
  /* 范围变了就换成那个范围上次存下来的结果（没有就回到「还没检测过」） */
  probeLoadSaved();
  setStatus('音质检测范围：' + probeScriptLabel() + (probeAt ? '（下面显示上次结果）' : '') +
            '，点「开始检测」开始');
  repaint();
}

function probeClock(ts) {
  var d = new Date(ts || Date.now());
  function p2(n) { return (n < 10 ? '0' : '') + n; }
  return p2(d.getHours()) + ':' + p2(d.getMinutes()) + ':' + p2(d.getSeconds());
}

function probeSummary() {
  var qs = probeQTiers(), ps = probePSrcs();
  var okN = 0, total = 0, undecl = 0, hit = [];
  ps.forEach(function (p) {
    var n = 0, tried = 0;
    qs.forEach(function (q) {
      var st = probeCell(p, q).st;
      if (st === 'wait' || st === 'run' || st === 'na') return;
      if (st === 'undecl') { undecl++; return; }
      tried++;
      if (st === 'ok') { okN++; n++; }
    });
    if (!tried) return;
    total += tried;
    if (n) hit.push(probeName(p) + ' ' + n + ' 档');
  });
  if (!total && !undecl) return '没有结果';
  return okN + '/' + total + ' 格可用' +
         (hit.length ? '（' + hit.join('、') + '）' : '') +
         (undecl ? '，' + undecl + ' 格未声明（—）' : '');
}

function probeSamplesOf(p) {
  if (probeSampleCache[p]) return Promise.resolve(probeSampleCache[p]);
  var search = (NM.providers && NM.providers.search) || null;
  if (!search) { probeSampleCache[p] = []; return Promise.resolve([]); }

  function ask(kw) {
    return NM.lx.withTimeout(Promise.resolve(search([p], kw, 1, 24)), 15000, '搜索样本')
      .then(function (res) {
        var one = res && res[0] != null ? res[0] : res;
        if (Array.isArray(one)) return one;
        return (one && one.ok && Array.isArray(one.tracks)) ? one.tracks : [];
      }, function () { return []; });
  }

  return ask(PROBE_KEYWORD).then(function (list) {
    if (list.length) return list;
    return ask('热门');
  }).then(function (list) {
    probeSampleCache[p] = list || [];
    return probeSampleCache[p];
  });
}

/* 这首歌的搜索结果里声明支持哪一档；Hi-Res 认 hires / flac24bit / master 三种写法 */
function probeTypeHas(t, q) {
  var ty = t && t.types;
  if (!ty) return false;
  if (ty[q]) return true;
  if (q === 'hires') return !!(ty.hires || ty.flac24bit || ty.master);
  return false;
}

/* 曲目搜索结果里到底带没带档位信息（types 全空就是没带，不能拿它当"不支持"） */
function probeTyped(t) {
  var ty = t && t.types;
  if (!ty) return false;
  for (var k in ty) { if (ty[k] != null) return true; }
  return false;
}

/* 脚本声明的档位列表里有没有这一档（Hi-Res 认 flac24bit / master） */
function probeQMatch(ql, q) {
  if (ql.indexOf(q) >= 0) return true;
  if (q === 'hires') return ql.indexOf('flac24bit') >= 0 || ql.indexOf('master') >= 0;
  return false;
}

/* 这个平台这一档，当前检测范围（全部脚本 / 指定脚本）里有没有脚本声明支持。
   没声明就别硬测 —— 显示「—」，跟 LX-M 的 unavailable 一致。 */
function probeDeclaredQ(p, q) {
  var only = probeScriptId();
  var list = scriptRuntimes();
  var any = false, sawList = false;
  for (var i = 0; i < list.length; i++) {
    var rt = list[i];
    if (only && rt.id !== only) continue;
    var s = rt.sources && rt.sources[p];
    if (!s) continue;
    if ((s.actions || ['musicUrl']).indexOf('musicUrl') < 0) continue;
    any = true;
    var ql = (s.qualitys || []).slice();
    if (!ql.length) return true;          /* 脚本没写档位 = 不限制，交给实测 */
    sawList = true;
    if (probeQMatch(ql, q)) return true;
  }
  if (!any) return false;                 /* 没有脚本声明支持这个平台 */
  if (!sawList) return true;              /* 脚本都不写档位 → 实测 */
  return false;
}

/* 按档位挑样本（照 LX-M）：优先挑搜索结果里自己声明支持这一档的曲子，最多 2 首。
   - 有声明的 → 用声明的；
   - 样本都带 types 但没有一首声明这一档 → 这一档标「—」，不去硬测；
   - 样本压根不带 types（平台没给档位信息）→ 退回"实测前 2 首"。 */
function probeSamplesFor(p, q) {
  var all = probeSampleCache[p] || [];
  var typed = [], marked = [];
  all.forEach(function (t) {
    if (!t) return;
    if (probeTyped(t)) typed.push(t);
    if (probeTypeHas(t, q)) marked.push(t);
  });
  if (marked.length) return { list: marked.slice(0, PROBE_SAMPLES), why: '' };
  if (typed.length) {
    return { list: [], why: '样本里没有声明支持这一档的曲子（显示 —）' };
  }
  return { list: all.slice(0, PROBE_SAMPLES), why: '' };
}

function probeResolveOnce(p, track, q) {
  var only = probeScriptId();
  function byScript() {
    var opt = { timeout: PROBE_TIMEOUT };
    if (only) opt.script = only;
    return NM.lx.probeUrl(p, buildMusicInfo(track), q, opt)
      .then(function (r) { return { url: r.url, via: r.script || '脚本' }; });
  }
  var nativeOk = !only && p === 'tx' && txNativeEnabled() && NM.providers &&
                 typeof NM.providers.txUrlExact === 'function';
  if (!nativeOk) return byScript();
  return NM.providers.txUrlExact(track, q).then(function (r) {
    return { url: r.url, via: '内置' };
  }, byScript);
}

/* 无损档：flac / flac24bit / hires / master 拿到手的都应该是 flac 容器 */
function probeLosslessQ(q) {
  return q === 'flac' || q === 'flac24bit' || q === 'hires' || q === 'master';
}

/* 最近一次探测读到的 FLAC 头 / 探测到的 HTTP 状态码，只用来写提示文案 */
var probeLastFlac = null;
var probeLastHttp = 0;

/* FLAC 的 STREAMINFO 紧跟 fLaC 标记，34 字节里带着采样率 / 位深 / 声道数。
   探测只抓前 64 字节，正好够读；读不出来就返回 null，让上层当「没验证」。 */
function flacInfoOf(b) {
  if (!b || b.length < 42) return null;
  if ((b[0] & 0xFF) !== 0x66 || (b[1] & 0xFF) !== 0x4C ||
      (b[2] & 0xFF) !== 0x61 || (b[3] & 0xFF) !== 0x43) return null;
  if ((b[4] & 0x7F) !== 0) return null;          /* 第一块不是 STREAMINFO，不认 */
  var d = 8;
  var rate = ((b[d + 10] & 0xFF) << 12) | ((b[d + 11] & 0xFF) << 4) |
             ((b[d + 12] & 0xFF) >> 4);
  var bits = (((b[d + 12] & 0x01) << 4) | ((b[d + 13] & 0xFF) >> 4)) + 1;
  var ch = (((b[d + 12] & 0xFF) >> 1) & 0x07) + 1;
  if (!rate || !bits) return null;
  return { rate: rate, bits: bits, ch: ch };
}

/* 返回码：
   ok    = 直链 + 文件头与这一档相符
   low   = 要无损却给了有损（严格判否）
   low16 = Hi-Res 只给 16bit/48kHz（严格判否）
   trial = 只给试听（严格判否）
   enc   = 加密格式，播不了（严格判否）
   probe = 有直链，但探测没证实（HTTP 4xx/5xx、空包、不是音频）
           —— 照 LX-M：脚本给了地址就算可用，探测结果只当备注 */
function probeVerify(url, q) {
  probeLastFlac = null;
  probeLastHttp = 0;
  if (NM.lx && typeof NM.lx.encryptedExt === 'function' && NM.lx.encryptedExt(url)) {
    return 'enc';
  }
  if (looksTrialUrl(url)) return 'trial';
  if (!NM.http || typeof NM.http.probe !== 'function') return 'probe';
  return NM.http.probe(url, 8000).then(function (r) {
    var st = (r && (r.statusCode || r.status)) || 0;
    probeLastHttp = st;
    if (st && st >= 400) return 'probe';
    var body = (r && (r.body || r.raw)) || null;
    if (!body || !body.length) return 'probe';
    var kind = audioKindOf(body);
    if (!kind) return 'probe';
    if (probeLosslessQ(q) && kind !== 'flac') return 'low';
    /* Hi-Res：光有 flac 容器不算，得看头里的位深和采样率 */
    if (q === 'hires') {
      probeLastFlac = flacInfoOf(body);
      if (!probeLastFlac) return 'probe';
      if (probeLastFlac.bits < 24 && probeLastFlac.rate <= 48000) return 'low16';
    }
    return 'ok';
  }, function () { return 'probe'; });
}

function probeOneCell(p, q, run) {
  var cell = probeRes[p][q];
  if (!cell) return Promise.resolve();
  cell.st = 'run';
  cell.why = '';
  cell.url = '';
  repaint();

  /* 先看脚本声明：没声明这一档就摆「—」，不硬测 */
  if (!probeDeclaredQ(p, q)) {
    cell.st = 'undecl';
    cell.why = '脚本没声明这一档（显示 —）';
    repaint();
    return Promise.resolve();
  }

  var info = probeSamplesFor(p, q);
  var list = info.list;
  if (!list.length) {
    cell.st = 'undecl';
    cell.why = info.why || '没有可用样本（显示 —）';
    repaint();
    return Promise.resolve();
  }

  var t0 = Date.now();
  var lastAddr = null;   /* 有地址但探测没证实 */
  var lastLow = null;    /* 地址与档位不符 / 试听 / 加密 */
  var lastErr = '';

  function say(why) {
    probeNote = probeName(p) + ' ' + (PROBE_Q_LABEL[q] || q) + '：' + why;
    repaint();
  }

  function at(i) {
    if (run !== probeRun) return Promise.resolve();
    if (i >= list.length) {
      cell.ms = Date.now() - t0;
      if (lastAddr) {
        /* 照 LX-M：脚本给了 http 地址就算这一档可用；探测没证实只写进备注 */
        cell.st = 'ok';
        cell.why = lastAddr.why;
        cell.via = lastAddr.via;
        cell.url = lastAddr.url;
        say(lastAddr.why);
      } else {
        cell.st = 'fail';
        cell.why = (lastLow && lastLow.why) || lastErr || cell.why || '取链失败';
        cell.ms = Date.now() - t0;
        say(cell.why);
      }
      return Promise.resolve();
    }

    return probeResolveOnce(p, list[i], q).then(function (r) {
      return probeVerify(r.url, q).then(function (v) {
        if (run !== probeRun) return;
        cell.ms = Date.now() - t0;
        cell.via = r.via || '';
        cell.url = r.url;

        if (v === 'ok') {
          cell.st = 'ok';
          cell.why = '';
          repaint();
          return;
        }

        if (v === 'probe') {
          lastAddr = {
            why: '直链可用' + (probeLastHttp ? '（探测 HTTP ' + probeLastHttp + '，未证实内容）'
                                            : '（探测没证实内容）'),
            via: r.via, url: r.url
          };
          say(lastAddr.why + '，再试下一首');
          return at(i + 1);
        }

        var lowWhy = '';
        if (v === 'enc') lowWhy = '脚本给的是加密格式，foobar2000 播不了';
        else if (v === 'trial') lowWhy = '只拿到 30 秒试听，不算完整这一档';
        else if (v === 'low16') {
          lowWhy = '只拿到 ' + (probeLastFlac ? probeLastFlac.bits + 'bit / ' +
                   (probeLastFlac.rate / 1000).toFixed(probeLastFlac.rate % 1000 ? 1 : 0) +
                   'kHz' : '16bit') + ' 的 FLAC，不够 Hi-Res';
        } else if (v === 'low') lowWhy = '只拿到有损格式，不是 FLAC';

        lastLow = { why: lowWhy || '这一档没取到', via: r.via, url: r.url };
        say(lastLow.why + '，换下一首再试');
        return at(i + 1);
      });
    }, function (e) {
      lastErr = (e && e.message) || String(e);
      cell.why = lastErr;
      return at(i + 1);
    });
  }

  return at(0);
}

function probeCancel() {
  probeRun++;
  probeBusy = false;
  probeMsg = '已取消（只留下已经测到的）';
  PROBE_SRC.forEach(function (p) {
    PROBE_Q.forEach(function (q) {
      var c = (probeRes[p] || {})[q];
      if (c && (c.st === 'run' || c.st === 'wait')) c.st = 'na';
    });
  });
  probeAt = Date.now();
  probeFromSaved = false;
  probeSaveRes();
  setStatus('已停止检测：' + probeSummary());
  repaint();
}

function probeStart() {
  if (probeBusy) return;
  if (!probeReady()) {
    setStatus('音源脚本还没加载好，先「重载音源」再检测', true);
    probeMsg = '音源脚本没就绪';
    repaint();
    return;
  }

  var qs = probeQTiers(), ps = probePSrcs();
  if (!qs.length) {
    setStatus('一档都没勾：把 128Kbps / 320Kbps / FLAC / Hi-Res 里的勾选框勾上再检测', true);
    probeMsg = '没有勾选任何档位';
    repaint();
    return;
  }
  if (!ps.length) {
    setStatus('一个平台都没勾：把要测的平台勾上再检测', true);
    probeMsg = '没有勾选任何平台';
    repaint();
    return;
  }

  var only = probeScriptId();
  var onlyRt = null;
  if (only) {
    onlyRt = probeScriptRuntime();
    if (!onlyRt) {
      setStatus('选中的检测音源脚本不在了，请在设置里重新选择', true);
      probeMsg = '检测音源脚本不存在';
      repaint();
      return;
    }
  }

  var run = ++probeRun;
  probeResetRes();
  probeSampleCache = {};
  probeBusy = true;
  probeAt = 0;
  probeFromSaved = false;
  probeNote = '';
  probeMsg = (only ? '只测 ' + probeScriptLabel() + ' · ' : '') + '正在搜索样本歌曲…';
  repaint();

  var todo = [];
  for (var i0 = 0; i0 < PROBE_SRC.length; i0++) {
    if (ps.indexOf(PROBE_SRC[i0]) >= 0) todo.push(PROBE_SRC[i0]);
  }

  function step(i) {
    if (run !== probeRun) return Promise.resolve();
    if (i >= todo.length) return Promise.resolve();
    var p = todo[i];

    var psrc = onlyRt && onlyRt.sources && onlyRt.sources[p];
    if (onlyRt && (!psrc || (psrc.actions || ['musicUrl']).indexOf('musicUrl') < 0)) {
      PROBE_Q.forEach(function (q) {
        var c = (probeRes[p] || {})[q];
        if (!c) return;
        c.st = 'undecl';
        c.why = '该脚本没声明支持' + probeName(p);
      });
      probeNote = onlyRt.name + ' 没声明支持' + probeName(p) + '，这一行标 —';
      repaint();
      return step(i + 1);
    }

    probeMsg = '正在检测 ' + (only ? probeScriptLabel() + ' · ' : '') +
               probeName(p) + ' …（' + (i + 1) + '/' + todo.length + '）';
    repaint();

    return probeSamplesOf(p).then(function () {
      if (run !== probeRun) return;
      /* 先把脚本没声明 / 样本没声明支持的那些档摆成「—」，剩下的才真正去测 */
      var queue = [];
      PROBE_Q.forEach(function (q) {
        var c = (probeRes[p] || {})[q];
        if (!c) return;
        if (qs.indexOf(q) < 0) return;
        if (!probeDeclaredQ(p, q)) {
          c.st = 'undecl';
          c.why = '脚本没声明这一档';
          return;
        }
        var s = probeSamplesFor(p, q);
        if (!s.list.length) {
          c.st = 'undecl';
          c.why = s.why || '没有样本声明这一档';
          return;
        }
        queue.push(q);
      });
      if (!queue.length) {
        repaint();
        return;
      }
      var workers = [];
      for (var k = 0; k < Math.min(2, queue.length); k++) {
        workers.push((function loop() {
          if (run !== probeRun) return Promise.resolve();
          var q = queue.shift();
          if (!q) return Promise.resolve();
          return probeOneCell(p, q, run).then(loop);
        })());
      }
      return Promise.all(workers);
    }).then(function () { return step(i + 1); });
  }

  step(0).then(function () {
    if (run !== probeRun) return;
    probeBusy = false;
    probeAt = Date.now();
    probeMsg = '检测完成';
    probeSaveRes();
    setStatus('音源音质检测完成' + (only ? '（只测 ' + probeScriptLabel() + '）' : '') +
              '：' + probeSummary());
    repaint();
  });
}

// 浮层版检测：设置里的「检测」已改为右栏内嵌，这里保留一个独立入口备用
function openProbeScriptMenu(x, y) {
  var list = scriptRuntimes();
  var cur = probeScriptId();
  var m = window.CreatePopupMenu();
  var ids = {};
  var next = 100;

  m.AppendMenuItem(MF_STRING | (cur ? 0 : MF_CHECKED), 1, '全部脚本（按加载顺序）');
  m.AppendMenuSeparator();

  for (var i = 0; i < list.length; i++) {
    var rt = list[i];
    var sup = [];
    PROBE_SRC.forEach(function (p) {
      var s = rt.sources && rt.sources[p];
      if (s && (s.actions || ['musicUrl']).indexOf('musicUrl') >= 0) {
        sup.push(probeName(p));
      }
    });
    var label = scriptName(rt);
    label += sup.length ? ('（' + sup.join('/') + '）') : '（没有可检测的平台）';
    m.AppendMenuItem(MF_STRING | (sup.length ? 0 : MF_GRAYED) |
                     (rt.id === cur ? MF_CHECKED : 0), next, label);
    if (sup.length) ids[next] = rt.id;
    next++;
  }
  if (!list.length) m.AppendMenuItem(MF_GRAYED, 2, '还没有加载到音源脚本');

  m.AppendMenuSeparator();
  m.AppendMenuItem(MF_STRING, 3, '重新加载音源脚本');
  m.AppendMenuItem(MF_STRING, 4, '打开音源脚本目录…');

  var sel = m.TrackPopupMenu(x, y);
  if (!sel) return;
  if (sel === 1) { setProbeScript(''); return; }
  if (ids[sel]) { setProbeScript(ids[sel]); return; }
  if (sel === 3) { reloadSources('音源脚本已重新加载'); repaint(); return; }
  if (sel === 4) { openScriptDirAction(); return; }
}

var PROBE_LEGEND_H = 16;
var PROBE_PICK_H = 28;
var PROBE_PICK_GAP = 8;
var PROBE_BTN_W = 96;          /* 开始 / 停止按钮宽 */
var PROBE_BTN_GAP = 8;         /* 两个按钮之间 */
var PROBE_PICK_MIN = 168;      /* 「检测音源」并到按钮右边，至少要留这么宽；窄面板还是单独一行 */
var PROBE_CHECK = 13;          /* 勾选框边长 */
var PROBE_CHECK_GAP = 6;

function probeLegendLines() {
  return [
    '√ 可用 = 脚本给出了直链（试听 / 加密 / 与档位不符的会判 ×）',
    '× 失败 = 这一档没取到，或拿到的不是这一档',
    '— = 脚本或样本没声明这一档（不硬测），或没勾选'
  ];
}

function probeNoteLines(width) {
  var scope = probeScriptId() ? ('只测脚本：' + probeScriptLabel() + '。') : '';
  var text = probeNote
    ? '最近一条：' + probeNote
    : (scope + '样本：每个平台先搜「' + PROBE_KEYWORD + '」，再按档位挑：' +
       '优先用搜索结果里声明支持该档的曲子（每档最多 ' + PROBE_SAMPLES + ' 首），' +
       '没有声明的档位显示 —，不去硬测；每个平台串行、平台内 2 档并行。');
  var raw = wrapNoteText(text, Math.max(120, width - 6));
  var out = [];
  for (var i = 0; i < raw.length && i < 3; i++) out.push({ t: raw[i], c: 'dim' });
  return out;
}

// 检测页最下面那段状态说明
function probeWhen(ts) {
  var d = new Date(ts || Date.now());
  var now = new Date();
  var same = d.getFullYear() === now.getFullYear() &&
             d.getMonth() === now.getMonth() && d.getDate() === now.getDate();
  return (same ? '' : ((d.getMonth() + 1) + '-' + d.getDate() + ' ')) + probeClock(ts);
}

function probeInfoText() {
  var scope = probeScriptId() ? ('只测 ' + probeScriptLabel() + ' · ') : '全部脚本 · ';
  if (probeBusy) return '音质检测：' + scope + probeMsg;
  if (!probeAt) {
    return '音质检测：' + scope + '还没检测过。上面每个平台、每一档前面都有勾选框，' +
           '不想测的可以勾掉；「检测音源」可选只测哪个脚本，然后点「开始检测」。';
  }
  return '音质检测：' + scope + (probeFromSaved ? '上次检测 ' : '') +
         probeWhen(probeAt) + ' · ' + probeSummary();
}

function probeInfoLines(width) {
  var raw = wrapNoteText(probeInfoText(), Math.max(120, width - 6));
  var out = [];
  for (var i = 0; i < raw.length && i < 4; i++) out.push({ t: raw[i], c: 'dim' });
  return out;
}

var PROBE_COL_MIN = 44;
var PROBE_COL_MAX = 190;
var PROBE_HEAD_H1 = 24;        /* 列头一行：勾选框 + 档位名并排 */
var PROBE_HEAD_H2 = 38;        /* 列头两行：勾选框在上、档位名在下（列窄时用） */

/* 列宽够不够把「勾选框 + Hi-Res」并排放一行 */
function probeHeadWide(colW) {
  var room = colW - PROBE_CHECK - PROBE_CHECK_GAP - 6;
  return room >= btnTextNeed(PROBE_Q_LABEL[PROBE_Q[PROBE_Q.length - 1]] || 'Hi-Res');
}

function probeRowH() {
  return Math.max(22, Math.min(34, Math.round((FONT_BASE + 10) * 1.7)));
}

// stretch = 铺满给定宽度（设置右栏用）；否则按浮层的老算法收窄
function probeBlocks(x0, w, top0, stretch) {
  var nameW = Math.max(46, Math.min(92, Math.round(w * 0.2)));
  var colW = Math.floor((w - nameW) / PROBE_Q.length);
  if (stretch) colW = Math.max(PROBE_COL_MIN, Math.min(PROBE_COL_MAX, colW));
  else colW = Math.max(60, Math.min(132, colW));
  var tw = Math.min(w, nameW + colW * PROBE_Q.length);
  var headRowH = probeHeadWide(colW) ? PROBE_HEAD_H1 : PROBE_HEAD_H2;
  var rowH = probeRowH();

  /* 第一行：[开始检测][停止检测] + 右边跟「检测音源」。
     面板太窄（右边剩不下 PROBE_PICK_MIN）就把「检测音源」放回上面单独一行。 */
  var btnH = 28;
  var pairW = PROBE_BTN_W * 2 + PROBE_BTN_GAP;
  var inline = (tw - pairW - 10) >= PROBE_PICK_MIN;
  var pickX = inline ? (x0 + pairW + 10) : x0;
  var pickW = inline ? (tw - pairW - 10) : tw;
  var pickY = top0;
  var btnY = inline ? top0 : (top0 + PROBE_PICK_H + PROBE_PICK_GAP);
  var top = btnY + btnH + 12;

  var tableH = headRowH + PROBE_SRC.length * rowH;
  var legendH = probeLegendLines().length * PROBE_LEGEND_H;
  var noteH = Math.max(1, probeNoteLines(w).length) * PROBE_LEGEND_H;
  var legendY = top + tableH + 10;
  var infoY = legendY + legendH + 6 + noteH + 8;
  var infoH = probeInfoLines(w).length * PROBE_LEGEND_H;
  var bodyH = infoY + infoH - top0;
  return { x0: x0, w: w, tw: tw, nameW: nameW, colW: colW, headRowH: headRowH,
           rowH: rowH, pickX: pickX, pickY: pickY, pickW: pickW, pickH: PROBE_PICK_H,
           top: top, tableH: tableH, legendY: legendY, legendH: legendH, noteH: noteH,
           btnY: btnY, btnH: btnH, inlinePick: inline, infoY: infoY, infoH: infoH, h: bodyH };
}

function probeShift(g, dy) {
  if (!dy) return g;
  var o = {};
  for (var k in g) o[k] = g[k];
  o.pickY += dy;
  o.top += dy;
  o.legendY += dy;
  o.btnY += dy;
  o.infoY += dy;
  return o;
}

function probeGeom() {
  var r = L.overlay;
  if (!r) return null;
  var top0 = overlayTopY();
  var g0 = probeBlocks(r.x + 16, Math.max(180, r.w - 32), top0, false);
  var oy = Math.max(0, Math.min(36, Math.floor((r.y + r.h - 8 - (top0 + g0.h)) / 2)));
  return probeShift(g0, oy);
}

function probeRunRectOf(g) {
  return g ? { x: g.x0, y: g.btnY, w: PROBE_BTN_W, h: g.btnH } : null;
}

function probeStopRectOf(g) {
  return g ? { x: g.x0 + PROBE_BTN_W + PROBE_BTN_GAP, y: g.btnY,
               w: PROBE_BTN_W, h: g.btnH } : null;
}

function probePickRectOf(g) {
  return g ? { x: g.pickX == null ? g.x0 : g.pickX, y: g.pickY,
               w: g.pickW == null ? g.tw : g.pickW, h: g.pickH } : null;
}

/* 表头每一档的勾选框 + 文字位置；hit 是整列（点列头任何地方都能开关这一档）。
   列窄的时候自动改成「勾选框在上、档位名在下」两行，免得档位名被省略号切掉。 */
function probeQHeadRect(g, i) {
  var bx = g.x0 + g.nameW + i * g.colW;
  var lab = PROBE_Q_LABEL[PROBE_Q[i]] || PROBE_Q[i];
  var short = PROBE_Q_SHORT[PROBE_Q[i]] || lab;
  var twoLine = !probeHeadWide(g.colW);
  var lw = btnTextNeed(twoLine ? short : lab) + 2;
  var gw = PROBE_CHECK + PROBE_CHECK_GAP + lw;
  var gx = twoLine ? (bx + Math.round((g.colW - PROBE_CHECK) / 2))
                   : (bx + Math.max(1, Math.round((g.colW - gw) / 2)));
  var tx = gx + PROBE_CHECK + PROBE_CHECK_GAP;
  return {
    twoLine: twoLine,
    box: { x: gx, y: twoLine ? (g.top + 3) : (g.top + Math.round((g.headRowH - PROBE_CHECK) / 2)),
           w: PROBE_CHECK, h: PROBE_CHECK },
    /* 单行时文字宽度给到列右边界：估算偏小时宁可左边多留白，也不让文字被省略号切掉 */
    label: twoLine
      ? { x: bx + 1, y: g.top + 3 + PROBE_CHECK + 1,
          w: Math.max(10, g.colW - 2), h: Math.max(10, g.headRowH - PROBE_CHECK - 4) }
      : { x: tx, y: g.top, w: Math.max(10, bx + g.colW - tx - 2), h: g.headRowH },
    hit: { x: bx, y: g.top, w: g.colW, h: g.headRowH }
  };
}

/* 列头文字：能用长写法（128Kbps / Hi-Res）就用长的，列窄了换短的，再窄才截断 */
function probeHeadLabel(gr, g, i) {
  var q = PROBE_Q[i];
  var long = PROBE_Q_LABEL[q] || q;
  var short = PROBE_Q_SHORT[q] || long;
  var room = Math.max(12, g.colW - PROBE_CHECK - PROBE_CHECK_GAP - 6);
  if (textWidthOf(gr, long, F.small) <= room) return long;
  if (textWidthOf(gr, short, F.small) <= room) return short;
  return probeFitText(short, room);
}

/* 每个平台名前面的勾选框；hit 覆盖左边整块名字区 */
function probePNameRect(g, si) {
  var y = g.top + g.headRowH + si * g.rowH;
  return {
    box: { x: g.x0 + 8, y: y + Math.round((g.rowH - PROBE_CHECK) / 2),
           w: PROBE_CHECK, h: PROBE_CHECK },
    label: { x: g.x0 + 8 + PROBE_CHECK + PROBE_CHECK_GAP, y: y,
             w: Math.max(8, g.nameW - 8 - PROBE_CHECK - PROBE_CHECK_GAP - 2), h: g.rowH },
    hit: { x: g.x0 + 4, y: y + 1, w: Math.max(24, g.nameW - 6), h: g.rowH - 2 }
  };
}

function probeAgainRect() { return probeRunRectOf(probeGeom()); }

function probeStopRect() { return probeStopRectOf(probeGeom()); }

function probePickRect() { return probePickRectOf(probeGeom()); }

/* 切歌时已经打开的评论 / 简介浮层要跟到新曲目。评论按曲目身份刷新，
   简介按歌手刷新；同一个歌手只换歌时，简介保持不动。 */
function overlayTrackKeyOf(track) {
  if (!track) return '';
  return [
    String(track.source || ''),
    String(track.uid || track.id || track.songmid || track.hash || track.rid || ''),
    String(track.artist || ''),
    String(track.title || '')
  ].join('|').toLowerCase();
}

function showOverlayEmpty(kind, msg) {
  if (kind === 'comments') {
    commentLoadId++;
    overlayCommentsKey = '';
  } else {
    bioViewToken++;
    overlayBioName = '';
  }
  openOverlay(kind, kind === 'bio' ? '艺人介绍' : '歌曲评论', msg);
  overlayLoading = false;
  overlayError = msg;
  rebuildOverlayLines(true);
  repaint();
}

function refreshOpenOverlayForPlayback() {
  if (!ovFollowOn()) return;
  if (overlay !== 'comments' && overlay !== 'bio') return;

  var track = null;
  try { track = targetTrack(); } catch (e0) { track = null; }

  if (overlay === 'comments') {
    if (!track || (!track.title && !track.artist)) {
      showOverlayEmpty('comments', '当前曲目没有可用的评论信息');
      return;
    }
    var ckey = overlayTrackKeyOf(track);
    if (ckey && ckey !== overlayCommentsKey) showComments();
    return;
  }

  var name = String((track && track.artist) || '').trim();
  if (!name) {
    showOverlayEmpty('bio', '当前曲目没有歌手信息');
    return;
  }
  if (name !== overlayBioName) showBio();
}

function toggleComments() {
  if (overlay === 'comments') { closeOverlay(); return; }
  showComments();
}

function showComments(src) {
  var track = targetTrack();
  if (!track || (!track.title && !track.artist)) {
    setStatus('没有正在播放的曲目，先播一首再点「评论」', true);
    return;
  }
  if (src !== 'wy' && src !== 'tx') src = '';
  var cid = ++commentLoadId;
  openOverlay('comments', '歌曲评论', docBase(track) + ' · ' + commentSrcName(src));
  overlaySrc = src;
  overlayCommentsKey = overlayTrackKeyOf(track);
  setStatus('正在取' + commentSrcName(src) + '评论：' + docBase(track) + ' …');

  var file = '';
  var dir = cacheSubDir('review');
  if (dir) file = dir + '\\' + docBase(track) + (src ? '.' + src : '') + '.json';

  var cached = readCacheJson(file, COMMENT_TTL);
  if (cached && cached.items && cached.items.length) {
    overlayLoading = false;
    overlayItems = cached.items;
    overlaySubject = docBase(track) + ' · ' + commentSrcName(src) + ' · 缓存 ' + commentTimeText(cached.at);
    rebuildOverlayLines(true);
    setStatus('评论（缓存）：' + cached.items.length + ' 条');
    repaint();
    return;
  }

  withTimeout(NM.providers.comments(track, src || undefined), 25000, '取评论').then(function (items) {
    if (cid !== commentLoadId || overlay !== 'comments') return;
    overlayLoading = false;
    overlayItems = items || [];
    writeCacheJson(file, { at: Date.now(), items: overlayItems });
    overlaySubject = docBase(track) + ' · ' + commentSrcName(src);
    rebuildOverlayLines(true);
    setStatus('评论：' + overlayItems.length + ' 条');
    repaint();
  }, function (e) {
    if (cid !== commentLoadId || overlay !== 'comments') return;
    overlayLoading = false;
    /* 强制源拉取失败：按钮弹回默认链首选，正文提示原因 */
    overlaySrc = '';
    overlayError = '取' + commentSrcName(src || 'wy') + '评论失败：' + ((e && e.message) || e);
    rebuildOverlayLines(true);
    setStatus(overlayError, true);
    repaint();
  });
}

function commentTimeText(t) {
  if (!t) return '未知时间';
  try {
    var d = new Date(Number(t));
    return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate() + ' ' +
           d.getHours() + ':' + (d.getMinutes() < 10 ? '0' : '') + d.getMinutes();
  } catch (e) {
    return '未知时间';
  }
}

function artistPicUrl(url) {
  var u = String(url || '').trim();
  if (!u) return '';
  if (u.indexOf('//') === 0) u = 'https:' + u;
  if (!/music\.126\.net/i.test(u)) return u;
  u = u.split('?')[0];
  return u + '?param=600y600';
}

function slimTrack(t) {
  return {
    uid: t.uid, source: t.source, id: t.id, songmid: t.songmid, mediaMid: t.mediaMid,
    albumId: t.albumId, hash: t.hash, rid: t.rid,
    title: t.title, artist: t.artist, album: t.album,
    duration: t.duration, pic: t.pic, types: t.types || {}
  };
}

function loadBioPic(file, who) {
  bioPicPath = file || '';
  if (!file || !fileReady(file)) return false;
  if (bioPic && bioPicFor === who) return true;
  disposeObj(bioPic);
  bioPic = loadImageFile(file);
  bioPicFor = bioPic ? who : '';
  return !!bioPic;
}

function loadBioSongs(name, id, fromInfo, songsFile, total) {
  var cached = readCacheJson(songsFile, BIO_TTL);
  if (cached && cached.tracks && cached.tracks.length) {
    bioTracks = cached.tracks;
    bioTotal = Number(cached.total) || bioTracks.length;
    bioId = Number(cached.id) || Number(id) || 0;
    return true;
  }
  if (fromInfo && fromInfo.length) {
    bioTracks = fromInfo;
    bioTotal = Math.max(Number(total) || 0, fromInfo.length);
    writeCacheJson(songsFile, {
      at: Date.now(), id: bioId || 0, total: bioTotal,
      tracks: fromInfo.map(slimTrack)
    });
    return true;
  }
  if (!id) return false;
  bioId = Number(id) || 0;
  withTimeout(NM.providers.artistHotSongs(id, 50), 20000, '取热门歌曲').then(function (list) {
    if (overlay !== 'bio' || name !== overlayBioName) return;
    bioTracks = list || [];
    bioTotal = Math.max(Number(total) || 0, bioTracks.length);
    writeCacheJson(songsFile, {
      at: Date.now(), id: bioId, total: bioTotal,
      tracks: bioTracks.map(slimTrack)
    });
    rebuildOverlayLines(true);
    repaint();
  }, function (e) {
    NM.lx.pushLog('warn', '取热门歌曲失败（' + name + '）：' + ((e && e.message) || e));
  });
  return false;
}

function downloadBioPic(pic, picFile, name, force) {
  if (!pic || !picFile || (!force && fileReady(picFile)) || bioPicLoading) return;
  var part = picFile + '.part';
  bioPicLoading = true;
  repaint();
  NM.lx.download(safeUrl(pic), part).then(function () {
    bioPicLoading = false;
    var ok = false;
    var backup = picFile + '.old';
    if (force) {
      try { utils.RemovePath(backup); } catch (eB0) { }
      try { utils.RenamePath(picFile, backup); } catch (eB1) { }
    }
    try { ok = utils.RenamePath(part, picFile); } catch (e) {}
    if (!ok) {
      try { utils.RemovePath(part); } catch (e2) {}
      if (force) { try { utils.RenamePath(backup, picFile); } catch (eB2) { } }
    } else {
      if (force) { try { utils.RemovePath(backup); } catch (eB3) { } }
      try { utils.WriteTextFile(picFile + '.meta', String(Date.now())); } catch (eMeta) { }
      if (overlay === 'bio' && name === overlayBioName) {
        loadBioPic(picFile, name);
        repaint();
      }
    }
  }, function () {
    bioPicLoading = false;
    try { utils.RemovePath(part); } catch (e) {}
    NM.lx.pushLog('warn', '歌手图片下载失败：' + name);
  });
}

function ensureBioRemote(name, picFile, songsFile) {
  withTimeout(NM.providers.artistInfo(name), 25000, '取艺人资料').then(function (info) {
    if (overlay !== 'bio' || name !== overlayBioName) return;
    bioId = Number((info && info.id) || 0) || bioId;
    loadBioSongs(name, bioId, (info && info.tracks) || null, songsFile, info && info.songs);
    if (!bioPic) downloadBioPic(artistPicUrl(info && info.pic), picFile, name);
    setStatus('艺人介绍：' + name);
    rebuildOverlayLines(true);
    repaint();
  }, function () {
    setStatus('艺人介绍（缓存）：' + name);
  });
}

function toggleBio() {
  if (overlay === 'bio') { closeOverlay(); return; }
  if (editKind) commitEdit();
  showBio();
}

function showBio(src) {
  var track = targetTrack();
  var name = String((track && track.artist) || '').trim();
  if (!name) {
    setStatus('不知道歌手是谁，先播一首再按 F4（或点顶栏「简介」）看艺人介绍', true);
    return;
  }
  if (src !== 'apple' && src !== 'wy') src = '';
  bioViewToken++;
  var bioView = bioViewToken;
  overlayBioName = name;
  openOverlay('bio', '艺人介绍', name + ' · ' + bioSrcName(src));
  overlaySrc = src;
  setStatus('正在取' + bioSrcName(src) + '艺人资料：' + name + ' …');

  if (bioPic && bioPicFor !== name) {
    disposeObj(bioPic);
    bioPic = null;
    bioPicFor = '';
  }

  var safeArtist = cleanName(name, 40) || '未知歌手';
  var bioDir = cacheSubDir('bio');
  var artDir = cacheSubDir('artist');
  var bioFile = bioDir ? bioDir + '\\' + safeArtist + (src ? '.' + src : '') + '.txt' : '';
  var picFile = artDir ? artDir + '\\' + safeArtist + (src ? '.' + src : '') + '.jpg' : '';
  var songsFile = artDir ? artDir + '\\' + safeArtist + (src ? '.' + src : '') + '.songs.json' : '';
  bioSongsFile = songsFile;

  var cached = readCacheText(bioFile, BIO_TTL);
  if (cached && cached.trim()) {
    overlayLoading = false;
    overlayText = cached;
    overlaySubject = name + ' · ' + bioSrcName(src) + ' · 缓存';
    loadBioPic(picFile, name);
    if (!loadBioSongs(name, 0, null, songsFile)) ensureBioRemote(name, picFile, songsFile);
    rebuildOverlayLines(true);
    setStatus('艺人介绍（缓存）：' + name);
    repaint();
    return;
  }

  withTimeout(NM.providers.artistInfo(name, src || undefined), 25000, '取艺人资料').then(function (info) {
    if (bioView !== bioViewToken || overlay !== 'bio' || name !== overlayBioName) return;
    overlayLoading = false;
    var text = formatBio(info);
    overlayText = text;
    writeCacheText(bioFile, text);
    overlaySubject = String((info && info.name) || name) + ' · ' + bioSrcName(src);
    setStatus('艺人介绍：' + overlaySubject);

    bioId = Number((info && info.id) || 0) || bioId;
    downloadBioPic(artistPicUrl(info && info.pic), picFile, name);
    loadBioSongs(name, bioId, (info && info.tracks) || null, songsFile, info && info.songs);
    rebuildOverlayLines(true);
    repaint();
  }, function (e) {
    if (bioView !== bioViewToken || overlay !== 'bio' || name !== overlayBioName) return;
    overlayLoading = false;
    /* 强制源拉取失败：按钮弹回默认链首选，正文提示原因 */
    overlaySrc = '';
    overlayError = '取' + bioSrcName(src || 'wy') + '艺人资料失败：' + ((e && e.message) || e);
    rebuildOverlayLines(true);
    setStatus(overlayError, true);
    repaint();
  });
}

function formatBio(info) {
  if (!info) return '';
  var out = [];
  /* 歌手名 / 来源已由简介浮层顶栏（bioIconBar）承载，正文从统计行起 */
  var meta = [];
  if (info.songs) meta.push('单曲 ' + info.songs);
  if (info.albums) meta.push('专辑 ' + info.albums);
  if (meta.length) out.push(meta.join(' · '));
  out.push('');
  if (info.brief) { out.push(String(info.brief)); out.push(''); }
  (info.sections || []).forEach(function (s) {
    if (s && s.text) {
      if (s.title) out.push('【' + s.title + '】');
      out.push(String(s.text));
      out.push('');
    }
  });
  return out.join('\n').replace(/\n{3,}/g, '\n\n').trim();
}
function inRect(r, x, y) {
  return !!r && x >= r.x && x < r.x + r.w && y >= r.y && y < r.y + r.h;
}

function platformRect(i) {
  if (hidePlatformRow) return null;
  var g = headGrid();
  return { x: g.x + i * (g.w + g.gap), y: 36, w: g.w, h: hdRow2H() };
}

function switchPlatform(p) {
  p = platformKnown(p);
  if (platform === p) return;
  platform = p;
  boardIndex = 0;
  refreshBoards();
  tracks = [];
  trackTitle = '';
  selected = -1;
  trackScroll = 0;
  if (tab === 0) loadBoard();
  else if (tab === 1 && searchKeyword) openSearchAgain();
  else if (tab === 1) loadHot(true);
  else if (isBrowseTab()) {
    if (collMode === 'search' && collKeyword) runBrowseSearch();
    else loadRecommend(false);
  }
  repaint();
}

function applyPlatformMode() {
  HEAD_H = headHeight();
  syncPanelSize();
  computeLayout();
  syncQuality();
  if (hidePlatformRow) {
    switchPlatform(fixedPlatform);
  } else {
    var back = String(getP('lx.platform', '') || '');
    switchPlatform(back || platform);
  }
  repaint();
}

/* 第二排平台条的显示 / 隐藏，只此一处改状态：
   设置页的「第二排音源平台」和双击左上角 Logo 都走这里，
   保证属性、运行时变量、布局、音质条、状态栏提示四者不会各说各的。 */
function platformRowStatus() {
  /* 底栏只有一行、还可以被截断：只留「变化了什么 + 怎么切回去」，
     隐藏后平台名和音质在顶栏上都看不见了，所以各留一句 */
  return hidePlatformRow
    ? '已隐藏第二排平台，数据来自 ' + platformName(fixedPlatform) +
      ' · 点左上角 Logo 可恢复'
    : '已显示第二排平台，音质 ' + qualityName(quality) +
      ' · 点左上角 Logo 可隐藏';
}

function setPlatformRowHidden(on) {
  on = !!on;
  setProp('lx.hidePlatformRow', on ? 1 : 0);
  hidePlatformRow = on;
  syncQuality();
  applyPlatformMode();
  applyHeadFeats();   /* 压缩模式切换会影响第二排功能是否生效 */
  setStatus(platformRowStatus());
  repaint();
}

function togglePlatformRow() {
  setPlatformRowHidden(!hidePlatformRow);
}

function qualityBarW() {
  /* 要放得下最长的一档（音质 FLAC24）；以前写死 96，多一档就会被省略号吃掉 */
  var k = clamp((FONT_BASE || 12) / 12, 1, 1.6);
  return Math.round(120 * k);
}

var HB_GAP = 6;
var SET_W = 50;
var HEAD_BTN_W = 50;
/* 压缩模式（隐藏第二排音源平台）下，右侧三颗按钮文字换成字符，宽度收成方块 */
var HEAD_BTN_W_COMPACT = 32;

function headCompact() { return hidePlatformRow; }
function headBtnY() { return headCompact() ? 8 : 36; }
function headBtnH() { return headCompact() ? hdRow1H() : hdRow2H(); }

function headHeight() {
  return headCompact() ? Math.max(40, 8 + hdRow1H() + 6)
                       : Math.max(62, 36 + hdRow2H() + 2);
}

function textBtnW() {
  var k = clamp((FONT_BASE || 12) / 12, 1, 1.35);
  return Math.round(HEAD_BTN_W * k);
}

function settingsRect() {
  var w = Math.min(headCompact() ? HEAD_BTN_W_COMPACT : SET_W, Math.max(0, W - PAD));
  return { x: W - PAD - w, y: headBtnY(), w: w, h: headBtnH() };
}

function qualityRect() {
  if (headCompact()) return null;
  var s = settingsRect();
  var w = qualityBarW();
  return { x: s.x - HB_GAP - w, y: 36, w: w, h: hdRow2H() };
}

function commentsRect() {
  var w = headCompact() ? HEAD_BTN_W_COMPACT : textBtnW();
  var x = headCompact() ? (settingsRect().x - HB_GAP - w)
                        : (qualityRect().x - HB_GAP - w);
  return { x: x, y: headBtnY(), w: w, h: headBtnH() };
}

function bioRect() {
  var c = commentsRect();
  var w = headCompact() ? HEAD_BTN_W_COMPACT : textBtnW();
  var x = headCompact() ? (c.x - HB_GAP - w) : c.x;
  return { x: x, y: 8, w: w, h: hdRow1H() };
}

/* ===========================================================================
   顶栏空白区功能（两排各自独立，设置 → 外观 →「标题栏空白区」）
     none  留空（什么都不画）
     spec  播放曲目频谱（移植 WSHlyrics_title 的 FFT 方案，柱色跟随封面）
     ctrl  播放控制（上一首 / 播放暂停 / 停止 / 下一首 / 音量，MDL2 图标）
     dmk   评论弹幕（一排一条竖向滚动；两排都开时共享评论列表，同屏不重复）
     seek  播放进度（整排进度条，按下 / 拖动都可直接跳转）
   规则：
   · 「隐藏第二排平台」压缩模式只有一排，第二排的设置自动失效；
   · 排宽不足该功能的最小宽度时整排不画；
   · 原来的「单击定位」已移走：双击底部状态栏（左半 → 左列表 / 右半 →
     右侧播放列表），右栏右键菜单里也有常驻的「定位播放曲目」。
   =========================================================================== */
var HEAD_FEATS = ['none', 'spec', 'ctrl', 'dmk', 'seek'];

function headFeatOf(row) {
  var v = '';
  try { v = String(getP(row === 1 ? 'lx.headRow1' : 'lx.headRow2', '') || ''); } catch (e0) { v = ''; }
  if (HEAD_FEATS.indexOf(v) < 0) v = 'none';
  if (row === 2 && headCompact()) return 'none';   /* 压缩模式没有第二排 */
  return v;
}

function headFeatName(v) {
  if (v === 'spec') return '频谱';
  if (v === 'ctrl') return '播放控制';
  if (v === 'dmk') return '评论弹幕';
  if (v === 'seek') return '播放进度';
  return '留空';
}

function headFeatMinW(feat) {
  if (feat === 'spec') return 80;
  if (feat === 'ctrl') return 80;
  if (feat === 'dmk') return 96;
  if (feat === 'seek') return 64;
  return 0;
}

/* 某一排的空白矩形：页签右端 → 本排最左控件之间。
   功能没开 / 太窄返回 null，调用方一律按「这一排没有」处理。 */
function headRowRect(row) {
  var feat = headFeatOf(row);
  if (feat === 'none') return null;
  var x0 = tabsEnd() + Math.max(6, TAB_GAP);
  var right = W - PAD;
  var cand, i, rr;
  if (row === 1) {
    cand = [bioRect(), scriptBarRect()];
    if (headCompact()) cand = cand.concat([commentsRect(), settingsRect()]);
  } else {
    cand = [qualityRect(), commentsRect(), settingsRect()];
    /* 平台 chip 与页签同网格，但音源脚本增减后个数可能不等于页签数，
       多出来的会伸进空白区：边界让位给它们，命中区不能盖住 chip */
    var order = NM.providers.order;
    for (var p = 0; p < order.length; p++) {
      var pr = platformRect(p);
      if (pr && pr.x > x0 && pr.x < right) right = pr.x;
    }
  }
  for (i = 0; i < cand.length; i++) {
    rr = cand[i];
    if (rr && rr.x > 0 && rr.x < right) right = rr.x;
  }
  var w = right - 6 - x0;
  /* 两排末端各留出角标按钮的位置（功能条不盖住它们）。
     压缩模式下没有第二排，轮换按钮挪到第一排末端 */
  if (row === 1 && (headGearRect() || headCycleRect())) w -= 30;
  if (row === 2 && headCycleRect()) w -= 30;
  if (w < Math.max(40, headFeatMinW(feat))) return null;
  return { x: x0, y: row === 1 ? 8 : 36, w: w,
           h: row === 1 ? hdRow1H() : hdRow2H(), row: row, feat: feat };
}

/* 第一排末端的小齿轮：直达 设置 → 外观 → 标题栏空白区（小节在底部）。
   压缩模式下第一排本来就显设置按钮，不重复出 */
function headGearRect() {
  if (headCompact()) return null;
  var x0 = tabsEnd() + Math.max(6, TAB_GAP);
  var right = W - PAD;
  var cand = [bioRect(), scriptBarRect()];
  for (var i = 0; i < cand.length; i++) {
    var rr = cand[i];
    if (rr && rr.x > 0 && rr.x < right) right = rr.x;
  }
  if (right - 6 - x0 < 40) return null;
  return { x: right - 30, y: 8, w: 24, h: hdRow1H() };
}

/* 打开设置并滚到「外观」最底部（标题栏空白区小节） */
function openHeadSettings() {
  openSettings();                /* 自带互斥：先关掉简介 / 评论浮层 */
  setCat = 'look';
  setScroll = settingsLayout().maxScroll;
  repaint();
}

/* 第二排末端的轮换按钮：点一下换一种第二排显示内容（留空→频谱→
   控制→弹幕→进度→留空）。压缩模式下没有第二排，按钮挪到第一排
   末端（评论 / 设置按钮左侧），控制它左边的第一排功能，即时显示 */
function headCycleRect() {
  var x0 = tabsEnd() + Math.max(6, TAB_GAP);
  var right = W - PAD;
  var cand = [bioRect(), qualityRect(), commentsRect(), settingsRect()];
  var order = NM.providers.order;
  for (var p = 0; p < order.length; p++) {
    var pr = platformRect(p);
    if (pr && pr.x > x0 && pr.x < right) right = pr.x;
  }
  for (var i = 0; i < cand.length; i++) {
    var rr = cand[i];
    if (rr && rr.x > 0 && rr.x < right) right = rr.x;
  }
  if (right - 6 - x0 < 40) return null;
  return headCompact()
    ? { x: right - 30, y: headBtnY(), w: 24, h: headBtnH() }
    : { x: right - 30, y: 36, w: 24, h: hdRow2H() };
}

function headCycleRow() {
  /* 压缩模式没有第二排：轮换按钮控制它左边的第一排功能，即时显示；
     正常模式仍控制第二排。读存的属性而不是 headFeatOf(row)，
     压缩模式下第二排被强制留空，按存值轮换才切得出「留空」以外档位 */
  var row = headCompact() ? 1 : 2;
  var key = row === 1 ? 'lx.headRow1' : 'lx.headRow2';
  var cur = '';
  try { cur = String(getP(key, '') || ''); } catch (e0) { cur = ''; }
  if (HEAD_FEATS.indexOf(cur) < 0) cur = 'none';
  var next = HEAD_FEATS[(HEAD_FEATS.indexOf(cur) + 1) % HEAD_FEATS.length];
  setProp(key, next);
  applyHeadFeats();
  setStatus('标题栏' + (row === 1 ? '第一排' : '第二排') + '：' + headFeatName(next));
}

/* 指针落在哪个功能排里（ctrl / seek 需要手型光标） */
function headRowHit(x, y) {
  for (var row = 1; row <= 2; row++) {
    var r = headRowRect(row);
    if (r && inRect(r, x, y)) return r;
  }
  return null;
}

/* 只刷标题栏这一条（物理坐标 = 逻辑 × UI_S），别整幅重绘 */
function repaintHead(r) {
  try {
    if (r && window.RepaintRect) {
      window.RepaintRect(Math.round(r.x * UI_S) - 1, Math.round(r.y * UI_S) - 1,
                         Math.max(2, Math.round(r.w * UI_S) + 2),
                         Math.max(2, Math.round(r.h * UI_S) + 2));
      return;
    }
  } catch (e0) { }
  repaint();
}

/* 设置里改了功能 / 布局变了：对齐定时器和缓存 */
function applyHeadFeats() {
  setVer++;
  setLayoutCache = null;
  dmk.rows[0] = null;
  dmk.rows[1] = null;
  if (dmkEnabled()) {
    if (dmk.items.length) dmkSetItems(dmk.items);   /* 重新分配两排 */
    else dmkLoadForNow();
  }
  hspecEnsure();
  repaint();
}

/* ===== 频谱（移植自 WSHlyrics_title，名字加 h 前缀防撞）===== */
var HSPEC_N = 2048;
var HSPEC_FMIN = 30, HSPEC_FMAX = 16000;
var HSPEC_MAXBARS = 96;
var hspec = null;
var hspec_cover = { key: null, scheme: null, retry: 0, poll: 0, lastErr: '' };

function hRGB2HSL(c) {
  var r = ((c >> 16) & 0xff) / 255, g = ((c >> 8) & 0xff) / 255, b = (c & 0xff) / 255;
  var mx = Math.max(r, g, b), mn = Math.min(r, g, b);
  var l = (mx + mn) / 2, h = 0, s = 0, d = mx - mn;
  if (d > 0.00001) {
    s = (l > 0.5) ? d / (2 - mx - mn) : d / (mx + mn);
    if (mx === r) h = (g - b) / d + (g < b ? 6 : 0);
    else if (mx === g) h = (b - r) / d + 2;
    else h = (r - g) / d + 4;
    h /= 6;
  }
  return [h, s, l];
}
function hHSL2RGB(h, s, l) {
  h = ((h % 1) + 1) % 1;
  s = clamp(s, 0, 1);
  var r, g, b;
  if (s === 0) { r = g = b = l; }
  else {
    var q = (l < 0.5) ? l * (1 + s) : l + s - l * s;
    var p = 2 * l - q;
    var hue = function (t) {
      if (t < 0) t += 1;
      if (t > 1) t -= 1;
      if (t < 1 / 6) return p + (q - p) * 6 * t;
      if (t < 1 / 2) return q;
      if (t > 2 / 3) return p + (q - p) * (2 / 3 - t) * 6;
      return p;
    };
    r = hue(h + 1 / 3); g = hue(h); b = hue(h - 1 / 3);
  }
  return (0xff000000 | (Math.round(r * 255) << 16) | (Math.round(g * 255) << 8) | Math.round(b * 255)) >>> 0;
}
function hMixColour(c1, c2, t) {
  t = clamp(t, 0, 1);
  var r = Math.round(((c1 >> 16) & 0xff) + (((c2 >> 16) & 0xff) - ((c1 >> 16) & 0xff)) * t);
  var g = Math.round(((c1 >> 8) & 0xff) + (((c2 >> 8) & 0xff) - ((c1 >> 8) & 0xff)) * t);
  var b = Math.round((c1 & 0xff) + ((c2 & 0xff) - (c1 & 0xff)) * t);
  return (0xff000000 | (r << 16) | (g << 8) | (b)) >>> 0;
}
function hspecDark() {
  try { return luminanceOf(C.bg) < 0.5; } catch (e) { return true; }
}
/* 原生取色：GetThemeColourSchemeJSON 优先（OKLab K-means），退 GetColourSchemeJSON */
function hspecCoverScheme(img) {
  if (!img) return null;
  var size = 15;
  var dark = hspecDark();
  try {
    if (typeof img.GetThemeColourSchemeJSON === 'function') {
      var cs = JSON.parse(img.GetThemeColourSchemeJSON(size));
      if (cs && typeof cs === 'object' && Object.keys(cs).length) {
        var bg = ((cs.backgroundColor >>> 0) & 0xffffff) | 0xff000000;
        var hl = ((cs.playingBackgroundColor >>> 0) & 0xffffff) | 0xff000000;
        if (((hl ^ bg) & 0xffffff) === 0)
          hl = hMixColour(bg, dark ? 0xffffffff : 0xff000000, 0.35);
        return { hl: hl >>> 0, bg: bg >>> 0 };
      }
      hspec_cover.lastErr = '主题配色方案是空对象';
    } else hspec_cover.lastErr = '没有 GetThemeColourSchemeJSON';
  } catch (e1) { hspec_cover.lastErr = '取色异常：' + ((e1 && e1.message) || e1); }

  try {
    if (typeof img.GetColourSchemeJSON === 'function') {
      var arr = JSON.parse(img.GetColourSchemeJSON(size));
      if (arr && arr.length) {
        var hl2 = (arr[0].col >>> 0) & 0xffffff;
        for (var ai = 0; ai < arr.length && ai < 8; ai++) {
          var a0 = hRGB2HSL(arr[ai].col >>> 0);
          if (a0[2] > 0.12 && a0[2] < 0.92 && a0[1] > 0.12) { hl2 = (arr[ai].col >>> 0) & 0xffffff; break; }
        }
        hl2 |= 0xff000000;
        var bg2 = hMixColour(hl2 >>> 0, dark ? 0xff000000 : 0xffffffff, 0.62);
        return { hl: hl2 >>> 0, bg: bg2 >>> 0 };
      }
      hspec_cover.lastErr = '调色板是空数组';
    }
  } catch (e2) { hspec_cover.lastErr = '调色板异常：' + ((e2 && e2.message) || e2); }
  return null;
}
function hspecCoverRequest(force) {
  var key = null;
  try {
    var it = fb.GetNowPlaying();
    if (it) { var p = String(it.Path || ''); if (p) key = p; }
  } catch (e0) { key = null; }
  if (!key) {
    if (hspec_cover.scheme) { hspec_cover.scheme = null; hspecBuildPalette(); }
    hspec_cover.key = null;
    return;
  }
  if (!force) {
    if (key === hspec_cover.key) {
      if (hspec_cover.scheme || hspec_cover.retry >= 5) return;
      hspec_cover.retry++;
    } else { hspec_cover.key = key; hspec_cover.retry = 0; }
  } else { hspec_cover.key = key; hspec_cover.retry = 0; }

  var img = null;
  try {
    if (typeof utils.GetAlbumArtV2 === 'function') {
      var md = null;
      try { md = fb.GetNowPlaying(); } catch (e1) { md = null; }
      if (md) {
        try { img = utils.GetAlbumArtV2(md, 0, false); } catch (eV1) { img = null; }
        if (!img) { try { img = utils.GetAlbumArtV2(md, 0); } catch (eV2) { img = null; } }
      }
    }
  } catch (eV0) { img = null; }
  if (!img) { hspec_cover.lastErr = '取不到封面图'; return; }
  hspec_cover.lastErr = '';
  var sc = null;
  try { sc = hspecCoverScheme(img); } catch (eSch) { sc = null; }
  if (sc || !hspec_cover.scheme) hspec_cover.scheme = sc;
  hspecBuildPalette();
}
function hspecBuildPalette() {
  if (!hspec) return;
  var dark = hspecDark();
  var sc = hspec_cover.scheme;
  var hh = 0, topS = 0, topL, botL;
  if (sc) {
    var th = hRGB2HSL(sc.hl), bh = hRGB2HSL(sc.bg);
    hh = th[0];
    topS = th[1];
    topL = th[2];
    botL = bh[2] * 0.55 + th[2] * 0.45;
  } else {
    topL = dark ? 0.76 : 0.16;
    botL = dark ? 0.36 : 0.58;
  }
  /* 提亮：深色背景往亮推、浅色往暗压（固定 60 档） */
  var lift = (dark ? 1 : -1) * 0.6 * 0.16;
  topL += lift;
  botL += lift * 0.8;
  if (topS < 0.10) topS = 0;
  else topS = Math.min(1, Math.max(0.45, topS));
  var botS = topS * 0.85;
  var delta = 0.18;
  if (dark) {
    if (topL < 0.58) topL = 0.58;
    if (topL > 0.95) topL = 0.95;
    if (botL > topL - delta) botL = topL - delta;
    if (botL < 0.24) botL = 0.24;
  } else {
    if (topL > 0.42) topL = 0.42;
    if (topL < 0.08) topL = 0.08;
    if (botL < topL + delta) botL = topL + delta;
    if (botL > 0.92) botL = 0.92;
  }
  hspec.topColour = hHSL2RGB(hh, topS, topL);
  hspec.botColour = hHSL2RGB(hh, botS, botL);
  hspec.peakColour = dark
    ? hMixColour(hspec.topColour, 0xfff7faff, 0.42)
    : hMixColour(hspec.topColour, 0xff000000, 0.35);
  hspec.ramp = null;
}
/* 纵向渐变带：索引 0 = 底部（暗），末尾 = 顶部（亮） */
function hspecRamp(n) {
  if (n < 2) n = 2;
  if (hspec.ramp && hspec.rampKey === n) return hspec.ramp;
  var a = [];
  for (var i = 0; i < n; i++) {
    var t = i / (n - 1);
    a.push(hMixColour(hspec.botColour, hspec.topColour, Math.pow(t, 0.72)));
  }
  hspec.ramp = a;
  hspec.rampKey = n;
  return a;
}
function hspecInit() {
  if (hspec) return;
  hspec = {
    pcm: new Float32Array(131072),
    info: { SampleCount: 0, ChannelCount: 0, SampleRate: 0, ChannelConfig: 0 },
    re: new Float64Array(HSPEC_N),
    im: new Float64Array(HSPEC_N),
    mag: new Float64Array((HSPEC_N >> 1) + 1),
    win: new Float64Array(HSPEC_N),
    lo: new Int32Array(HSPEC_MAXBARS),
    hi: new Int32Array(HSPEC_MAXBARS),
    p0: new Float64Array(HSPEC_MAXBARS),
    p1: new Float64Array(HSPEC_MAXBARS),
    level: new Float64Array(HSPEC_MAXBARS),
    peak: new Float64Array(HSPEC_MAXBARS),
    pvel: new Float64Array(HSPEC_MAXBARS),
    hold: new Float64Array(HSPEC_MAXBARS),
    bands: 0, sr: 0, timer: null, lastTick: 0, quiet: true, ok: false,
    topColour: 0, botColour: 0, peakColour: 0, ramp: null, rampKey: 0
  };
  for (var i = 0; i < HSPEC_N; i++)
    hspec.win[i] = 0.5 - 0.5 * Math.cos(2 * Math.PI * i / (HSPEC_N - 1));
  hspecBuildPalette();
  hspec_cover.key = null;
  hspec_cover.retry = 0;
  hspecCoverRequest(true);
}
/* 迭代基-2 radix-2 FFT，原地改写 re/im */
function hspecFFT(re, im, n) {
  var i, j, k, len, half, wr, wi, cr, ci, tr, ti, ur, ui, vr, vi, bit, ang, ncr;
  for (i = 1, j = 0; i < n; i++) {
    bit = n >> 1;
    for (; j & bit; bit >>= 1) j ^= bit;
    j ^= bit;
    if (i < j) {
      tr = re[i]; re[i] = re[j]; re[j] = tr;
      ti = im[i]; im[i] = im[j]; im[j] = ti;
    }
  }
  for (len = 2; len <= n; len <<= 1) {
    half = len >> 1;
    ang = -2 * Math.PI / len;
    wr = Math.cos(ang); wi = Math.sin(ang);
    for (i = 0; i < n; i += len) {
      cr = 1; ci = 0;
      for (k = 0; k < half; k++) {
        ur = re[i + k]; ui = im[i + k];
        vr = re[i + k + half] * cr - im[i + k + half] * ci;
        vi = re[i + k + half] * ci + im[i + k + half] * cr;
        re[i + k] = ur + vr; im[i + k] = ui + vi;
        re[i + k + half] = ur - vr; im[i + k + half] = ui - vi;
        ncr = cr * wr - ci * wi;
        ci = cr * wi + ci * wr;
        cr = ncr;
      }
    }
  }
}
/* 对数分带；低频带比一个 bin 还窄时用几何中心插值 */
function hspecConfigBands(count, sr) {
  if (count > HSPEC_MAXBARS) count = HSPEC_MAXBARS;
  if (count !== hspec.bands) {
    for (var z = 0; z < HSPEC_MAXBARS; z++) {
      hspec.level[z] = 0; hspec.peak[z] = 0; hspec.pvel[z] = 0; hspec.hold[z] = 0;
    }
  }
  var half = HSPEC_N >> 1;
  var scale = HSPEC_N / (sr || 44100);
  var ratio = HSPEC_FMAX / HSPEC_FMIN;
  for (var i = 0; i < count; i++) {
    var f0 = HSPEC_FMIN * Math.pow(ratio, i / count);
    var f1 = HSPEC_FMIN * Math.pow(ratio, (i + 1) / count);
    var a = f0 * scale, b = f1 * scale;
    hspec.p0[i] = a; hspec.p1[i] = b;
    var b0 = Math.max(1, Math.floor(a));
    var b1 = Math.min(half, Math.max(b0 + 1, Math.ceil(b)));
    hspec.lo[i] = b0; hspec.hi[i] = b1;
  }
  hspec.bands = count;
  hspec.sr = sr || 44100;
}
function hspecGrab() {
  var info = hspec.info;
  info.SampleCount = 0;
  try {
    if (typeof fb.GetAudioChunkTo === 'function') {
      if (!fb.GetAudioChunkTo(hspec.pcm, 0.05, -0.02, info)) return false;
    } else if (typeof fb.GetAudioChunk === 'function') {
      var c = fb.GetAudioChunk(0.05, -0.02);
      if (!c) return false;
      info.SampleCount = c.SampleCount || 0;
      info.ChannelCount = c.ChannelCount || 0;
      info.SampleRate = c.SampleRate || 0;
      if (typeof c.CopyDataTo === 'function') {
        var need = info.SampleCount * info.ChannelCount;
        if (need > 0) {
          if (hspec.pcm.length < need) hspec.pcm = new Float32Array(need);
          if (!c.CopyDataTo(hspec.pcm)) return false;
        }
      } else if (c.Data) hspec.pcm = c.Data;
      else return false;
    } else return false;
  } catch (e) { return false; }
  return info.SampleCount > 0 && info.ChannelCount > 0 && info.SampleRate > 0;
}
function hspecAnalyse(dt) {
  var info = hspec.info, n = HSPEC_N, half = n >> 1;
  var ch = info.ChannelCount || 2;
  var used = 0, i, k;
  if (hspec.ok) {
    used = Math.min(info.SampleCount, n);
    if (used < 64) used = 0;
  }
  if (used > 0) {
    var first = info.SampleCount - used;
    for (i = 0; i < n; i++) { hspec.re[i] = 0; hspec.im[i] = 0; }
    for (i = 0; i < used; i++) {
      var sum = 0, off = (first + i) * ch;
      for (k = 0; k < ch; k++) sum += hspec.pcm[off + k] || 0;
      hspec.re[i] = (sum / ch) * hspec.win[i];
    }
    hspecFFT(hspec.re, hspec.im, n);
    var gain = 4 / used;
    for (i = 0; i <= half; i++)
      hspec.mag[i] = Math.sqrt(hspec.re[i] * hspec.re[i] + hspec.im[i] * hspec.im[i]) * gain;
  }
  var attack = 1 - Math.exp(-dt / 0.018);
  var release = 1 - Math.exp(-dt / 0.095);
  var gravity = 3.0;
  for (i = 0; i < hspec.bands; i++) {
    var target = 0;
    if (used > 0) {
      var a = hspec.p0[i], b = hspec.p1[i], mag;
      if (b - a < 1) {
        var cPos = Math.max(1, Math.min(half - 1, Math.sqrt(a * b)));
        var bIdx = Math.floor(cPos), frac = cPos - bIdx;
        var m0 = hspec.mag[bIdx], m1 = hspec.mag[Math.min(half, bIdx + 1)];
        mag = m0 + (m1 - m0) * frac;
      } else {
        var energy = 0, cnt = 0;
        for (k = hspec.lo[i]; k < hspec.hi[i] && k <= half; k++) { energy += hspec.mag[k] * hspec.mag[k]; cnt++; }
        mag = Math.sqrt(energy / Math.max(1, cnt));
      }
      var db = 20 * Math.log(Math.max(1e-12, mag)) / Math.LN10;
      target = (db + 72) / 72;
      if (target < 0) target = 0; else if (target > 0.98) target = 0.98;
    }
    var lv = hspec.level[i];
    lv += (target - lv) * (target >= lv ? attack : release);
    if (lv < 0) lv = 0; else if (lv > 0.98) lv = 0.98;
    hspec.level[i] = lv;
    var pk = hspec.peak[i];
    if (lv >= pk) { pk = lv; hspec.pvel[i] = 0; hspec.hold[i] = 0.10; }
    else {
      var hd = hspec.hold[i] - dt;
      if (hd < 0) hd = 0;
      hspec.hold[i] = hd;
      if (hd <= 0) {
        var vel = hspec.pvel[i] + gravity * dt;
        pk -= vel * dt;
        hspec.pvel[i] = vel;
        if (pk <= lv) { pk = lv; hspec.pvel[i] = 0; }
      }
    }
    if (pk < lv) pk = lv; else if (pk > 0.98) pk = 0.98;
    hspec.peak[i] = pk;
  }
}
/* 单根柱子的纵向渐变（矮柱不至于全黑、柱顶 1px 高光） */
function hspecFillBar(gr, px, barW, topY, baseY, bh, plotH, ramp, rampN) {
  if (bh <= 1) { gr.FillSolidRect(px, topY, barW, 1, ramp[rampN - 1]); return; }
  var segH = bh >= 30 ? 6 : (bh >= 12 ? 4 : 2);
  var y = baseY, guard = 0;
  while (y > topY && guard++ < 64) {
    var sh = segH;
    if (sh > y - topY) sh = y - topY;
    var y2 = y - sh;
    var tAbs = (baseY - y2) / plotH;
    var tBar = (baseY - y2) / bh;
    var t = tAbs * 0.62 + tBar * 0.38;
    t = clamp(t, 0, 1);
    var ci = clamp(Math.round(t * (rampN - 1)), 0, rampN - 1);
    gr.FillSolidRect(px, y2, barW, sh, ramp[ci]);
    y = y2;
  }
  if (barW >= 3) gr.FillSolidRect(px, topY, barW, 1, ramp[rampN - 1]);
}
function headSpecDraw(gr, r) {
  if (!hspec || r.w < 24 || r.h < 10) return;
  var barW = 3, gap = 2;
  var count = Math.floor((r.w + gap) / (barW + gap));
  if (count < 4) return;
  if (count > HSPEC_MAXBARS) count = HSPEC_MAXBARS;
  if (count !== hspec.bands || !hspec.sr)
    hspecConfigBands(count, hspec.info.SampleRate || hspec.sr || 44100);
  var plotH = r.h - 2;
  if (plotH < 6) return;
  var baseY = r.y + r.h - 1;
  var ramp = hspecRamp(plotH);
  if (!ramp) return;
  var rampN = ramp.length;
  var peakCol = hspec.peakColour || ramp[rampN - 1];
  for (var i = 0; i < count; i++) {
    var lv = hspec.level[i];
    var px = r.x + i * (barW + gap);
    if (lv > 0.003) {
      var bh = Math.round(lv * plotH);
      if (bh < 1) bh = 1;
      hspecFillBar(gr, px, barW, baseY - bh, baseY, bh, plotH, ramp, rampN);
    }
    var pk = hspec.peak[i];
    if (pk > lv + 0.008 && pk > 0.01)
      gr.FillSolidRect(px, baseY - Math.round(pk * plotH), barW, 1, peakCol);
  }
}
function hspecTick() {
  if (!hspec) return;
  var rows = [];
  for (var row = 1; row <= 2; row++) {
    var rr = headRowRect(row);
    if (rr && rr.feat === 'spec') rows.push(rr);
  }
  if (!rows.length) return;
  var r = rows[0];
  if (setOpen || overlay) return;
  var vis = true;
  try { vis = window.IsVisible !== false; } catch (eVis) { vis = true; }
  if (!vis) return;
  var now = Date.now();
  var dt = hspec.lastTick ? (now - hspec.lastTick) / 1000 : 0.033;
  hspec.lastTick = now;
  if (dt < 0.002) dt = 0.002; else if (dt > 0.25) dt = 0.25;
  hspec.ok = hspecGrab();
  /* 封面拾色的低频兜底（封面可能晚于切歌就绪） */
  hspec_cover.poll++;
  if (hspec_cover.poll >= 30) { hspec_cover.poll = 0; hspecCoverRequest(false); }
  var cnt = Math.floor((r.w + 2) / 5);
  if (cnt < 4) cnt = 4;
  if (cnt > HSPEC_MAXBARS) cnt = HSPEC_MAXBARS;
  if (cnt !== hspec.bands || !hspec.sr) hspecConfigBands(cnt, hspec.info.SampleRate || 44100);
  hspecAnalyse(dt);
  var active = hspec.ok;
  if (!active) {
    for (var i = 0; i < hspec.bands; i++) {
      if (hspec.level[i] > 0.004 || hspec.peak[i] > 0.004) { active = true; break; }
    }
  }
  if (active) {
    hspec.quiet = false;
  } else if (!hspec.quiet) {
    hspec.quiet = true;          /* 柱子落干净后补最后一帧，然后不再刷 */
  } else return;                 /* 静止期不刷 */
  for (var ri = 0; ri < rows.length; ri++) repaintHead(rows[ri]);
}
function hspecStop() {
  if (hspec && hspec.timer) { clearInterval(hspec.timer); hspec.timer = null; }
}
function hspecStart() {
  hspecStop();
  hspecInit();
  var fps = 60;
  try { fps = Number(getP('lx.specFps', 60)) || 60; } catch (e0) { fps = 60; }
  fps = clamp(fps, 5, 60);
  hspec.lastTick = 0;
  hspec.quiet = true;
  hspec.timer = setInterval(hspecTick, Math.round(1000 / fps));
}
function hspecEnsure() {
  var need = false;
  for (var row = 1; row <= 2; row++) {
    var r = headRowRect(row);
    if (r && r.feat === 'spec') need = true;
  }
  if (need) {
    if (!hspec) hspecInit();
    if (!(hspec && hspec.timer)) hspecStart();
  } else if (hspec && hspec.timer) hspecStop();
}

/* ===== 播放控制 ===== */
var HEAD_CTRL_IDS = ['prev', 'play', 'next', 'stop', 'loop', 'vol'];
var HEAD_CTRL_IDS_NOLOOP = ['prev', 'play', 'next', 'stop', 'vol'];
/* Segoe MDL2 Assets 码点：上一首(E760) / 播放(E1D2) / 暂停(ECE4) / 停止(F12A) / 下一首(E761) /
   单曲循环开(E8ED) / 循环关·列表循环样(E8EE) / 音量(F0EE) / 无声(F0EB) / 设置(E15E) / 轮换(E8AB) */
var HEAD_ICONS = { prev: '\uE760', play: '\uE1D2', pause: '\uECE4',
                   stop: '\uF12A', next: '\uE761', loop: '\uE8ED',
                   loopAll: '\uE8EE', vol: '\uF0EE', mute: '\uF0EB',
                   gear: '\uE15E', cycle: '\uE8AB' };
var headBtnHot = '';       /* 悬停的按钮（id + 排号），进出时重画一次 */
var headVolDrag = null;    /* { y0, v0 } 拖动调音量 */
var volPrev = -10;         /* 静音前的音量，再点恢复 */
var headLoopPrev = 0;      /* 开单曲循环前的播放模式，关掉时还原 */

function headCtrlRects(r) {
  var ids = (r.w >= 120) ? HEAD_CTRL_IDS
          : (r.w >= 110) ? HEAD_CTRL_IDS_NOLOOP
          : ['prev', 'play', 'next', 'stop'];
  /* 排够宽（≥190）时音量滑块紧跟在音量图标右边（整组按钮+滑块居中），
     不做右对齐；窄排维持原来的纯按钮布局（110 以下连音量钮都不出） */
  var zw = clamp(Math.floor(r.w / ids.length), 20, 32);
  var slW = 0;
  if (r.w >= 190) slW = clamp(r.w - zw * ids.length - 20, 56, 96);
  var total = zw * ids.length + (slW ? slW + 6 : 0);
  if (total > r.w) {
    /* 空间不够：收紧按钮档位再试一次 */
    zw = clamp(Math.floor((r.w - (slW ? slW + 6 : 0)) / ids.length), 20, 32);
    total = zw * ids.length + (slW ? slW + 6 : 0);
    if (total > r.w) return null;
  }
  var x0 = r.x + Math.floor((r.w - total) / 2);
  var out = { ids: ids, zw: zw, sl: null };
  for (var i = 0; i < ids.length; i++)
    out[ids[i]] = { x: x0 + i * zw, y: r.y, w: zw, h: r.h };
  if (slW) out.sl = { x: x0 + zw * ids.length + 6, y: r.y, w: slW, h: r.h, row: r.row };
  return out;
}

function drawHeadCtrl(gr, r) {
  var zs = headCtrlRects(r);
  if (!zs) return;
  var playing = false, paused = false;
  try { playing = !!fb.IsPlaying; paused = !!fb.IsPaused; } catch (e0) { }
  for (var i = 0; i < zs.ids.length; i++) {
    var id = zs.ids[i], z = zs[id];
    var hot = headBtnHot === id + r.row;
    if (hot) gr.FillSolidRect(z.x + 1, z.y + 2, z.w - 2, z.h - 4, A(C.hover, 70));
    var muted = false, looping = false;
    try { muted = Number(fb.Volume) <= -99.5; } catch (eM) { muted = false; }
    try { looping = Number(plman.PlaybackOrder) === 2; } catch (eO) { }
    var icon = (id === 'play')
      ? (playing && !paused ? HEAD_ICONS.pause : HEAD_ICONS.play)
      : (id === 'vol') ? (muted ? HEAD_ICONS.mute : HEAD_ICONS.vol)
      : (id === 'loop') ? (looping ? HEAD_ICONS.loop : HEAD_ICONS.loopAll)
      : HEAD_ICONS[id];
    var col = hot ? C.accent
            : (id === 'loop') ? (looping ? C.accent : C.dim)
            : (id === 'vol') ? C.dim
            : (playing ? C.text : C.dim);
    gr.GdiDrawText(icon, F.mdl2, col, z.x, z.y, z.w, z.h, FLAG_CENTER);
  }
  if (zs.sl) drawVolSlider(gr, zs.sl);
}

/* 音量滑块几何：轨道占满整个滑块区，绘制与拖动共用一套坐标 */
function headVolGeom(z) {
  var inset = 4;
  var tx = z.x + inset;
  var tw = Math.max(8, z.w - inset * 2);
  return { tx: tx, tw: tw, cy: z.y + Math.round(z.h / 2) - 1 };
}

/* 音量滑块：细轨（竖直居中）+ accent 填充 + 小把手；
   悬停 / 拖动时把手放大一档 */
function drawVolSlider(gr, z) {
  var v = 0;
  try { v = Number(fb.Volume) || 0; } catch (e0) { v = 0; }
  if (v < -100) v = -100; else if (v > 0) v = 0;
  var ratio = (v + 100) / 100;
  var g = headVolGeom(z);
  gr.FillSolidRect(g.tx, g.cy, g.tw, 2, A(C.text, 38));
  var fw = Math.round(g.tw * ratio);
  if (fw > 0) gr.FillSolidRect(g.tx, g.cy, fw, 2, C.accent);
  var hot = headVolDrag || (headBtnHot === 'sl' + z.row);
  var hs = hot ? 8 : 6;
  gr.FillSolidRect(g.tx + fw - (hs >> 1), g.cy + 1 - (hs >> 1), hs, hs, C.accent);
}

/* 滑块上按下 / 拖动：按 x 线性映射 -100..0 dB */
function headVolTo(z, x) {
  try {
    var g = headVolGeom(z);
    var ratio = clamp((x - g.tx) / Math.max(1, g.tw), 0, 1);
    var v = Math.round(ratio * 100) - 100;
    if (v !== Number(fb.Volume)) {
      fb.Volume = v;
      setStatus('音量：' + v + ' dB');
      repaintHead(headRowRect(z.row));
    }
  } catch (e0) { }
}

function headCtrlAction(id) {
  try {
    if (id === 'prev') { fb.Prev(); setStatus('上一首'); }
    else if (id === 'next') { fb.Next(); setStatus('下一首'); }
    else if (id === 'stop') { fb.Stop(); setStatus('停止'); }
    else if (id === 'play') {
      var wasPaused = true;
      try { wasPaused = !fb.IsPlaying || !!fb.IsPaused; } catch (e0) { }
      fb.PlayOrPause();
      setStatus(wasPaused ? '播放' : '暂停');
    } else if (id === 'loop') {
      /* PlaybackOrder：2 = 单曲循环（Repeat track），其余模式在关掉时还原 */
      var o = clamp(Number(plman.PlaybackOrder) || 0, 0, 7);
      if (o === 2) {
        plman.PlaybackOrder = headLoopPrev;
        setStatus('单曲循环：关' +
                  (headLoopPrev === 1 ? '（恢复列表循环）' : ''));
        headLoopPrev = 0;
      } else {
        headLoopPrev = (o !== 2) ? o : 0;
        plman.PlaybackOrder = 2;
        setStatus('单曲循环：开');
      }
    } else if (id === 'vol') {
      var v = Number(fb.Volume);
      if (v > -99.5) {
        volPrev = v;
        fb.Volume = -100;
        setStatus('音量：静音（再点恢复 ' + Math.round(v) + ' dB）');
      } else {
        fb.Volume = (volPrev > -99.5 ? volPrev : -10);
        setStatus('音量：' + Math.round(Number(fb.Volume)) + ' dB');
      }
    }
  } catch (e1) { }
}

function headVolZone() {
  for (var row = 1; row <= 2; row++) {
    var r = headRowRect(row);
    if (!r || r.feat !== 'ctrl') continue;
    var zs = headCtrlRects(r);
    if (!zs) continue;
    if (zs.sl && inRect(zs.sl, mouseX, mouseY)) return zs.sl;
    if (zs.vol && inRect(zs.vol, mouseX, mouseY)) return zs.vol;
  }
  return null;
}
function headVolStep(step) {
  try {
    var v = Number(fb.Volume) || 0;
    v = clamp(v + (step > 0 ? 1 : -1), -100, 0);
    fb.Volume = v;
    setStatus('音量：' + Math.round(v) + ' dB');
  } catch (e0) { }
  for (var row = 1; row <= 2; row++) {
    var r = headRowRect(row);
    if (r && r.feat === 'ctrl') repaintHead(r);
  }
}

/* ===== 评论弹幕 =====
   一排一次一条（排高只够一行）；两排都开时共享同一份评论列表、
   错位取条 —— 同屏正好两条且永不重复。节奏：6s 停留 + 0.6s 淡出淡入。
   全程用面板 gr 直绘，不走离屏图 —— GDI 在透明离屏图上只能灰阶
   抗锯齿，比面板直绘的 ClearType 明显偏粗，之前弹幕字体「不像」
   面板字体就是它。 */
var DMK_HOLD = 6000;
var DMK_ROLL = 600;
var dmk = { items: [], loadId: 0, cursor: 0, timer: 0, key: '',
            rows: [null, null] };   /* rows[row-1] = { idx, prevIdx, t0 } */

function dmkRowRect(row) {
  var r = headRowRect(row);
  return (r && r.feat === 'dmk') ? r : null;
}
function dmkEnabled() {
  return !!(dmkRowRect(1) || dmkRowRect(2));
}
function dmkTake() {
  var n = dmk.items.length;
  if (!n) return -1;
  var i = dmk.cursor % n;
  dmk.cursor++;
  return i;
}
function dmkSetItems(items) {
  dmk.items = items || [];
  dmk.cursor = 0;
  for (var row = 1; row <= 2; row++) {
    dmk.rows[row - 1] = dmkRowRect(row)
      ? { idx: dmkTake(), prevIdx: -1, t0: Date.now(), mq: null }
      : null;
  }
  dmkEnsure();
  for (row = 1; row <= 2; row++) {
    var r = dmkRowRect(row);
    if (r) repaintHead(r);
  }
}
/* 换歌 / 首次启用时取评论：与评论浮层共用同一份 review 缓存和同一条取数管线 */
function dmkLoadForNow() {
  if (!dmkEnabled()) return;
  var track = null;
  try { track = targetTrack(); } catch (e0) { track = null; }
  if (!track || (!track.title && !track.artist)) return;
  var key = '';
  try { key = docBase(track); } catch (e1) { key = ''; }
  if (!key || key === dmk.key) { dmkEnsure(); return; }
  dmk.key = key;
  var id = ++dmk.loadId;

  var file = '';
  var dir = cacheSubDir('review');
  if (dir) file = dir + '\\' + key + '.json';
  var cached = null;
  try { cached = readCacheJson(file, COMMENT_TTL); } catch (e2) { cached = null; }
  if (cached && cached.items && cached.items.length) {
    if (id === dmk.loadId) dmkSetItems(cached.items);
    return;
  }
  try {
    withTimeout(NM.providers.comments(track), 25000, '弹幕取评论').then(function (items) {
      if (id !== dmk.loadId) return;
      items = (items || []).filter(function (c) { return c && String(c.text || '').trim(); });
      if (!items.length) return;               /* 取不到就静默空着 */
      try { writeCacheJson(file, { at: Date.now(), items: items }); } catch (e3) { }
      dmkSetItems(items);
    }, function () { /* 静默 */ });
  } catch (e4) { }
}
/* 计时器改为按需排程的一次性 setTimeout 链：
   淡换期间 33ms 逐帧、跑马灯步进 160ms 一步、停留期只在到期时醒一次、
   无跑马灯的静止排只等换条；被设置面板 / 浮层遮住时降为 500ms 兜底轮询。
   静止期不再 33ms 空转。每排始终存在「下一个事件」（淡换 / 步进 /
   停留到期 / 换条），所以链条不会断；排被关掉时 dmkEnsure 顺手停表。 */
function dmkNextDelay(now) {
  var delay = -1;
  for (var row = 1; row <= 2; row++) {
    var st = dmk.rows[row - 1];
    if (!st || st.idx < 0) continue;
    var d;
    if ((now - st.t0) / DMK_ROLL < 1) {
      d = 33;   /* 淡换逐帧 */
    } else {
      var due = DMK_ROLL + DMK_HOLD - (now - st.t0);   /* 换条到期 */
      var mq = st.mq;
      if (mq && (mq.ph === 1 || mq.ph === 3))
        d = Math.min(DMK_MQ_STEP - (now - mq.t), due);   /* 逐步进 */
      else if (mq && mq.ph >= 0)
        d = Math.min(DMK_MQ_HOLD - (now - mq.t), due);   /* 起点 / 尾部停留 */
      else
        d = due;   /* 无跑马灯（装得下）→ 只等换条 */
      if (d < 0) d = 0;   /* 已到期 → 下次唤醒立即处理 */
    }
    if (delay < 0 || d < delay) delay = d;
  }
  if (delay < 0) return -1;
  return clamp(delay, 16, 1000);
}
function dmkSchedule() {
  if (dmk.timer) return;
  if (!dmkEnabled()) return;
  var delay = (setOpen || overlay) ? 500   /* 遮住时降频兜底，关闭后自然恢复 */
            : dmkNextDelay(Date.now());
  if (delay < 0) return;
  dmk.timer = setTimeout(function () {
    dmk.timer = 0;
    try { dmkTick(); } catch (eT) { }
    dmkSchedule();
  }, delay);
}
function dmkEnsure() {
  if (!dmkEnabled()) { dmkStop(); return; }
  dmkSchedule();
}
function dmkStop() {
  if (dmk.timer) { clearTimeout(dmk.timer); dmk.timer = 0; }
}
function dmkTick() {
  if (!dmkEnabled()) return;
  if (setOpen || overlay) return;
  var now = Date.now();
  for (var row = 1; row <= 2; row++) {
    var r = dmkRowRect(row);
    var st = dmk.rows[row - 1];
    if (!r || !st || st.idx < 0) continue;
    if (now - st.t0 > DMK_ROLL + DMK_HOLD) {
      /* 这一条到点了：换下一条（共享游标顺序推进，两排不会拿到同一条） */
      st.prevIdx = st.idx;
      st.idx = dmkTake();
      st.t0 = now;
      st.mq = null;   /* 新评论重置跑马灯 */
    }
    var p = (now - st.t0) / DMK_ROLL;
    if (p < 1) repaintHead(r);   /* 淡换中逐帧刷，停留期不刷 */
    else if (dmkMarquee(r, st, now)) repaintHead(r);   /* 长评论步进瞬间才刷 */
  }
}
/* ===== 长评论跑马灯 =====
   文字装不下时横向缓缓流动：起点停留 → 每 160ms 向左逐字 →
   尾部完整可见后停留 → 逐字退回起点，往返循环。
   实现是直绘「窗口子串」（GdiDrawText 自带省略号裁切），
   不用离屏图，也不用手写裁切。 */
var DMK_MQ_HOLD = 3500;
var DMK_MQ_STEP = 160;
var dmkImg = null, dmkG = null;
/* 量宽专用的小离屏图（只量不画，无抗锯齿问题） */
function dmkMeasureGr() {
  if (!dmkG) {
    try { dmkImg = gdi.CreateImage(8, 8); dmkG = dmkImg.GetGraphics(); }
    catch (e0) { dmkG = null; }
  }
  return dmkG;
}
/* 行内布局：user 名（灰，限排宽 35%）+ 正文区；返回正文区左缘与宽度。
   user 名量宽结果缓存在评论对象上（_duwK/_duw）——淡换期间每帧调用，
   同一条评论的宽度不会变，只量一次 */
function dmkLineParts(r, item) {
  var pad = 8;
  var userX0 = r.x + pad;
  var ux = userX0;
  var user = String(item && item.user || '').trim();
  if (user) {
    var uw = Math.round(r.w * 0.35);
    var cw = (item._duwK === user) ? item._duw : null;
    if (cw == null) {
      cw = 0;
      var g2 = dmkMeasureGr();
      if (g2) { try { cw = g2.CalcTextWidth(user, F.small) / UI_S; } catch (e0) { cw = 0; } }
      item._duwK = user; item._duw = cw;
    }
    ux += Math.max(10, Math.min(cw || uw, uw)) + 6;
  }
  return { userX0: userX0, ux: ux, txW: Math.max(10, r.x + r.w - pad - ux) };
}
/* 找最小的 off 使 text.slice(off) 恰好装进区域（二分量宽，次数很少） */
function dmkMaxOff(text, pxW) {
  var g2 = dmkMeasureGr();
  if (!g2 || pxW <= 4) return 0;
  var lo = 0, hi = text.length, fit = -1;
  while (lo <= hi) {
    var mid = (lo + hi) >> 1;
    var w = 0;
    try { w = g2.CalcTextWidth(text.slice(mid), F.small); } catch (e1) { w = pxW + 1; }
    if (w <= pxW) { fit = mid; hi = mid - 1; } else { lo = mid + 1; }
  }
  return Math.max(0, fit);
}
/* 推进某排的跑马灯相位机；返回是否步进（步进才需要重绘）。
   相位：0=起点停留 1=向左逐字 2=尾部停留 3=向右逐字 -1=静止（装得下） */
function dmkMarquee(r, st, now) {
  var item = dmk.items[st.idx];
  if (!item) return false;
  var text = String(item.text || '').replace(/\s+/g, ' ').trim();
  if (!text) return false;
  var parts = dmkLineParts(r, item);
  var key = Math.round(parts.txW) + '|' + text;
  var mq = st.mq;
  if (!mq || mq.key !== key) {
    var g2 = dmkMeasureGr();
    var tw = 0;
    if (g2) { try { tw = g2.CalcTextWidth(text, F.small); } catch (e0) { tw = 0; } }
    mq = st.mq = { key: key, off: 0, ph: (tw > parts.txW * UI_S) ? 0 : -1,
                   t: now, tw: tw, maxOff: 0 };
  }
  if (mq.ph < 0) return false;
  if (!mq.maxOff) {
    mq.maxOff = dmkMaxOff(text, Math.round(parts.txW * UI_S));
    if (mq.maxOff <= 0) { mq.ph = -1; return false; }
  }
  var moved = false;
  if (mq.ph === 0) {
    if (now - mq.t >= DMK_MQ_HOLD) { mq.ph = 1; mq.t = now; }
  } else if (mq.ph === 1) {
    if (now - mq.t >= DMK_MQ_STEP) {
      mq.off = Math.min(mq.maxOff, mq.off + 1);
      mq.t = now;
      moved = true;
      if (mq.off >= mq.maxOff) mq.ph = 2;
    }
  } else if (mq.ph === 2) {
    if (now - mq.t >= DMK_MQ_HOLD) { mq.ph = 3; mq.t = now; }
  } else {
    if (now - mq.t >= DMK_MQ_STEP) {
      mq.off = Math.max(0, mq.off - 1);
      mq.t = now;
      moved = true;
      if (mq.off <= 0) mq.ph = 0;
    }
  }
  return moved;
}

/* 一条评论直接画进面板（与其它文字同一条渲染路径，字体观感完全一致）。
   off > 0 时画正文窗口子串（跑马灯）；user 名始终静止 */
function dmkDrawTextLine(gr, r, idx, alpha, off) {
  if (idx < 0 || !(alpha > 0)) return;
  var item = dmk.items[idx];
  if (!item) return;
  var text = String(item.text || '').replace(/\s+/g, ' ').trim();
  if (!text) return;
  var parts = dmkLineParts(r, item);
  var user = String(item.user || '').trim();
  if (user) {
    var uw = Math.round(r.w * 0.35);
    gr.GdiDrawText(user, F.small, A(C.dim, alpha), parts.userX0, r.y, uw, r.h, FLAG_LEFT);
  }
  if (off > 0) text = text.slice(off);
  gr.GdiDrawText(text, F.small, A(C.text, alpha), parts.ux, r.y, parts.txW, r.h, FLAG_LEFT);
}
function dmkDrawRow(gr, r, row) {
  var st = dmk.rows[row - 1];
  if (!st || st.idx < 0) return;
  var off = (st.mq && st.mq.off > 0) ? st.mq.off : 0;
  var p = (Date.now() - st.t0) / DMK_ROLL;
  if (p < 1 && st.prevIdx >= 0) {
    /* 淡换：前半段旧评论淡出，后半段新评论淡入。
       不做同位交叉淡化 —— 两条中文叠一起会糊成一团 */
    if (p < 0.5) dmkDrawTextLine(gr, r, st.prevIdx, Math.round(235 * (1 - p * 2)), 0);
    else dmkDrawTextLine(gr, r, st.idx, Math.round(235 * (p - 0.5) * 2), off);
  } else {
    dmkDrawTextLine(gr, r, st.idx, 235, off);
  }
}

/* ===== 播放进度 ===== */
var headSeekDrag = null;   /* 拖动中的那排矩形 */
/* 状态栏：单击 = 诊断日志（延迟 240ms），双击 = 定位正在播放（双击取消单击） */
var footClickTimer = 0;
var footDblAt = 0;

function headFmtTime(sec) {
  sec = Math.max(0, Math.round(Number(sec) || 0));
  var m = Math.floor(sec / 60), s2 = sec % 60;
  var h = Math.floor(m / 60);
  var mm = m % 60;
  if (h > 0) return h + ':' + (mm < 10 ? '0' : '') + mm + ':' + (s2 < 10 ? '0' : '') + s2;
  return m + ':' + (s2 < 10 ? '0' : '') + s2;
}
/* 进度条几何：2px 单线垂直居中在排内，已播时间在线左、总时长在线右
   （两端都是短文本，不会再被头部按钮截住）。绘制与拖动 seek 共用
   这套坐标，落点和线对得上 */
function headSeekGeom(r) {
  var inset = 6, wTime = 42, gap = 6;
  var tw = r.w - inset * 2 - wTime * 2 - gap * 2;
  var hasTime = tw >= 24;
  if (!hasTime) tw = r.w - inset * 2;
  return { x0: r.x + inset + (hasTime ? wTime + gap : 0), tw: tw,
           hasTime: hasTime, wTime: wTime, gap: gap,
           y: r.y + Math.round(r.h / 2) - 1 };
}

function drawSeekRow(gr, r) {
  var len = 0, cur = 0;
  try { len = Number(fb.PlaybackLength) || 0; } catch (e0) { }
  if (!(len > 0)) return;                       /* 没时长（电台流）就不画 */
  try { cur = Number(fb.PlaybackTime) || 0; } catch (e1) { }
  var g = headSeekGeom(r);
  var ratio = clamp(cur / len, 0, 1);
  gr.FillSolidRect(g.x0, g.y, g.tw, 2, A(C.text, 38));
  var fw = Math.round(g.tw * ratio);
  if (fw > 0) gr.FillSolidRect(g.x0, g.y, fw, 2, C.accent);
  if (headSeekDrag) {                           /* 拖动时画把手，好确认落点 */
    gr.FillSolidRect(g.x0 + fw - 2, g.y - 2, 4, 6, C.accent);
  }
  if (g.hasTime) {
    gr.GdiDrawText(headFmtTime(cur), F.tiny, A(C.text, 200),
                   r.x + 6, r.y, g.wTime, r.h, FLAG_RIGHT);
    gr.GdiDrawText(headFmtTime(len), F.tiny, A(C.text, 200),
                   g.x0 + g.tw + g.gap, r.y, g.wTime, r.h, FLAG_LEFT);
  }
}
function headSeekTo(r, x) {
  try {
    var len = Number(fb.PlaybackLength) || 0;
    if (!(len > 0)) return;
    var g = headSeekGeom(r);
    var ratio = clamp((x - g.x0) / Math.max(1, g.tw), 0, 1);
    fb.PlaybackTime = Math.round(ratio * len);
    repaintHead(r);
  } catch (e0) { }
}

/* ===== 绘制入口（drawHeader 末尾调用）===== */
function drawHeadRows(gr) {
  /* 第一排末端的小齿轮 → 直达「标题栏空白区」设置 */
  var gear = headGearRect();
  if (gear) {
    var gHot = headBtnHot === 'gear';
    if (gHot) gr.FillSolidRect(gear.x + 1, gear.y + 2, gear.w - 2, gear.h - 4, A(C.hover, 70));
    gr.GdiDrawText(HEAD_ICONS.gear, F.mdl2,
                   gHot ? C.accent : C.dim, gear.x, gear.y, gear.w, gear.h, FLAG_CENTER);
  }
  /* 第二排末端的轮换按钮 → 依次切换第二排显示内容 */
  var cyc = headCycleRect();
  if (cyc) {
    var cHot = headBtnHot === 'cyc';
    if (cHot) gr.FillSolidRect(cyc.x + 1, cyc.y + 2, cyc.w - 2, cyc.h - 4, A(C.hover, 70));
    gr.GdiDrawText(HEAD_ICONS.cycle, F.mdl2,
                   cHot ? C.accent : C.dim, cyc.x, cyc.y, cyc.w, cyc.h, FLAG_CENTER);
  }
  for (var row = 1; row <= 2; row++) {
    var r = headRowRect(row);
    if (!r) continue;
    if (r.feat === 'spec') headSpecDraw(gr, r);
    else if (r.feat === 'ctrl') drawHeadCtrl(gr, r);
    else if (r.feat === 'dmk') dmkDrawRow(gr, r, row);
    else if (r.feat === 'seek') drawSeekRow(gr, r);
  }
  hspecEnsure();
  dmkEnsure();
}

/* ===== 定位（原标题栏单击定位迁移至此）===== */
/* 左列表：正在播放的曲目滚到可见并选中。
   流播句柄的 tag 是 URL 末段，所以 Lxbox 自己播的用 lastTrack，
   外部播的才按实际 tag 反查。 */
function headLocateLeft() {
  if (!tracks || !tracks.length) { setStatus('当前页面没有曲目列表', true); return; }
  if (!fb.IsPlaying) { setStatus('当前没有在播放', true); return; }
  var h = nowPlayingHandle();
  var t = null;
  try { t = (h && lastTrack && lxCurrentIsOurs(h)) ? lastTrack : targetTrack(); } catch (e0) { t = null; }
  if (!t) { setStatus('没有正在播放的曲目', true); return; }
  for (var i = 0; i < tracks.length; i++) {
    if (tracks[i] === t || sameTrackAs(tracks[i], t)) {
      selected = i;
      ensureVisible();
      repaint();
      setStatus('已定位到正在播放：' + String(tracks[i].title || ''));
      return;
    }
  }
  setStatus('正在播放的曲目不在当前列表里', true);
}
/* 按状态栏双击的横向位置分流：右栏区域 → 右侧播放列表，左半 → 左列表 */
function headLocateAt(x) {
  if (L.right && L.right.w > 0 && x >= L.right.x) locatePlayingInRight();
  else headLocateLeft();
}

var HEAD_BTNS = [
  { key: 'settings', label: '设置', icon: '' },
  { key: 'comments', label: '评论', icon: '' },
  { key: 'bio', label: '简介', icon: '' }
];

/* 压缩模式（隐藏第二排音源平台）下这三颗按钮改画字符，未压缩时仍画 label 文字。
   Segoe MDL2 Assets：设置 E713(Settings) / 评论 E8BD(Message) / 简介 E77B(Contact)。
   注意：E15E 是标题栏空白区那颗「控制栏空白区设置」齿轮（headGearRect），别混用。 */
var HEAD_BTN_GLYPH = { settings: '\uE713', comments: '\uE8BD', bio: '\uE77B' };

function headerButtonRect(key) {
  if (key === 'settings') return settingsRect();
  if (key === 'comments') return commentsRect();
  if (key === 'bio') return bioRect();
  return null;
}

function headerButtonVisible(key) {
  var r = headerButtonRect(key);
  if (!r) return false;
  if (key === 'settings') return r.x >= PAD;
  return r.x >= tabsEnd() + 8;
}

function iconRect(b) {
  var s = iconSize();
  return { x: b.x + Math.round((b.w - s) / 2),
           y: b.y + Math.round((b.h - s) / 2),
           w: s, h: s };
}

function iconSize() {
  return clamp(Math.round((FONT_BASE || 12) * 1.2), 14, 21);
}

function importRect() {
  return { x: 12, y: 36, w: brandW(), h: hdRow2H() };
}

function drawVersionTag(gr) {
  if (headCompact()) return;
  var r = importRect();
  if (W < 220 || r.w < 30 || r.h < 10) return;

  var full = 'Lxbox v' + APP_VERSION;
  var text = textWidth(gr, full, F.small, FONT_BASE) <= r.w - 4 ? full : ('v' + APP_VERSION);
  gr.GdiDrawText(text, F.small, C.dim, r.x, r.y, r.w, r.h, FLAG_CENTER);
}

function boardAt(x, y) {
  if (tab !== 0 || sideCollapsed) return -1;
  if (x < L.board.x || x >= L.board.x + L.board.w) return -1;
  if (y < L.boardListY || y >= L.boardListY + L.boardListH) return -1;
  var i = boardScroll + Math.floor((y - L.boardListY) / boardRowH());
  return i >= 0 && i < boards.length ? i : -1;
}

function collAt(x, y) {
  if (!isBrowseTab() || sideCollapsed) return -1;
  if (x < L.board.x || x >= L.board.x + L.board.w) return -1;
  if (y < L.boardListY || y >= L.boardListY + L.boardListH) return -1;
  var i = collScroll + Math.floor((y - L.boardListY) / boardRowH());
  return i >= 0 && i < collItems.length ? i : -1;
}

function trackAt(x, y) {
  if (!inRect(L.track, x, y)) return -1;
  var n = trackColCount();
  var row = trackScroll + Math.floor((y - L.track.y) / rowH());
  var col = 0;
  if (n > 1) {
    var cw = Math.max(1, Math.floor(L.track.w / n));
    col = Math.floor((x - L.track.x) / cw);
    if (col > n - 1) col = n - 1;
    if (col < 0) col = 0;
  }
  var i = row * n + col;
  return i >= 0 && i < tracks.length ? i : -1;
}

var ROWBTN_THREE_W = 210;   /* 放得下三个按钮的最小列宽 */
var ROWBTN_TWO_W   = 154;   /* 放得下两个按钮的最小列宽 */

/* 压缩模式（隐藏第二排音源平台）下行内按钮的 Fluent Icons 字形 */
var ROWBTN_GLYPH = { play: '\uE768', queue: '\uE710', download: '\uE896' };

function rowButtonRects(i) {
  var rh = rowH();
  var cr = trackColRect(trackColOf(i));
  var ry = L.track.y + (trackRowOf(i) - trackScroll) * rh;
  var bh = 22;
  var by = ry + Math.round((rh - bh) / 2);
  var compact = headCompact();
  var bw = compact ? 26 : 42;
  var gap = 4;
  var pad = compact ? 12 : 8;
  var out = {};
  if (cr.w >= ROWBTN_THREE_W) {
    var dx = cr.x + cr.w - pad - bw;
    out.download = { x: dx, y: by, w: bw, h: bh };
    out.queue = { x: dx - gap - bw, y: by, w: bw, h: bh };
    out.play = { x: dx - 2 * (gap + bw), y: by, w: bw, h: bh };
  } else if (cr.w >= ROWBTN_TWO_W) {
    var qx = cr.x + cr.w - pad - bw;
    out.queue = { x: qx, y: by, w: bw, h: bh };
    out.play = { x: qx - gap - bw, y: by, w: bw, h: bh };
  }
  /* 再窄就一个按钮都不放，整行留给歌名 */
  return out;
}

function buttonAt(x, y) {
  var i = trackAt(x, y);
  if (i < 0) return '';
  var r = rowButtonRects(i);
  if (r.play && inRect(r.play, x, y)) return 'play';
  if (r.queue && inRect(r.queue, x, y)) return 'queue';
  if (r.download && inRect(r.download, x, y)) return 'download';
  return '';
}

/* 简介浮层顶栏：分栏时占右栏首行，单列时占内容区首行；左侧歌手名/来源，右侧按钮图标 */
function bioIconBar() {
  if (overlay !== 'bio') return null;
  var r = L.overlay;
  if (!r) return null;
  var g = bioLayout();
  if (g.split) return { x: g.rightX, y: g.top, w: g.rightW, h: 26 };
  return { x: g.x, y: g.top, w: g.w, h: 26 };
}

function overlayCloseRect() {
  var r = L.overlay;
  if (!r) return null;
  if (overlay === 'bio') {
    var bar = bioIconBar();
    if (bar) return { x: bar.x + bar.w - 24, y: bar.y + 1, w: 24, h: 24 };
  }
  if (overlayHeadH(r) > 0) return { x: r.x + r.w - 34, y: r.y + 4, w: 28, h: 26 };
  return { x: r.x + r.w - 34, y: r.y + 4, w: 24, h: 24 };
}

/* 源切换按钮（简介 / 评论浮层）：关闭按钮左侧，同规格同轴线，间隙 6px。
   注意 bio / comments 没有全宽头部（overlayHeadH 恒 0），锚定 close 而不是 headH 条件 */
function overlaySrcRect() {
  var r = L.overlay;
  if (!r) return null;
  if (overlay !== 'bio' && overlay !== 'comments') return null;
  var cb = overlayCloseRect();
  if (!cb) return null;
  /* 文字按钮（网易云 / 腾讯 / 苹果），宽度要放得下最长的“网易云”三字 */
  var w = 56;
  return { x: cb.x - 6 - w, y: cb.y, w: w, h: cb.h };
}

/* 按钮文字随当前源：评论 wy⇄tx，简介 wy⇄apple；默认链首选源显示在按钮上 */
function overlaySrcIcon() {
  var src = overlaySrc || 'wy';
  if (overlay === 'comments') return src === 'tx' ? '腾讯' : '网易云';
  return src === 'apple' ? '苹果' : '网易云';
}

function commentSrcName(src) { return src === 'tx' ? 'QQ音乐' : '网易云'; }
function bioSrcName(src) { return src === 'apple' ? 'Apple Music' : '网易云'; }

/* 评论源切换：网易云 ⇄ QQ 音乐，切完立即重拉；失败在回调里弹回默认链 */
function toggleCommentsSrc() {
  var next = (overlaySrc || 'wy') === 'tx' ? 'wy' : 'tx';
  showComments(next);
}

/* 简介源切换：网易云 ⇄ Apple Music，切完立即重拉；失败在回调里弹回默认链 */
function toggleBioSrc() {
  var next = (overlaySrc || 'wy') === 'apple' ? 'wy' : 'apple';
  showBio(next);
}

function ensureVisible() {
  if (selected < 0) return;
  var vis = visTrackRows();
  var row = trackRowOf(selected);
  if (row < trackScroll) trackScroll = row;
  if (row >= trackScroll + vis) trackScroll = row - vis + 1;
  clampScroll();
}

// 全局音质：顶栏音质条与「音源」页共用，改它等于所有（非隐藏模式的）播放都跟着变
function setQuality(q) {
  qualityAll = (QUALITIES.indexOf(q) < 0) ? 'auto' : q;
  setProp('lx.quality', qualityAll);
  syncQuality();
  setStatus('全局音质：' + qualityName(qualityAll));
}

// 隐藏第二排平台时专用的音质；选成跟全局一样就等于「跟随全局」，不单存
function setQualityHidden(q) {
  var v = (q && q !== qualityAll && QUALITIES.indexOf(q) >= 0) ? q : '';
  qualityHidden = v;
  setProp('lx.qualityHidden', v);
  syncQuality();
  setStatus(v
    ? '隐藏第二排时音质：' + qualityName(v) + '（顶栏音质条收起后仍按这个走）'
    : '隐藏第二排时音质：跟随全局（' + qualityName(qualityAll) + '）');
}

function estimateTextWidth(text, size) {
  var s = String(text == null ? '' : text);
  var w = 0;
  for (var i = 0; i < s.length; i++) {
    var c = s.charCodeAt(i);
    w += (c > 0x2E80) ? (size || FONT_BASE) : (size || FONT_BASE) * 0.55;
  }
  return w;
}

function textWidth(gr, text, font, size) {
  if (gr) {
    try {
      var r = gr.GdiDrawText(String(text == null ? '' : text), font, 0xFF000000, 0, 0, 0, 0,
                             DT_SINGLELINE | DT_NOPREFIX | DT_CALCRECT);
      if (r && r.length >= 3 && (r[2] - r[0]) > 0) return r[2] - r[0];
    } catch (e) {}
  }
  return estimateTextWidth(text, size || FONT_BASE);
}

function wrapInto(out, text, width, size, cls) {
  var s = String(text == null ? '' : text).replace(/\r/g, '');
  var base = size || FONT_BASE;
  var line = '';
  var w = 0;

  for (var i = 0; i < s.length; i++) {
    var ch = s.charAt(i);
    if (ch === '\n') {
      out.push({ t: line, c: cls });
      line = ''; w = 0;
      continue;
    }
    w += (ch.charCodeAt(0) > 0x2E80) ? base : base * 0.55;
    line += ch;
    if (w > width) {
      out.push({ t: line, c: cls });
      line = ''; w = 0;
    }
  }
  out.push({ t: line, c: cls });
}

// 设置页说明文字折行：优先在空格 / 标点 / 斜杠处断开，避免把一个路径切成 "fl/ac"
var NOTE_BREAK_CH = ' \t，。、；：！？）】》」』,;:!?)/\\|-';

function noteCharW(ch) {
  return ch.charCodeAt(0) > 0x2E80 ? FONT_BASE : FONT_BASE * 0.55;
}

function wrapNoteText(text, width) {
  var s = String(text == null ? '' : text).replace(/\r/g, '');
  var max = Math.max(40, width);
  var out = [], line = '', w = 0, brk = -1;
  var i, j, ch;

  for (i = 0; i < s.length; i++) {
    ch = s.charAt(i);
    if (ch === '\n') { out.push(line); line = ''; w = 0; brk = -1; continue; }
    line += ch;
    w += noteCharW(ch);
    if (NOTE_BREAK_CH.indexOf(ch) >= 0) brk = line.length;
    if (w <= max) continue;
    if (brk > 0 && brk < line.length) {
      out.push(line.slice(0, brk));
      line = line.slice(brk);
      w = 0;
      for (j = 0; j < line.length; j++) w += noteCharW(line.charAt(j));
      brk = -1;
    } else {
      out.push(line); line = ''; w = 0; brk = -1;
    }
  }
  if (line) out.push(line);
  if (!out.length) out.push('');
  return out;
}

function visOverlayLines() {
  var r = L.overlay;
  if (!r) return 0;
  return Math.max(1, Math.floor((overlayBottomY() - overlayTopY()) / overlayLineH()));
}

var OVERLAY_COL_MIN_W = 700;

function overlayColCount() {
  if (overlay !== 'comments') return 1;
  var w = (L.overlay ? L.overlay.w : W) - 34;
  return w >= OVERLAY_COL_MIN_W ? 2 : 1;
}

function overlayColGeom() {
  var r = L.overlay || { x: 0, w: W, h: 0 };
  var avail = Math.max(60, r.w - 34);
  var n = overlayColCount();
  if (n < 2) return { n: 1, x0: r.x + 16, colW: avail, gap: 0 };
  var gap = 18;
  return { n: 2, x0: r.x + 16, colW: Math.max(80, Math.floor((avail - gap) / 2)), gap: gap };
}

var BIO_PIC_MAX = 600;
var BIO_ROW_H = 22;
var BIO_MORE_H = 26;
var BIO_LIST_HEAD = 20;
var BIO_GAP = 16;
var BIO_PAD = 14;

function bioSplitOn() {
  var r = L.overlay;
  if (!r) return false;
  return r.w >= 520 && (r.h - 18) >= 210;
}

function bioLayout() {
  var r = L.overlay || { x: 0, y: 0, w: W, h: 0 };
  var top = overlayTopY();
  var bottom = overlayBottomY();
  var h = Math.max(0, bottom - top);
  var availW = Math.max(120, r.w - BIO_PAD * 2);

  if (!bioSplitOn()) {
    return { split: false, x: r.x + BIO_PAD, y: top, w: availW, h: h,
             top: top, bottom: bottom, rightX: r.x + BIO_PAD, rightW: availW, rightH: h };
  }

  var leftWc = Math.round(availW * 0.52);
  var maxLeft = availW - BIO_GAP - 260;
  if (leftWc > maxLeft) leftWc = Math.max(140, maxLeft);
  leftWc = clamp(leftWc, 140, BIO_PIC_MAX);

  var minRows = h >= 520 ? 8 : 4;
  var minListH = BIO_LIST_HEAD + BIO_ROW_H * minRows + BIO_MORE_H + 4;
  var side = Math.min(BIO_PIC_MAX, leftWc, h - minListH - 10);
  if (side < 96) side = Math.max(48, Math.min(96, Math.round(h * 0.5)));
  var leftW = clamp(Math.max(side, 220), 140, leftWc);

  return {
    split: true,
    top: top, bottom: bottom,
    leftX: r.x + BIO_PAD, leftW: leftW,
    pic: { x: r.x + BIO_PAD, y: top, w: side, h: side },
    listX: r.x + BIO_PAD,
    listY: top + side + 10,
    listW: leftW,
    rightX: r.x + BIO_PAD + leftW + BIO_GAP,
    rightW: Math.max(140, availW - leftW - BIO_GAP),
    rightY: top,
    rightH: h,
    sepX: Math.round(r.x + BIO_PAD + leftW + BIO_GAP / 2)
  };
}

function bioSongVis(g) {
  if (!g || !g.split) return 0;
  var listH = Math.max(0, g.bottom - g.listY);
  return Math.max(0, Math.floor((listH - BIO_LIST_HEAD - BIO_MORE_H - 4) / BIO_ROW_H));
}

function bioShowCount() {
  return Math.min(bioShow, bioTracks.length);
}

function bioSongClamp(g) {
  var vis = bioSongVis(g);
  var maxS = Math.max(0, bioShowCount() - vis);
  bioSongScroll = clamp(bioSongScroll, 0, maxS);
}

function bioSongAt(x, y) {
  if (overlay !== 'bio') return -1;
  var g = bioLayout();
  if (!g.split) return -1;
  var vis = bioSongVis(g);
  var rowsTop = g.listY + BIO_LIST_HEAD;
  if (!vis) return -1;
  if (x < g.listX || x > g.listX + g.listW) return -1;
  if (y < rowsTop || y >= rowsTop + vis * BIO_ROW_H) return -1;
  var idx = bioSongScroll + Math.floor((y - rowsTop) / BIO_ROW_H);
  return idx < bioShowCount() ? idx : -1;
}

function bioHasMore() {
  if (bioShowCount() < bioTracks.length) return true;
  return !!bioId && bioTotal > bioTracks.length && !bioSongsFull;
}

function bioPicAt(x, y) {
  if (overlay !== 'bio' || !bioSplitOn()) return null;
  var g = bioLayout();
  if (!g.split || !g.pic) return null;
  return inRect(g.pic, x, y) ? g.pic : null;
}

function togglePlayback() {
  var wasPlaying = false;
  try { wasPlaying = !!fb.IsPlaying; } catch (e) {}
  try {
    fb.PlayOrPause();
    setStatus(wasPlaying ? '已暂停' : '播放');
    return true;
  } catch (e2) {}

  try {
    var pl = plman.ActivePlaylist;
    if (pl >= 0 && lxItemCount(pl) > 0) {
      var f = plman.GetPlaylistFocusItemIndex(pl);
      if (f < 0) f = 0;
      plman.SetPlaylistFocusItem(pl, f);
      plman.ExecutePlaylistDefaultAction(pl, f);
      setStatus('播放');
      return true;
    }
  } catch (e3) {}
  setStatus('没有可播放的内容', true);
  return false;
}

function toFileUrl(p) {
  var s = String(p == null ? '' : p).replace(/\\/g, '/');
  s = s.replace(/%(?![0-9a-fA-F]{2})/g, '%25')
       .replace(/#/g, '%23')
       .replace(/\?/g, '%3F')
       .replace(/ /g, '%20');
  if (!s) return '';
  if (s.slice(0, 2) === '//') return 'file://' + s.replace(/^\/+/, '');   /* \\srv\share\… */
  if (/^[a-zA-Z]:/.test(s)) return 'file:///' + s;                        /* C:\… */
  return s.charAt(0) === '/' ? 'file://' + s : 'file:///' + s;
}

function runShellOpen(exe, args) {
  try {
    if (typeof utils.RunCmdAsync === 'function') {
      utils.RunCmdAsync(exe, args, '', 1, 8000);
      return true;
    }
  } catch (e) {}
  try {
    if (typeof utils.RunCmd === 'function') { utils.RunCmd(exe, args, '', 1); return true; }
  } catch (e2) {}
  return false;
}

function cleanPath(p) {
  var s = String(p == null ? '' : p).trim();
  s = s.replace(/^["']+|["']+$/g, '').trim();
  s = trimDirPath(s);
  return /^[a-zA-Z]:$/.test(s) ? s + '\\' : s;
}

function openFileWithShell(path) {
  var p = cleanPath(path);
  if (!p) return false;
  try {
    if (typeof utils.RunFile === 'function') { utils.RunFile(p); return true; }
  } catch (e) {}
  var url = toFileUrl(p);
  if (url && runShellOpen('rundll32.exe', ['url.dll,FileProtocolHandler', url])) return true;
  if (runShellOpen('explorer.exe', [p])) return true;
  return false;
}

function openUrlWithShell(url) {
  var u = String(url == null ? '' : url).trim();
  if (!/^https?:\/\//i.test(u)) return false;

  try {
    if (typeof utils.Run === 'function') {
      var r = utils.Run(u);
      if (r && r.OK) return true;
      try {
        console.log('[LX-UI] utils.Run 打开网址被系统拒绝：Win32Error=' + (r && r.Win32Error) +
                    ' ShellCode=' + (r && r.ShellCode) + '（>32 才算 shell 接受）');
      } catch (e0) {}
    }
  } catch (e) {
    try { console.log('[LX-UI] utils.Run 不可用：' + ((e && e.message) || e)); } catch (e1) {}
  }

  try {
    var sh = new ActiveXObject('Shell.Application');
    sh.ShellExecute(u, '', '', 'open', 1);
    return true;
  } catch (e2) {
    try { console.log('[LX-UI] ShellExecute 打开网址失败，换下一招：' + ((e2 && e2.message) || e2)); } catch (e3) {}
  }

  try {
    if (typeof utils.Run === 'function') {
      var r2 = utils.Run('explorer.exe', [u]);
      if (r2 && r2.OK) return true;
    }
  } catch (e4) {}

  if (runShellOpen('cmd.exe', '/c start "" "' + u.replace(/&/g, '^&') + '"')) return true;
  if (runShellOpen('rundll32.exe', ['url.dll,FileProtocolHandler', u])) return true;
  return false;
}

function openDirWithShell(dir) {
  var p = cleanPath(dir);
  if (!p) return false;
  var isDir = false;
  try { isDir = !!utils.IsDirectory(p); } catch (e) { isDir = false; }
  if (!isDir) return false;
  var url = toFileUrl(p);
  if (url && runShellOpen('rundll32.exe', ['url.dll,FileProtocolHandler', url])) return true;
  if (runShellOpen('explorer.exe', [p])) return true;
  try {
    if (typeof utils.RunFile === 'function') { utils.RunFile(p); return true; }
  } catch (e2) {}
  return false;
}

function openArtistPic() {
  if (!bioPicPath || !fileReady(bioPicPath)) {
    setStatus('歌手图片还没准备好，稍后再双击', true);
    return;
  }
  if (openFileWithShell(bioPicPath)) setStatus('已打开歌手图片：' + bioPicPath);
  else setStatus('打不开这张图片：' + bioPicPath, true);
}

function bioMoreRect(g) {
  if (!g || !g.split) return null;
  if (!bioHasMore()) return null;
  var vis = bioSongVis(g);
  var y = g.listY + BIO_LIST_HEAD + vis * BIO_ROW_H + 2;
  return { x: g.listX, y: y, w: Math.min(g.listW, 140), h: BIO_MORE_H - 6 };
}

function bioMoreClick() {
  var g = bioLayout();
  if (!g.split) return;
  if (bioShowCount() >= bioTracks.length && bioTotal > bioTracks.length && !bioSongsFull) {
    loadMoreBioSongs();
    return;
  }
  bioShow = Math.min(bioTracks.length, bioShowCount() + BIO_PAGE);
  bioSongClamp(g);
  setStatus('热门歌曲：显示前 ' + bioShowCount() + ' 首' +
            (bioTotal > bioTracks.length ? '（已取 ' + bioTracks.length + ' / 共 ' + bioTotal + '）' : ''));
  repaint();
}

function loadMoreBioSongs() {
  if (!bioId || bioSongsBusy) return;
  bioSongsBusy = true;
  setStatus('正在取更多热门歌曲…');
  withTimeout(NM.providers.artistSongs(bioId), 20000, '取歌手歌曲').then(function (res) {
    bioSongsBusy = false;
    bioSongsFull = true;
    if (overlay !== 'bio') return;
    var list = (res && res.tracks) || [];
    var seen = Object.create(null);
    bioTracks.forEach(function (t) { seen[t.uid || (t.source + ':' + t.id)] = 1; });
    var add = list.filter(function (t) {
      return t && !seen[t.uid || (t.source + ':' + t.id)];
    });
    if (!add.length) {
      setStatus('网易云只提供到这 ' + bioTracks.length + ' 首');
      repaint();
      return;
    }
    bioTracks = bioTracks.concat(add);
    bioTotal = Math.max(bioTotal, bioTracks.length);
    bioShow = Math.min(bioTracks.length, bioShowCount() + BIO_PAGE);
    writeCacheJson(bioSongsFile, {
      at: Date.now(), id: bioId, total: bioTotal,
      tracks: bioTracks.map(slimTrack)
    });
    bioSongClamp(bioLayout());
    setStatus('热门歌曲：显示前 ' + bioShowCount() + ' 首（已取 ' + bioTracks.length + ' 首）');
    repaint();
  }, function (e) {
    bioSongsBusy = false;
    setStatus('取更多歌曲失败：' + ((e && e.message) || e), true);
    repaint();
  });
}

function durText(sec) {
  var s = Math.max(0, Math.round(Number(sec) || 0));
  var m = Math.floor(s / 60);
  var r = s - m * 60;
  return m + ':' + (r < 10 ? '0' : '') + r;
}


function overlayRowCount() {
  var n = 0;
  for (var i = 0; i < overlayCols.length; i++) {
    if (overlayCols[i].length > n) n = overlayCols[i].length;
  }
  return n;
}

function commentColumns(width, cols) {
  var blocks = [];

  if (overlayError) {
    var err = [];
    wrapInto(err, overlayError, width, FONT_BASE, 'err');
    blocks.push(err);
  } else if (!overlayItems || !overlayItems.length) {
    blocks.push([{ t: overlayLoading ? '正在加载评论…' : '还没有评论', c: 'dim' }]);
  } else {
    overlayItems.forEach(function (c) {
      var ls = [{ t: '@' + (c.user || '匿名') + '    ♥ ' + (c.likes || 0), c: 'head' }];
      wrapInto(ls, String(c.text || ''), width, FONT_BASE, 'text');
      ls.push({ t: '', c: 'text' });
      blocks.push(ls);
    });
  }

  var i, k, one = [];
  if (cols < 2 || blocks.length < 2) {
    for (i = 0; i < blocks.length; i++) one = one.concat(blocks[i]);
    return [one];
  }

  var total = 0;
  for (i = 0; i < blocks.length; i++) total += blocks[i].length;
  var cut = 1, bestDiff = 1e9, acc = 0;
  for (i = 0; i < blocks.length - 1; i++) {
    acc += blocks[i].length;
    var diff = Math.abs(acc * 2 - total);
    if (diff < bestDiff) { bestDiff = diff; cut = i + 1; }
  }

  var c0 = [], c1 = [];
  for (k = 0; k < cut; k++) c0 = c0.concat(blocks[k]);
  for (k = cut; k < blocks.length; k++) c1 = c1.concat(blocks[k]);
  return [c0, c1];
}

function overlayTextGeom() {
  if (overlay === 'bio') {
    var b = bioLayout();
    var w = Math.max(60, b.split ? b.rightW : b.w);
    return { n: 1, x0: b.split ? b.rightX : b.x, colW: w, gap: 0, bio: b };
  }
  return overlayColGeom();
}

function rebuildOverlayLines(force) {
  if (overlay === 'probe') { overlayCols = []; return; }
  var g = overlayTextGeom();
  var key = g.n + '|' + g.colW;
  if (overlay === 'logs') force = true;
  if (!force && overlayWrapKey === key) return;
  overlayWrapKey = key;

  var width = Math.max(60, g.colW);

  if (overlay === 'comments') {
    overlayCols = commentColumns(width, g.n);
  } else {
    var out = [];
    if (overlay === 'bio') {
      if (overlayError) out.push({ t: overlayError, c: 'err' });
      else if (!overlayText) {
        out.push({ t: overlayLoading ? '正在加载艺人介绍…' : '没有这位歌手的介绍', c: 'dim' });
      } else {
        String(overlayText).split(/\r?\n/).forEach(function (line) {
          if (!String(line).trim()) { out.push({ t: '', c: 'text' }); return; }
          var head = /^【.*】$/.test(String(line).trim());
          wrapInto(out, line, width, FONT_BASE, head ? 'head' : 'text');
        });
      }
    } else if (overlay === 'logs') {
      buildDiagnosticLines(out, width);
    }
    overlayCols = [out];
  }

  var maxO = Math.max(0, overlayRowCount() - visOverlayLines());
  overlayScroll = clamp(overlayScroll, 0, maxO);
}

function buildDiagnosticLines(out, width) {
  var st = (NM.lx && NM.lx.state) || {};
  var runtimes = st.runtimes || [];
  var usable = runtimes.filter(function (r) { return r.sources; });

  out.push({ t: '【环境】', c: 'head' });
  out.push({ t: '音源脚本目录：' + (st.dir || '（没找到）'), c: st.dir ? 'text' : 'err' });
  out.push({ t: '模块目录：' + (NM.moduleDir || getP('lx.moduleDir', '') || '（没找到）'), c: 'text' });
  out.push({ t: '缓存目录：' + (cacheDir() || '（不可用）') + '（索引 / 评论 / 封面）', c: 'text' });
  out.push({ t: 'MP3 缓存：' + (audioDir('mp3') || '（不可用）'), c: 'text' });
  out.push({ t: 'FLAC 缓存：' + (audioDir('flac') || '（不可用）'), c: 'text' });
  out.push({
    t: '封面：' + (EMBED_COVER ? '嵌入音频文件（MP3→APIC / FLAC→PICTURE）' : '不嵌入（lx.embedCover=0）') +
       ' ｜ 旁边同名 jpg：' + (PUSH_COVER ? '开' : '关'),
    c: 'text'
  });
  out.push({
    t: '音源脚本：' + usable.length + '/' + runtimes.length + ' 可用' +
       (usable.length ? '（' + usable.map(function (r) {
         return r.name + (r.version ? ' v' + r.version : '');
       }).join('、') + '）' : ''),
    c: usable.length ? 'text' : 'err'
  });
  runtimes.forEach(function (r) {
    if (r.sources) return;
    out.push({ t: '  × ' + r.name + '：' + (r.error || r.status || '未初始化'), c: 'err' });
  });
  if (st.error) out.push({ t: '加载错误：' + st.error, c: 'err' });

  /* QQ 加密格式单独一条：撞上几次、最近一次是哪来的。日志里只会写「取链失败」，
     看不出是哪一档、哪个脚本给的，这条能。 */
  var hits = (NM.lx && NM.lx.encHits) || [];
  if (!hits.length) {
    wrapInto(out, 'QQ 加密格式：没遇到过（.mflac / .mgg / .qmc* 取链层一律不收）',
             width, FONT_BASE, 'dim');
  } else {
    var el = hits[hits.length - 1];
    var ed = new Date(el.t || Date.now());
    var eh = ('0' + ed.getHours()).slice(-2) + ':' + ('0' + ed.getMinutes()).slice(-2);
    var who = [];
    if (el.source) who.push(platformName(el.source));
    if (el.quality) who.push(qualityName(el.quality));
    /* 脚本名放句末括号里：窄面板折行时先断在它前面，不会把版本号切成两半 */
    wrapInto(out,
      'QQ 加密格式：已拒收 ' + hits.length + ' 次 ｜ 最近 ' + eh + ' ' +
      (who.length ? who.join(' ') + ' ' : '') + (el.where || '取链') +
      ' 返回 ' + el.ext + '（已跳过换档' + (el.script ? ' · ' + el.script : '') + '）',
      width, FONT_BASE, 'text');
  }

  out.push({ t: '', c: 'text' });

  if (lastProblem) {
    out.push({ t: '【最近一次失败】', c: 'head' });
    wrapInto(out, lastProblem, width, FONT_BASE, 'err');
    out.push({ t: '', c: 'text' });
  }

  var logs = (NM.lx && NM.lx.logs) || [];
  out.push({ t: '【日志】最新在上，共 ' + logs.length + ' 条', c: 'head' });
  if (!logs.length) {
    out.push({ t: '还没有日志', c: 'dim' });
    return;
  }
  logs.slice(-100).reverse().forEach(function (l) {
    var d = new Date(l.t || Date.now());
    var hh = ('0' + d.getHours()).slice(-2) + ':' +
             ('0' + d.getMinutes()).slice(-2) + ':' +
             ('0' + d.getSeconds()).slice(-2);
    var tag = l.kind === 'err' ? '错误' : (l.kind === 'warn' ? '警告' : (l.kind === 'ok' ? '成功' : '信息'));
    out.push({ t: hh + ' ' + tag, c: l.kind === 'err' ? 'err' : (l.kind === 'warn' ? 'head' : 'dim') });
    wrapInto(out, String(l.text || ''), width, FONT_BASE, l.kind === 'err' ? 'err' : 'text');
  });
}


function iconEllipse(gr, cx, cy, r, col, yMin, yMax, ry) {
  ry = ry || r;
  var y0 = Math.floor(cy - ry), y1 = Math.ceil(cy + ry);
  if (yMin != null) y0 = Math.max(y0, yMin);
  if (yMax != null) y1 = Math.min(y1, yMax);
  for (var yy = y0; yy <= y1; yy++) {
    var dy = ((yy + 0.5) - cy) / ry;
    var q = 1 - dy * dy;
    if (q <= 0) continue;
    var hw = Math.round(r * Math.sqrt(q) * 2) / 2;
    if (hw < 1) continue;
    var xa = Math.round(cx - hw), xb = Math.round(cx + hw);
    if (xb - xa < 1) continue;
    gr.FillSolidRect(xa, yy, xb - xa, 1, col);
  }
}

function iconCircle(gr, cx, cy, r, col, yMin, yMax) {
  iconEllipse(gr, cx, cy, r, col, yMin, yMax, r);
}

function drawUserIcon(gr, x, y, s, col) {
  var k = s / 14;
  var cx = x + s / 2;
  iconEllipse(gr, cx, y + 4.5 * k, 3.6 * k, col, null, null, 3.4 * k);
  iconCircle(gr, cx, y + 12.6 * k, 5.4 * k, col,
             Math.round(y + 8.2 * k), Math.round(y + 12.3 * k));
}

function drawChatIcon(gr, x, y, s, col) {
  var k = s / 14;
  var lh = Math.max(1, Math.round(k));
  var rows = 6;
  for (var row = 0; row < rows; row++) {
    var inset = (row === 0 || row === rows - 1) ? 1 : 0;
    var bx = Math.round(x + (1.5 + inset) * k);
    var bw = Math.round((11 - inset * 2) * k);
    if (bw < 1) continue;
    gr.FillSolidRect(bx, Math.round(y + (3 + row) * k), bw, lh, col);
  }
  gr.FillSolidRect(Math.round(x + 2.5 * k), Math.round(y + 9 * k), Math.round(4 * k), lh, col);
  gr.FillSolidRect(Math.round(x + 2.5 * k), Math.round(y + 10 * k), Math.round(2 * k), lh, col);
}

function drawButtonIcon(gr, kind, b, col) {
  var ir = iconRect(b);
  if (kind === 'user') drawUserIcon(gr, ir.x, ir.y, ir.w, col);
  else if (kind === 'chat') drawChatIcon(gr, ir.x, ir.y, ir.w, col);
}

function drawHeaderButtons(gr) {
  for (var i = 0; i < HEAD_BTNS.length; i++) {
    var btn = HEAD_BTNS[i];
    if (!headerButtonVisible(btn.key)) continue;
    var b = headerButtonRect(btn.key);
    var hot = hoverOn(b);
    /* 背景透明：常态不铺底，直接用标题栏自己的底；只有悬停时补一层淡色 */
    if (hot) gr.FillSolidRect(b.x, b.y, b.w, b.h, tint(C.hover, BG_A.rowHot));
    /* 压缩模式下只剩字符，不描那圈方框；未压缩时的文字按钮保持原样 */
    if (!headCompact()) {
      gr.DrawRect(b.x + 0.5, b.y + 0.5, b.w - 1, b.h - 1, 1, A(C.line, hot ? 235 : 190));
    }
    if (headCompact()) {
      /* 压缩模式：三颗按钮只剩一排，画字符（设置 / 评论 / 简介） */
      gr.GdiDrawText(HEAD_BTN_GLYPH[btn.key], F.mdl2, hot ? C.accent : C.text,
                     b.x, b.y, b.w, b.h, FLAG_CENTER);
    } else if (btn.icon) {
      drawButtonIcon(gr, btn.icon, b, hot ? C.accent : C.text);
    } else {
      gr.GdiDrawText(btn.label, F.hdr, hot ? C.accent : C.text,
                     b.x, b.y, b.w, b.h, FLAG_CENTER);
    }
  }
}

var BRAND = '网络音乐';
var BRAND_ASPECT = 2;          /* 800 × 400 */

var brandLogo = null;
var brandLogoChecked = false;

var BRAND_DROP = 4;
function brandRect() {
  var ir = importRect();
  /* Logo 固定锚在第一排的位置：隐藏第二排时标题栏会变矮，
     不能再按剩余高度居中，否则整块 Logo 会往上跑。 */
  var y = 6 + BRAND_DROP;
  return { x: ir.x, y: y, w: ir.w, h: hdRow1H() };
}

function brandLogoRect(r) {
  var h = Math.max(6, r.h);
  var w = Math.round(h * BRAND_ASPECT);
  if (w > r.w) { w = Math.max(6, r.w); h = Math.round(w / BRAND_ASPECT); }
  return {
    x: r.x + Math.round((r.w - w) / 2),
    y: r.y + Math.round((r.h - h) / 2),
    w: w, h: h
  };
}

function brandLogoPath() {
  var dirs = [];
  function add(p) {
    p = String(p || '').replace(/[\\\/]+$/, '');
    if (p && dirs.indexOf(p) < 0) dirs.push(p);
  }
  try { add(NM && NM.moduleDir); } catch (e) {}
  add(moduleDir);
  try { add(getP('lx.moduleDir', '')); } catch (e) {}

  var names = ['lxbox-logo.png', 'Lxbox.png', 'logo.png'];
  for (var i = 0; i < dirs.length; i++) {
    for (var j = 0; j < names.length; j++) {
      var p = dirs[i] + '\\' + names[j];
      var ok = false;
      try { ok = utils.FileExists(p); } catch (e) {}
      if (ok) return p;
    }
  }
  return '';
}

function loadBrandLogo() {
  if (brandLogoChecked) return brandLogo;
  brandLogoChecked = true;

  var p = brandLogoPath();
  if (!p) return null;
  try { brandLogo = gdi.Image(p); } catch (e) { brandLogo = null; }
  if (!brandLogo) {
    try { console.log('[LX-UI] 标志图读取失败：' + p); } catch (e2) {}
  }
  return brandLogo;
}

/* 双击 Logo 的命中区：只认画出来的那块图（左右各给 4px 容差）；
   没放图、走文字兜底时整块品牌区都能双击。窄面板缩图时跟着实际矩形走。
   纵向不超品牌格 —— 第二排就是版本号，多探 4px 会把「Lxbox v2.2.0」上半截算进来。 */
function brandHitRect() {
  var r = brandRect();
  if (!r || !(r.w > 0) || !(r.h > 0)) return null;
  var lg = loadBrandLogo();
  if (lg) {
    var sz = imageSize(lg);
    if (sz && sz[0] && sz[1]) {
      var lr = brandLogoRect(r);
      var pad = 4;
      var x0 = Math.max(r.x, lr.x - pad);
      var x1 = Math.min(r.x + r.w, lr.x + lr.w + pad);
      if (x1 - x0 > 6) return { x: x0, y: r.y, w: x1 - x0, h: r.h };
    }
  }
  return { x: r.x, y: r.y, w: r.w, h: r.h };
}

var brandHot = false;

/* 单击 Logo = 切换第二排平台条。但回调节点要等 240ms：
   双击时第二次点击落到 lbtn_up 上会清掉这次单击，只切一次（跟艺人图片同一套判定）。
   brandClickAt 是「刚切过」的抑制窗口，防止同一次双击被算两遍。 */
var brandClickTimer = 0;
var brandClickAt = 0;

function drawBrand(gr) {
  var r = brandRect();
  var lg = loadBrandLogo();

  /* 指上去铺一层淡底：这一下是双击开关，没有别的入口，得让人看得出来能点 */
  if (brandHot) {
    var hr = brandHitRect();
    if (hr) gr.FillSolidRect(hr.x, hr.y, hr.w, hr.h, A(C.hover, 56));
  }

  if (lg) {
    var sz = imageSize(lg);
    if (sz[0] && sz[1]) {
      var lr = brandLogoRect(r);
      try {
        try { gr.SetInterpolationMode(7); } catch (eI) {}
        gr.DrawImage(lg, lr.x, lr.y, lr.w, lr.h, 0, 0, sz[0], sz[1], 0, 255);
        try { gr.SetInterpolationMode(0); } catch (eI2) {}
        return;
      } catch (e) {}
    }
  }

  gr.GdiDrawText(BRAND, F.hdrB, C.text, r.x, r.y, r.w, r.h, FLAG_CENTER);
}

function drawHeader(gr) {
  gr.FillSolidRect(0, 0, W, HEAD_H, tint(C.bg, surfA('head', BG_A.header)));

  drawBrand(gr);
  drawVersionTag(gr);

  for (var i = 0; i < TAB_DEFS.length; i++) {
    var r = tabRect(i);
    var active = tab === i;
    var hot = hoverOn(r);
    /* 标签页背景透明：当前页靠文字强调色 + 底部 2px 条区分，不铺底 */
    if (!active && hot) gr.FillSolidRect(r.x, r.y, r.w, r.h, tint(C.hover, BG_A.tabHot));
    /* 页签文字按钮不加粗（用户指定），Logo 兜底文字保持 F.hdrB */
    gr.GdiDrawText(TAB_DEFS[i].label, F.hdr, active ? C.accent : (hot ? C.text : C.dim),
                   r.x, r.y, r.w, r.h, FLAG_CENTER);
    if (active) gr.FillSolidRect(r.x, r.y + r.h - 2, r.w, 2, C.accent);
  }

  var order = NM.providers.order;
  for (var j = 0; j < order.length; j++) {
    var p = order[j];
    var pr = platformRect(j);
    if (!pr) break;
    var on = platform === p;
    var phot = hoverOn(pr);
    /* 背景透明：选中只靠文字变强调色 */
    if (!on && phot) gr.FillSolidRect(pr.x, pr.y, pr.w, pr.h, tint(C.hover, BG_A.chip));
    var meta = NM.providers.meta[p] || { short: p };
    gr.GdiDrawText(meta.short || p, F.hdr, on ? C.accent : (phot ? C.text : C.dim),
                   pr.x, pr.y, pr.w, pr.h, FLAG_CENTER);
  }

  drawQualityBar(gr);
  drawScriptBar(gr);

  drawHeaderButtons(gr);

  /* 两排功能区：频谱 / 播放控制 / 弹幕 / 进度，按设置绘制（末尾顺便对齐定时器） */
  drawHeadRows(gr);
}

var sbGeom = {};        /* id -> { x, y, h, total, visible, offset } */
var sbDrag = null;
var sbGuard = false;
var sbHotId = '';

/* 鼠标进入滚动条判定区时加宽显示；sbHotId 用于触发重绘 */
function sbHoverAt(id, x, y, h) {
  if (sbDrag && sbDrag.id === id) return true;
  return mouseX >= x - 7 && mouseX <= x + 6 && mouseY >= y && mouseY <= y + h;
}

function updateScrollbarHot(x, y, id) {
  var now = (id === undefined) ? scrollbarHit(x, y) : id;
  if (now !== sbHotId) {
    sbHotId = now;
    repaint();
  }
}

function scrollbarParts(g) {
  var maxOff = Math.max(1, g.total - g.visible);
  var thumbH = Math.min(g.h, Math.max(22, Math.round(g.h * g.visible / g.total)));
  var maxY = Math.max(0, g.h - thumbH);
  var thumbY = g.y + Math.round(maxY * clamp(g.offset / maxOff, 0, 1));
  return { maxOff: maxOff, thumbH: thumbH, maxY: maxY, thumbY: thumbY };
}

function drawScrollbar(gr, id, x, y, h, total, visible, offset) {
  sbGeom[id] = { x: x, y: y, h: h, total: total, visible: visible, offset: offset };
  if (total <= visible || h <= 0) return;

  var p = scrollbarParts(sbGeom[id]);
  var hot = sbHoverAt(id, x, y, h);
  var wide = hot ? 7 : 3;
  var bx = x - (wide - 3);

  gr.FillSolidRect(bx, y, wide, h, A(C.scroll, hot ? 0x66 : 0x30));
  gr.FillSolidRect(bx, p.thumbY, wide, p.thumbH, A(C.scroll, hot ? 0xD0 : 0x80));
}

function activeScrollIds() {
  if (overlay) {
    if (overlay === 'bio' && bioSplitOn()) return ['biosongs', 'overlay'];
    return ['overlay'];
  }
  var ids = [];
  if (tab === 0) { if (!sideCollapsed) ids.push('board'); }
  else if (isBrowseTab()) { if (!sideCollapsed) ids.push('coll'); }
  ids.push('track');
  if (L.right && !rightCollapsed) ids.push('right');
  return ids;
}

function scrollbarHit(x, y) {
  var ids = activeScrollIds();
  for (var i = 0; i < ids.length; i++) {
    var g = sbGeom[ids[i]];
    if (!g || g.total <= g.visible || g.h <= 0) continue;
    if (x >= g.x - 7 && x <= g.x + 6 && y >= g.y && y <= g.y + g.h) return ids[i];
  }
  return '';
}

function scrollSet(id, v) {
  var g = sbGeom[id];
  if (!g) return;
  v = clamp(Math.round(v), 0, Math.max(0, g.total - g.visible));
  if (id === 'board') boardScroll = v;
  else if (id === 'coll') collScroll = v;
  else if (id === 'track') trackScroll = v;
  else if (id === 'overlay') overlayScroll = v;
  else if (id === 'biosongs') bioSongScroll = v;
  else if (id === 'set') setScroll = v;
  else if (id === 'right') rightScroll = v;
  else return;
  g.offset = v;
  repaint();
}

function scrollDragTo(y) {
  if (!sbDrag) return;
  var g = sbGeom[sbDrag.id];
  if (!g) return;
  var p = scrollbarParts(g);
  if (p.maxY <= 0) { scrollSet(sbDrag.id, 0); return; }
  var ty = clamp(y - sbDrag.grab, g.y, g.y + p.maxY) - g.y;
  scrollSet(sbDrag.id, ty / p.maxY * p.maxOff);
}

function drawSideToggle(gr) {
  var r = sideToggleRect();
  if (!r) return;
  var hot = sideTogHot;
  /* 和右栏的折叠按钮同一套透明度 */
  gr.FillSolidRect(r.x, r.y, r.w, r.h,
                   hot ? solidTint(C.btnHot, 96) : solidTint(C.btn, 52));
  gr.DrawRect(r.x + 0.5, r.y + 0.5, r.w - 1, r.h - 1, 1, A(C.line, hot ? 190 : 120));

  var cx = Math.round(r.x + r.w / 2);
  var cy = Math.round(r.y + r.h / 2);
  var col = hot ? C.accent : C.dim;
  var dir = sideCollapsed ? 1 : -1;
  gr.DrawLine(cx + dir * 3, cy, cx - dir * 2, cy - 4, 1, col);
  gr.DrawLine(cx + dir * 3, cy, cx - dir * 2, cy + 4, 1, col);
}

function drawSideRail(gr, label) {
  var r = L.board;
  gr.FillSolidRect(r.x, r.y, r.w, r.h, tint(C.panel, surfA('side', BG_A.side)));
  gr.DrawLine(r.x + r.w - 1, r.y, r.x + r.w - 1, r.y + r.h, 1, A(C.line, 205));

  var t = String(label || '');
  var lh = clamp(FONT_BASE + 2, 13, 17);
  var y0 = r.y + 28;
  for (var i = 0; i < t.length; i++) {
    if (y0 + i * lh > r.y + r.h - lh) break;
    gr.GdiDrawText(t.charAt(i), F.small, C.dim, r.x, y0 + i * lh, r.w - 1, lh, FLAG_CENTER);
  }
  drawSideToggle(gr);
}

/* ===== 右侧播放列表栏 =====
   显示 foobar2000 当前活动播放列表，四列：序号 / 歌手 / 歌名 / 时长。
   流播项没有标签，歌手歌名先问广播表（lxInfoOf），查不到再退回 %artist% / %title%。 */
var rightHandles = null;
var rightPaths = null;        /* 与 rightHandles 一一对应，handle 取不到时用它兜底显示 */
var rightTotal = 0;
var rightSig = '';
/* 右栏行内封面缩略图缓存：key=handleKey(handle)，value=缩略图对象 / null（已确认无封面）。
   列表切换或失效时随 rightInvalidate 一起清空。 */
var RIGHT_COVER = 40;
var RIGHT_COVER_GLYPH = '\uE716';
/* 正在播放行的喇叭：两帧交替，字形和 Eole 播放列表同一套 */
var RIGHT_NP_GLYPH0 = '\uE992';
var RIGHT_NP_GLYPH1 = '\uE993';
var rightNpFrame = 0;
var rightCoverCache = Object.create(null);
var tfRArtist = null, tfRTitle = null, tfRLen = null, tfRAlbum = null;
/* 播放列表里每一项的时长文本，按路径小写存。缓存视图直接拿来用 ——
   同一个文件在播放列表里能显示，这里就没道理显示不出。 */
var PL_LEN = {};

function rebuildPlLen() {
  PL_LEN = {};
  if (!tfRLen) { try { tfRLen = fb.TitleFormat('%length%'); } catch (e0) { return; } }

  /* 独立读一遍活动播放列表：不管右栏当前显示的是列表还是缓存，
     这份表都要有，缓存视图直接按路径查。 */
  var pl = -1;
  try { pl = Number(plman.ActivePlaylist); } catch (e1) { pl = -1; }
  if (!(pl >= 0)) return;

  var arr = null;
  try {
    var list = plman.GetPlaylistItems(pl);
    arr = (list && typeof list.Convert === 'function') ? list.Convert() : null;
  } catch (e2) { arr = null; }
  if (!arr || !arr.length) return;

  for (var i = 0; i < arr.length; i++) {
    var hp = '';
    try { hp = String(lxPathOfHandle(arr[i]) || ''); } catch (e3) { hp = ''; }
    if (!hp) continue;
    var d = '';
    try { d = String(tfRLen.EvalWithMetadb(arr[i]) || ''); } catch (e4) { d = ''; }
    if (!d || d === '0:00' || d === '?') continue;
    PL_LEN[hp.toLowerCase()] = d;
    /* 再存一份按文件名的：Glob 出来的路径和 handle.Path 偶尔写法不一样
       （相对 / 绝对、斜杠方向），名字总是一样的。 */
    var bn2 = '';
    try { bn2 = String(baseName(hp) || '').toLowerCase(); } catch (e5) { bn2 = ''; }
    if (bn2 && !PL_LEN['n:' + bn2]) PL_LEN['n:' + bn2] = d;
  }
}

/* ===== 右侧三个专用列表 =====
   标题右侧的按钮是切换键：缓存 → 试听 → 当前播放，循环互切。
   'playing' 不记列表名，实时跟随 foobar 正在播放的播放列表。 */

var rightMode = 'cache';           /* 'cache' = 洛雪缓存音乐，'try' = 洛雪试听音乐，'playing' = 当前播放列表 */
var rightCacheHot = false;
var TRY_REFRESH = {};              /* 正在重新取链的试听项（小写 URL → 1），防连点 */

/* 当前播放列表号：优先“正在播放”的位置；停止时退回活动列表。
   不能只读 ActivePlaylist：播放别的列表但没切换活动列表时，它还是旧的。 */
function rightPlayingPlaylistIndex() {
  try {
    var loc = plman.GetPlayingItemLocation();
    if (loc && loc.IsValid && Number(loc.PlaylistIndex) >= 0) return Number(loc.PlaylistIndex);
  } catch (e0) { }
  try {
    if (!!fb.IsPlaying) {
      var pp = Number(plman.PlayingPlaylist);
      if (pp >= 0) return pp;
    }
  } catch (e1) { }
  try {
    var ap = Number(plman.ActivePlaylist);
    if (ap >= 0) return ap;
  } catch (e2) { }
  try {
    var pp2 = Number(plman.PlayingPlaylist);
    if (pp2 >= 0) return pp2;
  } catch (e3) { }
  return -1;
}

function rightPlayingPlaylistName() {
  var idx = rightPlayingPlaylistIndex();
  if (idx < 0) return '当前列表';
  try { return String(plman.GetPlaylistName(idx) || '当前列表'); } catch (e) { return '当前列表'; }
}

function rightListName(m) {
  if (m === 'try') return PLAYLIST_TRY;
  if (m === 'playing') return rightPlayingPlaylistName();
  return PLAYLIST_NAME;
}

function playlistIndexByName(nm, create) {
  var idx = -1;
  try { idx = plman.FindPlaylist(nm); } catch (e0) { idx = -1; }
  if (idx < 0 && create) {
    try { idx = plman.FindOrCreatePlaylist(nm, false); } catch (e1) { idx = -1; }
  }
  return (idx >= 0) ? Number(idx) : -1;
}

/* 当前视图对应的播放列表号 */
function rightTargetPlaylist(create) {
  /* playing 是实时跟随：列表被删/切走就显示空，不自动创建 */
  if (rightMode === 'playing') return rightPlayingPlaylistIndex();
  return playlistIndexByName(rightListName(rightMode), create);
}

function setRightMode(m) {
  /* 兼容老参数 'pl'：以前是活动播放列表，现在统一落到缓存列表 */
  if (m !== 'try' && m !== 'playing') m = 'cache';
  if (m === 'playing' && rightPlayingPlaylistIndex() < 0) m = 'cache';
  rightMode = m;
  rightHandles = null;
  rightPaths = null;
  rightCoverCacheClear();
  rightTotal = 0;
  rightSig = '';
  rightScroll = 0;
  rightSel = -1;
  rightHoverRow = -1;
  rightEnsure();
  clampScroll();
  repaint();
}

/* 顶栏按钮的下一站：缓存 → 试听 → 当前播放 → 缓存 */
function rightModeCycle() {
  if (rightMode === 'cache') return 'try';
  if (rightMode === 'try') {
    return (rightPlayingPlaylistIndex() >= 0) ? 'playing' : 'cache';
  }
  return 'cache';
}

function toggleCacheView() {
  var to = rightModeCycle();
  setRightMode(to);
  var nm = rightListName(rightMode);
  var extra = (rightMode === 'try') ? ('（上限 ' + TRY_LIST_MAX + ' 首）')
            : (rightMode === 'playing' ? '（当前播放）' : '');
  setStatus('已切到「' + nm + '」：' + rightTotal + ' 首' + extra);
}

/* 播放全部开始后，把右栏切到实时跟随的“当前播放”视图 */
function showPlayingPlaylist() {
  setRightMode('playing');
}

/* 播放别的列表时自动跟随。
   但正在播放的列表本身就是“洛雪缓存音乐 / 洛雪试听音乐”时不抢右栏：
   这两种情况右栏保持用户当前选中的视图。 */
function autoFollowPlayingPlaylist() {
  if (rightMode === 'playing') return;
  var idx = -1;
  try {
    var loc = plman.GetPlayingItemLocation();
    if (loc && loc.IsValid && Number(loc.PlaylistIndex) >= 0) idx = Number(loc.PlaylistIndex);
  } catch (e0) { }
  if (idx < 0) return;
  var ci = playlistIndexByName(PLAYLIST_NAME, false);
  var ti = playlistIndexByName(PLAYLIST_TRY, false);
  if (idx === ci || idx === ti) return;
  showPlayingPlaylist();
}

function cacheBtnRect() {
  var r = L.right;
  if (!r || r.w <= 0 || rightCollapsed) return null;   /* 收起时是 26px 窄条，放不下 */
  if (r.w < 150) return null;                          /* 太窄就让位给标题，右键菜单里还有入口 */
  /* 标题至少留 60，按钮最宽 84、最窄 46 */
  var w = Math.max(46, Math.min(84, r.w - 32 - 60 - 12));
  return { x: r.x + r.w - 8 - w, y: r.y + 3, w: w, h: 18 };
}

/* 按钮显示的是「切过去会看到的那个列表」 */
function rightModeLabel(m, wide) {
  if (m === 'try') return wide ? '试听音乐' : '试听';
  if (m === 'playing') return wide ? '当前播放' : '当前';
  return wide ? '缓存音乐' : '缓存';
}

function cacheBtnLabel(r) {
  return rightModeLabel(rightModeCycle(), !!(r && r.w >= 72));
}

/* 单击即切到下一个播放列表视图 */
function onCacheBtnClick() {
  toggleCacheView();
}

/* 这条路径在活动播放列表里的索引；不在就追加进去再取末位 */
function addPathToPlaylist(path, pl) {
  path = String(path || '');
  if (!path || !(pl >= 0)) return -1;

  var ps = [];
  try { ps = lxPlaylistPaths(pl); } catch (e1) { ps = []; }
  var low = path.toLowerCase();
  for (var i = 0; i < ps.length; i++) {
    if (String(ps[i]).toLowerCase() === low) return i;
  }

  var n0 = 0;
  try { n0 = lxItemCount(pl); } catch (e2) { n0 = 0; }
  var added = true;
  try { plman.AddLocations(pl, [path], false); } catch (e3) { added = false; }
  if (!added) return -1;

  /* 手动补进来的也算「新加入」，同样排到最前面 */
  rightInvalidate();
  var n1 = 0;
  try { n1 = lxItemCount(pl); } catch (e4) { n1 = 0; }
  if (n1 > n0) return playlistNewestFirst(pl, n0);
  return -1;
}

function playRightPath(path, pl) {
  path = String(path || '');
  if (!path || !(pl >= 0)) { setStatus('没有活动播放列表', true); return; }

  var ps = [];
  try { ps = lxPlaylistPaths(pl); } catch (e0) { ps = []; }
  var low = path.toLowerCase(), idx = -1;
  for (var i = 0; i < ps.length; i++) {
    if (String(ps[i]).toLowerCase() === low) { idx = i; break; }
  }

  if (idx < 0) {
    /* 不在列表里：补进去并播；补进来的同样算新加入，排最前面 */
    var n0 = 0;
    try { n0 = lxItemCount(pl); } catch (eN) { n0 = 0; }
    var ok = true;
    try { plman.AddLocations(pl, [path], true); } catch (e1) { ok = false; }
    if (!ok) { setStatus('加不进播放列表，播不了这首', true); return; }
    try { playlistNewestFirst(pl, n0); } catch (eT) {}
    rightInvalidate();
    repaint();
    return;
  }

  try {
    plman.SetPlaylistFocusItem(pl, idx);
    plman.ClearPlaylistSelection(pl);
    plman.SetPlaylistSelectionSingle(pl, idx, true);
    plman.ExecutePlaylistDefaultAction(pl, idx);
  } catch (e2) {}
  repaint();
}

/* ===== 试听列表的过期直链：点击时懒重取 =====
   试听项存的是平台原始直链，过 20 分钟~2 小时就 403。
   点它之前先看 urlmap 里记的取链时间：过期 / 缺 vkey / 没记录 → 重新 txResolve，
   拿到新链后按“新加入”进列表并开播，再把旧项摘掉。 */
function tryUrlRecord(url) {
  var m = lxUrlMapLoad();
  var k = String(url || '');
  return m[k] || m[k.toLowerCase()] || null;
}

function tryUrlIsStale(url, rec) {
  var u = String(url || '');
  if (!/^https?:\/\//i.test(u)) return false;
  if (/^http:\/\/127\.0\.0\.1:/i.test(u)) return false;   /* 桥地址播放时才取链，不会过期 */
  if (urlLacksTicket(u)) return true;
  if (!rec || !rec.t) return true;                        /* 没记过时间 = 来路不明，按过期处理 */
  return (Date.now() - Number(rec.t)) > LX_URL_TTL;
}

/* 新链的曲目信息同时写 urlmap（反查/重取用）和 info.json（右栏分列显示用） */
function storeTryUrlInfo(url, track) {
  try { lxUrlMapPut(url, track); } catch (e0) { }
  try {
    var db = nowInfoRead();
    if (!db || !db.items) db = { v: NOW_INFO_VER, now: null, items: {} };
    db.items[String(url).toLowerCase()] = {
      artist: String(track.artist || ''),
      title: String(track.title || ''),
      album: String(track.album || ''),
      cover: String(track.pic || track.picUrl || ''),
      ts: Date.now()
    };
    nowInfoWrite(db);
  } catch (e1) { }
}

/* 把列表里某条 URL 摘掉（按路径找，不依赖行号） */
function removePlaylistUrl(pl, url) {
  var idx = playlistIndexOfPath(pl, url);
  if (idx < 0) return false;
  try {
    plman.ClearPlaylistSelection(pl);
    plman.SetPlaylistSelectionSingle(pl, idx, true);
    plman.RemovePlaylistSelection(pl, false);
    rightInvalidate();
    return true;
  } catch (e) { return false; }
}

/* 试听列表按行删除。按行号而不是 URL：试听列表允许重复曲目，
   同 URL 有多条时不能删错别的行。删除动作仍走 plman 原生选中 + 删除。 */
function deleteTryRow(row) {
  row = Number(row);
  if (!(row >= 0) || row >= rightTotal) return false;
  var pl = rightTargetPlaylist(false);
  if (pl < 0) {
    setStatus('试听列表不存在，无法删除', true);
    return false;
  }
  var title = '';
  try { title = String(rightRowAt(row).t || ''); } catch (e0) { title = ''; }
  if (!title) { try { title = lxBaseOfPath(rightPaths[row]); } catch (e1) { title = ''; } }
  var ok = false;
  try {
    plman.ClearPlaylistSelection(pl);
    plman.SetPlaylistSelectionSingle(pl, row, true);
    plman.RemovePlaylistSelection(pl, false);
    ok = true;
  } catch (e2) { ok = false; }

  if (ok) {
    rightInvalidate();
    rightEnsure();
    if (rightTotal > 0) {
      if (rightSel < 0 || rightSel >= rightTotal) rightSel = rightTotal - 1;
    } else {
      rightSel = -1;
    }
    rightHoverRow = -1;
    repaint();
    setStatus('已从试听列表删除：' + (title || '这一项'));
  } else {
    setStatus('删除试听项失败', true);
  }
  return ok;
}

/* 试听列表专用播放入口：新鲜链直接播，过期链先重取 */
function playTryPath(path, pl) {
  path = String(path || '');
  if (!path || !(pl >= 0)) { setStatus('没有可播放的项', true); return; }

  var rec = null;
  try { rec = tryUrlRecord(path); } catch (eR) { rec = null; }
  var track = (rec && rec.tr) ? rec.tr : null;

  if (!tryUrlIsStale(path, rec)) { playRightPath(path, pl); return; }

  if (!track) {
    setStatus('这一项直链已过期，且没有曲目记录，无法自动重取；请回左侧重新搜索播放', true);
    return;   /* 不去碰必然 403 的旧链 */
  }

  var key = path.toLowerCase();
  if (TRY_REFRESH[key]) { setStatus('这首正在重新取链，稍候…'); return; }
  TRY_REFRESH[key] = 1;
  setStatus('直链已过期，正在重新取链：' + (track.title || '') + ' …');

  var token = { kind: 'play', id: ++playSeq };
  raceTimeout(txResolve(track, quality), 20000).then(function (res) {
    delete TRY_REFRESH[key];
    if (!tokenAlive(token)) return;
    try {
      if (!res || !res.url || !/^https?:\/\//i.test(res.url)) throw new Error('没有取到直链');
      var enc = (NM.lx && typeof NM.lx.encryptedExt === 'function') ? NM.lx.encryptedExt(res.url) : '';
      if (enc) throw new Error('新链接是加密格式 ' + enc);

      storeTryUrlInfo(res.url, track);
      /* addToFoobar 会按“新加入”置顶并开播；播起来后再摘掉旧的过期项 */
      addToFoobar(res.url, false, track, res.quality || quality, false, {
        token: token,
        onDone: function (ok) {
          if (!ok) return;
          /* 新链和旧链字符串一样时不能删，否则会把刚加进来的那条摘掉 */
          if (String(res.url).toLowerCase() !== String(path).toLowerCase()) {
            try { removePlaylistUrl(pl, path); } catch (eRM) { }
          }
          try { rightEnsure(); } catch (eRE) { }
          setStatus('已重新取链并播放：' + (track.title || ''));
          repaint();
        }
      });
    } catch (e2) {
      setStatus('重新取链失败（直链已过期）：' + ((e2 && e2.message) || e2), true);
    }
  }, function (e) {
    delete TRY_REFRESH[key];
    setStatus('重新取链失败（直链已过期）：' + ((e && e.message) || e), true);
  });
}

/* 把缓存目录（mp3 / flac / 根目录）顶层所有音频文件列出来 */
function scanCachedAudioFiles() {
  var out = [], seen = {};
  var dirs = [];
  try { dirs = cacheAllDirs(); } catch (e0) { dirs = []; }
  for (var d = 0; d < dirs.length; d++) {
    var base = String(dirs[d] || '').replace(/[\\\/]+$/, '');
    if (!base) continue;
    for (var e = 0; e < AUDIO_EXT.length; e++) {
      var hit = [];
      try { hit = utils.Glob(base + '\\*.' + AUDIO_EXT[e]) || []; } catch (e1) { hit = []; }
      for (var i = 0; i < hit.length; i++) {
        var p = String(hit[i] || '');
        if (!p) continue;
        var low = p.toLowerCase();
        if (seen[low]) continue;
        seen[low] = 1;
        if (!fileReady(p)) continue;
        out.push(p);
      }
    }
  }
  return out;
}

/* 右键「添加已缓存音乐」：把缓存目录里的音频补进「洛雪缓存音乐」。
   同一首歌按「歌手 - 歌名」去重：
   - 已有本地文件 → 跳过
   - 只有直链条目 → 摘掉直链，换成本地文件
   - 本地文件已丢失 → 摘掉旧条目再补
   新补进来的一批整体置顶，保持“后加入在前”的列表口径。 */
function addCachedMusicToList() {
  var idx = playlistIndexByName(PLAYLIST_NAME, true);
  if (!(idx >= 0)) { setStatus('找不到「' + PLAYLIST_NAME + '」列表', true); return; }

  var files = scanCachedAudioFiles();
  if (!files.length) { setStatus('缓存文件夹里没有可添加的音频', true); return; }

  var ps = [];
  try { ps = lxPlaylistPaths(idx); } catch (e0) { ps = []; }
  /* 直链条目要按它登记的曲目信息算「歌手 - 歌名」，不能拿桥 URL 的尾段当文件名 */
  var um = null, infoDb = null;
  try { um = lxUrlMapLoad(); } catch (eU) { um = {}; }
  try { infoDb = nowInfoRead(); } catch (eI) { infoDb = { items: {} }; }
  function entryBase(p) {
    p = String(p || '');
    if (!p) return '';
    if (/^https?:\/\//i.test(p)) {
      var rec = um && (um[p] || um[p.toLowerCase()]);
      if (rec && rec.tr) {
        try { return docBase(rec.tr).toLowerCase(); } catch (eD) { }
      }
      var it = (infoDb && infoDb.items) ? infoDb.items[p.toLowerCase()] : null;
      if (it && (it.title || it.artist)) {
        return ((it.artist ? it.artist + ' - ' : '') + (it.title || '')).toLowerCase();
      }
      return '';
    }
    try { return lxBaseOfPath(p).toLowerCase(); } catch (eB) { return ''; }
  }

  var byBase = {};
  for (var i = 0; i < ps.length; i++) {
    var p0 = String(ps[i] || '');
    if (!p0) continue;
    var b0 = entryBase(p0);
    if (!b0) continue;
    if (!byBase[b0]) byBase[b0] = [];
    byBase[b0].push({ i: i, url: /^https?:\/\//i.test(p0), path: p0 });
  }

  var add = [], removeIdx = [], used = {}, skipped = 0, replaced = 0;
  files.forEach(function (f) {
    var b = '';
    try { b = lxBaseOfPath(f).toLowerCase(); } catch (e2) { b = ''; }
    if (!b || used[b]) return;
    used[b] = 1;
    var ex = byBase[b];
    if (ex && ex.length) {
      var keepLocal = false;
      ex.forEach(function (it) {
        if (!it.url) {
          var alive = false;
          try { alive = utils.FileExists(it.path) && fileReady(it.path); } catch (e3) { alive = false; }
          if (alive) { keepLocal = true; return; }
        }
        removeIdx.push(it.i);
        if (it.url) replaced++;
      });
      if (keepLocal) { skipped++; return; }
    }
    add.push(f);
  });

  /* 先摘掉直链 / 失效项，避免同一首歌在列表里留两份 */
  if (removeIdx.length) {
    try {
      var playingIdx = -1;
      try {
        if (Number(plman.PlayingPlaylist) === Number(idx)) playingIdx = Number(plman.PlayingItemIndex);
      } catch (eP) { playingIdx = -1; }
      plman.ClearPlaylistSelection(idx);
      for (var r = 0; r < removeIdx.length; r++) {
        if (removeIdx[r] === playingIdx) continue;
        try { plman.SetPlaylistSelectionSingle(idx, removeIdx[r], true); } catch (eR) { }
      }
      plman.RemovePlaylistSelection(idx, false);
    } catch (eRm) { NM.lx.pushLog('warn', '清理旧直链条目失败：' + ((eRm && eRm.message) || eRm)); }
  }

  if (!add.length) {
    rightInvalidate(); rightEnsure(); repaint();
    setStatus('缓存里的音乐都已在这个列表里：' + skipped + ' 首（清掉旧直链 ' + replaced + ' 条）');
    return;
  }

  var before = 0;
  try { before = lxItemCount(idx); } catch (eB) { before = 0; }
  try {
    plman.AddLocations(idx, add, false);
  } catch (eAdd) {
    setStatus('添加缓存音乐失败：' + ((eAdd && eAdd.message) || eAdd), true);
    return;
  }
  try { playlistNewestFirst(idx, before); } catch (eTop) { }

  rightInvalidate();
  try { rightEnsure(); } catch (eRE) { }
  repaint();
  setStatus('已添加 ' + add.length + ' 首缓存音乐' +
            (skipped ? '，已有 ' + skipped + ' 首跳过' : '') +
            (replaced ? '，替换旧直链 ' + replaced + ' 条' : ''));
}

/* foobar2000 原生菜单：SMP / JSplitter 走的是 ContextMenuManager，
   不是 plman.ShowPlaylistItemContextMenu（那个在这个宿主里根本不存在）。
   用法：InitContext(handleList) → BuildMenu(菜单, 起始ID, -1) → 返回的 ID 减起始 ID 交给 ExecuteByID。
   起始 ID 取 20，我们自己的项都排在 1~8，不会撞。 */
var CTX_BASE = 2;

/* 原生菜单上下文：照 Eole 的做法 —— 先选中那一行，再用 plman.GetPlaylistSelectedItems
   取一份真正的 FbMetadbHandleList 交给 InitContext。
   自己 fb.CreateHandleList() + Add() 拼出来的列表在部分 JSplitter 版本上 InitContext 会失败。 */
function nativeMenuContext(path, pl) {
  path = String(path || '');
  if (!path || !(pl >= 0)) return null;

  var ps = [];
  try { ps = lxPlaylistPaths(pl); } catch (e0) { ps = []; }
  var low = path.toLowerCase(), idx = -1;
  for (var i = 0; i < ps.length; i++) {
    if (String(ps[i]).toLowerCase() === low) { idx = i; break; }
  }
  if (idx < 0) idx = addPathToPlaylist(path, pl);   /* 不在列表就先补进去 */
  if (idx < 0) return null;

  try {
    plman.ClearPlaylistSelection(pl);
    plman.SetPlaylistSelectionSingle(pl, idx, true);
  } catch (e1) { }

  var items = null;
  try { items = plman.GetPlaylistSelectedItems(pl); } catch (e2) { items = null; }
  if (!items) return null;

  var cnt = 0;
  try { cnt = Number(items.Count); } catch (e3) { cnt = 0; }
  if (!(cnt > 0)) { try { cnt = Number(items.Count()); } catch (e4) { cnt = 0; } }
  if (!(cnt > 0)) return null;

  var ctx = null;
  try {
    ctx = fb.CreateContextMenuManager();
    ctx.InitContext(items);
  } catch (e5) { return null; }

  try { ctx._keep = items; } catch (e6) { }
  return ctx;
}

function rightContextMenu(x, y) {
  var ri = rightRowAtY(y, x);
  var isCache = (rightMode === 'cache');
  var path = (ri >= 0 && rightPaths) ? String(rightPaths[ri] || '') : '';

  var pl = rightTargetPlaylist(false);
  var otherName = rightListName(rightModeCycle());

  var m = window.CreatePopupMenu();
  var ctx = null;
  var ctxWhy = '';

  if (ri >= 0 && path) {
    var nm = '';
    try { nm = rightRowAt(ri).t; } catch (e1) { nm = ''; }
    if (!nm) { try { nm = lxBaseOfPath(path); } catch (e2) { nm = ''; } }
    m.AppendMenuItem(MF_STRING, 801, '播放：' + nm);
    if (rightMode === 'try') m.AppendMenuItem(MF_STRING, 803, '从试听列表删除');
    m.AppendMenuSeparator();

    /* 原生那一整块接在这儿：属性、标签、转换、工具…
       base_id 用 2，和 Eole 一样，原生项占 2~799，我们自己的项排在 800 以上。
       上下文取的是当前视图那个列表，不是活动列表。 */
    ctx = nativeMenuContext(path, pl);
    if (ctx) {
      try { ctx.BuildMenu(m, CTX_BASE, -1); }
      catch (e3) { ctx = null; ctxWhy = (e3 && e3.message) || String(e3); }
    } else {
      ctxWhy = '拿不到选中项或没有 ContextMenuManager';
    }
    if (!ctx) m.AppendMenuItem(MF_GRAYED, 900, '（原生菜单不可用：' + ctxWhy + '）');
    m.AppendMenuSeparator();
  } else {
    if (isCache) m.AppendMenuItem(MF_STRING, 808, '打开缓存文件夹');
    m.AppendMenuSeparator();
  }
  if (isCache) m.AppendMenuItem(MF_STRING, 810, '添加已缓存音乐');
  m.AppendMenuItem(MF_STRING, 805, '切换到「' + otherName + '」');
  m.AppendMenuItem(MF_STRING, 806, '刷新当前列表');
  /* 标题栏不再有定位入口后的常驻兜底（双击状态栏也能定位） */
  m.AppendMenuItem(MF_STRING, 809, '定位播放曲目');

  var id = m.TrackPopupMenu(x, y);
  if (!id) return true;

  /* 原生项：Eole 就是这么判断的 —— 2~799 都算原生，减 2 交给 ExecuteByID */
  if (ctx && id > 1 && id < 800) {
    try { ctx.ExecuteByID(id - CTX_BASE); } catch (e9) { }
    repaint();
    return true;
  }

  if (id === 801) {
    if (rightMode === 'try') playTryPath(path, pl);
    else playRightPath(path, pl);
  }
  else if (id === 803) deleteTryRow(ri);
  else if (id === 810) addCachedMusicToList();
  else if (id === 805) toggleCacheView();
  else if (id === 809) locatePlayingInRight();
  else if (id === 808) {
    var cd0 = '';
    try { cd0 = String(cacheDir() || ''); } catch (e8) { cd0 = ''; }
    if (!cd0) setStatus('缓存目录还没确定，先在「音源」页选目录', true);
    else if (openDirWithShell(cd0)) setStatus('已打开缓存文件夹：' + cd0);
    else setStatus('打不开目录：' + cd0, true);
  }
  else if (id === 806) {
    rightInvalidate();
    rightEnsure();
    repaint();
    setStatus('已刷新：' + rightListName(rightMode) + '（' + rightTotal + '）');
  }
  return true;
}

function rightEnsure() {
  /* 建空列表之前先迁移老名字，否则会先建出空的「洛雪缓存音乐」，
     迁移就以为已经存在而跳过，老的「洛雪音源」永远留在那儿 */
  try { migrateOldPlaylist(); } catch (eMG) {}
  /* 视图内容 = 当前模式对应的那个播放列表；列表不存在就建一个空的 */
  var pl = rightTargetPlaylist(true);

  /* 用「模式 + 列表号 + 项数」当签名：增删会变，切列表也会变。 */
  var sig = rightMode + '|' + ((pl < 0) ? 'none' : (pl + '|' + lxItemCount(pl)));
  if (rightHandles && sig === rightSig) return;

  rightSig = sig;
  rightHandles = [];
  rightPaths = [];
  rightTotal = 0;
  /* 这一轮是全新的列表：路径映射和预挂去重表一起重置 */
  CVR_PATH_TR = Object.create(null);
  CVR_ATTACHED = Object.create(null);
  if (pl < 0) return;

  var list = null;
  try { list = plman.GetPlaylistItems(pl); } catch (e1) { list = null; }

  if (list) {
    /* ① Convert() → JS 数组。和 lxPlaylistPaths 走同一条路 —— 那条已经验证能用；
       只走 Count/Item 的话，Item() 在有些宿主上返回 null，handle 就全是空的，
       结果右栏只剩序号，歌手歌名时长一片空白。 */
    try {
      var arr = (typeof list.Convert === 'function') ? list.Convert() : null;
      if (arr && typeof arr.length === 'number' && arr.length > 0) {
        for (var a = 0; a < arr.length; a++) {
          rightHandles.push(arr[a]);
          rightPaths.push(lxPathOfHandle(arr[a]));
        }
      }
    } catch (e2) { }

    /* ② 没有 Convert() 才退回 Count + Item */
    if (!rightHandles.length) {
      try {
        var cnt = 0;
        try { cnt = Number(list.Count); } catch (e3) { cnt = 0; }
        if (!(cnt > 0)) { try { cnt = Number(list.Count()); } catch (e4) { cnt = 0; } }
        for (var i = 0; i < cnt; i++) {
          var h = null;
          try { h = list.Item(i); } catch (e5) { h = null; }
          if (!h) { try { h = list.get_Item(i); } catch (e6) { h = null; } }
          rightHandles.push(h);
          rightPaths.push(lxPathOfHandle(h));
        }
      } catch (e7) { }
    }

    /* ③ 前两条都空：路径直接问 lxPlaylistPaths（它自己会试 Convert / Item / 逐个），
       handle 再逐个补。拿不到 handle 也不至于空白 —— 行文本会用文件名顶上。 */
    if (!rightHandles.length) {
      var ps = [];
      try { ps = lxPlaylistPaths(pl); } catch (e8) { ps = []; }
      for (var k = 0; k < ps.length; k++) {
        var hk = null;
        try { hk = plman.GetPlaylistItemHandle(pl, k); } catch (e9) { hk = null; }
        rightHandles.push(hk);
        rightPaths.push(ps[k]);
      }
    }
  }

  rightTotal = rightHandles.length;
  var maxOff = Math.max(0, rightTotal - 1);
  if (rightScroll > maxOff) rightScroll = maxOff;
  rebuildPlLen();
  /* 列表项刚到位：后台预热封面，前 20 项立刻挂，其余排队慢慢补。
     推迟一帧再做，别让首帧绘制等文件查询 */
  try {
    setTimeout(function () {
      if (sig !== rightSig) return;   /* 这一帧之内列表又变了，这次预热作废 */
      try { cvrWarmPlaylist(pl, 20); } catch (eW2) {}
    }, 0);
  } catch (eWarm) {}
}

function rightInvalidate() {
  rightSig = '';
  rightHandles = null;
  rightPaths = null;
  rightCoverCacheClear();
  /* 列表重建后 handle 全是新的：预挂去重表和路径映射必须一起清，
     否则新 handle 会被当成"已经挂过"而跳过，封面永远不出现 */
  CVR_ATTACHED = Object.create(null);
  CVR_PATH_TR = Object.create(null);
  /* 项数要一起清零：置空数组却留着旧项数，那 800ms 的进度定时器
     可能抢在下一次 rightEnsure() 之前进来，拿着旧项数去索引 null，
     就是 "can't access property 0, rightPaths is null"。
     清零后定时器第一道判断（!rightTotal）就退出了。 */
  rightTotal = 0;
}

/* ===== 正在播放那一行的进度条 =====
   样式照抄 WSHsmoothplaylist_trackinfos：整行当进度底，已播部分铺一层淡色，
   上下各一条 1px 亮线，右端一根 1px 竖线加一点阴影，左端留一段渐变过渡。
   颜色也照它的深浅两套。 */
function rightPlayingRow() {
  var pl = rightTargetPlaylist(false);

  var loc = null;
  try { loc = plman.GetPlayingItemLocation(); } catch (e1) { loc = null; }
  if (loc && loc.IsValid && pl >= 0 && Number(loc.PlaylistIndex) === pl) {
    return Number(loc.PlaylistItemIndex);
  }

  /* 不在这个列表里（比如刚换了视图 / 直链还在播）：按路径比 */
  var pp = '';
  try { pp = String(fb.GetNowPlaying().Path || '').toLowerCase(); } catch (e2) { pp = ''; }
  if (!pp) return -1;
  /* 双保险：rightPaths 可能刚被 rightInvalidate() 置空，这里自己也要挡得住 */
  if (!rightPaths) return -1;
  var n = Math.min(rightTotal, rightPaths.length);
  for (var i = 0; i < n; i++) {
    if (String(rightPaths[i] || '').toLowerCase() === pp) return i;
  }
  return -1;
}

function drawRowProgress(gr, x, y, w, h) {
  var len = 0, cur = 0;
  try { len = Number(fb.PlaybackLength) || 0; } catch (e0) { len = 0; }
  if (!(len > 0)) return;
  try { cur = Number(fb.PlaybackTime) || 0; } catch (e1) { cur = 0; }

  var ratio = clamp(cur / len, 0, 1);
  if (!(ratio > 0)) return;

  var dark = luminanceOf(C.bg) < 0.5;
  var pb = dark ? A(0xFFFFFF, 45) : A(0x000000, 70);      /* 上下细线 */
  var pbOn = dark ? A(0xFFFFFF, 20) : A(0xFFFFFF, 60);    /* 已播区域 */
  var pbOff = dark ? A(0x000000, 0) : A(0xFFFFFF, 0);     /* 渐变起点（全透） */
  var pbSh = dark ? A(0x000000, 15) : A(0x000000, 5);     /* 阴影 */

  var gsz = Math.min(13, Math.max(5, Math.round(w * 0.05)));
  var fw = gsz + Math.round((w - gsz) * ratio);
  if (fw > w) fw = w;
  if (fw < 1) return;

  var gw = Math.min(gsz, fw);

  /* 上下两条 1px：先渐变再实线 */
  gr.FillGradRect(x, y, gw, 1, 0, pbOff, pb, 1.0);
  if (fw > gsz) gr.FillSolidRect(x + gsz, y, fw - gsz, 1, pb);
  gr.FillGradRect(x, y + h - 1, gw, 1, 0, pbOff, pb, 1.0);
  if (fw > gsz) gr.FillSolidRect(x + gsz, y + h - 1, fw - gsz, 1, pb);

  /* 中间那层底色 */
  gr.FillGradRect(x, y + 1, gw, h - 2, 0, pbOff, pbOn, 1.0);
  if (fw > gsz) gr.FillSolidRect(x + gsz, y + 1, fw - gsz, h - 2, pbOn);

  /* 右端竖线 + 阴影，都收在行内 */
  if (fw > 2 && fw < w - 3) {
    gr.FillSolidRect(x + fw - 1, y + 1, 1, h - 2, pb);
    gr.FillSolidRect(x + fw, y + 1, 2, h - 2, pbSh);
  } else if (fw > 2) {
    gr.FillSolidRect(x + fw - 1, y + 1, 1, h - 2, pb);
  }
}

/* 进度条要跟着走：面板没有播放进度回调，自己开一个低频定时器，
   只在「在播 + 右栏展开 + 那一行确实在可视区」时才重绘。 */
var PROG_TIMER = 0;

/* 定时器只在播放中存在：切歌 / 开始播放时挂上，暂停 / 停止即停表。
   未播放时的空转（每 800ms 白查一次 IsPlaying）不再发生 */
function ensureProgressTimer() {
  if (PROG_TIMER) return;
  PROG_TIMER = setInterval(function () {
    var playing = false;
    try { playing = !!fb.IsPlaying && !fb.IsPaused; } catch (e0) { playing = false; }
    if (!playing) { stopProgressTimer(); return; }
    rightNpFrame ^= 1;              /* 喇叭两帧交替，跟这口心跳同拍 */
    var rc = rightPlayingRowRect();
    if (!rc) return;
    var s = UI_S;
    try {
      window.RepaintRect(Math.round(rc.x * s), Math.round(rc.y * s),
                         Math.max(1, Math.round(rc.w * s)), Math.max(1, Math.round(rc.h * s)));
    } catch (eR) {
      repaint();
    }
  }, 800);
}
function stopProgressTimer() {
  if (PROG_TIMER) { clearInterval(PROG_TIMER); PROG_TIMER = 0; }
}

function rightRowAt(i) {
  var h = rightHandles && rightHandles[i];
  var p = (rightPaths && rightPaths[i]) || '';
  /* rightPaths 在某些宿主上会对流项给空串；handle 自己的 Path 还能读，
     先补回来，否则后面 urlmap / 文件名兜底全断掉。 */
  if (!p && h) {
    try { p = lxPathOfHandle(h); } catch (eP0) { p = ''; }
  }
  if (!h && !p) return { a: '', t: '', d: '', al: '' };
  if (!tfRArtist) tfRArtist = fb.TitleFormat('%artist%');
  if (!tfRTitle) tfRTitle = fb.TitleFormat('%title%');
  if (!tfRLen) tfRLen = fb.TitleFormat('%length%');
  if (!tfRAlbum) tfRAlbum = fb.TitleFormat('%album%');

  var bn = '';
  try { bn = lxBaseOfPath(p); } catch (eB0) { bn = ''; }
  var rawBase = '';
  try { rawBase = baseName(String(p).replace(/[?#].*$/, '')); } catch (eB1) { rawBase = ''; }

  var a = '', t = '', d = '', al = '';
  try {
    var info = lxInfoOf(h);
    if (info) {
      a = String(info.artist || '');
      t = String(info.title || '');
      al = String(info.album || '');
    }
  } catch (e1) { }
  if (!a) { try { a = String(tfRArtist.EvalWithMetadb(h) || ''); } catch (e2) { a = ''; } }
  if (!t) { try { t = String(tfRTitle.EvalWithMetadb(h) || ''); } catch (e3) { t = ''; } }
  if (!al) { try { al = String(tfRAlbum.EvalWithMetadb(h) || ''); } catch (e4) { al = ''; } }
  try { d = String(tfRLen.EvalWithMetadb(h) || ''); } catch (e5) { d = ''; }
  if (d === '0:00' || d === '?') d = '';

  if (!d) {
    /* ① 播放列表里同一个文件的时长：列表那边能显示，这里就一定拿得到 */
    try {
      var lc0 = String(p).toLowerCase();
      d = PL_LEN[lc0] || PL_LEN['n:' + String(baseName(p) || '').toLowerCase()] || '';
    } catch (e4a) { d = ''; }
  }

  if (!d) {
    /* ② handle 自己的长度（有就会直接给秒数） */
    var hv = 0;
    try {
      var lv = h && h.Length;
      hv = Number(lv);
      if (!(hv > 0) && typeof lv === 'string' && /^\d+:\d\d$/.test(lv)) { d = lv; hv = 0; }
    } catch (e4b) { hv = 0; }
    if (!d && hv > 0) d = durText(hv);

    /* ② 还是没有：自己读文件头算。CreateHandle 出来的 handle 不在播放列表里，
        fb2k 没解过它，%length% 和 Length 都会是空的。 */
    if (!d) {
      var psec = durProbe(p);
      if (psec > 0) d = durText(psec);
    }
  }

  /* 试听 / 当前播放列表里的条目可能是直链，fb2k 多半读不到标签，拿 urlmap.json 里记下的曲目补上。
     URL 末段（8cee...mp3）也会被 fb2k 当成 %title%，必须一起换掉。 */
  if (/^https?:\/\//i.test(p)) {
    try {
      var rec = lxUrlMapLookup(p);
      if (rec && rec.tr) {
        if (!a || /^https?:\/\//i.test(a)) a = String(rec.tr.artist || '');
        if (!al) al = String(rec.tr.album || '');
        var badT = !t || t === p || /^https?:\/\//i.test(t) ||
                   (rawBase && t === rawBase) || (bn && t === bn) ||
                   /^\S+\.(mp3|flac|m4a|aac|ogg|opus|wav|wma|ape)$/i.test(t);
        if (badT) t = String(rec.tr.title || '');
      }
    } catch (eU) { }
    if (!t || /^https?:\/\//i.test(t)) t = (rightMode === 'playing') ? '在线曲目' : '在线直链';
  }

  /* 缓存里的文件多半没标签，文件名本身就是「歌手 - 歌名」（cachePathFor 就是这么拼的），
     拆开填进两列，跟播放列表那边的排版对齐。无标签时 fb2k 会把整串文件名当 %title%，
     所以 t === 文件名 也要换掉。 */
  if (rightMode === 'cache' && bn) {
    var m2 = /^(.+?)\s+-\s+(.+)$/.exec(bn);
    if (m2) {
      if (!a) a = m2[1];
      if (!t || t === bn) t = m2[2];
    }
  }

  /* handle 读不出标签时（或干脆是 null）至少显示文件名，别留一行空白 */
  if (!t) t = bn || '(未知曲目)';
  return { a: a, t: t, d: d, al: al, h: h };
}

/* 右栏行内封面：按 handle 缓存 40×40 缩略图；取不到图缓存 null，画占位字符。 */
/* 右栏缩略图的第二条来源：attach 还没落定时，直接读封面文本索引里的文件。
   这样列表一出现就有图，不用等 AttachImage 的 700ms 刷新。 */
function cvrFileForHandle(handle) {
  var p = '';
  try { p = String(handle && handle.Path || '').toLowerCase(); } catch (e) { p = ''; }
  if (!p) return '';
  var tr = CVR_PATH_TR[p];
  if (!tr) return '';
  return cvrLookup(tr);
}

function rightCoverThumb(handle) {
  var key = handleKey(handle);
  if (!key) return null;
  if (Object.prototype.hasOwnProperty.call(rightCoverCache, key)) return rightCoverCache[key];
  var art = null;
  try { art = albumArtOf(handle); } catch (eA) { art = null; }
  if (!art) {
    var f = '';
    try { f = cvrFileForHandle(handle); } catch (eF) { f = ''; }
    if (f) { try { art = loadImageFile(f); } catch (eG) { art = null; } }
  }
  var thumb = null;
  if (art) {
    try { thumb = art.Resize(RIGHT_COVER, RIGHT_COVER, 2); } catch (eR) { thumb = null; }
    try { art.Dispose(); } catch (eD) {}
  }
  rightCoverCache[key] = thumb;
  return thumb;
}

function rightCoverCacheClear() {
  for (var k in rightCoverCache) {
    if (Object.prototype.hasOwnProperty.call(rightCoverCache, k)) disposeObj(rightCoverCache[k]);
  }
  rightCoverCache = Object.create(null);
}

/* ===== 本地文件时长探测 =====
   缓存里的文件不一定在播放列表里，CreateHandle 出来的 handle 没解过，
   %length% 和 handle.Length 都可能是空的。这里直接读文件头自己算：
   flac 看 STREAMINFO、mp3 看首帧/Xing、m4a 看 mvhd、wav 看 byteRate、
   ape 看 MAC 头。算不出来就返回 0，调用方留空。 */

var DUR_CACHE = {};

var DUR_SR = {
  3: [44100, 48000, 32000],
  2: [22050, 24000, 16000],
  0: [11025, 12000, 8000]
};
var DUR_BR_M1 = [
  [0, 32, 64, 96, 128, 160, 192, 224, 256, 288, 320, 352, 384, 416, 448],
  [0, 32, 48, 56, 64, 80, 96, 112, 128, 160, 192, 224, 256, 320, 384],
  [0, 32, 40, 48, 56, 64, 80, 96, 112, 128, 160, 192, 224, 256, 320]
];
var DUR_BR_M2 = [
  [0, 32, 48, 56, 64, 80, 96, 112, 128, 144, 160, 176, 192, 224, 256],
  [0, 8, 16, 24, 32, 40, 48, 56, 64, 80, 96, 112, 128, 144, 160],
  [0, 8, 16, 24, 32, 40, 48, 56, 64, 80, 96, 112, 128, 144, 160]
];

var DUR_SEEK_OK = true;

function durRead(path, pos, n) {
  var rd = null;
  try { rd = utils.OpenBinaryReader(path); } catch (e) { rd = null; }
  if (!rd) return null;
  var buf = new Uint8Array(n);
  var got = 0;
  try {
    if (pos > 0) {
      if (DUR_SEEK_OK) { try { rd.Seek(pos, 0); } catch (e0) { DUR_SEEK_OK = false; } }
    }
    got = Number(rd.Read(buf, 0, n)) || 0;
  } catch (e1) { got = 0; }
  try { rd.Close(); } catch (e2) { }
  if (!got) return null;
  return got >= n ? buf : buf.subarray(0, got);
}

function durFlac(b) {
  if (b.length < 8 + 18) return 0;
  var type = b[4] & 0x7F;
  if (type !== 0) return 0;                 /* 第一块应为 STREAMINFO */
  var d = 8;
  var rate = (b[d + 10] << 12) | (b[d + 11] << 4) | (b[d + 12] >> 4);
  var total = (b[d + 13] & 0x0F) * 4294967296 +
              b[d + 14] * 16777216 + b[d + 15] * 65536 + b[d + 16] * 256 + b[d + 17];
  if (!rate || !total) return 0;
  return total / rate;
}

function durWav(b) {
  var byteRate = 0, dataSize = 0, p = 12;
  while (p + 8 <= b.length) {
    var id = String.fromCharCode(b[p], b[p + 1], b[p + 2], b[p + 3]);
    var sz = b[p + 4] + (b[p + 5] << 8) + (b[p + 6] << 16) + b[p + 7] * 16777216;
    if (id === 'fmt ' && p + 19 < b.length) {
      byteRate = b[p + 16] + (b[p + 17] << 8) + (b[p + 18] << 16) + b[p + 19] * 16777216;
    } else if (id === 'data') {
      dataSize = sz;
      break;
    }
    if (!(sz > 0)) break;
    p += 8 + sz + (sz & 1);
  }
  if (!byteRate || !dataSize) return 0;
  return dataSize / byteRate;
}

function durApe(b) {
  /* APE_DESCRIPTOR 32 字节后才是 APE_HEADER：块大小 / 末帧 / 总帧 / 采样率 */
  if (b.length < 56) return 0;
  var blocksPerFrame = b[36] + (b[37] << 8) + (b[38] << 16) + b[39] * 16777216;
  var finalFrame = b[40] + (b[41] << 8) + (b[42] << 16) + b[43] * 16777216;
  var totalFrames = b[44] + (b[45] << 8) + (b[46] << 16) + b[47] * 16777216;
  var rate = b[52] + (b[53] << 8) + (b[54] << 16) + b[55] * 16777216;
  if (!rate || !totalFrames || !blocksPerFrame) return 0;
  var samples = (totalFrames - 1) * blocksPerFrame + finalFrame;
  if (!(samples > 0)) return 0;
  return samples / rate;
}

function mp4MvhdAt(b, start, end, depth) {
  if (depth > 4) return -1;
  var i = start;
  while (i + 8 <= end) {
    var sz = b[i] * 16777216 + (b[i + 1] << 16) + (b[i + 2] << 8) + b[i + 3];
    var type = String.fromCharCode(b[i + 4], b[i + 5], b[i + 6], b[i + 7]);
    var body = i + 8;
    if (sz === 1) {
      sz = b[i + 8] * 16777216 + (b[i + 9] << 16) + (b[i + 10] << 8) + b[i + 11];
      body = i + 16;
    } else if (sz === 0) {
      sz = end - i;
    }
    if (sz < 8) return -1;
    if (type === 'mvhd') return body;
    if (type === 'moov' || type === 'trak' || type === 'mdia') {
      var r = mp4MvhdAt(b, body, Math.min(end, i + sz), depth + 1);
      if (r >= 0) return r;
    }
    i += sz;
  }
  return -1;
}

function durMp4(b) {
  var at = mp4MvhdAt(b, 0, b.length, 0);
  if (at < 0 || at + 20 >= b.length) return 0;
  var ver = b[at];
  if (ver === 1) {
    if (at + 32 >= b.length) return 0;
    var ts1 = b[at + 20] * 16777216 + (b[at + 21] << 16) + (b[at + 22] << 8) + b[at + 23];
    var du1 = b[at + 28] * 16777216 + (b[at + 29] << 16) + (b[at + 30] << 8) + b[at + 31];
    if (!ts1) return 0;
    return du1 / ts1;
  }
  var ts = b[at + 12] * 16777216 + (b[at + 13] << 16) + (b[at + 14] << 8) + b[at + 15];
  var du = b[at + 16] * 16777216 + (b[at + 17] << 16) + (b[at + 18] << 8) + b[at + 19];
  if (!ts) return 0;
  return du / ts;
}

function durMp3(b, size) {
  var i = 0;
  if (b.length > 10 && b[0] === 0x49 && b[1] === 0x44 && b[2] === 0x33) {
    var tag = (b[6] & 0x7F) * 2097152 + (b[7] & 0x7F) * 16384 + (b[8] & 0x7F) * 128 + (b[9] & 0x7F);
    i = 10 + tag;
  }

  var rate = 0, br = 0, layer = 0, ver = 0, at = -1;
  for (; i < b.length - 4; i++) {
    if (b[i] !== 0xFF || (b[i + 1] & 0xE0) !== 0xE0) continue;
    var v = (b[i + 1] >> 3) & 0x03;
    var l = (b[i + 1] >> 1) & 0x03;
    var bi = (b[i + 2] >> 4) & 0x0F;
    var si = (b[i + 2] >> 2) & 0x03;
    if (v === 1 || l === 0 || bi === 0 || bi === 15 || si === 3) continue;
    var rt = DUR_SR[v] && DUR_SR[v][si];
    var bt = (v === 3 ? DUR_BR_M1 : DUR_BR_M2)[3 - l] && (v === 3 ? DUR_BR_M1 : DUR_BR_M2)[3 - l][bi];
    if (!rt || !bt) continue;
    rate = rt; br = bt; layer = l; ver = v; at = i;
    break;
  }
  if (at < 0 || !rate) return 0;

  /* 帧内找 Xing / Info：有总帧数就最准 */
  var lim = Math.min(at + 64, b.length - 12);
  for (var k = at + 4; k < lim; k++) {
    var isX = (b[k] === 0x58 && b[k + 1] === 0x69 && b[k + 2] === 0x6E && b[k + 3] === 0x67);
    var isI = (b[k] === 0x49 && b[k + 1] === 0x6E && b[k + 2] === 0x66 && b[k + 3] === 0x6F);
    if (!isX && !isI) continue;
    var flags = b[k + 4] * 16777216 + (b[k + 5] << 16) + (b[k + 6] << 8) + b[k + 7];
    if (!(flags & 0x01)) break;
    var frames = b[k + 8] * 16777216 + (b[k + 9] << 16) + (b[k + 10] << 8) + b[k + 11];
    if (!frames) break;
    var spf = (layer === 3) ? 384 : ((layer === 2) ? 1152 : (ver === 3 ? 1152 : 576));
    return frames * spf / rate;
  }

  /* CBR：按首帧码率折算 */
  if (size > at && br > 0) return (size - at) * 8 / (br * 1000);
  return 0;
}

/* 每帧预算：一次绘制最多解析这么多文件，剩下的排到下一帧，
   免得缓存里有几百首时首帧卡住不动。 */
var DUR_BUDGET = 0;
var DUR_PENDING = 0;

function durProbeLater() {
  if (DUR_PENDING) return;
  DUR_PENDING = setTimeout(function () { DUR_PENDING = 0; repaint(); }, 30);
}

function durProbe(path) {
  var p = String(path || '');
  if (!p) return 0;
  if (/^https?:/i.test(p)) return 0;                 /* 网络地址读不了文件头 */
  var key = p.toLowerCase();
  if (DUR_CACHE[key] !== undefined) return DUR_CACHE[key];

  if (DUR_BUDGET <= 0) { durProbeLater(); return 0; }
  DUR_BUDGET--;

  var sec = 0;
  try {
    var size = Number(utils.GetFileSize(p)) || 0;

    /* mp3 前面可能压着很大的 ID3（内嵌封面常有几 MB），先跳过再读帧 */
    var pos = 0;
    var head = durRead(p, 0, 16);
    if (head && head.length >= 10 &&
        head[0] === 0x49 && head[1] === 0x44 && head[2] === 0x33) {
      var tag = (head[6] & 0x7F) * 2097152 + (head[7] & 0x7F) * 16384 +
                (head[8] & 0x7F) * 128 + (head[9] & 0x7F);
      pos = 10 + tag;
    }

    var base = pos;
    var b = durRead(p, pos, 128 * 1024);

    /* Seek 没生效时读回来还是 ID3 头：直接把 ID3 一起读进来，
       durMp3 内部会跳过它再找首帧（面板自己会往 ID3 里塞封面，常有几 MB）。 */
    if (b && b.length > 10 &&
        b[0] === 0x49 && b[1] === 0x44 && b[2] === 0x33) {
      var tag2 = (b[6] & 0x7F) * 2097152 + (b[7] & 0x7F) * 16384 +
                 (b[8] & 0x7F) * 128 + (b[9] & 0x7F);
      if (10 + tag2 < 6 * 1024 * 1024) {
        var big = durRead(p, 0, 10 + tag2 + 256 * 1024);
        if (big && big.length > b.length) { b = big; base = 0; }
      }
    }

    if (b && b.length > 12) {
      if (b[0] === 0x66 && b[1] === 0x4C && b[2] === 0x61 && b[3] === 0x43) sec = durFlac(b);
      else if (b[0] === 0x52 && b[1] === 0x49 && b[2] === 0x46 && b[3] === 0x46 &&
               b[8] === 0x57 && b[9] === 0x41 && b[10] === 0x56 && b[11] === 0x45) sec = durWav(b);
      else if (b[4] === 0x66 && b[5] === 0x74 && b[6] === 0x79 && b[7] === 0x70) {
        sec = durMp4(b);
        /* m4a 的 moov 可能在文件尾部（流式下载的常见），再读一块尾巴找 */
        if (!(sec > 0) && size > 256 * 1024) {
          var tail = durRead(p, Math.max(0, size - 512 * 1024), 512 * 1024);
          if (tail) sec = durMp4(tail);
        }
      }
      else if (b[0] === 0x4D && b[1] === 0x41 && b[2] === 0x43 && b[3] === 0x20) sec = durApe(b);
      else sec = durMp3(b, size - base);
    }
  } catch (e) { sec = 0; }

  if (!(sec > 0) || !isFinite(sec)) sec = 0;
  DUR_CACHE[key] = sec;
  return sec;
}

/* 右栏行号：统一三位宽。
   1–99 补零成 001–099；第 100 条起换成字母前缀，每 100 条换一个字母：
   A00–A99、B00–B99 …… 直到 Z99（2600 条）。超过字母容量时退回纯数字。 */
function rightRowLabel(n) {
  if (n <= 99) {
    return (n < 10 ? '00' : '0') + n;
  }
  var k = n - 100;
  var gi = Math.floor(k / 100);
  if (gi > 25) return String(n);
  var rem = k % 100;
  return String.fromCharCode(65 + gi) + (rem < 10 ? '0' : '') + rem;
}

/* 序号列宽：按 "A00" 这种三位宽实测，字号变化自动跟随。
   取整后正好等于文字宽度，封面 x 再单独加 3px 间距。 */
function rightNumWidth(gr) {
  var w = 0;
  try { if (gr && typeof gr.CalcTextWidth === 'function') w = gr.CalcTextWidth('A00', F.rowSub); } catch (eNW) { w = 0; }
  if (!(w > 0)) w = Math.round(FONT_BASE * 1.7);
  return Math.ceil(w);
}

/* 双行布局的横向位置：序号 + 封面 + 歌名 + 时长，第二行歌手 · 专辑。
   第二行和歌名左对齐，序号只占第一行。 */
function rightCols(gr) {
  var r = L.right;
  var pad = 8, gap = 3, wNum = rightNumWidth(gr), wCover = RIGHT_COVER;
  var w = Math.max(20, r.w - pad * 2);
  var wDur = Math.max(30, Math.min(44, Math.round(w * 0.19)));
  var numX = r.x + pad;
  var coverX = numX + wNum + gap;
  var xTitle = coverX + wCover + gap;
  var titleOff = xTitle - (r.x + pad);
  return {
    num:   { x: numX, w: wNum },
    cover: { x: coverX, w: wCover },
    title: { x: xTitle, w: Math.max(16, w - titleOff - wDur - gap) },
    dur:   { x: r.x + pad + w - wDur, w: wDur },
    meta:  { x: xTitle, w: Math.max(16, w - titleOff) }
  };
}

function rightVisRows() {
  return Math.max(1, Math.floor(L.rightListH / RIGHT_ROW_H));
}

function rightPlayingRowRect() {
  if (!L.right || L.right.w <= 0 || rightCollapsed || !rightTotal) return null;
  var row = rightPlayingRow();
  if (row < 0) return null;
  var vis = rightVisRows();
  if (row < rightScroll || row >= rightScroll + vis) return null;
  var y = L.rightListY + (row - rightScroll) * RIGHT_ROW_H;
  var h = Math.min(RIGHT_ROW_H, L.rightListY + L.rightListH - y);
  if (h <= 0) return null;
  return { x: L.right.x, y: y, w: L.right.w, h: h };
}

/* 定位到正在播放那一行的闪烁：滚过去以后亮一下，不然「滚到了」和
   「本来就在这儿」看起来一模一样 */
var rightFlashRow = -1;
var rightFlashAt = 0;
var rightFlashTimer = 0;

function flashRightRow(row) {
  rightFlashRow = row;
  rightFlashAt = Date.now();
  if (rightFlashTimer) { clearTimeout(rightFlashTimer); rightFlashTimer = 0; }
  rightFlashTimer = setTimeout(function () {
    rightFlashTimer = 0;
    rightFlashRow = -1;
    rightFlashAt = 0;
    repaint();
  }, 1200);
  repaint();
}

/* 点顶栏中间空白：右栏滚到正在播放的曲目，竖向居中。
   各种「没法定位」的情况都在状态栏写明，别点了没反应。 */
function locatePlayingInRight() {
  if (!L.right || L.right.w <= 0) {
    setStatus('右侧播放列表没显示（面板宽于 ' + RIGHT_MIN_W + ' 才展开），拉宽面板再点', true);
    return;
  }
  if (rightCollapsed) {
    rightCollapsed = false;
    try { setP('lx.rightCollapsed', 0); } catch (e0) {}
    computeLayout();
    clampScroll();
  }
  /* 先判断正在播的那首在哪个列表里，切到对应视图再定位 */
  var want = rightMode;
  try {
    var loc0 = plman.GetPlayingItemLocation();
    if (loc0 && loc0.IsValid) {
      var li = Number(loc0.PlaylistIndex);
      if (li === playlistIndexByName(PLAYLIST_TRY, false)) want = 'try';
      else if (li === playlistIndexByName(PLAYLIST_NAME, false)) want = 'cache';
      else if (li >= 0) want = 'playing';
    }
  } catch (eL0) {}
  if (want !== rightMode) setRightMode(want);
  rightEnsure();

  var vis = rightVisRows();
  var row = rightPlayingRow();
  if (row < 0 || row >= rightTotal) {
    var why = '没有正在播放的曲目';
    try {
      var loc = plman.GetPlayingItemLocation();
      var cur = rightTargetPlaylist(false);
      if (loc && loc.IsValid && Number(loc.PlaylistIndex) !== cur) {
        why = '正在播放的曲目不在「' + rightListName(rightMode) + '」里（在另一个播放列表）';
      }
    } catch (e1) {}
    setStatus(why, true);
    repaint();
    return;
  }

  /* 竖向居中；靠近两头时夹住，别把列表滚过头 */
  rightScroll = clamp(row - Math.floor((vis - 1) / 2), 0, Math.max(0, rightTotal - vis));
  flashRightRow(row);
  var title = '';
  try { title = String(fb.GetNowPlaying().Title || ''); } catch (e2) { title = ''; }
  setStatus('已定位到正在播放：' + (title || ('第 ' + (row + 1) + ' 首')));
}

function rightRowAtY(y, x) {
  if (!L.right || !L.rightListH) return -1;
  /* 必须同时落在右栏横向范围内。只看 y 的话，左栏的折叠按钮和榜单行会被
     右栏行抢走 —— 分类界面左栏顶部正好和右栏列表落在同一个纵向区间。 */
  if (x !== undefined && (x < L.right.x || x >= L.right.x + L.right.w)) return -1;
  if (y < L.rightListY || y >= L.rightListY + L.rightListH) return -1;
  var i = rightScroll + Math.floor((y - L.rightListY) / RIGHT_ROW_H);
  return (i >= 0 && i < rightTotal) ? i : -1;
}

function drawCacheBtn(gr) {
  var r = cacheBtnRect();
  if (!r) return;
  var hot = rightCacheHot;
  /* 它现在是「切到另一个列表」的切换键，不是选中态，所以不做高亮实底 */
  var bg = solidTint(C.btn, hot ? 84 : 52);
  var bd = A(C.line, hot ? 190 : 120);
  var fg = hot ? C.text : C.dim;

  gr.FillSolidRect(r.x, r.y, r.w, r.h, bg);
  gr.DrawRect(r.x + 0.5, r.y + 0.5, r.w - 1, r.h - 1, 1, bd);
  gr.GdiDrawText(cacheBtnLabel(r), F.small, fg, r.x, r.y, r.w, r.h, FLAG_CENTER);
}

function drawRightToggle(gr) {  var r = rightToggleRect();
  if (!r) return;
  var hot = rightTogHot;
  /* 底色压得很淡，只留一点底感；边框跟着变淡，避免形成一块实心方块 */
  gr.FillSolidRect(r.x, r.y, r.w, r.h,
                   hot ? solidTint(C.btnHot, 96) : solidTint(C.btn, 52));
  gr.DrawRect(r.x + 0.5, r.y + 0.5, r.w - 1, r.h - 1, 1, A(C.line, hot ? 190 : 120));

  var cx = Math.round(r.x + r.w / 2);
  var cy = Math.round(r.y + r.h / 2);
  var col = hot ? C.accent : C.dim;
  /* 收起时箭头朝左（点它会展开），展开时朝右 */
  var dir = rightCollapsed ? -1 : 1;
  gr.DrawLine(cx + dir * 3, cy, cx - dir * 2, cy - 4, 1, col);
  gr.DrawLine(cx + dir * 3, cy, cx - dir * 2, cy + 4, 1, col);
}

function drawRightRail(gr) {
  var r = L.right;
  gr.FillSolidRect(r.x, r.y, r.w, r.h, tint(C.panel, surfA('right', BG_A.side)));

  var t = (rightMode === 'try') ? '试听' : (rightMode === 'playing' ? '当前' : '缓存');
  var lh = clamp(FONT_BASE + 2, 13, 17);
  var y0 = r.y + 30;
  for (var i = 0; i < t.length; i++) {
    if (y0 + i * lh > r.y + r.h - lh) break;
    gr.GdiDrawText(t.charAt(i), F.small, C.dim, r.x, y0 + i * lh, r.w - 1, lh, FLAG_CENTER);
  }
  drawRightToggle(gr);
}

function drawRightPanel(gr) {
  if (!L.right || L.right.w <= 0) return;
  if (rightCollapsed) { drawRightRail(gr); return; }

  var r = L.right;
  rightEnsure();
  DUR_BUDGET = 10;                 /* 本帧最多解析 10 个文件的时长 */

  gr.FillSolidRect(r.x, r.y, r.w, r.h, tint(C.panel, surfA('right', BG_A.side)));

  var headH = Math.min(24, Math.max(20, FONT_BASE + 4));
  var cbx = cacheBtnRect();
  var headW = Math.max(30, cbx ? (cbx.x - (r.x + 32) - 6) : (r.w - 20 - 26));
  var isTry = (rightMode === 'try');
  var isPlaying = (rightMode === 'playing');
  /* 标题用列表全名；宽度不够时截短，别压到按钮上 */
  var nmv = rightListName(rightMode);
  if (headW < 96) nmv = isTry ? '试听' : (isPlaying ? '当前' : '缓存');
  gr.GdiDrawText(nmv + '（' + rightTotal + '）',
                 F.small, (isTry || isPlaying) ? C.accent : C.dim,
                 r.x + 32, r.y + 2, headW, headH, FLAG_LEFT);
  drawRightToggle(gr);
  drawCacheBtn(gr);

  var c = rightCols(gr);
  var vis = rightVisRows();
  var end = Math.min(rightTotal, rightScroll + vis + 1);
  var playRow = rightPlayingRow();
  var lineH = Math.max(14, Math.min(24, Math.round((FONT_BASE || 12) * 1.35)));
  var padY = Math.max(2, Math.round((RIGHT_ROW_H - lineH * 2) / 3));
  var metaGap = Math.max(0, Math.round(lineH * 0.2));
  /* 列表区下沿：最后一行只画到这儿，多出的部分会压到底部状态栏上 */
  var listBottom = L.rightListY + L.rightListH;

  for (var i = rightScroll; i < end; i++) {
    var ry = L.rightListY + (i - rightScroll) * RIGHT_ROW_H;
    /* 行高固定 40，放不下一整行就收手（+1 那一行半截的，别画） */
    if (ry + RIGHT_ROW_H > listBottom + 1) break;
    var on = (i === rightSel);
    var hot = (i === rightHoverRow);

    if (on) drawSelFrame(gr, r.x + 2, ry, r.w - 4, RIGHT_ROW_H, C.accent);
    else if (hot) gr.FillSolidRect(r.x, ry, r.w, RIGHT_ROW_H, tint(C.hover, BG_A.rowHot));

    /* 刚定位过来的那一行闪一下：底色 + 左端一道竖条 */
    if (i === rightFlashRow) {
      gr.FillSolidRect(r.x, ry, r.w, RIGHT_ROW_H, A(C.accent, 40));
      gr.FillSolidRect(r.x, ry, 3, RIGHT_ROW_H, A(C.accent, 215));
    }

    if (i === playRow) drawRowProgress(gr, r.x, ry, r.w, RIGHT_ROW_H);

    var row = rightRowAt(i);
    var y1 = ry + padY;
    var y2 = y1 + lineH + metaGap;
    var meta = row.a || '';
    if (row.al) meta += (meta ? ' · ' : '') + row.al;

    /* 封面：40×40，垂直居中于行；取不到图画 E704 占位字符 */
    var cov = c.cover;
    var covSize = Math.min(RIGHT_COVER, RIGHT_ROW_H);
    var covY = ry + Math.max(0, Math.round((RIGHT_ROW_H - covSize) / 2));
    var covImg = rightCoverThumb(row.h);
    if (covImg) {
      try { gr.DrawImage(covImg, cov.x, covY, covSize, covSize, 0, 0, covImg.Width, covImg.Height, 0, 255); } catch (eCov) {}
    } else {
      gr.GdiDrawText(RIGHT_COVER_GLYPH, F.mdl2, C.dim,
                     cov.x, covY, cov.w, covSize, FLAG_CENTER);
    }

    /* 第一行：序号 + 歌名 + 时长 */
    /* 序号整行居中；正在播放那一行让到上半格，下半格放喇叭（两帧交替） */
    if (i === playRow) {
      var npHalf = Math.round(RIGHT_ROW_H / 2);
      gr.GdiDrawText(rightRowLabel(i + 1), F.rowSub, C.dim,
                     c.num.x, ry, c.num.w, npHalf, FLAG_LEFT);
      gr.GdiDrawText(rightNpFrame ? RIGHT_NP_GLYPH1 : RIGHT_NP_GLYPH0, F.mdl2, C.accent,
                     c.num.x, ry + npHalf, c.num.w, RIGHT_ROW_H - npHalf, FLAG_CENTER);
    } else {
      gr.GdiDrawText(rightRowLabel(i + 1), F.rowSub, C.dim,
                     c.num.x, ry, c.num.w, RIGHT_ROW_H, FLAG_LEFT);
    }
    gr.GdiDrawText(row.t, F.normal, on ? C.accent : C.text,
                   c.title.x, y1, c.title.w, lineH, FLAG_LEFT);
    gr.GdiDrawText(row.d, F.rowSub, C.dim,
                   c.dur.x, y1, c.dur.w, lineH, FLAG_RIGHT);
    /* 第二行：歌手 · 专辑 */
    gr.GdiDrawText(meta, F.rowSub, C.dim,
                   c.meta.x, y2, c.meta.w, lineH, FLAG_LEFT);
  }

  if (!rightTotal) {
    gr.GdiDrawText('（空列表）', F.small, C.dim, r.x + 8, L.rightListY,
                   r.w - 16, RIGHT_ROW_H, FLAG_LEFT);
  }

  drawScrollbar(gr, 'right', r.x + r.w - 4, L.rightListY, L.rightListH,
                rightTotal, vis, rightScroll);
}

function drawBoardList(gr) {
  if (sideCollapsed) { drawSideRail(gr, '榜单'); return; }
  gr.FillSolidRect(L.board.x, L.board.y, L.board.w, L.board.h, tint(C.panel, surfA('side', BG_A.side)));
  var bh1 = Math.min(24, Math.max(20, FONT_BASE + 4));
  gr.GdiDrawText('榜单', F.small, C.dim, L.board.x + 10, L.board.y + 2,
                 Math.max(30, L.board.w - 20 - 26), bh1, FLAG_LEFT);
  drawSideToggle(gr);

  var vis = visBoardRows();
  var rh = boardRowH();
  for (var i = boardScroll; i < boards.length && i < boardScroll + vis; i++) {
    var ry = L.boardListY + (i - boardScroll) * rh;
    var on = i === boardIndex;
    var hot = i === hoverRow && hoverKind === 'board';
    if (on) drawSelFrame(gr, L.board.x, ry, L.board.w, rh, C.accent);
    else if (hot) gr.FillSolidRect(L.board.x, ry, L.board.w, rh, tint(C.hover, BG_A.rowHot));
    gr.GdiDrawText(boards[i].name, F.normal, on ? C.accent : C.text,
                   L.board.x + 10, ry, L.board.w - 20, rh, FLAG_LEFT);
  }

  drawScrollbar(gr, 'board', L.board.x + L.board.w - 4, L.boardListY, L.boardListH,
                boards.length, vis, boardScroll);
}

function collRecRect() {
  if (sideCollapsed || !isBrowseTab() || !L.board) return null;
  return { x: L.board.x + L.board.w - 72, y: L.board.y + 3, w: 42, h: 18 };
}

function drawCollList(gr) {
  if (sideCollapsed) { drawSideRail(gr, browseLabel()); return; }
  gr.FillSolidRect(L.board.x, L.board.y, L.board.w, L.board.h, tint(C.panel, surfA('side', BG_A.side)));
  var btn = collRecRect();
  var headW = Math.max(30, L.board.w - 20 - 26 - (btn ? btn.w + 8 : 0));
  var head = (collMode === 'search' ? '搜索' : collTopName()) +
             '（' + collItems.length + '）';
  gr.GdiDrawText(head, F.small, C.dim, L.board.x + 10, L.board.y + 2, headW,
                 Math.min(24, Math.max(20, FONT_BASE + 4)), FLAG_LEFT);

  if (btn) {
    var bhot = hoverOn(btn);
    var active = collMode === 'top';
    gr.FillSolidRect(btn.x, btn.y, btn.w, btn.h,
                     bhot ? tint(C.btnHot, BG_A.btnHot) : (active ? tint(C.sel, BG_A.rowSel) : tint(C.btn, BG_A.chip)));
    gr.DrawRect(btn.x + 0.5, btn.y + 0.5, btn.w - 1, btn.h - 1, 1, A(C.line, bhot ? 235 : 185));
    gr.GdiDrawText(active ? '刷新' : '推荐', F.small,
                   (bhot || active) ? C.accent : C.dim,
                   btn.x, btn.y, btn.w, btn.h, FLAG_CENTER);
  }

  var vis = visBoardRows();
  var rh = boardRowH();
  for (var i = collScroll; i < collItems.length && i < collScroll + vis; i++) {
    var it = collItems[i] || {};
    var ry = L.boardListY + (i - collScroll) * rh;
    var on = i === collIndex;
    var hot = i === hoverRow && hoverKind === 'coll';
    if (on) drawSelFrame(gr, L.board.x, ry, L.board.w, rh, C.accent);
    else if (hot) gr.FillSolidRect(L.board.x, ry, L.board.w, rh, tint(C.hover, BG_A.rowHot));
    var label = String(it.name || '(未命名)');
    var tip = String(it.artist || '');
    if (!tip && it.count) tip = it.count + ' 首';
    if (tip) label += '  ' + tip;
    gr.GdiDrawText(label, F.small, on ? C.accent : C.text,
                   L.board.x + 10, ry, L.board.w - 20, rh, FLAG_LEFT);
  }

  drawScrollbar(gr, 'coll', L.board.x + L.board.w - 4, L.boardListY, L.boardListH,
                collItems.length, vis, collScroll);
  drawSideToggle(gr);
}

function drawTrackHeader(gr) {
  if (tab === 1 && hotMode) return;

  var fallback = tab === 0 ? '选择榜单'
    : (tab === 1 ? (hotMode ? hotTitle() : '搜索')
      : (collMode === 'search' && collKeyword
          ? browseLabel() + '：' + collKeyword
          : collTopName()));
  var title = trackTitle || fallback;
  var hx = L.track.x + (sideCollapsed ? PAD : 0);
  var hw = Math.max(40, L.track.w - (sideCollapsed ? PAD : 0));
  gr.GdiDrawText(title, F.head, C.text, hx, L.trackHeaderY, Math.max(40, hw - 210), 26, FLAG_LEFT);

  /* 「播放全部」：只在有曲目且当前页有名字（trackTitle）时可点；
     配色与右侧「缓存音乐」按钮一致 */
  var hOn = headButtonsReady();
  var pw = L.hbtnPlay;
  if (pw) {
    var pHot = hOn && hoverOn(pw);
    gr.FillSolidRect(pw.x, pw.y, pw.w, pw.h, solidTint(C.btn, pHot ? 84 : 52));
    gr.DrawRect(pw.x + 0.5, pw.y + 0.5, pw.w - 1, pw.h - 1, 1, A(C.line, pHot ? 190 : 120));
    gr.GdiDrawText('播放全部', F.small, !hOn ? C.dim : (pHot ? C.text : C.dim),
                   pw.x, pw.y, pw.w, pw.h, FLAG_CENTER);
    if (tracks.length) {
      gr.GdiDrawText(tracks.length + ' 首', F.small, C.dim,
                     hx, L.trackHeaderY, pw.x - hx - 8, 26, FLAG_RIGHT);
    }
  } else if (tracks.length) {
    gr.GdiDrawText(tracks.length + ' 首', F.small, C.dim,
                   hx, L.trackHeaderY, hw, 26, FLAG_RIGHT);
  }
}

function headButtonsReady() {
  var r = (tab === 1) ? L.hbtnSearch : L.hbtnPlay;
  if (!r) return false;
  /* 搜索页有结果就能推：热门试听页也走这颗按钮 */
  return !!(tracks.length && !busy && (tab === 1 || trackTitle));
}

function headPlaylistName() {
  var name;
  if (tab === 1 && hotMode) {
    name = '热门试听';                       /* 热门页没有搜索词 */
  } else {
    name = String(trackTitle || '').replace(/[\\/:*?"<>|\[\]]/g, '').trim().slice(0, 60);
  }
  return (SET_PLAT_LABEL[platform] || '') + name;
}

/* 在线桥（系统 Node，online\bridge.js）：推送只登记 + 写 m3u8（桥地址入列，EXTINF 显示），
   取链发生在播放那一刻（302 重定向到直链）。桥不可用时回退为面板逐首取直链的纯 m3u8 方案。 */
var BRIDGE_INFO = null;
var BRIDGE_CHECKED_AT = 0;
var BRIDGE_ALIVE = false;
var BRIDGE_START_PROMISE = null;

/* ---- 桥的安装信息：一律按「当前 profile」推导，install.json 只存本 profile 的分号 ---- */
var BRIDGE_PORT_BASE = 38518;      /* 基址，原有安装继续用这个 */
var BRIDGE_PORT_SPAN = 100;        /* 派生范围 38518..38617，按 profile 路径哈希取一个 */

function bridgeProfilePath() {
  var p = '';
  try { p = String(fb.ProfilePath || ''); } catch (e) { p = ''; }
  if (!p) { try { p = String(fb.ProfilePath); } catch (e2) { p = ''; } }
  if (p && p.charAt(p.length - 1) !== '\\' && p.charAt(p.length - 1) !== '/') p += '\\';
  return p;
}

function bridgePaths(prof) {
  var lx = prof + 'Lxbox\\';
  var on = lx + 'online\\';
  return { app: on + 'bridge.js', data: on + 'data',
           sources: lx + 'resources',
           install: on + 'install.json', online: on };
}

/* 路径比较：斜杠归一、忽略大小写、忽略结尾反斜杠 */
function bridgeSamePath(a, b) {
  function n(v) {
    var s = String(v == null ? '' : v).replace(/\//g, '\\');
    s = s.replace(/\\+/g, '\\');
    while (s.length > 1 && s.charAt(s.length - 1) === '\\') s = s.slice(0, -1);
    return s.toLowerCase();
  }
  return n(a) === n(b);
}

function bridgeHash32(s) {
  var h = 2166136261;
  for (var i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = (h * 16777619) >>> 0;
  }
  return h >>> 0;
}

/* 每个 profile 固定一个端口（同机器多套安装不再抢 38518） */
function bridgePortFor(prof) {
  return BRIDGE_PORT_BASE + (bridgeHash32(String(prof).toLowerCase()) % BRIDGE_PORT_SPAN);
}

/* key 按 profile 确定性派生（FNV-1a 四段拼成 32 位 hex）。
   原来是 Math.random()：install.json 一删就换 key，而旧桥进程还用旧 key 占着端口，
   新实例绑不上、ping 也通不过，桥就彻底起不来（播放全部退化成逐首取直链）。
   改成派生后 install.json 只是缓存，删掉重建结果一致。 */
function bridgeNewKey(prof) {
  var src = String(prof || '').toLowerCase();
  var s = '';
  for (var i = 0; i < 4; i++) {
    var h = bridgeHash32(src + '|lxkey|' + i) >>> 0;
    s += ('00000000' + h.toString(16)).slice(-8);
  }
  return s;
}

/* 结束占用指定端口的 node 进程：配置重建后旧桥用的是旧 key，永远通不过，必须先让位。
   只认 ProcessName = node，避免误杀同端口的其他服务。 */
function bridgeKillPort(port) {
  try {
    var ps = "Get-NetTCPConnection -LocalPort " + port + " -State Listen -ErrorAction SilentlyContinue | " +
             "ForEach-Object { $p = Get-Process -Id $_.OwningProcess -ErrorAction SilentlyContinue; " +
             "if ($p -and $p.ProcessName -eq 'node') { Stop-Process -Id $p.Id -Force -ErrorAction SilentlyContinue } }";
    utils.RunCmdAsync('powershell.exe',
      '-NoProfile -ExecutionPolicy Bypass -WindowStyle Hidden -Command "' + ps + '"', '', 0, 4000);
  } catch (e) { }
}

function bridgeKeyOk(k) {
  return typeof k === 'string' && /^[0-9a-f]{32}$/.test(k);
}

/* 不经过 bridgeInfo（避免递归）：install.json 记的路径 → 两个固定目录 */
function bridgeNodeProbe(hint) {
  if (hint) { try { if (utils.FileExists(hint)) return hint; } catch (e0) { } }
  var cands = ['C:\\Program Files\\nodejs\\node.exe', 'C:\\Program Files (x86)\\nodejs\\node.exe'];
  for (var i = 0; i < cands.length; i++) {
    try { if (utils.FileExists(cands[i])) return cands[i]; } catch (e1) { }
  }
  return '';
}

function bridgeWriteInstall(pth, prof, info) {
  try { if (!utils.IsDirectory(pth.online)) utils.CreateFolder(pth.online); } catch (e0) { }
  try { if (!utils.IsDirectory(pth.data)) utils.CreateFolder(pth.data); } catch (e1) { }
  var j = {
    owner: prof, state: 'ready', node: info.node,
    app: info.app, data: info.data, sources: info.sources,
    port: info.port, key: info.key,
    at: (new Date()).toISOString().replace('T', ' ').slice(0, 19)
  };
  try { utils.WriteTextFile(pth.install, JSON.stringify(j, null, 2) + '\r\n'); } catch (e2) { }
  try { utils.WriteTextFile(pth.data + '\\bridge.key', info.key); } catch (e3) { }
}

function bridgeInfo() {
  if (BRIDGE_INFO) return BRIDGE_INFO;
  var prof = bridgeProfilePath();
  if (!prof) return null;
  var pth = bridgePaths(prof);

  var appOk = false;
  try { appOk = !!utils.FileExists(pth.app); } catch (e0) { appOk = false; }
  if (!appOk) return null;                       /* 本 profile 没装桥，别拿别人的凑 */

  var old = null;
  try {
    /* install-node.ps1 用 utf8BOM 写这个文件，直接 JSON.parse 会因为 BOM 失败 */
    var txt = String(utils.ReadTextFile(pth.install, 65001) || '').replace(/^\uFEFF/, '');
    old = JSON.parse(txt);
  } catch (e1) { old = null; }

  /* 「own」判定：install.json 里的 app 指向本 profile 才是自己的。
     旧包整目录拷过来的那份 app 指向别的安装 → 作废，本 profile 重新编号。
     升级上来的老文件（app 指向自己）→ 端口 / key 原样保留，不打断在跑的桥。 */
  var own = !!(old && old.app && bridgeSamePath(old.app, pth.app));

  /* 便携版整目录拷出来时往往没有 data\，桥写 songs.json 会失败，先补上 */
  try { if (!utils.IsDirectory(pth.online)) utils.CreateFolder(pth.online); } catch (eD0) { }
  try { if (!utils.IsDirectory(pth.data)) utils.CreateFolder(pth.data); } catch (eD1) { }

  var node = bridgeNodeProbe(old && old.node);
  if (!node) {
    /* bridgeNodeProbe 只认 install.json 里记的路径和两个固定目录，不看面板的 lx.nodePath。
       install.json 被删、node 又装在别处时，这里必须回退到面板指定的路径。 */
    try {
      var ovNode = nodePathOverride();
      if (ovNode && utils.FileExists(ovNode)) node = ovNode;
    } catch (eOv) { }
  }
  if (!node) {
    try { NM.lx.pushLog('warn', '桥：找不到 node.exe，本 profile 桥起不来'); } catch (eN) { }
    return null;
  }

  var port = 0, key = '';
  if (own) {
    port = parseInt(old.port, 10);
    if (!(port >= 1024 && port <= 65535)) port = bridgePortFor(prof);
    key = bridgeKeyOk(old.key) ? old.key : bridgeNewKey(prof);
  } else {
    port = bridgePortFor(prof);          /* 按 profile 派生，不再跟别人共用一个端口 */
    key = bridgeNewKey(prof);            /* key 也按 profile 派生，不沿用别人的 */
  }

  BRIDGE_INFO = { state: 'ready', owner: prof, app: pth.app, data: pth.data,
                  sources: pth.sources, node: node, port: port, key: key,
                  rebuilt: !own };

  var need = !own || !old.owner || !bridgeSamePath(old.owner, prof) ||
             old.port !== port || old.key !== key ||
             !bridgeSamePath(old.node, node) || !bridgeSamePath(old.data, pth.data) ||
             !bridgeSamePath(old.sources, pth.sources);
  if (need) {
    bridgeWriteInstall(pth, prof, BRIDGE_INFO);
    try {
      NM.lx.pushLog('info', '桥：已为当前 profile 生成独立配置（port ' + port +
                            (own ? '，沿用原端口' : '，按 profile 派生') + '；key ' +
                            (own ? '沿用' : '新建') + '）');
    } catch (eL) { }
  }
  return BRIDGE_INFO;
}

/* ---- Node 运行时：面板里的覆盖路径 > 自动检测 ------------------------------ */
function nodePathOverride() {
  var v = '';
  try { v = String(propStr('lx.nodePath', '') || '').trim(); } catch (e) { v = ''; }
  return v;
}

/* 自动检测：install.json 里记过的路径 → 两个固定安装目录。
   （PATH 兜底交给 install-node.ps1，面板这边不做命令探测，免得误认临时环境里的 node）
   结果缓存 5 秒：这个函数在设置页每帧都会被调用，不能每帧读盘。 */
var NODE_AUTO_CACHE = { at: 0, path: '' };
function nodeAutoPath() {
  var now = Date.now();
  if (NODE_AUTO_CACHE.at && now - NODE_AUTO_CACHE.at < 5000) return NODE_AUTO_CACHE.path;
  var out = '';
  var info = bridgeInfo();
  if (info && info.node && utils.FileExists(info.node)) out = info.node;
  if (!out) {
    var cands = [
      'C:\\Program Files\\nodejs\\node.exe',
      'C:\\Program Files (x86)\\nodejs\\node.exe'
    ];
    for (var i = 0; i < cands.length; i++) {
      if (utils.FileExists(cands[i])) { out = cands[i]; break; }
    }
  }
  NODE_AUTO_CACHE = { at: now, path: out };
  return out;
}

/* 实际要用的 node.exe：覆盖路径优先（存在才认），否则自动检测 */
function nodeEffectivePath() {
  var ov = nodePathOverride();
  if (ov && utils.FileExists(ov)) return ov;
  return nodeAutoPath();
}

var nodePollTimer = 0;
var nodePollCount = 0;

function installNodeAction() {
  var found = nodeEffectivePath();
  if (found) {
    setStatus('已检测到 Node：' + found + '（不重复安装）');
    return;
  }
  var script = '';
  try { script = fb.ProfilePath + 'Lxbox\\online\\install-node.ps1'; } catch (e) { script = ''; }
  if (!script || !utils.FileExists(script)) {
    setStatus('缺少 online\\install-node.ps1，无法自动安装', true);
    return;
  }
  setStatus('没检测到 Node，正在静默安装 LTS（默认 C:\\Program Files\\nodejs，可能弹一次 UAC）…');
  var ok = runShellOpen('powershell.exe',
    '-NoProfile -WindowStyle Hidden -ExecutionPolicy Bypass -File "' + script + '"');
  if (!ok) { setStatus('启动安装脚本失败', true); return; }

  if (nodePollTimer) { clearTimeout(nodePollTimer); nodePollTimer = 0; }
  nodePollCount = 0;
  (function poll() {
    nodePollTimer = setTimeout(function () {
      nodePollCount++;
      BRIDGE_INFO = null;
      NODE_AUTO_CACHE = { at: 0, path: '' };
      var p = nodeEffectivePath();
      if (p) {
        nodePollTimer = 0;
        setStatus('Node 已就绪：' + p + '（已写回 install.json）');
        repaint();
        return;
      }
      if (nodePollCount >= 100) {         /* 3s × 100 ≈ 5 分钟 */
        nodePollTimer = 0;
        setStatus('装 Node 超时（5 分钟）：可能 UAC 被拒或网络太慢，装好后重跑本按钮', true);
        repaint();
        return;
      }
      setStatus('正在安装 Node…（已等 ' + (nodePollCount * 3) + 's）');
      poll();
    }, 3000);
  })();
}
function bridgePing(force) {
  var info = bridgeInfo();
  if (!info) return Promise.resolve(false);
  if (!force && Date.now() - BRIDGE_CHECKED_AT < 30000) return Promise.resolve(BRIDGE_ALIVE);
  BRIDGE_CHECKED_AT = Date.now();
  return NM.http.getJson('http://127.0.0.1:' + info.port + '/lx/status?k=' + encodeURIComponent(info.key),
                         { timeout: 3000 }).then(function (j) {
    BRIDGE_ALIVE = !!(j && j.ok);
    return BRIDGE_ALIVE;
  }, function () { BRIDGE_ALIVE = false; return false; });
}
/* 桥没在跑就拉起来：WScript.Shell.Run fire-and-forget 脱离面板调用链，桥常驻
   （端口占用时新实例自动退出） */
function bridgeEnsureStarted() {
  var info = bridgeInfo();
  if (!info) return Promise.resolve(false);
  if (BRIDGE_START_PROMISE) return BRIDGE_START_PROMISE;

  /* 直接 WScript.Shell.Run 隐藏启动（0=隐藏窗口，False=不等退出）：不杀进程树。
     之前走 utils.RunCmdAsync(exe, args, '', 1, 8000)——8 秒超时会把启动的进程树
     整个收掉，Node 预热（加载音源脚本）没跑完就被杀，桥永远起不来，
     播放全部只能掉到逐首取链兜底 */
  var nodeExe = nodeEffectivePath() || info.node;   /* 面板里指定的路径优先 */
  var cmdline = '"' + nodeExe + '" "' + info.app + '" --data "' + info.data + '" --key ' +
                info.key + ' --sources "' + info.sources + '" --port ' + info.port;
  var ok = false;
  try {
    var sh = new ActiveXObject('WScript.Shell');
    /* 配置刚重建（install.json 被删 / 换了机器）：旧桥还用旧 key 占着端口，
       新实例会因端口占用自行退出。先把该端口的 node 结束，再延迟拉新的。 */
    if (info.rebuilt) { bridgeKillPort(info.port); }
    var startDelay = info.rebuilt ? 900 : 0;
    if (startDelay > 0) {
      setTimeout(function () { try { sh.Run(cmdline, 0, false); } catch (eDly) { } }, startDelay);
    } else {
      sh.Run(cmdline, 0, false);
    }
    ok = true;
  } catch (eSH) {
    try { console.log('[LX-UI] WScript.Shell 拉桥失败：' + ((eSH && eSH.message) || eSH)); } catch (eC) {}
  }
  if (!ok) return Promise.resolve(false);

  /* 启动后不能只等一次 ping：Node 加载音源脚本可能超过 2.5s，
     而且失败结果有 30s 缓存，必须 force 重探，否则会误判成没桥。 */
  var deadline = Date.now() + 20000;
  var p = new Promise(function (done) {
    function check() {
      bridgePing(true).then(function (alive) {
        if (alive || Date.now() >= deadline) { done(!!alive); return; }
        setTimeout(check, 500);
      }, function () {
        if (Date.now() >= deadline) { done(false); return; }
        setTimeout(check, 500);
      });
    }
    setTimeout(check, 500);
  });
  BRIDGE_START_PROMISE = p;
  p.then(function () { BRIDGE_START_PROMISE = null; },
         function () { BRIDGE_START_PROMISE = null; });
  return p;
}
/* 桥推送：登记 → 写 m3u8（桥地址）→ AddLocations 一个文件 */
function pushViaBridge(list, opts) {
  var info = bridgeInfo();
  if (!info || !list.length) return Promise.resolve(false);
  var name = opts.playlistName || PLAYLIST_NAME;
  var q = quality || '320k';

  /* 严格按界面顺序建条目：不再按 source|id 去重（界面里有重复曲目也要保持一致）。
     唯一跳过的是平台 id 完全缺失、桥没法播放的条目，跳过的记一笔。 */
  var entries = [], noId = 0;
  list.forEach(function (t) {
    if (!t || !t.source) return;
    var id = t.songmid || t.hash || t.rid || t.id || t.songId || t.musicId || t.copyrightId || '';
    var key = (t.source || '') + '|' + id;
    if (!id) { noId++; return; }
    entries.push({
      key: key, source: t.source, musicInfo: buildMusicInfo(t) || t,
      title: t.title || '', artist: t.artist || '', album: t.album || '',
      pic: t.pic || '', duration: t.duration || 0
    });
  });
  if (noId) NM.lx.pushLog('warn', '播放全部：' + noId + ' 首缺少平台 id，桥播放不了，已跳过');
  if (!entries.length) return Promise.resolve(false);

  return NM.http.request({
    url: 'http://127.0.0.1:' + info.port + '/lx/register?k=' + encodeURIComponent(info.key),
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ tracks: entries }),
    timeout: 15000
  }).then(function (r) {
    var j = JSON.parse(r.body || '{}');
    if (!j || !j.ok) throw new Error('桥登记失败');
    /* m3u8：#EXTINF 带「歌手 - 歌名」（fb 原生列表的标题列整段显示，艺术家列
       要等播放读到桥注入的 ID3 才分列——audio-archive 同款行为）；
       桥地址不过期，m3u8 落盘后列表可重建 */
    var lines = ['#EXTM3U'];
    var pushTs = Date.now();
    var dbN = null;
    try { dbN = nowInfoRead(); } catch (eNR) { dbN = null; }
    if (!dbN || !dbN.items) dbN = { v: NOW_INFO_VER, now: null, items: {} };
    entries.forEach(function (en) {
      var u = 'http://127.0.0.1:' + info.port + '/lx/play/' + encodeURIComponent(en.key) +
              '?k=' + encodeURIComponent(info.key) + '&q=' + encodeURIComponent(q) +
              '&t=' + pushTs;
      var artist = String(en.artist || '').replace(/\r?\n/g, ' ').trim();
      var title = String(en.title || '').replace(/\r?\n/g, ' ').trim();
      lines.push('#EXTINF:' + Math.max(0, Math.round(Number(en.duration) || 0)) + ',' +
                 (artist ? artist + ' - ' : '') + title);
      lines.push(u);
      var t0 = null;
      for (var i = 0; i < list.length; i++) {
        if ((list[i].source || '') + '|' + (list[i].songmid || list[i].hash || list[i].rid || list[i].id || list[i].songId || list[i].musicId || list[i].copyrightId || '') === en.key) { t0 = list[i]; break; }
      }
      if (t0) {
        try { lxUrlMapPut(u, t0); } catch (eUM) { }
        /* 右侧自绘列表分列显示用：条目信息登记进 info.json 的 items 表 */
        try {
          dbN.items[u.toLowerCase()] = {
            artist: String(en.artist || ''), title: String(en.title || ''),
            album: String(en.album || ''), cover: String(en.pic || ''),
            duration: Math.max(0, Math.round(Number(en.duration) || 0)), ts: pushTs
          };
        } catch (eNI) { }
      }
    });
    try { nowInfoWrite(dbN); } catch (eNW) { }
    ensureM3uDir();
    var m3u = M3U_DIR + '\\' + name.replace(/[\\/:*?"<>|]/g, '') + '.m3u8';
    try {
      if (utils.WriteTextFile(m3u, lines.join('\r\n') + '\r\n') === false) throw new Error('写入失败');
    } catch (eW) { return false; }
    var idx;
    try { idx = plman.FindOrCreatePlaylist(name, true); } catch (e) { return false; }
    /* 播放全部 = 重置这个列表：先清空再按界面顺序重加，旧内容不留在前面 */
    try { plman.ClearPlaylist(idx); }
    catch (eC) { NM.lx.pushLog('warn', '清空播放列表失败，仍按原内容追加：' + name); }
    try { plman.AddLocations(idx, [m3u], true); } catch (e) { return false; }
    /* 列表刚推完：先把前 20 张封面挂上，其余进后台队列慢慢补 */
    setTimeout(function () {
      try {
        CVR_ATTACHED = Object.create(null);   /* 列表刚重建，handle 全是新的 */
        cvrWarmPlaylist(idx, 20);
      } catch (eW) {}
    }, 400);
    if (opts.autoplay) {
      setTimeout(function () {
        try { plman.ExecutePlaylistDefaultAction(idx, 0); } catch (e1) { try { fb.Play(); } catch (e2) { } }
        try { showPlayingPlaylist(); } catch (eRP) { }
        setTimeout(function () { try { showPlayingPlaylist(); } catch (eRP2) { } }, 250);
        refreshBackground(false);
      }, 120);
    }
    setStatus((opts.autoplay ? '已推送并播放' : '已推送') + '「' + name + '」：' +
              entries.length + ' 首（在线桥）');
    return true;
  }, function () { return false; });
}

/* 双模式：桥在就桥推（秒推 + 播放时取链），不在就面板逐首取直链写 m3u8 */
function bridgeReadyThenPush(list, opts, onFallback) {
  bridgePing().then(function (alive) {
    var p = alive ? Promise.resolve(true) : bridgeEnsureStarted();
    p.then(function (up) {
      if (up) {
        pushViaBridge(list, opts).then(function (ok) { if (!ok) onFallback(); });
        return;
      }
      onFallback();
    });
  });
}

/* 无 Node 方案：面板自身逐首取直链，写成本地 m3u8（#EXTINF 带歌名/歌手/时长），
   foobar 加载 m3u 即显示完整信息；直链有时效，过期后回面板重推即可 */
var M3U_DIR = (function () {
  try { return fb.ProfilePath + 'Lxbox\\playlists'; } catch (e) { return ''; }
})();

/* 便携版整目录拷出来时 Lxbox\playlists 往往不存在，m3u8 写不进去就白推 */
function ensureM3uDir() {
  if (!M3U_DIR) return false;
  try { if (!utils.IsDirectory(M3U_DIR)) utils.CreateFolder(M3U_DIR); } catch (e) { }
  try { return !!utils.IsDirectory(M3U_DIR); } catch (e2) { return false; }
}

function mapLimit(list, limit, fn) {
  return new Promise(function (done) {
    var out = new Array(list.length), next = 0, active = 0, failed = 0;
    function pump() {
      while (active < limit && next < list.length) {
        (function (i) {
          active++;
          fn(list[i]).then(function (r) { out[i] = r; }, function () { out[i] = null; failed++; })
            .then(function () { active--; if (next >= list.length && !active) done({ out: out, failed: failed }); else pump(); });
        })(next++);
      }
      if (next >= list.length && !active) done({ out: out, failed: failed });
    }
    pump();
  });
}

function pushViaM3u(list, opts) {
  if (!list || !list.length || !M3U_DIR) return Promise.resolve(false);
  var name = opts.playlistName || PLAYLIST_NAME;
  setStatus('正在取链（' + name + '）：0/' + list.length + ' …');
  var done = 0;
  return mapLimit(list, 2, function (t) {
    return txResolve(t, quality).then(function (res) {
      if (!res || !res.url || !/^https?:\/\//i.test(res.url)) throw new Error('无直链');
      done++;
      try { lxUrlMapPut(res.url, t); } catch (eUM) { }   /* 播放时反查曲目 → 封面/歌词/死链重取都靠它 */
      setStatus('正在取链（' + name + '）：' + done + '/' + list.length + ' …');
      return {
        url: res.url,
        duration: t.duration || 0,
        artist: String(t.artist || '').replace(/\r?\n/g, ' ').trim(),
        title: String(t.title || '').replace(/\r?\n/g, ' ').trim(),
        album: String(t.album || '').trim(),
        pic: String(t.picUrl || t.pic || '').trim()
      };
    }, function (e) {
      done++;
      NM.lx.pushLog('warn', '取链失败 ' + (t.title || '') + '：' + ((e && e.message) || e));
      setStatus('正在取链（' + name + '）：' + done + '/' + list.length + ' …');
      return null;
    });
  }).then(function (r) {
    var lines = ['#EXTM3U'], n = 0;
    var dbN = null;
    try { dbN = nowInfoRead(); } catch (eNR2) { dbN = null; }
    if (!dbN || !dbN.items) dbN = { v: NOW_INFO_VER, now: null, items: {} };
    r.out.forEach(function (it) {
      if (!it) return;
      n++;
      lines.push('#EXTINF:' + Math.max(0, Math.round(Number(it.duration) || 0)) + ',' +
                 (it.artist ? it.artist + ' - ' : '') + it.title);
      lines.push(it.url);
      try {
        dbN.items[String(it.url).toLowerCase()] = {
          artist: it.artist, title: it.title, album: it.album, cover: it.pic,
          duration: Math.max(0, Math.round(Number(it.duration) || 0)), ts: Date.now()
        };
      } catch (eNI2) { }
    });
    try { nowInfoWrite(dbN); } catch (eNW2) { }
    if (!n) { setStatus('没有一首取链成功', true); return false; }
    if (!ensureM3uDir()) { setStatus('播放列表目录不可写：' + M3U_DIR, true); return false; }
    var m3u = M3U_DIR + '\\' + name.replace(/[\\/:*?"<>|]/g, '') + '.m3u8';
    try {
      if (utils.WriteTextFile(m3u, lines.join('\r\n') + '\r\n') === false) throw new Error('写入失败');
    } catch (eW) {
      setStatus('写播放列表文件失败：' + ((eW && eW.message) || eW), true);
      return false;
    }
    var idx;
    try {
      idx = plman.FindOrCreatePlaylist(name, true);
    } catch (e) {
      setStatus('创建播放列表失败：' + ((e && e.message) || e), true);
      return false;
    }
    /* 同「播放全部」口径：先清空，再按界面顺序把这次取到链的曲目重加 */
    try { plman.ClearPlaylist(idx); } catch (eC) { }
    try {
      plman.AddLocations(idx, [m3u], true);
    } catch (e) {
      setStatus('加入播放列表失败：' + ((e && e.message) || e), true);
      return false;
    }
    /* 列表刚推完：先把前 20 张封面挂上，其余进后台队列慢慢补 */
    setTimeout(function () {
      try {
        CVR_ATTACHED = Object.create(null);   /* 列表刚重建，handle 全是新的 */
        cvrWarmPlaylist(idx, 20);
      } catch (eW) {}
    }, 400);
    if (opts.autoplay) {
      setTimeout(function () {
        try { plman.ExecutePlaylistDefaultAction(idx, 0); } catch (e1) {
          try { fb.Play(); } catch (e2) { }
        }
        try { showPlayingPlaylist(); } catch (eRP3) { }
        setTimeout(function () { try { showPlayingPlaylist(); } catch (eRP4) { } }, 250);
        refreshBackground(false);
      }, 120);
    }
    setStatus((opts.autoplay ? '已推送并播放' : '已推送') + '「' + name + '」：' + n + '/' + list.length +
              ' 首取链成功' + (r.failed ? ('，' + r.failed + ' 首失败') : ''));
    return true;
  });
}

function headPlayAll() {
  if (!headButtonsReady()) {
    setStatus(trackTitle ? '正在加载，稍候' : '先在左侧选择榜单 / 条目', true);
    return;
  }
  var name = headPlaylistName();
  var list = tracks.slice();
  bridgeReadyThenPush(list, { playlistName: name, autoplay: true }, function () {
    pushViaM3u(list, { playlistName: name, autoplay: true });
  });
}

/* 面板加载 1s 后预热桥（没在跑就用系统 Node 拉起）；顺手迁移老的播放列表名 */
setTimeout(function () {
  try { migrateOldPlaylist(); } catch (eM) {}
  try {
    var tpl = plman.FindPlaylist(PLAYLIST_TRY);
    if (tpl >= 0) {
      var cut = playlistTrimOver(tpl, TRY_LIST_MAX);
      if (cut > 0) NM.lx.pushLog('info', '试听列表超上限，启动时清掉最旧 ' + cut + ' 首');
    }
  } catch (eC) {}
  bridgeEnsureStarted();
}, 1000);

/* 搜索页的「播放全部」：和内容标题行那颗同款样式 */
function drawSearchPlayAll(gr, pw) {
  var on = headButtonsReady();
  var hot = on && hoverOn(pw);
  gr.FillSolidRect(pw.x, pw.y, pw.w, pw.h, solidTint(C.btn, hot ? 84 : 52));
  gr.DrawRect(pw.x + 0.5, pw.y + 0.5, pw.w - 1, pw.h - 1, 1, A(C.line, hot ? 190 : 120));
  gr.GdiDrawText('播放全部', F.small, !on ? C.dim : (hot ? C.text : C.dim),
                 pw.x, pw.y, pw.w, pw.h, FLAG_CENTER);
}

function drawSearchBox(gr) {
  var r = L.search;
  var hot = hoverOn(r);
  var editing = !!editKind;
  // 静止态和标题栏同色（C.bg），中间没有线，融成一片；指上去 / 打字时才浮起一层
  gr.FillSolidRect(r.x, r.y, r.w, r.h,
                   (hot || editing) ? tint(C.panel2, surfA('search', BG_A.fieldHot))
                                    : tint(C.bg, surfA('search', BG_A.field)));

  if (L.hbtnSearch) drawSearchPlayAll(gr, L.hbtnSearch);

  if (editing) {
    var ph = tab === 1 ? '输入关键词，回车搜索'
                       : ('输入' + browseLabel() + '关键词，回车搜索');
    var tx = r.x + 12;
    var tw = Math.max(36, r.w - 94);
    if (editText) gr.GdiDrawText(editText, F.normal, C.text, tx, r.y, tw, r.h, FLAG_LEFT);
    else gr.GdiDrawText(ph, F.normal, C.dim, tx, r.y, tw, r.h, FLAG_LEFT);

    if (editBlinkOn) {
      var cx = tx + (editText ? textWidthOf(gr, editText.slice(0, editPos), F.normal) : 0);
      cx = Math.min(cx, r.x + r.w - 78);
      gr.FillSolidRect(cx, r.y + 7, 1, Math.max(6, r.h - 14), C.accent);
    }
    var subHot = hoverOn(r) && mouseX >= r.x + r.w - 76;
    gr.GdiDrawText('回车搜索', F.small, subHot ? C.text : C.accent, r.x + r.w - 74, r.y, 66, r.h, FLAG_RIGHT);
    return;
  }

  var kw = isBrowseTab() ? collKeyword : searchKeyword;
  var browsing = isBrowseTab();
  var prefix = browsing ? browseLabel() + '：' : '搜索：';
  var text;
  if (browsing && collMode === 'top') {
    text = kw ? (prefix + kw) : ('网易云 · ' + collTopName() + '　（点击输入' + browseLabel() + '关键词）');
  } else {
    text = kw ? (prefix + kw) : ('点击输入' + (browsing ? browseLabel() : '') + '关键词…');
  }
  gr.GdiDrawText(text, F.normal, kw ? C.text : C.dim,
                 r.x + 12, r.y, Math.max(40, r.w - 80), r.h, FLAG_LEFT);
  gr.GdiDrawText('搜索', F.small, hot ? C.accent : C.dim,
                 r.x + r.w - 60, r.y, 50, r.h, FLAG_RIGHT);
}

function drawButtons(gr, i) {
  var r = rowButtonRects(i);
  var isHover = hoverRow === i && hoverKind === 'track';
  var playHot = isHover && hoverBtn === 'play';
  var queueHot = isHover && hoverBtn === 'queue';
  var dlHot = isHover && hoverBtn === 'download';
  var compact = headCompact();

  if (r.play) {
    if (playHot) gr.FillSolidRect(r.play.x, r.play.y, r.play.w, r.play.h, tint(C.hover, BG_A.rowHot));
    if (compact) {
      gr.GdiDrawText(ROWBTN_GLYPH.play, F.mdl2, playHot ? C.accent : C.dim,
                     r.play.x, r.play.y, r.play.w, r.play.h, FLAG_CENTER);
    } else {
      gr.GdiDrawText('播放', F.tiny, playHot ? C.accent : C.dim,
                     r.play.x, r.play.y, r.play.w, r.play.h, FLAG_CENTER);
    }
  }

  if (r.queue) {
    if (queueHot) gr.FillSolidRect(r.queue.x, r.queue.y, r.queue.w, r.queue.h, tint(C.hover, BG_A.rowHot));
    if (compact) {
      gr.GdiDrawText(ROWBTN_GLYPH.queue, F.mdl2, queueHot ? C.accent : C.dim,
                     r.queue.x, r.queue.y, r.queue.w, r.queue.h, FLAG_CENTER);
    } else {
      gr.GdiDrawText('队列', F.tiny, queueHot ? C.accent : C.dim,
                     r.queue.x, r.queue.y, r.queue.w, r.queue.h, FLAG_CENTER);
    }
  }

  if (r.download) {
    if (dlHot) gr.FillSolidRect(r.download.x, r.download.y, r.download.w, r.download.h, tint(C.hover, BG_A.rowHot));
    if (compact) {
      gr.GdiDrawText(ROWBTN_GLYPH.download, F.mdl2, dlHot ? C.accent : C.dim,
                     r.download.x, r.download.y, r.download.w, r.download.h, FLAG_CENTER);
    } else {
      gr.GdiDrawText('下载', F.tiny, dlHot ? C.accent : C.dim,
                     r.download.x, r.download.y, r.download.w, r.download.h, FLAG_CENTER);
    }
  }
}

function drawCheckbox(gr, i, checked) {
  var r = checkRect(i);
  if (checked) {
    gr.FillSolidRect(r.x, r.y, r.w, r.h, C.accent);
    gr.DrawLine(r.x + 3, r.y + 6, r.x + 5, r.y + 9, 2, C.bg);
    gr.DrawLine(r.x + 5, r.y + 9, r.x + 9, r.y + 3, 2, C.bg);
  } else {
    gr.DrawRect(r.x + 0.5, r.y + 0.5, r.w - 1, r.h - 1, 1, A(C.dim, 150));
  }
}

function drawTrackList(gr) {
  syncMulti();
  var n = trackColCount();
  var vis = visTrackRows();
  var rh = rowH();
  var one = rowLines() === 1;
  var rows = trackRowCount();

  for (var row = trackScroll; row < rows && row < trackScroll + vis; row++) {
    var ry = L.track.y + (row - trackScroll) * rh;
    for (var c = 0; c < n; c++) {
      var i = row * n + c;
      if (i >= tracks.length) break;

      var cr = trackColRect(c);
      var cx = cr.x, cw = cr.w;
      var on = i === selected;
      var checked = !!multiSel[i];
      var hot = i === hoverRow && hoverKind === 'track';

      if (checked) gr.FillSolidRect(cx, ry, cw, rh, tint(C.accentDim, 170));
      else if (hot) gr.FillSolidRect(cx, ry, cw, rh, tint(C.hover, BG_A.rowHot));
      if (on) drawSelFrame(gr, cx + 2, ry, cw - 4, rh, C.accent);
      drawCheckbox(gr, i, checked);

      var t = tracks[i];
      var rowCompact = headCompact();
      var btnReserve = cw >= ROWBTN_THREE_W ? (rowCompact ? 98 : 178)
                     : (cw >= ROWBTN_TWO_W ? (rowCompact ? 68 : 132) : 34);
      var textW = Math.max(40, cw - btnReserve);
      var title = t.title || '(未知曲目)';
      var tx = cx + 26;

      if (one) {
        var tw = textWidth(gr, title, F.normal, FONT_BASE);
        tw = Math.min(tw + 6, Math.max(40, textW - 40));
        gr.GdiDrawText(title, F.normal, on ? C.accent : C.text,
                       tx, ry, tw, rh, FLAG_LEFT);
        var sub = subtitleOf(t);
        var sw = textW - tw - 10;
        if (sub && sw > 40) {
          gr.GdiDrawText(sub, F.small, C.dim, tx + tw + 10, ry, sw, rh, FLAG_LEFT);
        }
      } else {
        var lh1 = trackLineH1();
        gr.GdiDrawText(title, F.normal, on ? C.accent : C.text,
                       tx, ry + 2, textW, lh1, FLAG_LEFT);
        gr.GdiDrawText(subtitleOf(t), F.small, C.dim,
                       tx, ry + 2 + lh1, textW, trackLineH2(), FLAG_LEFT);
      }
      drawButtons(gr, i);

      if (n > 1 && c < n - 1) {
        gr.DrawLine(cx + cw - 1, ry, cx + cw - 1, ry + rh, 1, A(C.line, 90));
      }
    }
  }

  if (!tracks.length) {
    var msg;
    if (busy) msg = hotLoading ? '正在加载热门推荐…' : '正在加载…';
    else if (tab === 0) msg = '选择左侧榜单，双击歌曲播放';
    else if (tab === 1) msg = hotMode
      ? '热门推荐暂时没有内容，右键「热门推荐换一份榜」'
      : '点击上方搜索框，输入关键词';
    else msg = browseHint();
    gr.GdiDrawText(msg, F.normal, busy ? C.accent : C.dim,
                   L.track.x, L.track.y, L.track.w, L.track.h, FLAG_CENTER);
  }

  drawScrollbar(gr, 'track', L.track.x + L.track.w - 4, L.track.y, L.track.h,
                rows, vis, trackScroll);
}

function overlayHeadH(r) {
  if (overlay !== 'logs' && overlay !== 'probe') return 0;
  return Math.min(50, (r || L.overlay || { h: 0 }).h);
}

function overlayHeadRows() {
  return overlay === 'comments' ? 2 : 0;
}

function overlayTopY() {
  var r = L.overlay;
  if (!r) return 0;
  if (overlayHeadH(r) > 0) return r.y + 54;
  var rows = overlayHeadRows();
  return r.y + 10 + (rows ? rows * overlayLineH() + 6 : 0);
}

function overlayBottomY() {
  var r = L.overlay;
  if (!r) return 0;
  return r.y + r.h - 8;
}

var SCRIPT_BAR_MIN_W = 520;
var scriptHot = false;
var qBarHot = false;

function scriptRuntimes() {
  var out = [];
  try {
    var list = (NM.lx.state && NM.lx.state.runtimes) || [];
    for (var i = 0; i < list.length; i++) {
      var rt = list[i];
      if (!rt) continue;
      if (rt.status !== 'ok' && rt.status !== 'warn') continue;
      out.push(rt);
    }
  } catch (e) {}
  return out;
}

function scriptPrefId(source) {
  var v = '';
  try { v = String(getP('lx.script.' + (source || platform), '') || ''); } catch (e) { v = ''; }
  return v;
}

function scriptName(rt) {
  var n = String((rt && rt.name) || '');
  var v = String((rt && rt.version) || '');
  return v ? (n + ' ' + v) : n;
}

function scriptShort(source) {
  var id = scriptPrefId(source);
  if (!id) return '自动';
  var list = scriptRuntimes();
  for (var i = 0; i < list.length; i++) if (list[i].id === id) return String(list[i].name || id);
  return '已移除的脚本';
}

function qualityBarHot(x, y) {
  if (W < 440) return false;
  return inRect(qualityRect(), x, y);
}

function drawQualityBar(gr) {
  if (W < 440) return;
  var r = qualityRect();
  if (!r) return;
  var hot = qBarHot || hoverOn(r);
  if (hot) gr.FillSolidRect(r.x, r.y, r.w, r.h, tint(C.hover, BG_A.rowHot));
  gr.DrawRect(r.x + 0.5, r.y + 0.5, r.w - 1, r.h - 1, 1, A(C.line, hot ? 235 : 190));

  var col = hot ? C.accent : C.text;
  gr.GdiDrawText('音质 ' + qualityName(qualityAll), F.hdr, col,
                 r.x + 8, r.y, Math.max(20, r.w - 24), r.h, FLAG_LEFT);

  var ax = r.x + r.w - 14, ay = r.y + Math.round(r.h / 2) - 2;
  gr.DrawLine(ax, ay, ax + 4, ay + 4, 1, col);
  gr.DrawLine(ax + 8, ay, ax + 4, ay + 4, 1, col);
}

/* 下拉里那一行：名字 + 一句说明（太长的说法只有菜单里有） */
function qualityPickText(q) {
  var n = qualityName(q);
  var d = qualityHint(q);
  return d ? (n + ' · ' + d) : n;
}

/* forHidden = true 时改的是「隐藏第二排时音质」；选成跟全局同一档就等于跟随全局 */
function openQualityMenu(x, y, forHidden) {
  var cur = forHidden ? (qualityHidden || qualityAll) : qualityAll;
  var m = window.CreatePopupMenu();
  for (var i = 0; i < QUALITIES.length; i++) {
    var q = QUALITIES[i];
    var label = (q === 'auto')
      ? '自动（按脚本能力挑最高的）'
      : (qualityName(q) + (qualityHint(q) ? '　' + qualityHint(q) : ''));
    if (forHidden && q === qualityAll) label += '　← 跟全局一样';
    m.AppendMenuItem(MF_STRING | (q === cur ? MF_CHECKED : 0), 10 + i, label);
  }
  var sel = m.TrackPopupMenu(x, y);
  var idx = sel - 10;
  if (idx >= 0 && idx < QUALITIES.length) {
    if (forHidden) setQualityHidden(QUALITIES[idx]);
    else setQuality(QUALITIES[idx]);
    repaint();
  }
}

function scriptBarText() {
  return '音源：' + scriptShort(platform);
}

function scriptBarOn() {
  return W >= SCRIPT_BAR_MIN_W;
}

function scriptBarRect() {
  if (headCompact()) return null;
  if (!scriptBarOn()) return null;
  var x = bioRect().x + bioRect().w + HB_GAP;
  var minX = tabsEnd() + 8;
  if (x < minX) x = minX;
  var w = W - PAD - x;
  if (w < 88) return null;
  return { x: x, y: 8, w: w, h: hdRow1H() };
}

function scriptBarHot(x, y) {
  var r = scriptBarRect();
  return !!(r && inRect(r, x, y));
}

function drawScriptBar(gr) {
  var r = scriptBarRect();
  if (!r) return;

  var pin = scriptPrefId(platform);
  var hot = scriptHot || hoverOn(r);

  /* 背景透明：固定（pin）与悬停都只改描边和文字色 */
  if (hot && !pin) gr.FillSolidRect(r.x, r.y, r.w, r.h, tint(C.hover, BG_A.rowHot));

  gr.DrawRect(r.x + 0.5, r.y + 0.5, r.w - 1, r.h - 1, 1,
              A(C.line, pin ? 220 : (hot ? 235 : 190)));

  var col = pin ? C.accent : (hot ? C.text : C.dim);
  gr.GdiDrawText(scriptBarText(), F.hdr, col,
                 r.x + 8, r.y, Math.max(20, r.w - 24), r.h, FLAG_LEFT);

  var ax = r.x + r.w - 14, ay = r.y + Math.round(r.h / 2) - 2;
  gr.DrawLine(ax, ay, ax + 4, ay + 4, 1, col);
  gr.DrawLine(ax + 8, ay, ax + 4, ay + 4, 1, col);
}

function applyScript(id) {
  var label = id ? '' : '自动';
  if (id) {
    var list = scriptRuntimes();
    for (var i = 0; i < list.length; i++) if (list[i].id === id) label = scriptName(list[i]);
    if (!label) label = id;
  }
  setProp('lx.script.' + platform, id || '');
  if (NM.lx && typeof NM.lx.clearResolveCache === 'function') NM.lx.clearResolveCache();
  setStatus(platformName() + ' 音源脚本：' + (label || '自动（加载顺序）'));
  repaint();
}

function openScriptMenu(x, y) {
  var list = scriptRuntimes();
  var cur = scriptPrefId(platform);
  var m = window.CreatePopupMenu();
  var ids = {};
  var next = 100;

  m.AppendMenuItem(MF_STRING | (cur ? 0 : MF_CHECKED), 1, '自动（按脚本加载顺序）');
  m.AppendMenuSeparator();

  var sup = [], rest = [];
  for (var i = 0; i < list.length; i++) {
    var rt = list[i];
    if (rt.sources && rt.sources[platform]) sup.push(rt); else rest.push(rt);
  }

  function addGroup(arr, gray) {
    for (var k = 0; k < arr.length; k++) {
      var r = arr[k];
      var label = scriptName(r);
      if (gray) label += '（不支持' + platformName(platform) + '）';
      m.AppendMenuItem(MF_STRING | (gray ? MF_GRAYED : 0) | (!gray && r.id === cur ? MF_CHECKED : 0),
                       next, label);
      if (!gray) ids[next] = r.id;
      next++;
    }
  }
  addGroup(sup, false);
  if (rest.length) {
    if (sup.length) m.AppendMenuSeparator();
    addGroup(rest, true);
  }
  if (!list.length) m.AppendMenuItem(MF_GRAYED, 2, '还没有加载到音源脚本');

  m.AppendMenuSeparator();
  m.AppendMenuItem(MF_STRING, 3, '重新加载音源脚本');
  m.AppendMenuItem(MF_STRING, 4, '打开音源脚本目录…');

  var sel = m.TrackPopupMenu(x, y);
  if (!sel) return;
  if (sel === 1) { applyScript(''); return; }
  if (ids[sel]) { applyScript(ids[sel]); return; }
  if (sel === 3) { reloadSources('音源脚本已重新加载'); repaint(); return; }
  if (sel === 4) { openScriptDirAction(); return; }
}

function paintOverlayBg(gr, r) {
  var op = bgOverlayPct() / 100;
  /* 「不透明度」= 整个浮层的整体透明度：底图、遮罩、实色层三层都乘它。
     0% 时浮层完全透明（透出宿主壁纸），100% 时三层全部拉满 */
  if (overlayArtOn() && blitBackdropRect(gr, r.x, r.y, r.w, r.h, Math.round(255 * op))) {
    /* 有底图：整个浮层垫同一层遮罩，不再按标题 / 内容分开 */
    gr.FillSolidRect(r.x, r.y, r.w, r.h, overlayScrim(C.bg));
    return;
  }
  /* 纯色（或没底图）：整个浮层一层实色，颜色跟「浮层色调」染色，
     浓度由「浮层不透明度」统一控制 */
  gr.FillSolidRect(r.x, r.y, r.w, r.h, overlayFill(ovSolidColour(), 252));
}

function paintOverlayTail(gr, r, y, h) {
  if (h <= 0) return;
  var x = r.x + 1, w = r.w - 2;
  if (w <= 0) return;
  if (overlayArtOn() && blitBackdropRect(gr, x, y, w, h, Math.round(255 * bgOverlayPct() / 100))) {
    gr.FillSolidRect(x, y, w, h, overlayScrim(C.bg));
    return;
  }
  gr.FillSolidRect(x, y, w, h, overlayFill(ovSolidColour(), 252));
}

function drawBioPic(gr, g) {
  var p = g.pic;
  var iw = 0, ih = 0;
  if (bioPic) {
    try { iw = Number(bioPic.Width) || 0; ih = Number(bioPic.Height) || 0; } catch (e) { iw = 0; }
  }
  if (iw > 0 && ih > 0) {
    var s = Math.min(iw, ih);
    var sx = Math.round((iw - s) / 2), sy = Math.round((ih - s) / 2);
    var drawn = false;
    try { gr.DrawImage(bioPic, p.x, p.y, p.w, p.h, sx, sy, s, s, 0, 255); drawn = true; } catch (e) {}
    if (!drawn) {
      try { gr.GdiDrawBitmap(bioPic, p.x, p.y, p.w, p.h, sx, sy, s, s); drawn = true; } catch (e2) {}
    }
    if (drawn) return;
  }
  gr.FillSolidRect(p.x, p.y, p.w, p.h, tint(C.panel2, 150));
  gr.GdiDrawText(bioPicLoading ? '正在取歌手图片…' : (bioPicPath ? '图片读取失败' : '暂无歌手图片'),
                 F.small, C.dim, p.x, p.y, p.w, p.h, FLAG_CENTER);
}

function drawBioLeft(gr, g) {
  drawBioPic(gr, g);

  var head = !bioTracks.length
    ? (overlayLoading ? '热门歌曲 · 正在加载…' : '热门歌曲')
    : '热门歌曲 ' + bioShowCount() + ' / ' + (bioTotal || bioTracks.length);
  gr.GdiDrawText(head, F.small, C.dim, g.listX, g.listY, g.listW, BIO_LIST_HEAD, FLAG_LEFT);

  bioSongClamp(g);
  var vis = bioSongVis(g);
  var rowsTop = g.listY + BIO_LIST_HEAD;
  var rightW = 46;

  for (var i = bioSongScroll; i < bioShowCount() && i < bioSongScroll + vis; i++) {
    var t = bioTracks[i];
    if (!t) continue;
    var ry = rowsTop + (i - bioSongScroll) * BIO_ROW_H;
    var on = i === bioSongSel;
    if (on) drawSelFrame(gr, g.listX, ry, g.listW, BIO_ROW_H, C.accent);

    var num = (i + 1 < 10 ? '0' : '') + (i + 1);
    gr.GdiDrawText(num, F.small, on ? C.accent : C.dim, g.listX + 2, ry, 22, BIO_ROW_H, FLAG_RIGHT);
    gr.GdiDrawText(String(t.title || ''), F.normal, on ? C.accent : C.text,
                   g.listX + 28, ry, Math.max(24, g.listW - 30 - rightW), BIO_ROW_H, FLAG_LEFT);
    gr.GdiDrawText(durText(t.duration), F.small, C.dim,
                   g.listX + g.listW - rightW, ry, rightW - 4, BIO_ROW_H, FLAG_RIGHT);
  }

  if (!bioTracks.length && !overlayLoading) {
    gr.GdiDrawText('没有取到热门歌曲', F.small, C.dim, g.listX, rowsTop, g.listW, BIO_ROW_H, FLAG_LEFT);
  }

  var mr = bioMoreRect(g);
  if (mr) {
    var label = bioSongsBusy ? '正在取更多…'
      : (bioShowCount() < bioTracks.length
          ? '更多…（+' + Math.min(BIO_PAGE, bioTracks.length - bioShowCount()) + ' 首）'
          : '更多…（加载全部）');
    gr.GdiDrawText(label, F.small, bioMoreHot ? C.accent : C.dim, mr.x + 2, mr.y, mr.w, mr.h, FLAG_LEFT);
    var ul = Math.min(mr.w - 4, Math.round(estimateTextWidth(label, FONT_BASE)));
    gr.DrawLine(mr.x + 2, mr.y + mr.h - 3, mr.x + 2 + ul, mr.y + mr.h - 3, 1,
                bioMoreHot ? C.accent : A(C.line, 180));
  } else if (bioTracks.length && !bioHasMore()) {
    gr.GdiDrawText('已全部显示', F.small, C.dim,
                   g.listX, rowsTop + vis * BIO_ROW_H + 2, g.listW, BIO_MORE_H - 6, FLAG_LEFT);
  }

  drawScrollbar(gr, 'biosongs', g.listX + g.listW - 3, rowsTop, vis * BIO_ROW_H,
                bioShowCount(), vis, bioSongScroll);
}

/* 列窄（四档挤在一起）时用紧凑文案，省掉「可用」两个字也读得懂 */
function probeCellTextShort(c) {
  if (!c) return '—';
  if (c.st === 'wait') return '·';
  if (c.st === 'run') return '…';
  if (c.st === 'ok') return '√ ' + (c.ms / 1000).toFixed(1) + 's';
  if (c.st === 'fail') return '×';
  if (c.st === 'undecl') return '—';
  return '—';
}

function probeCellText(c) {
  if (!c) return '—';
  if (c.st === 'wait') return '·';
  if (c.st === 'run') return '…';
  if (c.st === 'ok') return '√ 可用 ' + (c.ms / 1000).toFixed(1) + 's';
  if (c.st === 'fail') return '× 失败';
  if (c.st === 'undecl') return '—';
  return '—';
}

/* 按估算宽度把文字截到放得下，末尾补省略号 */
function probeFitText(s, maxW) {
  s = String(s == null ? '' : s);
  if (btnTextNeed(s) <= maxW) return s;
  var t = s;
  while (t.length > 1 && btnTextNeed(t + '…') > maxW) t = t.slice(0, t.length - 1);
  return t + '…';
}

/* 检测表里的小勾选框：跟段控（seg）一个调子——淡accent底 + accent 边框 */
function drawProbeCheck(gr, r, on, hot) {
  if (!r) return;
  gr.FillSolidRect(r.x, r.y, r.w, r.h,
                   on ? A(C.accent, hot ? 78 : 58) : (hot ? tint(C.btnHot, 215) : tint(C.panel2, 200)));
  gr.DrawRect(r.x + 0.5, r.y + 0.5, r.w - 1, r.h - 1, 1,
              on ? A(C.accent, hot ? 255 : 225) : A(C.line, hot ? 240 : 185));
  if (!on) return;
  var x1 = r.x + 3, y1 = r.y + Math.round(r.h / 2);
  var x2 = r.x + Math.round(r.w * 0.42), y2 = r.y + r.h - 4;
  var x3 = r.x + r.w - 3.5, y3 = r.y + 4;
  gr.DrawLine(x1, y1, x2, y2, 2, C.accent);
  gr.DrawLine(x2, y2, x3, y3, 2, C.accent);
}

// 检测界面主体：浮层与设置右栏共用。o.clipTop / o.clipBot 限定可绘制范围。
function drawProbeBody(gr, g, o) {
  o = o || {};
  var cTop = o.clipTop == null ? -100000 : o.clipTop;
  var cBot = o.clipBot == null ? 100000 : o.clipBot;
  function vis(y, h) { return (y >= cTop - 2) && (y + h <= cBot + 2); }

  var pr = probePickRectOf(g);
  if (pr && vis(pr.y, pr.h)) {
    var ph = hoverOn(pr);
    gr.FillSolidRect(pr.x, pr.y, pr.w, pr.h, ph ? tint(C.btnHot, 220) : tint(C.panel2, 215));
    gr.DrawRect(pr.x + 0.5, pr.y + 0.5, pr.w - 1, pr.h - 1, 1,
                ph ? C.accent : A(C.line, 185));
    /* 并到按钮右边以后宽度有限：先去掉「检测音源：」前缀，再不行就省略号 */
    var avail = Math.max(20, pr.w - 28);
    var plab = '检测音源：' + probeScriptLabel();
    if (btnTextNeed(plab) > avail && btnTextNeed(probeScriptLabel()) <= avail) {
      plab = probeScriptLabel();
    }
    gr.GdiDrawText(probeFitText(plab, avail), F.small,
                   ph ? C.accent : C.text, pr.x + 8, pr.y,
                   avail, pr.h, FLAG_LEFT);
    var pax = pr.x + pr.w - 15, pay = pr.y + Math.round(pr.h / 2) - 2;
    var pac = ph ? C.accent : C.dim;
    gr.DrawLine(pax, pay, pax + 4, pay + 4, 1, pac);
    gr.DrawLine(pax + 8, pay, pax + 4, pay + 4, 1, pac);
  }

  var qi, qj, si, vi;

  if (vis(g.top, g.headRowH)) {
    gr.FillSolidRect(g.x0, g.top, g.tw, g.headRowH, tint(C.panel, 210));
    gr.GdiDrawText('音源', F.small, C.dim, g.x0 + 8, g.top, g.nameW - 10, g.headRowH, FLAG_LEFT);
    for (qi = 0; qi < PROBE_Q.length; qi++) {
      var hq = probeQHeadRect(g, qi);
      var qon = probeQOn(PROBE_Q[qi]);
      var qhot = hoverOn(hq.hit);
      var qcol = qon ? C.dim : A(C.dim, 140);
      var qbx = g.x0 + g.nameW + qi * g.colW;
      if (hq.twoLine) {
        /* 两行：勾选框居中在上，档位名（短写法）居中在下 */
        var qslab = PROBE_Q_SHORT[PROBE_Q[qi]] || PROBE_Q_LABEL[PROBE_Q[qi]] || PROBE_Q[qi];
        drawProbeCheck(gr, hq.box, qon, qhot);
        gr.GdiDrawText(qslab, F.small, qcol,
                       hq.label.x, hq.label.y, hq.label.w, hq.label.h, FLAG_CENTER);
      } else {
        /* 一行：按真实字宽重新居中（估算值只用来算点击区），文字框给足不吃省略号 */
        var qlab = probeHeadLabel(gr, g, qi);
        var qtw = textWidthOf(gr, qlab, F.small);
        var qgw = PROBE_CHECK + PROBE_CHECK_GAP + qtw;
        var qgx = qbx + Math.max(1, Math.round((g.colW - qgw) / 2));
        drawProbeCheck(gr, { x: qgx, y: hq.box.y, w: PROBE_CHECK, h: PROBE_CHECK }, qon, qhot);
        gr.GdiDrawText(qlab, F.small, qcol,
                       qgx + PROBE_CHECK + PROBE_CHECK_GAP, hq.label.y,
                       qtw + 6, hq.label.h, FLAG_LEFT);
      }
    }
  }

  var y = g.top + g.headRowH;
  for (si = 0; si < PROBE_SRC.length; si++) {
    if (vis(y, g.rowH)) {
      var p = PROBE_SRC[si];
      var pon = probePOn(p);
      var np = probePNameRect(g, si);
      var nhot = hoverOn(np.hit);
      if (si % 2 === 0) gr.FillSolidRect(g.x0, y, g.tw, g.rowH, tint(C.panel2, 90));
      drawProbeCheck(gr, np.box, pon, nhot);
      gr.GdiDrawText(probeName(p), F.small,
                     pon ? (nhot ? C.accent : C.text) : A(C.dim, 145),
                     np.label.x, np.label.y, np.label.w, np.label.h, FLAG_LEFT);
      for (qj = 0; qj < PROBE_Q.length; qj++) {
        var c = probeCell(p, PROBE_Q[qj]);
        var off = !pon || !probeQOn(PROBE_Q[qj]);
        var col = off ? A(C.dim, 120)
                : c.st === 'ok' ? C.accent
                : c.st === 'fail' ? C.err
                : A(C.dim, 175);
        gr.GdiDrawText(off ? '—' : (g.colW < 68 ? probeCellTextShort(c) : probeCellText(c)),
                       F.small, col,
                       g.x0 + g.nameW + qj * g.colW, y, g.colW, g.rowH, FLAG_CENTER);
      }
    }
    y += g.rowH;
  }

  for (si = 0; si <= PROBE_SRC.length; si++) {
    var ly = si === 0 ? g.top : g.top + g.headRowH + (si - 1) * g.rowH;
    if (ly >= cTop - 1 && ly <= cBot + 1) {
      gr.DrawLine(g.x0, ly, g.x0 + g.tw, ly, 1, A(C.line, si <= 1 ? 200 : 150));
    }
  }
  var vy0 = Math.max(g.top, cTop);
  var vy1 = Math.min(g.top + g.tableH, cBot);
  if (vy1 > vy0) {
    for (vi = 0; vi <= PROBE_Q.length; vi++) {
      var vx = g.x0 + g.nameW + vi * g.colW;
      gr.DrawLine(vx, vy0, vx, vy1, 1, A(C.line, 150));
    }
  }

  var lg = probeLegendLines();
  for (si = 0; si < lg.length; si++) {
    var lyy = g.legendY + si * PROBE_LEGEND_H;
    if (!vis(lyy, PROBE_LEGEND_H)) continue;
    gr.GdiDrawText(lg[si], F.tiny, A(C.dim, 225),
                   g.x0, lyy, g.w, PROBE_LEGEND_H, FLAG_LEFT);
  }
  var nl = probeNoteLines(g.w);
  for (si = 0; si < nl.length; si++) {
    var ny = g.legendY + g.legendH + 6 + si * PROBE_LEGEND_H;
    if (!vis(ny, PROBE_LEGEND_H)) continue;
    gr.GdiDrawText(nl[si].t, F.tiny, probeNote ? A(C.err, 225) : A(C.dim, 195),
                   g.x0, ny, g.w, PROBE_LEGEND_H, FLAG_LEFT);
  }

  var b = probeRunRectOf(g);
  if (b && vis(b.y, b.h)) {
    var bhot = hoverOn(b);
    gr.FillSolidRect(b.x, b.y, b.w, b.h, bhot ? tint(C.btnHot, 220) : tint(C.btn, 170));
    gr.DrawRect(b.x + 0.5, b.y + 0.5, b.w - 1, b.h - 1, 1, A(C.line, bhot ? 240 : 180));
    gr.GdiDrawText(probeBusy ? '检测中…' : (probeAt ? '重新检测' : '开始检测'), F.small,
                   probeBusy ? C.dim : (bhot ? C.accent : C.text),
                   b.x, b.y, b.w, b.h, FLAG_CENTER);
  }

  var sb = probeStopRectOf(g);
  if (sb && vis(sb.y, sb.h)) {
    var sOn = probeBusy && hoverOn(sb);
    gr.FillSolidRect(sb.x, sb.y, sb.w, sb.h,
                     sOn ? tint(C.btnHot, 220) : tint(C.btn, probeBusy ? 170 : 110));
    gr.DrawRect(sb.x + 0.5, sb.y + 0.5, sb.w - 1, sb.h - 1, 1,
                A(C.line, probeBusy ? 180 : 120));
    gr.GdiDrawText('停止检测', F.small,
                   !probeBusy ? A(C.dim, 165) : (sOn ? C.err : C.dim),
                   sb.x, sb.y, sb.w, sb.h, FLAG_CENTER);
  }

  var il = probeInfoLines(g.w);
  for (si = 0; si < il.length; si++) {
    var iy = g.infoY + si * PROBE_LEGEND_H;
    if (!vis(iy, PROBE_LEGEND_H)) continue;
    gr.GdiDrawText(il[si].t, F.tiny, probeBusy ? A(C.accent, 235) : A(C.dim, 235),
                   g.x0, iy, g.w, PROBE_LEGEND_H, FLAG_LEFT);
  }
}

function scopeLine() {
  var scope = probeScriptId() ? ('只测 ' + probeScriptLabel() + ' · ') : '';
  if (probeBusy) return scope + probeMsg;
  return probeAt ? (scope + probeClock(probeAt) + ' · ' + probeSummary()) : (scope + probeMsg);
}

function drawProbeOverlay(gr, r) {
  var g = probeGeom();
  if (!g) return;

  gr.GdiDrawText('音源音质检测', F.head, C.accent,
                 r.x + 14, r.y + 6, Math.max(40, r.w - 70), 24, FLAG_LEFT);
  gr.GdiDrawText(scopeLine(), F.small, C.dim, r.x + 14, r.y + 28,
                 Math.max(40, r.w - 60), 20, FLAG_LEFT);
  gr.DrawLine(r.x + 10, r.y + 50, r.x + r.w - 10, r.y + 50, 1, A(C.line, 220));

  drawProbeBody(gr, g, { clipTop: r.y + 50, clipBot: r.y + r.h - 6 });

  var cb = overlayCloseRect();
  if (cb) {
    var chot = hoverOn(cb);
    gr.GdiDrawText(IC_CLOSE, F.mdl2, chot ? C.err : C.dim, cb.x, cb.y, cb.w, cb.h, FLAG_CENTER);
  }
}

function drawOverlay(gr) {
  if (!overlay) return;
  var r = L.overlay;
  if (!r || r.h < 60) return;

  paintOverlayBg(gr, r);

  if (overlay === 'probe') {
    drawProbeOverlay(gr, r);
    return;
  }

  var headH = overlayHeadH(r);
  if (headH > 0) {
    gr.GdiDrawText(overlayName || '', F.head, C.accent,
                   r.x + 14, r.y + 6, Math.max(40, r.w - 70), 24, FLAG_LEFT);
    if (overlaySubject) {
      gr.GdiDrawText(overlaySubject, F.small, C.dim,
                     r.x + 14, r.y + 28, Math.max(40, r.w - 28), 20, FLAG_LEFT);
    }
    gr.DrawLine(r.x + 10, r.y + 50, r.x + r.w - 10, r.y + 50, 1, A(C.line, 220));
  }

  var top = overlayTopY();
  var bottom = overlayBottomY();
  var lineH = overlayLineH();

  var g = overlayTextGeom();
  var bio = g.bio || null;

  /* 简介浮层顶栏：首行左侧显示歌手名/来源，右侧为源切换与关闭按钮，正文从下一行起 */
  var bar = overlay === 'bio' ? bioIconBar() : null;
  if (bar) {
    gr.GdiDrawText(overlaySubject || overlayBioName || '', F.small, C.text,
                   bar.x, bar.y, Math.max(40, bar.w - 96), bar.h, FLAG_LEFT);
    top = bar.y + bar.h + 6;
  }

  var vis = Math.max(1, Math.floor((bottom - top) / lineH));

  if (overlayHeadRows() > 0) {
    var hy = r.y + 6;
    gr.GdiDrawText(overlayName || '', F.head, C.accent,
                   g.x0, hy, Math.max(40, g.colW - 20), lineH + 4, FLAG_LEFT);
    if (overlaySubject) {
      gr.GdiDrawText(overlaySubject, F.small, C.dim,
                     g.x0, hy + lineH, Math.max(40, g.colW - 10), lineH, FLAG_LEFT);
    }
  }

  if (bio && bio.split) {
    drawBioLeft(gr, bio);
    gr.DrawLine(bio.sepX, bio.top - 4, bio.sepX, bottom, 1, A(C.line, 170));
  }

  if (g.n > 1) {
    var sepX = Math.round(g.x0 + g.colW + g.gap / 2);
    gr.DrawLine(sepX, top - 4, sepX, bottom, 1, A(C.line, 170));
  }

  for (var c = 0; c < overlayCols.length; c++) {
    var lines = overlayCols[c];
    var cx = g.x0 + c * (g.colW + g.gap);
    for (var i = overlayScroll; i < lines.length && i < overlayScroll + vis; i++) {
      var ln = lines[i];
      if (!ln || !ln.t) continue;
      var col = ln.c === 'head' ? C.accent : (ln.c === 'err' ? C.err : (ln.c === 'dim' ? C.dim : C.text));
      var font = ln.c === 'head' ? F.small : F.normal;
      gr.GdiDrawText(ln.t, font, col,
                     cx, top + (i - overlayScroll) * lineH, g.colW, lineH, FLAG_LEFT);
    }
  }

  var over = bottom + vis * lineH;
  if (over > bottom) {
    paintOverlayTail(gr, r, bottom, Math.max(0, r.y + r.h - bottom - 1));
  }

  drawScrollbar(gr, 'overlay', r.x + r.w - 7, top, bottom - top, overlayRowCount(), vis, overlayScroll);

  var cb = overlayCloseRect();
  if (cb) {
    var chot = hoverOn(cb);
    gr.GdiDrawText(IC_CLOSE, F.mdl2, chot ? C.err : C.dim, cb.x, cb.y, cb.w, cb.h, FLAG_CENTER);
  }
  var sb = overlaySrcRect();
  if (sb) {
    var shot = hoverOn(sb);
    gr.GdiDrawText(overlaySrcIcon(), F.small, shot ? C.accent : C.dim, sb.x, sb.y, sb.w, sb.h, FLAG_CENTER);
  }
}

var setVer = 0;
var setLayoutCache = null;
var setLayoutKey = '';

function setProp(k, v) {
  try { setP(k, String(v)); } catch (e) {}
  setVer++;
  setLayoutCache = null;
  rowLinesCache = 0;
  rowGapCache = null;
  rightRowGapCache = null;
}

function openSettings() {
  if (editKind) endEdit();
  overlay = '';                    /* 浮层与设置互斥：开设置先关简介 / 评论 */
  setOpen = true;
  setScroll = 0;
  setDrag = '';
  setHot = '';
  repaint();
}

function closeSettings() {
  if (editKind) endEdit();
  setOpen = false;
  setDrag = '';
  setHot = '';
  repaint();
}

var setOpen = false;
var setScroll = 0;
var setDrag = '';
var setCat = 'look';
var setHot = '';

var SET_NAV_W = 70;      /* 左侧入口栏固定宽：缩放前 70px，绘制时乘 UI_S */
var SET_HEAD_H = 46;
var SET_SEC_H = 26;
var SET_ROW_SEG = 38;
var SET_ROW_SLIDER = 46;
var SET_ROW_SLIDER_IN = 42;
var SET_ROW_SWATCH = 46;
var SET_ROW_BTN = 32;
var SET_ROW_NOTE = 28;
var SET_ROW_TEXT = 40;
/* 设置页滚轮一格滚多远：约等于一行，滚起来跟手 */
var SET_WHEEL_STEP = 46;
var SET_CTL_X = 110;
var SET_CTL_MAX = 360;

function ctlWidth(w) {
  return Math.min(SET_CTL_MAX, Math.max(60, w - SET_CTL_X - 64));
}

function ctlBox(x, w) {
  return [x + SET_CTL_X, ctlWidth(w)];
}

var HUE_PRESETS = [
  { v: -1, name: '不染色' },
  { v: 210, name: '钢蓝' },
  { v: 265, name: '紫罗兰' },
  { v: 150, name: '松绿' },
  { v: 30, name: '暖棕' },
  { v: 330, name: '玫红' },
  { v: 185, name: '青' },
  { v: 45, name: '琥珀' }
];

var SET_CATS = [
  { id: 'look', name: '外观', hint: '缩放、字号、配色、曲目清单行数、第二排平台、隐藏时的音质。改完立刻生效。' },
  { id: 'bg', name: '背景', hint: '两段：背景效果（底图）、五个区块（标题栏 / 搜索栏 / 左侧栏 / 右侧栏 / 内容区的蒙版）。' },
  { id: 'ov', name: '浮层', hint: '设置 / 简介 / 评论三个浮层统一占左栏、搜索栏和内容区。遮罩、不透明度、背景来源（跟随主界面 / 纯色）、纯色时的色调，以及切歌时浮层是否自动跟随刷新。' },
  { id: 'src', name: '音源', hint: '播放方式（在线流播 / 边下边播 / 下完再播）、流播封面挂载、曲目信息广播（把歌手 / 歌名推给皮肤面板）、让 ESLyric 代搜歌词、缓存 / 音源目录、扩展名检测、播放音源、全局音质、在线音源网址。目录留空用默认。' },
  { id: 'tag', name: '标签', hint: '封面嵌入音频、同时写同名 jpg；苹果标签源（可选，逐字段勾选，含古典作品 / 乐章）。播放方式与流播封面推送在「音源」页。' },
  { id: 'probe', name: '检测', hint: '音源音质检测：各平台到底能出哪几档。左栏不用关，右栏勾平台 / 档位、选脚本、开始 / 停止检测。' },
  { id: 'maint', name: '维护', hint: '刷新列表 / 重载音源 / 导入音源 / 重嵌封面 / 清缓存 / 诊断日志 / 界面发布页地址。' }
];

function propStr(k, d) {
  var v = '';
  try { v = getP(k, d); } catch (e) { v = d; }
  return v == null ? String(d) : String(v);
}

function propOn(k, d) {
  return propStr(k, d) !== '0';
}

function catIndexOf(id) {
  for (var i = 0; i < SET_CATS.length; i++) if (SET_CATS[i].id === id) return i;
  return 0;
}

function shiftCat(step) {
  var i = clamp(catIndexOf(setCat) + step, 0, SET_CATS.length - 1);
  if (SET_CATS[i].id === setCat) return;
  setCat = SET_CATS[i].id;
  setScroll = 0;
  repaint();
}

function refreshBgFx(retheme) {
  if (retheme) applyTheme(true);
  buildBackdrop();
  repaint();
}

function setBgArt(on) {
  setProp('lx.bgArt', on ? '1' : '0');
  applyTheme(true);
  if (on) {
    bgArtKey = '';
    refreshBackground(true);
  } else {
    var a0 = bgArt;
    bgArt = null; bgArtKey = '';
    disposeObj(a0);
    dropBackdrop();
  }
  setStatus(on ? '已开启封面背景' : '已关闭封面背景（配色跟随 foobar2000）');
  repaint();
}

function refreshCurrentPage() {
  if (tab === 0) loadBoard();
  else if (tab === 1) { if (hotMode) loadHot(true); else openSearchAgain(); }
  else if (isBrowseTab() && collMode === 'top') loadRecommend(true);
  else if (isBrowseTab() && collIndex >= 0) loadCollTracks(collIndex);
  else if (isBrowseTab()) runBrowseSearch();
}

var LXBOX_RELEASE_URL = 'https://github.com/zjpm-commits/foobar-Lxbox-for-jsplitter';

function openReleasePage() {
  var ok = openUrlWithShell(LXBOX_RELEASE_URL);
  setStatus(ok ? '已打开发布页：' + LXBOX_RELEASE_URL
               : '打不开发布页，地址：' + LXBOX_RELEASE_URL, !ok);
  repaint();
}

// 设置页滑杆：value 取当前值，拖动时写属性再重绘；after 用来替换重绘动作
function setSlider(o) {
  return { kind: 'slider', inline: true, id: o.id, label: o.label,
           min: o.min === undefined ? 0 : o.min,
           max: o.max === undefined ? 100 : o.max,
           value: o.value(),
           fmt: o.fmt || function (v) { return v + '%'; },
           onSet: function (v) { setProp(o.key, v); if (o.after) o.after(); else repaint(); } };
}

// 设置页按分类拆开写，settingsSections() 只负责按顺序拼起来（同一分类可以有多段）
function settingsSections() {
  return [].concat(
    lookSections(),
    bgSections(),
    ovSections(),
    srcSections(),
    tagSections(),
    [{ cat: 'probe', title: '检测', rows: [] }],
    maintSections()
  );
}

// 外观：缩放、字号、配色、行数、第二排平台
function lookSections() {
  var secs = [
    { cat: 'look', title: '外观', rows: [
      { kind: 'seg', id: 'uiscale', label: '界面缩放', value: uiScaleProp(),
        options: [['auto', '自动'], ['100', '100%'], ['125', '125%'],
                  ['150', '150%'], ['200', '200%']],
        onPick: function (v) {
          setProp('lx.uiScale', v);
          applyUiScale();
          setStatus('界面缩放：' + Math.round(UI_S * 100) + '%（' +
                    (v === 'auto' ? '自动探测' : '手动指定') + '）');
        } },
      { kind: 'slider', inline: true, id: 'fontsize', label: '字体字号',
        min: FONT_MIN, max: FONT_MAX, value: FONT_BASE,
        fmt: function (v) { return v + ' px'; },
        onSet: function (v) {
          setProp('lx.fontSize', v);
          applyUiScale({ quiet: true });
          setStatus('字体字号：' + v + ' px');
        } },
      { kind: 'seg', id: 'fontsrc', label: '字体样式', value: fontSrcMode(),
        options: [['def', '默认'], ['dui', '跟随DUI'], ['custom', '自定义']],
        onPick: function (v) {
          if (v === 'custom') {
            /* 照搬 Eole theme_settings.tsSetFontMode：utils.FontPicker 弹系统字体对话框，
               取消时原样返回传入的 Font（引用相等），不改动当前档 */
            var fam = uiFontName();
            var def = null;
            try { def = gdi.Font(fam, fpx(FONT_BASE), 0); } catch (eFD) { def = null; }
            var picked = null;
            try { picked = utils.FontPicker(def); } catch (eFP) {
              setStatus('打开系统字体对话框失败', true);
              repaint();
              return;
            }
            if (!picked || picked === def) return;   /* 取消：保持原档不动 */
            var cand = '';
            try { cand = String(picked.Name || ''); } catch (eFP2) { cand = ''; }
            if (!cand) return;
            var ok = false;
            try { ok = utils.CheckFont(cand); } catch (eFP3) { ok = false; }
            if (!ok) {
              setStatus('系统里找不到字体「' + cand + '」，已放弃', true);
              repaint();
              return;
            }
            setProp('lx.fontCustom', cand);
            setProp('lx.fontSrc', 'custom');
            applyUiScale({ quiet: true });
            setStatus('字体样式：自定义「' + cand + '」');
          } else {
            setProp('lx.fontSrc', v);
            applyUiScale({ quiet: true });
            setStatus('字体样式：' + fontSrcName(v));
          }
        } },
      { kind: 'note', text: '默认 = 微软雅黑 UI（主题内置）；跟随 DUI = 用 foobar2000 界面字体；自定义 = 点了弹系统字体选择窗口。字号三态通用：默认 12 号，滑杆或 Ctrl + 滚轮可调。' },
      { kind: 'seg', id: 'theme', label: '配色', value: themeMode(),
        options: [['auto', '跟随系统'], ['dark', '深色'], ['light', '浅色']],
        onPick: function (v) {
          setProp('lx.theme', v);
          refreshBgFx(true);
          setStatus('配色：' + themeLabel(v));
        } },
      { kind: 'seg', id: 'fadebottom', label: '底部渐隐带',
        value: fadeBottom ? '1' : '0',
        options: [['1', '显示'], ['0', '隐藏']],
        onPick: function (v) {
          setProp('lx.fadeBottom', v === '1' ? 1 : 0);
          fadeBottom = (v === '1');
          setStatus(fadeBottom ? '底部渐隐带：开' : '底部渐隐带：关');
          repaint();
        } },
      { kind: 'note', text: '列表最后几行在底部状态条上方渐隐，深浅与 Eole 其它列表面板一致。' },
      { kind: 'seg', id: 'rowlines', label: '曲目清单', value: String(rowLines()),
        options: [['2', '双行'], ['1', '单行']],
        onPick: function (v) {
          if (String(rowLines()) !== String(v)) toggleRowLines();
          repaint();
        } },
      { kind: 'seg', id: 'hideplat', label: '第二排音源平台',
        value: hidePlatformRow ? '1' : '0',
        options: [['0', '显示'], ['1', '隐藏']],
        onPick: function (v) {
          setPlatformRowHidden(v === '1');
          repaint();
        } },
      { kind: 'note', text: function () {
          return hidePlatformRow
            ? '顶栏已收成一行，数据来自 ' + platformName(fixedPlatform) + '；想换一家点上面的「数据来自」。'
            : '隐藏后顶栏只剩一行（版本号 / 音源 / 音质一起收起），数据固定来自所选平台。';
        } },
      { kind: 'pick', id: 'qualityHidden', label: '隐藏时音质',
        disp: function () {
          if (!qualityHidden) return '跟随全局（' + qualityName(qualityAll) + '）';
          return qualityPickText(qualityHidden);
        },
        short: function () {
          return qualityHidden ? qualityName(qualityHidden)
                               : '跟随全局（' + qualityName(qualityAll) + '）';
        } },
      { kind: 'note', text: function () {
          return '只管「隐藏第二排平台」之后的播放：那时顶栏只剩一行、音质条收起，就按这里走，' +
                 '现在生效 ' + qualityName(quality) +
                 (qualityHidden ? '（单独设的）' : '（跟全局一致）') +
                 '。全局音质在「音源」页。';
        } },
      { kind: 'note', text: function () {
          var m = fontSrcMode();
          var src = fontSrcName(m);
          if (m === 'custom') src = customFontName() ? '自定义' : '回退跟随DUI';
          var manual = false;
          try { var nv = parseInt(getP('lx.fontSize', -1), 10); manual = nv >= FONT_MIN && nv <= FONT_MAX; } catch (eN) { manual = false; }
          return '当前字体：' + uiFontName() + '  ' + (manual ? FONT_BASE + ' 号（手动）' : FONT_DEF + ' 号（默认）') +
                 ' · 来源：' + src +
                 ' · 缩放 ' + Math.round(UI_S * 100) + '%（探测 ' + Math.round(UI_AUTO * 100) + '%）';
        } },
      { kind: 'note', text: '字号只动字（Ctrl + 滚轮可调）；整体放大调「界面缩放」。文字色跟 foobar2000 走。' },
      { kind: 'seg', id: 'mbtn', label: '鼠标中键', value: mbtnMode(),
        options: [['left', '弹左栏'], ['right', '弹右栏'], ['none', '都不弹'], ['off', '禁用']],
        onPick: function (v) {
          setProp('lx.mbtn', v);
          setStatus('鼠标中键：' + mbtnLabel(v));
          repaint();
        } },
      { kind: 'note', text: function () {
          var m = mbtnMode();
          if (m === 'off') {
            return '已禁用：中键完全不响应，事件原样放过去，留给别的面板' +
                   '（jsplaylist 那套列表也用了中键）。';
          }
          if (m === 'none') {
            return '中键会被面板吞掉，但什么也不做 —— 注意别的面板同样收不到。' +
                   '要和其它面板共存，选「禁用」。';
          }
          return '中键切换' + (m === 'right' ? '右侧播放列表栏' : '左侧栏') +
                 '的展开 / 收起；每一栏自己也有小箭头按钮。';
        } },
      { kind: 'note', text: function () {
          return '右侧播放列表栏显示 foobar2000 当前播放列表（序号 / 歌手 / 歌名 / 时长），' +
                 '单击选中、双击播放。窗口宽度小于 ' + RIGHT_MIN_W + ' 时自动隐藏。';
        } }
    ] },
    { cat: 'look', title: '标题栏空白区', rows: [
      { kind: 'seg', id: 'headRow1', label: '第一排（页签行）', value: headFeatOf(1),
        options: [['none', '留空'], ['spec', '频谱'], ['ctrl', '播放控制'],
                  ['dmk', '评论弹幕'], ['seek', '播放进度']],
        onPick: function (v) {
          setProp('lx.headRow1', v);
          applyHeadFeats();
          setStatus('标题栏第一排：' + headFeatName(v));
        } },
      { kind: 'seg', id: 'headRow2', label: '第二排（音源行）', value: headFeatOf(2),
        options: [['none', '留空'], ['spec', '频谱'], ['ctrl', '播放控制'],
                  ['dmk', '评论弹幕'], ['seek', '播放进度']],
        onPick: function (v) {
          setProp('lx.headRow2', v);
          applyHeadFeats();
          setStatus('标题栏第二排：' + headFeatName(v));
        } },
      { kind: 'note', text: function () {
          var t = '两排各自独立。「隐藏第二排平台」时只剩一排，第二排的设置自动失效；' +
                  '面板窄于该功能的最小宽度时那一排不画。频谱柱色跟随正在播放的封面，' +
                  '帧率 60（lx.specFps 可调 5-60）。' +
                  '原来的「单击定位」在：双击底部状态栏（左半定位左列表、右半定位右侧播放列表），' +
                  '右栏右键菜单里也有「定位播放曲目」。';
          if (headCompact()) t += '当前顶栏已收成一行，只有第一排设置生效。';
          return t;
        } }
    ] }
  ];

  // 隐藏第二排时，补一行「数据来自」放在那组开关后面
  if (hidePlatformRow) {
    var rows = secs[0].rows;
    var platRow = {
      kind: 'seg', id: 'fixedplat', label: '数据来自', value: fixedPlatform,
      options: platformChipOptions(),
      onPick: function (v) {
        setProp('lx.fixedPlatform', v);
        fixedPlatform = v;
        switchPlatform(v);
        setStatus('第二排已隐藏：各页数据来自 ' + platformName(v));
        repaint();
      }
    };
    var at = 0;
    for (var i = 0; i < rows.length; i++) if (rows[i].id === 'hideplat') { at = i + 1; break; }
    rows.splice(at, 0, platRow);
  }
  return secs;
}

// 背景三段：背景效果（底图）→ 五个区块（各自蒙版）→ 浮层（设置 / 简介 / 评论）
function bgSections() {
  var hue = bgHue();
  return [
    { cat: 'bg', title: '背景效果', rows: [
      { kind: 'seg', id: 'fwall', label: '全屏透明', value: lxFwOn() ? '1' : '0',
        options: [['1', '开'], ['0', '关']],
        onPick: function (v) {
          lxSetFwOn(v === '1');
          setStatus(v === '1' ? '已开启全屏透明（需 Eole主题 的[显示·全屏壁纸]同时打开）'
                              : '已关闭全屏透明');
        } },
      { kind: 'note', text: '[全屏透明即伪透明] 打开后与其他伪透明的主题界面搭配使用效果协调。' },
      { kind: 'seg', id: 'bgart', label: '封面背景', value: bgArtEnabled() ? '1' : '0',
        options: [['1', '开'], ['0', '关']],
        onPick: function (v) { setBgArt(v === '1'); } },
      { kind: 'note', text: '上面两项是总闸。下面六项调的是铺在整块面板底下的那张封面图——' +
                            '五个区块和浮层都盖在它上面，所以图一变，全局都跟着变。' },
      { kind: 'swatch', id: 'hue', label: '背景调色', value: hue,
        options: HUE_PRESETS,
        onPick: function (v) {
          setProp('lx.bgHue', v);
          refreshBgFx(true);
          setStatus('背景调色：' + hueName(v));
        } },
      setSlider({ id: 'veil', label: '背景遮罩', key: 'lx.bgVeil', value: bgVeil,
                  after: function () { queueBackdrop(90); } }),
      setSlider({ id: 'blur', label: '背景模糊', key: 'lx.bgBlur', value: bgBlur, max: 40,
                  fmt: function (v) { return v === 0 ? '不模糊' : v + ' px'; },
                  after: function () { queueBackdrop(90); } }),
      setSlider({ id: 'lum', label: '背景亮度', key: 'lx.bgLum', value: bgLum, min: 40, max: 160,
                  after: function () { queueBackdrop(90); } }),
      setSlider({ id: 'sat', label: '背景饱和度', key: 'lx.bgSat', value: bgSat,
                  after: function () { queueBackdrop(90); } })
    ] },

    { cat: 'bg', title: '五个区块（标题栏 / 搜索栏 / 左侧栏 / 右侧栏 / 内容区）', rows: [      { kind: 'note', text: '对应主界面的五块：最上面一条是标题栏，标题栏下面一条是搜索栏，' +
                            '左下那一列是左侧栏，右边那一列是右侧栏（播放列表 / 缓存），' +
                            '左右两栏中间那整片是内容区。五条各管自己那层蒙版，互不影响；' +
                            '最底下的状态栏（点一下看诊断日志那行）没有单独的滑杆，它和标题栏同色，' +
                            '跟着「标题栏透明度」一起变。' },
      setSlider({ id: 'clearhead', label: '标题栏透明度', key: 'lx.clearHead',
                  value: function () { return surfClear('head'); } }),
      setSlider({ id: 'clearsearch', label: '搜索栏透明度', key: 'lx.clearSearch',
                  value: function () { return surfClear('search'); } }),
      setSlider({ id: 'clearside', label: '左侧栏透明度', key: 'lx.clearSide',
                  value: function () { return surfClear('side'); } }),
      setSlider({ id: 'clearright', label: '右侧栏透明度', key: 'lx.clearRight',
                  value: function () { return surfClear('right'); } }),
      setSlider({ id: 'clear', label: '内容区透明度', key: 'lx.bgClear', value: bgClear }),
      setSlider({ id: 'tint', label: '内容区染色', key: 'lx.bgTint', value: bgTint, max: 30,
                  fmt: function (v) { return v === 0 ? '不染色' : v + '%'; } }),
      { kind: 'note', text: function () {
          return '五条同一套算法：0% = 原样，越大越透，100% = 这一层完全不盖（字、按钮、列表照旧，只没了底）。' +
                 '左右两栏各管各的，右栏收起成窄条时也照这条走；' +
                 '内容区只盖左右两栏之间那一块，和状态栏、前面四块都互不影响；染色也只掺内容区这一层。' +
                 (bgArtEnabled() ? '' : '（封面背景关着，五条和染色都看不出效果）');
        } }
    ] }
  ];
}

// 浮层：设置 / 简介 / 评论三个浮层，统一占左栏 + 搜索栏 + 内容区
function ovSections() {
  return [
    { cat: 'ov', title: '浮层（设置界面 / 简介界面 / 评论界面）', rows: [
      { kind: 'note', text: '三个浮层统一只占左栏、搜索栏和内容区，标题栏、右栏、状态栏露出来，' +
                            '浮层底下不再画列表（露出干净背景）。下面各项对三个浮层整体生效。' },
      setSlider({ id: 'ovscrim', label: '浮层遮罩', key: 'lx.bgOverlayScrim', value: bgOverlayScrimPct,
                  after: function () { queueBackdrop(90); },
                  fmt: function (v) { return v === 0 ? '透出底图' : v + '%'; } }),
      { kind: 'note', text: '浮层遮罩：浮层底下垫主界面那张虚化底图，这一项调上面盖多厚。' +
                            '越小越透出那张图，0% 就只剩字浮在图上；纯色模式下垫在实色层上。' },
      setSlider({ id: 'overlay', label: '浮层不透明度', key: 'lx.bgOverlay', value: bgOverlayPct,
                  after: function () { queueBackdrop(90); } }),
      { kind: 'note', text: '浮层不透明度：整个浮层的整体透明度——底图、遮罩、实色层三层统一乘它。' +
                            '0% 浮层完全透明（透出宿主壁纸 / 主界面），100% 全部拉满。' },
      { kind: 'seg', id: 'ovbgsrc', label: '浮层背景来源', value: ovBgSrc(),
        options: [['follow', '跟随主界面'], ['solid', '纯色']],
        onPick: function (v) {
          setProp('lx.ovBgSrc', v);
          queueBackdrop(90);
          setStatus('浮层背景来源：' + (v === 'follow' ? '跟随主界面（用主界面的虚化底图）' : '纯色（不垫图）'));
        } },
      { kind: 'note', text: '跟随主界面：垫图和主界面背景同一张（糊度跟着「背景模糊」走）；纯色：不垫图，只有实色层。' },
      { kind: 'swatch', id: 'ovhue', label: '浮层色调', value: ovHue(),
        options: HUE_PRESETS,
        onPick: function (v) {
          setProp('lx.ovHue', v);
          setStatus(ovBgSrc() === 'solid'
            ? '浮层色调：' + hueName(v) + '（纯色层已染色）'
            : '浮层色调：' + hueName(v) + '（背景来源是「跟随主界面」，切到「纯色」才生效）');
        } },
      { kind: 'note', text: '浮层色调：只染纯色模式的实色层，和「背景」里的「背景调色」互相独立；' +
                            '跟随主界面时不生效。' },
      { kind: 'seg', id: 'ovfollow', label: '浮层跟随切歌', value: ovFollowOn() ? '1' : '0',
        options: [['1', '开'], ['0', '关']],
        onPick: function (v) {
          setProp('lx.ovFollow', v === '1' ? 1 : 0);
          setStatus(v === '1' ? '浮层跟随切歌：开（评论每曲刷新，简介只在换歌手时刷新）'
                              : '浮层跟随切歌：关（切歌时浮层保持原内容）');
        } },
      { kind: 'note', text: '切歌时：评论浮层按曲目身份自动刷新；简介浮层只在歌手变化时刷新，' +
                            '同歌手换歌不重载。新曲没有可用信息时显示空状态。' }
    ] }
  ];
}

// 标签：封面嵌入音频 / 写同名 jpg，苹果标签源单独一组
function tagSections() {
  return [
    { cat: 'tag', title: '标签', rows: [
      { kind: 'seg', id: 'embed', label: '封面嵌入音频', value: propOn('lx.embedCover', 1) ? '1' : '0',
        options: [['1', '开'], ['0', '关']],
        onPick: function (v) {
          setProp('lx.embedCover', v);
          EMBED_COVER = embedCoverEnabled();
          setStatus(v === '1' ? '封面会写进 mp3 / flac 标签' : '封面只写同名 jpg，不写进音频');
          repaint();
        } },
      { kind: 'seg', id: 'push', label: '同时写同名 jpg', value: propOn('lx.pushCover', 0) ? '1' : '0',
        options: [['1', '开'], ['0', '关']],
        onPick: function (v) {
          setProp('lx.pushCover', v);
          PUSH_COVER = pushCoverEnabled();
          setStatus(v === '1' ? '缓存目录里额外放一份同名 jpg' : '不再写同名 jpg');
          repaint();
        } },
      { kind: 'note', text: '嵌入 / 写 jpg 都改缓存目录里的文件；同名同扩展名的音频已在缓存里时直接播，不再下载。' }
    ].concat(tagSourceRows()) }
  ];
}

// 维护：一排排按钮 + 说明
function maintSections() {
  return [
    { cat: 'maint', title: '维护', rows: [
      { kind: 'btns', items: [
        { id: 'refresh', label: '刷新列表' },
        { id: 'reload', label: '重载音源', close: true }
      ] },
      { kind: 'btns', items: [
        { id: 'import', label: '导入音源…', close: true },
        { id: 'reembed', label: '重嵌封面' }
      ] },
      { kind: 'btns', items: [
        { id: 'clearcache', label: '清空缓存' },
        { id: 'logs', label: '诊断 / 日志', close: true }
      ] },
      { kind: 'note', text: '提示：清空缓存只删音频与 index.json（mp3 / flac 两个目录一起清），评论 / 艺人资料保留。' },
      { kind: 'btn', id: 'clearhw', label: '清空搜索历史（关键词记录）' },
      { kind: 'btns', items: [
        { id: 'installNode', label: '安装 / 检测 Node…' }
      ] },
      { kind: 'text', id: 'nodePath', label: 'Node.js 路径',
        value: propStr('lx.nodePath', ''),
        disp: function () {
          var ov = nodePathOverride();
          if (ov) return utils.FileExists(ov) ? ov : (ov + '（文件不存在）');
          var auto = nodeAutoPath();
          return auto ? (auto + '（自动检测）') : '（自动检测，未找到）';
        },
        onCommit: function (t) {
          var v = String(t || '').trim();
          if (v && !utils.FileExists(v)) {
            setStatus('这个路径下没有 node.exe：' + v, true);
            return;
          }
          setProp('lx.nodePath', v);
          BRIDGE_INFO = null;
          NODE_AUTO_CACHE = { at: 0, path: '' };
          setStatus(v ? '已指定 Node：' + v + '（重启桥后生效）' : 'Node 路径已恢复自动检测');
          repaint();
        },
        resetId: 'defNodePath' },
      { kind: 'note', text: '提示：Node 用于在线桥。留空 = 自动检测（C:\\Program Files\\nodejs、' +
        'Program Files (x86)\\nodejs、%LOCALAPPDATA%\\Programs\\nodejs、PATH）。' +
        '「安装 / 检测 Node…」找不到时才静默安装 LTS，默认装到 C:\\Program Files\\nodejs。' },
      { kind: 'link', id: 'releasePage', label: 'Lxbox 界面发布页：', url: LXBOX_RELEASE_URL }
    ] }
  ];
}

// 音源：目录在前，播放音源 / 全局音质 / 在线网址挂在音源目录后面
function srcSections() {
  var secs = [
    { cat: 'src', title: '音源', rows: [
      { kind: 'seg', id: 'bioAuto', label: '后台预存取简介', value: bioAutoOn() ? '1' : '0',
        options: [['1', '开'], ['0', '关']],
        onPick: function (v) {
          setProp('lx.bioAuto', v);
          setStatus(v === '1' ? '已开启：切歌后后台补歌手简介/头像' : '已关闭后台预取');
          if (v === '1') scheduleBioPrefetch();
        } },
      { kind: 'text', id: 'cacheDir', label: '缓存目录[其他]',
        value: propStr('lx.cacheDir', ''),
        disp: function () { return cacheDir() || '（未确定）'; },
        onCommit: function (t) {
          setProp('lx.cacheDir', t);
          resetCachePaths();
          publishCacheDir();
          setStatus(t ? '缓存目录：' + t : '缓存目录已恢复默认');
          repaint();
        },
        resetId: 'defCacheDir' },
      { kind: 'text', id: 'cacheDirMp3', label: 'MP3 缓存目录',
        value: propStr('lx.cacheDirMp3', ''),
        disp: function () { return audioDir('mp3') || '（未确定）'; },
        onCommit: function (t) {
          setProp('lx.cacheDirMp3', t);
          resetCachePaths();
          setStatus(t ? 'MP3 缓存目录：' + t : 'MP3 缓存目录已恢复默认（' + (audioDir('mp3') || 'Lxbox\\mp3') + '）');
          repaint();
        },
        resetId: 'defCacheDirMp3' },
      { kind: 'text', id: 'cacheDirFlac', label: 'FLAC 缓存目录',
        value: propStr('lx.cacheDirFlac', ''),
        disp: function () { return audioDir('flac') || '（未确定）'; },
        onCommit: function (t) {
          setProp('lx.cacheDirFlac', t);
          resetCachePaths();
          setStatus(t ? 'FLAC 缓存目录：' + t : 'FLAC 缓存目录已恢复默认（' + (audioDir('flac') || 'Lxbox\\flac') + '）');
          repaint();
        },
        resetId: 'defCacheDirFlac' },
      { kind: 'seg', id: 'checkExt', label: '检测扩展名', value: checkExtOn() ? '1' : '0',
        options: [['1', '检测'], ['0', '不检测']],
        onPick: function (v) {
          setProp('lx.checkExt', v);
          setStatus(v === '1'
            ? '本地已有检测恢复：扩展名不同就算另一首，会重新取链缓存'
            : '不再检测扩展名：同名文件不管 .mp3 / .flac / .m4a，找到就直接播');
          repaint();
        } },
      { kind: 'note', text: function () {
          return checkExtOn()
            ? '本地已有检测：要「艺人 - 曲名」和扩展名都对上才算命中，扩展名不同会当成新歌重新下载。'
            : '不检测扩展名：缓存里只要有「艺人 - 曲名」这个文件名（.mp3 / .flac / .m4a… 都算），直接播它，不再取链下载。';
        } },
      { kind: 'seg', id: 'playmode', label: '播放方式', value: playMode(),
        options: [['stream', '在线流播'], ['hybrid', '边下边播'], ['cache', '下完再播']],
        onPick: function (v) {
          setProp('lx.playMode', v);
          setProp('lx.download', v === 'stream' ? 0 : 1);   // 旧属性跟着走，别处还在读
          setStatus('播放方式：' + playModeName(v) + '（' +
                    (v === 'stream' ? '不落盘、不写标签'
                     : (v === 'hybrid' ? '先响，后台攒缓存，下次播本地'
                                       : '缓存并写完标签再播')) + '）');
          repaint();
        } },
      { kind: 'note', text: function () {
          var m = playMode();
          if (m === 'stream') {
            return '在线流播：只播直链，不落盘，也就没有标签 / 封面（面板自己的封面照常显示）；' +
                   '音源直链过期或断网就播不了，Lxbox将 http 直链交给foobar自己播放，没有本地缓存。';
          }
          if (m === 'hybrid') {
            return '边下边播：点下去立刻响，同时后台落一份缓存并补标签，下次播这首直接走本地文件；' +
                   '后台那条下载是另开的连接，会多花一份流量，网络差时也不影响本次播放。';
          }
          return '下完再播：先把整首缓存到本地、写完标签和封面再播，起播慢几秒，' +
                 '换来断网能重播、播放列表里看到的就是整理好的曲目信息。';
        } },
      { kind: 'note', text: function () {
          return '流播封面自动挂载、曲目信息广播（皮肤/歌词共享歌手歌名）、ESLyric 代搜词：' +
                 '均默认开启并自动执行，不再提供设置项。';
        } },
      { kind: 'text', id: 'scriptDir', label: '音源目录',
        value: propStr('lx.scriptDir', ''),
        disp: function () {
          try { return sourcesDirFor() || '（自动探测）'; } catch (e) { return '（自动探测）'; }
        },
        onCommit: function (t) {
          setProp('lx.scriptDir', t);
          setStatus(t ? '音源目录：' + t : '音源目录已恢复自动探测');
          repaint();
        },
        resetId: 'defScriptDir' },
      { kind: 'btn', id: 'openScriptDir', label: '打开音源目录（资源管理器）…', close: true, ctl: true }
    ] }
  ];

  var playRow = {
    kind: 'pick', id: 'playScript', label: '播放音源',
    disp: function () {
      return scriptPrefId(platform) ? scriptShort(platform) : '自动（按加载顺序）';
    }
  };
  var onlineRow = {
    kind: 'text', id: 'onlineScriptUrl', label: '在线音源网址',
    value: propStr('lx.onlineScriptUrl', ''),
    disp: function () { return '（.js 直链）'; },
    onCommit: function (t) {
      t = String(t || '').trim();
      if (t && !/^https?:\/\//i.test(t)) {
        setStatus('在线音源网址必须以 http:// 或 https:// 开头', true);
        repaint();
        return;
      }
      setProp('lx.onlineScriptUrl', t);
      if (!t) {
        setStatus('已关闭在线音源自动更新');
        repaint();
        return;
      }
      setStatus('已保存在线音源网址，正在检查更新…');
      checkOnlineScript({ manual: true });
    },
    resetId: 'defOnlineScriptUrl'
  };
  var onlineNote = {
    kind: 'note',
    text: '启动时检查；有变化就下载到音源目录并重载。留空不检查，同名会覆盖。'
  };
  var dirNote = {
    kind: 'note',
    text: '目录留空 = 用默认：mp3 → <profile>\\Lxbox\\mp3，flac → <profile>\\Lxbox\\flac，' +
          '缓存 / 索引 / 封面 → <profile>\\Lxbox\\cache；音源目录自动探测。'
  };

  // 全局音质：所有播放默认按它走，顶栏音质条改的也是它
  // 九档没法一排铺开（控件区最宽 360，窄面板只有 60），所以用下拉，名字 + 说明都放得下
  var qualityRow = {
    kind: 'pick', id: 'quality', label: '全局音质',
    disp: function () { return qualityPickText(qualityAll); },
    short: function () { return qualityName(qualityAll); }
  };
  var qualityNote = {
    kind: 'note',
    text: function () {
      return '顶栏「音质」按钮改的就是这一档。' +
             (qualityHidden
               ? '隐藏第二排平台时会换成「外观」页里单独设的 ' + qualityName(qualityHidden) + '。'
               : '隐藏第二排平台时也用它（想单独设去「外观」页）。');
    }
  };

  // 播放音源 / 全局音质 / 在线音源网址属于「音源」页，挂在音源目录后面
  var srcRows = secs[0].rows;
  if (srcRows) {
    var atSrc = srcRows.length;
    for (var rj = 0; rj < srcRows.length; rj++) {
      if (srcRows[rj].id === 'scriptDir') { atSrc = rj + 1; break; }
    }
    srcRows.splice(atSrc, 0, playRow, qualityRow, qualityNote, onlineRow, onlineNote);
    srcRows.push(dirNote);
  }

  return secs;
}

var SET_PLAT_LABEL = { tx: '腾讯', wy: '网易', kw: '酷我', kg: '酷狗', mg: '咪咕' };
function platformChipOptions() {
  var order = (NM && NM.providers && NM.providers.order) || [];
  var meta = (NM && NM.providers && NM.providers.meta) || {};
  var out = [];
  for (var i = 0; i < order.length; i++) {
    var id = order[i];
    var m = meta[id] || {};
    out.push([id, SET_PLAT_LABEL[id] || m.short || m.name || id]);
  }
  return out;
}

function hueName(v) {
  for (var i = 0; i < HUE_PRESETS.length; i++) if (HUE_PRESETS[i].v === v) return HUE_PRESETS[i].name;
  return '自定义 ' + v + '°';
}

function noteLineH() {
  return Math.max(15, Math.round(FONT_BASE) + 4);
}

// 说明文字按可用宽度折行，行数决定这一行的高度
function noteLinesOf(row, w) {
  var t = (typeof row.text === 'function') ? row.text() : row.text;
  var raw = wrapNoteText(String(t == null ? '' : t), Math.max(60, (w || 320) - 6));
  var out = [];
  for (var i = 0; i < raw.length; i++) out.push({ t: raw[i], c: 'dim' });
  return out;
}

function rowHeightOf(row, w) {
  if (row.kind === 'slider') return row.inline ? SET_ROW_SLIDER_IN : SET_ROW_SLIDER;
  if (row.kind === 'swatch') return SET_ROW_SWATCH;
  if (row.kind === 'btn' || row.kind === 'btns') return SET_ROW_BTN;
  if (row.kind === 'text' || row.kind === 'pick') return SET_ROW_TEXT;
  if (row.kind === 'link') return SET_ROW_NOTE;
  if (row.kind === 'note') {
    return Math.max(SET_ROW_NOTE, noteLinesOf(row, w).length * noteLineH() + 2);
  }
  return SET_ROW_SEG;
}

function linkRowGeom(x, w, y, h) {
  return { x: x, y: y, w: Math.max(40, w - 4), h: h };
}

// 按钮文字大约要多宽（中文按一个字宽算，西文按 0.55）
function btnTextNeed(s) {
  var t = String(s == null ? '' : s);
  var em = FONT_BASE || 12;
  var w = 0;
  for (var i = 0; i < t.length; i++) {
    w += (t.charCodeAt(i) > 0x2E80) ? em : em * 0.55;
  }
  return w;
}

function rowHits(it) {
  var row = it.row, x = it.x, w = it.w, y = it.ay, h = it.h;
  var out = [];
  var i, n, gap, ow, oy;

  var box = ctlBox(x, w);
  var cx = box[0], cw = box[1];

  if (row.kind === 'seg') {
    n = row.options.length;
    gap = 6;
    ow = Math.floor((cw - gap * (n - 1)) / n);
    oy = y + Math.round((h - 26) / 2);
    for (i = 0; i < n; i++) {
      out.push({ k: 'opt', v: row.options[i][0],
                 rect: { x: cx + i * (ow + gap), y: oy, w: ow, h: 26 } });
    }
  } else if (row.kind === 'swatch') {
    n = row.options.length;
    var sg = 8;
    var sw = Math.max(14, Math.min(30, Math.floor((cw - sg * (n - 1)) / n)));
    var sy = y + Math.round((h - 20) / 2);
    for (i = 0; i < n; i++) {
      out.push({ k: 'opt', v: row.options[i].v,
                 rect: { x: cx + i * (sw + sg), y: sy, w: sw, h: 20 } });
    }
  } else if (row.kind === 'slider') {
    if (row.inline) {
      out.push({ k: 'slider', rect: { x: cx, y: y + 2, w: Math.max(30, cw - 58), h: h - 4 } });
    } else {
      out.push({ k: 'slider', rect: { x: x, y: y + 20, w: w, h: 24 } });
    }
  } else if (row.kind === 'text') {
    out.push({ k: 'edit', rect: { x: cx, y: y + 6, w: Math.max(40, cw - 66), h: h - 12 } });
    out.push({ k: 'btn', id: row.resetId, label: '默认',
               rect: { x: cx + Math.max(40, cw - 66) + 10, y: y + 6, w: 56, h: h - 12 } });
  } else if (row.kind === 'pick') {
    out.push({ k: 'pick', id: row.id,
               rect: { x: cx, y: y + 6, w: Math.max(40, cw), h: h - 12 } });
  } else if (row.kind === 'link') {
    out.push({ k: 'link', id: row.id, url: row.url, rect: linkRowGeom(x, w, y, h) });
  } else if (row.kind === 'btn' || row.kind === 'btns') {
    // 按钮框跟上面的控件区对齐（同样的 cx / cw）；实在放不下才铺整行，免得好几个字被切掉
    var rowBtns = (row.kind === 'btns') ? row.items : [row];
    var bgap = 8;
    var bn = rowBtns.length || 1;
    var need = 0;
    for (i = 0; i < bn; i++) {
      var nw = btnTextNeed(rowBtns[i].label) + 18;
      if (nw > need) need = nw;
    }
    var fitCtl = cw >= bn * need + bgap * (bn - 1);
    var bx0 = fitCtl ? cx : x;
    var bwid = Math.floor(((fitCtl ? cw : w) - bgap * (bn - 1)) / bn);
    for (i = 0; i < bn; i++) {
      out.push({ k: 'btn', id: rowBtns[i].id, close: rowBtns[i].close,
                 label: rowBtns[i].label,
                 rect: { x: bx0 + i * (bwid + bgap), y: y + 2, w: bwid, h: h - 4 } });
    }
  }
  return out;
}

function settingsCloseW() {
  var k = clamp((FONT_BASE || 12) / 12, 1, 1.4);
  return Math.round(76 * k);
}

function settingsResetRect() {
  if (!setOpen) return null;
  var O = settingsCard();
  return { x: Math.max(O.x + 60, O.x + O.w - 8 - settingsCloseW() - 10 - 96), y: O.y + 10, w: 96, h: 26 };
}

function settingsCloseRect() {
  if (!setOpen) return null;
  var O = settingsCard();
  var w = settingsCloseW();
  return { x: O.x + O.w - 8 - w, y: O.y + 10, w: w, h: 26 };
}

/* 设置浮层的卡片矩形：和简介 / 评论同一个 L.overlay（左栏 + 内容区） */
function settingsCard() {
  return (L && L.overlay) ? L.overlay : { x: 0, y: 0, w: W, h: H };
}

function settingsSig() {
  var O = settingsCard();
  return O.x + ',' + O.y + '|' + O.w + 'x' + O.h + '|' + setCat + '|' + setScroll + '|' + setVer +
         '|q' + quality + '|r' + rowLines() +
         '|hp' + (hidePlatformRow ? 1 : 0) +
         '|h1' + headFeatOf(1) + '|h2' + headFeatOf(2) +
         '|e' + (EMBED_COVER ? 1 : 0) + '|p' + (PUSH_COVER ? 1 : 0) +
         '|cx' + (checkExtOn() ? 1 : 0) +
         '|pb' + (probeBusy ? 'b' : '') + (probeAt || 0) +
         '|ps' + probeQTiers().join('.') + probePSrcs().join('.') +
         '|ap' + (appleOn() ? 1 : 0) + (appleAuto() ? 1 : 0) + (appleCoverOn() ? 1 : 0) +
         appleFields().join('.') +
         (appleJob ? ('j' + appleJob.done + '/' + appleJob.total + (appleJob.on ? 'r' : '')) : '');
}

function settingsLayout() {
  var key0 = settingsSig();
  if (setLayoutCache && setLayoutKey === key0) return setLayoutCache;

  var O = settingsCard();
  var wide = O.w >= 430;
  var padX = 16;
  var navW = wide ? Math.round(SET_NAV_W * UI_S) : 0;
  var catBarH = wide ? 0 : 32;

  var secs = settingsSections();
  var cur = [], i;
  for (i = 0; i < secs.length; i++) if (secs[i].cat === setCat) cur.push(secs[i]);
  if (!cur.length) { setCat = secs[0].cat; cur = [secs[0]]; }

  var availW = O.w - (padX + navW) - padX;
  var wantW = Math.min(900, Math.max(700, Math.round(availW * 0.66)));
  var contentW = Math.max(150, Math.min(wantW, Math.max(160, availW - 12)));
  /* 左对齐到左栏入口，不再在剩余宽度里居中 */
  var contentX = O.x + padX + navW + 8;
  var top = O.y + SET_HEAD_H + catBarH + 8;
  var bottom = Math.max(top + 20, O.y + O.h - 6);

  var items = [], y = 0, k, sec, row, rh;
  for (k = 0; k < cur.length; k++) {
    sec = cur[k];
    if (sec.title) {
      items.push({ kind: 'title', text: sec.title, h: SET_SEC_H, rel: y });
      y += SET_SEC_H;
    }
    if (sec.cat === 'probe') {
      // 检测页不再弹浮层：直接在右栏里排开检测界面
      var ph = probeBlocks(contentX, contentW, 0, true).h;
      items.push({ kind: 'probe', h: ph, rel: y });
      y += ph + 4;
      continue;
    }
    for (i = 0; i < sec.rows.length; i++) {
      row = sec.rows[i];
      rh = rowHeightOf(row, contentW);
      items.push({ kind: 'row', row: row, h: rh, rel: y });
      y += rh + 4;
    }
  }
  y += 6;

  var viewH = Math.max(10, bottom - top);
  var maxScroll = Math.max(0, y - viewH);
  setScroll = clamp(setScroll, 0, maxScroll);

  var out = {
    card: O,
    wide: wide, navW: navW, catBarH: catBarH, padX: padX,
    panel: O,
    contentX: contentX, contentW: contentW,
    top: top, bottom: bottom, maxScroll: maxScroll, contentH: y,
    items: [], navs: [], cats: []
  };

  if (wide) {
    var ny = O.y + SET_HEAD_H + 10;
    for (i = 0; i < SET_CATS.length; i++) {
      out.navs.push({ id: SET_CATS[i].id, name: SET_CATS[i].name,
                      rect: { x: O.x + 8, y: ny + i * 36, w: navW - 16, h: 32 } });
    }
  } else {
    var bw = Math.floor((O.w - padX * 2 - 6 * (SET_CATS.length - 1)) / SET_CATS.length);
    var by = O.y + SET_HEAD_H + 3;
    for (i = 0; i < SET_CATS.length; i++) {
      out.cats.push({ id: SET_CATS[i].id, name: SET_CATS[i].name,
                      rect: { x: O.x + padX + i * (bw + 6), y: by, w: bw, h: 26 } });
    }
  }

  for (i = 0; i < items.length; i++) {
    var it = items[i];
    it.x = contentX;
    it.w = contentW;
    it.ay = top + it.rel - setScroll;
    if (it.kind === 'row') it.hits = rowHits(it);
    out.items.push(it);
  }

  setLayoutCache = out;
  setLayoutKey = settingsSig();
  return out;
}

function drawSettings(gr) {
  if (!setOpen) return;
  var P = settingsLayout();
  var O = P.card || settingsCard();
  var i;

  paintOverlayBg(gr, O);                               // 和简介 / 评论浮层同一套底
  /* 卡片内部不再单独垫色：遮罩 / 不透明度对整张卡片统一生效 */

  gr.GdiDrawText('面板设置', F.head, C.accent, O.x + 16, O.y + 1, Math.max(60, O.w - 200), 24, FLAG_LEFT);
  gr.GdiDrawText('改动即时生效，并写进面板属性', F.tiny, C.dim, O.x + 17, O.y + 21, Math.max(60, O.w - 210), 24, FLAG_LEFT);

  var rb = settingsResetRect();
  var rhot = hoverOn(rb);
  gr.FillSolidRect(rb.x, rb.y, rb.w, rb.h, rhot ? tint(C.btnHot, 220) : tint(C.btn, 170));
  gr.DrawRect(rb.x + 0.5, rb.y + 0.5, rb.w - 1, rb.h - 1, 1, A(C.line, rhot ? 235 : 180));
  gr.GdiDrawText('恢复默认', F.small, rhot ? C.accent : C.dim, rb.x, rb.y, rb.w, rb.h, FLAG_CENTER);

  var cb = settingsCloseRect();
  var chot = hoverOn(cb);
  gr.FillSolidRect(cb.x, cb.y, cb.w, cb.h, chot ? A(C.err, 60) : tint(C.btn, 150));
  gr.DrawRect(cb.x + 0.5, cb.y + 0.5, cb.w - 1, cb.h - 1, 1, A(C.line, 190));
  gr.GdiDrawText('退出设置', F.small, chot ? C.err : C.dim, cb.x, cb.y, cb.w, cb.h, FLAG_CENTER);

  if (P.wide) {
    for (i = 0; i < P.navs.length; i++) {
      var nv = P.navs[i], nr = nv.rect;
      var non = nv.id === setCat;
      var nhot = hoverOn(nr);
      if (non) gr.FillSolidRect(nr.x, nr.y, nr.w, nr.h, A(C.accent, 38));
      else if (nhot) gr.FillSolidRect(nr.x, nr.y, nr.w, nr.h, tint(C.btnHot, 150));
      if (non) gr.FillSolidRect(nr.x, nr.y + 4, 3, nr.h - 8, C.accent);
      gr.GdiDrawText(nv.name, F.small, non ? C.accent : (nhot ? C.text : C.dim),
                     nr.x + 12, nr.y, nr.w - 16, nr.h, FLAG_LEFT);
    }
  } else {
    for (i = 0; i < P.cats.length; i++) {
      var cv = P.cats[i], cr = cv.rect;
      var con = cv.id === setCat;
      var chot2 = hoverOn(cr);
      gr.FillSolidRect(cr.x, cr.y, cr.w, cr.h,
                       con ? A(C.accent, 46) : (chot2 ? tint(C.btnHot, 190) : tint(C.btn, 150)));
      gr.DrawRect(cr.x + 0.5, cr.y + 0.5, cr.w - 1, cr.h - 1, 1, con ? A(C.accent, 220) : A(C.line, 170));
      gr.GdiDrawText(cv.name, F.small, con ? C.accent : (chot2 ? C.text : C.dim),
                     cr.x, cr.y, cr.w, cr.h, FLAG_CENTER);
    }
  }

  for (i = 0; i < P.items.length; i++) {
    var it = P.items[i];
    if (it.kind === 'probe') {
      drawProbePanel(gr, it, P);
      continue;
    }
    if (it.ay < P.top - 2 || it.ay + it.h > P.bottom + 2) continue;
    if (it.kind === 'title') {
      gr.GdiDrawText(it.text, F.small, C.accent, it.x, it.ay, it.w, it.h, FLAG_LEFT);
      continue;
    }
    drawSettingRow(gr, it);
  }

  if (P.maxScroll > 0) {
    drawScrollbar(gr, 'set', O.x + O.w - 9, P.top, P.bottom - P.top, P.contentH, P.bottom - P.top, setScroll);
  }
}

function drawProbePanel(gr, it, P) {
  var g = probeBlocks(it.x, it.w, it.ay, true);
  drawProbeBody(gr, g, { clipTop: P.top, clipBot: P.bottom });
}

function drawSettingRow(gr, it) {
  var row = it.row, x = it.x, w = it.w, y = it.ay, h = it.h;
  var i;

  if (row.kind === 'note') {
    var nl = noteLinesOf(row, w);
    var nlh = noteLineH();
    for (i = 0; i < nl.length; i++) {
      gr.GdiDrawText(nl[i].t, F.tiny, A(C.dim, 225),
                     x + 1, y + i * nlh, w - 2, nlh, FLAG_LEFT);
    }
    return;
  }

  if (row.kind === 'btn' || row.kind === 'btns') {
    for (i = 0; i < it.hits.length; i++) {
      var bb = it.hits[i], br = bb.rect;
      var bhot = hoverOn(br);
      gr.FillSolidRect(br.x, br.y, br.w, br.h, bhot ? tint(C.btnHot, 220) : tint(C.btn, 170));
      gr.DrawRect(br.x + 0.5, br.y + 0.5, br.w - 1, br.h - 1, 1, A(C.line, bhot ? 240 : 180));
      gr.GdiDrawText(bb.label, F.small, bhot ? C.accent : C.text, br.x, br.y, br.w, br.h, FLAG_CENTER);
    }
    return;
  }

  if (row.kind === 'link') {
    var lgr = linkRowGeom(x, w, y, h);
    var lkhot = hoverOn(lgr);
    var pre = String(row.label || '');
    var url = String(row.url || '');
    var preW = pre ? textWidthOf(gr, pre, F.small) : 0;
    var urlW = Math.min(textWidthOf(gr, url, F.small), Math.max(10, lgr.w - preW));

    if (pre) {
      gr.GdiDrawText(pre, F.small, lkhot ? C.text : C.dim,
                     lgr.x, lgr.y, lgr.w, lgr.h, FLAG_LEFT);
    }
    gr.GdiDrawText(url, F.small, C.accent,
                   lgr.x + preW, lgr.y, Math.max(10, lgr.w - preW), lgr.h, FLAG_LEFT);

    var uy = lgr.y + Math.round(lgr.h / 2) + Math.round(FONT_BASE * 0.45);
    gr.DrawLine(lgr.x + preW, uy, lgr.x + preW + urlW, uy, 1, A(C.accent, lkhot ? 255 : 175));
    return;
  }

  var swLh = Math.max(18, FONT_BASE + 6);
  var lh = row.kind === 'swatch' ? swLh : h;
  var ly = row.kind === 'swatch' ? (y + Math.round((h - swLh) / 2)) : y;
  gr.GdiDrawText(row.label, F.small, C.dim, x + 1, ly, SET_CTL_X - 12, lh, FLAG_LEFT);

  if (row.kind === 'pick') {
    var pb = ctlBox(x, w);
    var ph = Math.max(20, h - 12), py = y + 6;
    var pr = { x: pb[0], y: py, w: pb[1], h: ph };
    var phot = hoverOn(pr);
    gr.FillSolidRect(pr.x, pr.y, pr.w, pr.h, phot ? tint(C.btnHot, 220) : tint(C.panel2, 215));
    gr.DrawRect(pr.x + 0.5, pr.y + 0.5, pr.w - 1, pr.h - 1, 1,
                phot ? C.accent : A(C.line, 185));
    var pv = row.disp ? row.disp() : String(row.value || '');
    /* 窄面板放不下「名字 · 说明」时退回只显示名字（GDI 会直接省略号，很难看） */
    if (row.short && textWidthOf(gr, pv, F.small) > Math.max(20, pr.w - 30)) {
      pv = row.short();
    }
    var pac = phot ? C.accent : C.dim;
    gr.GdiDrawText(pv, F.small, C.text, pr.x + 8, pr.y,
                   Math.max(20, pr.w - 26), pr.h, FLAG_LEFT);
    var pax = pr.x + pr.w - 15, pay = pr.y + Math.round(pr.h / 2) - 2;
    gr.DrawLine(pax, pay, pax + 4, pay + 4, 1, pac);
    gr.DrawLine(pax + 8, pay, pax + 4, pay + 4, 1, pac);
    return;
  }

  if (row.kind === 'text') {
    var editing = (editKind === 'setting' && setEditRow === row);
    var tb = ctlBox(x, w);
    var eh = Math.max(20, h - 12), ey = y + 6;
    var ew = Math.max(40, tb[1] - 66);
    gr.FillSolidRect(tb[0], ey, ew, eh, editing ? tint(C.hover, 240) : tint(C.panel2, 215));
    gr.DrawRect(tb[0] + 0.5, ey + 0.5, ew - 1, eh - 1, 1, editing ? C.accent : A(C.line, 185));

    var shown = editing ? String(editText || '') : String(row.value || '');
    var empty = !shown;
    if (empty) shown = row.disp ? row.disp() : '（默认）';
    gr.GdiDrawText(shown, F.small, (empty && !editing) ? A(C.dim, 200) : C.text,
                   tb[0] + 6, ey, ew - 12, eh, FLAG_LEFT);

    if (editing && editBlinkOn) {
      var kx2 = textWidthOf(gr, String(editText || '').slice(0, editPos), F.small);
      var cx2 = tb[0] + 6 + Math.min(kx2, ew - 14);
      gr.FillSolidRect(cx2, ey + 4, 1, eh - 8, C.accent);
    }

    for (i = 0; i < it.hits.length; i++) {
      var tb = it.hits[i];
      if (tb.k !== 'btn') continue;
      var tr = tb.rect;
      var thot = hoverOn(tr);
      gr.FillSolidRect(tr.x, tr.y, tr.w, tr.h, thot ? tint(C.btnHot, 220) : tint(C.btn, 160));
      gr.DrawRect(tr.x + 0.5, tr.y + 0.5, tr.w - 1, tr.h - 1, 1, A(C.line, thot ? 235 : 175));
      gr.GdiDrawText(tb.label, F.small, thot ? C.accent : C.dim, tr.x, tr.y, tr.w, tr.h, FLAG_CENTER);
    }
    return;
  }

  if (row.kind === 'seg') {
    for (i = 0; i < it.hits.length; i++) {
      var seg = it.hits[i], sr = seg.rect;
      var on = String(seg.v) === String(row.value);
      var shot = hoverOn(sr);
      gr.FillSolidRect(sr.x, sr.y, sr.w, sr.h,
                       on ? A(C.accent, 56) : (shot ? tint(C.btnHot, 210) : tint(C.btn, 150)));
      gr.DrawRect(sr.x + 0.5, sr.y + 0.5, sr.w - 1, sr.h - 1, 1,
                  on ? A(C.accent, 225) : A(C.line, 175));
      gr.GdiDrawText(row.options[i][1], F.small,
                     on ? C.accent : (shot ? C.text : C.dim),
                     sr.x, sr.y, sr.w, sr.h, FLAG_CENTER);
    }
    return;
  }

  if (row.kind === 'swatch') {
    for (i = 0; i < it.hits.length; i++) {
      var sw = it.hits[i], wr = sw.rect;
      var son = sw.v === row.value;
      var col = sw.v < 0 ? (THEME === 'light' ? 0xF2F4F8 : 0x2A3444) : hueSwatch(sw.v);
      gr.FillSolidRect(wr.x, wr.y, wr.w, wr.h, A(col, son ? 255 : 200));
      gr.DrawRect(wr.x + 0.5, wr.y + 0.5, wr.w - 1, wr.h - 1, 1,
                  son ? C.accent : A(C.line, 190));
      if (sw.v < 0) {
        if (FONT_BASE <= 13) {
          gr.GdiDrawText('自', F.tiny, son ? C.accent : C.dim, wr.x, wr.y, wr.w, wr.h, FLAG_CENTER);
        } else {
          gr.FillSolidRect(wr.x + Math.round(wr.w / 2) - 3, wr.y + Math.round(wr.h / 2) - 3,
                           6, 6, A(C.bg, 235));
        }
      }
    }
    return;
  }

  if (row.kind === 'slider') {
    var valText = row.fmt ? row.fmt(row.value) : String(row.value);
    var t = (row.value - row.min) / Math.max(1, row.max - row.min);
    var tx, tw, by;

    if (row.inline) {
      var sb = ctlBox(x, w);
      tw = Math.max(30, sb[1] - 58);
      gr.GdiDrawText(valText, F.small, C.accent, sb[0] + tw + 10, y,
                     Math.max(24, sb[1] - tw - 10), h, FLAG_RIGHT);
      tx = sb[0];
      by = y + Math.round(h / 2) - 2;
    } else {
      gr.GdiDrawText(valText, F.small, C.accent, x + w - 92, y, 92, 18, FLAG_RIGHT);
      tx = x + 1;
      tw = w - 2;
      by = y + 30;
    }
    gr.FillSolidRect(tx, by, tw, 4, A(C.line, 210));
    gr.FillSolidRect(tx, by, Math.max(2, Math.round(tw * t)), 4, A(C.accent, 225));
    var kx = tx + Math.round(tw * t) - 5;
    gr.FillSolidRect(kx, by - 6, 10, 16, C.accent);
    return;
  }
}

function sliderValueAt(row, rect, mx) {
  var t = (mx - rect.x) / Math.max(1, rect.w);
  var v = row.min + (row.max - row.min) * clamp(t, 0, 1);
  return Math.round(v);
}

function settingsHit(x, y) {
  var cb = settingsCloseRect();
  if (cb && inRect(cb, x, y)) return { k: 'close' };
  var rb = settingsResetRect();
  if (rb && inRect(rb, x, y)) return { k: 'reset' };

  var P = settingsLayout();
  var i, j;

  for (i = 0; i < P.navs.length; i++) {
    if (inRect(P.navs[i].rect, x, y)) return { k: 'cat', v: P.navs[i].id };
  }
  for (i = 0; i < P.cats.length; i++) {
    if (inRect(P.cats[i].rect, x, y)) return { k: 'cat', v: P.cats[i].id };
  }

  for (i = 0; i < P.items.length; i++) {
    var it = P.items[i];
    if (it.kind === 'probe') {
      if (y < P.top - 2 || y > P.bottom + 2) break;
      var pg = probeBlocks(it.x, it.w, it.ay, true);
      var prr = probePickRectOf(pg);
      if (prr && inRect(prr, x, y)) return { k: 'probePick' };
      var srr = probeStopRectOf(pg);
      if (srr && probeBusy && inRect(srr, x, y)) return { k: 'probeStop' };
      var rrr = probeRunRectOf(pg);
      if (rrr && inRect(rrr, x, y)) return { k: 'probeRun' };
      for (var qk = 0; qk < PROBE_Q.length; qk++) {
        var qr = probeQHeadRect(pg, qk);
        if (inRect(qr.hit, x, y)) return { k: 'probeQT', v: PROBE_Q[qk] };
      }
      for (var pk = 0; pk < PROBE_SRC.length; pk++) {
        var pk2 = probePNameRect(pg, pk);
        if (inRect(pk2.hit, x, y)) return { k: 'probePT', v: PROBE_SRC[pk] };
      }
      break;
    }
    if (it.kind !== 'row' || !it.hits) continue;
    if (it.ay < P.top - 2 || it.ay + it.h > P.bottom + 2) continue;
    for (j = 0; j < it.hits.length; j++) {
      var hh = it.hits[j];
      if (inRect(hh.rect, x, y))
        return { k: hh.k, row: it.row, v: hh.v, rect: hh.rect, id: hh.id, close: hh.close };
    }
  }
  return { k: 'panel' };
}

function applySliderDrag(mx) {
  if (!setDrag) return;
  var P = settingsLayout();
  for (var i = 0; i < P.items.length; i++) {
    var it = P.items[i];
    if (it.kind !== 'row' || !it.hits || it.row.id !== setDrag) continue;
    for (var j = 0; j < it.hits.length; j++) {
      var hh = it.hits[j];
      if (hh.k !== 'slider') continue;
      var row = it.row;
      var v = sliderValueAt(row, hh.rect, mx);
      if (v === row.value) return;
      row.value = v;
      if (typeof row.onSet === 'function') row.onSet(v);
      repaint();
      return;
    }
  }
}

/* 设置页右侧那条滚动条：total > visible 时才可拖，判定区左右各放宽 8px */
function setScrollbarRect() {
  var g = sbGeom['set'];
  if (!g || g.total <= g.visible || g.h <= 0) return null;
  return { x: g.x - 8, y: g.y, w: 16, h: g.h };
}

function settingsMouseDown(x, y) {
  var sb = setScrollbarRect();
  if (sb && inRect(sb, x, y)) {
    var g = sbGeom['set'];
    var p = scrollbarParts(g);
    var onThumb = (y >= p.thumbY && y <= p.thumbY + p.thumbH);
    sbDrag = { id: 'set', grab: onThumb ? (y - p.thumbY) : Math.round(p.thumbH / 2) };
    scrollDragTo(y);
    repaint();
    return true;
  }

  var hit = settingsHit(x, y);
  if (hit.k === 'slider') {
    setDrag = hit.row.id;
    applySliderDrag(x);
    return true;
  }
  return true;
}

var BG_FX_SLIDERS = { veil: 1, blur: 1, lum: 1, sat: 1 };

function settingsMouseUp(x, y) {
  var dragged = setDrag;
  setDrag = '';
  sbDrag = null;
  if (dragged && BG_FX_SLIDERS[dragged]) flushBackdrop();

  var hit = settingsHit(x, y);
  if (hit.k === 'close') { closeSettings(); return; }
  if (hit.k === 'reset') { resetSettingCat(); return; }
  if (hit.k === 'cat') {
    if (hit.v !== setCat) { setCat = hit.v; setScroll = 0; }
    repaint();
    return;
  }
  if (hit.k === 'probePick') {
    openProbeScriptMenu(x, y);
    return;
  }
  if (hit.k === 'probeRun') {
    if (!probeBusy) probeStart();
    return;
  }
  if (hit.k === 'probeStop') {
    if (probeBusy) probeCancel();
    return;
  }
  if (hit.k === 'probeQT') { probeToggleQ(hit.v); return; }
  if (hit.k === 'probePT') { probeToggleP(hit.v); return; }
  if (hit.k === 'pick') {
    if (hit.id === 'playScript') openScriptMenu(x, y);
    else if (hit.id === 'appleFields') openAppleFieldMenu(x, y);
    else if (hit.id === 'quality') openQualityMenu(x, y, false);
    else if (hit.id === 'qualityHidden') openQualityMenu(x, y, true);
    return;
  }
  if (hit.k === 'edit') {
    if (hit.row && hit.row.kind === 'text') startSettingEdit(hit.row);
    return;
  }
  if (hit.k === 'opt' && typeof hit.row.onPick === 'function') {
    hit.row.onPick(hit.v);
    repaint();
    return;
  }
  if (hit.k === 'link') {
    closeSettings();
    openReleasePage();
    return;
  }
  if (hit.k === 'btn') {
    runSettingsButton(hit.id, hit.close);
    return;
  }
  if (hit.k === 'panel') {
    if (editKind === 'setting') commitEdit();
    return;
  }
}

function resetSettingCat() {
  var bg = false, ui = false;
  if (setCat === 'look') {
    setProp('lx.uiScale', 'auto');
    setProp('lx.fontSize', '');
    setProp('lx.fontScale', '');
    setProp('lx.fontColor', '');
    setProp('lx.theme', 'auto');
    setProp('lx.rowLines', '2');
    setProp('lx.rowGap', 0);
    setProp('lx.rightRowGap', 0);
    setQualityHidden('');            // 隐藏第二排时的音质回到「跟随全局」
    setProp('lx.headRow1', '');
    setProp('lx.headRow2', '');
    setProp('lx.specFps', 60);
    if (NM.lx && typeof NM.lx.clearResolveCache === 'function') NM.lx.clearResolveCache();
    ui = true;
  } else if (setCat === 'bg') {
    setProp('lx.bgArt', '1');
    setProp('lx.bgHue', -1);
    setProp('lx.bgVeil', 50);
    setProp('lx.bgBlur', 20);
    setProp('lx.bgLum', 100);
    setProp('lx.bgSat', 50);
    setProp('lx.bgClear', 0);
    setProp('lx.bgGlass', '');
    setProp('lx.bgTint', 0);
    setProp('lx.clearHead', 50);
    setProp('lx.clearSearch', 50);
    setProp('lx.clearSide', 50);
    setProp('lx.clearRight', 50);
    setProp('lx.bgOverlay', 90);
    setProp('lx.bgOverlayScrim', 80);
    setProp('lx.bgArtAlpha', '');
    bg = true;
  } else if (setCat === 'ov') {
    setProp('lx.bgOverlay', 90);
    setProp('lx.bgOverlayScrim', 80);
    setProp('lx.ovBgSrc', 'follow');
    setProp('lx.ovHue', -1);
    setProp('lx.ovFollow', 1);
    bg = true;
  } else if (setCat === 'src') {
    setProp('lx.cacheDir', '');
    setProp('lx.cacheDirMp3', '');
    setProp('lx.cacheDirFlac', '');
    setProp('lx.checkExt', 1);
    resetCachePaths();
    setProp('lx.scriptDir', '');
    setProp('lx.script.' + platform, '');
    setProp('lx.onlineScriptUrl', '');
    setProp('lx.playMode', 'stream');
    setProp('lx.download', 0);
    setQuality('320k');              // 全局音质
    if (NM.lx && typeof NM.lx.clearResolveCache === 'function') NM.lx.clearResolveCache();
  } else if (setCat === 'tag') {
    setProp('lx.embedCover', 1);
    setProp('lx.pushCover', 0);
    setProp('lx.streamAttach', 1);
    setProp('lx.streamCover', 1);
    setProp('lx.streamWake', 0);
    setProp('lx.appleTags', 0);
    setProp('lx.appleAuto', 0);
    setProp('lx.appleCover', 0);
    setProp('lx.appleFields', '');
    ATTACH_KEY = '';
    NOWPLAY_KEY = '';
    EMBED_COVER = embedCoverEnabled();
    PUSH_COVER = pushCoverEnabled();
  } else if (setCat === 'probe') {
    setProp('lx.probeQ', '');
    setProp('lx.probeSrc', '');
    setProbeScript('');
  }
  setStatus('已恢复「' + SET_CATS[catIndexOf(setCat)].name + '」的默认值');
  applyTheme(true);
  applyHeadFeats();          /* 标题栏功能复位后对齐定时器 / 重绘 */
  if (bg) { bgArtKey = ''; refreshBackground(true); }
  if (ui) { applyUiScale(); return; }
  buildBackdrop();
  repaint();
}

function runSettingsButton(id, close) {
  if (close) closeSettings();
  if (id === 'refresh') refreshCurrentPage();
  else if (id === 'reload') reloadSources();
  else if (id === 'import') importSourceScript();
  else if (id === 'reembed') reembedCurrentCover();
  else if (id === 'clearcache') clearCache();
  else if (id === 'logs') openDiagnostics();
  else if (id === 'openScriptDir') openScriptDirAction();
  else if (id === 'openNowPlay') openNowPlayDir();
  else if (id === 'eslreqNow') eslRequestNow();
  else if (id === 'lxcastNow') lxBroadcastNow();
  else if (id === 'appleNow') { appleTagCurrent(); }
  else if (id === 'appleSel') { appleTagBatch(true); }
  else if (id === 'appleBatch') { appleTagBatch(false); }
  else if (id === 'appleStop') {
    if (appleJob && appleJob.on) { appleJob.on = false; setStatus('已停止补标签'); }
    else setStatus('现在没有在补标签');
  }
  else if (id === 'appleClear') {
    if (APPLE && typeof APPLE.clearCache === 'function') APPLE.clearCache();
    txMetaCache = Object.create(null);
    setStatus('苹果 / 腾讯的匹配缓存已清空');
  }
  else if (id === 'defCacheDir') {
    setProp('lx.cacheDir', '');
    resetCachePaths();
    setStatus('缓存目录已恢复默认');
  }
  else if (id === 'defCacheDirMp3') {
    setProp('lx.cacheDirMp3', '');
    resetCachePaths();
    setStatus('MP3 缓存目录已恢复默认');
  }
  else if (id === 'defCacheDirFlac') {
    setProp('lx.cacheDirFlac', '');
    resetCachePaths();
    setStatus('FLAC 缓存目录已恢复默认');
  }
  else if (id === 'defScriptDir') { setProp('lx.scriptDir', ''); setStatus('音源目录已恢复自动探测'); }
  else if (id === 'defOnlineScriptUrl') {
    setProp('lx.onlineScriptUrl', '');
    setStatus('已关闭在线音源自动更新');
    repaint();
  }
  else if (id === 'clearhw') {
    setProp('lx.keyword', '');
    setProp('lx.collKeyword.playlist', '');
    setProp('lx.collKeyword.podcast', '');
    setProp('lx.collKeyword.artist', '');
    searchKeyword = '';
    collKeyword = '';
    collKeywordMem = {};
    setStatus('已清空搜索历史');
  }
  else if (id === 'installNode') { installNodeAction(); }
  else if (id === 'defNodePath') {
    setProp('lx.nodePath', '');
    BRIDGE_INFO = null;
    NODE_AUTO_CACHE = { at: 0, path: '' };
    setStatus('Node 路径已恢复自动检测');
  }
  repaint();
}

/* 底部渐隐带：从列表往下面到面板最底，状态栏那 24px 也一起渐隐，
   免得在状态栏上沿留一条硬边。参数与 Eole 的 WSHfilter /
   WSHsmoothplaylistmanager / WSHlibrary_tree 一致：
   深色 黑 70、高 50；浅色 黑 10、高 30。 */
function drawBottomFade(gr) {
  if (!fadeBottom) return;
  var bottom = H;
  if (bottom <= 0) return;
  var h = (THEME === 'light') ? 30 : 50;
  if (h > bottom) h = bottom;
  if (h < 4) return;
  var a = (THEME === 'light') ? 10 : 70;
  try {
    gr.FillGradRect(0, bottom - h, W, h, 90, A(0x000000, 0), A(0x000000, a), 1);
  } catch (e) {}
}

function drawFooter(gr) {
  var y = H - FOOT_H;
  // 和标题栏同色：同一个表达式，拖动「标题栏透明度」时两处一起变
  gr.FillSolidRect(0, y, W, FOOT_H, tint(C.bg, surfA('head', BG_A.header)));

  var isErr = statusIsError;

  var col = busy ? C.accent : C.dim;
  if (isErr) col = C.err;
  else if (footHot) col = C.text;
  gr.GdiDrawText(status, F.small, col, PAD, y, Math.max(40, W - 240), FOOT_H, FLAG_LEFT);

  var src = sourceCount();
  var pin = scriptPrefId(platform);
  var hint = (NM.lx.state.loading ? '音源加载中'
    : (pin ? ('音源：' + scriptShort(platform)) : ('音源 ' + src))) + ' · 双击播放';
  var mc = multiCount();
  if (mc) hint = '已勾选 ' + mc + ' 首 · 右键批量加入播放列表';
  if (isErr) hint = '点此看原因 ›';
  var hintCol = isErr ? C.err : (mc ? C.accent : C.dim);
  if (footHot && !isErr) hintCol = C.text;
  gr.GdiDrawText(hint, F.small, hintCol, W - 230, y, 220, FOOT_H, FLAG_RIGHT);
}

var WATCH_BOOTED = false;
function on_paint(gr) {
  if (W <= 0 || H <= 0) return;

  /* 面板重载后做一次播放状态检查（只做一次） */
  if (!WATCH_BOOTED) {    WATCH_BOOTED = true;
    try { if (fb.IsPlaying && !fb.IsPaused) ensureProgressTimer(); } catch (ePT0) { }
  }

  gr = scaledGraphics(gr);

  gr.SetTextRenderingHint(5);
  gr.SetSmoothingMode(4);
  drawBackdrop(gr);

  beginFrame();

  drawHeader(gr);

  /* 浮层（设置 / 简介 / 评论）打开时：左栏、搜索栏、内容区不画，
     露出干净背景给浮层垫底；标题栏、右栏、状态栏照常。 */
  var uiHidden = !!(setOpen || overlay);

  if (!uiHidden) paintContentVeil(gr);

  if (uiHidden) {
    /* 只留标题栏 / 右栏 / 状态栏，其余区域交给浮层 */
  } else if (tab === 0) {
    drawBoardList(gr);
    drawTrackHeader(gr);
    drawTrackList(gr);
  } else if (isBrowseTab()) {
    drawSearchBox(gr);
    drawCollList(gr);
    drawTrackHeader(gr);
    drawTrackList(gr);
  } else {
    drawSearchBox(gr);
    drawTrackHeader(gr);
    drawTrackList(gr);
  }

  drawRightPanel(gr);
  drawFooter(gr);
  /* 画在状态栏之后，才能把状态栏一起盖进渐变里 */
  drawBottomFade(gr);

  /* 设置面板和简介 / 评论一样画在主界面之上：占左栏 + 搜索栏 + 内容区 */
  if (setOpen) { drawSettings(gr); return; }
  if (overlay) {
    rebuildOverlayLines(false);
    drawOverlay(gr);
  }
}
function setCursorHand(on) {
  if (on === cursorHand) return;
  cursorHand = on;
  try { window.SetCursor(on ? 32649 : 32512); } catch (e) {}
}

function syncPanelSize() {
  var pw = Number(window.Width) || 0;
  var ph = Number(window.Height) || 0;
  if (!(pw > 0)) pw = 600;
  if (!(ph > 0)) ph = 400;
  W = Math.max(1, Math.ceil(pw / UI_S));
  H = Math.max(1, Math.ceil(ph / UI_S));
}

function on_size() {
  var changed = refreshUiScale();
  syncPanelSize();
  computeLayout();
  clampScroll();
  if (overlay) rebuildOverlayLines(true);
  buildBackdrop();
  sbGeom = {};
  sbDrag = null;
  if (changed) logUiScale();
  repaint();
}

// 接收 Eole 宿主和其它面板广播的跨面板消息。
// 全屏壁纸相关三条消息都要响应：宿主铺图 / 换图后重绘一次，把新像素透出来。
// 注意 Cfg 那条不能漏 —— TitleBar 点开关时先发 Cfg、宿主随后才发 Repaint，
// 只监听后两者的话，切歌换图那一瞬间本面板会残留上一张壁纸的像素。
function on_notify_data(name, info) {
  /* 别的面板点了播放列表里的洛雪直链项：反查曲目，重新取链播放。
     Eole 的列表面板会发这条，收到就回 ack，它那边就不再让 fb2k 自己播。 */
  if (name === 'lx_play_url') {
    var uu = (info && (info.url || info.path)) || (typeof info === 'string' ? info : '');
    var tr = uu ? lxUrlMapGet(uu) : null;
    try { window.NotifyOthers('lx_play_ack', { url: uu, ok: !!tr }); } catch (eAck) { }
    if (tr) {
      NM.lx.pushLog('info', '播放列表死链 → 重新取链：' + (tr.artist ? tr.artist + ' - ' : '') + (tr.title || ''));
      setStatus('重新取链：' + (tr.title || '') + ' …');
      playTrack(tr, false, {});
    } else {
      NM.lx.pushLog('warn', '播放列表死链，且没有对应曲目记录：' + String(uu).slice(0, 80));
      setStatus('这一项没有曲目记录，只能从面板重新搜一次', true);
    }
    return;
  }
  /* 别的面板刚加载完，问一句「现在在放什么」——重发一遍就行 */
  if (name === 'lx_cache_dir_request') {
    var cacheNow = Date.now();
    if (cacheNow - LX_CACHE_REQ_LAST < 2000) return;
    LX_CACHE_REQ_LAST = cacheNow;
    publishCacheDir();
    return;
  }
  if (name === 'lx_now_request') {
    /* 皮肤里有六七个面板都会在启动时问一次，回一次就够 */
    var lxNow = Date.now();
    if (lxNow - LX_REQ_LAST < 2000) return;
    LX_REQ_LAST = lxNow;
    try { NOW_INFO_KEY = ''; lxPublishNow(0); } catch (eRR) {}
    return;
  }
  if (name === 'fw_theme_dark' || name === 'bio_dark_theme') {
    var m = (info === true || Number(info) === 1) ? 'dark' : 'light';
    if (eoleTheme !== m) {
      eoleTheme = m;
      applyTheme(true);
      buildBackdrop();
      repaint();
    }
    return;
  }
  if (name === 'fullscreenWallpaper' ||
      name === 'fullscreenWallpaperCfg' ||
      name === 'fullscreenWallpaperRepaint') {
    setLayoutCache = null;
    repaint();
    return;
  }
}

function logUiScale() {
  try {
    console.log('[LX-UI] 界面缩放 ' + Math.round(UI_S * 100) + '%' +
                '（自动探测 ' + Math.round(UI_AUTO * 100) + '%' +
                '），统一字号 ' + FONT_BASE + 'px' +
                '，面板 ' + W + '×' + H + ' 逻辑像素');
  } catch (e) {}
}

function applyUiScale(opts) {
  opts = opts || {};
  if (!refreshUiScale()) initTheme();
  var w0 = W, h0 = H;
  syncPanelSize();
  computeLayout();
  clampScroll();
  if (overlay) rebuildOverlayLines(true);
  sbGeom = {};
  if (!opts.quiet) logUiScale();
  if (W !== w0 || H !== h0) buildBackdrop();
  repaint();
}

function selectTab(i) {
  i = clampTab(i);
  if (i === tab) return;
  if (editKind) endEdit();
  tab = i;
  try { setP('lx.tab', tab); } catch (e) {}
  trackScroll = 0;
  boardScroll = 0;
  collScroll = 0;
  selected = -1;
  tracks = [];
  trackTitle = '';
  computeLayout();
  clampScroll();

  if (tab === 0) {
    if (viewMode !== 'board' || !tracks.length) loadBoard();
  } else if (tab === 1) {
    if (searchKeyword) openSearchAgain();
    else loadHot(false);
  } else {
    loadRecommend(false);
  }
  repaint();
}

function toLogical(v) { return (Number(v) || 0) / UI_S; }

/* ---------------------------------------------------------------------------
   三个浮层（设置 / 简介 / 评论）打开时的统一鼠标分区路由：
   card  = 浮层卡片（左栏 + 搜索栏 + 内容区）→ 浮层自己处理
   right = 右侧播放列表栏 → 完全正常操作，浮层不退出
   title = 整条标题栏 → 按钮全部正常生效（相当于切换 / 开关浮层），不退出
   out   = 其余（状态栏等）→ 点击退出浮层，不穿透
   --------------------------------------------------------------------------- */
function overlayZoneAt(x, y) {
  if (L.right && L.right.w > 0 && x >= L.right.x - 2 && x <= L.right.x + 3 &&
      y >= L.right.y && y <= L.right.y + L.right.h) return 'right';
  if (L.overlay && inRect(L.overlay, x, y)) return 'card';
  if (y < L.bodyTop) return 'title';
  return 'out';
}

/* 标题栏左侧按钮（Logo / 页签）：点了先退出当前浮层，再看主界面变化 */
function dismissOverlay() {
  if (setOpen) closeSettings();
  else if (overlay) closeOverlay();
}

function startScrollbarDragAt(x, y) {
  var id = scrollbarHit(x, y);
  if (!id) { sbGuard = false; return false; }
  var g = sbGeom[id];
  var p = scrollbarParts(g);
  var onThumb = (y >= p.thumbY && y <= p.thumbY + p.thumbH);
  sbDrag = { id: id, grab: onThumb ? (y - p.thumbY) : Math.round(p.thumbH / 2) };
  sbGuard = true;
  scrollDragTo(y);
  repaint();
  return true;
}

function clearRightRailHots() {
  if (rightTogHot || rightCacheHot || rightHoverRow >= 0) {
    rightTogHot = false;
    rightCacheHot = false;
    rightHoverRow = -1;
    repaint();
  }
}

function clearTitleBarHots() {
  var dirty = false;
  if (brandHot) { brandHot = false; dirty = true; }
  if (headBtnHot) { headBtnHot = ''; dirty = true; }
  if (qBarHot) { qBarHot = false; dirty = true; }
  if (scriptHot) { scriptHot = false; dirty = true; }
  if (dirty) repaint();
}

/* 播放列表悬停：与主界面同一套热态变量 */
function rightRailHover(x, y) {
  if (!L.right) return;
  clearTitleBarHots();
  var rt = rightToggleRect();
  var rTogHot = !!(rt && inRect(rt, x, y));
  var cbH = cacheBtnRect();
  var rCbHot = !!(cbH && inRect(cbH, x, y));
  var rRow = rightRowAtY(y, x);
  if (rTogHot !== rightTogHot || rRow !== rightHoverRow || rCbHot !== rightCacheHot) {
    rightTogHot = rTogHot;
    rightHoverRow = rRow;
    rightCacheHot = rCbHot;
    repaint();
  }
  setCursorHand(rTogHot || rCbHot || rRow >= 0);
}

/* 标题栏悬停：Logo / 页签 / 控制排 / 齿轮 / 轮换 / 音质条 / 音源条 */
function titleBarHover(x, y) {
  clearRightRailHots();
  var hand = false;
  var bhr = brandHitRect();
  if (bhr && inRect(bhr, x, y)) hand = true;
  var i;
  for (i = 0; i < TAB_DEFS.length; i++) if (inRect(tabRect(i), x, y)) hand = true;
  if (W >= 440 && qualityRect() && inRect(qualityRect(), x, y)) hand = true;
  if (scriptBarRect() && inRect(scriptBarRect(), x, y)) hand = true;
  var b;
  for (b = 0; b < HEAD_BTNS.length; b++) {
    if (headerButtonVisible(HEAD_BTNS[b].key) && inRect(headerButtonRect(HEAD_BTNS[b].key), x, y)) hand = true;
  }
  var hrz = headRowHit(x, y);
  if (hrz && (hrz.feat === 'ctrl' || hrz.feat === 'seek')) hand = true;
  var gz = headGearRect();
  if (gz && inRect(gz, x, y)) hand = true;
  var cz = headCycleRect();
  if (cz && inRect(cz, x, y)) hand = true;
  setCursorHand(hand);

  var brHot = !!(bhr && inRect(bhr, x, y));
  if (brHot !== brandHot) { brandHot = brHot; repaint(); }

  var hbHot = '';
  for (var row = 1; row <= 2; row++) {
    var hr2 = headRowRect(row);
    if (hr2 && hr2.feat === 'ctrl') {
      var zc2 = headCtrlRects(hr2);
      if (zc2) {
        for (var zi = 0; zi < zc2.ids.length; zi++) {
          if (inRect(zc2[zc2.ids[zi]], x, y)) { hbHot = zc2.ids[zi] + row; break; }
        }
        if (!hbHot && zc2.sl && inRect(zc2.sl, x, y)) hbHot = 'sl' + row;
      }
    }
    if (hbHot) break;
  }
  if (!hbHot) {
    if (headGearRect() && inRect(headGearRect(), x, y)) hbHot = 'gear';
    if (headCycleRect() && inRect(headCycleRect(), x, y)) hbHot = 'cyc';
  }
  if (hbHot !== headBtnHot) { headBtnHot = hbHot; repaint(); }

  var barHot = scriptBarHot(x, y);
  if (barHot !== scriptHot) { scriptHot = barHot; repaint(); }
  var qHot = qualityBarHot(x, y);
  if (qHot !== qBarHot) { qBarHot = qHot; repaint(); }
}

/* 播放列表单击（浮层打开时也走这套）：缓存按钮 / 收起按钮 / 选中一行 */
function rightRailClick(x, y) {
  if (!L.right) return true;
  var cb0 = cacheBtnRect();
  if (cb0 && inRect(cb0, x, y)) { onCacheBtnClick(); return true; }
  var rt0 = rightToggleRect();
  if (rt0 && inRect(rt0, x, y)) { toggleRight(); return true; }
  var ri0 = rightRowAtY(y, x);
  if (ri0 >= 0) {
    rightSel = ri0;
    var pl0 = rightTargetPlaylist(false);
    if (!(pl0 >= 0)) { repaint(); return true; }
    try {
      plman.SetPlaylistFocusItem(pl0, ri0);
      plman.ClearPlaylistSelection(pl0);
      plman.SetPlaylistSelectionSingle(pl0, ri0, true);
    } catch (eRS) { }
    repaint();
  }
  return true;
}

/* 整条标题栏单击（浮层打开时也走这套）：所有按钮正常生效 */
function titleBarClick(x, y) {
  var b;
  for (b = 0; b < HEAD_BTNS.length; b++) {
    var btn = HEAD_BTNS[b];
    if (!headerButtonVisible(btn.key) || !inRect(headerButtonRect(btn.key), x, y)) continue;
    if (btn.key === 'settings') { if (setOpen) closeSettings(); else openSettings(); }
    else if (btn.key === 'comments') toggleComments();
    else if (btn.key === 'bio') toggleBio();
    return true;
  }
  var i;
  for (i = 0; i < TAB_DEFS.length; i++) {
    if (inRect(tabRect(i), x, y)) { dismissOverlay(); selectTab(i); return true; }
  }
  var gearHit = headGearRect();
  if (gearHit && inRect(gearHit, x, y)) { openHeadSettings(); return true; }
  var bhr = brandHitRect();
  if (bhr && inRect(bhr, x, y)) {
    if (Date.now() - brandClickAt < 500) return true;
    dismissOverlay();
    if (brandClickTimer) clearTimeout(brandClickTimer);
    brandClickTimer = setTimeout(function () {
      brandClickTimer = 0;
      brandClickAt = Date.now();
      togglePlatformRow();
    }, 240);
    return true;
  }
  var cycHit = headCycleRect();
  if (cycHit && inRect(cycHit, x, y)) { headCycleRow(); return true; }
  for (var row = 1; row <= 2; row++) {
    var hr = headRowRect(row);
    if (!hr || hr.feat !== 'ctrl') continue;
    var zs = headCtrlRects(hr);
    if (!zs) continue;
    for (var zi = 0; zi < zs.ids.length; zi++) {
      if (inRect(zs[zs.ids[zi]], x, y)) { headCtrlAction(zs.ids[zi]); return true; }
    }
  }
  var order = NM.providers.order;
  for (var j = 0; j < order.length; j++) {
    if (inRect(platformRect(j), x, y)) {
      if (platform !== order[j]) {
        setP('lx.platform', order[j]);
        switchPlatform(order[j]);
      } else repaint();
      return true;
    }
  }
  var sbr = scriptBarRect();
  if (sbr && inRect(sbr, x, y)) { openScriptMenu(sbr.x, sbr.y + sbr.h); return true; }
  if (W >= 440 && qualityRect() && inRect(qualityRect(), x, y)) {
    var qrr = qualityRect();
    openQualityMenu(qrr.x, qrr.y + qrr.h);
    return true;
  }
  return true;
}

/* 浮层卡片单击（简介 / 评论）：关闭按钮 / 源切换按钮 / 检测页按钮 / 简介交互 */
function overlayCardClick(x, y) {
  var cbr = overlayCloseRect();
  if (cbr && inRect(cbr, x, y)) { closeOverlay(); return true; }
  var sbr = overlaySrcRect();
  if (sbr && inRect(sbr, x, y)) {
    if (overlay === 'comments') toggleCommentsSrc(); else toggleBioSrc();
    return true;
  }

  if (overlay === 'probe') {
    var pkr = probePickRect();
    if (pkr && inRect(pkr, x, y)) { openProbeScriptMenu(pkr.x, pkr.y + pkr.h); return true; }
    var psr = probeStopRect();
    if (probeBusy && psr && inRect(psr, x, y)) { probeCancel(); return true; }
    var pab = probeAgainRect();
    if (pab && inRect(pab, x, y)) { if (!probeBusy) probeStart(); return true; }
    return true;
  }

  if (overlay === 'bio' && bioSplitOn()) {
    var bg = bioLayout();
    if (bg.pic && inRect(bg.pic, x, y)) {
      if (Date.now() - bioPicDblAt < 500) return true;
      if (bioPicClickTimer) clearTimeout(bioPicClickTimer);
      bioPicClickTimer = setTimeout(function () {
        bioPicClickTimer = 0;
        togglePlayback();
      }, 240);
      return true;
    }
    var bmr = bioMoreRect(bg);
    if (bmr && inRect(bmr, x, y)) { bioMoreClick(); return true; }
    var si = bioSongAt(x, y);
    if (si >= 0) { bioSongSel = si; repaint(); }
  }
  return true;
}

function on_mouse_move(x, y, mask) {
  x = toLogical(x);
  y = toLogical(y);
  mouseX = x;
  mouseY = y;

  /* 拖栏宽：优先级最高，拖的时候别的悬停都不算 */
  if (colDrag) {
    var held = (typeof mask === 'number') ? !!(mask & 1) : true;
    if (!held) endColDrag();
    else { colDragTo(x); return; }
  }

  var drawHover = hoverPaintProp();

  /* 浮层打开时统一分区：播放列表 / 标题栏解锁，其余清热态，卡片走浮层悬停 */
  if (setOpen || overlay) {
    if (sbDrag) {
      var heldO = (typeof mask === 'number') ? !!(mask & 1) : true;
      if (!heldO) sbDrag = null;
      else { scrollDragTo(y); setCursorHand(true); return; }
    }
    if (headSeekDrag) { headSeekTo(headSeekDrag, x); return; }
    if (headVolDrag) { headVolTo(headVolDrag, x); return; }
    var ozv = overlayZoneAt(x, y);
    if (ozv === 'out') {
      clearTitleBarHots();
      clearRightRailHots();
      setCursorHand(false);
      return;
    }
    if (ozv === 'right') { rightRailHover(x, y); return; }
    if (ozv === 'title') { titleBarHover(x, y); return; }
    /* card：落到下面的设置 / 浮层悬停块 */
  }

  /* 栏边缘悬停：换左右箭头光标，这一像素带不做行悬停 */
  if (!setOpen && !overlay) {
    var edgeHover = colEdgeAt(x, y);
    if (edgeHover !== colHotEdge) {
      colHotEdge = edgeHover;
      try { window.SetCursor(edgeHover ? 32644 : 32512); } catch (eCH) { }
      cursorHand = false;
    }
    if (edgeHover) return;
  }

  /* 右侧播放列表栏的悬停：按钮 + 行 */
  if (!setOpen && !overlay && L.right) {
    var rt = rightToggleRect();
    var rTogHot = !!(rt && inRect(rt, x, y));
    var cbH = cacheBtnRect();
    var rCbHot = !!(cbH && inRect(cbH, x, y));
    var rRow = rightRowAtY(y, x);
    if (rTogHot !== rightTogHot || rRow !== rightHoverRow || rCbHot !== rightCacheHot) {
      rightTogHot = rTogHot;
      rightHoverRow = rRow;
      rightCacheHot = rCbHot;
      repaint();
    }
  }

  if (setOpen) {
    if (sbDrag) {
      var heldSb = (typeof mask === 'number') ? !!(mask & 1) : true;
      if (!heldSb) sbDrag = null;
      else { scrollDragTo(y); setCursorHand(true); return; }
    }
    if (setDrag) {
      var held2 = (typeof mask === 'number') ? !!(mask & 1) : true;
      if (held2) { applySliderDrag(x); setCursorHand(true); return; }
      setDrag = '';
    }
    var hh0 = settingsHit(x, y);
    var sbR = setScrollbarRect();
    setCursorHand((sbR && inRect(sbR, x, y)) || hh0.k !== 'panel');
    var setG = sbGeom['set'];
    updateScrollbarHot(x, y, (sbR && setG && sbHoverAt('set', setG.x, setG.y, setG.h)) ? 'set' : '');
    if (drawHover) {
      var hk = hh0.k + '|' + (hh0.row ? hh0.row.id : '') + '|' +
               (hh0.v == null ? '' : hh0.v) + '|' + (hh0.id || '');
      if (hk !== setHot) { setHot = hk; repaint(); }
    }
    return;
  }

  if (sbDrag) {
    var held = (typeof mask === 'number') ? !!(mask & 1) : true;
    if (!held) {
      sbDrag = null;
    } else {
      scrollDragTo(y);
      setCursorHand(true);
      return;
    }
  }

  if (overlay) {
    var cb = overlayCloseRect();
    var hotClose = !!(cb && inRect(cb, x, y));
    var sbHot = overlaySrcRect();
    var hotSrc = !!(sbHot && inRect(sbHot, x, y));
    var hotSb = !!scrollbarHit(x, y);
    updateScrollbarHot(x, y);

    var bIdx = bioSongAt(x, y);
    var bMore = false;
    if (overlay === 'bio' && bioSplitOn()) {
      var bmr = bioMoreRect(bioLayout());
      bMore = !!(bmr && inRect(bmr, x, y));
    }
    if (bMore !== bioMoreHot) {
      bioMoreHot = bMore;
      repaint();
    }

    var barOnHere = scriptBarHot(x, y);
    if (barOnHere !== scriptHot) {
      scriptHot = barOnHere;
      repaint();
    }
    var qOnHere = qualityBarHot(x, y);
    if (qOnHere !== qBarHot) {
      qBarHot = qOnHere;
      repaint();
    }

    if (overlay === 'probe') {
      var pab2 = probeAgainRect();
      var pOn = !!(pab2 && inRect(pab2, x, y));
      var pkr2 = probePickRect();
      var pkOn = !!(pkr2 && inRect(pkr2, x, y));
      var psr2 = probeStopRect();
      var psOn = !!(probeBusy && psr2 && inRect(psr2, x, y));
      if (pOn !== probeHot) {
        probeHot = pOn;
        repaint();
      }
      if (pkOn !== probePickHot) {
        probePickHot = pkOn;
        repaint();
      }
      if (psOn !== probeStopHot) {
        probeStopHot = psOn;
        repaint();
      }
      setCursorHand(hotClose || pOn || pkOn || psOn);
      return;
    }

    setCursorHand(hotClose || hotSrc || hotSb || bIdx >= 0 || bMore || barOnHere || qOnHere ||
                  (overlay === 'bio' && !!bioPicAt(x, y)));

    if (drawHover) {
      var okey = overlay + '|' + (hotClose ? 1 : 0) + (hotSrc ? 1 : 0) + (hotSb ? 1 : 0);
      if (okey !== overlayHot) { overlayHot = okey; repaint(); }
    }
    return;
  }

  /* 顶栏拖动中：进度条 seek / 音量滑块调音量，拖动期间不看悬停 */
  if (headSeekDrag) { headSeekTo(headSeekDrag, x); return; }
  if (headVolDrag) { headVolTo(headVolDrag, x); return; }

  var ti = trackAt(x, y);
  var bi = tab === 0 ? boardAt(x, y) : -1;
  var ci = isBrowseTab() ? collAt(x, y) : -1;

  var newKind = ti >= 0 ? 'track' : (bi >= 0 ? 'board' : (ci >= 0 ? 'coll' : ''));
  var newRow = newKind === 'track' ? ti : (newKind === 'board' ? bi : (newKind === 'coll' ? ci : -1));
  var newBtn = newKind === 'track' ? buttonAt(x, y) : '';

  var hand = false;
  var bhr = brandHitRect();   /* 左上角 Logo：双击开关第二排平台条 */
  if (scrollbarHit(x, y)) hand = true;
  else if (y >= H - FOOT_H) hand = true;
  else if (newBtn) hand = true;
  else if (checkAt(x, y) >= 0) hand = true;
  else if (newKind === 'track') hand = false;
  else if ((tab === 1 || isBrowseTab()) && inRect(L.search, x, y)) hand = true;
  else if (collRecRect() && inRect(collRecRect(), x, y)) hand = true;
  else if (headButtonsReady() &&
           ((L.hbtnPlay && inRect(L.hbtnPlay, x, y)) ||
            (L.hbtnSearch && inRect(L.hbtnSearch, x, y)))) hand = true;
  else if (sideToggleRect() && inRect(sideToggleRect(), x, y)) hand = true;
  else if (rightToggleRect() && inRect(rightToggleRect(), x, y)) hand = true;
  else if (cacheBtnRect() && inRect(cacheBtnRect(), x, y)) hand = true;
  else if (bhr && inRect(bhr, x, y)) hand = true;
  else {
    for (var i = 0; i < TAB_DEFS.length; i++) if (inRect(tabRect(i), x, y)) hand = true;
    for (var j = 0; j < NM.providers.order.length; j++) if (inRect(platformRect(j), x, y)) hand = true;
    if (W >= 440 && inRect(qualityRect(), x, y)) hand = true;
    if (scriptBarRect() && inRect(scriptBarRect(), x, y)) hand = true;
    for (var b = 0; b < HEAD_BTNS.length; b++) {
      if (headerButtonVisible(HEAD_BTNS[b].key) && inRect(headerButtonRect(HEAD_BTNS[b].key), x, y)) hand = true;
    }
    if (newKind === 'board' || newKind === 'coll') hand = true;
    /* 功能排：控制按钮 / 进度条给手型；频谱 / 弹幕 / 留空保持箭头 */
    var hrz = headRowHit(x, y);
    if (hrz && (hrz.feat === 'ctrl' || hrz.feat === 'seek')) hand = true;
    var gzHand = headGearRect();
    if (gzHand && inRect(gzHand, x, y)) hand = true;
    var czHand = headCycleRect();
    if (czHand && inRect(czHand, x, y)) hand = true;
  }
  setCursorHand(hand);

  /* Logo 悬停淡底：画在 drawBrand 里，这里只负责进出时重画一次 */
  var brHot = !!(bhr && inRect(bhr, x, y));
  if (brHot !== brandHot) { brandHot = brHot; repaint(); }

  /* 播放控制按钮悬停态：变了才重画（按钮自己的淡底画在 drawHeadCtrl 里） */
  var hbHot = '';
  for (var row = 1; row <= 2; row++) {
    var hr2 = headRowRect(row);
    if (hr2 && hr2.feat === 'ctrl') {
      var zc2 = headCtrlRects(hr2);
      if (zc2) {
        for (var zi2 = 0; zi2 < zc2.ids.length; zi2++) {
          if (inRect(zc2[zc2.ids[zi2]], x, y)) { hbHot = zc2.ids[zi2] + row; break; }
        }
        if (!hbHot && zc2.sl && inRect(zc2.sl, x, y)) hbHot = 'sl' + row;
      }
    }
    if (hbHot) break;
  }
  if (!hbHot) {
    var gz = headGearRect();
    if (gz && inRect(gz, x, y)) hbHot = 'gear';
    var cz = headCycleRect();
    if (cz && inRect(cz, x, y)) hbHot = 'cyc';
  }
  if (hbHot !== headBtnHot) { headBtnHot = hbHot; repaint(); }

  var togR = sideToggleRect();
  var togHot = !!(togR && inRect(togR, x, y));
  if (togHot !== sideTogHot) {
    sideTogHot = togHot;
    repaint();
  }

  var barHot = scriptBarHot(x, y);
  if (barHot !== scriptHot) {
    scriptHot = barHot;
    repaint();
  }
  var qHot = qualityBarHot(x, y);
  if (qHot !== qBarHot) {
    qBarHot = qHot;
    repaint();
  }

  updateScrollbarHot(x, y);

  /* 内容区标题按钮悬停淡底：进出时重画一次 */
  var hHot = headButtonsReady() &&
             ((L.hbtnPlay && inRect(L.hbtnPlay, x, y)) ||
              (L.hbtnSearch && inRect(L.hbtnSearch, x, y)));
  if (hHot !== hbtnHot) { hbtnHot = hHot; repaint(); }

  if (!drawHover) return;

  if (newRow !== hoverRow || newKind !== hoverKind || newBtn !== hoverBtn) {
    hoverRow = newRow;
    hoverKind = newKind;
    hoverBtn = newBtn;
    repaint();
  }

  var inFoot = y >= H - FOOT_H;
  if (inFoot !== footHot) {
    footHot = inFoot;
    repaint();
  }
}

function on_mouse_leave() {
  if (colDrag) endColDrag();
  /* 进度 / 音量拖动中指针出了面板：某些宿主 lbtn_up 可能收不到，
     这里一并复位，防止拖动状态卡死（后续 mouse_move 会一直改进度/音量） */
  if (headSeekDrag) { var rSD = headSeekDrag; headSeekDrag = null; repaintHead(rSD); }
  if (headVolDrag) headVolDrag = null;
  if (colHotEdge) {
    colHotEdge = '';
    try { window.SetCursor(32512); } catch (eCL) { }
  }
  sbDrag = null;
  setCursorHand(false);
  if (sbHotId) { sbHotId = ''; repaint(); }
  if (sideTogHot) { sideTogHot = false; repaint(); }
  if (rightTogHot) { rightTogHot = false; repaint(); }
  if (rightHoverRow >= 0) { rightHoverRow = -1; repaint(); }
  if (scriptHot) { scriptHot = false; repaint(); }
  if (headBtnHot) { headBtnHot = ''; repaint(); }
  if (brandHot) { brandHot = false; repaint(); }
  if (qBarHot) { qBarHot = false; repaint(); }
  if (probeHot) { probeHot = false; repaint(); }
  if (bioMoreHot) {
    bioMoreHot = false;
    repaint();
  }
  if (hoverRow !== -1 || hoverKind || hoverBtn || footHot) {
    hoverRow = -1;
    hoverKind = '';
    hoverBtn = '';
    footHot = false;
    if (hoverPaintProp()) repaint();
  }
}

function on_mouse_mbtn_up(x, y) {
  var mode = mbtnMode();
  /* 禁用要放在最前面：不转坐标、不判断、不写状态栏，原样放过去 */
  if (mode === 'off') return false;

  x = toLogical(x);
  y = toLogical(y);
  if (setOpen || overlay) return false;

  if (mode === 'none') return true;        /* 吞掉，但什么也不做 */

  if (mode === 'right') {
    if (!L.right) return false;
    toggleRight();
    setStatus('右栏已' + (rightCollapsed ? '收起' : '展开') + '（鼠标中键切换）');
    return true;
  }

  if (!L.board) return false;
  toggleSide();
  setStatus('左栏已' + (sideCollapsed ? '收起' : '展开') + '（鼠标中键切换）');
  return true;
}

function on_mouse_lbtn_down(x, y) {
  x = toLogical(x);
  y = toLogical(y);
  if (setOpen || overlay) {
    var oz = overlayZoneAt(x, y);
    if (oz === 'out') { if (setOpen) closeSettings(); else closeOverlay(); return true; }
    if (oz === 'title') {
      /* 标题栏整条正常生效：进度条 / 音量滑块按下即拖 */
      if (y < HEAD_H) {
        var hdO = headRowHit(x, y);
        if (hdO && hdO.feat === 'seek') { headSeekDrag = hdO; headSeekTo(hdO, x); return true; }
        if (hdO && hdO.feat === 'ctrl') {
          var zcO = headCtrlRects(hdO);
          if (zcO && zcO.sl && inRect(zcO.sl, x, y)) { headVolDrag = zcO.sl; headVolTo(zcO.sl, x); return true; }
        }
      }
      return true;
    }
    if (oz === 'right') {
      var edgR = colEdgeAt(x, y);
      if (edgR) {
        colDrag = { side: edgR, x0: x, w0: (edgR === 'left' ? sideWUser : rightWUser) };
        try { window.SetCursor(32644); } catch (eCE1) { }
        return true;
      }
      startScrollbarDragAt(x, y);
      return true;
    }
    /* card */
    if (setOpen) return settingsMouseDown(x, y);
    startScrollbarDragAt(x, y);
    return true;
  }

  /* 栏边缘优先于滚动条：内容区的滚动条就贴在栏边界上，命中区会压过来，
     先判拖宽，否则右边有滚动条时右栏永远拖不动。 */
  var edge0 = colEdgeAt(x, y);
  if (edge0) {
    colDrag = { side: edge0, x0: x, w0: (edge0 === 'left' ? sideWUser : rightWUser) };
    try { window.SetCursor(32644); } catch (eCE) { }
    return true;
  }

  /* 顶栏功能排：进度条按下即跳转并进入拖动；音量滑块按下即调音量并进入拖动 */
  if (!overlay && y < HEAD_H) {
    var hd = headRowHit(x, y);
    if (hd && hd.feat === 'seek') {
      headSeekDrag = hd;
      headSeekTo(hd, x);
      return true;
    }
    if (hd && hd.feat === 'ctrl') {
      var zc = headCtrlRects(hd);
      if (zc && zc.sl && inRect(zc.sl, x, y)) {
        headVolDrag = zc.sl;
        headVolTo(zc.sl, x);
        return true;
      }
    }
  }

  return startScrollbarDragAt(x, y);
}

function on_mouse_lbtn_up(x, y) {
  x = toLogical(x);
  y = toLogical(y);

  /* 浮层打开时统一分区路由：播放列表可点、标题栏按钮全生效、其余退出 */
  if (setOpen || overlay) {
    if (colDrag) { endColDrag(); return true; }
    if (headSeekDrag) { var rSDo = headSeekDrag; headSeekDrag = null; repaintHead(rSDo); return true; }
    if (headVolDrag) { headVolDrag = null; return true; }
    sbDrag = null;
    if (sbGuard) { sbGuard = false; return true; }
    var ozU = overlayZoneAt(x, y);
    if (ozU === 'out') { if (setOpen) closeSettings(); else closeOverlay(); return true; }
    if (ozU === 'title') return titleBarClick(x, y);
    if (ozU === 'right') return rightRailClick(x, y);
    if (setOpen) { settingsMouseUp(x, y); return; }
    return overlayCardClick(x, y);
  }

  if (colDrag) { endColDrag(); return true; }
  if (headSeekDrag) { var rSD = headSeekDrag; headSeekDrag = null; repaintHead(rSD); return true; }
  if (headVolDrag) { headVolDrag = null; return true; }
  sbDrag = null;
  if (sbGuard) {
    sbGuard = false;
    hoverRow = -1;
    hoverKind = '';
    hoverBtn = '';
    repaint();
    return;
  }

  /* 右侧播放列表栏：缓存音乐按钮 / 收起按钮 / 选中一行 */
  if (L.right && !overlay) {
    var cb0 = cacheBtnRect();
    if (cb0 && inRect(cb0, x, y)) { onCacheBtnClick(); return true; }

    var rt0 = rightToggleRect();
    if (rt0 && inRect(rt0, x, y)) { toggleRight(); return true; }
    var ri0 = rightRowAtY(y, x);
    if (ri0 >= 0) {
      rightSel = ri0;
      var pl0 = rightTargetPlaylist(false);
      if (!(pl0 >= 0)) { repaint(); return true; }
      try {
        plman.SetPlaylistFocusItem(pl0, ri0);
        plman.ClearPlaylistSelection(pl0);
        plman.SetPlaylistSelectionSingle(pl0, ri0, true);
      } catch (eRS) { }
      repaint();
      return true;
    }
  }

  /* 左上角 Logo：单击切换第二排平台条（延迟 240ms，好让双击取消这次单击） */
  var bhrU = brandHitRect();
  if (bhrU && inRect(bhrU, x, y)) {
    if (Date.now() - brandClickAt < 500) return true;
    if (brandClickTimer) clearTimeout(brandClickTimer);
    brandClickTimer = setTimeout(function () {
      brandClickTimer = 0;
      brandClickAt = Date.now();
      togglePlatformRow();
    }, 240);
    return true;
  }

  if (y >= H - FOOT_H) {
    /* 单击延迟 240ms 再开诊断；双击会取消它并定位（见 on_mouse_lbtn_dblclk）。
       双击的第二下 up 靠 footDblAt 抑制，否则延迟的单击还是会弹出来。 */
    if (Date.now() - footDblAt < 600) {
      footDblAt = 0;
    } else if (!footClickTimer) {
      footClickTimer = setTimeout(function () {
        footClickTimer = 0;
        try { openDiagnostics(); } catch (eD) { }
      }, 240);
    }
    return;
  }

  if (editKind) {
    if (inRect(L.search, x, y)) {
      if (x >= L.search.x + L.search.w - 76) commitEdit();
      return;
    }
    commitEdit();
    return;
  }

  var ck = checkAt(x, y);
  if (ck >= 0) {
    multiToggle(ck, keyPressed(0x10));
    return;
  }


  for (var b = 0; b < HEAD_BTNS.length; b++) {
    var btn = HEAD_BTNS[b];
    if (!headerButtonVisible(btn.key) || !inRect(headerButtonRect(btn.key), x, y)) continue;
    if (btn.key === 'settings') openSettings();
    else if (btn.key === 'comments') toggleComments();
    else if (btn.key === 'bio') toggleBio();
    return;
  }

  for (var i = 0; i < TAB_DEFS.length; i++) {
    if (inRect(tabRect(i), x, y)) {
      selectTab(i);
      return;
    }
  }

  /* 第一排末端的齿轮：直达「标题栏空白区」设置 */
  var gearHit = headGearRect();
  if (gearHit && inRect(gearHit, x, y)) {
    openHeadSettings();
    return true;
  }

  /* 第二排末端的轮换按钮：依次切换第二排显示内容 */
  var cycHit = headCycleRect();
  if (cycHit && inRect(cycHit, x, y)) {
    headCycleRow();
    return true;
  }

  /* 顶栏功能排：播放控制按钮（频谱 / 弹幕 / 进度排的点击不在这里——
     进度排按下即 seek，已在 lbtn_down 处理） */
  for (var row = 1; row <= 2; row++) {
    var hr = headRowRect(row);
    if (!hr || hr.feat !== 'ctrl') continue;
    var zs = headCtrlRects(hr);
    if (!zs) continue;
    for (var zi = 0; zi < zs.ids.length; zi++) {
      var zid = zs.ids[zi];
      if (inRect(zs[zid], x, y)) {
        headCtrlAction(zid);
        return true;
      }
    }
  }

  var togRect = sideToggleRect();
  if (togRect && inRect(togRect, x, y)) {
    toggleSide();
    return;
  }

  var recRect = collRecRect();
  if (recRect && inRect(recRect, x, y)) {
    loadRecommend(collMode === 'top');
    return;
  }

  var order = NM.providers.order;
  for (var j = 0; j < order.length; j++) {
    if (inRect(platformRect(j), x, y)) {
      if (platform !== order[j]) {
        setP('lx.platform', order[j]);
        switchPlatform(order[j]);
      } else repaint();
      return;
    }
  }

  var sbr = scriptBarRect();
  if (sbr && inRect(sbr, x, y)) {
    openScriptMenu(sbr.x, sbr.y + sbr.h);
    return;
  }

  if (W >= 440 && inRect(qualityRect(), x, y)) {
    var qrr = qualityRect();
    openQualityMenu(qrr.x, qrr.y + qrr.h);
    return;
  }

  /* 内容区标题行 / 搜索页的「播放全部」按钮 */
  if (!overlay && L.hbtnPlay && inRect(L.hbtnPlay, x, y)) { headPlayAll(); return; }
  if (!overlay && L.hbtnSearch && inRect(L.hbtnSearch, x, y)) { headPlayAll(); return; }

  if ((tab === 1) && inRect(L.search, x, y)) {
    openSearch();
    return;
  }
  if (isBrowseTab() && inRect(L.search, x, y)) {
    openBrowseSearch();
    return;
  }

  if (tab === 0) {
    var bi = boardAt(x, y);
    if (bi >= 0 && bi !== boardIndex) {
      boardIndex = bi;
      selected = -1;
      tracks = [];
      trackScroll = 0;
      repaint();
      loadBoard();
      return;
    }
  }

  if (isBrowseTab()) {
    var ci = collAt(x, y);
    if (ci >= 0 && ci !== collIndex) {
      collIndex = ci;
      selected = -1;
      tracks = [];
      trackScroll = 0;
      repaint();
      loadCollTracks(ci);
      return;
    }
  }

  var ti = trackAt(x, y);
  if (ti >= 0) {
    var b2 = buttonAt(x, y);
    if (b2 === 'play') {
      selected = ti;
      repaint();
      playTrack(tracks[ti], false);
      return;
    }
    if (b2 === 'queue') {
      selected = ti;
      repaint();
      playTrack(tracks[ti], true);
      return;
    }
    if (b2 === 'download') {
      selected = ti;
      repaint();
      downloadOne(tracks[ti]);
      return;
    }
    selected = ti;
    ensureVisible();
    repaint();
  }
}

function on_mouse_lbtn_dblclk(x, y) {
  x = toLogical(x);
  y = toLogical(y);

  /* 浮层打开时统一分区路由 */
  if (setOpen || overlay) {
    var ozD = overlayZoneAt(x, y);
    if (ozD === 'title') {
      /* 双击 Logo：取消挂起的单击，立即切换第二排并退出浮层 */
      var bhrD = brandHitRect();
      if (bhrD && inRect(bhrD, x, y)) {
        if (brandClickTimer) { clearTimeout(brandClickTimer); brandClickTimer = 0; }
        brandClickAt = Date.now();
        dismissOverlay();
        togglePlatformRow();
      }
      return true;
    }
    if (ozD === 'card' && overlay === 'bio' && bioSplitOn() && !scrollbarHit(x, y)) {
      var bgD = bioLayout();
      if (bgD.pic && inRect(bgD.pic, x, y)) {
        bioPicDblAt = Date.now();
        if (bioPicClickTimer) { clearTimeout(bioPicClickTimer); bioPicClickTimer = 0; }
        openArtistPic();
        return true;
      }
      var siD = bioSongAt(x, y);
      if (siD >= 0 && bioTracks[siD]) {
        bioSongSel = siD;
        repaint();
        playTrack(bioTracks[siD], false);
      }
    }
    return true;
  }

  /* 双击状态栏 = 定位正在播放：右半（右栏区域）→ 右侧播放列表，
     左半 → 左侧曲目列表。同时取消挂起的「单击开诊断」。 */
  if (y >= H - FOOT_H) {
    if (footClickTimer) { clearTimeout(footClickTimer); footClickTimer = 0; }
    footDblAt = Date.now();
    headLocateAt(x);
    return;
  }

  if (scrollbarHit(x, y)) return;

  /* 双击左上角 Logo = 显示 / 隐藏第二排音源平台。
     这一块没有单击行为，所以不会先被 lbtn_up 抢走一次；
     实现在 setPlatformRowHidden()，与设置页那一项共用。 */
  var bhrD = brandHitRect();
  if (bhrD && inRect(bhrD, x, y)) {
    if (brandClickTimer) { clearTimeout(brandClickTimer); brandClickTimer = 0; }
    brandClickAt = Date.now();
    togglePlatformRow();
    return;
  }

  /* 右侧栏双击 = 播放这一行 */
  if (L.right) {
    var cbD = cacheBtnRect();
    if (cbD && inRect(cbD, x, y)) return;     /* 单击 / 双击已在 lbtn_up 里分流 */
    var ri1 = rightRowAtY(y, x);
    if (ri1 >= 0) {
      rightSel = ri1;
      var rp = String((rightPaths && rightPaths[ri1]) || '');
      var rpl = rightTargetPlaylist(false);
      if (rightMode === 'try') playTryPath(rp, rpl);
      else playRightPath(rp, rpl);
      return;
    }
  }

  if (checkAt(x, y) >= 0) return;
  var ti = trackAt(x, y);
  if (ti >= 0 && !buttonAt(x, y)) {
    selected = ti;
    repaint();
    playTrack(tracks[ti], false);
  }
}

function nudgeFontSize(delta) {
  var cur = Math.round(FONT_BASE || FONT_DEF);
  var v = clamp(cur + delta, FONT_MIN, FONT_MAX);
  if (v === cur) {
    setStatus('字号已经是 ' + v + ' px（' + (delta > 0 ? '已经是最大' : '已经是最小') + '）');
    return;
  }
  setProp('lx.fontSize', v);
  applyUiScale({ quiet: true });
  setStatus('字号：' + v + ' px（Ctrl + 滚轮调节）');
}

function nudgeRowGap(delta) {
  var v = clamp(rowGap() + delta, ROW_GAP_MIN, ROW_GAP_MAX);
  if (v === rowGap()) {
    setStatus('行间距已经是 ' + (v > 0 ? '+' : '') + v + ' px（' +
              (delta > 0 ? '已经是最大' : '已经是最小') + '）');
    return;
  }
  setProp('lx.rowGap', v);
  computeLayout();
  clampScroll();
  sbGeom = {};
  repaint();
  setStatus('行间距：' + (v > 0 ? '+' : '') + v + ' px（Shift + 滚轮调节，0 = 默认）');
}

/* 右栏播放列表行间距：Shift + 滚轮悬停在右栏上时调节 */
function applyRightRowMetrics() {
  RIGHT_ROW_H = rightRowHeight();
  rightScroll = clamp(rightScroll, 0, Math.max(0, rightTotal - rightVisRows()));
  sbGeom = {};
}

function nudgeRightRowGap(delta) {
  var v = clamp(rightRowGap() + delta, RIGHT_GAP_MIN, RIGHT_GAP_MAX);
  if (v === rightRowGap()) {
    setStatus('右栏行间距已经是 ' + (v > 0 ? '+' : '') + v + ' px（' +
              (delta > 0 ? '已经是最大' : '已经是最小') + '）');
    return;
  }
  setProp('lx.rightRowGap', v);
  applyRightRowMetrics();
  repaint();
  setStatus('右栏行间距：' + (v > 0 ? '+' : '') + v + ' px（Shift + 滚轮，0 = 默认）');
}

function on_mouse_wheel(step) {
  step = Number(step) || 0;
  if (!step) return;

  /* 音量钮上滚动 = 调音量（±1 dB），浮层打开时标题栏一样生效 */
  var vz = headVolZone();
  if (vz && inRect(vz, mouseX, mouseY)) { headVolStep(step); return; }

  if (keyPressed(0x11)) { nudgeFontSize(step > 0 ? 1 : -1); return; }
  if (keyPressed(0x10)) {
    /* Shift + 滚轮：悬停在右栏播放列表上 = 调右栏行间距，其余 = 调主列表行间距 */
    if (L.right && mouseX >= L.right.x && mouseY >= L.right.y &&
        mouseY <= L.right.y + L.right.h) nudgeRightRowGap(step > 0 ? 2 : -2);
    else nudgeRowGap(step > 0 ? 2 : -2);
    return;
  }

  /* 浮层打开时统一分区：播放列表滚列表，卡片滚浮层，其余不动 */
  if (setOpen || overlay) {
    var ozW = overlayZoneAt(mouseX, mouseY);
    if (ozW === 'right' && L.right) {
      var rMax = Math.max(0, rightTotal - rightVisRows());
      rightScroll = clamp(rightScroll - step * 3, 0, rMax);
      repaint();
      return;
    }
    if (ozW !== 'card') return;

    if (setOpen) {
      var P = settingsLayout();
      setScroll = clamp(setScroll - step * SET_WHEEL_STEP, 0, P.maxScroll);
      repaint();
      return;
    }
    if (overlay === 'bio' && bioSplitOn()) {
      var bg = bioLayout();
      var inSong = mouseX >= bg.listX && mouseX <= bg.listX + bg.listW &&
                   mouseY >= bg.listY && mouseY <= bg.bottom;
      if (inSong) {
        bioSongScroll -= step * 3;
        bioSongClamp(bg);
        repaint();
        return;
      }
    }
    overlayScroll -= step * 3;
    var maxO = Math.max(0, overlayRowCount() - visOverlayLines());
    overlayScroll = clamp(overlayScroll, 0, maxO);
    repaint();
    return;
  }

  /* 鼠标停在右侧播放列表栏上：滚它，不动内容区 */
  if (L.right && mouseX >= L.right.x &&
      mouseY >= L.right.y && mouseY <= L.right.y + L.right.h) {
    var rMax = Math.max(0, rightTotal - rightVisRows());
    rightScroll = clamp(rightScroll - step * 3, 0, rMax);
    repaint();
    return;
  }

  var overList = false;
  if (!sideCollapsed && (tab === 0 || isBrowseTab())) overList = mouseX < L.board.x + L.board.w + 6;
  if (overList && tab === 0) boardScroll -= step * 3;
  else if (overList && isBrowseTab()) collScroll -= step * 3;
  else trackScroll -= step * 3;
  clampScroll();
  repaint();
}

function on_key_down(vkey) {
  if (vkey === 0x10) { shiftDown = true; return; }
  if (vkey === 0x11) { ctrlDown = true; return; }
  keyGuard = '';

  if (editKind && editKey(vkey)) return;

  if (vkey === 0x1B) {          // Esc
    if (setOpen) { closeSettings(); return; }
    if (overlay) closeOverlay();
    return;
  }
  if (overlay) {
    if (vkey === 0x72) { toggleComments(); return; }
    if (vkey === 0x73) { toggleBio(); return; }
    if (vkey === 0x26) { overlayScroll -= 1; clampScroll(); repaint(); }
    else if (vkey === 0x28) { overlayScroll += 1; clampScroll(); repaint(); }
    else if (vkey === 0x21) { overlayScroll -= visOverlayLines(); clampScroll(); repaint(); }
    else if (vkey === 0x22) { overlayScroll += visOverlayLines(); clampScroll(); repaint(); }
    return;
  }
  if (setOpen) {
    if (vkey === 0x25) { shiftCat(-1); return; }
    if (vkey === 0x27) { shiftCat(1); return; }
    return;
  }

  /* Delete：只作用于试听列表。优先删选中行，鼠标悬停行也能删；
     走 plman 原生删除，播放中的项交给 foobar2000 自己处理。 */
  if (vkey === 0x2E) {
    var dr = (rightSel >= 0) ? rightSel : rightHoverRow;
    if (rightMode === 'try' && dr >= 0 && dr < rightTotal) deleteTryRow(dr);
    return;
  }

  if (vkey === 0x0D) {
    if (selected >= 0 && tracks[selected]) { playTrack(tracks[selected], false); return; }
    enterKeySearch();
    return;
  }

  if (vkey === 0xBF) {          // /
    if (isBrowseTab()) openBrowseSearch();
    else openSearch();
    return;
  }
  if (vkey === 0x72) {
    toggleComments();
    return;
  }
  if (vkey === 0x73) {
    toggleBio();
    return;
  }
  if (vkey === 0x74) {          // F5
    reloadSources();
    return;
  }

  if (vkey === 0x26 || vkey === 0x28 || vkey === 0x21 || vkey === 0x22 ||
      vkey === 0x24 || vkey === 0x23 || vkey === 0x25 || vkey === 0x27) {
    if (!tracks.length) return;
    var cols = trackColCount();
    var page = Math.max(1, visTrackRows() - 1) * cols;
    if (vkey === 0x26) selected = clamp(selected - cols, 0, tracks.length - 1);
    else if (vkey === 0x28) selected = clamp(selected + cols, 0, tracks.length - 1);
    else if (vkey === 0x21) selected = clamp(selected - page, 0, tracks.length - 1);
    else if (vkey === 0x22) selected = clamp(selected + page, 0, tracks.length - 1);
    else if (vkey === 0x25) selected = clamp(selected - 1, 0, tracks.length - 1);
    else if (vkey === 0x27) selected = clamp(selected + 1, 0, tracks.length - 1);
    else if (vkey === 0x24) selected = 0;
    else if (vkey === 0x23) selected = tracks.length - 1;
    ensureVisible();
    repaint();
    return;
  }

  if (vkey === 0x20) {
    if (selected >= 0 && tracks[selected]) playTrack(tracks[selected], false);
  }
}

function enterKeySearch() {
  if (overlay) return;

  if (isBrowseTab()) {
    var kw = collKeywordOf(browseKind());
    if (kw) {
      collKeyword = kw;
      setStatus('搜索' + browseLabel() + '：' + kw + ' …');
      runBrowseSearch();
    } else {
      startEdit('coll');
    }
    return;
  }

  if (tab !== 1) {
    selectTab(1);
    startEdit('search');
    return;
  }

  if (searchKeyword) {
    setStatus('搜索：' + searchKeyword + ' …');
    runSearch(searchKeyword);
  } else {
    startEdit('search');
  }
}

function on_key_up(vkey) {
  if (vkey === 0x10) shiftDown = false;
  else if (vkey === 0x11) ctrlDown = false;
  else if (vkey === 0x0D && editKind) commitEdit();
  else if (vkey === 0x1B && editKind) cancelEdit();
}

function on_char(code) {
  if (!editKind) return false;
  if (code === 13 || code === 10) { commitEdit(); return true; }
  if (!(code >= 32)) return false;
  var s = String.fromCharCode(code);
  if (keyGuard) {
    var a = keyGuard.toLowerCase(), b = s.toLowerCase();
    keyGuard = '';
    if (a === b) return true;
    editInsert(s);
    return true;
  }
  editInsert(s);
  return true;
}

function refreshLabel() {
  return tab === 0 ? '刷新当前榜单'
    : (isBrowseTab() ? (collMode === 'top' ? '刷新' + collTopName() : '刷新搜索结果')
      : (hotMode ? '刷新热门推荐' : '重新搜索'));
}

function compactContextMenu(x, y) {
  var m = window.CreatePopupMenu();
  m.AppendMenuItem(MF_STRING, 30, '面板设置…' + (lastProblem ? '（有新问题）' : ''));
  m.AppendMenuItem(MF_STRING, 10, refreshLabel());
  var id = m.TrackPopupMenu(x, y);
  if (id === 30) openSettings();
  else if (id === 10) refreshCurrentPage();
  return true;
}

function on_mouse_rbtn_up(x, y) {
  x = toLogical(x);
  y = toLogical(y);

  /* 浮层打开时统一分区：播放列表右键菜单可用，标题栏走原有右键菜单，
     其余吞掉不穿透 */
  if (setOpen || overlay) {
    var ozR = overlayZoneAt(x, y);
    if (ozR === 'right' && L.right) return rightContextMenu(x, y);
    if (ozR === 'title') return compactContextMenu(x, y);
    return true;
  }

  if (y < HEAD_H) return compactContextMenu(x, y);

  /* 右侧播放列表栏：整栏都归它，行内的菜单里再带 foobar2000 原生菜单 */
  if (L.right && L.right.w > 0 && x >= L.right.x) return rightContextMenu(x, y);

  if (inRect(L.board, x, y)) return compactContextMenu(x, y);

  syncMulti();
  var ti = trackAt(x, y);
  if (ti >= 0) {
    selected = ti;
    repaint();
  }

  var mc = multiCount();
  var m = window.CreatePopupMenu();
  if (mc > 0) {
    m.AppendMenuItem(MF_STRING, 3, '加入「' + PLAYLIST_NAME + '」：已勾选 ' + mc + ' 首');
    m.AppendMenuItem(MF_STRING, 9, '下载已勾选的 ' + mc + ' 首（缓存 + 标签）');
    m.AppendMenuItem(MF_STRING, 4, '取消全部勾选');
    m.AppendMenuSeparator();
  }
  if (ti >= 0) {
    m.AppendMenuItem(MF_STRING, 1, '播放：' + tracks[ti].title);
    m.AppendMenuItem(MF_STRING, 2, '加入「' + PLAYLIST_NAME + '」');
    m.AppendMenuItem(MF_STRING, 8, '下载到缓存（嵌入标签）：' + tracks[ti].title);
    m.AppendMenuItem(MF_STRING, 5, '勾选这一行（也可左键点行首方框）');
    m.AppendMenuSeparator();
  }
  if (tracks.length) {
    m.AppendMenuItem(MF_STRING, 6, '全部勾选（' + tracks.length + ' 首）');
  }
  m.AppendMenuItem(MF_STRING, 7, '输入关键词（中文输入法）…');
  m.AppendMenuSeparator();

  if (isBrowseTab()) m.AppendMenuItem(MF_STRING, 19, '网易云' + collTopName() + '（不用关键词）');
  if (tab === 1) {
    m.AppendMenuItem(MF_STRING, 25, '刷新热门推荐（' + hotBoardDef().name + '）');
    m.AppendMenuItem(MF_STRING, 26, '热门推荐换一份榜（热歌 / 飙升 / 新歌）');
  }
  m.AppendMenuItem(MF_STRING, 10, refreshLabel());
  m.AppendMenuSeparator();
  m.AppendMenuItem(MF_STRING, 30, '面板设置…' + (lastProblem ? '（有新问题）' : ''));

  var id = m.TrackPopupMenu(x, y);
  if (!id) return true;

  if (id === 1) playTrack(tracks[ti], false);
  else if (id === 2) playTrack(tracks[ti], true);
  else if (id === 8) pickDownloadQuality(x, y, function (q) { downloadTracks([tracks[ti]], q); });
  else if (id === 9) pickDownloadQuality(x, y, function (q) { downloadTracks(multiList(), q); });
  else if (id === 3) addManyToPlaylist(multiList());
  else if (id === 4) multiClear(false);
  else if (id === 5) multiToggle(ti, false);
  else if (id === 6) multiSelectAll();
  else if (id === 7) promptKeyword(isBrowseTab() ? 'coll' : 'search');
  else if (id === 19) loadRecommend(true);
  else if (id === 25) loadHot(true);
  else if (id === 26) switchHotBoard();
  else if (id === 30) openSettings();
  else if (id === 10) refreshCurrentPage();

  return true;
}

function openSearchAgain() {
  var kw = searchKeyword;
  if (!kw) return;
  hotMode = false;
  computeLayout();
  var token = ++reqSeq;
  busy = true;
  viewMode = 'search';
  tracks = [];
  trackTitle = '搜索：' + kw;
  selected = -1;
  trackScroll = 0;
  setStatus('正在搜索「' + kw + '」…');
  NM.providers.search([platform], kw, 1, 50).then(function (list) {
    if (token !== reqSeq) return;
    busy = false;
    var res = list && list[0];
    trackTitle = '搜索：' + kw;
    tracks = (res && res.ok && res.tracks) || [];
    trackScroll = 0;
    selected = tracks.length ? 0 : -1;
    setStatus(res && res.ok ? ('「' + kw + '」 · ' + tracks.length + ' 首')
                            : ('搜索失败：' + ((res && res.error) || '未知错误')), !(res && res.ok));
  });
}

function init() {
  ['lx.keyword', 'lx.collKeyword.playlist', 'lx.collKeyword.podcast', 'lx.collKeyword.artist']
    .forEach(function (k) { try { setP(k, ''); } catch (e) {} });

  refreshUiScale();
  syncPanelSize();

  enableCharInput();
  applyTheme(true);
  if (!F.head) initTheme();
  logUiScale();

  if (NM.providers.order.indexOf(platform) < 0) platform = 'tx';
  if (QUALITIES.indexOf(qualityAll) < 0) qualityAll = '320k';
  if (qualityHidden && QUALITIES.indexOf(qualityHidden) < 0) qualityHidden = '';
  syncQuality();

  refreshBoards();
  computeLayout();
  try { probeLoadSaved(); } catch (e) {}

  NM.lx.onChange(function () {
    repaint();
  });

  if (tab === 0 && boards.length) loadBoard();
  else if (tab === 1) setTimeout(function () { loadHot(false); }, 60);
  else if (isBrowseTab()) setTimeout(function () { loadRecommend(false); }, 60);

  refreshBackground(true);
  /* 面板刚载入时不会补发 on_playback_new_track：如果正在播的是直链，
     这里按当前 handle 认一次封面，既补背景也补挂载。 */
  setTimeout(function () { try { attachLastTrack('启动'); } catch (eA0) {} }, 0);
  /* 标题栏功能：面板载入时若正在播放，弹幕直接取当前曲目的评论（频谱首帧自启） */
  try { if (fb.IsPlaying) dmkLoadForNow(); } catch (eI) { }
  setTimeout(function () { refreshBackground(false); }, 900);

  startThemeWatch();

  /* 启动时向 Eole 宿主要一次当前深浅：外部面板读不到它的面板属性，
     不问的话只能按 fb2k 配色猜，标题栏按钮切过之后就对不上了。 */
  setTimeout(function () {
    try { window.NotifyOthers('fw_theme_request', true); } catch (e) {}
  }, 900);

  setTimeout(function () {
    NM.lx.loadAll({ delay: 120 }).then(function (runtimes) {
      var ok = (runtimes || []).filter(function (r) { return r.sources; }).length;
      if (ok) setStatus('音源已就绪：' + ok + ' 个脚本可用');
      else {
        setLastProblem('没有可用的音源脚本\n' + sourcesFailText());
        setStatus('没有可用的音源脚本（点状态栏看原因）', true);
      }
      checkOnlineScript({ startup: true });
    }, function (e) {
      setLastProblem('音源加载失败\n' + ((e && e.message) || e) + '\n' + sourcesFailText());
      setStatus('音源加载失败（点状态栏看原因）', true);
      checkOnlineScript({ startup: true });
    });
  }, 200);

  setTimeout(function () {
    pruneCacheIndex();
    cleanPlaylistDeadCache();
    try { lxSweepStaleUrls(true); } catch (eSw2) { }
    try { lxTrimPlaylist(plman.FindPlaylist(PLAYLIST_NAME)); } catch (eTp2) { }
  }, 1200);

  publishCacheDir();
  setTimeout(function () { try { scheduleBioPrefetch(); } catch (eBio) { } }, 3000);
  repaint();
}

/* ===== 播放列表变化：右栏要重建 =====
   签名只看「列表号 + 项数」，重排和改名不会变，靠这些回调补上。 */
function rightTouched() {
  try { rightInvalidate(); } catch (e) { }
  try { repaint(); } catch (e2) { }
}
function on_playlist_switch() { rightTouched(); }
function on_playlists_changed() { rightTouched(); }
function on_playlist_items_added() { rightTouched(); }
function on_playlist_items_removed() { rightTouched(); }
function on_playlist_items_reordered() { rightTouched(); }
function on_playlist_items_replaced() { rightTouched(); }
function on_item_focus_change() {
  try {
    if (!L.right || rightCollapsed) return;
    var fi = -1;
    try { fi = Number(plman.GetPlaylistFocusItemIndex(plman.ActivePlaylist)); } catch (e4) { fi = -1; }
    if (fi >= 0) { rightSel = fi; repaint(); }
  } catch (e3) { }
}

function on_playback_new_track(handle) {
  /* 每次切歌都允许重挂一次：列表项是新 handle，即使 path 和上次一样也得重挂 */
  ATTACH_KEY = '';

  /* 队列轮到的歌不是刚点的那首：按地址把它认回来，顺带把 LAST_PLAY_URL
     指到当前项 —— 广播、封面、ESLyric 三条链路都是靠它判断「这首是不是我们的」。 */
  try {
    var qp = String(handle && handle.Path || '');
    if (qp) {
      var qt = LX_QUEUED[qp.toLowerCase()];
      /* m3u8 推送的项不在 LX_QUEUED 里：按地址在 url 映射里认回来，
         认到后 lastTrack/LAST_PLAY_URL 就位，封面挂载、信息广播都能走通 */
      if (!qt && /^https?:\/\//i.test(qp)) {
        try { qt = lxUrlMapGet(qp); } catch (eUM2) { qt = null; }
      }
      if (qt) { lastTrack = qt; LAST_PLAY_URL = qp; }
    }
  } catch (eQP) { }
  /* 顺手清一遍过期直链（内部有一分钟节流，不会每次都真扫） */
  setTimeout(function () {
    try { lxSweepStaleUrls(false); } catch (eSw) { }
    /* 再裁一次条数：本地文件没有过期时间，只能按条数兜住 */
    try { lxTrimPlaylist(plman.FindPlaylist(PLAYLIST_NAME)); } catch (eTp) { }
  }, 1500);
  setTimeout(function () { refreshBackground(true); }, 0);
  try { pushCoverForHandle(handle); } catch (e) {}
  /* 直链项：切歌当下就开始找封面，别等 700ms 的兜底；重复调用会被 pending 挡掉 */
  setTimeout(function () { try { attachLastTrack('切歌-立即'); } catch (eA0) {} }, 0);
  /* 流播换歌时封面往往还在下载/还没落盘，隔一下再补挂一次。
     已经挂上的会被 ATTACH_KEY 挡掉，不会重复写。 */
  setTimeout(function () { try { attachLastTrack('切歌'); } catch (e2) {} }, 700);
  /* 流播项的 %artist% 恒空，ESLyric 自己搜不到词：换歌后把手上的歌手 / 歌名
     直接喂给它（RequestLyric）。本地文件不走这条，它有真标签。 */
  setTimeout(function () { try { eslAutoRequest(0); } catch (e3) {} }, 800);
  /* 同一时刻把曲目信息广播给皮肤里的其他面板（列表 / 标题栏都用得上） */
  setTimeout(function () { try { lxPublishNow(0); } catch (e4) {} }, 900);
  try { scheduleBioPrefetch(); } catch (eBP) {}
  ensureProgressTimer();   /* 切歌 = 开始播放，挂上进度刷新表 */
  /* 播放的是第三方 / 普通列表时，右栏自动跟到“当前播放”；
     缓存、试听列表本身不抢右栏。 */
  setTimeout(function () { try { autoFollowPlayingPlaylist(); } catch (eAF) {} }, 0);
  /* 已经打开的评论 / 简介浮层跟随新曲目，避免停留在上一首的内容 */
  setTimeout(function () { try { refreshOpenOverlayForPlayback(); } catch (eOV) {} }, 0);
  /* 下一首如果是直链，提前把封面下载好并挂到它的 handle 上；
     300ms 先跑一次，2.5s 再兜一次（第一次还在跑时 key 会挡住重复请求）。 */
  setTimeout(function () { try { prefetchNextCover(); } catch (ePF) {} }, 300);
  setTimeout(function () { try { prefetchNextCover(); } catch (ePF2) {} }, 2500);
  publishCacheDir();
  /* 标题栏功能：频谱拾色换封面、弹幕换评论（各自内部有 token 防串台） */
  setTimeout(function () { try { hspecCoverRequest(true); } catch (eSp) {} }, 0);
  setTimeout(function () { try { dmkLoadForNow(); } catch (eDm) {} }, 0);
  repaint();
}

function on_playback_starting(cmd, is_paused) {
  ensureProgressTimer();
  setTimeout(function () { refreshBackground(false); }, 120);
}

function on_playback_stop(reason) {
  stopProgressTimer();
  repaint();   /* 停止后右侧播放行的高亮 / 进度条要清掉 */
}

/* 进度排：每秒只刷那一条（拖动中的重绘由 mouse_move 负责，不冲突） */
function on_playback_time(time) {
  if (setOpen || overlay) return;
  for (var row = 1; row <= 2; row++) {
    var r = headRowRect(row);
    if (r && r.feat === 'seek') repaintHead(r);
  }
}

/* 播放 / 暂停按钮的图标状态 */
function on_playback_pause(state) {
  if (state) stopProgressTimer(); else ensureProgressTimer();
  if (setOpen || overlay) return;
  for (var row = 1; row <= 2; row++) {
    var r = headRowRect(row);
    if (r && r.feat === 'ctrl') repaintHead(r);
  }
}

/* 外部改音量（托盘滑块 / 媒体键等）时刷新控制排的滑块 */
function on_volume(value) {
  if (setOpen || overlay) return;
  for (var row = 1; row <= 2; row++) {
    var r = headRowRect(row);
    if (r && r.feat === 'ctrl') repaintHead(r);
  }
}

/* 外部改播放模式（fb2k 菜单等）时刷新循环按钮的高亮态 */
function on_playback_order_changed(new_order) {
  if (setOpen || overlay) return;
  for (var row = 1; row <= 2; row++) {
    var r = headRowRect(row);
    if (r && r.feat === 'ctrl') repaintHead(r);
  }
}

function on_script_unload() {
  stopThemeWatch();
  stopEditBlink();
  if (BIO_PREFETCH_TIMER) { clearTimeout(BIO_PREFETCH_TIMER); BIO_PREFETCH_TIMER = 0; }
  if (PROG_TIMER) { clearInterval(PROG_TIMER); PROG_TIMER = 0; }
  if (bgFxTimer) { clearTimeout(bgFxTimer); bgFxTimer = 0; }
  if (themeTimer) { clearTimeout(themeTimer); themeTimer = 0; }
  if (brandClickTimer) { clearTimeout(brandClickTimer); brandClickTimer = 0; }
  if (footClickTimer) { clearTimeout(footClickTimer); footClickTimer = 0; }
  if (hspec && hspec.timer) { clearInterval(hspec.timer); hspec.timer = 0; }
  dmkStop();
  dmk.rows[0] = null;
  dmk.rows[1] = null;
  disposeObj(dmkImg);
  dmkImg = null; dmkG = null;
  if (coverMemSaveTimer) {
    clearTimeout(coverMemSaveTimer);
    coverMemSaveTimer = 0;
    try { coverCacheSave(); } catch (eSave) { }
  }
  if (CVR_IDX_TIMER) {
    clearTimeout(CVR_IDX_TIMER);
    CVR_IDX_TIMER = 0;
  }
  try { cvrIndexSave(); } catch (eSave2) { }
  disposeObj(brandLogo);
  brandLogo = null;
  brandLogoChecked = false;
}

init();
