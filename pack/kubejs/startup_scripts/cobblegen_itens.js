// Apocalypse Survival - Mineração infinita: sedimentos das pedras do CobbleGen (crushing wheels -> Bulk Washing).
// Receitas: server_scripts/cobblegen.js (gerado por scripts/gen_cobblegen.py). Tabela: docs/COBBLEGEN.md.
StartupEvents.registry('item', event => {
  const S = (id, nome, origem, sai) => {
    event.create(id)
      .displayName(nome)
      .texture('kubejs:item/' + id)
      .tag('kubejs:sedimentos')
      .tooltip('§7' + origem)
      .tooltip(Text.translate('apocalypse.objetos.washing_fan_water', global.TR(sai)))
  }
  S('cinza_basaltica', 'Basaltic Ash', 'Basalt in the crushing wheels.', 'sulfur, nitrate, coal, iron')
  S('cascalho_profundo', 'Deep Gravel', 'Deepslate in the crushing wheels.', 'redstone, coal, lapis, crushed iron/copper/zinc')
  S('po_calcario', 'Limestone Dust', 'Calcite in the crushing wheels.', 'bone meal, bauxite, lead, nickel, aluminum, lithium')
  S('areia_negra', 'Black Sand', 'Blackstone in the crushing wheels.', 'glowstone, certus, quartz, tin, silver, gold')
  S('po_do_fim', 'Pale Stone Dust', 'Pale stone in the crushing wheels.', 'osmium, lapis, certus, uranium; rare: diamond and emerald')
})
