// Apocalypse Survival - el nombre original de los bloques que el pack renombra, en su descripción.
// JEI busca también en la descripción: quien escriba "mesa de encantamientos" encuentra el banco de electrónica.
// La lista sale del propio archivo de textos (apocalypse_nombres.block.<mod>.<bloque>): para sumar uno, basta la clave en los tres idiomas.
ItemEvents.tooltip(event => {
  Object.keys(JsonIO.read('kubejs/assets/apocalypse_nombres/lang/en_us.json') || {}).forEach(clave => {
    var p = clave.split('.')
    if (p.length != 4) return
    var id = p[2] + ':' + p[3]
    if (Item.exists(id)) event.add(id, Text.darkGray(Text.translate('apocalypse_nombres.original', Text.translate(clave)))) // los carteles de pared no son objetos
  })
})
