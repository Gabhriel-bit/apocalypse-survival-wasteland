// O inventário é a mochila que o jogador leva nas costas (slot back do Curios): sacola, escolar ou militar. Os lugares não mudam. Só cliente.
// Desenho em duas camadas: a mochila inteira antes da janela e o miolo depois dela, atrás do boneco pela profundidade. A textura do jogo
// não é tocada: com global.MOCHILA = false, ou se algo falhar, volta tudo ao normal. O mesmo vale para a tela do Curios.
// HUD: a cinta atrás da barra rápida (vida, água e comida são do coracao_hud.js) e remendos de pano só quando algo acontece no corpo ou há
// horda, com texto por 6 s ao piorar. O urgente leva borda clara: dá para notar sem distinguir o vermelho. O resto é do cinto (cinturon.js).
// Efeitos: a lista ao lado do inventário sai para fora da mochila e não mostra os do mapa do Xaero, que só servem para apagá-lo.
// Nunca guardar null em global (o Rhino derruba o jogo ao ler); nenhum `var` dentro de um bloco que outro usa.

global.MOCHILA = true
global.MOCHILA_DEMO = false
const MOC_FORA = ['minecraft:armor_level', 'minecraft:air_level', 'minecraft:experience_bar', 'legendarysurvivaloverhaul:temperature',
  'legendarysurvivaloverhaul:wetness', 'legendarysurvivaloverhaul:body_damage']
const MOC_AVISOS = ['horda', 'aire', 'herida', 'frio', 'calor']      // ordem na folha kubejs:textures/gui/mochila/hud.png
const MOC_TEXTO = 6000
const MOC_CLARO = 0xFFF6E8CE
const MOC_COR = [0, 0xFFD6CEB0, 0xFFF0AC42, 0xFFD83E28]
const MOC_BORDA = 222        // onde termina a alça da direita, a partir da esquerda da janela
const MOC_ESCONDE = /^effect\.xaero(minimap|worldmap)\./
var MOC = { j: null, erros: {}, est: null, desde: {}, nivel: {}, tick: 0, tex: {}, tipo: 'bolsa', tela: null, usa: 0 }

function mocErro(onde, e) {
  if (MOC.erros[onde]) return
  MOC.erros[onde] = true
  global.MOCHILA = false
  console.error('[Apocalypse] mochila: ' + onde + ': ' + e)
}

function mocJ() {
  if (MOC.j) return MOC.j
  var j = {
    mc: Java.loadClass('net.minecraft.client.Minecraft').getInstance(), RL: Java.loadClass('net.minecraft.resources.ResourceLocation'),
    RS: Java.loadClass('com.mojang.blaze3d.systems.RenderSystem'), C: Java.loadClass('net.minecraft.network.chat.Component'),
    Ef: Java.loadClass('net.minecraft.client.gui.screens.inventory.EffectRenderingInventoryScreen'), Du: Java.loadClass('net.minecraft.world.effect.MobEffectUtil'), lso: null
  }
  try { j.lso = Java.loadClass('sfiomn.legendarysurvivaloverhaul.util.CapabilityUtil') } catch (e) { j.lso = null }
  MOC.j = j
  return j
}

function mocTex(n) {
  if (!MOC.tex[n]) MOC.tex[n] = new (mocJ().RL)('kubejs', 'textures/gui/mochila/' + n + '.png')
  return MOC.tex[n]
}

// Que tela é: 2 = a mochila é o fundo; 1 = só tem ranhuras claras; 0 = nenhuma. Pura
function mocClasse(nome) {
  if (nome == 'net.minecraft.client.gui.screens.inventory.InventoryScreen' || /^top\.theillusivec4\.curios\..*CuriosScreen(V2)?$/.test(nome)) return 2
  return nome == 'net.minecraft.client.gui.screens.inventory.ContainerScreen' || nome.indexOf('net.p3pp3rf1y.sophisticated') == 0 ? 1 : 0
}
function mocUsa(s) {
  if (MOC.tela !== s) { MOC.tela = s; MOC.usa = mocClasse(String(s.getClass().getName())) }
  return MOC.usa
}

function mocAvisos(d) {
  var a = {}
  if (d.horda == 0) a.horda = d.hora < 9000 ? 2 : 3       // dias até a próxima, contados pelo servidor (horda_aviso.js)
  else if (d.horda == 1) a.horda = 1
  if (d.temp == 'COLD') a.frio = 1
  if (d.temp == 'FROSTBITE') a.frio = 3
  if (d.temp == 'HOT') a.calor = 1
  if (d.temp == 'HEAT_STROKE') a.calor = 3
  if (d.ferida > 0) a.herida = d.ferida == 1 ? 2 : 3
  if (d.ar < 0.5) a.aire = d.ar < 0.2 ? 3 : 2
  return a
}

function mocFrase(nome, nivel) {
  var k = { horda: 'horde', frio: 'cold', calor: 'hot', herida: 'wound', aire: 'air' }[nome]
  if (nome == 'horda') return nivel == 1 ? ['horde1', 'horde1.sub'] : ['horde', 'horde.sub']
  if (nome == 'aire') return ['air', 'air.sub']
  return [k + (nivel == 3 ? '3' : ''), k + '.sub']
}

function mocLe(mc, J) {
  var p = mc.player, t = Number(mc.level.getDayTime()), b
  var d = { horda: Number(global.HORDA_DIAS), hora: t % 24000, temp: 'NORMAL', ferida: 0, ar: Number(p.getAirSupply()) / Math.max(1, Number(p.getMaxAirSupply())) }
  if (J.lso != null) {
    d.temp = String(J.lso.getTempCapability(p).getTemperatureEnum().name())
    b = J.lso.getBodyDamageCapability(p)
    d.ferida = b.isWoundedBelow(0.25) ? 2 : b.isWoundedBelow(0.6) ? 1 : 0
  }
  return global.MOCHILA_DEMO ? Object.assign(d, global.MOCHILA_DEMO) : d
}

// Qual mochila desenhar. Pura
function mocTipo(id) {
  if (id == '') return 'bolsa'
  if (id.indexOf('sophisticatedbackpacks:') != 0) return 'escolar'
  return id == 'sophisticatedbackpacks:backpack' || id == 'sophisticatedbackpacks:copper_backpack' ? 'escolar' : 'militar'
}

function mocTick() {
  var J = mocJ(), mc = J.mc, a, agora, lista, i, n, f
  if (mc.player == null || mc.level == null) { MOC.est = null; MOC.nivel = {}; MOC.tela = null; global.HORDA_DIAS = -1; return }
  MOC.tick++
  if (MOC.tick % 20 == 1) MOC.tipo = mocTipo(global.cintoCostas ? String(global.cintoCostas(mc.player)) : '')
  if (MOC.est != null && MOC.tick % 5 != 0) return
  a = mocAvisos(mocLe(mc, J)); agora = Date.now(); lista = []
  for (i = 0; i < MOC_AVISOS.length; i++) {
    n = MOC_AVISOS[i]
    if (!a[n]) { delete MOC.nivel[n]; continue }
    if (!MOC.nivel[n] || a[n] > MOC.nivel[n] || (n == 'horda' && a[n] != MOC.nivel[n])) MOC.desde[n] = agora      // a horda que passa para a noite seguinte volta a dizer o texto
    MOC.nivel[n] = a[n]
    f = mocFrase(n, a[n])
    lista.push({ n: n, i: i, v: a[n], t: J.C.translatable('hud.apocalypse.' + f[0]), s: J.C.translatable('hud.apocalypse.' + f[1]) })
  }
  lista.sort(function (x, y) { return y.v - x.v || x.i - y.i })
  MOC.est = lista
}

function mocLarg(font, t) { return Number(font.width(t.getString())) }      // com Component é ambíguo: só com texto simples
function mocTxt(g, font, t, x, y, cor) { g.drawWordWrap(font, t, Math.round(x), Math.round(y), 9999, cor | 0) }      // drawString é ambíguo no Rhino

// caixa de pano escuro com a tira de cor à esquerda
function mocCaixa(g, x, y, w, h, cor) {
  g.fill(x, y, x + w, y + h, 0xF0201E18 | 0)
  g.renderOutline(x, y, w, h, 0xFF100E0A | 0)
  g.fill(x + 1, y + 1, x + 3, y + h - 1, cor | 0)
}

function mocNotas(g, J, W, H) {
  var L = MOC.est, x0 = Math.floor(W / 2) - 155, y = H - 53, agora = Date.now(), aberto = null, i, a, w
  for (i = 0; i < L.length; i++) {
    a = L[i]
    g.blit(mocTex('hud'), x0 + 24 * i, y, (a.i * 3 + a.v - 1) * 24, 36, 23, 23, 384, 64)
    if (a.v == 3) g.renderOutline(x0 + 24 * i - 1, y - 1, 24, 24, MOC_CLARO | 0)
    if (aberto == null && agora - (MOC.desde[a.n] || 0) < MOC_TEXTO) aberto = a
  }
  if (aberto == null) return
  w = Math.max(mocLarg(J.mc.font, aberto.t), mocLarg(J.mc.font, aberto.s)) + 12
  global.notaVista = agora          // o diálogo da história sobe enquanto isto se vê (historia_cliente.js)
  y -= 18                           // entre o texto e os remendos fica livre a linha dos avisos do jogo (H - 72): cama, baú, veículo
  mocCaixa(g, x0, y - 28, w, 25, MOC_COR[aberto.v])
  mocTxt(g, J.mc.font, aberto.t, x0 + 6, y - 25, [0, 0xFFE2DCCE, 0xFFFFBE5A, 0xFFFFA08A][aberto.v])
  mocTxt(g, J.mc.font, aberto.s, x0 + 6, y - 14, 0xFFE2DCCE)
}

// ---- lista de efeitos
function mocMostra(id) { return !MOC_ESCONDE.test(id) }      // os do Xaero apagam o mapa e não dizem nada ao jogador. Pura
global.efeitosVisiveis = function (p) {
  var r = [], it = p.getActiveEffects().iterator(), e
  while (it.hasNext()) { e = it.next(); if (mocMostra(String(e.getDescriptionId()))) r.push(e) }
  return r
}
// Onde vai a lista: x a partir da janela, largura (0 = só os ícones, -1 = não cabe) e passo entre linhas. Pura
function mocLugar(tela, esq, jan, larg, n, mochila, jei) {
  var x = mochila ? MOC_BORDA : jan + 2, sobra = tela - esq - x
  return { x: x, w: sobra < 28 ? -1 : sobra < larg + 4 || jei ? 0 : larg, p: Math.min(26, Math.floor(140 / Math.max(1, n))) }
}
function mocNome(J, e) {
  var a = Number(e.getAmplifier()), n = String(e.getEffect().getDisplayName().getString())
  return a > 0 && a < 10 ? n + ' ' + J.C.translatable('enchantment.level.' + (a + 1)).getString() : n
}
function mocEfeitos(g, s, usa, mx, my) {
  var J = mocJ(), F = J.mc.font, L = global.efeitosVisiveis(J.mc.player), T = [], larg = 90, i, e, y, w, P, cor, ax = Number(s.getGuiLeft()), ay = Number(s.getGuiTop())
  if (L.length == 0) return
  for (i = 0; i < L.length; i++) {
    T.push([mocNome(J, L[i]), String(J.Du.formatDuration(L[i], 1).getString())])
    larg = Math.max(larg, Number(F.width(T[i][0])) + 32)
  }
  P = mocLugar(Number(s.width), ax, Number(s.getXSize()), larg, L.length, usa == 2, Boolean(global.cintoJei && global.cintoJei()))
  if (P.w < 0) return
  for (i = 0; i < L.length; i++) {
    e = L[i]; y = P.p * i; w = P.w > 0 ? P.w : 26; cor = e.getEffect().isBeneficial() ? 0xFF8CA45C : 0xFFD83E28
    mocCaixa(g, P.x, y, w, 25, cor)
    g.blit(P.x + 5, y + 3, 0, 18, 18, J.mc.getMobEffectTextures().get(e.getEffect()))
    if (P.w > 0) { mocTxt(g, F, J.C.literal(T[i][0]), P.x + 27, y + 4, 0xFFE2DCCE); mocTxt(g, F, J.C.literal(T[i][1]), P.x + 27, y + 14, 0xFFA8A08A) }
  }
  if (P.w > 0 || mx < ax + P.x || mx >= ax + P.x + 26) return
  i = Math.min(L.length - 1, Math.floor((my - ay) / P.p))      // só ícones: o nome aparece à esquerda, com o mouse em cima
  if (i < 0 || my - ay >= P.p * i + 25) return
  w = Math.max(Number(F.width(T[i][0])), Number(F.width(T[i][1]))) + 10
  g.pose().pushPose(); g.pose().translate(0, 0, 350)
  mocCaixa(g, P.x - w - 2, P.p * i, w, 25, 0xFFD6CEB0)
  mocTxt(g, F, J.C.literal(T[i][0]), P.x - w + 4, P.p * i + 4, 0xFFE2DCCE); mocTxt(g, F, J.C.literal(T[i][1]), P.x - w + 4, P.p * i + 14, 0xFFA8A08A)
  g.pose().popPose()
}

if (Platform.isClientEnvironment()) {
  ForgeEvents.onEvent('net.minecraftforge.event.TickEvent$ClientTickEvent', event => {
    if (!global.MOCHILA || String(event.phase) != 'END') return
    try { mocTick() } catch (e) { mocErro('tick', e) }
  })
  ForgeEvents.onEvent('net.minecraftforge.client.event.RenderGuiOverlayEvent$Pre', event => {
    var id, J, w
    if (!global.MOCHILA || MOC.est == null) return
    try {
      id = String(event.getOverlay().id())
      if (MOC_FORA.indexOf(id) >= 0) { event.setCanceled(true); return }
      if (id != 'minecraft:hotbar') return
      J = mocJ(); w = event.getWindow()
      if (J.mc.player == null || J.mc.player.isSpectator()) return
      J.RS.enableBlend(); J.RS.defaultBlendFunc()
      event.getGuiGraphics().blit(mocTex('hud'), Math.floor(Number(w.getGuiScaledWidth()) / 2) - 92, Number(w.getGuiScaledHeight()) - 28, 0, 0, 252, 34, 384, 64)      // a cinta, atrás da barra
    } catch (e) { mocErro('hud', e) }
  })
  ForgeEvents.onEvent('net.minecraftforge.client.event.RenderGuiEvent$Post', event => {
    var J, w
    if (!global.MOCHILA || MOC.est == null || MOC.est.length == 0) return
    try {
      J = mocJ(); w = event.getWindow()
      if (J.mc.options.hideGui || J.mc.player == null || J.mc.player.isSpectator() || (J.mc.player.isCreative() && !global.MOCHILA_DEMO)) return
      J.RS.enableBlend(); J.RS.defaultBlendFunc()
      mocNotas(event.getGuiGraphics(), J, Number(w.getGuiScaledWidth()), Number(w.getGuiScaledHeight()))
    } catch (e) { mocErro('avisos', e) }
  })
  // 1: a mochila inteira e os aparelhos, antes da janela. O painel do Curios e o livro de receitas ficam por cima
  ForgeEvents.onEvent('net.minecraftforge.client.event.ScreenEvent$BackgroundRendered', event => {
    var s, g
    if (!global.MOCHILA) return
    try {
      s = event.getScreen()
      if (mocUsa(s) != 2) return
      g = event.getGuiGraphics()
      mocJ().RS.enableBlend()
      if (global.cintoInventario) global.cintoInventario(g, s, 'antes')
      mocJ().RS.enableBlend()
      g.blit(mocTex('inv_' + MOC.tipo), s.getGuiLeft() - 62, s.getGuiTop() - 57, 0, 0, 342, 342, 342, 342)
      if (global.cintoInventario) global.cintoInventario(g, s, 'depois')
    } catch (e) { mocErro('inventario', e) }
  })
  // 2: o miolo sobre a janela do jogo. O boneco já foi desenhado e está mais perto: o teste de profundidade o deixa na frente.
  // Só testa, não grava: gravada, ela esconderia o que o jogo desenha depois em z = 0 (botões, "Crafting", nível e contorno)
  ForgeEvents.onEvent('net.minecraftforge.client.event.ContainerScreenEvent$Render$Background', event => {
    var s, g, J
    if (!global.MOCHILA) return
    try {
      s = event.getContainerScreen()
      if (mocUsa(s) != 2) return
      g = event.getGuiGraphics(); J = mocJ()
      J.RS.enableBlend(); J.RS.enableDepthTest(); J.RS.depthMask(false)
      g.pose().pushPose(); g.pose().translate(0, 0, 1)
      try {
        g.blit(mocTex('inv_' + MOC.tipo), s.getGuiLeft(), s.getGuiTop(), 62, 57, 176, 166, 342, 342)
        if (global.suciedadDibuja) global.suciedadDibuja(g, s.getGuiLeft() - 21, s.getGuiTop() - 19, 218, 208, true)      // sobre o pano, embaixo dos objetos
      } finally { g.pose().popPose(); J.RS.depthMask(true) }
    } catch (e) { mocErro('miolo', e) }
  })
  // 3: por cima dos lugares: contorno âmbar (o realce branco do jogo some na ranhura clara), nível e efeitos
  ForgeEvents.onEvent('net.minecraftforge.client.event.ContainerScreenEvent$Render$Foreground', event => {
    var s, g, r, x, y, usa, J, n
    if (!global.MOCHILA) return
    try {
      s = event.getContainerScreen(); g = event.getGuiGraphics(); usa = mocUsa(s); J = mocJ()
      r = usa > 0 ? s.getSlotUnderMouse() : null
      if (r != null) {
        x = Number(r.x); y = Number(r.y)
        g.renderOutline(x - 2, y - 2, 20, 20, 0xFF1A1408 | 0)
        g.renderOutline(x - 1, y - 1, 18, 18, 0xFFFF9A1E | 0)
      }
      n = usa == 2 ? Number(J.mc.player.experienceLevel) : 0      // a barra de experiência saiu do HUD: o nível fica aqui
      if (n > 0) {      // etiqueta escura: na sacola clara o texto sozinho não se lê
        n = J.C.translatable('hud.apocalypse.level', String(n))
        g.fill(149, 64, 153 + mocLarg(J.mc.font, n), 76, 0xE0201E18 | 0)
        mocTxt(g, J.mc.font, n, 151, 66, 0xFFB8C878)
      }
      if (s instanceof J.Ef) mocEfeitos(g, s, usa, Number(event.getMouseX()), Number(event.getMouseY()))
    } catch (e) { mocErro('realce', e) }
  })
  // a lista do jogo não sabe da mochila nem do que esconder: a de cima fica no lugar dela
  ForgeEvents.onEvent('net.minecraftforge.client.event.ScreenEvent$RenderInventoryMobEffects', event => { if (global.MOCHILA) event.setCanceled(true) })
}
