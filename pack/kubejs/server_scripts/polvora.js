// Apocalypse Survival - Large Gunpowder Pile (Create TaCZ Auto) também no Osmium Compressor do Mekanism
// A receita original é Compacting do Create (prensa + bacia): 6 pólvoras -> 1 Large Gunpowder Pile. Esta é a
// alternativa para quem já está no Mekanism, com a mesma quantidade de pólvora (não fica mais barata que a original).
// O Compressing do Mekanism sempre pede um gás na entrada (não aceita receita sem gás nem com quantidade 0), e o gás
// padrão dele é o Osmium. Aqui o gás é Oxigênio no mínimo que o tipo de receita aceita (1 mB por tick, 200 mB por
// operação sem upgrades): sai de graça do Electrolytic Separator com água, ou de pederneira (flint) colocada direto
// no slot de gás do compressor (1 flint = 10 mB).

ServerEvents.recipes(event => {
  event.custom({
    type: 'mekanism:compressing',
    chemicalInput: { amount: 1, gas: 'mekanism:oxygen' },
    itemInput: { amount: 6, ingredient: { item: 'minecraft:gunpowder' } },
    output: { item: 'createtaczauto:large_gunpowder_pile' }
  }).id('apocalypse:createtaczauto/large_gunpowder_pile_compressing')
})
