// Apocalypse Survival - itens da progressão (26.12.5.0): Projetos (blueprints) e Kits de Armeiro.
// Texturas: scripts/gen_projetos_art.py. Receitas e rotas: server_scripts/projetos.js. Tabela: docs/PROGRESSAO.md.
//
// Projeto = catalisador: entra na receita e volta inteiro (keepIngredient), inclusive em padrão de crafting do AE2.
// Todo Projeto tem pelo menos 4 origens (quest, prédio limpo do Lost Souls, airdrop, boss/miniboss do Apotheosis)
// e uma receita de "redesenho" sem RNG, mais cara, para ninguém ficar travado.

StartupEvents.registry('item', event => {
  const P = (id, nome, raridade, libera) => {
    event.create('projeto_' + id)
      .displayName('Projeto: ' + nome)
      .texture('kubejs:item/projeto_' + id)
      .maxStackSize(16)
      .rarity(raridade)
      .tag('kubejs:projetos')
      .tooltip('§7Planta técnica recuperada das ruínas.')
      .tooltip('§bLibera: §f' + libera)
      .tooltip('§8Não é gasto na receita (também em autocraft do AE2).')
  }
  P('armas_t2', 'Armas Tier 2', 'uncommon', 'Kit de Armeiro T2 (armas do tier 2)')
  P('armas_t3', 'Armas Tier 3', 'rare', 'Kit de Armeiro T3 (armas do tier 3)')
  P('armas_t4', 'Armas Tier 4', 'epic', 'Kit de Armeiro T4 (armas do tier 4)')
  P('refinaria', 'Refinaria', 'uncommon', 'Controlador da Torre de Destilação (TFMG)')
  P('alto_forno', 'Alto-Forno Reforçado', 'uncommon', 'Tijolo de Alto-Forno Reforçado (Immersive Engineering)')
  P('mekanism', 'Maquinário Mekanism', 'rare', 'Infusor Metalúrgico (Mekanism)')
  P('rede_me', 'Rede ME', 'rare', 'Controlador ME (Applied Energistics 2)')
  P('escavadeira', 'Escavadeira', 'rare', 'montar a Escavadeira do Immersive Engineering (no inventário, ao bater o martelo)')
  P('oficina', 'Oficina Mecânica', 'uncommon', 'Oficina do Ultimate Car Mod (bancada e moldura)')
  P('reforcador', 'Reforçador', 'rare', 'Reforçador Universal do SecurityCraft (só portas, alçapões, portões e grades)')
  // Projeto da torre em inglês (a torre inteira aparece em inglês, também com o jogo em pt_br)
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
      .displayName('Kit de Armeiro T' + tier)
      .texture('kubejs:item/kit_armeiro_t' + tier)
      .maxStackSize(64)
      .rarity(raridade)
      .tag('kubejs:kits_armeiro')
      .tooltip('§7Gabaritos, molas e ferramentas de precisão.')
      .tooltip('§8Gasto: 1 por arma do tier ' + tier + ' na Gun Smith Table.')
  }
  K(2, 'uncommon')
  K(3, 'rare')
  K(4, 'epic')
})
