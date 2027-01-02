// Cinto de aparelhos: cada dado da tela vem de um objeto que o jogador leva no slot tool_belt do Curios (4 lugares; cintos melhores somam 2 ou 4).
// Segurar N levanta o cinto; um toque curto em N liga ou apaga a lanterna. O aparelho com algo a dizer aparece sozinho por 6 s.
// Rádio (nolandoapocalypse:radio): dia, horda e ameaça. Caution Charm: ruído e luz (Mob Senses). Geiger: radiação (Mekanism; sem ele os cliques não tocam).
// Relógio, bússola e termômetro: hora, rumo e calor. Desenho: textures/gui/cinturon/hoja.png e cinturon_tabela.js.
// Só lê o que o cliente já recebe. global.CINTURON = false desliga tudo. Nunca guardar null em global.

global.CINTURON = true
global.CINTURON_DEMO = false
global.CINTURON_AMEACA = 1
global.HORDA_DIAS = -1        // dias até a próxima horda, do servidor (horda_aviso.js): 0 = esta noite, -1 = não há ou ainda não se sabe
const CIN_ITENS = {
  'nolandoapocalypse:radio': 'radio', 'kubejs:amuleto_alerta': 'detector', 'mekanism:geiger_counter': 'geiger', 'minecraft:clock': 'reloj', 'minecraft:compass': 'brujula',
  'kubejs:flashlight': 'linterna', 'legendarysurvivaloverhaul:thermometer': 'termo'
}
const CIN_CINTOS = { 'kubejs:work_belt': 2, 'kubejs:military_belt': 4 }
const CIN_SLOTS = ['tool_belt', 'charm', 'curio', 'belt']
const CIN_TECLA = 78        // N
const CIN_TOQUE = 220       // ms: menos que isto é um toque
const CIN_AVISO = 6000
var CIN = { j: null, erros: {}, tenho: [], linterna: false, tick: 0, tecla: null, desde: 0, foi: 0, alt: 0, quadro: 0, aviso: {}, le: null, corpo: {} }

function cinErro(onde, e) {
  if (CIN.erros[onde]) return
  CIN.erros[onde] = true
  console.error('[Apocalypse] cinturao: ' + onde + ': ' + e)
}

function cinTenta(n) {
  try { return Java.loadClass(n) } catch (e) { return null }
}

StartupEvents.registry('item', event => {
  event.create('flashlight').displayName('Flashlight').maxStackSize(1).tooltip(Text.translate('hud.apocalypse.flashlight').gray()).tooltip(Text.translate('hud.apocalypse.flashlight.key').aqua())
  event.create('work_belt').displayName('Work Belt').maxStackSize(1).texture('kubejs:item/work_belt').tooltip(Text.translate('hud.apocalypse.belt.2').aqua())
  event.create('military_belt').displayName('Military Belt').maxStackSize(1).texture('kubejs:item/military_belt').tooltip(Text.translate('hud.apocalypse.belt.4').aqua())
})

// Cintos melhores somam lugares, pelo atributo de slot do próprio Curios
ForgeEvents.onEvent('top.theillusivec4.curios.api.event.CurioAttributeModifierEvent', event => {
  try {
    var n = CIN_CINTOS[String(event.getItemStack().id)]
    if (!n || String(event.getSlotContext().identifier()) != 'belt') return
    var S = Java.loadClass('top.theillusivec4.curios.api.SlotAttribute'), A = Java.loadClass('net.minecraft.world.entity.ai.attributes.AttributeModifier'), O = Java.loadClass('net.minecraft.world.entity.ai.attributes.AttributeModifier$Operation')
    event.addModifier(S.getOrCreate('tool_belt'), new A(event.getUuid(), 'apoc_cinto', n, O.ADDITION))
  } catch (e) { cinErro('cintos', e) }
})

// Pilhas de um slot do Curios. Serve para qualquer entidade, no cliente e no servidor
function cinPilhas(ent, slot) {
  var o = Java.loadClass('top.theillusivec4.curios.api.CuriosApi').getCuriosInventory(ent).resolve(), r = []
  if (!o.isPresent()) return r
  var h = o.get().getStacksHandler(slot)
  if (!h.isPresent()) return r
  var p = h.get().getStacks()
  for (var i = 0; i < p.getSlots(); i++) if (!p.getStackInSlot(i).isEmpty()) r.push(p.getStackInSlot(i))
  return r
}

global.cintoCostas = function (ent) {
  var p = cinPilhas(ent, 'back')
  return p.length > 0 ? String(p[0].id) : ''
}

// Aparelhos na ordem dos lugares, sem repetir
function cinLista(ent) {
  var r = [], acesa = false
  for (var k = 0; k < CIN_SLOTS.length; k++) {
    var p = cinPilhas(ent, CIN_SLOTS[k])
    for (var i = 0; i < p.length; i++) {
      var n = CIN_ITENS[String(p[i].id)]
      if (!n || r.indexOf(n) >= 0) continue
      r.push(n)
      if (n == 'linterna' && p[i].nbt != null && p[i].nbt.getBoolean('on')) acesa = true
    }
  }
  return { l: r, acesa: acesa }
}

global.cintoLista = cinLista

// ---- leituras puras (testadas no Node)
function cinRadio(dia, horda) { return { a: 'DAY ' + dia, b: horda < 0 ? '' : horda == 0 ? 'TONIGHT' : 'HORDE-' + horda, hoje: horda == 0 } }
function cinPonteiros(t) { var h = (t / 1000 + 6) % 24; return { h: (h % 12) * 30, m: (h % 1) * 360 } }
function cinAmeaca(linhas) {    // o número do Tier (1 a 5) na linha do painel de dias
  for (var i = 0; i < linhas.length; i++) { var m = /Tier (\d)/.exec(String(linhas[i])); if (m) return Math.max(1, Math.min(5, Number(m[1]))) }
  return 1
}
global.cintoAmeaca = cinAmeaca
function cinAvisos(d) {
  var a = {}
  if (d.horda == 0) a.radio = d.hora >= 9000 ? 3 : 2; else if (d.horda == 1) a.radio = 1
  if (d.estado == 'EXPOSED' || d.ruido >= 0.75) a.detector = 2
  if (d.rad >= 0.4) a.geiger = d.rad >= 0.8 ? 3 : 2
  if (Math.abs(d.temp) >= 0.6) a.termo = 2
  return a
}
function cinSoma(larguras, vao) { var s = 0; for (var i = 0; i < larguras.length; i++) s += larguras[i]; return s + vao * Math.max(0, larguras.length - 1) }
function cinEscala(larguras, vao, cabe) { var s = cinSoma(larguras, vao); return s <= cabe ? 1 : Math.max(0, cabe / s) }

// ---- cliente
function cinJ() {
  if (CIN.j) return CIN.j
  var j = {
    mc: Java.loadClass('net.minecraft.client.Minecraft').getInstance(), RL: Java.loadClass('net.minecraft.resources.ResourceLocation'), RS: Java.loadClass('com.mojang.blaze3d.systems.RenderSystem'),
    C: Java.loadClass('net.minecraft.network.chat.Component'), MS: cinTenta('com.kasper.mobsenses.MobSenses'), Rad: cinTenta('mekanism.common.lib.radiation.RadiationManager'),
    lso: cinTenta('sfiomn.legendarysurvivaloverhaul.util.CapabilityUtil'), tex: null
  }
  j.tex = new (j.RL)('kubejs', 'textures/gui/cinturon/hoja.png')
  CIN.j = j
  return j
}

function cinTem(n) { return CIN.tenho.indexOf(n) >= 0 }

function cinLe(J) {
  var p = J.mc.player, t = Number(J.mc.level.getDayTime())
  var d = { dia: Math.floor(t / 24000), horda: Number(global.HORDA_DIAS), hora: t % 24000, ameaca: Number(global.CINTURON_AMEACA) || 1, rad: 0, ruido: 0, luz: 0, estado: '', temp: 0, alvo: 0, aceso: CIN.linterna }
  if (J.Rad != null && cinTem('geiger')) try { d.rad = Number(J.Rad.get().getClientScale().ordinal()) / 5 } catch (e) { cinErro('radiacao', e) }
  if (J.MS != null && cinTem('detector')) try { var h = J.MS.hud(); d.ruido = cinFracao(h.noisePercent()); d.luz = cinFracao(h.lightPercent()); d.estado = String(h.statusKey()).toUpperCase() } catch (e) { cinErro('sentidos', e) }
  if (J.lso != null && cinTem('termo')) try { d.temp = Math.max(-1, Math.min(1, (Number(J.lso.getTempCapability(p).getTemperatureLevel()) - 20) / 20)) } catch (e) { cinErro('temperatura', e) }
  if (d.estado.indexOf('EXPOSED') >= 0) d.estado = 'EXPOSED'
  return global.CINTURON_DEMO ? Object.assign(d, global.CINTURON_DEMO) : d
}
function cinFracao(v) { v = Number(v); return Math.max(0, Math.min(1, v > 1 ? v / 100 : v)) }

function cinTick() {
  var J = cinJ(), mc = J.mc
  if (mc.player == null || mc.level == null) { CIN.le = null; CIN.tenho = []; return }
  CIN.tick++
  if (CIN.tick % 10 == 1) { var q = cinLista(mc.player); CIN.tenho = global.CINTURON_DEMO && global.CINTURON_DEMO.leva ? global.CINTURON_DEMO.leva : q.l; CIN.linterna = q.acesa; }
  if (CIN.tick % 2 == 0 || CIN.le == null) {
    CIN.le = cinLe(J)
    var a = cinAvisos(CIN.le), agora = Date.now()
    for (var i = 0; i < CIN.tenho.length; i++) {
      var n = CIN.tenho[i], v = CIN.aviso[n] || { n: 0, t: 0 }
      if (a[n] && a[n] > v.n) v.t = agora
      v.n = a[n] || 0
      CIN.aviso[n] = v
    }
  }
  var baixa = CIN.tecla != null && CIN.tecla.isDown() && mc.screen == null
  if (baixa && CIN.desde == 0) CIN.desde = Date.now()
  if (!baixa && CIN.desde != 0) {
    if (Date.now() - CIN.desde < CIN_TOQUE && cinTem('linterna')) Client.player.sendData('apoc_linterna', {})
    CIN.desde = 0
  }
}

// Pixels inteiros de um ponteiro, do centro para fora, sem repetir. Pura
function cinPassos(x, y, ang, r0, r1) {
  var r = [], s = Math.sin(ang / 57.29578), c = Math.cos(ang / 57.29578), ux = -99999, uy = 0
  for (var q = r0; q <= r1; q += 0.5) {
    var px = Math.round(x + s * q - 0.5), py = Math.round(y - c * q - 0.5)
    if (px != ux || py != uy) r.push([px, py])
    ux = px; uy = py
  }
  return r
}

function cinPonteiro(g, x, y, ang, r0, r1, larg, cor) {     // quadrados inteiros
  var p = cinPassos(x, y, ang, r0, r1), e = larg >= 1.4 ? 2 : 1
  for (var i = 0; i < p.length; i++) g.fill(p[i][0], p[i][1], p[i][0] + e, p[i][1] + e, cor)
}

function cinTexto(g, J, t, x, y, cor) {
  g.drawWordWrap(J.mc.font, J.C.literal(String(t)), Math.round(x), Math.round(y), 9999, cor)      // drawString é ambíguo no Rhino e por assinatura não existe; esta tem uma versão só, sem sombra
}

// Margem para centrar um texto na tela: a fonte do pack é mais larga que a normal
function cinCentro(J, t, larg) { return Math.max(1, Math.floor((larg - Number(J.mc.font.width(String(t))) + 1) / 2)) }

// Um aparelho com a leitura viva, com o canto em (x, y) e a escala k
function cinAparelho(g, J, n, x, y, k, d) {
  var T = global.CINTURON_TABELA[n], s = T.s, i
  g.pose().pushPose()
  g.pose().translate(x, y, 0)
  g.pose().scale(k, k, 1)
  g.blit(J.tex, 0, 0, s[0], s[1], s[2], s[3], 512, 256)
  if (n == 'radio') {
    var L = T.lcd, r = cinRadio(d.dia, d.horda), X = Math.round(L[0]), Y = Math.round(L[1]), tinta = 0xFF222A1A | 0, ra = global.TS(r.a), rb = global.TS(r.b)
    if (r.hoje) g.fill(X, Y, X + Math.round(L[2]), Y + Math.round(L[3]), 0xFFC4582C | 0)
    cinTexto(g, J, ra, X + cinCentro(J, ra, L[2]), Y + 2, tinta); if (rb != '') cinTexto(g, J, rb, X + cinCentro(J, rb, L[2]), Y + 11, tinta)
    for (i = 0; i < 5; i++) g.fill(X + 3 + 7 * i, Y + 22, X + 8 + 7 * i, Y + 26, i < d.ameaca ? tinta : 0x40222A1A)
  } else if (n == 'geiger') {
    var tremor = d.rad > 0.05 ? Math.sin(Date.now() / 37) * 5 * d.rad + Math.sin(Date.now() / 91) * 4 * d.rad : 0
    cinPonteiro(g, T.aguja[0], T.aguja[1], -58 + 116 * d.rad + tremor, -4, T.aguja[2] * 1.15, 1, 0xFF961E16 | 0)
    g.fill(Math.round(T.aguja[0]) - 2, Math.round(T.aguja[1]) - 2, Math.round(T.aguja[0]) + 2, Math.round(T.aguja[1]) + 2, 0xFF1E1E1C | 0)
  } else if (n == 'detector') {
    var B = T.barras
    for (var j = 0; j < 2; j++) {
      var v = Math.round((j == 0 ? d.ruido : d.luz) * 8), y0 = Math.round(B[1] + 3 + 13 * j)
      for (i = 0; i < 8; i++) { var x0 = Math.round(B[0] + i * B[2] / 8); g.fill(x0, y0, x0 + 3, y0 + 8, (i < v ? (i > 5 ? 0xFFCE3C28 : j == 0 ? 0xFFD89C30 : 0xFFD6CEA0) : 0xFF343632) | 0) }
    }
  } else if (n == 'reloj') {
    var p = cinPonteiros(d.hora), F = T.fecha, dd = String(d.dia % 100)
    cinPonteiro(g, T.eje[0], T.eje[1], p.h, -2, T.eje[2] * 0.62, 1.4, 0xFFDED8BE | 0)
    cinPonteiro(g, T.eje[0], T.eje[1], p.m, -3, T.eje[2] * 0.9, 0.9, 0xFFDED8BE | 0)
    cinTexto(g, J, dd, F[0] + (F[2] - Number(J.mc.font.width(String(dd)))) / 2 + 0.5, F[1] + 2, 0xFF28241E | 0)
  } else if (n == 'brujula') {
    var norte = (180 - Number(J.mc.player.getYaw())) + (d.alvo || 0)
    cinPonteiro(g, T.aguja[0], T.aguja[1], norte, 0, T.aguja[2] * 0.8, 2, 0xFFB0281C | 0)
    cinPonteiro(g, T.aguja[0], T.aguja[1], norte + 180, 0, T.aguja[2] * 0.8, 2, 0xFF343634 | 0)
  } else if (n == 'termo') {
    cinPonteiro(g, T.aguja[0], T.aguja[1], 90 * d.temp, -3, T.aguja[2] * 1.1, 1, 0xFF2C2C2A | 0)
  } else if (n == 'linterna' && !d.aceso) {
    g.fill(8, 17, 40, 41, 0xC8363A38 | 0); g.fill(12, 13, 36, 17, 0xC8363A38 | 0); g.fill(12, 41, 36, 45, 0xC8363A38 | 0)
  }
  g.pose().popPose()
}

function cinCincha(g, J, x0, x1, y) {       // o trecho central da cincha, repetido
  var s = global.CINTURON_TABELA.cinturon.s
  for (var x = x0; x < x1; x += 128) g.blit(J.tex, x, Math.round(y), s[0] + 4, s[1], Math.min(128, x1 - x), s[3], 512, 256)
}

function cinLarg(l) { return l.map(function (n) { return global.CINTURON_TABELA[n].s[2] }) }

// No jogo: tecla segurada = todos os aparelhos sobre a cincha; sem a tecla, só quem tem aviso, embaixo à direita
function cinHud(g, J, W, H) {
  var d = CIN.le, l = CIN.tenho, agora = Date.now(), dt = Math.min(100, agora - CIN.quadro), alvo = CIN.desde != 0 && agora - CIN.desde >= CIN_TOQUE || global.CINTURON_DEMO && global.CINTURON_DEMO.olha ? 1 : 0, i, n
  CIN.quadro = agora
  CIN.alt = alvo > CIN.alt ? Math.min(1, CIN.alt + dt / 160) : Math.max(0, CIN.alt - dt / 160)
  if (CIN.alt > 0 && l.length > 0) {
    var an = cinLarg(l), k = cinEscala(an, 22, W - 24), y = H - 94 + (1 - CIN.alt) * (1 - CIN.alt) * 150, x = (W - cinSoma(an, 22) * k) / 2
    g.pose().pushPose(); g.pose().translate(0, 0, 200)
    cinCincha(g, J, 0, W, y)
    for (i = 0; i < l.length; i++) { cinAparelho(g, J, l[i], x, y + 14 - global.CINTURON_TABELA[l[i]].s[3] * k, k, d); x += (an[i] + 22) * k }
    g.pose().popPose()
    return
  }
  var X = W - 12, k2 = W < 520 ? 0.7 : 1
  for (i = 0; i < l.length; i++) {
    n = l[i]
    var a = CIN.aviso[n]
    if (!a || a.n == 0) continue
    var idade = agora - a.t, some = a.n >= 3 || idade < CIN_AVISO ? 1 : Math.max(0, 1 - (idade - CIN_AVISO) / 250)
    if (some <= 0) continue
    var sobe = Math.min(1, idade / 200) * some, w = global.CINTURON_TABELA[n].s[2] * k2
    if (X - w < W / 2 + 165) break
    X -= w
    cinAparelho(g, J, n, X, H - 90 * k2 * sobe, k2, d)
    X -= 10
  }
}

// Ao lado da mochila aberta: metade à esquerda, metade à direita. Encolhe com pouco espaço e some se não cabe ou se a lista do JEI está aberta
global.cintoInventario = function (g, s, fase) {
  if (!global.CINTURON || CIN.le == null || CIN.tenho.length == 0) return
  try {
    var J = cinJ(), W = Number(s.width), x0 = Number(s.getGuiLeft()), y0 = Number(s.getGuiTop()), livre = x0 - 46
    if (livre < 40) return
    if (fase == 'antes') { cinCincha(g, J, 0, W, y0 + 131); return }
    var dir = cinJei() ? 0 : cinDireita(W, x0, global.efeitosVisiveis ? cinPainel(J) : 0), lados = cinLados(CIN.tenho, dir), vaos = [livre, dir]
    for (var q = 0; q < 2; q++) {
      var l = lados[q], vao = vaos[q]
      if (l.length == 0) continue
      var an = cinLarg(l), k = cinEscala(an, 12, vao - 12), x = (vao - cinSoma(an, 12) * k) / 2 + (q == 0 ? 0 : W - vao)
      if (k < 0.45) continue
      for (var i = 0; i < l.length; i++) { cinAparelho(g, J, l[i], x, y0 + 143 - global.CINTURON_TABELA[l[i]].s[3] * 0.62 * k, k, CIN.le); x += (an[i] + 12) * k }
    }
  } catch (e) { cinErro('inventario', e) }
}
// Largura do painel de efeitos (mochila_apoc.js), 0 sem nenhum
function cinPainel(J) {
  var l = global.efeitosVisiveis(J.mc.player), w = 90
  for (var i = 0; i < l.length; i++) w = Math.max(w, Number(J.mc.font.width(l[i].getEffect().getDisplayName().getString())) + 44)
  return l.length == 0 ? 0 : w
}
// Espaço livre à direita da mochila; os efeitos ficam colados nela, inteiros ou só com o ícone (28 pixels). Pura
function cinDireita(W, x0, painel) {
  var sobra = W - x0 - 222
  if (painel == 0) return Math.max(0, sobra)
  return Math.max(0, sobra - (sobra >= painel + 4 ? painel + 6 : 32))
}
// Metade de cada lado; sem lugar à direita, todos à esquerda: nenhum aparelho some por causa do painel. Pura
function cinLados(l, dir) {
  if (dir < 44) return [l, []]
  var meio = Math.ceil(l.length / 2)
  return [l.slice(0, meio), l.slice(meio)]
}
function cinJei() {
  try { var r = Java.loadClass('mezz.jei.common.Internal').getJeiRuntime(); return Boolean(r.getIngredientListOverlay().isListDisplayed()) } catch (e) { return false }
}
global.cintoJei = cinJei

if (Platform.isClientEnvironment()) {
  ForgeModEvents.onEvent('net.minecraftforge.client.event.RegisterKeyMappingsEvent', event => {
    try {
      CIN.tecla = new (Java.loadClass('net.minecraft.client.KeyMapping'))('key.apocalypse.belt', CIN_TECLA, 'key.categories.apocalypse')
      event.register(CIN.tecla)
    } catch (e) { cinErro('tecla', e) }
  })
  ForgeEvents.onEvent('net.minecraftforge.event.TickEvent$ClientTickEvent', event => {
    if (!global.CINTURON || String(event.phase) != 'END') return
    try { cinTick() } catch (e) { cinErro('tick', e) }
  })
  ForgeEvents.onEvent('net.minecraftforge.client.event.RenderGuiEvent$Post', event => {
    if (!global.CINTURON || CIN.le == null) return
    try {
      var J = cinJ(), w = event.getWindow()
      if (J.mc.options.hideGui || J.mc.screen != null) return
      J.RS.enableBlend(); J.RS.defaultBlendFunc()
      cinHud(event.getGuiGraphics(), J, Number(w.getGuiScaledWidth()), Number(w.getGuiScaledHeight()))
    } catch (e) { cinErro('hud', e) }
  })
  // Sem contador, sem cliques: o Mekanism toca o som para qualquer jogador irradiado
  ForgeEvents.onEvent('net.minecraftforge.client.event.sound.PlaySoundEvent', event => {
    if (!global.CINTURON) return
    try {
      if (String(event.getName()).indexOf('item.geiger') != 0 || cinTem('geiger')) return
      var p = cinJ().mc.player
      if (p != null && (String(p.getMainHandItem().id) == 'mekanism:geiger_counter' || String(p.getOffhandItem().id) == 'mekanism:geiger_counter')) return
      event.setSound(null)
    } catch (e) { cinErro('geiger', e) }
  })
}
