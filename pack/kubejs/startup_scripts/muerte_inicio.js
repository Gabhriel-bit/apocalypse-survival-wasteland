// Morir y volver (prototipo): la radio, el fusible y los eventos que KubeJS solo da al arrancar. La lógica está en server_scripts/muerte.js.
global.MT_CANAL = 'apoc_muerte'
const MT_Prop = Java.loadClass('net.minecraft.world.level.block.state.properties.BlockStateProperties')
StartupEvents.registry('block', event => {
  // LIT = tiene el fusible puesto: se ve de lejos
  event.create('kubejs:quiet_set', 'cardinal').property(MT_Prop.LIT).defaultState(s => s.set(MT_Prop.LIT, false))
    .soundType('wood').hardness(1.5).resistance(6).box(2, 0, 4, 14, 9, 12).notSolid().defaultCutout().noValidSpawns(true)
})
StartupEvents.registry('item', event => { event.create('kubejs:fuse').maxStackSize(16) })
function mtLlama(nombre, event) { var f = global[nombre]; if (f) f(event) }
// la experiencia va con el abrigo, no suelta en el piso
ForgeEvents.onEvent('net.minecraftforge.event.entity.living.LivingExperienceDropEvent', event => { if (global.mtExperiencia && global.mtExperiencia(event.getEntity())) event.setCanceled(true) })
// el que lleva tu mochila no se vuelve ahogado al meterse al agua
ForgeEvents.onEvent('net.minecraftforge.event.entity.living.LivingConversionEvent$Pre', event => { if (event.getEntity().persistentData.contains('mt_id')) event.setCanceled(true) })
// quien está en el piso o agarrado no dispara
ForgeEvents.onEvent('com.tacz.guns.api.event.common.GunShootEvent', event => { if (global.mtQuieto && global.mtQuieto(event.getShooter())) event.setCanceled(true) })
