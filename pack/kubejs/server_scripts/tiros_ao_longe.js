// Tiros ao longe: de vez em quando alguém atira do outro lado do vale. Quase sempre é só som; um em cada três é perto o bastante para os infectados da rua irem ver.
// Aqui se decide quando, onde e que série de tiros. O som é do cliente (tiros_ao_longe_som.js); quem anda até lá é disparos_infectados.js, pela lista global.DISPAROS.oyen.
// Cada escuta recebe (server, d), com d = { x, z, desde, dura, alcance, noche, dim }; o ponto não muda enquanto dura.
// Não soa com cena aberta, encontro, noite de horda, combate, alguém dormindo, nos primeiros minutos de cada um nem para quem está debaixo da terra.
global.DISPAROS = { oyen: [], ultimo: null }
const TIR = {
  DIA: [14400, 30000], NOITE: [8400, 16800],     // ticks entre uma série e outra: 12 a 25 minutos de dia, 7 a 14 de noite
  PRIMEIRO: 12000, CALMA: 600, DEPOIS: 600,      // 10 minutos jogados antes do primeiro; 30 s sem levar dano; se não dá agora, tenta de novo em 30 s
  PERTO: [90, 160], LONGE: [190, 380], OUVE: 480, ATRAI: 0.34, ALCANCE: 96, FUNDO: 10,
  azar: null, soma: 0, volta: 0, antes: '', lado: null, tick: 0, dano: {}, erro: ''
}
// as séries: [segundo, arma, quem atira]; quem = 1 está a uns 40 blocos do primeiro. p = peso de dia e de noite
const TIR_SERIES = {
  um_so: { p: [3, 4], l: [[0, 'fuzil', 0]] },
  dois: { p: [3, 3], l: [[0, 'fuzil', 0], [5.5, 'fuzil', 0]] },
  caca: { p: [3, 1], l: [[0, 'semi', 0], [1.8, 'semi', 0], [9, 'semi', 0]] },
  escopeta: { p: [2, 2], l: [[0, 'escopeta', 0], [1.4, 'escopeta', 0], [8, 'escopeta', 0]] },
  troca: { p: [2, 1], l: [[0, 'semi', 0], [1.1, 'semi', 0], [3.2, 'rajada', 1], [3.7, 'rajada', 1], [6.4, 'semi', 0], [9.5, 'rajada', 1], [9.9, 'rajada', 1], [10.4, 'rajada', 1], [17, 'semi', 0]] },
  // cada vez mais depressa, e para de repente
  ultimos: { p: [1, 3], l: [[0, 'pistola', 0], [4.2, 'pistola', 0], [6.9, 'pistola', 0], [8.6, 'pistola', 0], [9.7, 'pistola', 0], [10.3, 'pistola', 0], [10.8, 'pistola', 0]] },
  cerco: { p: [1, 2], l: [[0, 'rajada', 0], [0.6, 'rajada', 0], [4, 'escopeta', 1], [6.2, 'rajada', 0], [6.7, 'rajada', 0], [7.1, 'rajada', 0], [13, 'escopeta', 1], [28, 'pistola', 1]] }
}

// ---------- contas puras: a são sorteios de 0 a 1 ----------
function tirEspera(noite, a) { var q = noite ? TIR.NOITE : TIR.DIA; return Math.round(q[0] + a * (q[1] - q[0])) }
function tirSerie(noite, antes, a) {
  var k, t = 0, i = noite ? 1 : 0
  for (k in TIR_SERIES) if (k != antes) t += TIR_SERIES[k].p[i]
  a = a * t
  for (k in TIR_SERIES) { if (k == antes) continue; a -= TIR_SERIES[k].p[i]; if (a < 0) return k }
  return 'um_so'
}
// um ponto ao redor de um dos jogadores; nunca do mesmo lado que a vez anterior e, quando atrai, a mais de 90 blocos de todos
function tirOnde(l, atrai, lado, r) {
  var i, a, d, x, z, q = atrai ? TIR.PERTO : TIR.LONGE, c = l[Math.floor(r() * l.length) % l.length], m
  for (i = 0; i < 24; i++) {
    a = r() * 6.283185; d = q[0] + r() * (q[1] - q[0])
    if (lado != null && Math.cos(a - lado) > 0.5) continue
    x = Math.floor(c.x + Math.cos(a) * d); z = Math.floor(c.z + Math.sin(a) * d); m = 1e9
    l.forEach(p => { m = Math.min(m, Math.sqrt((p.x - x) * (p.x - x) + (p.z - z) * (p.z - z))) })
    if (m >= q[0] && m <= q[1]) return { x: x, z: z, lado: a, d: m }
  }
  return null
}
function tirDura(k) { var l = TIR_SERIES[k].l; return Math.round(l[l.length - 1][0] * 20) + 20 }

if (typeof module === 'undefined') {
  var TIR_Alto = Java.loadClass('net.minecraft.world.level.levelgen.Heightmap$Types').MOTION_BLOCKING_NO_LEAVES
  var tirFora = p => Number(p.y) > Number(p.level.getHeight(TIR_Alto, Math.floor(Number(p.x)), Math.floor(Number(p.z)))) - TIR.FUNDO
  // por que não agora; '' = pode
  var tirNao = (server, l) => {
    var m = '', agora = Number(server.getTickCount())
    if (PS.horda(server)) return 'horda'
    if (global.ENC && global.ENC.a) return 'encontro'
    server.players.forEach(p => {
      if (global.cineOcupado(p)) m = 'cena'; else if (p.isSleeping()) m = 'dorme'; else if (agora - (TIR.dano[String(p.getUuid())] || -9999) < TIR.CALMA) m = 'combate'
    })
    return m || (l.length ? '' : 'ninguém ouve')
  }
  var tirQuem = server => {
    var l = []
    server.players.forEach(p => { if (String(p.level.dimension) == 'minecraft:overworld' && p.isAlive() && !p.isSpectator() && Number(p.stats.getPlayTime()) >= TIR.PRIMEIRO && tirFora(p)) l.push({ p: p, x: Number(p.x), z: Number(p.z) }) })
    return l
  }
  var tirSoa = (server, l, serie, atrai) => {
    var noite = PS.hora(server) >= 13000 && PS.hora(server) < 23000, o = tirOnde(l, atrai, TIR.lado, Math.random), d
    if (!o) return null
    d = { x: o.x, z: o.z, desde: Number(server.getTickCount()), dura: tirDura(serie), alcance: TIR.ALCANCE, noche: noite, dim: 'minecraft:overworld' }
    TIR.antes = serie; TIR.lado = o.lado; global.DISPAROS.ultimo = d
    l.forEach(q => { if (Math.pow(q.x - o.x, 2) + Math.pow(q.z - o.z, 2) < TIR.OUVE * TIR.OUVE) q.p.sendData('apoc_tiros', { x: o.x, z: o.z, s: JSON.stringify(TIR_SERIES[serie].l), l: o.lado }) })
    if (atrai) global.DISPAROS.oyen.forEach(f => { try { f(server, d) } catch (e) { console.error('tiros ao longe, escuta: ' + e) } })
    return d
  }

  ServerEvents.loaded(event => { TIR.azar = null; TIR.soma = 0; TIR.volta = 0; TIR.antes = ''; TIR.lado = null; TIR.dano = {}; TIR.erro = ''; global.DISPAROS.ultimo = null })
  EntityEvents.hurt('minecraft:player', event => { TIR.dano[String(event.entity.getUuid())] = Number(event.server.getTickCount()) })
  ServerEvents.tick(event => {
    if (++TIR.tick % 20 || TIR.erro) return
    try {
      var s = event.server, agora = Number(s.getTickCount()), h = PS.hora(s), noite = h >= 13000 && h < 23000, l, d
      if (TIR.azar == null) TIR.azar = Math.random()
      // a espera corre no passo da hora que é: a noite dura só 8 minutos, e uma espera sorteada de dia a pularia inteira
      TIR.soma += 20 / tirEspera(noite, TIR.azar)
      if (TIR.soma < 1 || agora < TIR.volta) return
      l = tirQuem(s); d = tirNao(s, l) == '' ? tirSoa(s, l, tirSerie(noite, TIR.antes, Math.random()), Math.random() < TIR.ATRAI) : null
      if (d) { TIR.soma = 0; TIR.azar = Math.random() } else TIR.volta = agora + TIR.DEPOIS
    } catch (e) { TIR.erro = '' + e; console.error('tiros ao longe: ' + e) }
  })
  // /apoc_disparo [série] [perto|longe]: só para operador
  ServerEvents.commandRegistry(event => {
    var C = event.commands, A = event.arguments, faz = (x, k, onde) => {
      var s = x.source.server, l = tirQuem(s), p = x.source.player
      if (!l.length && p) l = [{ p: p, x: Number(p.x), z: Number(p.z) }]
      var d = l.length ? tirSoa(s, l, TIR_SERIES[k] ? k : tirSerie(false, TIR.antes, Math.random()), onde == 'perto') : null
      console.info('[Tiros] ' + (d ? TIR.antes + ' em ' + d.x + ' ' + d.z : 'sem lugar')); return d ? 1 : 0
    }
    event.register(C.literal('apoc_disparo').requires(s => s.hasPermission(2)).executes(x => faz(x, '', 'longe'))
      .then(C.argument('serie', A.WORD.create(event)).executes(x => faz(x, A.WORD.getResult(x, 'serie'), 'longe')).then(C.argument('onde', A.WORD.create(event)).executes(x => faz(x, A.WORD.getResult(x, 'serie'), A.WORD.getResult(x, 'onde'))))))
  })
  global.tirosAgora = server => { var l = tirQuem(server); return { l: l, nao: tirNao(server, l) } }
  global.tirosSoa = (server, l, serie, atrai) => tirSoa(server, l, serie, atrai)
} else module.exports = { TIR: TIR, TIR_SERIES: TIR_SERIES, tirEspera: tirEspera, tirSerie: tirSerie, tirOnde: tirOnde, tirDura: tirDura }
