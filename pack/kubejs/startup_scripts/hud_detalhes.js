// Detalhes do HUD, só no cliente: desgaste dos itens e etiqueta do que se olha. Texturas: scripts/gen_hud_detalhes.py.
// Desgaste: osso, âmbar abaixo da metade e vermelho abaixo de um quarto; o comprimento diz o mesmo que a cor.
// global.HUD_DETALHES = false desliga. Nenhum `var` dentro de um bloco: o Rhino perde o valor.

global.HUD_DETALHES = true
var RST = { j: null, erro: '', cont: [], contT: 0, contId: '', jade: false, bau: false }

function rstErro(onde, e) { if (RST.erro) return; RST.erro = onde + ': ' + e; global.HUD_DETALHES = false; console.error('[Apocalypse] detalhes do HUD: ' + RST.erro) }
function rstJ() {
  if (!RST.j) RST.j = { mc: Java.loadClass('net.minecraft.client.Minecraft').getInstance(), RT: Java.loadClass('net.minecraft.client.renderer.RenderType'), RL: Java.loadClass('net.minecraft.resources.ResourceLocation') }
  return RST.j
}
function rstCor(f) { return f > 0.5 ? 0xFFBEB89E : f > 0.25 ? 0xFFE0982E : 0xFFD03C26 }

function rstGasto(st) {      // [comprimento, cor] ou undefined; só o que se gasta: barras de energia e de carga continuam como cada mod faz
  var f
  if (st.isEmpty() || !st.isDamageableItem() || !st.isBarVisible()) return undefined
  f = 1 - Number(st.getDamageValue()) / Math.max(1, Number(st.getMaxDamage()))
  return [Math.max(1, Math.round(13 * f)), rstCor(f)]
}
function rstBarra(g, x, y, b) {
  var T = rstJ().RT.guiOverlay()
  g.fill(T, x + 2, y + 13, x + 15, y + 15, 0xFF14120E | 0)
  g.fill(T, x + 2, y + 13, x + 2 + b[0], y + 14, b[1] | 0)
}

function rstCinto(g, W, H) {
  var p = rstJ().mc.player, i, b
  if (p == null || p.isSpectator()) return
  for (i = 0; i < 9; i++) { b = rstGasto(p.getInventory().getItem(i)); if (b != undefined) rstBarra(g, Math.floor(W / 2) - 88 + i * 20, H - 19, b) }
}

function rstCaixa(ev) {
  var s = ev.getContainerScreen(), m = s.getMenu(), agora = Date.now(), ss, i, b, L, id = String(m.containerId), g = ev.getGuiGraphics()
  if (agora - RST.contT > 100 || id != RST.contId) {
    L = []; ss = m.slots
    for (i = 0; i < ss.size(); i++) { if (!ss.get(i).isActive()) continue; b = rstGasto(ss.get(i).getItem()); if (b != undefined) L.push([Number(ss.get(i).x), Number(ss.get(i).y), b]) }
    RST.cont = L; RST.contT = agora; RST.contId = id
  }
  for (i = 0; i < RST.cont.length; i++) rstBarra(g, RST.cont[i][0], RST.cont[i][1], RST.cont[i][2])
}

function rstJade() {      // uma vez por instalação: tira o nome do mod em azul. Depois vale o que o jogador escolher
  var f = 'kubejs/config/hud_cliente.json', a, C, P
  RST.jade = true
  if (!Platform.isLoaded('jade')) return
  a = JsonIO.read(f)
  if (a && a.cartel == 1) return
  C = Java.loadClass('snownee.jade.Jade').CONFIG; C.get().getGeneral().setItemModNameTooltip(false); C.save()
  P = Java.loadClass('snownee.jade.impl.config.PluginConfig').INSTANCE; P.set(new (rstJ().RL)('jade', 'mod_name'), false); P.save()
  JsonIO.write(f, { cartel: 1 })
}

function rstBau() {      // baú de saque ainda fechado: o Jade avisa "Inventory isn't generated", que não diz nada ao jogador. Sai só essa linha
  var R, I
  RST.bau = true
  if (!Platform.isLoaded('jade')) return
  R = Java.loadClass('snownee.jade.impl.WailaClientRegistration').INSTANCE; I = Java.loadClass('snownee.jade.api.Identifiers').UNIVERSAL_ITEM_STORAGE
  R.addTooltipCollectedCallback(0, (caixa, alvo) => { if (global.HUD_DETALHES && alvo.getServerData().getBoolean('Loot')) caixa.remove(I) })
  R.tooltipCollectedCallback.sort()      // o Jade fecha a lista ao carregar: sem isto o que entra depois não vale
}

if (Platform.isClientEnvironment()) {
  ForgeEvents.onEvent('net.minecraftforge.client.event.RenderGuiOverlayEvent$Post', event => {
    var w
    if (!global.HUD_DETALHES || String(event.getOverlay().id()) != 'minecraft:hotbar') return
    try { w = event.getWindow(); rstCinto(event.getGuiGraphics(), Number(w.getGuiScaledWidth()), Number(w.getGuiScaledHeight())) } catch (e) { rstErro('desgaste', e) }
    if (!RST.bau) try { rstBau() } catch (e) { console.warn('[Apocalypse] aviso de baú do Jade: ' + e) }
    if (RST.jade) return
    try { rstJade() } catch (e) { console.warn('[Apocalypse] etiqueta do Jade: ' + e) }
  })
  ForgeEvents.onEvent('net.minecraftforge.client.event.ContainerScreenEvent$Render$Foreground', event => {
    if (!global.HUD_DETALHES) return
    try { rstCaixa(event) } catch (e) { rstErro('container', e) }
  })
}
