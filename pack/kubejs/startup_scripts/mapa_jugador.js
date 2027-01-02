// Prototipo del mapa del jugador: los tres papeles y las teclas. La pantalla está en client_scripts.
StartupEvents.registry('item', event => {
  event.create('apocalypse:valley_leaflet').displayName('Valley Leaflet').maxStackSize(1).tooltip(Text.translate('apocalypse.avisos.last_one_odell_burned_the_rest'))
  event.create('apocalypse:road_map').displayName('Road Map').maxStackSize(1).tooltip(Text.translate('apocalypse.avisos.compliments_of_ashe_son'))
  event.create('apocalypse:army_sheet').displayName('Army Map Sheet').maxStackSize(1).tooltip(Text.translate('apocalypse.avisos.valid_until_relieved'))
  event.create('apocalypse:army_gps').displayName('Army GPS').maxDamage(1800).tooltip(Text.translate('apocalypse.avisos.runs_on_one_radio_battery_an'))   // gasta solo con el mapa abierto: un punto cada 2 s
  // el último paso: el GPS arreglado con la placa del último dron. Encendido gasta un punto cada 4 s: dos horas por pila
  event.create('apocalypse:drone_navigator').displayName('Drone Navigator').maxDamage(1800).tooltip(Text.translate('apocalypse.avisos.tully_took_the_targets_out_the'))
  // la terminal: minimapa y mapa grande propios, con la misma pila y el mismo gasto que el navegador (server_scripts/mapa_tatico.js)
  event.create('apocalypse:tactical_terminal').displayName('Tactical Terminal').maxDamage(1800).tooltip(Text.translate('apocalypse.tac.tip')).tooltip(Text.translate('apocalypse.tac.tip_battery'))
  event.create('apocalypse:drone_board').displayName('Drone Flight Board').maxStackSize(1).tooltip(Text.translate('apocalypse.avisos.it_remembers_every_road_it_ever'))
  event.create('apocalypse:radio_battery').displayName('Radio Battery').maxStackSize(16)
})

// Los efectos que apagan a Xaero no son del cuerpo: ni la leche ni un comando que limpia efectos los quitan. Solo los suelta el navegador (server_scripts/mapa_jugador.js)
global.mapaSuelta1 = false
var MJ_APARTE = null
global.mapaEsEfecto = e => e != null && /^effect\.xaero(world|mini)map\./.test(String(e.getDescriptionId()))
ForgeEvents.onEvent('net.minecraftforge.event.entity.living.MobEffectEvent$Remove', e => { if (!global.mapaSuelta1 && global.mapaEsEfecto(e.getEffect()) && e.getEntity().isPlayer()) e.setCanceled(true) })

// La carga de estos cuatro es su desgaste: Mending, o Life Mending de Apotheosis, la llenaría gratis. No se encantan en la mesa ni en el yunque. Dos iguales todavía se unen.
// A los que ya estaban encantados, server_scripts/mapa_jugador.js les devuelve el libro
const MJ_A_PILA = ['apocalypse:tactical_terminal', 'apocalypse:army_gps', 'apocalypse:drone_navigator', 'apocalypse:recon_drone']
global.mapaEsAPila = s => MJ_A_PILA.indexOf(String(s.getId())) >= 0
ForgeEvents.onEvent('net.minecraftforge.event.AnvilUpdateEvent', e => { if (global.mapaEsAPila(e.getLeft()) && (e.getRight().isEnchanted() || String(e.getRight().getId()) == 'minecraft:enchanted_book')) e.setCanceled(true) })
ForgeEvents.onEvent('net.minecraftforge.event.enchanting.EnchantmentLevelSetEvent', e => { if (global.mapaEsAPila(e.getItem())) e.setEnchantLevel(0) })

if (Platform.isClientEnvironment()) {
  // y tampoco salen en la lista de efectos del inventario: se apartan mientras se dibuja la pantalla
  ForgeEvents.onEvent('net.minecraftforge.client.event.ScreenEvent$Render$Pre', e => {
    if (!/InventoryScreen$/.test(String(e.getScreen().getClass().getSimpleName())) || Client.player == null) return
    var m = Client.player.getActiveEffectsMap(), l = []
    m.forEach((k, v) => { if (global.mapaEsEfecto(k)) l.push([k, v]) })
    if (l.length == 0) return
    l.forEach(q => { m.remove(q[0]) })
    MJ_APARTE = [m, l]
  })
  ForgeEvents.onEvent('net.minecraftforge.client.event.ScreenEvent$Render$Post', e => { if (MJ_APARTE == null) return; var a = MJ_APARTE; MJ_APARTE = null; a[1].forEach(q => { a[0].put(q[0], q[1]) }) })
  // La pantalla no tiene botones de Minecraft: ratón y teclado llegan por estos eventos solo cuando el mapa está abierto
  ForgeEvents.onEvent('net.minecraftforge.client.event.ScreenEvent$MouseButtonPressed$Pre', e => { if (global.mapaAbierto && global.mapaRaton(e.getMouseX(), e.getMouseY(), e.getButton())) e.setCanceled(true) })
  ForgeEvents.onEvent('net.minecraftforge.client.event.ScreenEvent$MouseButtonReleased$Pre', e => { if (global.mapaAbierto && global.mapaSuelta(e.getMouseX(), e.getMouseY(), e.getButton())) e.setCanceled(true) })
  ForgeEvents.onEvent('net.minecraftforge.client.event.ScreenEvent$MouseDragged$Pre', e => { if (global.mapaAbierto) { global.mapaArrastra(e.getMouseX(), e.getMouseY()); e.setCanceled(true) } })
  ForgeEvents.onEvent('net.minecraftforge.client.event.ScreenEvent$MouseScrolled$Pre', e => { if (global.mapaAbierto) { global.mapaRueda(e.getMouseX(), e.getMouseY(), e.getScrollDelta()); e.setCanceled(true) } })
  // el papel se imprime en la gráfica: shader propio, sin mod nuevo
  ForgeModEvents.onEvent('net.minecraftforge.client.event.RegisterShadersEvent', e => {
    try {
      var SI = Java.loadClass('net.minecraft.client.renderer.ShaderInstance'), RL = Java.loadClass('net.minecraft.resources.ResourceLocation'), F = Java.loadClass('com.mojang.blaze3d.vertex.DefaultVertexFormat')
      e.registerShader(new SI['(net.minecraft.server.packs.resources.ResourceProvider,net.minecraft.resources.ResourceLocation,com.mojang.blaze3d.vertex.VertexFormat)'](e.getResourceProvider(), new RL('apocalypse', 'papel'), F.POSITION_TEX_COLOR), s => { global.papelShader = s })
    } catch (x) { console.error('Mapa: shader: ' + x) }
  })
  ForgeEvents.onEvent('net.minecraftforge.client.event.ScreenEvent$KeyPressed$Pre', e => { if (global.mapaAbierto && global.mapaTecla(e.getKeyCode())) e.setCanceled(true) })
  ForgeEvents.onEvent('net.minecraftforge.client.event.ScreenEvent$CharacterTyped$Pre', e => { if (global.mapaAbierto && global.mapaLetra(String.fromCharCode(e.getCodePoint()))) e.setCanceled(true) })
  ForgeEvents.onEvent('net.minecraftforge.client.event.ScreenEvent$Opening', e => { try { if (global.mapaAlAbrir) global.mapaAlAbrir(e) } catch (x) { console.error('Mapa: opening: ' + x) } })
  ForgeEvents.onEvent('net.minecraftforge.client.event.ScreenEvent$Closing', e => { global.mapaAbierto = false })
  ForgeEvents.onEvent('net.minecraftforge.client.event.InputEvent$Key', e => { if ((global.mapaPapel || global.mapaTactico && global.mapaTactico()) && e.getAction() == 1 && global.mapaPorTecla && e.getKey() == global.mapaTeclaAbrir() && Client.screen == null && Client.player != null) global.mapaPorTecla() })
}
