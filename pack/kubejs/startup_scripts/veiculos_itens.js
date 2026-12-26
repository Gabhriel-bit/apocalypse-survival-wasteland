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
    linhas.forEach(l => b.tooltip(l))
  }
  V('bloco_motor_sucateado', 'Bloco de Motor Sucateado', 'uncommon',
    ['§7Arrancado de um carro abandonado.', '§bMonta: §fmotor de 3 cilindros e motor de caminhão', '§8Só se acha: fábrica, posto, oficina.'])
  V('modulo_injecao', 'Módulo de Injeção Eletrônica', 'rare',
    ['§7A central que fazia o motor pensar.', '§bMonta: §fmotor de 6 cilindros e motor de caminhão', '§8Só se acha: laboratório, base militar.'])
  V('kit_rotor_militar', 'Kit de Rotor Militar', 'rare',
    ['§7Cubo, pás e trem de comando de um helicóptero.', '§bMonta: §fDragonfly (helicóptero leve)', '§8Só se acha: torre de rádio, airdrop, elites e minibosses.'])
  V('painel_avionica', 'Painel de Aviônica', 'epic',
    ['§7Instrumentos de voo ainda funcionando.', '§bMonta: §fRanger (helicóptero pesado)', '§8Airdrop, laboratório, base militar, ou conserte um danificado.'])
  V('painel_danificado', 'Painel de Aviônica Danificado', 'uncommon',
    ['§7Telas rachadas e fios soltos.', '§bConserto: §fcircuito avançado + 2 componentes eletrônicos'])
  V('pneu_usado', 'Pneu Usado', 'common',
    ['§7Careca, mas segura o ar.', '§bMonta: §froda do carro (atalho para a borracha)'])
})
