// Apocalypse Survival - itens da progressão (26.12.5.0): Projetos (blueprints) e Kits de Armeiro.
// Texturas: scripts/gen_projetos_art.py. Receitas e rotas: server_scripts/projetos.js. Tabela: docs/PROGRESSAO.md.
//
// Projeto = catalisador: entra na receita e volta inteiro (keepIngredient), inclusive em padrão de crafting do AE2.
// Todo Projeto tem pelo menos 4 origens (quest, prédio limpo do Lost Souls, airdrop, boss/miniboss do Apotheosis)
// e uma receita de "redesenho" sem RNG, mais cara, para ninguém ficar travado.

StartupEvents.registry('item', event => {
  const P = (id, nome, raridade, libera) => {
    event.create('projeto_' + id)
      .displayName('Blueprint: ' + nome)
      .texture('kubejs:item/projeto_' + id)
      .maxStackSize(16)
      .rarity(raridade)
      .tag('kubejs:projetos')
      .tooltip(Text.translate('apocalypse.objetos.technical_blueprint_recovered_from_the_ruins'))
      .tooltip(Text.translate('apocalypse.objetos.unlocks', global.TR(libera)))
      .tooltip(Text.translate('apocalypse.objetos.not_consumed_by_the_recipe_also'))
  }
  P('armas_t2', 'Tier 2 Guns', 'uncommon', 'Tier 2 Gunsmith Kit (tier 2 guns)')
  P('armas_t3', 'Tier 3 Guns', 'rare', 'Tier 3 Gunsmith Kit (tier 3 guns)')
  P('armas_t4', 'Tier 4 Guns', 'epic', 'Tier 4 Gunsmith Kit (tier 4 guns)')
  P('refinaria', 'Refinery', 'uncommon', 'Distillation Tower Controller (TFMG)')
  P('alto_forno', 'Reinforced Blast Furnace', 'uncommon', 'Reinforced Blast Bricks (Immersive Engineering)')
  P('mekanism', 'Mekanism Machinery', 'rare', 'Metallurgic Infuser (Mekanism)')
  P('rede_me', 'ME Network', 'rare', 'ME Controller (Applied Energistics 2)')
  P('escavadeira', 'Excavator', 'rare', 'building the Immersive Engineering Excavator (in your inventory when you use the hammer)')
  P('oficina', 'Car Workshop', 'uncommon', 'Ultimate Car Mod workshop (workshop and frame)')
  P('reforcador', 'Block Reinforcer', 'rare', 'SecurityCraft Universal Block Reinforcer (only doors, trapdoors, gates and bars)')
  event.create('projeto_torre')
    .displayName('Blueprint: Monitoring Tower')
    .texture('kubejs:item/projeto_torre')
    .maxStackSize(16)
    .rarity('uncommon')
    .tag('kubejs:projetos')
    .tooltip(Text.translate('apocalypse.objetos.technical_blueprint_recovered_from_the_ruins'))
    .tooltip(Text.translate('apocalypse.objetos.unlocks_monitoring_tower_automatic_base_defense'))
    .tooltip(Text.translate('apocalypse.objetos.not_consumed_by_the_recipe_also'))

  const K = (tier, raridade) => {
    event.create('kit_armeiro_t' + tier)
      .displayName('Tier ' + tier + ' Gunsmith Kit')
      .texture('kubejs:item/kit_armeiro_t' + tier)
      .maxStackSize(64)
      .rarity(raridade)
      .tag('kubejs:kits_armeiro')
      .tooltip(Text.translate('apocalypse.objetos.jigs_springs_and_precision_tools'))
      .tooltip(Text.translate('apocalypse.objetos.consumed_1_per_tier_gun_at', global.TR(tier)))
  }
  K(2, 'uncommon')
  K(3, 'rare')
  K(4, 'epic')
})
