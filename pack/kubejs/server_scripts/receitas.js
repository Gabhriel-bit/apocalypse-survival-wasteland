// Apocalypse Survival - ajustes de receitas

const CompoundTag = Java.loadClass('net.minecraft.nbt.CompoundTag')
const ListTag = Java.loadClass('net.minecraft.nbt.ListTag')
const StringTag = Java.loadClass('net.minecraft.nbt.StringTag')
const COATING_SHOTS = 12
const POTIONS_SEM_EFEITO = ['minecraft:empty', 'minecraft:water', 'minecraft:mundane', 'minecraft:thick', 'minecraft:awkward']

ServerEvents.recipes(event => {
  // ---------- TaCZ: Gun Smith Table exige latão e peças do Create ----------
  event.remove({ id: 'tacz:gun_smith_table' })
  event.shaped('tacz:gun_smith_table', [
    'SSS',
    'GMG',
    'I I'
  ], {
    S: 'create:brass_sheet',
    G: 'create:cogwheel',
    M: 'create:precision_mechanism',
    I: '#forge:ingots/iron'
  }).id('apocalypse:tacz/gun_smith_table')

  // ---------- TaCZ: munição pesada exige aço (TFMG) ----------
  // .308, .338, .50 BMG e .500 Magnum (pack padrão) e .500 do Daffa's Arsenal: cobre -> aço
  const heavy = [
    { ns: 'tacz',           cal: '308',   steel: 15, gunpowder: 10, lapis: 1,  extra: null,               count: 60, group: 'ifp_rifle_cartridges' },
    { ns: 'tacz',           cal: '338',   steel: 12, gunpowder: 8,  lapis: 4,  extra: null,               count: 18, group: 'lc_specialized' },
    { ns: 'tacz',           cal: '50bmg', steel: 55, gunpowder: 20, lapis: 12, extra: 'forge:rods/blaze', count: 24, group: 'lc_specialized' },
    { ns: 'tacz',           cal: '500mag', steel: 30, gunpowder: 10, lapis: 5, extra: null,               count: 32, group: 'lc_specialized' },
    { ns: 'daffas_arsenal', cal: '500',   steel: 30, gunpowder: 20, lapis: 0,  extra: null,               count: 20, group: null }
  ]
  heavy.forEach(h => {
    event.remove({ id: h.ns + ':ammo/' + h.cal })
    const mats = [
      { item: { tag: 'forge:ingots/steel' }, count: h.steel },
      { item: { tag: 'forge:gunpowder' }, count: h.gunpowder }
    ]
    if (h.lapis > 0) mats.push({ item: { tag: 'forge:gems/lapis' }, count: h.lapis })
    if (h.extra) mats.push({ item: { tag: h.extra } })
    const result = { type: 'ammo', id: h.ns + ':' + h.cal, count: h.count }
    if (h.group) result.group = h.group
    event.custom({ type: 'tacz:gun_smith_table_crafting', materials: mats, result: result })
      .id(h.ns == 'tacz' ? 'apocalypse:tacz/ammo_' + h.cal : 'apocalypse:' + h.ns + '/ammo_' + h.cal)
  })

  // Create: TaCZ Automation - estojos das munições pesadas exigem aço
  event.remove({ id: 'createtaczauto:casing_308_recipe' })
  event.remove({ id: 'createtaczauto:casing_338_lapuarecipe' })
  event.remove({ id: 'createtaczauto:casing_50_bmg_recipe' })
  event.custom({
    type: 'create:compacting',
    ingredients: [{ tag: 'forge:ingots/steel' }, { item: 'create:brass_nugget' }, { item: 'create:brass_nugget' }],
    results: [{ item: 'createtaczauto:casing_308', count: 6 }]
  }).id('apocalypse:createtaczauto/casing_308')
  event.custom({
    type: 'create:compacting',
    ingredients: [{ tag: 'forge:ingots/steel' }, { item: 'create:brass_nugget' }, { item: 'create:brass_nugget' }, { item: 'create:brass_nugget' }],
    results: [{ item: 'createtaczauto:casing_338_lapua', count: 6 }]
  }).id('apocalypse:createtaczauto/casing_338_lapua')
  event.custom({
    type: 'create:compacting',
    ingredients: [{ tag: 'forge:ingots/steel' }, { tag: 'forge:ingots/steel' }, { item: 'createtaczauto:hardened_brass_sheet' }, { item: 'createtaczauto:hardened_brass_sheet' }],
    results: [{ item: 'createtaczauto:casing_50_bmg' }]
  }).id('apocalypse:createtaczauto/casing_50_bmg')

  // ---------- Revestimento de poção nas armas (efeito aplicado no acerto) ----------
  // Arma TaCZ + poção (comum, splash ou persistente) na bancada: a arma sai "revestida" com 12 tiros
  // com o efeito da poção. Quem aplica o efeito é startup_scripts/armas_eventos.js.
  // Ingrediente e resultado com GunId: o item tacz:modern_kinetic_gun puro não tem modelo e aparecia roxo e
  // preto no JEI. A entrada aceita qualquer arma do pack (global.APOC_ARMAS, gerado em tiers_armas.js); o
  // resultado de exibição é uma Glock 17, mas o real é a própria arma da grade (modifyResult abaixo).
  // As armas retiradas do pack têm a mesma receita à parte (apocalypse:revestimento/retiradas_*), escondida do JEI.
  const ARMAS = global.APOC_ARMAS || []
  const RETIRADAS = global.APOC_ARMAS_RETIRADAS || []
  const entradaArmas = lista => lista.length > 0
    ? Ingredient.of(lista.map(id => Item.of('tacz:modern_kinetic_gun', { GunId: id }).weakNBT()))
    : 'tacz:modern_kinetic_gun'
  if (ARMAS.length == 0) console.warn('[Apocalypse] global.APOC_ARMAS vazio: receita de revestimento sem GunId no JEI')
  const armaRevestidaExemplo = Item.of('tacz:modern_kinetic_gun', {
    GunId: 'tacz:glock_17', GunFireMode: 'SEMI',
    display: { Lore: [JSON.stringify({ text: 'The gun in the grid, coated (' + COATING_SHOTS + ' rounds)', color: 'dark_purple', italic: false })] }
  })
  const revestir = (entrada, prefixo) => ['minecraft:potion', 'minecraft:splash_potion', 'minecraft:lingering_potion'].forEach((pot, i) => {
    event.shapeless(armaRevestidaExemplo, [entrada, pot])
      .modifyResult((grid, result) => {
        const gun = grid.find('tacz:modern_kinetic_gun')
        const potion = grid.find(pot)
        if (gun == null || gun.isEmpty() || potion == null || potion.isEmpty()) return Item.empty
        const potionId = potion.nbt == null ? '' : String(potion.nbt.getString('Potion'))
        if (!potionId || POTIONS_SEM_EFEITO.indexOf(potionId) >= 0) return Item.empty
        const out = gun.copy()
        out.setCount(1)
        const tag = out.getOrCreateTag()
        const c = new CompoundTag()
        c.putString('Potion', potionId)
        c.putInt('Shots', COATING_SHOTS)
        tag.put('ApocPotion', c)
        const display = out.getOrCreateTagElement('display')
        const lore = new ListTag()
        lore.add(StringTag.valueOf(JSON.stringify({ text: 'Coated: ' + potionId.replace('minecraft:', '').replace(/_/g, ' ') + ' (' + COATING_SHOTS + ' rounds)', color: 'dark_purple', italic: false })))
        display.put('Lore', lore)
        return out
      })
      .id('apocalypse:revestimento/' + prefixo + ['potion', 'splash', 'lingering'][i])
  })
  revestir(entradaArmas(ARMAS), '')
  if (RETIRADAS.length > 0) revestir(entradaArmas(RETIRADAS), 'retiradas_')

  // ---------- Mobs só zumbis: drops que vinham de aranhas passam a ter receita ----------
  // (fio, slime, pólvora e ossos já têm receitas no Create/IE/Mekanism; olho de aranha não tinha)
  event.custom({
    type: 'create:mixing',
    ingredients: [{ item: 'minecraft:rotten_flesh' }, { item: 'minecraft:red_mushroom' }, { item: 'minecraft:sugar' }],
    results: [{ item: 'minecraft:spider_eye' }]
  }).id('apocalypse:create/spider_eye')

  // ---------- Legendary Survival Overhaul: sem heart containers (o pack usa Simple Hearts) ----------
  event.remove({ output: 'legendarysurvivaloverhaul:heart_container' })

  // diagnóstico: quantas receitas da gun smith table foram carregadas
  let n = 0
  event.forEachRecipe({ type: 'tacz:gun_smith_table_crafting' }, r => { n++ })
  console.info('[Apocalypse] receitas tacz:gun_smith_table_crafting: ' + n)
})
