// Apocalypse Survival - itens do Projeto Lázaro (capítulos 9 e 10, 26.12.5.0).
// Texturas: scripts/gen_projetos_art.py. Lógica: server_scripts/lazaro.js. Receitas: server_scripts/lazaro_receitas.js.
// Documentação: docs/LAZARO.md.

StartupEvents.registry('item', event => {
  event.create('kit_coleta')
    .displayName('Kit de Coleta')
    .texture('kubejs:item/kit_coleta')
    .maxDamage(48)
    .rarity('uncommon')
    .tooltip('§7Bisturi, tubos e conservante.')
    .tooltip('§bNo inventário: §fmutantes abatidos por você podem deixar uma amostra de tecido.')
    .tooltip('§8Gasta 1 de durabilidade por amostra.')

  const A = (id, nome, origem) => {
    event.create('amostra_' + id)
      .displayName('Amostra de Tecido: ' + nome)
      .texture('kubejs:item/amostra_' + id)
      .maxStackSize(16)
      .rarity('uncommon')
      .tag('kubejs:amostras_tecido')
      .tooltip('§7' + origem)
  }
  A('rastejante', 'Rastejante', 'Rastejante (Crawler).')
  A('cuspidor', 'Cuspidor', 'Cuspidor (Spitter).')
  A('bolhoso', 'Bolhoso', 'Zumbi bolhoso (Blister).')
  A('cabeca_partida', 'Cabeça Partida', 'Zumbi de cabeça partida (Split Head).')
  A('brutamontes', 'Brutamontes', 'Brutamontes e Brutamontes Mutante.')
  A('gigante', 'Mutante Gigante', 'Zumbi Mutante (os dois mods) e Rotten Mutant.')

  const S = (id, nome, raridade, linhas, stack) => {
    let b = event.create(id).displayName(nome).texture('kubejs:item/' + id).rarity(raridade).maxStackSize(stack || 64)
    linhas.forEach(l => b.tooltip(l))
    return b
  }
  S('painel_amostras', 'Painel de Amostras', 'rare', ['§7As 6 classes de mutante, catalogadas (2 amostras de cada, no Misturador do Create).', '§8Câmara de Injeção Química + cloreto de hidrogênio → Soro Bruto.'], 16)
  S('soro_bruto', 'Soro Bruto', 'uncommon', ['§7Proteínas virais em suspensão.', '§8Câmara de Reação Pressurizada (água + oxigênio) → Antígeno.'])
  S('antigeno_lazaro', 'Antígeno Lázaro', 'rare', ['§7O vírus desarmado.', '§8Combinador: antígeno + 2 frascos → 2 Vacinas Protótipo.'])
  S('vacina_prototipo', 'Vacina Protótipo', 'rare', ['§bClique direito: §fcura a infecção e dá imunidade por 20 minutos.'], 16)
  S('amostra_mae', 'Amostra-Mãe', 'epic', ['§7Tecido do Paciente Zero. A cepa original.', '§bCatalisador: §fnão é gasta nas receitas da Cultura Viral e da Cura Definitiva.'], 1)
  S('cultura_viral', 'Cultura Viral', 'rare', ['§7Cepa original cultivada em carne podre.', '§8Câmara de Injeção Química + cloreto de hidrogênio → 2 Soros Brutos.'])
  S('cura_definitiva', 'Cura Definitiva', 'epic', ['§bClique direito: §fcura a infecção e dá imunidade por 2 dias do jogo.', '§7Sintetize 128 doses para o Último Amanhecer.'])
  S('sinalizador_amanhecer', 'Sinalizador do Último Amanhecer', 'epic', ['§7Transmite a fórmula da Cura por rádio. Toda a horda vai ouvir.', '§bClique direito na sua base: §fcomeça o Último Amanhecer (3 noites seguidas).', '§cNão use longe de casa.'], 1)
  S('trofeu_lazaro', 'Troféu: Projeto Lázaro', 'epic', ['§6Sobreviveu ao Último Amanhecer.', '§7A cura existe porque você não desistiu.'], 1)
  S('protocolo_tier6', 'Protocolo Tier 6 (NG+)', 'epic', ['§cAgachado + clique direito: §fliga o NG+ do mundo (tier 6).', '§7Hordas e elites mais fortes, mais sorte no Apotheosis.', '§8Não tem volta.'], 1)
})
