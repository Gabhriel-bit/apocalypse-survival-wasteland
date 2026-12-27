// priority: 5
// Apocalypse Survival - o que os infectados levam nas mãos, pelo DIA do mundo (o mesmo de dificuldade.js).
//
// Quem arma o infectado são dois mods: o Improved Mobs (config/improvedmobs/common.toml, "Weapon Chance") e, nos prédios
// infestados, o Lost Souls (defaultconfigs/lostsouls-server.toml, randomWeapons). Eles continuam decidindo QUEM sai armado; este
// script só troca O QUE ele leva. Tudo o que se ajusta está nas constantes abaixo.
// A prioridade faz este arquivo carregar antes de dificuldade.js: quem já tem a marca 'apoc_dif' não acabou de nascer (veio do
// disco) ou é mob de história, e nas mãos dele não se mexe.

// [desde o dia, [[arma, peso], ...]]. null: de mãos vazias. Os dias são os degraus que já existem: 10 em dificuldade.js, 21, 42 e
// 70 nas hordas, 120 e 200 nos elites. O número no fim é quanto a arma soma ao golpe, em média (o zumbi comum bate 3)
const ARM_DIAS = [
  [0, null],
  [2, [['minecraft:wooden_shovel', 25], ['minecraft:stone_shovel', 30], ['kubejs:crowbar', 30], ['minecraft:wooden_axe', 15]]],                                    // 3,2
  [10, [['minecraft:stone_shovel', 20], ['kubejs:crowbar', 30], ['minecraft:wooden_axe', 15], ['minecraft:stone_axe', 10], ['minecraft:iron_shovel', 15],
    ['minecraft:iron_pickaxe', 10]]],                                                                                                                              // 4,2
  [21, [['kubejs:crowbar', 25], ['minecraft:stone_axe', 15], ['minecraft:iron_shovel', 20], ['minecraft:iron_pickaxe', 10], ['faca', 15], ['minecraft:iron_axe', 15]]],   // 5,3
  [42, [['kubejs:crowbar', 15], ['minecraft:iron_shovel', 15], ['minecraft:iron_pickaxe', 5], ['faca', 25], ['minecraft:iron_axe', 35], ['minecraft:diamond_shovel', 5]]],   // 5,8
  [70, [['kubejs:crowbar', 10], ['minecraft:iron_shovel', 15], ['faca', 25], ['minecraft:iron_axe', 35], ['minecraft:diamond_shovel', 8], ['minecraft:diamond_axe', 7]]],   // 6,1
  [120, [['kubejs:crowbar', 8], ['minecraft:iron_shovel', 10], ['faca', 25], ['minecraft:iron_axe', 30], ['minecraft:diamond_shovel', 9], ['minecraft:diamond_axe', 14],
    ['minecraft:netherite_shovel', 4]]],                                                                                                                           // 6,3
  [200, [['kubejs:crowbar', 5], ['minecraft:iron_shovel', 10], ['faca', 20], ['minecraft:iron_axe', 25], ['minecraft:diamond_shovel', 10], ['minecraft:diamond_axe', 20],
    ['minecraft:netherite_shovel', 5], ['minecraft:netherite_axe', 5]]]                                                                                            // 6,5
]
// nome curto na tabela -> [item, dados]
const ARM_COM_DADOS = { faca: ['lrtactical:melee', '{MeleeWeaponId:"lrtactical:dagger"}'] }
// arco, besta, tridente, dinamite e poções que o Improved Mobs sorteia: desde que dia ficam com ele. Infinity: nunca, vira arma da tabela
const ARM_DISTANCIA_DIA = Infinity
const ARM_DISTANCIA = /^(minecraft:(bow|crossbow|trident|tnt|snowball|enchanted_book|splash_potion|lingering_potion)|mekanism:electric_bow)$/
// escudo, isqueiro ou balde de lava na outra mão: desde que dia ficam como o Improved Mobs os dá. Infinity: nunca
const ARM_OUTRA_MAO_DIA = 2

// o mineiro nasce com a picareta dele; o jogador transformado leva as coisas do jogador
const ARM_COM_A_PROPRIA = { 'rottencreatures:undead_miner': true }
const ARM_DE_JOGADOR = /^hordes:\w+_player$/
let ARM_FILA = []

function armDoDia(dia) {
  var r = null
  ARM_DIAS.forEach(q => { if (dia >= q[0]) r = q[1] })
  return r
}
// sorte: de 0 a 1
function armSorteia(pesos, sorte) {
  var total = 0, i, r
  pesos.forEach(q => { total += q[1] })
  r = sorte * total
  for (i = 0; i < pesos.length; i++) { r -= pesos[i][1]; if (r < 0) return pesos[i][0] }
  return pesos[pesos.length - 1][0]
}
// o que fazer com o que está na mão: 'fica', 'tira' ou 'troca'
//   m: { tipo, item, outra (é a outra mão?), apanhada (pegou do chão), premio (item do Apotheosis) }
function armDecide(dia, m) {
  if (!m.item || m.item == 'minecraft:air' || m.apanhada || ARM_DE_JOGADOR.test(m.tipo)) return 'fica'
  if (!m.outra && ARM_COM_A_PROPRIA[m.tipo]) return 'fica'
  if (armDoDia(dia) == null) return 'tira'
  if (m.outra) return dia >= ARM_OUTRA_MAO_DIA ? 'fica' : 'tira'
  if (m.premio) return 'fica'
  return dia >= ARM_DISTANCIA_DIA && ARM_DISTANCIA.test(m.item) ? 'fica' : 'troca'
}

function armItem(nome) { var q = ARM_COM_DADOS[nome]; return q ? Item.of(q[0], q[1]) : Item.of(nome) }
const ARM_Mao = Java.loadClass('net.minecraft.world.entity.EquipmentSlot')
function armAcerta(e, dia) {
  var chances = null
  ;[ARM_Mao.MAINHAND, ARM_Mao.OFFHAND].forEach((mao, i) => {
    var velha = e.getItemBySlot(mao), nbt, faz, nova
    if (velha.isEmpty()) return
    if (chances == null) chances = e.nbt.getList('HandDropChances', 5)
    nbt = velha.nbt
    // o que o mob recolhe do chão cai sempre, com chance 2: é assim que se sabe que era de alguém
    faz = armDecide(dia, { tipo: String(e.type), item: String(velha.id), outra: i == 1, apanhada: Number(chances.getFloat(i)) >= 1, premio: nbt != null && nbt.contains('affix_data') })
    if (faz == 'fica') return
    if (faz == 'tira') { e.setItemSlot(mao, Item.of('minecraft:air')); return }
    nova = armItem(armSorteia(armDoDia(dia), Math.random()))
    // o encantamento que o Improved Mobs sorteou passa para a arma nova
    if (nbt != null && nbt.contains('Enchantments')) nova.getOrCreateTag().put('Enchantments', nbt.get('Enchantments'))
    e.setItemSlot(mao, nova)
  })
}

EntityEvents.spawned(event => {
  var e = event.entity
  if (e.level.isClientSide() || !DIF_ZUMBIS[String(e.type)] || e.persistentData.getBoolean('apoc_dif')) return
  ARM_FILA.push(e)
})
// no fim do tick os dois mods já deram o que tinham para dar
ServerEvents.tick(event => {
  if (ARM_FILA.length == 0) return
  var l = ARM_FILA, dia = difDia(event.server)
  ARM_FILA = []
  l.forEach(e => {
    try { if (e.isAlive()) armAcerta(e, dia) } catch (x) { console.error('[Apocalypse] arma do infectado ' + e.type + ': ' + x) }
  })
})
