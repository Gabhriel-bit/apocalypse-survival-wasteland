// Integração: até onde a Torre de Monitoramento inclina a arma. Perto (5 blocos na horizontal) vai de 90 para cima a 90 para baixo;
// mais longe, 60 para cima e 35 para baixo. Uma torre por caso, no ar e a 36 blocos uma da outra (o alcance é 16), todas ao mesmo tempo.
//   roda.py --suites torre_angulo        (uns 30 s com o servidor no ar; mundo novo ou usado)
// Linhas "[ANGULO]" no registro: tiros, acertos e vida de cada caso, e por que cada face atira ou não.

const TA = { casos: [], tick: 0, gol: {}, liga: false }
const TA_PASSO = 36, TA_LADO = 5, TA_VIDA = 1000
const TA_Maquina = Java.loadClass('com.lowdragmc.mbd2.api.machine.IMachine')
const TA_Clip = Java.loadClass('net.minecraft.world.level.ClipContext'), TA_CB = Java.loadClass('net.minecraft.world.level.ClipContext$Block'), TA_CF = Java.loadClass('net.minecraft.world.level.ClipContext$Fluid')

// um caso: armas (faces), zumbis [dx, altura dos pés, dz] a partir do centro e da base da torre, obra(bloco) e quem anda
function taCaso(nome, armas, zs, obra, anda) {
  var n = TA.casos.length
  TA.casos.push({ nome: nome, armas: armas, zs: zs, obra: obra, anda: anda, x: TA.x + (n % TA_LADO) * TA_PASSO, y: TA.y, z: TA.z + Math.floor(n / TA_LADO) * TA_PASSO, mobs: [], perdeu: 0, giro: 0, yaw: null, tinha: null })
}
function taArma(id, balas) { return Item.of('tacz:modern_kinetic_gun', '{GunId:"' + id + '",GunFireMode:"SEMI",GunCurrentAmmoCount:' + balas + ',HasBulletInBarrel:1b}') }
function taBloco(c, q, dx, dy, dz, id) { c.level.getBlock(q.x + dx, q.y + dy, q.z + dz).set(id) }
function taPoe(e, q, p) { e.setPos(q.x + 0.5 + p[0], q.y + p[1], q.z + 0.5 + p[2]) }
function taMaq(c, q) { return TA_Maquina.ofMachine(c.level, new INT_BlockPos(q.x, q.y, q.z)).get() }
function taRt(c, q) { return global.torreDebug()[tmsChave(taMaq(c, q))] }
function taAcha(nome) { return TA.casos.filter(q => q.nome == nome)[0] }
function taTiros(c, q) { return taRt(c, q).faces.reduce((a, f) => a + Number(f.tiros || 0), 0) }

function taMonta(c, q) {
  var m, i, o, r
  for (i = -6; i <= 6; i++) for (o = -6; o <= 6; o++) for (r = -12; r <= 16; r++) if (String(c.level.getBlock(q.x + i, q.y + r, q.z + o).id) != 'minecraft:air') taBloco(c, q, i, r, o, 'minecraft:air')
  if (q.obra) q.obra(q)
  taBloco(c, q, 0, 0, 0, 'kubejs:torre_monitoramento')
  m = taMaq(c, q)
  q.armas.forEach(k => m.getTraitByName('arma').storage.setStackInSlot(k, taArma('tacz:glock_17', 17)))
  m.getTraitByName('municao').storage.setStackInSlot(0, Item.of('tacz:ammo', 60, '{AmmoId:"tacz:9mm"}'))
  m.getTraitByName('energy').storage.receiveEnergy(1000000, false)
}
function taZumbis(c, q) {
  q.zs.forEach(p => {
    var e = intMob(c.level, 'minecraft:zombie', q.x, q.y, q.z, { NoAI: true, NoGravity: true, PersistenceRequired: true, Silent: true })
    taPoe(e, q, p); e.setMaxHealth(TA_VIDA); e.setHealth(TA_VIDA)
    q.mobs.push(e)
  })
}
function taVida(q) { return q.mobs.map(e => Number(e.getHealth()).toFixed(0)).join('/') }
function taAcertos(q) { return q.mobs.map(e => TA.gol[String(e.getUuid())] || 0) }
function taPonto(v) { return ['x', 'y', 'z'].map(k => Number(tmsV(v, k))) }

// por que cada face pega ou não cada zumbi: inclinação, setor, e o primeiro bloco na linha até o peito
function taPorque(c, q) {
  var m = taMaq(c, q), rt = taRt(c, q)
  q.mobs.forEach((e, n) => {
    var s = [0, 1, 2, 3].map(i => {
      var piv = tmsPivo(m, i), alvo = tmsPontoAlvo(e), ang = tmsAngulos(piv, alvo), ce = tmsDoCentro(m, e)
      var r = c.level.clip(new TA_Clip(piv, alvo, TA_CB.COLLIDER, TA_CF.NONE, tmsFake(m, rt, i))), b = r.getBlockPos(), miss = String(r.getType()) == 'MISS'
      return 'NESW'[i] + ' ' + (-ang[1]).toFixed(1) + '° setor ' + (tmsNoSetor(i, ang, ce, false) ? 'sim' : 'não') + ' vista ' + (miss ? 'livre' : 'tapada em ' + [b.getX() - q.x, b.getY() - q.y, b.getZ() - q.z].join(',') + ' ' + String(c.level.getBlock(b).id))
    })
    console.info('[ANGULO] porque ' + q.nome + ' zumbi ' + n + ' (' + q.zs[n].join(', ') + ', altura ' + Number(e.getBbHeight()).toFixed(2) + '): ' + s.join(' | '))
  })
}

EntityEvents.hurt(event => {
  if (!TA.liga) return
  var a = event.source.getActual()
  if (a == null || !global.torreEhFake(a)) return
  var u = String(event.entity.getUuid()), k = u + ' ' + String(a.getUuid()) + ' ' + TA.tick
  if (TA.ult == k) return      // a mesma bala bate em duas partes: dano comum e perfurante
  TA.ult = k; TA.gol[u] = (TA.gol[u] || 0) + 1
})

ServerEvents.tick(event => {
  if (!TA.liga) return
  TA.tick++
  TA.casos.forEach(q => {
    if (!q.mobs.length) return
    if (q.anda) taPoe(q.mobs[0], q, q.anda(TA.tick))
    var rt = TMS_RT[q.chave], f
    if (!rt) return
    f = rt.faces[q.armas[0]]
    if (q.tinha && !f.alvo && !(f.recargaAte > 0)) q.perdeu++      // recarregar sempre solta o alvo
    q.tinha = f.alvo != null
    if (q.yaw != null) q.giro += Math.abs(tmsWrap(f.yaw - q.yaw))
    q.yaw = f.yaw
  })
})

function taCasa(c, poste, lado) {      // a sala da horda: 7 x 7 por fora, 3 de altura e teto; a torre fica no meio do teto, num poste de três ou a `lado` blocos do meio
  return q => {
    var i, j, y, piso = poste ? -7 : -4
    for (i = -3; i <= 3; i++) for (j = -3; j <= 3; j++) for (y = 0; y < 4; y++) if (y == 3 || Math.abs(i) == 3 || Math.abs(j) == 3) taBloco(c, q, i - (lado || 0), piso + y, j, 'minecraft:stone_bricks')
    if (poste) for (y = -3; y < 0; y++) taBloco(c, q, 0, y, 0, 'minecraft:stone_bricks')
  }
}
function taColuna(c) { return q => { var i, j; for (i = -6; i <= 6; i++) for (j = -6; j <= 6; j++) taBloco(c, q, i, -11, j, 'minecraft:stone'); for (i = -10; i < 0; i++) taBloco(c, q, 0, i, 0, 'minecraft:stone_bricks') } }
function taTampa(c, h, id) { return q => { for (var i = -2; i <= 2; i++) for (var j = -2; j <= 2; j++) taBloco(c, q, i, h, j, id) } }

intSuite('torre_angulo', c => {
  var todas = [0, 1, 2, 3], muro = h => [[3.8, h, 0], [-3.8, h, 0], [0, h, 3.8], [0, h, -3.8], [3.8, h, 3], [-3.8, h, -3]]
  var acerta = (n, k) => { var q = taAcha(n), a = taAcertos(q)[k || 0]; c.ok(n + ': acerta', a >= 5, 'vida ' + TA_VIDA + ' -> ' + taVida(q) + ', acertos ' + a + ', tiros ' + taTiros(c, q)) }
  var quieta = n => { var q = taAcha(n); c.ok(n + ': não atira', taTiros(c, q) == 0 && taVida(q).split('/').every(v => Number(v) == TA_VIDA), 'vida ' + TA_VIDA + ' -> ' + taVida(q) + ', tiros ' + taTiros(c, q)) }
  return [
    [0, () => {
      var s = c.level.getSharedSpawnPos()      // em volta do início os chunks já estão prontos
      TA.casos = []; TA.gol = {}; TA.tick = 0; TA.liga = false
      TA.x = s.getX() - 72; TA.y = 240; TA.z = s.getZ() - 54
      c.server.runCommandSilent('forceload add ' + s.getX() + ' ' + s.getZ())
      c.server.runCommandSilent('gamerule doMobSpawning false'); c.server.runCommandSilent('gamerule doDaylightCycle false'); c.server.runCommandSilent('time set 18000')
      taCaso('1a acima, no centro', todas, [[0, 9, 0]])
      taCaso('1b acima, a 1 do centro', todas, [[0.7, 9, 0.7]])
      taCaso('1c acima, a 4 para o lado', todas, [[4, 12, 0]])
      taCaso('2a abaixo, colado na coluna', todas, [[0.85, -10, 0]], taColuna(c))
      taCaso('4 mesmo nível, a 10', todas, [[10, 0, 0]])                        // fim da fila: atira para fora da grade
      taCaso('2b abaixo, a 4 para o lado', todas, [[4, -10, 0]], taColuna(c))
      taCaso('2c abaixo no centro, sem coluna', todas, [[0, -10, 0]])
      taCaso('2d abaixo, na quina da coluna', todas, [[0.85, -10, 0.85]], taColuna(c))
      taCaso('3a a 7, acima de 60', todas, [[7, 12, 0]])
      taCaso('3b a 7, abaixo de 35', todas, [[7, -8, 0]])
      taCaso('5a bloco no caminho, acima', todas, [[0, 9, 0]], taTampa(c, 5, 'minecraft:stone'))
      taCaso('5b bloco no caminho, abaixo', todas, [[0, -10, 0]], taTampa(c, -5, 'minecraft:stone'))
      taCaso('6a só a face norte, no centro', [0], [[0, 9, 0]])
      taCaso('6b só a face norte, 0,9 atrás dela', [0], [[0, 13, 0.9]])
      taCaso('7 vai e volta na linha dos 5', [1], [[4.8, 12, 0]], null, t => [5.05 + 0.3 * Math.sin(t / 4), 12, 0])
      taCaso('8a dá voltas em cima do centro', [1], [[0.3, 9, 0]], null, t => [0.3 * Math.cos(t / 10), 9, 0.3 * Math.sin(t / 10)])
      taCaso('8b treme na vertical da arma', [1], [[0.56, 9, 0]], null, t => [0.5625 + (t % 2 ? 0.1 : -0.1), 9, 0])
      taCaso('9 em pé na própria torre', todas, [[0, 1, 0]])
      taCaso('sala 7 x 7, torre no teto', todas, muro(-4), taCasa(c, false))
      taCaso('sala 7 x 7, poste de três', todas, muro(-7), taCasa(c, true))
      taCaso('sala 7 x 7, torre na borda do teto', todas, [[0.8, -4, 0], [0.8, -4, 3], [0.8, -4, -3]], taCasa(c, false, 3))
      TA.casos.forEach(q => { taMonta(c, q); q.chave = tmsChave(taMaq(c, q)) })
    }],
    [40, () => { TA.casos.forEach(q => taZumbis(c, q)); TA.liga = true; c.ok('todos os zumbis no mundo', TA.casos.every(q => q.mobs.every(e => e.isAlive()))) }],
    [200, () => {
      TA.casos.forEach(q => { taPorque(c, q); console.info('[ANGULO] caso ' + q.nome + ': tiros ' + taTiros(c, q) + ', acertos ' + taAcertos(q).join('/') + ', vida ' + taVida(q) + ', alvo solto ' + q.perdeu + ' vezes, giro somado ' + q.giro.toFixed(0) + '°, faces ' + taRt(c, q).faces.map(f => Number(f.tiros || 0) + ' tiros a ' + (-f.pitch).toFixed(0) + '°').join(', ')) })
      ;['1a acima, no centro', '1b acima, a 1 do centro', '1c acima, a 4 para o lado', '2a abaixo, colado na coluna', '2b abaixo, a 4 para o lado', '2c abaixo no centro, sem coluna', '2d abaixo, na quina da coluna', '4 mesmo nível, a 10', '6a só a face norte, no centro', '6b só a face norte, 0,9 atrás dela', '7 vai e volta na linha dos 5', '8a dá voltas em cima do centro', '8b treme na vertical da arma'].forEach(n => acerta(n))
      ;['3a a 7, acima de 60', '3b a 7, abaixo de 35', '5a bloco no caminho, acima', '5b bloco no caminho, abaixo', '9 em pé na própria torre'].forEach(quieta)
      c.igual('7: o alvo que vai e volta na linha não se solta', taAcha('7 vai e volta na linha dos 5').perdeu, 0)
      c.ok('8b: a arma não gira atrás de quem treme embaixo dela', taAcha('8b treme na vertical da arma').giro < 1, taAcha('8b treme na vertical da arma').giro)
      // meia volta para mirar; e em cada recarga, já sem alvo, ela começa a voltar ao repouso por até 9 ticks
      c.ok('1a: a arma para de girar', taAcha('1a acima, no centro').giro < 300, taAcha('1a acima, no centro').giro)
      // a contraprova: os mesmos zumbis a 5 exatos, e sem o bloco no caminho
      ;['3a a 7, acima de 60', '3b a 7, abaixo de 35'].forEach(n => { var q = taAcha(n); q.zs[0][0] = 5; taPoe(q.mobs[0], q, q.zs[0]) })
      taTampa(c, 5, 'minecraft:air')(taAcha('5a bloco no caminho, acima')); taTampa(c, -5, 'minecraft:air')(taAcha('5b bloco no caminho, abaixo'))
    }],
    [140, () => {
      ;['3a a 7, acima de 60', '3b a 7, abaixo de 35', '5a bloco no caminho, acima', '5b bloco no caminho, abaixo'].forEach(n => { var q = taAcha(n); c.ok('contraprova de ' + n + ': agora acerta', taAcertos(q)[0] >= 3, 'vida ' + taVida(q) + ', acertos ' + taAcertos(q)[0]) })
      TA.liga = false
      TA.casos.forEach(q => { q.mobs.forEach(e => e.discard()); taBloco(c, q, 0, 0, 0, 'minecraft:air') })
      c.server.runCommandSilent('forceload remove all')
    }]
  ]
})
