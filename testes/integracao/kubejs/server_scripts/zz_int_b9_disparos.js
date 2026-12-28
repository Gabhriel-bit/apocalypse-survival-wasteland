// Disparos ao longe em Larkin, de noite, com os infectados que o jogo cria sozinho e a distância de simulação do pack (8 chunks).
// Por disparo: quantos ouvem, quantos andaram de verdade (10 blocos ou mais para o ponto) e quantos acabam atrás do jogador. disparos_nada é a mesma conta sem disparo.
// disparos_meio: o jogador vai parar no caminho deles, a meia distância do ponto.
// Rodar: roda.py --raiz <worktree> --sementes -3590386801903754608 --suites disparos_nada,disparos_90,disparos_125,disparos_160,disparos_meio
const IDP = { SIM: 8, PD: 'apoc_cine_larkin' }
function idpPerto(L, p) { return intPerto(L, Number(p.x), Number(p.y), Number(p.z), 128).filter(e => DIF_ZUMBIS[String(e.type)] && e.isAlive()) }
function idpAtras(L, p) { return idpPerto(L, p).filter(e => e.getTarget() == p).length }
function idpForte(S) { S.runCommandSilent('effect give BotDisparo minecraft:resistance 600 4 true'); S.runCommandSilent('effect give BotDisparo minecraft:regeneration 600 4 true'); S.runCommandSilent('effect give BotDisparo minecraft:saturation 600 0 true') }
function idpSuite(nome, dist, meio) {
  return c => {
    var S = c.server, L = c.level, P = () => INT.bots.BotDisparo, passos = []
    passos.push([0, () => {
      var g = String(S.persistentData.getString(IDP.PD)), r = g != '' ? JSON.parse(g) : null
      c.ok('Larkin está no lugar', r != null, g); c.v.hora = L.getDayTime(); intDia(S, 3, 18000)
      c.v.x = r ? Math.floor(r.x) : 0; c.v.z = r ? Math.floor(r.z) : 0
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
      if (dist) c.ok('ninguém fora dos 12', c.v.vao.length <= 12, c.v.vao.length)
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
