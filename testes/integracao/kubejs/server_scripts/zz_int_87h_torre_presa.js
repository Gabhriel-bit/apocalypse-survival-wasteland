// Integração: face que atira sem parar e não fere ninguém. Duas causas, uma torre por caso, todas ao mesmo tempo (uns 20 s):
//   - o infectado de elite com Knocking empurra quem o fere; o atirador falso não tem tick e a bala herda o empurrão para sempre;
//   - o alvo colado na torre: a boca do cano fica dentro dele, e a bala que nasce dentro de um corpo não o acerta.
//   roda.py --suites torre_presa
const TPR = { q: [], liga: false }
const TPR_ARMA = '{GunId:"tacz:glock_17",GunFireMode:"SEMI",GunCurrentAmmoCount:17,HasBulletInBarrel:1b}'
function tprTiros(b) { return Number(TMS_RT[tmsChave(b.m)].faces[1].tiros || 0) }
EntityEvents.hurt(event => {
  if (!TPR.liga) return
  var a = event.source.getActual(), u = String(event.entity.getUuid())
  if (a != null && global.torreEhFake(a)) TPR.q.forEach(b => { if (b.alvo && String(b.alvo.getUuid()) == u && b.visto != event.server.getTickCount()) { b.visto = event.server.getTickCount(); b.golpes++ } })
})
ServerEvents.tick(event => {
  if (TPR.liga) TPR.q.forEach(b => {
    b.alvo.setHealth(1000)
    b.m.getTraitByName('energy').storage.receiveEnergy(5000, false)
    // o que KnockingAffix faz com o atacante: LivingEntity.knockback com força 10
    if (b.empurra && ++b.t == 60) TMS_RT[tmsChave(b.m)].faces[1].fp.knockback(10, 0.8, 0.6)
  })
})
intSuite('torre_presa', c => {
  // dist: do centro da torre ao centro do alvo, a leste. alto: torre em cima de uma coluna
  var CASOS = [
    { n: 'alvo a 6 blocos, sem empurrão', dist: 6 }, { n: 'alvo a 6 blocos, empurrada', dist: 6, empurra: true },
    { n: 'torre a 3 blocos do chão, alvo a 9, empurrada', dist: 9, alto: 3, empurra: true },
    { n: 'zumbi colado', dist: 0.85 }, { n: 'zumbi colado, empurrada', dist: 0.85, empurra: true }, { n: 'zumbi a meio bloco', dist: 1.3 }
  ]
  var s = c.level.getSharedSpawnPos(), passos = []
  passos.push([0, () => {
    TPR.q = CASOS.map((k, i) => ({ k: k, n: k.n, empurra: k.empurra, x: s.getX() + (i % 3 - 1) * 36, z: s.getZ() + 60 + Math.floor(i / 3) * 36, y: 200 + (k.alto || 0), golpes: 0, visto: -1, t: 0 }))
    TPR.q.forEach(b => {
      intPlataforma(c.server, b.x, 200, b.z, 12)
      if (b.k.alto) c.server.runCommandSilent('fill ' + b.x + ' 200 ' + b.z + ' ' + b.x + ' ' + (b.y - 1) + ' ' + b.z + ' stone_bricks')
    })
    INT.chao = { x: s.getX(), z: s.getZ() + 78, raio: 30, t: 0 }      // a torre só tem tick quando o chunk tem
  }])
  passos.push([40, () => {
    TPR.q.forEach(b => {
      c.level.getBlock(b.x, b.y, b.z).set('kubejs:torre_monitoramento')
      b.m = $TIMachine.ofMachine(c.level, new INT_BlockPos(b.x, b.y, b.z)).get()
      b.m.getTraitByName('arma').storage.setStackInSlot(1, Item.of('tacz:modern_kinetic_gun', TPR_ARMA))
      for (var i = 0; i < 4; i++) b.m.getTraitByName('municao').storage.setStackInSlot(i, Item.of('tacz:ammo', 60, '{AmmoId:"tacz:9mm"}'))
      var e = c.level.createEntity('minecraft:husk')
      e.setPos(b.x + 0.5 + b.k.dist, 200, b.z + 0.5)
      e.mergeNbt({ NoAI: true, PersistenceRequired: true, Silent: true, IsBaby: false })
      e.spawn(); e.setMaxHealth(1000); e.setHealth(1000)
      b.alvo = e
    })
    TPR.liga = true
  }])
  passos.push([120, () => { TPR.q.forEach(b => { b.t0 = tprTiros(b); b.g0 = b.golpes }) }])
  passos.push([200, () => {
    TPR.liga = false
    TPR.q.forEach(b => {
      var t = tprTiros(b) - b.t0, g = b.golpes - b.g0
      console.error('[PRESA] ' + b.n + ': ' + t + ' tiros, ' + g + ' acertos em 10 s')
      c.ok(b.n + ': atira e fere', t >= 10 && g >= t * 0.8, t + ' tiros, ' + g + ' acertos')
      b.alvo.discard(); c.level.getBlock(b.x, b.y, b.z).set('minecraft:air')
    })
  }])
  return passos
})
