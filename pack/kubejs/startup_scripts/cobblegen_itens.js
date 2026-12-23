// Apocalypse Survival - Mineração infinita: sedimentos das pedras do CobbleGen (crushing wheels -> Bulk Washing).
// Receitas: server_scripts/cobblegen.js (gerado por scripts/gen_cobblegen.py). Tabela: docs/COBBLEGEN.md.
StartupEvents.registry('item', event => {
  const S = (id, nome, origem, sai) => {
    event.create(id)
      .displayName(nome)
      .texture('kubejs:item/' + id)
      .tag('kubejs:sedimentos')
      .tooltip('§7' + origem)
      .tooltip('§bLavagem (ventilador + água): §f' + sai)
  }
  S('cinza_basaltica', 'Cinza basáltica', 'Basalto nas crushing wheels.', 'enxofre, nitrato, carvão, ferro')
  S('cascalho_profundo', 'Cascalho profundo', 'Ardósia (deepslate) nas crushing wheels.', 'redstone, carvão, lápis, ferro/cobre/zinco moídos')
  S('po_calcario', 'Pó calcário', 'Calcita nas crushing wheels.', 'farinha de osso, bauxita, chumbo, níquel, alumínio, lítio')
  S('areia_negra', 'Areia negra', 'Pedra-negra (blackstone) nas crushing wheels.', 'glowstone, certus, quartzo, estanho, prata, ouro')
  S('po_do_fim', 'Pó de pedra do Fim', 'Pedra do Fim nas crushing wheels.', 'ósmio, lápis, certus, urânio; raro: diamante e esmeralda')
})
