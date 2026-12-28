// priority: 0
// Ginásio e salão de Stonebrook: banco com a barra, gaiola de agachamento com a dela e secador de capacete. Nenhum mod do pack tem esses três.
// Só enfeite: sem função, sem dados guardados, sem trabalho por tick. Desenho em assets/apocalypse, medidas reais.
// A caixa vale para o bloco virado para o norte; o KubeJS gira o resto.
StartupEvents.registry('block', event => {
  event.create('apocalypse:weight_bench', 'cardinal').soundType('metal').hardness(1).box(0, 0, 0, 16, 7, 16).notSolid().renderType('cutout')
  // a gaiola fica um metro acima do chão; só os quatro montantes barram o passo, dá para entrar nela
  event.create('apocalypse:squat_rack', 'cardinal').soundType('metal').hardness(1).box(-1.6, -16, -1.6, -0.4, 19.2, -0.4).box(16.4, -16, -1.6, 17.6, 19.2, -0.4).box(-1.6, -16, 16.4, -0.4, 19.2, 17.6).box(16.4, -16, 16.4, 17.6, 19.2, 17.6).notSolid().renderType('cutout')
  event.create('apocalypse:salon_dryer', 'cardinal').soundType('metal').hardness(1).box(4, 2, 6, 12, 11, 16).notSolid().noCollision().renderType('cutout')
})
