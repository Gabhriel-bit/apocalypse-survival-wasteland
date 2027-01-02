// Apocalypse Survival - Mineração infinita: sedimentos das pedras do CobbleGen (crushing wheels -> Bulk Washing).
// Receitas: server_scripts/cobblegen.js (gerado por scripts/gen_cobblegen.py). Tabela: docs/COBBLEGEN.md.
StartupEvents.registry('item', event => {
  const S = (id, nome, origem, sai) => {
    event.create(id)
      .displayName(nome)
      .texture('kubejs:item/' + id)
      .tag('kubejs:sedimentos')
      .tooltip(Text.translate(origem).gray())
      .tooltip(Text.translate('apocalypse.objetos.washing_fan_water', global.TR(sai)))
  }
  S('cinza_basaltica', 'Basaltic Ash', 'apocalypse.objetos.basalt_in_the_crushing_wheels', 'sulfur, nitrate, coal, iron')
  S('cascalho_profundo', 'Deep Gravel', 'apocalypse.objetos.deepslate_in_the_crushing_wheels', 'redstone, coal, lapis, crushed iron/copper/zinc')
  S('po_calcario', 'Limestone Dust', 'apocalypse.objetos.calcite_in_the_crushing_wheels', 'bone meal, bauxite, lead, nickel, aluminum, lithium')
  S('areia_negra', 'Black Sand', 'apocalypse.objetos.blackstone_in_the_crushing_wheels', 'glowstone, certus, quartz, tin, silver, gold')
  S('po_do_fim', 'Pale Stone Dust', 'apocalypse.objetos.end_stone_in_the_crushing_wheels', 'osmium, lapis, certus, uranium; rare: diamond and emerald')
})
