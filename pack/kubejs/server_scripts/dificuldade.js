// Apocalypse Survival - dificuldade progressiva pelo DIA do mundo
// Dia = floor(dayTime do Overworld / 24000), o mesmo número do HUD ("Dia N") e do The Hordes.
// Vale para zumbis e mutantes que nascem (spawn natural, horda, spawner do In Control, /summon, conversão).
// Cada mob é escalado uma vez só, no dia em que nasce (marca 'apoc_dif' no persistentData).
//
// 1) Atributos, em degraus de 10 dias (passo = floor(dia / 10), teto de 15 passos = dia 150):
//      vida      +10% por passo (multiply_base)  -> teto +150%
//      dano      +5% por passo  (multiply_base)  -> teto +75%
//      armadura  +0,5 por passo (addition)       -> teto +7,5
//    O Improved Mobs continua com a dificuldade dele (velocidade, resistência a knockback e a magia,
//    equipamento, quebrar blocos), mas a escala de vida e dano dele foi zerada em
//    config/improvedmobs/common.toml para não somar com esta.
// 2) Elites do Champions: a chance global do mod fica em 0 (defaultconfigs/champions-server.toml e
//    forçada aqui) e quem sorteia é este script, só para zumbis/mutantes, com chance e tier por dia.
// 3) Sincroniza o contador de dias do In Control com o dia do mundo. O In Control conta sozinho só as
//    viradas de dia que ele vê (não acompanha /time set); as regras dele (mutantes só a partir do dia 20,
//    fases apoc_dia30/apoc_dia60 do spawner noturno) usam esse contador.

let DIF_DAY_LENGTH = 24000
const DIF_PASSO_DIAS = 10
const DIF_MAX_PASSOS = 15
const DIF_VIDA_POR_PASSO = 0.10
const DIF_DANO_POR_PASSO = 0.05
const DIF_ARMADURA_POR_PASSO = 0.5

let DIF_ZUMBIS = {}
;[
  'minecraft:zombie', 'minecraft:zombie_villager', 'minecraft:husk', 'minecraft:drowned',
  'minecraft:zombified_piglin', 'minecraft:zoglin',
  'hordes:zombie_player', 'hordes:drowned_player', 'hordes:husk_player',
  'rottencreatures:burned', 'rottencreatures:frostbitten', 'rottencreatures:swampy',
  'rottencreatures:undead_miner', 'rottencreatures:mummy', 'rottencreatures:zombie_lackey',
  'rottencreatures:zap', 'rottencreatures:immortal', 'rottencreatures:dead_beard',
  'mutantszombies:crawler', 'mutantszombies:blister_zombie', 'mutantszombies:split_head_zombie',
  'mutantszombies:spitter', 'mutantszombies:zombie_brute', 'mutantszombies:mutant_zombie',
  'mutantszombies:mutant_brute', 'mutantszombies:rotten_mutant',
  'mutantmonsters:mutant_zombie', 'mutantmonsters:mutant_zombie_villager'
].forEach(id => { DIF_ZUMBIS[id] = true })
// Sem arquétipo no Champions (zoglin não é minecraft:zombie_line nem mob de outro mod): fica sem elite.
const DIF_SEM_ELITE = { 'minecraft:zoglin': true }

// Elites: [dia mínimo, chance, pesos dos tiers 1..5]
const DIF_ELITES = [
  [120, 0.20, [40, 28, 18, 10, 4]],
  [90, 0.16, [45, 30, 17, 8, 0]],
  [60, 0.12, [55, 30, 15, 0, 0]],
  [30, 0.08, [75, 25, 0, 0, 0]],
  [10, 0.04, [100, 0, 0, 0, 0]],
  [0, 0.01, [100, 0, 0, 0, 0]]
]

let $Attributes = Java.loadClass('net.minecraft.world.entity.ai.attributes.Attributes')
const $Operation = Java.loadClass('net.minecraft.world.entity.ai.attributes.AttributeModifier$Operation')
const $ChampionsApi = Java.loadClass('top.theillusivec4.champions.api.ChampionsApi')
const $ChampionsRegistries = Java.loadClass('top.theillusivec4.champions.common.api.ChampionsRegistries')
const $ChampionsConfig = Java.loadClass('top.theillusivec4.champions.common.config.ChampionsConfig')
const $InControlData = Java.loadClass('mcjty.incontrol.data.DataStorage')

let difErroChampions = false
let difTick = 0

function difDia(server) {
  return Math.floor(Number(server.overworld().getDayTime()) / DIF_DAY_LENGTH)
}

function difPassos(dia) {
  return Math.min(Math.floor(dia / DIF_PASSO_DIAS), DIF_MAX_PASSOS)
}

function difElite(dia) {
  for (let i = 0; i < DIF_ELITES.length; i++) {
    if (dia >= DIF_ELITES[i][0]) return DIF_ELITES[i]
  }
  return null
}

function difSorteiaTier(pesos) {
  let total = 0
  pesos.forEach(p => { total += p })
  let r = Math.random() * total
  for (let i = 0; i < pesos.length; i++) {
    r -= pesos[i]
    if (r < 0) return i + 1
  }
  return 1
}

function difAplicaAtributos(entity, passos) {
  if (passos <= 0) return
  entity.modifyAttribute($Attributes.MAX_HEALTH, 'apoc_dif_vida', passos * DIF_VIDA_POR_PASSO, $Operation.MULTIPLY_BASE)
  entity.modifyAttribute($Attributes.ATTACK_DAMAGE, 'apoc_dif_dano', passos * DIF_DANO_POR_PASSO, $Operation.MULTIPLY_BASE)
  entity.modifyAttribute($Attributes.ARMOR, 'apoc_dif_armadura', passos * DIF_ARMADURA_POR_PASSO, $Operation.ADDITION)
  entity.setHealth(entity.getMaxHealth())
}

function difTentaElite(entity, dia) {
  let regra = difElite(dia)
  if (regra == null || Math.random() >= regra[1]) return
  try {
    let api = $ChampionsApi.get()
    // isChampion() do Champions 20.1.1.6 dá true para qualquer mob (o dado vazio tem tier "minecraft:tier_1"),
    // por isso a checagem é por getChampion(), que só existe com um tier válido.
    if (api.getChampion(entity).isPresent()) return
    let tier = api.getTierByLevel(difSorteiaTier(regra[2]))
    if (tier.isPresent()) {
      $ChampionsRegistries.builder().trySpawn(entity, tier.get(), entity.getRandom())
    }
  } catch (e) {
    if (!difErroChampions) {
      console.error('[Apocalypse] Champions: falha ao criar elite: ' + e)
      difErroChampions = true
    }
  }
}

function difForcaChampionsZero() {
  try {
    if ($ChampionsConfig.spawnChance != 0) $ChampionsConfig.spawnChance = 0
  } catch (e) {
    console.error('[Apocalypse] Champions: não consegui zerar spawnChance: ' + e)
  }
}

function difSincronizaInControl(server) {
  try {
    let icDados = $InControlData.getData(server.overworld())
    let dia = difDia(server)
    if (icDados.getDaycounter() != dia) {
      icDados.setDaycounter(dia)
      icDados.setDirty()
    }
  } catch (e) {
    console.error('[Apocalypse] In Control: falha ao sincronizar o contador de dias: ' + e)
  }
}

EntityEvents.spawned(event => {
  let entity = event.entity
  if (entity.level.isClientSide()) return
  let id = String(entity.type)
  if (!DIF_ZUMBIS[id]) return
  let pd = entity.persistentData
  if (pd.getBoolean('apoc_dif')) return
  pd.putBoolean('apoc_dif', true)
  let dia = difDia(entity.server)
  pd.putInt('apoc_dif_dia', dia)
  difAplicaAtributos(entity, difPassos(dia))
  if (!DIF_SEM_ELITE[id]) difTentaElite(entity, dia)
})

ServerEvents.loaded(event => {
  difForcaChampionsZero()
  difSincronizaInControl(event.server)
})

ServerEvents.tick(event => {
  difTick++
  if (difTick % 200 != 0) return
  difForcaChampionsZero()
  difSincronizaInControl(event.server)
})
