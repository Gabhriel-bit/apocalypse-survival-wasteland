// A tela do FTB Quests de mentira, para livro_tablet.test.js: só o necessário de Panel, QuestScreen e QuestPanel, com as contas do mod (alinhado, zoom, vista guardada).
var global = {}, LLAM = [], RELOJ = 1000000, ERRORES = []
var console = { error: function (m) { ERRORES.push(String(m)) }, warn: function (m) {}, info: function (m) {} }
Date.now = function () { return RELOJ }
var CLASES = { 'net.minecraft.resources.ResourceLocation': function (a, b) { this.id = a + ':' + b }, 'com.mojang.blaze3d.systems.RenderSystem': { enableBlend: function () {}, defaultBlendFunc: function () {} }, 'net.minecraft.Util': { getNanos: function () { return RELOJ * 1000000 } } }
var Java = { loadClass: function (n) { if (!CLASES[n]) throw 'classe desconhecida ' + n; return CLASES[n] } }, Platform = { isClientEnvironment: function () { return true } }, ForgeEvents
var LAPIZ = { blit: function (t, x, y, w, h) { LLAM.push(['b', x, y, w, h]) }, fill: function (a, b, c, d, cor) { LLAM.push(['f', a, b, c, d, cor]) } }
function Lista(a) { this.a = a || [] }
Lista.prototype = { size: function () { return this.a.length }, get: function (i) { if (!(i in this.a)) throw 'fora da lista ' + i; return this.a[i] }, add: function (i, w) { if (arguments.length == 1) this.a.push(i); else this.a.splice(i, 0, w); return true } }
function Texto(s, c) { this.s = s; this.c = c === undefined ? null : c }
Texto.prototype = { getString: function () { return this.s }, getStyle: function () { var c = this.c; return { getColor: function () { return c } } }, color: function (c) { return new Texto(this.s, c) } }
var Text = { of: function (s) { return new Texto(String(s)) } }, ANCHO = 0
function Wid(p, n) { this.parent = p; this.n = n || 'Widget'; this.posX = this.posY = this.width = this.height = 0; this.sx = this.sy = 0; this.ws = new Lista(); this.t = new Texto(''); this.capa = 'FOREGROUND' }
Wid.prototype = {
  toString: function () { return this.n }, getWidgets: function () { return this.ws }, getTitle: function () { return this.t }, setTitle: function (t) { this.t = t; return this }, isMouseOver: function () { return false }, getDrawLayer: function () { return this.capa }, setDrawLayer: function (c) { this.capa = c },
  setPosAndSize: function (x, y, w, h) { this.posX = x; this.posY = y; this.width = w; this.height = h; return this }, setPos: function (x, y) { this.posX = x; this.posY = y }, getX: function () { return this.posX + (this.parent ? this.parent.getX() - this.parent.sx : 0) }, getY: function () { return this.posY + (this.parent ? this.parent.getY() - this.parent.sy : 0) },
  getScrollX: function () { return this.sx }, getScrollY: function () { return this.sy }, setScrollX: function (v) { this.sx = v }, setScrollY: function (v) { this.sy = v }, alignWidgets: function () {} }
CLASES['dev.ftb.mods.ftblibrary.ui.Widget'] = Wid; CLASES['dev.ftb.mods.ftblibrary.ui.Widget$DrawLayer'] = { BACKGROUND: 'BACKGROUND' }
function Pantalla(q) { this.q = q } Pantalla.prototype = { getGui: function () { return this.q } }
CLASES['dev.ftb.mods.ftblibrary.ui.ScreenWrapper'] = Pantalla
CLASES['net.minecraft.network.chat.Component'] = { literal: function (s) { return new Texto(s) }, translatable: function (k) { return new Texto({ 'gui.apocalypse_livro.progress': '{a} of {b} done' }[k] || k) } }
CLASES['net.minecraft.client.Minecraft'] = { getInstance: function () { return { player: {}, font: { width: function (s) { if (typeof s != 'string') throw 'largura ambígua'; return s.length * 6 } } } } }
function JavaAdapter(C, m, p) { var w = new C(p), k; for (k in m) w[k] = m[k]; return w }
ForgeEvents = { onEvent: function (n, f) { if (n.indexOf('Render$Pre') > 0) PINTA = f } }; var PINTA = null, FIJADA = false, HECHAS = {}
LAPIZ.drawWordWrap = function (f, t, x, y, w, c) { LLAM.push(['t', x, y, t.getString(), c]) }

var CAPS = []
function Capitulo(id, tit, qs) { var c = this; this.id = id; this.tit = tit; this.qs = qs; CAPS.push(this); qs.forEach(function (q) { arma(q, c) }) }
// quest do FTB: deps e etapa saem pelo NBT de writeData, como no mod; oculta = escondida até cumprir as dependências
function arma(q, cap) {
  q.getChapter = function () { return cap }; q.getCodeString = function () { return q.id }
  q.getRewards = function () { return new Lista(q.etapa ? [{ writeData: function (t) { t.d.stage = q.etapa } }] : []) }
  q.writeData = function (t) { t.d.dependencies = q.deps || [] }
}
function Etiqueta() { this.d = {} }
Etiqueta.prototype = { getString: function (k) { return this.d[k] || '' }, getList: function (k) { var a = this.d[k] || []; return { size: function () { return a.length }, getString: function (i) { return a[i] } } } }
CLASES['net.minecraft.nbt.CompoundTag'] = Etiqueta
var FIJAS = [], ARCHIVO = { selfTeamData: { isChapterPinned: function () { return FIJADA }, isCompleted: function (o) { return !!HECHAS[o.id] }, canStartTasks: function (o) { return (o.deps || []).every(function (d) { return HECHAS[d] }) }, isQuestPinned: function (j, id) { return FIJAS.indexOf(id) >= 0 }, getPinnedQuestIds: function () { return { isEmpty: function () { return FIJAS.length == 0 } } } }, getAllChapters: function () { return new Lista(CAPS) }, getVisibleChapters: function () { return new Lista(CAPS) } }
CLASES['dev.ftb.mods.ftbquests.client.ClientQuestFile'] = { INSTANCE: ARCHIVO }
Capitulo.prototype = { getTitle: function () { return new Texto(this.tit) }, getQuests: function () { return new Lista(this.qs) }, getQuestFile: function () { return ARCHIVO } }
function Libro(W, H, cap) {
  Wid.call(this, null, 'QuestScreen'); this.width = W; this.height = H; this.zoom = 16; this.cap = cap; this.vista = false
  this.questPanel = new Wid(this, 'QuestPanel'); this.lista = new Wid(this, 'ChapterPanel'); this.otherButtonsTopPanel = new Wid(this, 'OtherButtonsPanelTop'); this.otherButtonsBottomPanel = new Wid(this, 'OtherButtonsPanelBottom'); this.viewQuestPanel = new Wid(this, 'ViewQuestPanel')
  this.ws.a = [this.questPanel, this.lista, new Wid(this, 'ExpandChaptersButton'), this.otherButtonsBottomPanel, this.otherButtonsTopPanel]
  this.otherButtonsTopPanel.setPosAndSize(W - 20, 1, 20, 60); this.otherButtonsBottomPanel.setPosAndSize(W - 20, H - 61, 20, 60); this.sel(cap); this.titulos()
}
Libro.prototype = Object.create(Wid.prototype)
Libro.prototype.titulos = function () { var i, w; this.lista.ws.a = []; for (i = -1; i < CAPS.length; i++) { w = new Wid(this.lista, 'ChapterButton'); w.t = new Texto(i < 0 ? 'Campaign: Project Lazarus' : CAPS[i].tit); this.lista.ws.a.push(w) } this.lista.setPosAndSize(FIJADA ? 0 : -150, 0, 150, this.height) }
Libro.prototype.sel = function (cap) { var p = this.questPanel; this.cap = cap; p.ws.a = cap.qs.map(function (q) { var w = new Wid(p, 'QuestButton'); w.q = q; w.moveAndDeleteFocus = function () { return q }; w.shouldDraw = function () { return !q.oculta }; return w }); this.reset() }
Libro.prototype.reset = function () { var s = this, p = this.questPanel, bs = this.zoom * 1.5, bp = bs * 0.35, x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9
  this.cap.qs.forEach(function (q) { x0 = Math.min(x0, q.x - .5); y0 = Math.min(y0, q.y - .5); x1 = Math.max(x1, q.x + .5); y1 = Math.max(y1, q.y + .5) }); x0 -= 40; y0 -= 30; x1 += 40; y1 += 30
  s.x0 = x0; s.y0 = y0; s.paso = bs + bp; p.ws.a.forEach(function (w) { w.setPosAndSize(Math.round((w.q.x - x0 - .5) * (bs + bp) + bp / 2), Math.round((w.q.y - y0 - .5) * (bs + bp) + bp / 2), Math.round(bs), Math.round(bs)) })
  p.setPosAndSize(20, 1, this.width - 40, this.height - 2); p.sx = ((x1 - x0) * (bs + bp) - p.width) / 2; p.sy = ((y1 - y0) * (bs + bp) - p.height) / 2 }
Libro.prototype.centro = function () { return [(this.width / 2 - this.questPanel.getX() + this.questPanel.sx) / this.paso + this.x0, (this.height / 2 - this.questPanel.getY() + this.questPanel.sy) / this.paso + this.y0] }
Libro.prototype.getZoom = function () { return this.zoom }
Libro.prototype.addZoom = function (u) { var z = Math.max(4, Math.min(28, this.zoom + u * 4)), c = this.centro(); if (z == this.zoom) return; this.zoom = z; this.reset(); this.questPanel.sx = (c[0] - this.x0) * this.paso - this.questPanel.width / 2; this.questPanel.sy = (c[1] - this.y0) * this.paso - this.questPanel.height / 2 }
Libro.prototype.isViewingQuest = function () { return this.vista }
Libro.prototype.updateGui = function () {}
Libro.prototype.rehace = function () { this.ws.a = [this.questPanel, this.lista, new Wid(this, 'ExpandChaptersButton'), this.otherButtonsBottomPanel, this.otherButtonsTopPanel]; this.titulos() }
Libro.prototype.open = function (cap) { this.abierto = cap.id; this.vista = false; if (this.cap != cap) this.sel(cap) }
