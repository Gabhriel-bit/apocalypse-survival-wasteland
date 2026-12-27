// priority: 26
// M1 · Keep the Lights On. Un puesto vacío que sigue cumpliendo su orden: los reflectores se encienden solos y llaman a los muertos.
// Salidas: apagado / girado hacia el campo (señuelo que sirve para siempre) / encendido, que es no hacer nada. Lo que pasa en el mundo: sec_lights.js.
var LG = 'apocalypse.side.lights.'
if (global.HIST) {
  global.HIST.lugar({ id: 'lights_puesto', sec: ['puesto', '?army'], pueblo: 'gap', radio: 48 })
  global.HIST.marca({ id: 'lights_tablero', lugar: 'lights_puesto', busca: ['doomsday_decoration:corkboard', 'doomsday_decoration:desk', 'doomsday_decoration:officedrawers_1'], cosa: 'minecraft:paper', que: 'lee' })
  global.HIST.marca({ id: 'lights_fusibles', lugar: 'lights_puesto', busca: ['doomsday_decoration:fixedgenerator', 'doomsday_decoration:generator', 'doomsday_decoration:trailergenerator', 'doomsday_decoration:safe'], cosa: 'minecraft:lever', que: 'usa', si: { no: { mundo: 'lights_pick' } } })
  global.HIST.mision({ id: 'sec_lights', tipo: 'secundaria', titulo: 'apocalypse.act.side.lights', pasos: [
    { id: 'lights_see', cuando: { evento: 'lights_vistas' }, dice: [LG + 'see'] },
    { id: 'lights_order', cuando: { usa: 'lights_tablero' }, papel: LG + 'order', dice: [LG + 'board'] },
    { id: 'lights_pick', cuando: { usa: 'lights_fusibles' }, tarde: { mundo: 'lights_pick' }, sino: 0, pregunta: LG + 'ask', da: [['minecraft:copper_ingot', 6], ['minecraft:redstone', 6]],
      elige: [{ texto: LG + 'pull', pone: { lights: 'off' }, dice: [LG + 'pull_1'] }, { texto: LG + 'turn', pone: { lights: 'campo' }, dice: [LG + 'turn_1'] }] },
    { id: 'lights_after', pide: 'lights_pick', cuando: { evento: 'lights_noche' }, segun: { dato: 'lights', off: [LG + 'off_after', LG + 'bread'], campo: [LG + 'field_after'] }, da: [['minecraft:bread', 4]] }
  ] })
}
