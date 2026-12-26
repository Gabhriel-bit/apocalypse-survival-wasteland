// GERADO por scripts/gen_ammo_matrix.py — não edite à mão; ajuste o gerador e rode de novo.
// Round Assembler Recipe: um item por munição (pattern da máquina Round Assembler). Nível 1 = papel; 2-4 = lixas.
// Todos levam a tag kubejs:ammo_matrix_recipes (filtro do slot de receita da máquina) e a do nível
// (kubejs:ammo_matrix_recipes/nivel_N); os nomes das tags no JEI estão em assets/kubejs/lang.

StartupEvents.registry('item', event => {
  // Nome e tooltip traduzíveis (assets/kubejs/lang/pt_br.json e en_us.json, chaves geradas por este script):
  // nível e material na cor do nível, munição e quantidade por lote, código de cor (corante, na cor dele) e uso.
  const DyeColor = Java.loadClass('net.minecraft.world.item.DyeColor')
  const T = 'tooltip.kubejs.ammo_matrix_recipe.'
  const COR_NIVEL = ['', 'white', 'yellow', 'gold', 'aqua']
  const R = (id, nivel, titulo, qtd, corante) => {
    const cor = DyeColor.byName(corante, DyeColor.WHITE).getTextColor()
    event.create(id)
      .texture('kubejs:item/ammo_matrix_recipe_' + nivel)
      .maxStackSize(16)
      .rarity(nivel >= 4 ? 'epic' : nivel == 3 ? 'rare' : nivel == 2 ? 'uncommon' : 'common')
      .tag('kubejs:ammo_matrix_recipes')
      .tag('kubejs:ammo_matrix_recipes/nivel_' + nivel)
      .tooltip(Text.translate(T + 'nivel', String(nivel), Text.translate(T + 'material.' + nivel))[COR_NIVEL[nivel]]())
      .tooltip(Text.translate(T + 'produz', Text.of(qtd + '× ' + titulo).white()).gray())
      .tooltip(Text.translate(T + 'cor', Text.translate('color.minecraft.' + corante).color(cor)).gray())
      .tooltip(Text.translate(T + 'uso').darkGray())
  }
  R("ammo_matrix_recipe_tacz_12g", 1, "12 Gauge", 18, "red")
  R("ammo_matrix_recipe_tacz_22wmr", 1, ".22 Winchester Magnum", 50, "orange")
  R("ammo_matrix_recipe_tacz_45acp", 1, ".45 ACP", 30, "yellow")
  R("ammo_matrix_recipe_tacz_762x25", 1, "7.62x25mm Tokarev", 45, "lime")
  R("ammo_matrix_recipe_tacz_9mm", 1, "9mm", 50, "green")
  R("ammo_matrix_recipe_daffas_939", 2, "BADAG 9x39mm", 20, "red")
  R("ammo_matrix_recipe_daffas_acp45", 2, "GUNTUR .45 ACP", 50, "orange")
  R("ammo_matrix_recipe_daffas_daffas_flechette", 2, "GUNTUR Flechette", 52, "yellow")
  R("ammo_matrix_recipe_daffas_water", 2, "Daffa's Water", 12, "lime")
  R("ammo_matrix_recipe_tacz_300blk", 2, ".300BLK", 45, "green")
  R("ammo_matrix_recipe_tacz_46x30", 2, "4.6mm AP", 48, "cyan")
  R("ammo_matrix_recipe_tacz_545x39", 2, "5.45x39mm", 45, "light_blue")
  R("ammo_matrix_recipe_tacz_556x45", 2, "5.56x45mm", 45, "blue")
  R("ammo_matrix_recipe_tacz_57x28", 2, "5.7x28mm AP", 24, "purple")
  R("ammo_matrix_recipe_tacz_58x42", 2, "5.8mm DBP87", 40, "magenta")
  R("ammo_matrix_recipe_tacz_68x51fury", 2, "6.8\u00d751mm Fury", 40, "pink")
  R("ammo_matrix_recipe_tacz_762x39", 2, "7.62x39mm", 35, "brown")
  R("ammo_matrix_recipe_daffas_daffas_40mm", 3, "GUNTUR 40mm", 3, "red")
  R("ammo_matrix_recipe_daffas_elektrikal", 3, "Daffa's Phone Battery", 50, "orange")
  R("ammo_matrix_recipe_tacz_308", 3, ".308 Winchester", 48, "yellow")
  R("ammo_matrix_recipe_tacz_30_06", 3, ".30-06 Springfield", 32, "lime")
  R("ammo_matrix_recipe_tacz_357mag", 3, ".357 Magnum", 48, "green")
  R("ammo_matrix_recipe_tacz_40mm", 3, "40mm Grenade", 6, "cyan")
  R("ammo_matrix_recipe_tacz_45_70", 3, ".45-70", 28, "light_blue")
  R("ammo_matrix_recipe_tacz_500mag", 3, ".500 Magnum", 19, "blue")
  R("ammo_matrix_recipe_tacz_50ae", 3, ".50 AE", 28, "purple")
  R("ammo_matrix_recipe_tacz_762x54", 3, "7.62x54mm", 60, "magenta")
  R("ammo_matrix_recipe_tacz_792x57", 3, "8mm Mauser", 36, "pink")
  R("ammo_matrix_recipe_daffas_500", 4, "GUNTUR .500 Magnum", 20, "red")
  R("ammo_matrix_recipe_tacz_338", 4, ".338 Lapua", 15, "orange")
  R("ammo_matrix_recipe_tacz_50bmg", 4, ".50 BMG", 7, "yellow")
  R("ammo_matrix_recipe_tacz_rpg_rocket", 4, "RPG-7 Rocket", 1, "lime")
})
