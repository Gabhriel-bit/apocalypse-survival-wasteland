// priority: 43
// Ruth y Caleb, de Smoke Off Route 9. Mismo formato que personas_datos.js.
PS.persona({ id: 'ruth', nombre: 'Ruth Marsh', empieza: { herida: 1 }, lugar: ['#suelta:1', '#suelta:0', '#casas:0', '#barrio:0'], radio: 5, tarea: ['work', 'sit'], deja: ['minecraft:string', SD + 'ruth.item'], dice: [
  { una: true, si: { dato: 'herida' }, t: [SD + 'ruth.first'] }, { una: true, si: { vive_aqui: 1 }, t: [SD + 'ruth.home1'] }, { si: { vive_aqui: 1 }, t: [SD + 'ruth.home2'] }, { t: [SD + 'ruth.a1'] }, { t: [SD + 'ruth.a2'] }] })
PS.persona({ id: 'caleb', nombre: 'Caleb Marsh', con: 'ruth', radio: 4, tarea: ['idle', 'sit'], dice: [{ una: true, t: [SD + 'caleb.first'] }, { t: [SD + 'caleb.a1'] }, { t: [SD + 'caleb.a2'] }] })
