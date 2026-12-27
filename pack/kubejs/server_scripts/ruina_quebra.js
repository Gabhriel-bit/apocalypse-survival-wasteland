// Animação de quebrar e desmontar móveis. Tabelas em startup_scripts/ruina_moveis.js.
//
// global.rotura.paso(level, x, y, z, paso, material, ruido)   paso: 1 = batido, 2 = meio quebrado, 3 = quebrado (o bloco vira o resto dele); ruido: 8, 12 ou 18 blocos, opcional, vai direto para o som
// global.rotura.cancela(level, x, y, z)                o jogador soltou: apaga as rachaduras
//
// - Nada roda por tick: cada quebra agenda duas ou três tarefas e termina em menos de dois segundos.
// - Os pedaços são block_display do Minecraft: não colidem, não são salvos e quem move é o cliente. No máximo 24 de cada vez no servidor inteiro.
// - Com muitos jogadores perto ou muitas quebras juntas, só mudam as rachaduras e a aparência.
// Dentro de função chamada várias vezes é var, não const/let (Rhino).

const ROT_TOPE = 24, ROT_VIDA = 30, ROT_CERCA = 24, ROT_MUCHOS = 6
const ROT_Pos = Java.loadClass('net.minecraft.core.BlockPos')
const ROT_Parte = Java.loadClass('net.minecraft.core.particles.ParticleTypes')
const ROT_Polvo = Java.loadClass('net.minecraft.core.particles.BlockParticleOption')
const ROT_Bloque = Java.loadClass('net.minecraft.world.level.block.Block')
// como cada material se move: n pedaços, força para fora, altura do salto, ticks até o chão, partículas
const ROT_MODO = {
  madera: { n: 2, sale: 0.7, alto: 0.35, cae: 10, polvo: 14 },
  tela: { n: 2, sale: 0.4, alto: 0.25, cae: 14, polvo: 18, pluma: 6 },
  chapa: { n: 1, sale: 0.5, alto: 0.10, cae: 9, polvo: 6 },
  aparato: { n: 2, sale: 0.6, alto: 0.20, cae: 10, polvo: 6, chispa: 12, humo: 5 },
  loza: { n: 3, sale: 0.5, alto: 0.15, cae: 8, polvo: 16 },
  vidrio: { n: 3, sale: 0.9, alto: 0.10, cae: 7, polvo: 26 },
  carton: { n: 1, sale: 0.3, alto: 0.15, cae: 12, polvo: 6 }
}
global.ROT_CONTA = { vivos: 0, pedazos: 0, simples: 0, rotos: 0 }

// --- cálculo puro: dá para testar sem o jogo
// de pé até caído: dois trechos (sai e cai) que o cliente interpola sozinho
// 6.283 = uma volta; Math.PI não existe no Rhino do pack
function rotTramos(modo, i, azar) {
  var a = (i / modo.n + azar() * 0.25) * 6.28318530717959, dx = Math.cos(a) * modo.sale, dz = Math.sin(a) * modo.sale, g = (azar() - 0.5) * 1.2, alto = 0.45 + azar() * 0.4
  return [
    { t: [0, alto, 0], r: rotGiro(1.4, a), d: 0 },
    { t: [dx * 0.55, alto + modo.alto, dz * 0.55], r: rotGiro(0.8 + g, a), d: 4 },
    { t: [dx, 0.02, dz], r: rotGiro(0, a), d: modo.cae - 4 }
  ]
}
// giro de `ang` para o lado que cai, mais a direção `yaw`; quatérnio x, y, z, w
function rotGiro(ang, yaw) {
  var s = Math.sin(ang / 2), c = Math.cos(ang / 2), sy = Math.sin(yaw / 2), cy = Math.cos(yaw / 2)
  return [cy * s, sy * c, -sy * s, cy * c]
}
function rotSimple(jugadores, vivos, n) { return jugadores > ROT_MUCHOS || vivos + n > ROT_TOPE }
// o vidro do Minecraft não tem frente: sai do que está ligado a ele
function rotFrente(p) { return p.facing || (p.north == 'true' || p.south == 'true' ? 'east' : 'north') }

// --- o jogo
function rotTransforma(q) {
  return '{translation:[' + q.t.map(v => v.toFixed(3) + 'f').join(',') + '],left_rotation:[' + q.r.map(v => v.toFixed(4) + 'f').join(',') + '],right_rotation:[0f,0f,0f,1f],scale:[1f,1f,1f]}'
}
function rotGrieta(level, x, y, z, etapa) {
  level.destroyBlockProgress(-1 - (Math.abs(x * 31 + y * 1009 + z * 7919) % 1000000), new ROT_Pos(x, y, z), etapa)
}
function rotPolvo(level, x, y, z, resto, m, parte) {
  var est = Block.getBlock('apocalypse:' + resto).defaultBlockState()
  level.sendParticles(new ROT_Polvo(ROT_Parte.BLOCK, est), x + 0.5, y + 0.5, z + 0.5, Math.ceil(m.polvo * parte), 0.28, 0.25, 0.28, 0.08)
  if (m.chispa) level.sendParticles(ROT_Parte.ELECTRIC_SPARK, x + 0.5, y + 0.6, z + 0.5, Math.ceil(m.chispa * parte), 0.2, 0.2, 0.2, 0.25)
  if (parte < 1) return
  if (m.humo) level.sendParticles(ROT_Parte.SMOKE, x + 0.5, y + 0.7, z + 0.5, m.humo, 0.15, 0.1, 0.15, 0.01)
  if (m.pluma) level.sendParticles(ROT_Parte.WHITE_ASH, x + 0.5, y + 0.9, z + 0.5, m.pluma, 0.3, 0.2, 0.3, 0.02)
}
function rotPedazo(level, x, y, z, bloque, tramos) {
  var e = level.createEntity('minecraft:block_display'), S = level.server
  e.setPosition(x + 0.5, y, z + 0.5)
  e.mergeNbt('{block_state:{Name:"apocalypse:' + bloque + '"},Tags:["apoc_rotura"],view_range:0.4f,transformation:' + rotTransforma(tramos[0]) + '}')
  e.spawn()
  global.ROT_CONTA.vivos++
  global.ROT_CONTA.pedazos++
  var mueve = q => () => { if (e.isAlive()) e.mergeNbt('{start_interpolation:0,interpolation_duration:' + q.d + ',transformation:' + rotTransforma(q) + '}') }
  S.scheduleInTicks(2, mueve(tramos[1]))
  S.scheduleInTicks(2 + tramos[1].d, mueve(tramos[2]))
  S.scheduleInTicks(ROT_VIDA, () => { global.ROT_CONTA.vivos--; e.discard() })
}

global.rotura = {
  paso: function (level, x, y, z, paso, material, ruido) {
    var b = level.getBlock(x, y, z), resto = global.ROTO.DE[String(b.id)]
    if (!resto) return false
    var mat = material || global.ROTO.MATERIAL[resto], m = ROT_MODO[mat], n = paso == 3 ? m.n : paso == 2 ? 1 : 0
    var cerca = level.getPlayers().filter(p => { var dx = p.getX() - x - 0.5, dy = p.getY() - y - 0.5, dz = p.getZ() - z - 0.5; return dx * dx + dy * dy + dz * dz < ROT_CERCA * ROT_CERCA }).length   // na conta: o KubeJS troca o nome de distanceToSqr(x, y, z)
    var simple = cerca == 0 || rotSimple(cerca, global.ROT_CONTA.vivos, n)
    if (paso == 3) {
      rotGrieta(level, x, y, z, -1)
      rotCambia(b, resto)
      global.ROT_CONTA.rotos++
    } else rotGrieta(level, x, y, z, paso == 1 ? 3 : 7)
    if (simple) global.ROT_CONTA.simples++
    else {
      rotPolvo(level, x, y, z, resto, m, paso / 3)
      for (var i = 0; i < n; i++) rotPedazo(level, x, y, z, global.ROTO.PEDAZO[mat], rotTramos(m, i, Math.random))
    }
    if (global.roturaSonido) global.roturaSonido(level, x, y, z, paso, mat, ruido)
    return true
  },
  cancela: function (level, x, y, z) { rotGrieta(level, x, y, z, -1) }
}
// a cama são dois blocos: a outra metade quebra junto
function rotCambia(b, resto) {
  var p = {}, props = b.properties
  ;['facing', 'part', 'north', 'south'].forEach(k => { if (props.containsKey(k)) p[k] = String(props.get(k)) })
  var f = rotFrente(p), D = { north: [0, -1], south: [0, 1], west: [-1, 0], east: [1, 0] }[f]
  if (p.part) {
    var s = p.part == 'foot' ? 1 : -1, o = b.offset(D[0] * s, 0, D[1] * s)
    if (String(o.id) == String(b.id)) rotPon(o, resto, f)
  }
  rotPon(b, resto, f)
}
// 2 = avisa o cliente; 16 = sem mexer nos vizinhos, para a outra metade da cama não cair
function rotPon(b, resto, f) { b.set('apocalypse:' + resto, { facing: f }, 2 | 16) }

// se o servidor desligou com um pedaço no ar, ele não fica no mundo
EntityEvents.spawned('minecraft:block_display', e => {
  if (e.entity.tags.contains('apoc_rotura') && e.entity.age > 0) e.cancel()
})
ServerEvents.loaded(e => { global.ROT_CONTA.vivos = 0; e.server.runCommandSilent('kill @e[type=minecraft:block_display,tag=apoc_rotura]') })
