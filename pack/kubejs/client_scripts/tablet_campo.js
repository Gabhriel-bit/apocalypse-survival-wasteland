// Apocalypse Survival - Tela do Field Tablet. Usa apoc_tela.js; os dados vêm de server_scripts/tablet_campo.js.
// Abas: Now (um objetivo só), Story (atos), Crew. Map só aparece se o mapa de papel existir (global.mapaAbrir) e
// abre aquele mapa: o tablet não desenha outro.

const $TabQuests = Java.loadClass('dev.ftb.mods.ftbquests.client.ClientQuestFile')
const $TabEnvia = Java.loadClass('dev.ftb.mods.ftbquests.net.SubmitTaskMessage')
const $TabPremios = Java.loadClass('dev.ftb.mods.ftbquests.net.ClaimAllRewardsMessage')
const $TabLingua = Java.loadClass('net.minecraft.locale.Language')
const TBC = { d: null, aba: 'now', pedido: 0, ato: -1, tq: {}, marcou: {}, premio: 0, premioN: -1 }
const TBC_G = { w: 380, h: 228, x: 92, y: 32, lw: 272 }
const TBC_ABAS = ['now', 'story', 'crew']

// Marcas da história: uma a mais por ato, nunca saem. x, y na tela; u, v na folha tablet_marcas.
const TBC_MARCAS = [
  { ato: 1, x: 12, y: 172, w: 72, h: 46, u: 0, v: 0 },
  { ato: 3, x: 348, y: 0, w: 32, h: 28, u: 74, v: 0 },
  { ato: 5, x: 64, y: 0, w: 48, h: 14, u: 0, v: 48 },
  { ato: 7, x: 0, y: 82, w: 14, h: 42, u: 114, v: 0 }]

function tbcPede(acao) {
  var t = NBT.compoundTag()
  t.putString('acao', acao)
  Client.player.sendData(global.TABLET.ACAO, t)
}

function tbcAtual(d) {
  if (d.obj) for (var i = 0; i < d.atos.length; i++) if (d.atos[i].n == d.obj.cap) return i
  return d.atos.length - 1
}

// títulos das tarefas do objetivo, como o livro os mostra; procura uma vez por objetivo. TBC.tq guarda as tarefas, para marcar
function tbcTitulos(o) {
  if (TBC.tid == o.id) return TBC.tt
  var tt = {}, tq = {}, achou = false
  try {
    if ($TabQuests.INSTANCE) $TabQuests.INSTANCE.forAllQuests(q => {
      if (String(q.getCodeString()) != o.id) return
      achou = true
      q.getTasks().forEach(t => { tt[String(t.getCodeString())] = String(t.getTitle().getString()); tq[String(t.getCodeString())] = t })
    })
  } catch (e) { aptErro('titulos', e) }
  if (achou) { TBC.tid = o.id; TBC.tt = tt; TBC.tq = tq }
  return tt
}

// tarefa de marcar: o mesmo pacote que o botão do livro manda. Quem confere se dá para concluir é o servidor do FTB Quests
function tbcMarca(id) {
  if (!TBC.tq[id] || TBC.marcou[id] > Date.now() - 2000) return
  TBC.marcou[id] = Date.now()
  new $TabEnvia(TBC.tq[id].id).sendToServer()
  TBC.pedido = 0      // pede os dados de novo já
}

// prêmios: o mesmo pacote do botão "pegar tudo" do livro. Se um clique não baixou a conta, o seguinte abre o livro
function tbcPremios(n) {
  if (TBC.premio > Date.now() - 2000) return
  if (TBC.premioN == n) { TBC.premioN = -1; $TabQuests.openGui(); return }
  TBC.premio = Date.now(); TBC.premioN = n
  new $TabPremios().sendToServer()
  TBC.pedido = 0
}

function tbcAgora(g, x, y, d) {
  var w = TBC_G.lw, o = d.obj
  if (d.novo) {
    var feitos = d.atos.filter(a => a.ok).length
    aptTxt(g, aptT('tablet.novo.titulo'), x, y + 2, APT_COR.ambar)
    aptQuebra(aptT('tablet.novo.texto', d.nomeGrupo, feitos), w, 5).forEach((t, i) => { aptTxt(g, t, x, y + 20 + i * 11, APT_COR.osso) })
    aptTxt(g, aptT('tablet.novo.ultimas'), x, y + 82, APT_COR.fraco)
    d.ultimas.forEach((t, i) => { aptTxt(g, aptCabe('- ' + t, w), x, y + 94 + i * 11, APT_COR.osso) })
    aptBotao(g, aptT('tablet.novo.ler'), x, y + 142, 132, 18, true, () => { TBC.aba = 'story'; TBC.ato = 0 })
    aptBotao(g, aptT('tablet.novo.pronto'), x + 140, y + 142, 132, 18, true, () => { tbcPede('resumo') })
    return
  }
  if (!o) { aptQuebra(aptT('tablet.now.fim'), w, 4).forEach((t, i) => { aptTxt(g, t, x, y + 20 + i * 11, APT_COR.osso) }); return }
  aptTxt(g, aptT(o.fixa ? 'tablet.now.fixa' : 'tablet.now.rotulo'), x, y + 2, APT_COR.fraco)
  var p = g.pose()
  var esc = aptLarg(o.t) * 1.5 > w ? 1 : 1.5
  p.pushPose(); p.translate(x, y + 14, 0); p.scale(esc, esc, 1)
  aptTxt(g, aptCabe(o.t, w / esc), 0, 0, APT_COR.ambar)
  p.popPose()
  var ls = aptQuebra(o.desc, w, 5)
  ls.forEach((t, i) => { aptTxt(g, t, x, y + 32 + i * 10, APT_COR.osso) })
  var ty = y + 38 + ls.length * 10, tt = tbcTitulos(o)
  o.tarefas.forEach(t => {
    if (ty > y + 124) return
    var ok = t.tem >= t.max
    if (t.marca && !ok) { aptBotao(g, tt[t.id] || t.t, x, ty, 132, 18, TBC.tq[t.id] != undefined, () => { tbcMarca(t.id) }); ty += 23; return }
    aptMarco(g, x, ty, 8, 8, ok ? APT_COR.verde : APT_COR.linha)
    if (ok) aptRet(g, x + 2, ty + 2, 4, 4, APT_COR.verde)
    aptTxt(g, aptCabe(tt[t.id] || t.t, w - 70), x + 13, ty, ok ? APT_COR.fraco : APT_COR.osso)
    if (t.max > 1) aptTxtDir(g, t.tem + '/' + t.max, x + w, ty, ok ? APT_COR.verde : APT_COR.ambar)
    ty += 13
  })
  var a = d.atos[tbcAtual(d)]
  aptBotao(g, aptT('tablet.now.livro'), x, y + 142, 132, 18, true, () => { $TabQuests.openGui() })
  if (d.premios > 0) aptBotao(g, aptT(d.premios == 1 ? 'tablet.now.premio1' : 'tablet.now.premios', d.premios), x + 140, y + 142, 132, 18, true, () => { tbcPremios(d.premios) })
  else TBC.premioN = -1
  aptTxt(g, aptCabe(aptT('tablet.now.capitulo', a.n, a.nome), w - 40), x, y + 167, APT_COR.fraco)
  aptTxtDir(g, a.feitas + '/' + a.total, x + w, y + 167, APT_COR.fraco)
  aptBarra(g, x, y + 178, w, 5, a.total ? a.feitas / a.total : 0, APT_COR.ambar)
}

function tbcHistoria(g, x, y, d) {
  var w = TBC_G.lw, atual = tbcAtual(d), sel = TBC.ato < 0 || TBC.ato >= d.atos.length ? atual : TBC.ato
  d.atos.forEach((a, i) => {
    var ly = y + i * 12
    var em = aptZona(x, ly, w, 12, () => { TBC.ato = i })
    if (i == sel || em) aptRet(g, x - 2, ly, w + 4, 11, i == sel ? APT_COR.sel : APT_COR.foco)
    var cor = a.ok ? APT_COR.osso : i == atual ? APT_COR.ambar : APT_COR.fraco
    aptTxtDir(g, a.n, x + 14, ly + 2, cor)
    aptTxt(g, aptCabe(a.nome, 176), x + 22, ly + 2, cor)
    if (a.tudo) aptTxtDir(g, aptT('tablet.story.feito'), x + w - 2, ly + 2, APT_COR.verde)
    else if (a.ok || a.feitas > 0 || i <= atual) aptBarra(g, x + w - 62, ly + 3, 60, 5, a.total ? a.feitas / a.total : 0, i == atual ? APT_COR.ambar : APT_COR.fraco)
  })
  var s = d.atos[sel], cy = y + d.atos.length * 12 + 5
  aptRet(g, x, cy, w, 1, APT_COR.linha)
  var txt = s.ok ? aptT('tablet.ato.' + s.n) : sel <= atual || s.feitas > 0 ? s.sub : aptT('tablet.story.adiante')
  aptQuebra(txt, w, 4).forEach((t, i) => { aptTxt(g, t, x, cy + 6 + i * 10, APT_COR.osso) })
}

function tbcGrupo(g, x, y, d) {
  var w = TBC_G.lw
  aptTxt(g, d.nomeGrupo == '' ? aptT('tablet.crew.so') : aptCabe(d.nomeGrupo, w), x, y + 2, APT_COR.ambar)
  if (d.grupo.length == 0) aptQuebra(aptT('tablet.crew.convite'), w, 4).forEach((t, i) => { aptTxt(g, t, x, y + 20 + i * 11, APT_COR.osso) })
  d.grupo.slice(0, 5).forEach((m, i) => {
    var ly = y + 18 + i * 21
    aptRet(g, x, ly, w, 18, 0xFF161E20 | 0)
    aptRet(g, x + 5, ly + 6, 6, 6, m.on ? m.sinal ? APT_COR.verde : APT_COR.ambar : APT_COR.tenue)
    aptTxt(g, aptCabe(m.nome, 110), x + 17, ly + 5, m.on ? APT_COR.osso : APT_COR.fraco)
    aptTxtDir(g, m.sinal ? m.dist < 20 ? aptT('tablet.crew.aqui') : aptT('tablet.crew.dist', m.dist, aptT('tablet.rumo.' + m.rumo)) : aptT('tablet.crew.' + (m.on ? 'sem_' + m.motivo : 'off')), x + w - 5, ly + 5, m.sinal ? APT_COR.frio : APT_COR.fraco)
  })
  aptRet(g, x, y + 130, w, 1, APT_COR.linha)
  var ly2 = y + 136
  ;['juntos', 'meu', 'sair'].forEach(k => { aptQuebra(aptT('tablet.crew.' + k), w, 2).forEach(t => { aptTxt(g, t, x, ly2, k == 'sair' ? APT_COR.verde : APT_COR.osso); ly2 += 10 }) })
}

function tbcDesenha(g, x, y) {
  var agora = Date.now(), d = TBC.d
  if (agora - TBC.pedido > 1000) { TBC.pedido = agora; tbcPede('foto') }
  var luz = aptLuz()
  aptImg(g, 'tablet_fundo', x, y, TBC_G.w, TBC_G.h, 0, 0, TBC_G.w, TBC_G.h, luz == 0xFFFFFF ? undefined : luz)
  aptMugre(g, x, y, TBC_G.w, TBC_G.h)
  if (!d || d.atos.length == 0) return
  var ato = d.atos[tbcAtual(d)].n
  TBC_MARCAS.forEach(m => { if (ato >= m.ato) aptImg(g, 'tablet_marcas', x + m.x, y + m.y, m.w, m.h, m.u, m.v, 128, 64) })
  aptTxt(g, aptT('tablet.titulo'), x + 18, y + 15, APT_COR.fraco)
  aptTxtDir(g, aptT(d.horda < 0 ? 'tablet.dia.sem' : d.horda == 0 ? 'tablet.dia.hoje' : d.horda == 1 ? 'tablet.dia.amanha' : 'tablet.dia', d.dia, d.horda), x + 362, y + 15, d.horda == 0 || d.horda == 1 ? APT_COR.rojo : APT_COR.osso)
  var abas = TBC_ABAS.slice()
  if (global.mapaAbrir) abas.push('map')
  abas.forEach((a, i) => {
    var by = y + 32 + i * 28, sel = TBC.aba == a
    var em = aptZona(x + 14, by, 66, 25, () => { if (a == 'map') global.mapaAbrir(); else { TBC.aba = a; TBC.ato = -1 } })
    aptRet(g, x + 14, by, 66, 25, sel ? 0xFF3A3C28 | 0 : em ? 0xFF222C2E | 0 : 0xFF161E20 | 0)
    if (sel) aptRet(g, x + 14, by, 2, 25, APT_COR.ambar)
    aptImg(g, 'tablet_icones', x + 19, by + 6, 12, 12, (a == 'map' ? 4 : i) * 12, 0, 64, 16, sel ? APT_COR.ambar : APT_COR.osso)
    aptTxt(g, aptCabe(aptT('tablet.aba.' + a), 46), x + 34, by + 8, sel ? APT_COR.ambar : APT_COR.osso)
  })
  var f = { now: tbcAgora, story: tbcHistoria, crew: tbcGrupo }[TBC.aba]
  f(g, x + TBC_G.x, y + TBC_G.y, d)
}

// o servidor manda as chaves do livro como estão ({apocalypse.quest...}): aqui viram texto, no idioma do jogador
function tbcTexto(v) {
  if (typeof v == 'string') {
    var m = v.match(/^\{([\w.]+)\}$/)
    return m ? String($TabLingua.getInstance().getOrDefault(m[1])).replace(/[&§][0-9a-fk-or]/g, '') : v
  }
  if (v != null && typeof v == 'object') Object.keys(v).forEach(k => { v[k] = tbcTexto(v[k]) })
  return v
}

function tbcRecebe(j) {
  var d = tbcTexto(JSON.parse(j))
  d.atos.forEach(a => { a.nome = a.nome.replace(/^\d+ · /, '') })      // a chave traz o número junto; a tela já o mostra
  return d
}

NetworkEvents.dataReceived(global.TABLET.CANAL, event => {
  try {
    TBC.d = tbcRecebe(String(event.data.getString('j')))
    if (Number(event.data.getInt('abre'))) { TBC.aba = 'now'; TBC.ato = -1; aptAbre(TBC_G.w, TBC_G.h, tbcDesenha) }
  } catch (e) { aptErro('tablet', e) }
})
