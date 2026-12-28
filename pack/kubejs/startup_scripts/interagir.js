// Só liga o evento: a lógica está em client_scripts/interagir.js
if (Platform.isClientEnvironment()) ForgeEvents.onEvent('net.minecraftforge.client.event.RenderGuiOverlayEvent$Pre', event => { if (global.itgSobre) global.itgSobre(event) })
