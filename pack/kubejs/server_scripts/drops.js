// Apocalypse Survival - drops do Núcleo Mutante (material do tier 4 das armas)

const NUCLEO = 'kubejs:nucleo_mutante'
// entidade -> [chance, quantidade]
const NUCLEO_DROPS = {
  'mutantmonsters:mutant_zombie': [1.0, 1],
  'mutantmonsters:mutant_zombie_villager': [1.0, 1],
  'mutantszombies:mutant_zombie': [1.0, 1],
  'mutantszombies:mutant_brute': [1.0, 2],
  'mutantszombies:rotten_mutant': [0.6, 1],
  'mutantszombies:zombie_brute': [0.25, 1],
  'rottencreatures:immortal': [1.0, 1],
  'rottencreatures:dead_beard': [1.0, 2]
}
// Noite de horda (dia múltiplo de 7, a partir das 18h do jogo): qualquer zumbi tem uma chance pequena.
const NUCLEO_HORDA_CHANCE = 0.03
const NUCLEO_ZUMBIS = [
  'minecraft:zombie', 'minecraft:husk', 'minecraft:drowned', 'minecraft:zombie_villager',
  'hordes:zombie_player', 'hordes:drowned_player', 'hordes:husk_player',
  'rottencreatures:burned', 'rottencreatures:frostbitten', 'rottencreatures:swampy', 'rottencreatures:mummy',
  'rottencreatures:undead_miner', 'rottencreatures:zombie_lackey', 'rottencreatures:zap',
  'mutantszombies:crawler', 'mutantszombies:blister_zombie', 'mutantszombies:split_head_zombie', 'mutantszombies:spitter'
]

function noiteDeHorda(level) {
  const t = Number(level.getDayTime())
  const day = Math.floor(t / 24000)
  return day > 0 && day % 7 == 0 && (t % 24000) >= 12000
}

EntityEvents.death(event => {
  const entity = event.entity
  if (entity.level.isClientSide()) return
  const killer = event.source.player
  if (killer == null || global.torreEhFake(killer)) return
  const id = String(entity.type)
  let chance = 0
  let count = 1
  if (NUCLEO_DROPS[id]) {
    chance = NUCLEO_DROPS[id][0]
    count = NUCLEO_DROPS[id][1]
  } else if (NUCLEO_ZUMBIS.indexOf(id) >= 0 && noiteDeHorda(entity.level)) {
    chance = NUCLEO_HORDA_CHANCE
  }
  if (chance > 0 && Math.random() < chance) {
    entity.block.popItem(Item.of(NUCLEO, count))
  }
})
