// Apocalypse Survival - defensa de base: tabla de piezas y la tranca de puerta.
// Las piezas son de otros mods (Doomsday Decoration, Immersive Engineering, Crafts & Additions): acá se les da aguante y reparación.
// La lógica está en server_scripts/defensa.js; los textos, en assets/apocalypse_defense/lang.
//
// t: aguante total, en segundos de UN zombie golpeando. f: aspecto según lo que queda, de mayor a menor [más de, id].
// r: con qué se repara [id o #tag, cuánto devuelve]. pua: daño por segundo del alambre que no lastima solo (0: lo hace su mod).
const DEF_DD = 'doomsday_decoration:'
const DEF_BOLSA = [[DEF_DD + 'sandbag_5', 25]], DEF_ALAMBRE = [['createaddition:iron_wire', 30], ['immersiveengineering:wire_steel', 60]]
global.DEFENSA = {
  PIEZA: {
    'doomsday_decoration:sandbag': { t: 175, f: [[125, DEF_DD + 'sandbag'], [75, DEF_DD + 'sandbag_4'], [25, DEF_DD + 'sandbag_3'], [0, DEF_DD + 'sandbag_5']], r: DEF_BOLSA, son: 'arena' },
    'doomsday_decoration:sandbag_4': { t: 125, f: [[75, DEF_DD + 'sandbag_4'], [25, DEF_DD + 'sandbag_3'], [0, DEF_DD + 'sandbag_5']], r: DEF_BOLSA, son: 'arena' },
    'doomsday_decoration:sandbag_3': { t: 75, f: [[25, DEF_DD + 'sandbag_3'], [0, DEF_DD + 'sandbag_5']], r: DEF_BOLSA, son: 'arena' },
    'doomsday_decoration:sandbag_2': { t: 100, f: [[25, DEF_DD + 'sandbag_2'], [0, DEF_DD + 'sandbag_5']], r: DEF_BOLSA, son: 'arena' },
    'doomsday_decoration:sandbag_5': { t: 25, f: [[0, DEF_DD + 'sandbag_5']], r: DEF_BOLSA, son: 'arena' },
    'doomsday_decoration:hesco': { t: 900, f: [[0, DEF_DD + 'hesco']], r: [['minecraft:dirt', 60], ['minecraft:gravel', 60], ['minecraft:sand', 60], ['minecraft:iron_bars', 120]], son: 'arena' },
    'doomsday_decoration:wiremesh': { t: 180, f: [[120, DEF_DD + 'wiremesh'], [0, 'createaddition:barbed_wire']], r: DEF_ALAMBRE, pua: 1, son: 'alambre' },
    'doomsday_decoration:wiremesh_2': { t: 90, f: [[0, DEF_DD + 'wiremesh_2']], r: DEF_ALAMBRE, pua: 1, son: 'alambre' },
    'doomsday_decoration:wiremesh_3': { t: 90, f: [[0, DEF_DD + 'wiremesh_3']], r: DEF_ALAMBRE, pua: 1, son: 'alambre' },
    'doomsday_decoration:cornerwiremesh': { t: 90, f: [[0, DEF_DD + 'cornerwiremesh']], r: DEF_ALAMBRE, pua: 1, son: 'alambre' },
    'createaddition:barbed_wire': { t: 120, f: [[0, 'createaddition:barbed_wire']], r: DEF_ALAMBRE, pua: 0, son: 'alambre' },
    'immersiveengineering:razor_wire': { t: 160, f: [[0, 'immersiveengineering:razor_wire']], r: DEF_ALAMBRE, pua: 0, son: 'alambre' },
    'apocalypse:door_bar': { t: 60, f: [[0, 'apocalypse:door_bar']], r: [['#minecraft:planks', 20], ['minecraft:stick', 5]], son: 'madera' }
  },
  SONIDO: {   // [golpe, se cae una capa]
    arena: ['minecraft:block.sand.hit', 'minecraft:block.sand.break'],
    alambre: ['minecraft:block.chain.hit', 'minecraft:block.chain.break'],
    madera: ['minecraft:entity.zombie.attack_wooden_door', 'minecraft:entity.zombie.break_wooden_door']
  }
}

StartupEvents.registry('block', event => {
  // tirante a 0,69-1,06 m del piso contra la puerta; suelto, queda parado en el rincón.
  event.create('apocalypse:door_bar', 'cardinal').soundType('wood').hardness(2).notSolid().box(0, 11, 12, 16, 17, 16).tagBlock('minecraft:mineable/axe')
  event.create('apocalypse:door_bar_open', 'cardinal').soundType('wood').hardness(2).notSolid().noItem().box(12, 0, 12, 16, 16, 16).tagBlock('minecraft:mineable/axe')
})

// de adorno a defensa: bolsa y Hesco dejan de romperse de un toque y aguantan una explosión cercana
BlockEvents.modification(event => {
  ['sandbag', 'sandbag_2', 'sandbag_3', 'sandbag_4', 'sandbag_5'].forEach(n => event.modify(DEF_DD + n, b => { b.destroySpeed = 1.5; b.explosionResistance = 30 }))
  event.modify(DEF_DD + 'hesco', b => { b.destroySpeed = 6; b.explosionResistance = 120 })
})
