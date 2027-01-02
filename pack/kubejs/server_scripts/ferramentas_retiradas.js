// Apocalypse Survival - tira as 87 ferramentas retiradas (lista em startup_scripts/a_ferramentas_retiradas.js) das receitas,
// do saque e da mão dos mobs. As receitas que as derretem continuam: servem a quem já tem uma.
const FERR_FORA = {}
global.APOC_FERRAMENTAS_RETIRADAS.forEach(id => { FERR_FORA[id] = 1 })

ServerEvents.recipes(event => { global.APOC_FERRAMENTAS_RETIRADAS.concat(global.APOC_ARMADURAS_RETIRADAS).forEach(id => event.remove({ output: id })) })

// baús e presentes do próprio Minecraft: some só a linha da ferramenta, o resto da tabela fica igual.
// Apotheosis: as quatro entradas de saque e o conjunto de ouro dos chefes estão em data/apotheosis
const FERR_SAQUE = ['chests/bastion_bridge', 'chests/bastion_hoglin_stable', 'chests/bastion_other', 'chests/nether_bridge', 'gameplay/hero_of_the_village/weaponsmith_gift']
function ferrTiraDoSaque(grupos) {
  var n = 0
  for (var i = 0; i < grupos.size(); i++) {
    var linhas = grupos.get(i).getAsJsonObject().getAsJsonArray('entries')
    for (var k = linhas.size() - 1; k >= 0; k--) {
      var o = linhas.get(k).getAsJsonObject()
      if (o.has('name') && FERR_FORA[String(o.get('name').getAsString())]) { linhas.remove(linhas.get(k)); n++ }
    }
  }
  return n
}
ServerEvents.genericLootTables(event => {
  FERR_SAQUE.forEach(t => event.modify('minecraft:' + t, b => { if (!ferrTiraDoSaque(b.pools)) console.warn('ferramentas_retiradas: nada a tirar de ' + t) }))
})

// piglins trazem a de ouro no próprio código, e um mundo antigo tem mobs com as outras. Quem pegou o item do chão
// fica marcado como permanente: nele não se mexe, porque pode ser a ferramenta de um jogador
const FERR_MOB = Java.loadClass('net.minecraft.world.entity.Mob')
EntityEvents.spawned(event => {
  var e = event.entity
  if (!(e instanceof FERR_MOB) || e.isPersistenceRequired()) return
  var id = String(e.getMainHandItem().id)
  if (FERR_FORA[id]) e.setMainHandItem(Item.of(global.APOC_FERRAMENTA_NO_LUGAR(id)))
})
