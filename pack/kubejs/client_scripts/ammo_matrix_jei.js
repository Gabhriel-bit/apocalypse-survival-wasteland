// Apocalypse Survival - páginas de informação do JEI do Round Assembler (aba "Information" ao apertar U/R no item).
// Números: base de ammo_matrix_receitas.js (333 ticks, 100 FE/t) e upgrades de ammo_matrix_maquina.js.
JEIEvents.information(event => {
  event.addItem('kubejs:ammo_matrix', [
    'Round Assembler: fabrica munição com energia (FE).',
    'Ponha uma Round Assembler Recipe no slot de receita e os materiais no grid 3x3, em qualquer ordem. Cada lote consome 1 Round Assembler Recipe.',
    'Sem upgrades: 16,65 s por lote a 100 FE/t (33.300 FE). Na aba da esquerda cabem até 8 Speed Upgrades (mais rápido, gasta mais) e 8 Energy Upgrades (gasta menos) do Mekanism.',
    'Funis, pipes e o Pattern Provider do AE2 abastecem por qualquer lado: a receita vai sozinha para o slot de receita. A munição sai por baixo.'
  ])
  event.addItem('#kubejs:ammo_matrix_recipes', [
    'Round Assembler Recipe: diz qual munição o Round Assembler fabrica. Vai no slot de receita da máquina e é consumida a cada lote.',
    'Feita na bancada com papel e botões de madeira; nos níveis altos entram lixas do Create, processadores do AE2 e circuito avançado do Mekanism.',
    'O corante no centro é o código de cor da munição dentro do nível (veja o tooltip do item).'
  ])
})
