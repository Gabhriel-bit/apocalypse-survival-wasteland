// Apocalypse Survival - W.I.T.H.E.R. War Drone (26.12.6.0): invocação, receitas, escala e drops do Wither.
// Documentação: docs/DRONE_WITHER.md. Bloco e desenho: startup_scripts/drone_wither.js.
//
// Invocação: Drone Core em cima de uma célula 3x3 deitada no chão (um quadricóptero):
//     F S F      F = create:encased_fan (os 4 rotores)
//     S C S      S = bloco de aço de qualquer mod (#forge:storage_blocks/steel)
//     F S F      C = mekanism:steel_casing, com o núcleo em cima
// O jeito vanilla (crânios + areia das almas) não funciona: a tag minecraft:wither_summon_base_blocks fica vazia, e o
// WitherSkullBlock usa essa tag nos dois padrões (jogador e ejetor).
// O In Control (config/incontrol/spawn.json) deixa o minecraft:wither entrar no Overworld; o Wither Skeleton continua
// só no Nether (as regras de "só zumbis" valem no Overworld e na dimensão do Lost Cities).
// Drops: a Nether Star vem do código do jogo; o resto está em data/minecraft/loot_tables/entities/wither.json, com
// rolagens extras nos dias 100, 200 e 300.

const WD_NUCLEO = 'kubejs:war_drone_core'
const WD_TETO_SEGUNDO = 15      // blindagem reativa: dano máximo somado em 1 segundo (as armas do pack passam de 100/s)
const WD_PARTIDA = 220          // ticks de partida (invulnerável), igual ao vanilla
const WD_LADOS = [[1, 0], [-1, 0], [0, 1], [0, -1]]
const WD_CANTOS = [[1, 1], [1, -1], [-1, 1], [-1, -1]]
const $WdGatilhos = Java.loadClass('net.minecraft.advancements.CriteriaTriggers')

ServerEvents.tags('block', event => {
  event.removeAll('minecraft:wither_summon_base_blocks')
})

// ---------- receitas ----------
ServerEvents.recipes(event => {
  // duas rotas para o "cérebro": crânio de Wither Skeleton (Nether) ou circuito ultimate (sem Nether)
  const nucleo = (id, cerebro) => event.shaped(WD_NUCLEO, [
    'PEP',
    'KBK',
    'NTN'
  ], {
    P: '#forge:plates/steel',
    E: '#forge:circuits/elite',
    K: 'kubejs:kit_armeiro_t4',
    B: cerebro,
    N: 'kubejs:nucleo_mutante',
    T: 'tfmg:turbine_engine'
  }).id('apocalypse:drone/' + id)
  nucleo('core_from_skull', 'minecraft:wither_skeleton_skull')
  nucleo('core_from_circuit', '#forge:circuits/ultimate')
})

// ---------- estrutura ----------
// devolve a lista do que falta embaixo do núcleo (vazia = completa)
function wdFalta(level, x, y, z) {
  var falta = []
  if (String(level.getBlock(x, y - 1, z).id) != 'mekanism:steel_casing') falta.push('Steel Casing in the center')
  var acos = 0
  var fans = 0
  WD_LADOS.forEach(d => { if (level.getBlock(x + d[0], y - 1, z + d[1]).hasTag('forge:storage_blocks/steel')) acos++ })
  WD_CANTOS.forEach(d => { if (String(level.getBlock(x + d[0], y - 1, z + d[1]).id) == 'create:encased_fan') fans++ })
  if (acos < 4) falta.push('Blocks of Steel ' + acos + '/4')
  if (fans < 4) falta.push('Encased Fans ' + fans + '/4')
  return falta
}

function wdAviso(player, msg) {
  if (player != null) player.displayClientMessage(Text.of(global.TR(msg)), true)
}

// aviso e conquista de invocação para quem está a até 50 blocos; devolve true se avisou
function wdAvisaPerto(p, level, x, y, z, drone) {
  if (String(p.level.dimension) != String(level.dimension)) return false
  var dx = p.getX() - x, dy = p.getY() - y, dz = p.getZ() - z     // distanceToSqr(x, y, z) não é achado pelo Rhino
  if (dx * dx + dy * dy + dz * dz > 2500) return false
  wdAviso(p, Text.translate('apocalypse.avisos.w_i_t_h_e_r_online').darkRed().append(Text.of(' ')).append(Text.translate('apocalypse.avisos.take_cover').red()))
  try { $WdGatilhos.SUMMONED_ENTITY.trigger(p, drone) } catch (err) { console.error('[Apocalypse] drone: conquista: ' + err) }
  return true
}

// tenta ligar o drone; devolve a entidade ou null
function wdLiga(level, x, y, z, player) {
  if (String(level.getBlock(x, y, z).id) != WD_NUCLEO) return null
  var falta = wdFalta(level, x, y, z)
  if (falta.length > 0) {
    var lista = Text.of('').white()
    falta.forEach((f, i) => { if (i > 0) lista.append(Text.of(', ')); lista.append(Text.of(global.TR(f))) })
    wdAviso(player, Text.translate('apocalypse.avisos.airframe_incomplete', lista).yellow())
    return null
  }
  if (String(level.getDifficulty()).toLowerCase() == 'peaceful') {
    wdAviso(player, '§eThe War Drone does not start on Peaceful.')
    return null
  }
  var e = level.createEntity('minecraft:wither')
  e.setPos(x + 0.5, y - 0.95, z + 0.5)
  level.getBlock(x, y, z).set('minecraft:air')
  level.getBlock(x, y - 1, z).set('minecraft:air')
  WD_LADOS.concat(WD_CANTOS).forEach(d => level.getBlock(x + d[0], y - 1, z + d[1]).set('minecraft:air'))
  e.makeInvulnerable()
  e.spawn()
  // a partida cura 10 de vida a cada 10 ticks, o que só enche os 300 do vanilla
  level.server.scheduleInTicks(WD_PARTIDA + 5, () => { if (e.isAlive()) e.setHealth(e.getMaxHealth()) })
  var em = 'execute in ' + level.dimension + ' run '
  var pos = ' ' + (x + 0.5) + ' ' + y + ' ' + (z + 0.5)
  level.server.runCommandSilent(em + 'particle minecraft:large_smoke' + pos + ' 1.2 0.4 1.2 0.03 80')
  level.server.runCommandSilent(em + 'particle minecraft:electric_spark' + pos + ' 1.2 0.6 1.2 0.4 60')
  level.server.runCommandSilent(em + 'playsound immersive_aircraft:engine_start_warship hostile @a' + pos + ' 3 0.8')
  level.server.runCommandSilent(em + 'playsound weather2:streaming.siren hostile @a' + pos + ' 3 1')
  level.server.players.forEach(p => wdAvisaPerto(p, level, x, y, z, e))
  console.info('[Apocalypse] drone ligado em ' + level.dimension + ' ' + x + ' ' + y + ' ' + z + (player != null ? ' por ' + player.username : ''))
  return e
}

BlockEvents.placed(WD_NUCLEO, event => {
  wdLiga(event.level, event.block.x, event.block.y, event.block.z, event.player)
})
BlockEvents.rightClicked(WD_NUCLEO, event => {
  if (event.level.isClientSide() || String(event.hand) != 'MAIN_HAND') return
  wdLiga(event.level, event.block.x, event.block.y, event.block.z, event.player)
})

// ---------- escala por dia (a mesma curva dos zumbis, sem zona) ----------
EntityEvents.spawned('minecraft:wither', event => {
  var e = event.entity
  if (e.level.isClientSide()) return
  var pd = e.persistentData
  if (pd.getBoolean('apoc_dif')) return
  pd.putBoolean('apoc_dif', true)
  var fracao = e.getHealth() / e.getMaxHealth()
  difAplicaAtributos(e, difBonusAtual(e.server))        // vida, armadura (e dano corpo a corpo, que o Wither não usa)
  e.setHealth(e.getMaxHealth() * fracao)
})

// blindagem reativa: chamado do LivingDamageEvent (startup_scripts/drone_wither.js)
global.apocDroneDano = (event, drone) => {
  if (event.getAmount() > 1e6) return                   // /kill e o vazio passam direto
  var pd = drone.persistentData
  var t = Number(drone.level.getLevelData().getGameTime())
  if (t - pd.getLong('apoc_wd_janela') >= 20 || t < pd.getLong('apoc_wd_janela')) {
    pd.putLong('apoc_wd_janela', t)
    pd.putDouble('apoc_wd_dano', 0)
  }
  var dano = Math.max(0, Math.min(event.getAmount(), WD_TETO_SEGUNDO - pd.getDouble('apoc_wd_dano')))
  pd.putDouble('apoc_wd_dano', pd.getDouble('apoc_wd_dano') + dano)
  event.setAmount(dano)
}
