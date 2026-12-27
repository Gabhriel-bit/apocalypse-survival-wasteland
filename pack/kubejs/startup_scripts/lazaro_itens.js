// Apocalypse Survival - itens do Projeto Lázaro (capítulos 9 e 10, 26.12.5.0).
// Texturas: scripts/gen_projetos_art.py. Lógica: server_scripts/lazaro.js. Receitas: server_scripts/lazaro_receitas.js.
// Documentação: docs/LAZARO.md.

StartupEvents.registry('item', event => {
  event.create('kit_coleta')
    .displayName('Sampling Kit')
    .texture('kubejs:item/kit_coleta')
    .maxDamage(48)
    .rarity('uncommon')
    .tooltip(Text.translate('apocalypse.objetos.scalpel_vials_and_preservative'))
    .tooltip(Text.translate('apocalypse.objetos.in_your_inventory_mutants_you_kill'))
    .tooltip(Text.translate('apocalypse.objetos.uses_1_durability_per_sample'))

  const A = (id, nome, origem) => {
    event.create('amostra_' + id)
      .displayName('Tissue Sample: ' + nome)
      .texture('kubejs:item/amostra_' + id)
      .maxStackSize(16)
      .rarity('uncommon')
      .tag('kubejs:amostras_tecido')
      .tooltip(global.TR('§7' + origem))
  }
  A('rastejante', 'Crawler', 'From Crawlers.')
  A('cuspidor', 'Spitter', 'From Spitters.')
  A('bolhoso', 'Blister', 'From Blister Zombies.')
  A('cabeca_partida', 'Split Head', 'From Split Head Zombies.')
  A('brutamontes', 'Brute', 'From Zombie Brutes and Mutant Brutes.')
  A('gigante', 'Giant Mutant', 'From Mutant Zombies (both mods) and Rotten Mutants.')

  const S = (id, nome, raridade, linhas, stack) => {
    let b = event.create(id).displayName(nome).texture('kubejs:item/' + id).rarity(raridade).maxStackSize(stack || 64)
    linhas.forEach(l => b.tooltip(global.TR(l)))
    return b
  }
  S('painel_amostras', 'Sample Panel', 'rare', ['§7The 6 mutant classes, catalogued (2 samples of each, in the Create Mixer).', '§8Chemical Injection Chamber + hydrogen chloride → Raw Serum.'], 16)
  S('soro_bruto', 'Raw Serum', 'uncommon', ['§7Viral proteins in suspension.', '§8Pressurized Reaction Chamber (water + oxygen) → Antigen.'])
  S('antigeno_lazaro', 'Lazarus Antigen', 'rare', ['§7The virus, disarmed.', '§8Combiner: antigen + 2 vials → 2 Prototype Vaccines.'])
  S('vacina_prototipo', 'Prototype Vaccine', 'rare', ['§bRight-click: §fcures the infection and gives 20 minutes of immunity.'], 16)
  S('amostra_mae', 'Mother Sample', 'epic', ['§7Tissue from Patient Zero. The original strain.', '§bCatalyst: §fnot consumed by the Viral Culture and Definitive Cure recipes.'], 1)
  S('cultura_viral', 'Viral Culture', 'rare', ['§7The original strain, grown on rotten flesh.', '§8Chemical Injection Chamber + hydrogen chloride → 2 Raw Serum.'])
  S('cura_definitiva', 'Definitive Cure', 'epic', ['§bRight-click: §fcures the infection and gives 2 game days of immunity.', '§7Synthesize 128 doses for the Last Dawn.'])
  S('sinalizador_amanhecer', 'Last Dawn Beacon', 'epic', ['§7Broadcasts the formula of the Cure by radio. The whole horde will hear it.', '§bRight-click at your base: §fstarts the Last Dawn (3 nights in a row).', '§cDo not use it far from home.'], 1)
  S('trofeu_lazaro', 'Trophy: Project Lazarus', 'epic', ['§6Survived the Last Dawn.', '§7The cure exists because you did not give up.'], 1)
  S('protocolo_tier6', 'Tier 6 Protocol (NG+)', 'epic', ['§cCrouch + right-click: §fturns on NG+ for the world (tier 6).', '§7Stronger hordes and elites, more Apotheosis luck.', '§8There is no going back.'], 1)
})
