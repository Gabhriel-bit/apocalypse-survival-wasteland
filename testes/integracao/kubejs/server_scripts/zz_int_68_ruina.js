// Integração: blocos de ruína, restos de móveis e a quebra (startup_scripts/ruina_*.js, server_scripts/ruina_quebra.js).

const RUI_BLOCOS = 'hospital_plaster_1 hospital_dado_1 hospital_vinyl_1 hospital_front_1 hospital_deck_1 hospital_plaster_2 hospital_dado_2 hospital_vinyl_2 hospital_front_2 hospital_deck_2 hospital_plaster_3 hospital_dado_3 hospital_vinyl_3 hospital_front_3 hospital_deck_3 ruin_brick_1 ruin_stucco_1 ruin_brick_2 ruin_stucco_2 ruin_brick_3 ruin_stucco_3 ruin_brick_soot hospital_front_soot burnt_plaster rubble_full hospital_shell_1 hospital_shell_2 hospital_shell_3 hospital_shell_dado_1 hospital_shell_dado_2 hospital_shell_dado_3 rubble_low rubble_mid rubble_high broken_floor broken_wall hanging_cables hanging_panel paint_peel floor_grime triage_green triage_green_turn triage_yellow triage_yellow_turn triage_red triage_red_turn time_rack_full time_rack_empty time_clock tower_clock burnt_car burnt_car_rear burnt_van burnt_van_rear wreck_part wrecked_sofa wrecked_sofa_long wrecked_bed wrecked_dresser wrecked_cabinet wrecked_metal_cabinet wrecked_fridge wrecked_stove wrecked_washer wrecked_table wrecked_desk wrecked_chair wrecked_screen wrecked_ceramic wrecked_curtain wrecked_shelf wrecked_crate flat_carton wrecked_machine stripped_car_1 stripped_car_2 broken_window wrecked_locker wrecked_rack wrecked_generator wrecked_gurney bent_frame debris_plank debris_rag debris_sheet debris_panel debris_tile debris_shard debris_card'.split(' ')

function ruiId(c, x, y, z) { return String(c.level.getBlock(x, y, z).id) }
function ruiPedacos(c) { return intPerto(c.level, 0, 200, 0, 14).filter(e => String(e.type) == 'minecraft:block_display').length }

intSuite('ruina', c => [
  [0, () => {
    intPlataforma(c.server, 0, 200, 0, 14)
    c.igual('todos os blocos existem', RUI_BLOCOS.filter(n => String(Block.getBlock('apocalypse:' + n).idLocation) != 'apocalypse:' + n).join(','), '')
    var de = global.ROTO.DE, ruins = Object.keys(de).filter(k => String(Block.getBlock(k).idLocation) != k || RUI_BLOCOS.indexOf(String(de[k])) < 0)
    c.igual('todo móvel da tabela existe e tem o seu resto', ruins.join(','), '')
    c.v.p = intBot(c.server, 'BotRuina', 0, 200, 6)
    c.server.runCommandSilent('setblock 0 200 0 doomsday_decoration:sofa[facing=east]')
    c.server.runCommandSilent('setblock 4 200 0 minecraft:white_bed[facing=north,part=foot]')
    c.server.runCommandSilent('setblock 4 200 -1 minecraft:white_bed[facing=north,part=head]')
    c.server.runCommandSilent('setblock -4 200 0 stone')
  }],
  [5, () => {
    c.ok('pedra não é móvel', !global.rotura.paso(c.level, -4, 200, 0, 3))
    c.ok('bater não troca o bloco', global.rotura.paso(c.level, 0, 200, 0, 1) && ruiId(c, 0, 200, 0) == 'doomsday_decoration:sofa')
    global.rotura.paso(c.level, 0, 200, 0, 2)
    c.v.t = Date.now()
    global.rotura.paso(c.level, 0, 200, 0, 3)
    c.v.t = Date.now() - c.v.t
    c.igual('o sofá vira o resto dele', ruiId(c, 0, 200, 0), 'apocalypse:wrecked_sofa')
    c.igual('virado para o mesmo lado', String(c.level.getBlock(0, 200, 0).properties.get('facing')), 'east')
    c.ok('com jogador perto voam pedaços', ruiPedacos(c) > 0, ruiPedacos(c))
    c.ok('a quebra cabe num tick', c.v.t < 50, c.v.t + ' ms')
    global.rotura.paso(c.level, 4, 200, 0, 3)
    c.igual('a cama quebra inteira', ruiId(c, 4, 200, 0) + ' ' + ruiId(c, 4, 200, -1), 'apocalypse:wrecked_bed apocalypse:wrecked_bed')
  }],
  [45, () => {
    c.igual('nenhum pedaço fica no mundo', ruiPedacos(c), 0)
    c.igual('a conta de pedaços volta a zero', global.ROT_CONTA.vivos, 0)
    for (var i = 0; i < 40; i++) { c.server.runCommandSilent('setblock ' + (i % 10 - 5) + ' 200 ' + (Math.floor(i / 10) - 4) + ' doomsday_decoration:sofa'); global.rotura.paso(c.level, i % 10 - 5, 200, Math.floor(i / 10) - 4, 3) }
    c.ok('quarenta quebras juntas ficam no limite de 24 pedaços', ruiPedacos(c) <= 24, ruiPedacos(c))
  }],
  [45, () => {
    c.igual('e depois não sobra nada', ruiPedacos(c), 0)
    intSai(c.server, 'BotRuina')
    intLimpa(c.level, 0, 200, 0, 14)
    c.server.runCommandSilent('fill -14 199 -14 14 201 14 air')
  }]
])
