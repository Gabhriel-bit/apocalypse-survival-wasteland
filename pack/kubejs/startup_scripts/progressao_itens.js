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
      .tooltip('§7Technical blueprint recovered from the ruins.')
      .tooltip('§bUnlocks: §f' + libera)
      .tooltip('§8Not consumed by the recipe (also in AE2 autocrafting).')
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
    .tooltip('§7Technical blueprint recovered from the ruins.')
    .tooltip('§bUnlocks: §fMonitoring Tower (automatic base defense)')
    .tooltip('§8Not consumed by the recipe (also in AE2 autocrafting).')

  const K = (tier, raridade) => {
    event.create('kit_armeiro_t' + tier)
      .displayName('Tier ' + tier + ' Gunsmith Kit')
      .texture('kubejs:item/kit_armeiro_t' + tier)
      .maxStackSize(64)
      .rarity(raridade)
      .tag('kubejs:kits_armeiro')
      .tooltip('§7Jigs, springs and precision tools.')
      .tooltip('§8Consumed: 1 per tier ' + tier + ' gun at the Gun Smith Table.')
  }
  K(2, 'uncommon')
  K(3, 'rare')
  K(4, 'epic')
})
