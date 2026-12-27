// GERADO por scripts/gen_tiers.py — não edite à mão; ajuste RETIRADAS no gerador e rode de novo.
// Armas sem receita no pack: somem da lista do JEI. A receita de revestimento delas vale, mas não aparece.
JEIEvents.hideItems(event => {
  ["daffas_arsenal:ak47", "daffas_arsenal:ak472nd", "daffas_arsenal:g36", "daffas_arsenal:g36c_commando", "daffas_arsenal:hk416", "daffas_arsenal:p99_hak", "daffas_arsenal:pego", "daffas_arsenal:pego762", "daffas_arsenal:pegomc", "daffas_arsenal:pegont", "daffas_arsenal:pegontmc", "daffas_arsenal:samula3", "daffas_arsenal:scarhahaha", "daffas_arsenal:scarlalala", "daffas_arsenal:southeastmomssecretweapon", "daffas_arsenal:southeastmomssecretweapon2", "daffas_arsenal:southeastmomssecretweapon3", "daffas_arsenal:ss1_v5g", "daffas_arsenal:taurus", "daffas_arsenal:uji", "daffas_arsenal:wawan20002", "tacz:deagle_golden", "tacz:hm50b", "tacz:lonetrail", "tacz:qr_24", "tacz:timeless50"]
    .forEach(id => event.hide(Item.of('tacz:modern_kinetic_gun', { GunId: id }).weakNBT()))
})

JEIEvents.removeRecipes(event => {
  event.remove('minecraft:crafting', ['potion', 'splash', 'lingering'].map(p => 'apocalypse:revestimento/retiradas_' + p))
})
