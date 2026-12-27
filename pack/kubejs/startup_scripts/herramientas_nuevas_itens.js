// Fita, extintor de mão e regador. O desgaste do item é o que resta: rolo, pó e água.
StartupEvents.registry('item', event => {
  const novo = (id, nome, usos) => event.create(id).displayName(nome).maxDamage(usos).tooltip(Text.translate('apocalypse_tools.' + id + '.tip').gray()).tooltip(Text.translate('apocalypse_tools.' + id + '.use').aqua())
  novo('duct_tape', 'Duct Tape', 6)
  novo('hand_extinguisher', 'Fire Extinguisher', 76)
  novo('watering_can', 'Watering Can', 25)
})
