// Apocalypse Survival - blocos que não combinam com o mundo do pack: somem da lista do JEI e de mais nada.
// O bloco, a receita e o que já está nos mapas e nas casas dos jogadores continuam iguais. Nenhuma quest e nenhuma receita exige um deles: quem confere é
// testes/unit/blocos_escondidos.test.js e, com as receitas finais, a suíte de servidor `escondidos`.
const JEI_FORA = {
  // piadas, texturas de erro de propósito e cores chapadas do Doomsday Decoration
  piada: [
      'alpha_bear', 'apecube', 'black', 'blackstaircase', 'blacksteps', 'blackwall', 'companion_block', 'error',
      'error_carpet', 'error_pane', 'error_trap_door', 'errorbutton', 'errordoor', 'errorfence', 'errorfencegate', 'errorpressureplate',
      'errorstaircase', 'errorsteps', 'errorwall', 'green_screen_steps', 'greenscreen', 'greenscreenstaircase', 'greenwall', 'huzai',
      'nomap', 'nomap_2', 'nomap_carpet', 'nomap_pane', 'nomap_pane_2', 'nomap_pressureplate', 'nomap_pressureplate_2', 'nomap_staircase_2',
      'nomap_step_2', 'nomap_trap_door', 'nomap_trap_door_2', 'nomapbutton', 'nomapbutton_2', 'nomapcarpet_2', 'nomapdoor', 'nomapdoor_2',
      'nomapfence', 'nomapfence_2', 'nomapfencegate', 'nomapfencegate_2', 'nomapstaircase', 'nomapstep', 'nomapwall', 'nomapwall_2',
      'otto', 'robloxjar', 'shit', 'theballofdomination', 'white', 'white_steps', 'whitestaircase', 'whitewall'].map(n => 'doomsday_decoration:' + n)
    // blocos de teste do Applied Energistics e o boneco do Extended AE
    .concat(['ae2:debug_chunk_loader', 'ae2:debug_cube_gen', 'ae2:debug_energy_gen', 'ae2:debug_item_gen', 'ae2:debug_phantom_node', 'ae2:tiny_tnt', 'expatternprovider:fishbig']),
  // máquinas de refrigerante com marca de verdade
  marca: ['vendingmachine', 'vendingmachine_2', 'vendingmachine_3'].map(n => 'doomsday_decoration:' + n),
  // rosa, magenta, roxo e verde-limão muito vivos. A vela tingida (_sail) não tem item
  doce: ['lime', 'magenta', 'pink', 'purple'].reduce((l, c) => l.concat(
    ['postbox', 'seat', 'table_cloth', 'valve_handle', 'toolbox'].map(n => 'create:' + c + '_' + n),
    ['sheetmetal_colored_', 'slab_sheetmetal_colored_'].map(n => 'immersiveengineering:' + n + c)), [])
}
JEIEvents.hideItems(event => { for (var g in JEI_FORA) JEI_FORA[g].forEach(id => event.hide(id)) })
