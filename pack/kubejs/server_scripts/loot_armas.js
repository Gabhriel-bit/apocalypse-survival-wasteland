// Apocalypse Survival - loot de armas pelos mobs (materiais das receitas T1–T4, docs/TIERS.md)
// Quanto mais forte/raro o mob, mais avançado o loot. Tabela completa em docs/LOOT.md.
//
// Classe do mob = a maior entre:
//   tipo do mob       zumbi/hostil comum = 1, mutante médio = 2, mutante grande / chefe do Rotten Creatures = 3
//   elite Champions   tier 1–2 = 2, tier 3 = 3, tier 4–5 = 4
//   Apotheosis        mob com item afixado = 2, miniboss ("apoth.miniboss") = 3, boss/invasor ("apoth.boss") = 4
// Cada classe rola uma ou duas tabelas (pool T1..T4) com chance própria; a chance cresce com o dia do mundo
// (+50% no dia 140+). Só conta morte causada por jogador (arma, corpo a corpo, flecha). O Núcleo Mutante dos
// mutantes continua em drops.js; aqui ele entra só no pool T4.

const LOOT_POOLS = {
  1: [ // T1 Sobrevivência: ferro, latão, liga de andesito; munição comum (cobre, pólvora)
    ['minecraft:iron_ingot', 2, 4, 3],
    ['create:brass_sheet', 1, 2, 3],
    ['create:andesite_alloy', 1, 3, 3],
    ['minecraft:copper_ingot', 2, 5, 2],
    ['minecraft:gunpowder', 2, 4, 2]
  ],
  2: [ // T2 Oficina: aço do TFMG e mecanismos
    ['tfmg:steel_ingot', 1, 3, 4],
    ['tfmg:steel_mechanism', 1, 1, 3],
    ['create:precision_mechanism', 1, 1, 2],
    ['create:brass_sheet', 2, 3, 1]
  ],
  3: [ // T3 Indústria: chapas de aço e peças do Immersive Engineering
    ['tfmg:heavy_plate', 1, 3, 3],
    ['immersiveengineering:component_steel', 1, 2, 3],
    ['immersiveengineering:component_electronic', 1, 1, 2],
    ['immersiveengineering:gunpart_barrel', 1, 1, 2],
    ['tfmg:steel_mechanism', 1, 2, 1]
  ],
  4: [ // T4 Arsenal pesado: ligas e circuitos do Mekanism, Núcleo Mutante
    ['mekanism:alloy_reinforced', 1, 2, 3],
    ['mekanism:alloy_infused', 1, 2, 2],
    ['mekanism:advanced_control_circuit', 1, 1, 2],
    ['immersiveengineering:component_electronic_adv', 1, 1, 2],
    ['kubejs:nucleo_mutante', 1, 1, 2]
  ]
}

// classe -> [[pool, chance base], ...] (cada entrada rola separado)
const LOOT_CLASSES = {
  1: [[1, 0.05]],
  2: [[1, 0.25], [2, 0.12]],
  3: [[2, 0.35], [3, 0.20]],
  4: [[3, 0.60], [4, 0.35]]
}
// Boss do Apotheosis de raridade épica ou acima: T4 sobe para 60%
const LOOT_BOSS_RARO_T4 = 0.60
const LOOT_DIA_MAX = 140
const LOOT_DIA_BONUS = 0.5
const LOOT_CHANCE_MAX = 0.95
// mecanismos: o mesmo portão dos baús (gen_loot_estruturas.py, P_MECANISMO): capítulo 2 de quem matou, ou dia 40
const LOOT_MECANISMOS = { 'create:precision_mechanism': 1, 'tfmg:steel_mechanism': 1 }

const LOOT_CLASSE_POR_MOB = {
  'mutantszombies:zombie_brute': 2,
  'mutantszombies:rotten_mutant': 2,
  'mutantszombies:mutant_zombie': 2,
  'mutantszombies:mutant_brute': 3,
  'mutantmonsters:mutant_zombie': 3,
  'mutantmonsters:mutant_zombie_villager': 3,
  'rottencreatures:immortal': 3,
  'rottencreatures:dead_beard': 3
}
const LOOT_RARIDADE_APOTH = {
  'apotheosis:common': 0, 'apotheosis:uncommon': 1, 'apotheosis:rare': 2,
  'apotheosis:epic': 3, 'apotheosis:mythic': 4, 'apotheosis:ancient': 5
}

const $LootChampionsApi = Java.loadClass('top.theillusivec4.champions.api.ChampionsApi')
let lootErroChampions = false
let lootValidado = false
let lootDebug = false   // o servidor de teste liga para registrar cada morte

function lootTierChampion(entity) {
  try {
    let c = $LootChampionsApi.get().getChampion(entity)
    return c.isPresent() ? c.get().tier().level() : 0
  } catch (e) {
    if (!lootErroChampions) {
      console.error('[Apocalypse] loot: falha ao ler o tier do Champions: ' + e)
      lootErroChampions = true
    }
    return 0
  }
}

function lootTemAfixo(entity) {
  let slots = [entity.getMainHandItem(), entity.getOffhandItem()]
  for (let i = 0; i < slots.length; i++) {
    let s = slots[i]
    // (no KubeJS, hasTag() é o teste de tag de item; o NBT é .nbt)
    let t = s == null || s.isEmpty() ? null : s.nbt
    if (t != null && (t.contains('apoth_rspawn') || t.contains('affix_data'))) return true
  }
  return false
}

// O Apotheosis marca bosses e minibosses no persistentData do Forge (NBT "ForgeData"). No KubeJS,
// entity.persistentData é outro compound (o do próprio KubeJS), então a leitura é pelo NBT da entidade.
function lootForgeData(entity) {
  try {
    let n = entity.nbt
    return n != null && n.contains('ForgeData') ? n.getCompound('ForgeData') : null
  } catch (e) {
    return null
  }
}

// classe do mob (0 = não dropa) e se é boss raro do Apotheosis
function lootClasse(entity) {
  let id = String(entity.type)
  let classe = LOOT_CLASSE_POR_MOB[id] || (entity.isMonster() ? 1 : 0)
  if (classe == 0) return [0, false]
  let tier = lootTierChampion(entity)
  if (tier >= 4) classe = Math.max(classe, 4)
  else if (tier == 3) classe = Math.max(classe, 3)
  else if (tier >= 1) classe = Math.max(classe, 2)
  let pd = lootForgeData(entity)
  let bossRaro = false
  if (pd == null) {
    // sem dados do Forge: não é boss/miniboss do Apotheosis
    if (lootTemAfixo(entity)) classe = Math.max(classe, 2)
  } else if (pd.contains('apoth.boss')) {
    classe = 4
    let r = LOOT_RARIDADE_APOTH[String(pd.getString('apoth.rarity'))]
    bossRaro = r != null && r >= 3
  } else if (pd.contains('apoth.miniboss')) {
    classe = Math.max(classe, 3)
  } else if (lootTemAfixo(entity)) {
    classe = Math.max(classe, 2)
  }
  return [classe, bossRaro]
}

function lootSorteia(pool) {
  let total = 0
  pool.forEach(p => { total += p[3] })
  let r = Math.random() * total
  for (let i = 0; i < pool.length; i++) {
    r -= pool[i][3]
    if (r < 0) return pool[i]
  }
  return pool[0]
}

function lootMultDia(server) {
  let dia = Math.floor(Number(server.overworld().getDayTime()) / 24000)
  return 1 + LOOT_DIA_BONUS * Math.min(dia, LOOT_DIA_MAX) / LOOT_DIA_MAX
}

function lootValida() {
  if (lootValidado) return
  lootValidado = true
  Object.keys(LOOT_POOLS).forEach(t => {
    LOOT_POOLS[t].forEach(p => {
      if (Item.of(p[0]).isEmpty()) console.error('[Apocalypse] loot: item inexistente no pool T' + t + ': ' + p[0])
    })
  })
}

// Rola o loot de um mob de classe `classe` (exportado para o teste: /kubejs ... ou script de teste)
function lootRola(classe, bossRaro, mult) {
  let out = []
  let regras = LOOT_CLASSES[classe]
  if (!regras) return out
  regras.forEach(r => {
    let chance = r[1]
    if (r[0] == 4 && bossRaro) chance = LOOT_BOSS_RARO_T4
    chance = Math.min(LOOT_CHANCE_MAX, chance * mult)
    if (Math.random() < chance) {
      let p = lootSorteia(LOOT_POOLS[r[0]])
      let n = p[1] + Math.floor(Math.random() * (p[2] - p[1] + 1))
      out.push([p[0], n])
    }
  })
  return out
}

// drops de um monstro morto por jogador (separado do evento para o servidor de teste chamar direto)
function lootAoMorrer(entity, player) {
  lootValida()
  let c = lootClasse(entity)
  if (c[0] == 0) return
  let livre = player && player.stages.has('cap2_ok') || Number(entity.server.overworld().getDayTime()) >= 40 * 24000
  let drops = lootRola(c[0], c[1], lootMultDia(entity.server)).filter(d => (livre || !LOOT_MECANISMOS[d[0]]) && !(d[0] == 'kubejs:nucleo_mutante' && global.torreEhFake(player)))
  if (lootDebug) console.info('[Apocalypse] loot: ' + entity.type + ' classe ' + c[0] + (c[1] ? ' (boss raro)' : '') + ' -> ' + JSON.stringify(drops))
  // Scavenger: 10% de chance de dobrar os drops do zumbi (classes.js); o Núcleo Mutante nunca dobra
  let vezes = d => clsDobra(entity) && d[0] != 'kubejs:nucleo_mutante' ? 2 : 1
  drops.forEach(d => {
    for (let i = vezes(d); i > 0; i--) entity.block.popItem(Item.of(d[0], d[1]))
  })
}

EntityEvents.death(event => {
  let entity = event.entity
  if (entity.level.isClientSide()) return
  if (event.source.player == null) return
  lootAoMorrer(entity, event.source.player)
})

ServerEvents.loaded(event => { lootValida() })
