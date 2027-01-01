// Apocalypse Survival - ferramentas e armas brancas de fantasia ou repetidas que saem do pack (87).
// Sair é não aparecer: sem receita, sem saque, fora da mão dos infectados e da lista do JEI. O id continua existindo:
// quem já tem uma num mundo antigo fica com ela, usa, conserta e ainda pode derretê-la.
(function () {
  var L = []
  function poe(antes, materiais, depois, tipos) { materiais.forEach(m => tipos.forEach(t => L.push(antes + m + depois + t))) }
  var CINCO = ['axe', 'sword', 'pickaxe', 'shovel', 'hoe']
  poe('minecraft:', ['golden'], '_', CINCO)
  poe('mekanismtools:', ['steel', 'bronze', 'osmium', 'lapis_lazuli', 'refined_glowstone', 'refined_obsidian'], '_', CINCO.concat(['paxel']))
  poe('mekanismtools:', ['wood', 'gold'], '_', ['paxel'])   // os de pedra, ferro, diamante e netherita ficam: são as pás dobráveis
  poe('tfmg:', ['steel', 'aluminum', 'lead'], '_', CINCO)
  poe('voidlessframework:', ['brass'], '_tool_', CINCO)
  poe('ae2:', ['certus_quartz', 'nether_quartz', 'fluix'], '_', CINCO)
  global.APOC_FERRAMENTAS_RETIRADAS = L.concat([
    'tfmg:lithium_blade', 'tfmg:lit_lithium_blade', 'create:cardboard_sword', 'mekanism:electric_bow', 'create:wand_of_symmetry',
    'ae2:nether_quartz_cutting_knife', 'ae2:nether_quartz_wrench', 'ae2:charged_staff', 'ae2:entropy_manipulator'
  ])
  // a armadura de ósmio sai do mesmo jeito: 24 lingotes do primeiro dia protegiam mais que netherita. O escudo de ósmio fica.
  // Os infectados não a trazem para o jogador: a chance de nascerem com ela é 0 em config/Mekanism/tools.toml, e o Improved Mobs não solta o que veste
  global.APOC_ARMADURAS_RETIRADAS = ['helmet', 'chestplate', 'leggings', 'boots'].map(t => 'mekanismtools:osmium_' + t)
  // o que um mob leva no lugar: o ouro vira a peça de madeira, que tem o mesmo dano; o resto, a de ferro
  global.APOC_FERRAMENTA_NO_LUGAR = id => {
    var q = String(id).split(':')[1], m = q.indexOf('golden_') == 0 ? 'wooden_' : 'iron_'
    if (q == 'electric_bow') return 'minecraft:bow'
    if (/_(axe|paxel)$/.test(q)) return 'minecraft:' + m + 'axe'
    var t = q.match(/_(pickaxe|shovel|hoe)$/)
    return 'minecraft:' + m + (t ? t[1] : 'sword')
  }
})()
