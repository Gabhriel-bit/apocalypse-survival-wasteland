// Apocalypse Survival - Field Tablet: o item.
// Só recebe, nunca transmite: neste mundo a rádio atrai os mortos. Quem calcula é server_scripts/tablet_campo.js.
global.TABLET = { CANAL: 'apoc_tablet', ACAO: 'apoc_tablet_acao' }

StartupEvents.registry('item', event => {
  event.create('kubejs:field_tablet')
    .displayName('Field Tablet')
    .texture('kubejs:item/field_tablet')
    .maxStackSize(1)
    .tooltip(Text.translate('apoc.tablet.item.1').gray())
    .tooltip(Text.translate('apoc.tablet.item.2').aqua())
})
