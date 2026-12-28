// Talar un árbol con hacha se nota. El Tree Harvester tira el árbol entero, pero el primer tronco tarda más cuanto más grande es el árbol
// (14 troncos: casi 4 veces más) y solo quedan las grietas del juego, que de noche no se ven: parece que el hacha no anda.
// Aquí saltan astillas y cruje la madera cada vez que se avanza un décimo. No cambia cuánto se tarda. Solo lo ve y lo oye quien tala.
// El aviso que lo explica, una sola vez, sale de server_scripts/tala_se_nota.js.
const TSN = { pos: '', p: 0.0, n: 0, LENTO: 40, erro: false }

// suma lo de este tic y dice si pasó un décimo nuevo: 0 no, 1 a 9 sí. Un tronco que se corta rápido no necesita nada. Puro.
function tsnAvanza(t, pos, vel) {
  if (pos != t.pos) { t.pos = pos; t.p = 0.0; t.n = 0 }
  if (!(vel > 0) || vel * t.LENTO > 1) return 0
  t.p += vel
  var n = Math.min(9, Math.floor(t.p * 10 + 0.0001))
  if (n <= t.n) return 0
  t.n = n
  return n
}

if (typeof module === 'undefined') {
  var TSN_Polvo = Java.loadClass('net.minecraft.core.particles.BlockParticleOption'), TSN_Parte = Java.loadClass('net.minecraft.core.particles.ParticleTypes'), TSN_BP = Java.loadClass('net.minecraft.core.BlockPos')
  ClientEvents.tick(event => {
    if (TSN.erro) return
    try {
      var p = Client.player, g = Client.gameMode, h = Client.hitResult
      if (p == null || Client.level == null || g == null || !g.isDestroying() || h == null || String(h.getType()) != 'BLOCK') { TSN.pos = ''; return }
      var q = h.getBlockPos(), x = q.getX(), y = q.getY(), z = q.getZ(), b = Client.level.getBlock(x, y, z)
      if (!p.mainHandItem.hasTag('minecraft:axes') || !b.hasTag('minecraft:logs')) { TSN.pos = ''; return }
      var e = b.blockState, n = tsnAvanza(TSN, x + ',' + y + ',' + z, Number(e.getDestroyProgress(p, Client.level, q)))
      if (n == 0) return
      // las astillas salen de la cara que se golpea
      var l = h.getLocation(), d = h.getDirection(), dx = d.getStepX(), dy = d.getStepY(), dz = d.getStepZ(), polvo = new TSN_Polvo(TSN_Parte.BLOCK, e)
      for (var i = 0; i < 4 + n; i++) Client.level.addParticle(polvo, l.x() + dx * 0.06 + (Math.random() - 0.5) * 0.35, l.y() + dy * 0.06 + (Math.random() - 0.5) * 0.35, l.z() + dz * 0.06 + (Math.random() - 0.5) * 0.35, dx * 0.12, 0.08 + dy * 0.1, dz * 0.12)
      p.playSound('minecraft:block.wood.break', 0.35 + n * 0.04, 1.1 - n * 0.06)      // cada vez más grave: se oye que falta poco
    } catch (err) { TSN.erro = true; console.error('[Apocalypse] tala: ' + err) }
  })
}
if (typeof module !== 'undefined') module.exports = { tsnAvanza: tsnAvanza, TSN: TSN }
