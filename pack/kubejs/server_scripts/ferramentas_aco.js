// Apocalypse Survival - Ferramentas modernas: aço no lugar do diamante.
//
// As cinco de diamante têm nome e desenho de ferramenta de hoje (machado de bombeiro, barra Halligan, facão com serra, pá de obra,
// enxada de cabo amarelo). Mesmo formato de sempre, com um lingote de aço onde ia cada diamante. O id não muda: quem já tem uma, fica com ela.
// O machadinho (minecraft:wooden_axe) continua só de madeira: a receita do jogo não é tocada.
// As de aço do Mekanism e do TFMG usavam esta mesma grade (aço + graveto) e tapariam estas; as do Immersive usam cabo de madeira tratada.
ServerEvents.recipes(event => {
  const FORMAS = {
    axe: ['AA', 'AG', ' G'],
    pickaxe: ['AAA', ' G ', ' G '],
    sword: ['A', 'A', 'G'],
    shovel: ['A', 'G', 'G'],
    hoe: ['AA', ' G', ' G']
  }
  Object.keys(FORMAS).forEach(tipo => {
    event.remove({ id: 'minecraft:diamond_' + tipo })
    ;['mekanismtools:steel_', 'tfmg:steel_'].forEach(m => event.remove({ output: m + tipo }))
    event.shaped('minecraft:diamond_' + tipo, FORMAS[tipo], { A: '#forge:ingots/steel', G: 'minecraft:stick' }).id('apocalypse:aco_' + tipo)
  })
})
