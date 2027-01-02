// Livro de quests como a tela do tablet de campo. Só no cliente, só aparência: não lê nem grava tarefas, prêmios ou posições guardadas.
// O tema (assets/ftbquests/ftb_quests_theme.txt) põe fundo, moldura, cartões e cores. Este script acrescenta o que o tema não pode:
// cabeçalho com avanço e legenda, casas dos itens, lugar e zoom do capítulo, e em que capítulo o livro abre (o do objetivo que
// o tablet mostra). global.LIVRO = false desliga e fica só o tema.
// Armadilhas: o Rhino perde um `var` ao sair do bloco (tudo se declara no alto) e drawString é ambíguo (vai drawWordWrap).

global.LIVRO = true
var LIB = { j: null, erro: '', cap: '', clave: '', ult: 0, abre: 0, vista: { ok: false }, prog: { t: 0, a: 0, b: 0, c: '' }, tit: '', ns: 0, n: 0, visto: 0, conta: false, vis: 0, arq: null, alvo: '', obj: null, fins: [], quests: {}, semAlvo: false }
const LIB_Y = 30, LIB_PIE = 10, LIB_COL = 20, LIB_MARCA = -4321

function libErro(onde, e) {
  if (LIB.erro) return
  LIB.erro = onde + ': ' + e
  global.LIVRO = false
  console.error('[Apocalypse] livro: ' + LIB.erro)
}

function libJ() {
  var j, RL, t
  if (LIB.j) return LIB.j
  RL = Java.loadClass('net.minecraft.resources.ResourceLocation')
  t = {};
  ['boton', 'boton_sobre', 'casilla', 'rejilla', 'check', 'lock', 'alert'].forEach(n => { t[n] = new RL('apocalypse', 'textures/gui/livro/' + n + '.png') })
  j = { mc: Java.loadClass('net.minecraft.client.Minecraft').getInstance(), RS: Java.loadClass('com.mojang.blaze3d.systems.RenderSystem'), C: Java.loadClass('net.minecraft.network.chat.Component'),
    W: Java.loadClass('dev.ftb.mods.ftblibrary.ui.Widget'), SW: Java.loadClass('dev.ftb.mods.ftblibrary.ui.ScreenWrapper'), Tag: Java.loadClass('net.minecraft.nbt.CompoundTag'), Arq: Java.loadClass('dev.ftb.mods.ftbquests.client.ClientQuestFile'), Capa: Java.loadClass('dev.ftb.mods.ftblibrary.ui.Widget$DrawLayer'), t: t }
  LIB.j = j
  return j
}

function libTxt(g, t, x, y, cor) {
  var f = libJ().mc.font
  g.drawWordWrap(f, t, Math.round(x) + 1, Math.round(y) + 1, 9999, 0xFF101414 | 0)
  g.drawWordWrap(f, t, Math.round(x), Math.round(y), 9999, cor | 0)
}
function libLarg(t) { return Number(libJ().mc.font.width(t.getString())) }

// widget próprio: só desenha, não recebe cliques nem aparece nas dicas
function libPieza(panel, fondo, dibuja) {
  var J = libJ(), w = new JavaAdapter(J.W, {
    draw: function (g, tema, x, y, an, al) {
      if (!global.LIVRO) return
      try { J.RS.enableBlend(); J.RS.defaultBlendFunc(); dibuja(g, Number(x), Number(y)) } catch (e) { libErro('dibujo', e) }
    }
  }, panel)
  if (fondo) w.setDrawLayer(J.Capa.BACKGROUND)
  return w
}
function libLista(q) {      // o campo chapterPanel não é público: procura-se entre os painéis da tela
  var ws = q.getWidgets(), i
  for (i = 0; i < ws.size(); i++) if (String(ws.get(i)) == 'ChapterPanel') return ws.get(i)
  throw 'ChapterPanel?'
}
function libFalta(lista, i) { return lista.size() == 0 || Number(lista.get(i).posX) != LIB_MARCA }

function libCapitulo(q) {
  var ws = q.questPanel.getWidgets()
  return ws.size() == 0 ? undefined : ws.get(0).moveAndDeleteFocus().getChapter()
}

function libFondo(g, q) {
  var W = Number(q.width), H = Number(q.height), J = libJ(), ps = [q.otherButtonsTopPanel, q.otherButtonsBottomPanel], i, k, ws, b
  if (global.suciedadDibuja) global.suciedadDibuja(g, 0, 0, W, H)
  J.RS.enableBlend()
  g.blit(J.t.rejilla, Math.floor(W / 2) - 24, 1, 48, 6, 0, 0, 48, 6, 48, 6)
  for (i = 0; i < 2; i++) {
    ws = ps[i].getWidgets()
    for (k = 0; k < ws.size(); k++) { b = ws.get(k); g.blit(b.isMouseOver() ? J.t.boton_sobre : J.t.boton, Number(b.getX()) + 1, Number(b.getY()), 18, 18, 0, 0, 18, 18, 18, 18) }
  }
}

function libAvance(q, cap) {
  var P = LIB.prog, agora = Date.now(), id = String(cap.id), eq, qs, i, a = 0
  if (P.c == id && agora - P.t < 500) return P
  eq = cap.getQuestFile().selfTeamData; qs = cap.getQuests()
  for (i = 0; i < qs.size(); i++) if (eq.isCompleted(qs.get(i))) a++
  P.c = id; P.t = agora; P.a = a; P.b = Number(qs.size())
  return P
}

function libCabeza(g, q) {
  var cap = libCapitulo(q), J = libJ(), W = Number(q.width), x0 = (q.isViewingQuest() ? LIB_COL : libIzq(q)) + 3, y = 9, P, t, x, b = 54, xs, itens, i, w, fim
  if (cap == undefined) return
  P = libAvance(q, cap)
  g.fill(x0 - 1, y, W - 19, y + 18, 0xFF1A2221 | 0); g.fill(x0 - 1, y + 18, W - 19, y + 19, 0xFF4A5C5A | 0)
  t = J.C.literal(String(cap.getTitle().getString())); x = x0 + 6; libTxt(g, t, x, y + 5, 0xFFFFBE5A); x += libLarg(t) + 9
  g.fill(x, y + 6, x + b, y + 11, 0xFF000000 | 0)
  if (P.b > 0 && P.a > 0) g.fill(x + 1, y + 7, x + 1 + Math.max(1, Math.round((b - 2) * P.a / P.b)), y + 10, 0xFFFFBE5A | 0)
  t = J.C.literal(String(J.C.translatable('gui.apocalypse_livro.progress').getString()).replace('{a}', String(P.a)).replace('{b}', String(P.b)))
  x += b + 5; libTxt(g, t, x, y + 5, 0xFF8C948A); fim = x + libLarg(t) + 8
  xs = W - 26; itens = ['reward', 'alert', 'locked', 'lock', 'done', 'check', 'now', '']      // legenda, da direita para a esquerda; se não couber, é cortada
  for (i = 0; i < 8; i += 2) {
    t = J.C.translatable('gui.apocalypse_livro.' + itens[i]); w = libLarg(t)
    if (xs - w - 11 < fim) return
    xs -= w; libTxt(g, t, xs, y + 5, 0xFFE2DCCE); xs -= 11
    if (itens[i + 1]) g.blit(J.t[itens[i + 1]], xs, y + 4, 9, 9, 0, 0, 9, 9, 9, 9)
    else { g.fill(xs, y + 4, xs + 8, y + 12, 0xFF181208 | 0); g.fill(xs + 1, y + 5, xs + 7, y + 11, 0xFFFFBE5A | 0) }
    xs -= 8
  }
}

function libIzq(q) {      // borda esquerda do capítulo: a lista fixa ocupa lugar; a que aparece com o mouse, não
  var cap = libCapitulo(q), fija = cap != undefined && cap.getQuestFile().selfTeamData.isChapterPinned(libJ().mc.player)
  return fija ? Number(libLista(q).width) : LIB_COL
}

function libTitulos(q, cap) {      // o mod escreve os grupos em cinza fixo e os capítulos em branco: ganham cor própria e espaço à direita
  var J = libJ(), lista = libLista(q), ws = lista.getWidgets(), id = String(cap.id), i, w, s, cor, atual = String(cap.getTitle().getString()), feitos = {}, arq = cap.getQuestFile(), eq = arq.selfTeamData, cs
  if (ws.size() == 0) return
  if (LIB.tit == id && ws.get(0).getTitle().getStyle().getColor() != null) return
  cs = arq.getVisibleChapters(eq)
  for (i = 0; i < cs.size(); i++) feitos[String(cs.get(i).getTitle().getString())] = Boolean(eq.isCompleted(cs.get(i)))
  for (i = 0; i < ws.size(); i++) {
    w = ws.get(i); s = String(w.getTitle().getString()).trim(); cor = '#DED8CA'
    if (s in feitos) cor = s == atual ? '#FFBE5A' : feitos[s] ? '#9CC47A' : '#DED8CA'
    else if (i > 0) cor = '#BCB6A4'
    w.setTitle(Text.of(s + '  ').color(cor))
  }
  LIB.tit = id
  lista.alignWidgets()
}

// O capítulo e a quest em que o jogador está: a conta de tabObjetivo (server_scripts/tablet_campo.js) feita com a cópia do livro que o cliente tem.
function libGuarda(o) { var J = libJ(), t = new J.Tag(); o.writeData(t); return t }
function libLeLivro(arq) {      // fins de capítulo (prêmio capN_ok) e quests por código: uma vez por livro recebido do servidor
  var cs, qs, rs, i, k, n, m
  if (LIB.arq == arq) return
  LIB.arq = arq; LIB.alvo = ''; LIB.clave = ''; LIB.obj = null; LIB.fins = []; LIB.quests = {}
  cs = arq.getAllChapters()
  for (i = 0; i < cs.size(); i++) {
    qs = cs.get(i).getQuests()
    for (k = 0; k < qs.size(); k++) {
      LIB.quests[String(qs.get(k).getCodeString())] = qs.get(k)
      rs = qs.get(k).getRewards()
      for (n = 0; n < rs.size(); n++) { m = /^cap(\d+)_ok$/.exec(String(libGuarda(rs.get(n)).getString('stage'))); if (m) LIB.fins.push({ n: Number(m[1]), q: qs.get(k) }) }
    }
  }
  LIB.fins.sort((a, b) => a.n - b.n)
}
function libCaminho(eq, q, visto) {      // primeira quest que dá para fazer agora no caminho até q
  var id = String(q.getCodeString()), ds, i, o, r
  if (visto[id] || eq.isCompleted(q)) return null
  visto[id] = true
  if (eq.canStartTasks(q)) return q
  ds = libGuarda(q).getList('dependencies', 8)
  for (i = 0; i < ds.size(); i++) { o = LIB.quests[String(ds.getString(i))]; r = o ? libCaminho(eq, o, visto) : null; if (r != null) return r }
  return null
}
function libObjetivo(eq) {
  var eu = libJ().mc.player, k, i, r
  if (!eq.getPinnedQuestIds(eu).isEmpty()) for (k in LIB.quests) if (eq.isQuestPinned(eu, LIB.quests[k].id) && !eq.isCompleted(LIB.quests[k])) return LIB.quests[k]
  for (i = 0; i < LIB.fins.length; i++) { r = libCaminho(eq, LIB.fins[i].q, {}); if (r != null) return r }
  return null
}
function libAbre(q) {      // ao abrir: vai ao capítulo do objetivo. Se ele não mudou desde a última vez, fica onde o jogador deixou
  var arq = libJ().Arq.INSTANCE, cap, id
  if (arq == null) return
  libLeLivro(arq)
  LIB.obj = libObjetivo(arq.selfTeamData)
  if (LIB.obj == null || q.isViewingQuest()) return      // aberto já numa quest (aviso, link): respeita
  cap = LIB.obj.getChapter(); id = String(cap.id)
  if (LIB.alvo == id) return
  LIB.alvo = id
  q.open(cap, false)
}
function libTentaAbrir(q) {      // se falhar, o livro abre onde o mod quiser e a tela do tablet continua
  try { libAbre(q) } catch (e) { LIB.obj = null; if (!LIB.semAlvo) { LIB.semAlvo = true; console.error('[Apocalypse] livro: capitulo do objetivo: ' + e) } }
}

function libVisiveis(q) { var ws = q.questPanel.getWidgets(), i, n = 0; for (i = 0; i < ws.size(); i++) if (ws.get(i).shouldDraw()) n++; return n }
function libCaixa(q) {      // caixa das quests à vista na folha, em pixels do zoom de agora; as escondidas também são widgets e não contam
  var ws = q.questPanel.getWidgets(), r = [1e9, 1e9, -1e9, -1e9], i, w, todas = libVisiveis(q) == 0
  for (i = 0; i < ws.size(); i++) { w = ws.get(i); if (!todas && !w.shouldDraw()) continue; r[0] = Math.min(r[0], Number(w.posX)); r[1] = Math.min(r[1], Number(w.posY)); r[2] = Math.max(r[2], Number(w.posX) + Number(w.width)); r[3] = Math.max(r[3], Number(w.posY) + Number(w.height)) }
  return r
}

function libLugar(q) {      // o mod muda a folha de lugar ao trocar de zoom ou de capítulo: volta ao lugar sem mover o que se olha
  var p = q.questPanel, x = libIzq(q) + 1, y = LIB_Y, w = Number(q.width) - LIB_COL - x, h = Number(q.height) - LIB_PIE - y, px = Number(p.posX), py = Number(p.posY)
  if (px == x && py == y && Number(p.width) == w && Number(p.height) == h) return
  p.setScrollX(Number(p.getScrollX()) + x - px); p.setScrollY(Number(p.getScrollY()) + y - py); p.setPosAndSize(x, y, w, h)
}

function libFoco(q) {      // centro da quest em que o jogador está neste capítulo: o objetivo ou a primeira que dá para fazer
  var ws = q.questPanel.getWidgets(), eq = libCapitulo(q).getQuestFile().selfTeamData, alvo = LIB.obj == null ? '' : String(LIB.obj.id), r = null, i, w, o
  for (i = 0; i < ws.size(); i++) {
    w = ws.get(i); o = w.moveAndDeleteFocus()
    if (!w.shouldDraw() || LIB.quests[String(o.getCodeString ? o.getCodeString() : '')] == undefined) continue
    if (String(o.id) != alvo && (r != null || eq.isCompleted(o) || !eq.canStartTasks(o))) continue
    r = [Number(w.posX) + Number(w.width) / 2, Number(w.posY) + Number(w.height) / 2]
    if (String(o.id) == alvo) return r
  }
  return r
}
function libEixo(a, b, tam, foco) { return b - a <= tam - 12 || foco == undefined ? (a + b) / 2 : Math.max(a + tam / 2 - 6, Math.min(b - tam / 2 + 6, foco)) }

function libEncaja(q) {      // o maior zoom em que o que está à vista cabe, centrado; se nem no menor couber, em volta de onde o jogador está
  var f, p = q.questPanel, r = libCaixa(q), z0 = Number(q.getZoom()), w = Number(p.width) - 12, h = Number(p.height) - 12, zs = [28, 24, 20, 16, 12], i, k, z = 12
  for (i = 0; i < 5; i++) { k = zs[i] / z0; if ((r[2] - r[0]) * k <= w && (r[3] - r[1]) * k <= h) { z = zs[i]; break } }
  if (z != z0) { q.addZoom((z - z0) / 4); libLugar(q); r = libCaixa(q) }
  f = libFoco(q) || []
  p.setScrollX(libEixo(r[0], r[2], Number(p.width), f[0]) - Number(p.width) / 2); p.setScrollY(libEixo(r[1], r[3], Number(p.height), f[1]) - Number(p.height) / 2)
}

function libCasillas(q) {
  var vs, i, k, c, ps, p
  if (!q.isViewingQuest()) return
  vs = q.viewQuestPanel.getWidgets()
  for (i = 0; i < vs.size(); i++) {
    if (String(vs.get(i)) != 'ContentPanel') continue
    ps = vs.get(i).getWidgets()
    for (k = 0; k < ps.size(); k++) { p = ps.get(k); if (String(p) == 'TasksPanel' || String(p) == 'RewardsPanel') libCasillasDe(p) }
  }
}
function libCasillasDe(p) {
  var ws = p.getWidgets(), w, i
  if (ws.size() == 0) return
  for (i = 0; i < ws.size(); i++) if (ws.get(i).getDrawLayer() == libJ().Capa.BACKGROUND) return
  w = libPieza(p, true, (g, x, y) => { libCasillasDibuja(g, p) })
  w.setPosAndSize(0, 0, Number(p.width), Number(p.height)); ws.add(0, w)
}
function libCasillasDibuja(g, p) {
  var ws = p.getWidgets(), i, w
  for (i = 0; i < ws.size(); i++) { w = ws.get(i); if (Number(w.width) == 18 && Number(w.height) == 18 && Number(w.posX) >= 0) g.blit(libJ().t.casilla, Number(w.getX()), Number(w.getY()), 18, 18, 0, 0, 18, 18, 18, 18) }
}

function libAntes(ev) {
  var s = ev.getScreen(), J = libJ(), q, ws, w, cap, agora = Date.now(), chave, p, V = LIB.vista
  if (!(s instanceof J.SW)) return
  q = s.getGui()
  if (q.questPanel == undefined || q.viewQuestPanel == undefined) return      // outra tela do FTB
  LIB.n++
  if (agora - LIB.visto > 400) { LIB.conta = true; libTentaAbrir(q) }
  LIB.visto = agora
  q.updateGui(ev.getMouseX(), ev.getMouseY(), ev.getPartialTick())            // se for preciso refazer os botões, que seja agora e não no meio do desenho
  ws = q.getWidgets()
  if (libFalta(ws, 0)) {
    w = libPieza(q, true, (g, x, y) => { libFondo(g, q) }); w.setPosAndSize(LIB_MARCA, 0, 1, 1); ws.add(0, w)
    w = libPieza(q, false, (g, x, y) => { libCabeza(g, q) }); w.setPosAndSize(LIB_MARCA, 0, 1, 1); ws.add(w)
  }
  p = q.otherButtonsTopPanel; if (Number(p.posY) != LIB_Y) p.setPos(Number(p.posX), LIB_Y)
  p = q.otherButtonsBottomPanel; if (Number(p.posY) != Number(q.height) - Number(p.height) - 13) p.setPos(Number(p.posX), Number(q.height) - Number(p.height) - 13)
  cap = libCapitulo(q)
  if (cap == undefined) return
  libTitulos(q, cap)
  libLugar(q)
  if (LIB.conta || LIB.cap != String(cap.id)) { LIB.conta = false; LIB.cap = String(cap.id); LIB.vis = libVisiveis(q) }
  chave = [String(cap.id), LIB.vis, Number(q.width), Number(q.height), libIzq(q)].join('|')
  if (agora - LIB.ult > 400) LIB.abre = agora                                  // recém-aberto: o mod repõe a vista dele no primeiro tick
  if (chave != LIB.clave) { LIB.clave = chave; V.ok = false; libEncaja(q) }
  else if (agora - LIB.abre < 150 && V.ok) {
    if (Number(q.getZoom()) != V.z) { q.addZoom((V.z - Number(q.getZoom())) / 4); libLugar(q) }
    q.questPanel.setScrollX(V.x); q.questPanel.setScrollY(V.y)
  } else if (agora - LIB.abre < 150) libEncaja(q)
  if (agora - LIB.abre >= 150) { V.ok = true; V.z = Number(q.getZoom()); V.x = Number(q.questPanel.getScrollX()); V.y = Number(q.questPanel.getScrollY()) }
  LIB.ult = agora
  libCasillas(q)
}

if (Platform.isClientEnvironment()) {
  ForgeEvents.onEvent('net.minecraftforge.client.event.ScreenEvent$Render$Pre', event => {
    var t
    if (!global.LIVRO) return
    try { t = Number(Java.loadClass('net.minecraft.Util').getNanos()); libAntes(event); LIB.ns += Number(Java.loadClass('net.minecraft.Util').getNanos()) - t } catch (e) { libErro('pantalla', e) }
  })
  global.LIVRO_ESTADO = () => ({ erro: LIB.erro, vezes: LIB.n, us: LIB.n ? LIB.ns / LIB.n / 1000 : 0, clave: LIB.clave, vista: LIB.vista })
}
