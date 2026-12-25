// Apocalypse Survival - dificuldade progressiva pelo DIA do mundo
// Dia = floor(dayTime do Overworld / 24000), o mesmo número do HUD ("Dia N") e do The Hordes.
// Vale para zumbis e mutantes que nascem (spawn natural, horda, spawner do In Control, /summon, conversão).
// Cada mob é escalado uma vez só, no dia em que nasce (marca 'apoc_dif' no persistentData).
//
// 1) Atributos, em degraus de 10 dias (26.12.5.0: curva esticada até o dia 400, tabela em docs/PROGRESSAO.md):
//      dias 0–150 (passo = floor(dia / 10), até 15):      vida +10%, dano +5%, armadura +0,5 por passo
//      dias 150–400 (passo extra = floor((dia-150) / 10), até 25): vida +4%, dano +2%, armadura +0,18 por passo
//      dia 150: vida +150%, dano +75%, armadura +7,5   |   dia 400 (teto): vida +250%, dano +125%, armadura +12
//    Piso por capítulo concluído no mundo (DIF_PISO_CAPITULO): cap. 2 = dia 20, 3 = 40, 5 = 80, 7 = 130,
//    8 = 170, 9 = 200, 10 = 250. NG+ (tier 6): +40% vida, +20% dano, +3 armadura e elites 40%.
//    O Improved Mobs continua com a dificuldade dele (velocidade, resistência a knockback e a magia,
//    equipamento, quebrar blocos), mas a escala de vida e dano dele foi zerada em
//    config/improvedmobs/common.toml para não somar com esta.
// 2) Elites do Champions: a chance global do mod fica em 0 (defaultconfigs/champions-server.toml e
//    forçada aqui) e quem sorteia é este script, só para zumbis/mutantes, com chance e tier por dia.
// 3) Zonas de risco (26.12.5.1, item 231 fase A): quanto mais longe de (0,0), mais forte. Multiplica a vida e o
//    dano já escalados pelo dia e soma chance de elite (DIF_ZONAS abaixo; tabela em docs/MAPA.md). Distância
//    "quadrada" (o maior entre |x| e |z|), igual à caixa do In Control (config/incontrol/areas.json, zona Z0).
//    Para mudar o tamanho da Z0, mude aqui E no areas.json (dimx/dimz).
// 4) Sincroniza o contador de dias do In Control com o dia do mundo. O In Control conta sozinho só as
//    viradas de dia que ele vê (não acompanha /time set); as regras dele (mutantes só a partir do dia 20,
//    fases apoc_dia30/apoc_dia60 do spawner noturno) usam esse contador.

let DIF_DAY_LENGTH = 24000
const DIF_PASSO_DIAS = 10
const DIF_MAX_PASSOS = 15
const DIF_VIDA_POR_PASSO = 0.10
const DIF_DANO_POR_PASSO = 0.05
const DIF_ARMADURA_POR_PASSO = 0.5
// depois do dia 150: metade da inclinação (um pouco menos na vida), até o dia 400
const DIF_DIA_FASE2 = 150
const DIF_MAX_PASSOS_FASE2 = 25
const DIF_VIDA_FASE2 = 0.04
const DIF_DANO_FASE2 = 0.02
const DIF_ARMADURA_FASE2 = 0.18
// Piso por capítulo (26.12.5.0): quem avança rápido no livro enfrenta zumbis de um "dia mínimo", mesmo que o mundo
// seja novo. [capítulo concluído no mundo (apoc_cap_mundo, progressao.js), dia mínimo para vida/dano/armadura]
const DIF_PISO_CAPITULO = [[10, 250], [9, 200], [8, 170], [7, 130], [5, 80], [3, 40], [2, 20]]
// NG+ (Protocolo Tier 6, lazaro.js): bônus somado ao do dia e elites mais fortes
const DIF_NG_VIDA = 0.40
const DIF_NG_DANO = 0.20
const DIF_NG_ARMADURA = 3
const DIF_NG_ELITE = [0, 0.40, [10, 20, 25, 25, 20]]

// Zonas de risco: [distância máxima de (0,0) em blocos, vida ×, dano ×, chance extra de elite, tiers extras do elite, nome]
// A distância é max(|x|, |z|). Só vale no Overworld (e na dimensão do Lost Cities, se usada).
const DIF_ZONAS = [
  [400, 0.80, 0.80, 0.00, 0, 'Z0 Abrigo'],
  [1200, 1.00, 1.00, 0.00, 0, 'Z1 Subúrbio'],
  [2500, 1.15, 1.10, 0.05, 0, 'Z2 Cidade'],
  [Infinity, 1.35, 1.20, 0.10, 1, 'Z3 Zona vermelha']
]
const DIF_ZONA_DIMENSOES = { 'minecraft:overworld': true, 'lostcities:lostcity': true }
const DIF_ZONA_NEUTRA = [Infinity, 1, 1, 0, 0, 'fora das zonas']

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
  [300, 0.30, [25, 25, 24, 16, 10]],
  [200, 0.25, [30, 27, 22, 14, 7]],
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

function difPassos2(dia) {
  if (dia <= DIF_DIA_FASE2) return 0
  return Math.min(Math.floor((dia - DIF_DIA_FASE2) / DIF_PASSO_DIAS), DIF_MAX_PASSOS_FASE2)
}

// bônus total do dia: [vida, dano, armadura] (vida e dano em fração: 1.5 = +150%). Usado também pelo hud_dias.js.
function difBonus(dia) {
  let p = difPassos(dia)
  let q = difPassos2(dia)
  return [p * DIF_VIDA_POR_PASSO + q * DIF_VIDA_FASE2,
    p * DIF_DANO_POR_PASSO + q * DIF_DANO_FASE2,
    p * DIF_ARMADURA_POR_PASSO + q * DIF_ARMADURA_FASE2]
}

// dia usado na escala de vida/dano/armadura: o maior entre o dia do mundo e o piso do capítulo
function difDiaPiso(server) {
  let cap = server.persistentData.getInt('apoc_cap_mundo')
  for (let i = 0; i < DIF_PISO_CAPITULO.length; i++) {
    if (cap >= DIF_PISO_CAPITULO[i][0]) return DIF_PISO_CAPITULO[i][1]
  }
  return 0
}

function difDiaEfetivo(server) {
  return Math.max(difDia(server), difDiaPiso(server))
}

function difNgPlus(server) {
  return server.persistentData.getBoolean('apoc_ng_plus')
}

// bônus que vale agora para quem nasce (com piso e NG+). Usado também pelo hud_dias.js.
function difBonusAtual(server) {
  let b = difBonus(difDiaEfetivo(server))
  if (difNgPlus(server)) return [b[0] + DIF_NG_VIDA, b[1] + DIF_NG_DANO, b[2] + DIF_NG_ARMADURA]
  return b
}

// zona de risco de uma posição: linha de DIF_ZONAS (ou DIF_ZONA_NEUTRA fora do Overworld)
function difZona(dimensao, x, z) {
  if (!DIF_ZONA_DIMENSOES[String(dimensao)]) return DIF_ZONA_NEUTRA
  let d = Math.max(Math.abs(Number(x)), Math.abs(Number(z)))
  for (let i = 0; i < DIF_ZONAS.length; i++) {
    if (d < DIF_ZONAS[i][0]) return DIF_ZONAS[i]
  }
  return DIF_ZONAS[DIF_ZONAS.length - 1]
}

// junta o bônus do dia [vida, dano, armadura] com a zona: (1 + bônus) × multiplicador da zona - 1
function difComZona(b, zona) {
  return [(1 + b[0]) * zona[1] - 1, (1 + b[1]) * zona[2] - 1, b[2]]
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

function difAplicaAtributos(entity, b) {
  // a zona Z0 deixa o bônus negativo (vida e dano abaixo do normal) no começo do jogo: também aplica
  if (b[0] == 0 && b[1] == 0 && b[2] == 0) return
  entity.modifyAttribute($Attributes.MAX_HEALTH, 'apoc_dif_vida', b[0], $Operation.MULTIPLY_BASE)
  entity.modifyAttribute($Attributes.ATTACK_DAMAGE, 'apoc_dif_dano', b[1], $Operation.MULTIPLY_BASE)
  entity.modifyAttribute($Attributes.ARMOR, 'apoc_dif_armadura', b[2], $Operation.ADDITION)
  entity.setHealth(entity.getMaxHealth())
}

function difTentaElite(entity, dia, zona) {
  let regra = difNgPlus(entity.server) ? DIF_NG_ELITE : difElite(dia)
  if (regra == null || Math.random() >= regra[1] + zona[3]) return
  try {
    let api = $ChampionsApi.get()
    // isChampion() do Champions 20.1.1.6 dá true para qualquer mob (o dado vazio tem tier "minecraft:tier_1"),
    // por isso a checagem é por getChampion(), que só existe com um tier válido.
    if (api.getChampion(entity).isPresent()) return
    let tier = api.getTierByLevel(Math.min(5, difSorteiaTier(regra[2]) + zona[4]))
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
  let zona = difZona(entity.level.dimension, entity.getX(), entity.getZ())
  pd.putString('apoc_dif_zona', zona[5])
  difAplicaAtributos(entity, difComZona(difBonusAtual(entity.server), zona))
  if (!DIF_SEM_ELITE[id]) difTentaElite(entity, dia, zona)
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
