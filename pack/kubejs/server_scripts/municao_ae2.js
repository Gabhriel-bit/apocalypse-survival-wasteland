// GERADO por scripts/gen_municao_ae2.py — não edite à mão; ajuste o gerador e rode de novo.
// Matriz de Munição: receitas de munição na bancada comum (e no autocraft do AE2, padrão de crafting).
// A matriz volta para a grade (keepIngredient); o resto são os materiais da Gun Smith Table em escala
// (munições pesadas com aço, como em receitas.js). Tabela em docs/MUNICAO_AE2.md.

ServerEvents.recipes(event => {
  const M = (ammo, count, ings) => {
    const nbt = '{AmmoId:"' + ammo + '"}'
    event.shapeless(Item.of('tacz:ammo', count, nbt), ['kubejs:matriz_municao'].concat(ings))
      .keepIngredient('kubejs:matriz_municao')
      .id('apocalypse:matriz_municao/' + ammo.replace(':', '/'))
  }
  M("daffas_arsenal:500", 20, ["#forge:storage_blocks/steel", "#forge:storage_blocks/steel", "#forge:storage_blocks/steel", "#forge:storage_blocks/steel", "createtaczauto:large_gunpowder_pile", "createtaczauto:large_gunpowder_pile", "createtaczauto:large_gunpowder_pile", "createtaczauto:large_gunpowder_pile"])
  M("daffas_arsenal:939", 20, ["#forge:storage_blocks/copper", "#forge:storage_blocks/copper", "#forge:ingots/copper", "#forge:ingots/copper", "#forge:gunpowder", "#forge:gunpowder", "#forge:gunpowder"])
  M("daffas_arsenal:acp45", 50, ["#forge:storage_blocks/copper", "#forge:storage_blocks/copper", "#forge:gunpowder", "#forge:gunpowder", "#forge:gunpowder", "#forge:gunpowder"])
  M("daffas_arsenal:daffas_40mm", 3, ["#forge:ingots/iron", "#forge:ingots/iron", "#forge:ingots/copper", "#forge:ingots/copper", "#forge:ingots/copper", "#forge:ingots/copper", "#forge:ingots/copper", "createtaczauto:large_gunpowder_pile"])
  M("daffas_arsenal:daffas_flechette", 52, ["#forge:storage_blocks/iron", "#forge:storage_blocks/iron", "#forge:gunpowder", "#forge:gunpowder"])
  M("daffas_arsenal:elektrikal", 50, ["#forge:dusts/redstone", "#forge:dusts/redstone", "#forge:dusts/redstone", "#forge:dusts/redstone", "#forge:storage_blocks/copper", "#forge:storage_blocks/iron"])
  M("daffas_arsenal:water", 12, ["#forge:crops/potato", "#forge:crops/potato", "#forge:crops/potato", "#forge:crops/potato", "#forge:crops/potato", "#forge:crops/potato", "#forge:crops/potato", "#forge:crops/potato"])
  M("tacz:12g", 18, ["#forge:storage_blocks/copper", "#forge:storage_blocks/copper", "createtaczauto:large_gunpowder_pile", "#forge:ingots/iron", "#forge:ingots/iron"])
  M("tacz:22wmr", 50, ["#forge:ingots/copper", "#forge:ingots/copper", "#forge:ingots/copper", "#forge:ingots/copper", "#forge:ingots/copper", "#forge:gunpowder"])
  M("tacz:300blk", 45, ["#forge:storage_blocks/copper", "#forge:storage_blocks/copper", "#forge:gunpowder", "#forge:gunpowder", "#forge:gunpowder"])
  M("tacz:308", 48, ["#forge:storage_blocks/steel", "#forge:ingots/steel", "#forge:ingots/steel", "#forge:ingots/steel", "createtaczauto:large_gunpowder_pile", "#forge:gunpowder", "#forge:gunpowder", "#forge:gems/lapis"])
  M("tacz:30_06", 32, ["#forge:storage_blocks/copper", "#forge:storage_blocks/copper", "#forge:ingots/copper", "#forge:ingots/copper", "createtaczauto:large_gunpowder_pile"])
  M("tacz:338", 15, ["#forge:storage_blocks/steel", "#forge:ingots/steel", "createtaczauto:large_gunpowder_pile", "#forge:gunpowder", "#forge:gems/lapis", "#forge:gems/lapis", "#forge:gems/lapis", "#forge:gems/lapis"])
  M("tacz:357mag", 48, ["#forge:storage_blocks/copper", "#forge:storage_blocks/copper", "#forge:storage_blocks/copper", "createtaczauto:large_gunpowder_pile"])
  M("tacz:40mm", 6, ["#forge:ingots/iron", "#forge:ingots/iron", "#forge:ingots/iron", "#forge:storage_blocks/copper", "createtaczauto:large_gunpowder_pile", "#forge:gunpowder", "#forge:gunpowder", "#forge:gunpowder"])
  M("tacz:45_70", 28, ["#forge:storage_blocks/copper", "#forge:storage_blocks/copper", "#forge:storage_blocks/copper", "createtaczauto:large_gunpowder_pile", "#forge:gems/lapis", "#forge:gems/lapis", "#forge:gems/lapis", "#forge:gems/lapis"])
  M("tacz:45acp", 30, ["#forge:storage_blocks/copper", "#forge:ingots/copper", "#forge:gunpowder", "#forge:gunpowder"])
  M("tacz:46x30", 48, ["#forge:storage_blocks/copper", "#forge:ingots/copper", "#forge:ingots/copper", "#forge:ingots/copper", "#forge:gunpowder", "#forge:gunpowder"])
  M("tacz:500mag", 19, ["#forge:storage_blocks/steel", "#forge:storage_blocks/steel", "createtaczauto:large_gunpowder_pile", "#forge:gems/lapis", "#forge:gems/lapis", "#forge:gems/lapis"])
  M("tacz:50ae", 28, ["#forge:storage_blocks/copper", "#forge:storage_blocks/copper", "#forge:storage_blocks/copper", "createtaczauto:large_gunpowder_pile", "#forge:gems/lapis", "#forge:gems/lapis", "#forge:gems/lapis", "#forge:gems/lapis"])
  M("tacz:50bmg", 7, ["#forge:storage_blocks/steel", "#forge:storage_blocks/steel", "createtaczauto:large_gunpowder_pile", "#forge:gems/lapis", "#forge:gems/lapis", "#forge:gems/lapis", "#forge:gems/lapis", "#forge:rods/blaze"])
  M("tacz:545x39", 45, ["#forge:storage_blocks/copper", "#forge:ingots/copper", "#forge:ingots/copper", "#forge:ingots/copper", "#forge:ingots/copper", "#forge:gunpowder", "#forge:gunpowder", "#forge:gunpowder"])
  M("tacz:556x45", 45, ["#forge:storage_blocks/copper", "#forge:storage_blocks/copper", "#forge:gunpowder", "#forge:gunpowder", "#forge:gunpowder"])
  M("tacz:57x28", 24, ["#forge:storage_blocks/copper", "#forge:gems/lapis", "#forge:gems/lapis", "#forge:gems/lapis", "#forge:gunpowder"])
  M("tacz:58x42", 40, ["#forge:storage_blocks/copper", "#forge:storage_blocks/copper", "#forge:gunpowder", "#forge:gunpowder", "#forge:gunpowder"])
  M("tacz:68x51fury", 40, ["#forge:storage_blocks/copper", "#forge:ingots/copper", "#forge:ingots/copper", "#forge:ingots/copper", "#forge:ingots/copper", "#forge:ingots/copper", "#forge:ingots/copper", "createtaczauto:large_gunpowder_pile"])
  M("tacz:762x25", 45, ["#forge:storage_blocks/copper", "#forge:ingots/copper", "#forge:gunpowder", "#forge:gunpowder"])
  M("tacz:762x39", 35, ["#forge:storage_blocks/copper", "#forge:storage_blocks/copper", "#forge:gunpowder", "#forge:gunpowder", "#forge:gunpowder"])
  M("tacz:762x54", 60, ["#forge:storage_blocks/copper", "#forge:storage_blocks/copper", "#forge:storage_blocks/copper", "createtaczauto:large_gunpowder_pile", "#forge:gunpowder", "#forge:gunpowder"])
  M("tacz:792x57", 36, ["#forge:storage_blocks/copper", "#forge:storage_blocks/copper", "#forge:gunpowder", "#forge:gunpowder", "#forge:gunpowder", "#forge:gunpowder", "#forge:gunpowder"])
  M("tacz:9mm", 50, ["#forge:storage_blocks/copper", "#forge:ingots/copper", "#forge:gunpowder", "#forge:gunpowder"])
  M("tacz:rpg_rocket", 1, ["#forge:ingots/iron", "#forge:storage_blocks/copper", "#forge:ingots/copper", "#forge:gunpowder", "#forge:gunpowder", "#forge:gunpowder", "#forge:gunpowder"])
  console.info('[Apocalypse] matriz de munição: 32 receitas')
})
