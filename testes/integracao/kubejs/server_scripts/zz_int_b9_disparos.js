// Disparos ao longe em Larkin, de noite, com os infectados que o jogo cria sozinho e a distância de simulação do pack (8 chunks).
// Por disparo: quantos ouvem, quantos andaram de verdade (10 blocos ou mais para o ponto) e quantos acabam atrás do jogador. disparos_nada é a mesma conta sem disparo.
// disparos_meio: o jogador vai parar no caminho deles, a meia distância do ponto.
// Rodar: roda.py --raiz <worktree> --exclusivo --sementes -3590386801903754608 --suites disparos_mapa,disparos_nada,disparos_90,disparos_125,disparos_160,disparos_meio
const IDP = { SIM: 8, PD: 'apoc_cine_larkin' }
function idpPerto(L, p) { return intPerto(L, Number(p.x), Number(p.y), Number(p.z), 128).filter(e => DIF_ZUMBIS[String(e.type)] && e.isAlive()) }
function idpAtras(L, p) { return idpPerto(L, p).filter(e => e.getTarget() == p).length }
function idpForte(S) { S.runCommandSilent('effect give BotDisparo minecraft:resistance 600 4 true'); S.runCommandSilent('effect give BotDisparo minecraft:regeneration 600 4 true'); S.runCommandSilent('effect give BotDisparo minecraft:saturation 600 0 true') }
// o ponto da cena do ônibus; num mundo onde ela ainda não tocou, o cruzamento de Larkin, que já existe quando o mundo nasce
function idpLugar(S) { var g = String(S.persistentData.getString(IDP.PD)); return g != '' ? JSON.parse(g) : VD.antes ? { x: VD.antes.haven[0], z: VD.antes.haven[1] } : null }
// sem lugar ou com o mapa ainda por fazer, a suíte acaba aqui: o que viesse depois não mediria a rua
function idpPronto(c, r) {
  c.ok('Larkin está no lugar', r != null, r ? r.x + ' ' + r.z : 'sem cruzamento'); c.ok('o mapa do vale já estava pronto', hwListo(), VD.fase)
  if (r != null && hwListo()) return true
  c.passos = c.passos.slice(0, c.i + 1); return false
}
// antes de medir tempo: o cálculo do mapa do vale gasta parte de cada tick e tem de acabar primeiro
intSuite('disparos_mapa', c => {
  var n = 0, olha = () => { if (hwListo() || ++n > 120) c.ok('o mapa do vale terminou', hwListo(), VD.fase + ', ' + n * 2 + ' s'); else { vdApura(c.server); c.passos.push([40, olha]) } }
  return [[20, olha]]
})
function idpSuite(nome, dist, meio) {
  return c => {
    var S = c.server, L = c.level, P = () => INT.bots.BotDisparo, passos = []
    passos.push([0, () => {
      var r = idpLugar(S)
      if (!idpPronto(c, r)) return
      c.v.hora = L.getDayTime(); intDia(S, 3, 18000)
      c.v.x = Math.floor(r.x); c.v.z = Math.floor(r.z)
      S.getPlayerList().setViewDistance(10); S.getPlayerList().setSimulationDistance(IDP.SIM)
      intBot(S, 'BotDisparo', c.v.x, 200, c.v.z); P().setNoGravity(true); L.getChunkSource().move(P()); idpForte(S); DIS.vai = null; DIS.ultimo = null
    }])
    passos.push([200, () => {
      var y = Number(L.getHeight(DIS_Alto, c.v.x, c.v.z)); P().setNoGravity(false); intLeva(P(), c.v.x, y, c.v.z); L.getChunkSource().move(P()); idpForte(S)
    }])
    // meio minuto para o jogo povoar a rua
    passos.push([600, () => {
      var p = P(), l = idpPerto(L, p), rua = l.filter(e => disServe(e, 'minecraft:overworld')), a, b = null, n
      c.v.antes = l.length; c.v.rua = rua.length; c.v.atras0 = idpAtras(L, p); c.v.vao = []
      c.ok('há infectados na rua', rua.length > 0, rua.length + ' de ' + l.length)
      if (!dist) return
      // para o lado com mais infectados, como o pior caso
      for (a = 0; a < 8; a++) {
        n = rua.filter(e => Math.pow(Number(e.x) - c.v.x - Math.cos(a * 0.785398) * dist, 2) + Math.pow(Number(e.z) - c.v.z - Math.sin(a * 0.785398) * dist, 2) < 9216).length
        c.v.dir = (c.v.dir || []).concat([n]); if (b == null || n > b[0]) b = [n, a]
      }
      c.v.px = c.v.x + Math.cos(b[1] * 0.785398) * dist; c.v.pz = c.v.z + Math.sin(b[1] * 0.785398) * dist
      c.v.n = disOuve(S, { x: c.v.px, z: c.v.pz, alcance: 96, dim: 'minecraft:overworld' })
      if (DIS.vai) c.v.vao = DIS.vai.l.map(q => ({ e: q.e, k: Math.sqrt(q.k), x: q.x, z: q.z }))
      if (meio && c.v.vao.length) {
        // no meio do caminho do grupo
        var gx = 0, gz = 0; c.v.vao.forEach(q => { gx += q.x / c.v.vao.length; gz += q.z / c.v.vao.length })
        var mx = Math.floor((gx + c.v.px) / 2), mz = Math.floor((gz + c.v.pz) / 2)
        intLeva(P(), mx, Number(L.getHeight(DIS_Alto, mx, mz)), mz); L.getChunkSource().move(P())
      }
    }])
    passos.push([600, () => { c.v.meio = c.v.vao.filter(q => q.e.getTarget() == P()).length }])
    passos.push([640, () => {
      var p = P(), andou = [], sumiu = 0, atras = 0
      c.v.vao.forEach(q => {
        if (q.e.isRemoved() || !q.e.isAlive()) { sumiu++; return }
        if (q.e.getTarget() == p) atras++
        andou.push(Math.round(q.k - Math.sqrt(Math.pow(Number(q.e.x) - c.v.px, 2) + Math.pow(Number(q.e.z) - c.v.pz, 2))))
      })
      console.info('[DISPAROS] ' + nome + ': ' + c.v.antes + ' infectados, ' + c.v.rua + ' na rua | por direção ' + (c.v.dir || []).join(' ') + ' | foram ' + c.v.vao.length + ', andaram 10 ou mais ' + andou.filter(n => n >= 10).length + ', sumiram ' + sumiu + ', blocos ' + andou.join(' ') +
        ' | dos que foram, atrás do jogador: ' + c.v.meio + ' aos 30 s, ' + atras + ' no fim | atrás do jogador entre todos: ' + c.v.atras0 + ' antes, ' + idpAtras(L, p) + ' no fim')
      if (dist) c.ok('ninguém além do limite', c.v.vao.length <= DIS.MAX, c.v.vao.length)
      c.igual('o disparo terminou', DIS.vai, null)
      idpPerto(L, p).forEach(e => e.discard()); intSai(S, 'BotDisparo'); S.getPlayerList().setViewDistance(8); S.getPlayerList().setSimulationDistance(6); L.setDayTime(c.v.hora)
    }])
    return passos
  }
}
intSuite('disparos_nada', idpSuite('nada', 0, false))
intSuite('disparos_90', idpSuite('90', 90, false))
intSuite('disparos_125', idpSuite('125', 125, false))
intSuite('disparos_160', idpSuite('160', 160, false))
intSuite('disparos_meio', idpSuite('meio', 90, true))
// com o som (tiros_ao_longe.js) no mesmo servidor: a escuta entra na lista uma vez só e o disparo de lá chega aqui, com a linha "[Disparos] em x z" no log
intSuite('disparos_ligados', c => {
  var S = c.server, X = 2352, Z = 2112, conta = () => global.DISPAROS.oyen.filter(f => f === disOuve).length
  if (!global.tirosSoa) return [[0, () => { c.ok('sem o som neste ramo, nada a ligar', DIS.lista == null) }]]
  return [
    [0, () => { intPlataforma(S, X, 160, Z, 7); intBot(S, 'BotLigado', X, 160, Z); DIS.vai = null; DIS.ultimo = null }],
    [60, () => {
      c.igual('a escuta está na lista uma vez', conta(), 1)
      var d = global.tirosSoa(S, [{ p: INT.bots.BotLigado, x: X, z: Z }], 'cerco', true)
      c.ok('a série que atrai saiu', d != null); console.info('[DISPAROS] ligados: ponto ' + (d ? d.x + ' ' + d.z : 'nenhum'))
    }],
    [60, () => { c.igual('e continua uma vez só', conta(), 1); intSai(S, 'BotLigado') }]
  ]
})
// o que o jogador encontra de verdade: três disparos com o ponto sorteado pelo som (tiros_ao_longe.js), de dia e de noite, cada um depois de
// meio minuto sem disparo para comparar. "viram" = quantos dos que foram acharam o jogador no caminho; "atrás" = quantos o perseguem no fim.
// O custo é a mediana dos milissegundos por tick, meio minuto com o grupo andando contra meio minuto sem disparo; e o que custa mandar o grupo andar
const IDC = { l: null }
ServerEvents.tick(event => { if (IDC.l) IDC.l.push(Number(event.server.tickTimes[(event.server.getTickCount() + 99) % 100]) / 1e6) })
function idrConta(L, p) { var l = idpPerto(L, p); return { n: l.length, rua: l.filter(e => disServe(e, 'minecraft:overworld')), atras: idpAtras(L, p) } }
function idrMeio(l) { var q = l.slice().sort((a, b) => a - b); return q.length ? q[Math.floor(q.length / 2)] : 0 }
// a mediana não vê o trabalho que cai em um tick por segundo; a média sim
function idrMedia(l) { return l.length ? l.reduce((a, b) => a + b, 0) / l.length : 0 }
function idrSuite(nome, hora) {
  return c => {
    if (!global.tirosSoa) return [[0, () => { c.ok('sem o som neste ramo, nada a medir', true) }]]
    var S = c.server, L = c.level, P = () => INT.bots.BotDisparo, passos = [], i
    var tot = { mediaSem: [], mediaCom: [], maior: 0, disparos: 0, rua: 0, foram: 0, andaram: 0, viram: 0, atras: 0, atrasSem: 0, msCom: [], msSem: [], ordem: [] }
    passos.push([0, () => {
      var r = idpLugar(S)
      if (!idpPronto(c, r)) return
      c.v.hora = L.getDayTime(); intDia(S, 3, hora)
      c.v.x = Math.floor(r.x); c.v.z = Math.floor(r.z)
      S.getPlayerList().setViewDistance(10); S.getPlayerList().setSimulationDistance(IDP.SIM)
      intBot(S, 'BotDisparo', c.v.x, 200, c.v.z); P().setNoGravity(true); L.getChunkSource().move(P()); idpForte(S); DIS.vai = null; DIS.ultimo = null
    }])
    passos.push([200, () => { P().setNoGravity(false); intLeva(P(), c.v.x, Number(L.getHeight(DIS_Alto, c.v.x, c.v.z)), c.v.z); L.getChunkSource().move(P()); idpForte(S) }])
    // quem já o persegue sai: cada janela começa sem os de antes
    var limpa = () => { idpPerto(L, P()).forEach(e => { if (e.getTarget() == P()) e.discard() }); idpForte(S) }
    var semDisparo = () => { limpa(); c.v.a = idrConta(L, P()); tot.rua += c.v.a.rua.length; IDC.l = [] }
    var atira = () => {
      var ms = idrMeio(IDC.l), b = idrConta(L, P()), foi = c.v.a.rua.filter(e => e.isAlive() && e.getTarget() == P()).length
      tot.msSem.push(ms); tot.mediaSem.push(idrMedia(IDC.l)); tot.atrasSem += b.atras
      console.info('[DISPAROS] ' + nome + ' sem disparo: ' + c.v.a.n + ' infectados antes e ' + b.n + ' depois, ' + c.v.a.rua.length + ' na rua, ' + foi + ' deles atrás do jogador; ' + ms.toFixed(2) + ' ms por tick')
      limpa(); DIS.vai = null; DIS.ultimo = null; c.v.a = idrConta(L, P())
      c.v.d = global.tirosSoa(S, [{ p: P(), x: c.v.x, z: c.v.z }], 'dois', true); c.v.vai = DIS.vai
      c.v.vao = DIS.vai ? DIS.vai.l.map(q => ({ e: q.e, k: Math.sqrt(q.k) })) : []; IDC.l = []
    }
    var meio = () => {
      c.v.ms = idrMeio(IDC.l); c.v.media = idrMedia(IDC.l); IDC.l = null; c.v.b = idrConta(L, P())
      // mandar o grupo andar acontece uma vez por segundo
      if (DIS.vai) { var t = vdNanos(); disAnda(Number(S.getTickCount())); tot.ordem.push((vdNanos() - t) / 1e6) }
    }
    var fecha = n => {
      var p = P(), b = idrConta(L, p), v = c.v.vai, l = c.v.vao, andou = 0, atras = 0
      l.forEach(q => { if (q.e.isRemoved() || !q.e.isAlive()) return; if (q.e.getTarget() == p) atras++; if (q.k - Math.sqrt(Math.pow(Number(q.e.x) - c.v.d.x, 2) + Math.pow(Number(q.e.z) - c.v.d.z, 2)) >= 10) andou++ })
      if (c.v.d) { tot.disparos++; tot.foram += l.length; tot.maior = Math.max(tot.maior, l.length); tot.andaram += andou; tot.viram += v ? v.alvo : 0; tot.atras += atras; tot.msCom.push(c.v.ms); tot.mediaCom.push(c.v.media) }
      console.info('[DISPAROS] ' + nome + ' disparo ' + n + ': ' + (c.v.d ? 'a ' + Math.round(Math.sqrt(Math.pow(c.v.d.x - c.v.x, 2) + Math.pow(c.v.d.z - c.v.z, 2))) + ' blocos' : 'sem lugar') + ', ' + c.v.a.n + ' infectados antes, ' + c.v.b.n + ' aos 30 s e ' + b.n + ' no fim, ' + c.v.a.rua.length + ' na rua, foram ' + l.length + ', andaram 10 ou mais ' + andou + ', viram o jogador ' + (v ? v.alvo : 0) + ', atrás no fim ' + atras + '; atrás entre todos ' + c.v.b.atras + ' aos 30 s e ' + b.atras + ' no fim; ' + c.v.ms.toFixed(2) + ' ms por tick')
    }
    passos.push([400, semDisparo])
    for (i = 1; i <= 3; i++) (n => { passos.push([600, atira]); passos.push([600, meio]); passos.push([640, () => { fecha(n); if (n < 3) semDisparo() }]) })(i)
    passos.push([1, () => {
      var a = tot.msSem.reduce((x, y) => x + y, 0) / 3, b = tot.msCom.reduce((x, y) => x + y, 0) / 3
      console.info('[DISPAROS] ' + nome + ' total: ' + JSON.stringify(tot)); console.info('[DISPAROS] ' + nome + ' custo: ' + a.toFixed(2) + ' ms sem disparo, ' + b.toFixed(2) + ' ms com disparo, ' + ((b / a - 1) * 100).toFixed(1) + '%; pela média ' + ((idrMedia(tot.mediaCom) / idrMedia(tot.mediaSem) - 1) * 100).toFixed(1) + '%')
      c.igual('três disparos', tot.disparos, 3); if (nome != 'dia') c.ok('havia infectados na rua', tot.rua > 0, tot.rua); c.ok('nunca mais de ' + DIS.MAX + ' por disparo', tot.maior <= DIS.MAX, tot.maior); c.igual('o último terminou', DIS.vai, null)
      idpPerto(L, P()).forEach(e => e.discard()); IDC.l = null; intSai(S, 'BotDisparo'); S.getPlayerList().setViewDistance(8); S.getPlayerList().setSimulationDistance(6); L.setDayTime(c.v.hora)
    }])
    return passos
  }
}
intSuite('disparos_dia', idrSuite('dia', 2000))
intSuite('disparos_noite', idrSuite('noite', 14000))
intSuite('disparos_noite2', idrSuite('noite2', 14000))      // mais três pares: três só não separam 4 % de 5 %
// a horda não cresce: com os mesmos infectados ao lado, o disparo leva gente numa noite comum e ninguém na noite de horda, e em nenhum caso nasce alguém
intSuite('disparos_horda', c => {
  var S = c.server, L = c.level, X = 2352, Z = 2112, v = c.v, d = { x: X + 60, z: Z, alcance: 96, dim: 'minecraft:overworld' }
  return [
    [0, () => { v.hora = L.getDayTime(); intDia(S, 3, 18000); intPlataforma(S, X, 160, Z, 12); intBot(S, 'BotHorda', X, 160, Z); intLimpa(L, X, 160, Z, 60); DIS.vai = null; DIS.ultimo = null }],
    [40, () => { v.l = [-6, -3, 3, 6].map(q => intMob(L, 'minecraft:zombie', X + q, 160, Z + 8, {})); v.l.forEach(e => e.setTarget(null)) }],
    [2, () => {
      v.l.forEach(e => e.setTarget(null)); var antes = intPerto(L, X, 160, Z, 60).length
      // no mesmo tick, para a horda de verdade não começar
      L.setDayTime(7 * 24000 + 18000); v.horda = disOuve(S, d); L.setDayTime(3 * 24000 + 18000); v.comum = disOuve(S, d); DIS.vai = null; DIS.ultimo = null
      c.igual('em noite de horda não vai ninguém', v.horda, 0); c.ok('numa noite comum vão', v.comum > 0, v.comum); c.igual('e não nasce ninguém', intPerto(L, X, 160, Z, 60).length, antes)
      intLimpa(L, X, 160, Z, 60); intSai(S, 'BotHorda'); L.setDayTime(v.hora)
    }]
  ]
})
