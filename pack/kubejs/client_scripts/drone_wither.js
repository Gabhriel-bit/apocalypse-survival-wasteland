// Apocalypse Survival - W.I.T.H.E.R. War Drone (26.12.6.0): explicação no JEI (em inglês, como o resto do drone).
JEIEvents.information(event => {
  event.addItem('kubejs:war_drone_core', [
    Text.translate('apocalypse.avisos.w_i_t_h_e_r'),
    Text.translate('apocalypse.avisos.airframe_3x3_flat_on_the_ground'),
    Text.translate('apocalypse.avisos.place_the_drone_core_on_top'),
    Text.translate('apocalypse.avisos.the_drone_takes_11_seconds_to'),
    Text.translate('apocalypse.avisos.drops_nether_star_elite_and_ultimate')
  ])
  event.addItem('minecraft:wither_skeleton_skull', [
    Text.translate('apocalypse.avisos.wither_skeletons_spawn_in_nether_fortresses'),
    Text.translate('apocalypse.avisos.one_skull_replaces_the_ultimate_control')
  ])
})
