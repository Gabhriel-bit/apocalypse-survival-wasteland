// priority: -10
// SÓ NO SERVIDOR DE TESTE. A vida das pessoas com mente (personas_mente.js + personas_cuerpo.js) no lugar delas, no mundo de verdade:
// um dia normal em quatro horários, infectados de noite, a horda, o jogador que ajuda e o que incomoda. No fim, o custo com dez pessoas juntas.
// O diário de cada uma sai no registro com "[Vidas]".
// o jogador de teste chega por teleporte sem avisar o servidor: sem o move, a zona de carga fica onde ele nasceu e a casa nunca carrega
function ivLeva(p, x, y, z) { intLeva(p, x, y, z); p.level.getChunkSource().move(p) }
function ivEspera(c, vezes, cada, pronto, nome) {
  var l = [], i
  for (i = 0; i < vezes; i++) l.push([cada, () => { var n; if (c.v.b) c.level.getChunkSource().move(c.v.b); if (!pronto()) { if (c.passos[c.i + 1] && c.passos[c.i + 1][2] != nome) c.ok(nome, false, 'não aconteceu em ' + vezes * cada + ' ticks'); return } c.ok(nome, true); n = 0; while (c.passos[c.i + 1 + n] && c.passos[c.i + 1 + n][2] == nome) n++; c.passos.splice(c.i + 1, n) }, nome])
  return l
}
function ivDiario(c, id, desde) { var y = CU.y[id]; if (!y) return []; var l = y.diario.slice(-40).filter(q => q.t >= desde); l.forEach(q => { var h = Math.floor((((q.t - CU.extra) % 24000) + 24000) % 24000 * 0.06) + 360; console.info('[Vidas] ' + id + ' ' + (Math.floor(h / 60) % 24) + ':' + (h % 60 < 10 ? '0' : '') + (h % 60) + ' ' + q.q + (q.por ? ' (' + q.por + ')' : '')) }); return l }
function ivEmpurra(id, o) { return !!Java.loadClass('net.minecraft.world.entity.EntitySelector').pushableBy(PS.vivos[id].e).test(o) }
function ivTecho(c, e) { return [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]].some(d => { var p = new PS_Pos(Math.floor(e.x) + d[0], Math.floor(e.y), Math.floor(e.z) + d[1]); return !c.level.canSeeSky(p) }) }          // o al borde del alero
// quem travou no caminho: a última vez que chegou a algum lugar e fez alguma coisa, e a última vez que não chegou
function ivFez(c, id) { var y = CU.y[id]; c.v.fez = c.v.fez || {}; if (y && y.plan && y.plan.llego && !y.plan.s.aca) c.v.fez[id] = { t: CU.T, q: y.plan.a.id } }
function ivTrava(id, desde) { var l = CU.y[id].diario.filter(q => q.c == 'traba' && q.t >= desde); return { n: l.length, t: l.length ? l[l.length - 1].t : 0 } }
// cada vez que quem cuida e quem é cuidado se separam 7 blocos ou mais, e quanto demoram em voltar a ficar juntos
function ivJuntos(c, ids) {
  var a = PS.vivos[ids[0]], b = PS.vivos[ids[1]], d = a && b ? Math.sqrt(Number(a.e.distanceToEntitySqr(b.e))) : 99, s = c.v.sep = c.v.sep || { desde: -1, max: 0, voltas: [] }
  s.d = d; s.max = Math.max(s.max, d); if (d >= 7 && s.desde < 0) s.desde = CU.n; if (d < 7 && s.desde >= 0) { s.voltas.push(CU.n - s.desde); s.desde = -1 }
  return s
}
function ivTudo(ids) { return ids.every(id => PS.vivos[id] && CU.y[id] && CU.y[id].casa && CU.y[id].casa.fin) }
function ivZumbi(c, d) {
  var q = CU.y[c.v.ids[0]].casa, l = q.sit.lejos.filter(s => s.cielo), s = l[0], e; l.forEach(o => { if (Math.abs(Math.abs(o.x - q.x) + Math.abs(o.z - q.z) - d) < Math.abs(Math.abs(s.x - q.x) + Math.abs(s.z - q.z) - d)) s = o }); if (!s) return null
  e = intMob(c.level, 'minecraft:zombie', Math.floor(s.x), s.y, Math.floor(s.z), { PersistenceRequired: true, Tags: ['iv_zumbi'], ArmorItems: [{}, {}, {}, { id: 'minecraft:leather_helmet', Count: 1 }] }); return e
}
// um infectado que entra: num lugar da casa entre 3 e 9 blocos de alguém, à vista
function ivDentro(c) {
  var v = PS.vivos[c.v.ids[0]].e, S = CU.y[c.v.ids[0]].casa.sit, l = [], k, i, e, d
  for (k in S) if (k != 'lejos') S[k].forEach(s => { d = Math.abs(s.x - Number(v.x)) + Math.abs(s.z - Number(v.z)); if (d > 3 && d < 9) l.push({ s: s, d: d }) })
  l.sort((a, b) => b.d - a.d)
  for (i = 0; i < l.length && i < 12; i++) { e = intMob(c.level, 'minecraft:zombie', Math.floor(l[i].s.x), l[i].s.y, Math.floor(l[i].s.z), { PersistenceRequired: true, Tags: ['iv_zumbi'] }); if (c.v.ids.some(id => PS.vivos[id] && PS.vivos[id].e.hasLineOfSight(e))) return e; e.discard() }
  return null
}
function ivLimpa(c) { intPerto(c.level, c.v.l.x, c.v.b ? Number(c.v.b.y) : 90, c.v.l.z, 90).forEach(e => { if (!e.isPlayer() && e.isMonster && e.isMonster() && !e.getTags().contains('apoc_standing')) e.discard() }) }
function ivVida(nome, ids) {
  intSuite('vidas_' + nome, c => {
    var p = [], ant = {}, hrs = [[1000, 'manhã'], [6200, 'meio-dia'], [11300, 'tarde'], [15500, 'noite']]
    c.v.ids = ids
    p.push([0, () => { delete PS.fingeHorda; PS.finge = null; CU.apagado = false; Object.keys(PS.vivos).forEach(k => PS.quita(c.server, k)); PS.d = {}; c.server.persistentData.remove('apoc_vidas'); c.server.persistentData.remove('apoc_vidas_n'); CU.y = {}; CU.par = {}; CU.leido = false; CU.casas = []; CU.cola = []; CU.alcanzan = []; global.MENTE.duelo = undefined; intDia(c.server, 2, 1000); c.server.runCommandSilent('gamerule doMobSpawning false'); c.v.b = intBot(c.server, 'ivana', 0, 200, 0); c.v.b.setGameMode('creative'); c.v.b.setNoGravity(true) }])
    p = p.concat(ivEspera(c, 60, 60, () => typeof VD != 'undefined' && !!VD.r && VD.fase == 'listo', 'o vale está pronto'))
    p.push([5, () => { var d = PS.gente[ids[0]], l = d.historia ? global.histLugar(c.server, nome) : PS.lugares(c.server, d)[0]; c.ok('o mundo tem o lugar', !!l, l ? l.x + ' ' + l.z : 'nada'); c.v.l = l || { x: 0, z: 0 }; ids.forEach(id => { var q = PS.dato(c.server, id); delete q.herida }); ivLeva(c.v.b, c.v.l.x + 34, 130, c.v.l.z) }])
    p = p.concat(ivEspera(c, 180, 20, () => ivTudo(ids), 'aparecem, com a casa percorrida'))
    p.push([5, () => {
      var y = CU.y[ids[0]], S = y.casa.sit; c.v.t0 = y.t - 21600; PS.mide = { n: 0, t: 0, max: 0 }
      c.ok('o lugar', y.casa.n > 30, y.casa.n + ' casas, ' + y.casa.reg.length + ' cômodos, dentro ' + y.casa.dentro + '; ' + Object.keys(S).map(k => k + ' ' + S[k].length).join(', '))
      c.ok('não se empurram entre elas, e ao jogador sim', !ivEmpurra(ids[0], PS.vivos[ids[1]].e) && ivEmpurra(ids[0], c.v.b))
      c.ok('tem onde dormir ou sentar', S.cama.length + (S.silla || []).length > 0); ids.forEach(id => c.ok(id + ' aparece fazendo algo', !!CU.y[id].plan, CU.y[id].plan ? CU.y[id].plan.a.id : 'nada')); ivLeva(c.v.b, c.v.l.x + 24, 130, c.v.l.z)
    }])
    // 1. um dia normal
    hrs.forEach(h => {
      p.push([0, () => { intDia(c.server, 2, h[0]); c.v.sit = {}; ids.forEach(id => { ant[id] = { poses: {}, x: Number(PS.vivos[id].e.x), z: Number(PS.vivos[id].e.z), and: 0, n: CU.y[id].diario.length, t: CU.y[id].t } }) }])
      for (var i = 0; i < 40; i++) p.push([30, () => { ids.forEach(id => { var v = PS.vivos[id], a = ant[id], x, z; if (!v) return; ivFez(c, id); x = Number(v.e.x); z = Number(v.e.z); a.and += Math.sqrt((x - a.x) * (x - a.x) + (z - a.z) * (z - a.z)); a.x = x; a.z = z; a.poses[String(v.e.persistentData.getString('apoc_pose'))] = 1 }) }])
      p.push([0, () => { ids.forEach(id => { var a = ant[id], y = CU.y[id], l = y.diario.filter(q => q.t > a.t && q.c == 'traba').length; c.ok(h[1] + ': ' + id + ' vive', !!PS.vivos[id] && Object.keys(a.poses).length > (h[0] > 14000 ? 0 : 1), 'poses ' + Object.keys(a.poses).join(',') + '; andou ' + Math.round(a.and) + ' blocos; agora ' + (y.plan ? y.plan.a.id : 'pausa') + '; sem caminho ' + l + '; ' + [x3(PS.vivos[id].e.x), x3(PS.vivos[id].e.y), x3(PS.vivos[id].e.z)]); c.ok(h[1] + ': ' + id + ' não insiste onde não chega', l < 6, l) }) }])
    })
    p.push([0, () => { ids.forEach(id => { var t = ivTrava(id, c.v.t0), f = (c.v.fez || {})[id]; if (t.n >= 3) c.ok(id + ' se destrava sozinha e segue o dia', !!f && f.t > t.t, t.n + ' vezes sem caminho no dia; depois da última: ' + (f && f.t > t.t ? f.q : 'nada')) }) }])
    p.push([0, () => { ids.forEach(id => ivDiario(c, id, c.v.t0)); c.ok('de noite alguém dorme na cama', ids.some(id => CU.y[id].plan && CU.y[id].plan.a.id == 'dormir') || !CU.y[ids[0]].casa.sit.cama.length, ids.map(id => CU.y[id].plan ? CU.y[id].plan.a.id : '-').join(' ')); c.v.t1 = CU.T }])
    // 2. um infectado de noite, e o jogador que o mata
    p.push([0, () => { intDia(c.server, 2, 12300); ids.forEach(id => { var y = CU.y[id]; if (y.plan) global.MENTE.suelta(y, CU.W) }); c.v.z = ivZumbi(c, 10); c.v.esp = 0; c.ok('um infectado lá fora', c.v.z != null) }])
    p = p.concat(ivEspera(c, 60, 20, () => { if (ids.some(id => CU.y[id] && CU.y[id].alerta)) return true; if (++c.v.esp % 15 == 0) { if (c.v.z) c.v.z.discard(); c.v.z = c.v.esp < 30 ? ivZumbi(c, 6) : ivDentro(c) } return false }, 'alguém percebe'))          // longe e sem linha de visão é justo que ninguém saiba: chega mais perto
    p.push([0, () => { c.v.sep = null }])
    for (var k = 0; k < 25; k++) p.push([20, () => { if (CU.y[ids[0]].m.cuida) ivJuntos(c, ids) }])
    p.push([0, () => {
      var a = PS.vivos[ids[0]], b = PS.vivos[ids[1]], y = CU.y[ids[0]], d = a && b ? Math.sqrt(Number(a.e.distanceToEntitySqr(b.e))) : -1
      if (y.m.cuida) c.ok(ids[0] + ' está com ' + ids[1], d >= 0 && d < 7, d); c.v.volta = 0
    }])
    // à parte, com o infectado ainda vivo: depois de fugir, quem cuida volta para perto em até um minuto
    p.push([20, () => {
      var s; if (!CU.y[ids[0]].m.cuida) return; s = ivJuntos(c, ids)
      if ((s.d >= 7 || !s.voltas.length) && c.v.volta++ < 60) { c.passos.splice(c.i + 1, 0, c.passos[c.i]); return }
      c.ok(ids[0] + ' volta para ' + ids[1] + ' depois da fuga', s.d < 7, (s.voltas.length ? 'voltou ' + s.voltas.length + ' vezes, em ' + s.voltas.join(', ') + ' ticks' : 'não se separaram') + '; o mais longe, ' + s.max.toFixed(1) + ' blocos; agora ' + s.d.toFixed(1) + '; infectado vivo ' + !!(c.v.z && c.v.z.isAlive()))
    }])
    p.push([0, () => {
      var y = CU.y[ids[0]]; ids.forEach(id => ivDiario(c, id, c.v.t1)); c.v.t1 = CU.T + 1
      c.v.sabia = ids.filter(id => c.v.z && c.v.z.isAlive() && PS.vivos[id] && CU.y[id].pel.some(q => q.id == String(c.v.z.getId())) && (PS.vivos[id].e.hasLineOfSight(c.v.z) || Number(PS.vivos[id].e.distanceToEntitySqr(c.v.z)) < 81))          // quem está escondido longe não fica sabendo
      if (c.v.z && c.v.z.isAlive()) { ivLeva(c.v.b, Math.floor(y.x) + 6, Math.floor(y.y) + 6, Math.floor(y.z)); c.v.z.attack(c.v.b.damageSources().playerAttack(c.v.b), 200) }
    }])
    p.push([200, () => { ids.forEach(id => ivDiario(c, id, c.v.t1)); c.ok('quem sabia do infectado reconhece o jogador', !c.v.sabia.length || c.v.sabia.some(id => CU.y[id].conf[String(c.v.b.uuid)] >= 25), c.v.sabia.join(' ') + ' ' + JSON.stringify(CU.y[ids[0]].conf)); c.v.t1 = CU.T + 1; ivLimpa(c); ivLeva(c.v.b, c.v.l.x + 24, 130, c.v.l.z) }])
    // 3. a noite da horda, com três do lado de fora
    p.push([20, () => { ids.forEach(id => { var y = CU.y[id]; y.alerta = null; y.pel = [] }); intDia(c.server, 2, 17500); PS.fingeHorda = true; c.v.zs = [8, 12, 15].map(d => ivZumbi(c, d))
      // com um jogador conhecido a menos de 32 blocos o dano vale: longe de todos ninguém morre e a prova não provaria nada
      ids.forEach(id => { var q = PS.dato(c.server, id), u = String(c.v.b.uuid); q.p = q.p || {}; q.p[u] = q.p[u] || { n: 0, v: {} }; q.p[u].n = Math.max(1, q.p[u].n || 0) }); ivLeva(c.v.b, Math.floor(CU.y[ids[0]].casa.x), Math.floor(CU.y[ids[0]].casa.y) + 18, Math.floor(CU.y[ids[0]].casa.z)) }])
    // a la calle, solo si la corre un infectado que está viendo. Se mira siete veces en la segunda mitad; cuánto tiempo pasa bajo techo lo mide vida_cuerpo.test.js
    p.push([600, () => { c.v.techo = {}; c.v.solo = {} }])
    for (var m = 0; m < 7; m++) p.push([100, () => { ids.forEach(id => { if (!PS.vivos[id]) return; if (ivTecho(c, PS.vivos[id].e)) c.v.solo[id] = (c.v.solo[id] || 0) + 1; if (ivTecho(c, PS.vivos[id].e) || CU.y[id].pel.some(q => q.como == 've' && CU.T - q.t < 60)) c.v.techo[id] = (c.v.techo[id] || 0) + 1 }) }])
    p.push([0, () => { ids.forEach(id => { ivDiario(c, id, c.v.t1); c.ok('horda: ' + id + ' não dorme nem sai', !!PS.vivos[id] && !(CU.y[id].plan && CU.y[id].plan.a.id == 'dormir') && c.v.techo[id] >= 6, (CU.y[id].plan ? CU.y[id].plan.a.id : 'pausa') + ', bajo techo ' + (c.v.solo[id] || 0) + ' y bajo techo o huyendo ' + (c.v.techo[id] || 0) + ' de 7; ' + [x3(CU.y[id].x), x3(CU.y[id].y), x3(CU.y[id].z)]) }); c.ok('horda: sem luz', CU.y[ids[0]].casa.luz !== true, CU.y[ids[0]].casa.luz); ivLimpa(c); PS.fingeHorda = false; c.v.t1 = CU.T + 1 }])
    // ninguém de uma missão pode morrer nem se perder na horda: de manhã está viva, no lugar dela, e atende quem chega
    p.push([20, () => { ids.forEach(id => { var y = CU.y[id], q = PS.dato(c.server, id), C = y.casa, d = C ? Math.round(Math.sqrt((y.x - C.x) * (y.x - C.x) + (y.z - C.z) * (y.z - C.z))) : -1; c.ok('depois da horda: ' + id + ' está viva e no lugar dela', !!PS.vivos[id] && !q.m && d >= 0 && d <= C.R + 8, 'a ' + d + ' blocos, vida ' + (PS.vivos[id] ? Number(PS.vivos[id].e.getHealth()) : 'nenhuma') + ', morta ' + (q.m || 0)); y.alerta = null; y.pel = [] }); intDia(c.server, 3, 1000) }])
    ids.forEach(id => { p.push([100, () => { var v = PS.vivos[id], e; if (!v) { c.ok('de manhã ' + id + ' atende', false, 'não está'); return } e = v.e; v.habla = null; ivLeva(c.v.b, Math.floor(e.x) + 1, Math.floor(e.y) + 1, Math.floor(e.z)); PS.habla(c.server, c.v.b, id, false); c.ok('de manhã ' + id + ' atende', !!v.habla) }]) })
    p.push([100, () => { ivLeva(c.v.b, c.v.l.x + 24, 130, c.v.l.z) }])
    // 4 e 5. o jogador que ajuda e o que incomoda
    p.push([20, () => { ids.forEach(id => { var y = CU.y[id]; y.alerta = null; y.pel = []; y.conf = {}; y.rec = {}; y.salvo = null }); intDia(c.server, 3, 3000) }])
    p.push([200, () => { var e = PS.vivos[ids[0]].e, u = String(c.v.b.uuid), y = CU.y[ids[0]]; ivLeva(c.v.b, Math.floor(e.x) + 1, Math.floor(e.y) + 1, Math.floor(e.z)); c.v.b.setMainHandItem(Item.of('minecraft:bread')); c.ok('aceita comida', PS.regala(c.server, c.v.b, ids[0], true)); c.igual('gosta mais do jogador', global.MENTE.trato(y, u), 'bien'); c.v.b.setMainHandItem(Item.of('minecraft:air')); PS.habla(c.server, c.v.b, ids[0], false); c.ok('atende', !!PS.vivos[ids[0]].habla) }])
    p.push([30, () => { c.igual('fala olhando', String(PS.vivos[ids[0]].e.persistentData.getString('apoc_pose')).length > 0, true); PS.vivos[ids[0]].e.attack(c.v.b.damageSources().playerAttack(c.v.b), 1) }])
    p.push([5, () => { var y = CU.y[ids[0]], u = String(c.v.b.uuid); c.ok('lembra que o jogador bateu', PS.sabe.recuerda(c.server, c.v.b, ids[0], 'pego'), JSON.stringify(y.rec)); cuRec(y, 'robo', u, -15); c.igual('desconfia', global.MENTE.trato(y, u), 'mal'); CU.guarda(c.server); c.ok('fica guardado', cuTexto(c.server.persistentData).indexOf('"pego"') > 0, cuTexto(c.server.persistentData).length + ' letras') }])
    p.push([0, () => { var m = PS.mide, k; PS.mide = null; c.ok('custa menos de 1 ms por tick', m.t / m.n < 1000, Math.round(m.t / m.n) + ' us em média, ' + Math.round(m.max) + ' no máximo, ' + m.n + ' ticks'); for (k in m.de) console.info('[Vidas] custo ' + k + ': ' + (m.de[k].t / m.n).toFixed(1) + ' us por tick, máximo ' + Math.round(m.de[k].max)); delete PS.fingeHorda; ivLimpa(c); intSai(c.server, 'ivana') }])
    return p
  })
}
function x3(v) { return Math.round(Number(v)) }
ivVida('smoke_casa', ['ruth', 'caleb'])
ivVida('parada', ['odell', 'toby'])
ivVida('escuela', ['nadine', 'farrow'])
// dez pessoas com mente na mesma casa e oito infectados em volta: o pior caso que o pack pode ter
intSuite('vidas_dez', c => {
  var ids = ['ruth', 'caleb', 'odell', 'toby', 'nadine', 'farrow', 'dace', 'june', 'kovalik', 'boyle'], mais = ['pell', 'beal', 'tull', 'voss'], era = {}, p = []
  p.push([0, () => { delete PS.fingeHorda; PS.finge = null; CU.apagado = false; Object.keys(PS.vivos).forEach(k => PS.quita(c.server, k)); PS.d = {}; CU.y = {}; CU.casas = []; CU.cola = []; CU.alcanzan = []; ids.forEach(id => { era[id] = global.MENTE.gente[id]; if (!era[id]) global.MENTE.gente[id] = { valor: 1, pesa: {}, ante: {} } }); intDia(c.server, 2, 1000); c.server.runCommandSilent('gamerule doMobSpawning false'); c.v.b = intBot(c.server, 'ivana', 0, 200, 0); c.v.b.setGameMode('creative'); c.v.b.setNoGravity(true) }])
  p = p.concat(ivEspera(c, 60, 60, () => typeof VD != 'undefined' && !!VD.r && VD.fase == 'listo', 'o vale está pronto'))
  p.push([5, () => { var l = PS.lugares(c.server, PS.gente.ruth)[0]; c.v.l = l; c.v.ids = ids; ivLeva(c.v.b, l.x + 34, 130, l.z) }])
  // num mundo novo o terreno demora a nascer: espera o chão, até 3 minutos
  p = p.concat(ivEspera(c, 90, 40, () => { c.v.q = PS.piso(c.level, c.v.l.x, c.v.l.z, 26, true); return !!c.v.q }, 'a casa tem chão'))
  p.push([5, () => { var q = c.v.q; if (q) ids.forEach(id => { delete PS.dato(c.server, id).herida; PS.vive(c.server, id, q.x, q.y, q.z) }) }])
  p.push([0, () => { console.info('[Vidas] servidor inteiro antes: ' + ivTic(c) + ' ms'); ivLiga(); PS.mide = { n: 0, t: 0, max: 0 } }])
  p = p.concat(ivEspera(c, 90, 20, () => ivTudo(ids), 'as dez aparecem'))
  p.push([0, () => { ivCusto(c, 'ao aparecer') }])
  p.push([100, () => { ivLeva(c.v.b, c.v.l.x + 24, 130, c.v.l.z); PS.mide = { n: 0, t: 0, max: 0 } }])
  p.push([300, () => { var m = PS.mide; console.info('[Vidas] medida parcial, ' + Object.keys(PS.vivos).length + ' corpos: ' + Math.round(m.t / m.n) + ' us em média, ' + Math.round(m.max) + ' no máximo, ' + m.n + ' ticks') }])
  p.push([900, () => { ivCusto(c, 'dez tranquilas'); c.v.zs = [6, 8, 10, 12, 14, 16, 18, 20].map(d => ivZumbi(c, d)); PS.mide = { n: 0, t: 0, max: 0 } }])
  // na base cabem seis, mais duas que o seguem, uma visita e os vizinhos de Larkin: quatorze é o máximo perto de um jogador
  p.push([1200, () => { ivCusto(c, 'dez com oito infectados'); ivLimpa(c); var q = PS.dato(c.server, 'ruth').c; mais.forEach(id => { era[id] = global.MENTE.gente[id]; PS.vive(c.server, id, q[0], q[1], q[2]); ids.push(id) }); ivLeva(c.v.b, c.v.l.x + 34, 130, c.v.l.z) }])
  p = p.concat(ivEspera(c, 90, 20, () => ivTudo(ids), 'as catorze aparecem'))
  p.push([100, () => { ivLeva(c.v.b, c.v.l.x + 24, 130, c.v.l.z); PS.mide = { n: 0, t: 0, max: 0 } }])
  p.push([1200, () => { ivCusto(c, 'catorze tranquilas'); c.v.zs = [6, 8, 10, 12, 14, 16, 18, 20].map(d => ivZumbi(c, d)); PS.mide = { n: 0, t: 0, max: 0 } }])
  p.push([1200, () => { ivCusto(c, 'catorze com oito infectados'); ivLimpa(c); ids.forEach(id => { if (!era[id]) delete global.MENTE.gente[id]; PS.quita(c.server, id) }); PS.d = {}; CU.y = {}; ivDesliga(); intSai(c.server, 'ivana') }])
  return p
})
// de onde sai o tempo: cada função cara conta o seu, só durante a medida
var IVF = null
function ivPesa(k, f) { return function (a, b, c, d, e, g) { if (!PS.mide) return f(a, b, c, d, e, g); var t = psNano(), r = f(a, b, c, d, e, g); PS.anotaCosto(k, psNano() - t); return r } }
function ivLiga() { if (IVF) return; IVF = [psCama, psNace, psBuscan, psCuello, psGuarda, cuVa, cuAlcanza, cuCompleta, cuPeligros]; psCama = ivPesa('cama', psCama); psNace = ivPesa('nasce', psNace); psBuscan = ivPesa('piso', psBuscan); psCuello = ivPesa('pescoço', psCuello); psGuarda = ivPesa('guarda', psGuarda); cuVa = ivPesa('caminho', cuVa); cuAlcanza = ivPesa('alcança', cuAlcanza); cuCompleta = ivPesa('completa', cuCompleta); cuPeligros = ivPesa('perigos', cuPeligros) }
function ivDesliga() { if (!IVF) return; psCama = IVF[0]; psNace = IVF[1]; psBuscan = IVF[2]; psCuello = IVF[3]; psGuarda = IVF[4]; cuVa = IVF[5]; cuAlcanza = IVF[6]; cuCompleta = IVF[7]; cuPeligros = IVF[8]; IVF = null }
function ivTic(c) { var t = c.server.tickTimes, s = 0, i; if (!t) return '?'; for (i = 0; i < 100; i++) s += Number(t[i]); return (s / 1e8).toFixed(1) }          // ms do servidor inteiro, média dos últimos 100
function ivCusto(c, q) { var m = PS.mide, k, t = [], n = Object.keys(PS.vivos).length; PS.mide = null; c.ok(q + ': todos os corpos estão', n >= c.v.ids.length, n + ' de ' + c.v.ids.length);          // com menos gente a medida não vale
  for (k in m.de) t.push(k + ' ' + (m.de[k].t / m.n).toFixed(0) + '/' + Math.round(m.de[k].max)); c.ok(q + ': menos de 1 ms por tick', m.t / m.n < 1000, Math.round(m.t / m.n) + ' us em média, ' + Math.round(m.max) + ' no máximo (' + t.join(', ') + '); acima de 5 ms: ' + (m.altos || 0) + ' de ' + m.n + ' ticks; o pior: ' + JSON.stringify(m.peor) + '; servidor inteiro ' + ivTic(c) + ' ms; ' + Object.keys(PS.vivos).length + ' corpos') }
// as outras pessoas com mente, uma por uma, no lugar que a história dá a cada uma neste mundo
function ivUma(nome, ids, minimo) { intSuite('vidas_' + nome, c => {
  var p = [], com = 0
  p.push([0, () => { delete PS.fingeHorda; PS.finge = null; CU.apagado = false; Object.keys(PS.vivos).forEach(k => PS.quita(c.server, k)); PS.d = {}; CU.y = {}; CU.par = {}; CU.casas = []; CU.cola = []; CU.alcanzan = []; intDia(c.server, 2, 2000); c.server.runCommandSilent('gamerule doMobSpawning false'); c.v.b = intBot(c.server, 'ivone', 0, 200, 0); c.v.b.setGameMode('creative'); c.v.b.setNoGravity(true) }])
  p = p.concat(ivEspera(c, 60, 60, () => typeof VD != 'undefined' && !!VD.r && VD.fase == 'listo', 'o vale está pronto'))
  ids.forEach(id => {
    var a = null
    // June está en la parada solo hasta que empieza el primer día
    // quien es de la historia no tiene sitio hasta que alguien se acerca a su lugar y se busca adónde va
    p.push([5, () => { var q = PS.gente[id].historia && global.HIST && global.HIST.personas[id], e = q && q.esta.filter(o => o.lugar != 'muro').pop(), l = e && global.histLugar(c.server, e.lugar); c.v.h = l && !PS.donde(c.server, PS.gente[id]) ? 1 : 0; if (id == 'kovalik') intDia(c.server, 2, 14500); if (id == 'june') intDia(c.server, 0, 2000); if (c.v.h) ivLeva(c.v.b, l.x + 34, 130, l.z) }])
    p = p.concat(ivEspera(c, 90, 40, () => !c.v.h || !!PS.donde(c.server, PS.gente[id]), id + ' tem o seu sítio'))
    p.push([5, () => { var l = PS.donde(c.server, PS.gente[id]); c.v.l = l; c.ok(id + ' tem mente', !!global.MENTE.gente[id]); console.info('[Vidas] ' + id + ' lugar: ' + (l ? l.id + ' ' + Math.round(l.x) + ' ' + Math.round(l.z) : 'nenhum agora')); if (!l) return; com++; intDia(c.server, id == 'june' ? 0 : 2, id == 'kovalik' ? 14500 : 2000); delete PS.dato(c.server, id).herida; ivLeva(c.v.b, l.x + 34, 130, l.z) }])
    p = p.concat(ivEspera(c, 180, 20, () => !c.v.l || ivTudo([id]), id + ' aparece, com a casa percorrida'))
    p.push([5, () => { if (!c.v.l || !PS.vivos[id]) return; ivLeva(c.v.b, c.v.l.x + 24, 130, c.v.l.z); a = { poses: {}, and: 0, x: Number(PS.vivos[id].e.x), z: Number(PS.vivos[id].e.z), t: CU.y[id].t } }])
    for (var i = 0; i < 18; i++) p.push([30, () => { var v = PS.vivos[id], x, z; if (!v || !a) return; ivFez(c, id); x = Number(v.e.x); z = Number(v.e.z); a.and += Math.sqrt((x - a.x) * (x - a.x) + (z - a.z) * (z - a.z)); a.x = x; a.z = z; a.poses[String(v.e.persistentData.getString('apoc_pose'))] = 1 }])
    p.push([0, () => { var y = CU.y[id], S; if (!a || !y || !y.casa) return; S = y.casa.sit; c.ok(id + ' vive', !!PS.vivos[id] && (Object.keys(a.poses).length > 1 || !a.poses.idle || !!y.plan && !!y.plan.llego), 'poses ' + Object.keys(a.poses).join(',') + '; andou ' + Math.round(a.and) + ' blocos; sem caminho ' + y.diario.filter(q => q.t > a.t && q.c == 'traba').length + '; lugar ' + Object.keys(S).map(k => k + ' ' + S[k].length).join(', ')); c.v.mais = 0; c.v.destrava = ivTrava(id, a.t).n >= 3 }])
    // quem travou três vezes ou mais fica à vista até um minuto a mais: tem de se soltar sozinha e seguir o dia
    p.push([1, () => {
      var y = CU.y[id], t, f; if (!a || !y || !y.casa) return
      if (c.v.destrava) { ivFez(c, id); t = ivTrava(id, a.t); f = (c.v.fez || {})[id]; if ((!f || f.t <= t.t) && c.v.mais++ < 40) { c.passos.splice(c.i + 1, 0, [30, c.passos[c.i][1]]); return } c.ok(id + ' se destrava sozinha e segue o dia', !!f && f.t > t.t, t.n + ' vezes sem caminho; depois: ' + (f ? f.q : 'nada') + ', ' + c.v.mais * 30 + ' ticks a mais') }
      ivDiario(c, id, a.t); PS.quita(c.server, id); CU.y = {}; CU.casas = []; CU.cola = []
    }])
  })
  p.push([0, () => { c.ok('quase todas têm lugar neste mundo', com >= minimo, com + ' de ' + ids.length); intSai(c.server, 'ivone') }])
  return p
}) }
ivUma('resto', ['kovalik', 'pickering', 'deegan', 'tully', 'arlo', 'ana', 'boyle', 'reese', 'rosa', 'sayre', 'soldado_1', 'soldado_2', 'dace', 'june'], 11)
// as que vivem no seu lugar, sem missão
ivUma('quince', ['pell', 'beal', 'tran', 'mina', 'greta', 'voss', 'oakes', 'okafor', 'tull', 'priya', 'sam', 'renner', 'lou'], 7)
// o arquivo do mundo de verdade: com a vida de trinta pessoas, mais de 64 KB, o que está no disco depois de salvar é o que foi guardado
intSuite('vidas_no_disco', c => {
  var pd = c.server.persistentData, quem = 'gente_de_prova_'
  return [
    [0, () => {
      cuLee(c.server); var i, k, d
      for (i = 0; i < 30; i++) { d = []; for (k = 0; k < 40; k++) d.push({ t: k, q: 'sentarse un rato a mirar por la ventana', por: 'está cansada y ya es de tarde', c: 'hace' }); CU.guardadas[quem + i] = { conf: { alguien: i }, diario: d } }
      CU.guarda(c.server); c.v.s = cuTexto(pd); c.ok('passa de 64 KB', c.v.s.length > 65535, c.v.s.length); c.server.runCommandSilent('save-all')
    }],
    [100, () => {
      var t = NBTIO.read('world_teste/kubejs_persistent_data.nbt'); if (t == null) { c.ok('o arquivo do mundo existe', false); return }
      c.ok('no disco está tudo', cuTexto(t) == c.v.s, cuTexto(t).length + ' de ' + c.v.s.length)
      for (var i = 0; i < 30; i++) delete CU.guardadas[quem + i]
      CU.guarda(c.server); c.ok('e sem elas não sobra parte solta', cuTexto(pd).indexOf(quem) < 0 && !pd.contains('apoc_vidas_' + Math.floor(c.v.s.length / CU_PARTE)))
    }]
  ]
})
// fechar e reabrir o mundo de verdade. `reabre`: o mesmo pack antes e depois. `vazio`: a primeira metade com a versão que gravava o texto vazio (roda.py --antes-com)
var IV_QUEM = '11111111-2222-3333-4444-555555555555'
function ivMuitos(c) {
  var ids = PS.orden.slice(0, 26), k; cuLee(c.server)
  ids.forEach(id => { var y = cuY(c.server, id); cuRec(y, 'pego', IV_QUEM, -12); y.diario = []; for (k = 0; k < 40; k++) y.diario.push({ t: k, q: 'sentarse un rato a mirar por la ventana', por: 'está cansada y ya es de tarde', c: 'hace' }) })
  CU.guarda(c.server); c.igual('vinte e seis pessoas', ids.length, 26); return ids
}
var ivLembra = (s, id) => { var y = cuY(s, id); return !!(y.rec && y.rec.pego) && y.rec.pego[IV_QUEM] !== undefined }   // guarda o dia, e o dia 0 também é lembrança
intSuite('vidas_reabre_antes', c => [[0, () => { ivMuitos(c); c.ok('passa de 64 KB', cuTexto(c.server.persistentData).length > 65535, cuTexto(c.server.persistentData).length) }], [40, () => {}]])
intSuite('vidas_reabre_depois', c => [[40, () => { var ids = PS.orden.slice(0, 26), n = ids.filter(id => ivLembra(c.server, id)).length; c.igual('depois de fechar e reabrir, as vinte e seis lembram do jogador', n, 26) }]])
intSuite('vidas_vazio_antes', c => [[0, () => { ivMuitos(c) }], [40, () => {}]])
intSuite('vidas_vazio_depois', c => [
  [40, () => {
    var pd = c.server.persistentData, id = PS.orden[0]
    c.ok('o mundo velho tinha perdido o texto', !pd.contains('apoc_vidas_n') && String(pd.getString('apoc_vidas')) == '', String(pd.getString('apoc_vidas')).length)
    c.ok('abre sem erro e ninguém lembra', !ivLembra(c.server, id)); ivMuitos(c)
    CU.y = {}; CU.leido = false; cuLee(c.server); c.igual('e daí em diante voltam a lembrar', PS.orden.slice(0, 26).filter(q => ivLembra(c.server, q)).length, 26)
  }]
])
