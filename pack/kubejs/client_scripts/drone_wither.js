// Apocalypse Survival - W.I.T.H.E.R. War Drone (26.12.6.0): explicação no JEI (em inglês, como o resto do drone).
JEIEvents.information(event => {
  event.addItem('kubejs:war_drone_core', [
    'W.I.T.H.E.R. War Drone: this pack\'s Wither, a flying war machine.',
    'Airframe, 3x3 flat on the ground: Steel Casing (Mekanism) in the center, a Block of Steel on each side and an Encased Fan (Create) on each corner.',
    'Place the Drone Core on top of the Steel Casing to launch it. If the airframe was not ready, finish it and right-click the core.',
    'The drone takes 11 seconds to start, then explodes. Its reactive plating limits the damage it takes to 15 per second, and it gets tougher as the days go by.',
    'Drops: Nether Star, elite and ultimate Mekanism parts, gunsmith kits and heavy ammo supplies. More from day 100, 200 and 300.'
  ])
  event.addItem('minecraft:wither_skeleton_skull', [
    'Wither Skeletons spawn in Nether Fortresses.',
    'One skull replaces the Ultimate Control Circuit in the W.I.T.H.E.R. Drone Core. Skulls on soul sand do nothing in this pack.'
  ])
})
