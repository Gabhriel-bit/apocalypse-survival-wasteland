// SÓ NO SERVIDOR DE TESTE (ver zz_selftest.js). Autoteste da morte de quem está infectado (26.12.7.0, hordes-common.toml).
//   /kubejs custom_command apoc_selftest_infeccao     (o driver carrega antes os chunks em volta de 0,0)
// Um jogador de verdade (não um FakePlayer, que o The Hordes ignora) morre com itens. As coisas têm de ficar no corpo do
// Corpse, sem zumbi. No fim liga a opção de volta só na memória, para provar que o teste enxerga o zumbi que levava tudo.
// Saída: "SELFTEST OK n/n (infeccao)".

const SI_Hordes = Java.loadClass('net.smileycorp.hordes.infection.HordesInfection')
const SI_Config = Java.loadClass('net.smileycorp.hordes.config.InfectionConfig')
const SI_Mao = Java.loadClass('net.minecraft.world.InteractionHand')
const SI_Y = 241
const SI_ITENS = [['minecraft:iron_sword', 1], ['minecraft:bread', 32], ['legendarysurvivaloverhaul:purified_water_bottle', 1]]

function siPerto(level, x, tipo) {
  var r = []
  level.getAllEntities().forEach(e => { if (e.isAlive() && String(e.type) == tipo && Math.abs(e.getX() - x) < 4 && Math.abs(e.getZ() - 8) < 4 && Math.abs(e.getY() - SI_Y) < 6) r.push(e) })
  return r
}
// morre em x com os itens na mochila; devolve o jogador
function siMorre(server, level, x, n, infectado) {
  server.runCommandSilent('fill ' + (x - 3) + ' ' + (SI_Y - 1) + ' 5 ' + (x + 3) + ' ' + (SI_Y - 1) + ' 11 minecraft:stone')
  var j = new ST_ServerPlayer(server, level, new ST_Profile(ST_UUID.fromString('5b1d7c2e-0000-4000-8000-00000000d23' + n), 'apoc_infec' + n))
  new ST_Listener(server, new ST_Connection(ST_PacketFlow.SERVERBOUND), j)
  j.setPos(x + 0.5, SI_Y, 8.5)
  SI_ITENS.forEach((q, i) => j.getInventory().setItem(i, Item.of(q[0], q[1])))
  j.setItemInHand(SI_Mao.OFF_HAND, Item.of('minecraft:shield'))
  if (infectado) j.potionEffects.add('hordes:infected', 6000, 3, false, false)
  stCheck('infeccao: jogador ' + n + (infectado ? ' infectado' : ' sem infecção'), j.hasEffect('hordes:infected') == infectado)
  j.setHealth(0)
  j.die(infectado ? SI_Hordes.getInfectionDamage(j) : j.damageSources().generic())
  return j
}
function siConta(l, item) { var n = 0; l.forEach(s => { if (String(s.id) == item) n += Number(s.getCount()) }); return n }
function siNoCorpo(level, x, nome) {
  var c = siPerto(level, x, 'corpse:corpse')
  stCheck('infeccao: ' + nome + ' deixa um corpo', c.length == 1, String(c.length))
  if (c.length != 1) return
  var itens = c[0].getDeath().getAllItems()
  SI_ITENS.concat([['minecraft:shield', 1]]).forEach(q => stCheck('infeccao: ' + nome + ', ' + q[1] + ' ' + q[0] + ' no corpo', siConta(itens, q[0]) == q[1], String(siConta(itens, q[0]))))
}

ServerEvents.customCommand('apoc_selftest_infeccao', event => {
  var server = event.server, level = server.overworld(), Z = 'hordes:zombie_player'
  stOk = 0; stFalha = 0; stLinhas = []
  stTenta('infeccao: matar', () => {
    stCheck('infeccao: a config do pack chegou ao mod', SI_Config.infectionSpawnsZombiePlayers.get() == false)
    stCheck('infeccao: a infecção continua ligada', SI_Config.enableMobInfection.get() == true && SI_Config.infectPlayers.get() == true)
    siMorre(server, level, 8, 1, true)
    siMorre(server, level, 24, 2, false)
  })
  server.scheduleInTicks(1, () => server.scheduleInTicks(5, () => {
    stTenta('infeccao: conferir', () => {
      siNoCorpo(level, 8, 'morte por infecção')
      stCheck('infeccao: morte por infecção sem zumbi', siPerto(level, 8, Z).length == 0)
      siNoCorpo(level, 24, 'morte comum')
      ;[8, 24].forEach(x => stCheck('infeccao: nada solto no chão em ' + x, siPerto(level, x, 'minecraft:item').length == 0))
    })
    // contraprova, com a opção como estava antes
    stTenta('infeccao: contraprova', () => {
      SI_Config.infectionSpawnsZombiePlayers.set(true)
      try { siMorre(server, level, 40, 3, true) } finally { SI_Config.infectionSpawnsZombiePlayers.set(false) }
    })
    server.scheduleInTicks(5, () => {
      stTenta('infeccao: conferir a contraprova', () => {
        stCheck('infeccao: contraprova, com a opção ligada nasce o zumbi', siPerto(level, 40, Z).length == 1, String(siPerto(level, 40, Z).length))
        stCheck('infeccao: contraprova, o corpo não tem os itens', siPerto(level, 40, 'corpse:corpse').every(c => siConta(c.getDeath().getAllItems(), 'minecraft:bread') == 0))
        stCheck('infeccao: opção de volta como no pack', SI_Config.infectionSpawnsZombiePlayers.get() == false)
      })
      ;[8, 24, 40].forEach(x => siPerto(level, x, Z).concat(siPerto(level, x, 'corpse:corpse')).forEach(e => e.discard()))
      stResumo('infeccao')
    })
  }))
})
