// Apocalypse Survival - peças-chave de veículo (item 231, fase B). Texturas: scripts/gen_projetos_art.py.
// Receitas e fontes: server_scripts/veiculos.js e scripts/gen_loot_estruturas.py (grupos peca_motor e peca_aerea).
//
// As quatro peças-chave (bloco de motor, módulo de injeção, kit de rotor e painel de aviônica) NÃO têm receita:
// só saem de loot (e o painel também do conserto do Painel Danificado). O Pneu Usado é atalho para as rodas.

StartupEvents.registry('item', event => {
  const V = (id, nome, raridade, linhas) => {
    let b = event.create(id)
      .displayName(nome)
      .texture('kubejs:item/' + id)
      .maxStackSize(16)
      .rarity(raridade)
      .tag('kubejs:pecas_veiculo')
    linhas.forEach(l => b.tooltip(global.TR(l)))
  }
  V('bloco_motor_sucateado', 'Scrapped Engine Block', 'uncommon',
    ['§7Torn out of an abandoned car.', '§bBuilds: §f3-cylinder engine and truck engine', '§8Found only in: factories, gas stations, workshops.'])
  V('modulo_injecao', 'Electronic Injection Module', 'rare',
    ['§7The control unit that made the engine think.', '§bBuilds: §f6-cylinder engine and truck engine', '§8Found only in: laboratories, military base.'])
  V('kit_rotor_militar', 'Military Rotor Kit', 'rare',
    ['§7Hub, blades and control linkage of a helicopter.', '§bBuilds: §fDragonfly (light helicopter)', '§8Found only in: radio towers, airdrops, elites and minibosses.'])
  V('painel_avionica', 'Avionics Panel', 'epic',
    ['§7Flight instruments, still working.', '§bBuilds: §fRanger (heavy helicopter)', '§8Airdrops, laboratories, military base, or repair a damaged one.'])
  V('painel_danificado', 'Damaged Avionics Panel', 'uncommon',
    ['§7Cracked screens and loose wires.', '§bRepair: §fadvanced circuit + 2 electronic components'])
  V('pneu_usado', 'Used Tire', 'common',
    ['§7Bald, but it still holds air.', '§bBuilds: §fcar wheels (a shortcut for the rubber)'])
})
