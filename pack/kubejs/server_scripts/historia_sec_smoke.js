// priority: 26
// R1 · Smoke Off Route 9. Un hilo de humo de día: Ruth Marsh, con el tobillo roto, y Caleb.
// Salidas: los dos en Larkin / la casa asegurada / se cansan de esperar y vuelven / muere Ruth y Caleb sigue / nadie fue nunca (el humo se apaga el día 28).
// Si muere Ruth, o si se van el día 28, todos los pasos se cierran sin premio (tarde_vacia): ninguno queda abierto en el libro.
// Solo datos: el humo, el camino y la casa los mueve sec_smoke.js.
var SF = 'apocalypse.side.smoke.'
// `smoke_ida` lo pone sec_smoke.js en el mundo. A quien no vio el humo no le aparece nada
var SF_TARDE = [{ alguna: [{ no: { vivo: 'ruth' } }, { dato: 'smoke_ida' }] }, { alguna: [{ no: { vivo: 'ruth' } }, { hecho: 'smoke_see' }] }]
if (global.HIST) {
  global.HIST.lugar({ id: 'smoke_casa', persona: 'ruth', radio: 24 })
  global.HIST.persona({ id: 'ruth', nombre: 'Ruth Marsh', muere: true, esta: [{ lugar: 'smoke_casa', si: { vivo: 'ruth' } }] })
  global.HIST.persona({ id: 'caleb', nombre: 'Caleb Marsh', muere: true, esta: [{ lugar: 'smoke_casa', si: { vivo: 'caleb' } }] })
  global.HIST.mision({ id: 'sec_smoke', tipo: 'secundaria', titulo: 'apocalypse.act.side.smoke', pasos: [
    { id: 'smoke_see', cuando: { evento: 'smoke_visto' }, dice: [SF + 'see'] },
    { id: 'smoke_ruth', cuando: { habla: 'ruth' }, tarde: SF_TARDE, tarde_vacia: true, dice: [SF + 'ruth_1', SF + 'ruth_2'] },
    { id: 'smoke_splint', pide: 'smoke_ruth', cuando: { entrega: ['legendarysurvivaloverhaul:plaster', 1], a: 'ruth' }, tarde: SF_TARDE, tarde_vacia: true, dice: [SF + 'ruth_3'] },
    { id: 'smoke_pick', pide: 'smoke_splint', cuando: { habla: 'ruth' }, tarde: SF_TARDE, tarde_vacia: true, sino: 1, pregunta: SF + 'ask',
      elige: [{ texto: SF + 'go', pone: { smoke: 'larkin' }, dice: [SF + 'go_ruth_1'] }, { texto: SF + 'stay', pone: { smoke: 'casa' }, dice: [SF + 'stay_ruth_1'] }] },
    { id: 'smoke_walk', alterna: 'smoke_fix', pide: 'smoke_pick', si: { dato: 'smoke', es: 'larkin' }, cuando: { evento: 'smoke_llego' }, tarde: SF_TARDE, tarde_vacia: true, dice: [SF + 'home_ruth_1', SF + 'home_ruth_2'], da: [['legendarysurvivaloverhaul:bandage', 4], ['minecraft:white_wool', 6], ['minecraft:string', 8]] },
    { id: 'smoke_fix', alterna: 'smoke_walk', pide: 'smoke_pick', si: { dato: 'smoke', es: 'casa' }, cuando: { evento: 'smoke_tablas' }, tarde: SF_TARDE, tarde_vacia: true, dice: [SF + 'fixed_ruth_1'], da: [['legendarysurvivaloverhaul:bandage', 2], ['minecraft:string', 8]] }
  ] })
}
