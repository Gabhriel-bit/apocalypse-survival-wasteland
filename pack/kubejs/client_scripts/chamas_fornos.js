// Apocalypse Survival - a chama do forno fica na boca do forno.
//
// O jogo e o Iron Furnaces soltam a chama encostada na frente do bloco. O Weather2 empurra com o vento toda partícula a céu aberto, e a chama
// ia parar no chão, a um ou dois blocos. Aqui a chama que nasce num forno aceso vai para a boca do modelo e fica lá. A fumaça segue com o vento.
// Só no cliente. O filtro das partículas é do Java: sem chama no ar, quase nada roda.
var CHF = { liga: true, presas: [], erro: false, conta: 0 }
// a boca de cada modelo, em 1/16 de bloco, com a frente para o norte: x0, y0, x1, y1
var CHF_BOCA = {
  'minecraft:furnace': [4, 6, 12, 12],
  'ironfurnaces:copper_furnace': [3.4, 4.8, 11.4, 10.6], 'ironfurnaces:iron_furnace': [4, 5, 12, 11], 'ironfurnaces:silver_furnace': [4.4, 4, 11.6, 11.2],
  'ironfurnaces:gold_furnace': [2.6, 6, 13.4, 11.4], 'ironfurnaces:diamond_furnace': [1.6, 4, 10.4, 12.4], 'ironfurnaces:emerald_furnace': [1.6, 3.6, 9.6, 11.6],
  'ironfurnaces:crystal_furnace': [2.8, 3.4, 13.2, 10.8], 'ironfurnaces:obsidian_furnace': [4.4, 4.4, 11.6, 8.6], 'ironfurnaces:netherite_furnace': [4.6, 5, 11.4, 9.4]
}
var CHF_LADO = { north: [0, -1], south: [0, 1], west: [-1, 0], east: [1, 0] }
// de que bloco esta chama pode ter saído: ela nasce a 0.52 do centro, e o jogo ainda a desloca até 0.05 para qualquer lado. Pura. -> [[x, y, z, lado]]
function chfDonos(x, y, z) {
  var r = [], k, d, bx, bz, f
  for (k in CHF_LADO) {
    d = CHF_LADO[k]; bx = Math.floor(x - d[0] * 0.1); bz = Math.floor(z - d[1] * 0.1); f = (x - bx - 0.5) * d[0] + (z - bz - 0.5) * d[1]
    if (f > 0.465 && f < 0.575) r.push([bx, Math.floor(y + 0.06), bz, k])
  }
  return r
}
// um ponto na metade de baixo da boca, longe das beiradas. a e b vão de 0 a 1. Pura. -> [x, y, z]
function chfPonto(boca, lado, bx, by, bz, a, b) {
  var d = CHF_LADO[lado], l = (boca[0] + 1.6 + a * (boca[2] - boca[0] - 3.2)) / 16 - 0.5
  return [bx + 0.5 + d[0] * 0.52 - d[1] * l, by + (boca[1] + 1.4 + b * (boca[3] - boca[1]) * 0.3) / 16, bz + 0.5 + d[1] * 0.52 + d[0] * l]
}

if (typeof module === 'undefined') {
  global.CHAMAS_FORNOS = CHF
  var CHF_Chama = Java.loadClass('net.minecraft.client.particle.FlameParticle'), CHF_Folha = Java.loadClass('net.minecraft.client.particle.ParticleRenderType').PARTICLE_SHEET_OPAQUE
  var CHF_Filtra = Java.loadClass('com.google.common.collect.Iterables'), CHF_Mapa = Java.loadClass('com.google.common.collect.Multimaps')
  var chfNasce = p => {
    var i, q, b, id, w, donos = chfDonos(Number(p.x), Number(p.y), Number(p.z))
    for (i = 0; i < donos.length; i++) {
      q = donos[i]; b = Client.level.getBlock(q[0], q[1], q[2]); id = String(b.id)
      if (!CHF_BOCA[id] || String(b.properties.get('lit')) != 'true' || String(b.properties.get('facing')) != q[3]) continue
      w = chfPonto(CHF_BOCA[id], q[3], q[0], q[1], q[2], Math.random(), Math.random())
      p.setPos(w[0], w[1], w[2]); CHF.conta++
      return { p: p, x: w[0], y: w[1], z: w[2] }
    }
    return null
  }
  // o mapa do jogo é ordenado por tipo de partícula, e o Rhino procura nele o nome de tudo o que se chama ("get", "values"): cai. O Guava entrega o mesmo mapa sem isso
  var chfFila = () => { var i = CHF_Mapa.forMap(Client.particleEngine.particles).get(CHF_Folha).iterator(); return i.hasNext() ? i.next() : null }
  var chfPasso = () => {
    var fila = chfFila(), novas = []
    CHF.presas = CHF.presas.filter(c => !!c.p.isAlive())
    CHF.presas.forEach(c => { c.p.setPos(c.x, c.y, c.z); c.p.setParticleSpeed(0, 0, 0) })
    if (!fila) return
    CHF_Filtra.filter(fila, CHF_Chama).forEach(p => {
      if (Number(p.age) > 1) return                 // com vento o Weather2 já somou um de idade na primeira volta
      for (var i = 0; i < CHF.presas.length; i++) if (CHF.presas[i].p == p) return
      var c = chfNasce(p); if (c) novas.push(c)
    })
    if (novas.length) CHF.presas = CHF.presas.concat(novas)
  }
  // erro de Java não passa pelo catch do Rhino: a marca fica posta enquanto roda, e quem cai não tenta de novo a cada tique
  ClientEvents.tick(event => {
    if (CHF.erro || !CHF.liga) return
    if (!Client.level) { CHF.presas = []; return }
    CHF.erro = true; chfPasso(); CHF.erro = false
  })
  ClientEvents.loggedIn(event => { CHF.presas = []; CHF.erro = false })
} else module.exports = { CHF_BOCA: CHF_BOCA, CHF_LADO: CHF_LADO, chfDonos: chfDonos, chfPonto: chfPonto }
