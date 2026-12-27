// Apocalypse Survival - Base de telas de um widget só (hoje, a do Field Tablet).
// Tela só do cliente (LDLib) com um widget só, do tamanho da tela: a função `desenha` é chamada a cada quadro e, enquanto
// desenha, registra as zonas clicáveis com aptZona. O clique usa a última zona debaixo do mouse. Sem estado escondido.
// Textos: assets/apocalypse_tablet/lang (en_us, es_es e pt_br). Dentro de funções é var (Rhino).

const $AptI18n = Java.loadClass('net.minecraft.client.resources.language.I18n')
const $AptCRL = Java.loadClass('net.minecraft.resources.ResourceLocation')
const $AptRS = Java.loadClass('com.mojang.blaze3d.systems.RenderSystem')
const APT_COR = { osso: 0xFFE2DCCE | 0, ambar: 0xFFFFBE5A | 0, rojo: 0xFFE24A34 | 0, frio: 0xFF96BECD | 0, fraco: 0xFF8C948A | 0, linha: 0xFF4A5C5A | 0,
  tenue: 0xFF283434 | 0, fundo: 0xFF11171A | 0, foco: 0x30FFBE5A | 0, sel: 0x34FFBE5A | 0, verde: 0xFF9CC47A | 0 }
const APT = { zonas: [], mx: 0, my: 0, tex: {}, erro: {} }

function aptErro(onde, e) {
  if (APT.erro[onde]) return
  APT.erro[onde] = true
  console.error('[Apocalypse] tela: ' + onde + ': ' + e)
}

function aptT(chave, a, b) {
  return String(a === undefined ? $AptI18n.get('apoc.' + chave, []) : b === undefined ? $AptI18n.get('apoc.' + chave, [String(a)]) : $AptI18n.get('apoc.' + chave, [String(a), String(b)]))
}

function aptLarg(t) { return Number(Client.font.width(String(t))) }

// drawString tem várias versões e o KubeJS não acha a de Component no jogo, nem escolhendo pela assinatura.
// drawWordWrap só tem uma, mas não faz sombra: a sombra é uma cópia escura desenhada antes, como no jogo.
function aptTxt(g, t, x, y, cor) {
  var c = Text.of(String(t))
  x = Math.round(x); y = Math.round(y)
  g.drawWordWrap(Client.font, c, x + 1, y + 1, 9999, (cor & 0xFF000000) | ((cor & 0xFCFCFC) >> 2))
  g.drawWordWrap(Client.font, c, x, y, 9999, cor)
}

function aptTxtDir(g, t, x, y, cor) { aptTxt(g, t, x - aptLarg(t), y, cor) }

// corta com reticências o que não cabe
function aptCabe(t, larg) {
  t = String(t)
  if (aptLarg(t) <= larg) return t
  while (t.length > 1 && aptLarg(t + '...') > larg) t = t.substring(0, t.length - 1)
  return t + '...'
}

function aptQuebra(t, larg, max) {
  var l = [], a = ''
  String(t).split(' ').forEach(p => {
    var n = a == '' ? p : a + ' ' + p
    if (a != '' && aptLarg(n) > larg) { l.push(a); a = p } else a = n
  })
  if (a != '') l.push(a)
  if (max && l.length > max) { l = l.slice(0, max); l[max - 1] = aptCabe(l[max - 1] + ' ...', larg) }
  return l
}

function aptRet(g, x, y, w, h, cor) { g.fill(Math.round(x), Math.round(y), Math.round(x + w), Math.round(y + h), cor) }

function aptMarco(g, x, y, w, h, cor) {
  aptRet(g, x, y, w, 1, cor); aptRet(g, x, y + h - 1, w, 1, cor); aptRet(g, x, y + 1, 1, h - 2, cor); aptRet(g, x + w - 1, y + 1, 1, h - 2, cor)
}

// recorte de uma folha; medidas em pixels de GUI. Cor opcional tinge (folha clara). As folhas têm 2 pixels de textura por pixel de GUI
function aptImg(g, folha, x, y, w, h, u, v, tw, th, cor) {
  if (!APT.tex[folha]) APT.tex[folha] = new $AptCRL('kubejs:textures/gui/' + folha + '.png')
  if (cor !== undefined) g.setColor(((cor >> 16) & 255) / 255, ((cor >> 8) & 255) / 255, (cor & 255) / 255, 1)
  var k = 2
  $AptRS.enableBlend()      // o texto desliga a transparência ao terminar
  g.blit(APT.tex[folha], Math.round(x), Math.round(y), w, h, u * k, v * k, w * k, h * k, tw * k, th * k)
  if (cor !== undefined) g.setColor(1, 1, 1, 1)
}

// Sujeira da interface: global.suciedadDibuja(g, x, y, w, h), quando existir. Sem ela, a tela sai limpa.
// No máximo dois desenhos, depois do fundo e antes dos textos; o tempo e o nível são calculados por ela.
function aptMugre(g, x, y, w, h) {
  if (!global.suciedadDibuja) return
  try { global.suciedadDibuja(g, x, y, w, h) } catch (e) { g.setColor(1, 1, 1, 1); aptErro('mugre', e) }
}

// luz da tela: branca de dia, mais baixa e quente de noite. Só tinge o fundo; os textos ficam iguais.
function aptLuz() {
  var n = 0
  if (global.suciedad) try { n = Math.max(0, Math.min(1, Number(global.suciedad().noche) || 0)) } catch (e) { aptErro('noite', e) }
  if (n <= 0) return 0xFFFFFF
  return (Math.round(255 - 46 * n) << 16) | (Math.round(255 - 74 * n) << 8) | Math.round(255 - 112 * n)
}

function aptBarra(g, x, y, w, h, frac, cor) {
  aptRet(g, x, y, w, h, 0xFF0A0E10 | 0)
  aptMarco(g, x, y, w, h, APT_COR.tenue)
  if (frac > 0) aptRet(g, x + 1, y + 1, Math.max(1, (w - 2) * Math.min(1, frac)), h - 2, cor)
}

function aptDentro(x, y, w, h) { return APT.mx >= x && APT.my >= y && APT.mx < x + w && APT.my < y + h }

// zona clicável; devolve true se o mouse está em cima
function aptZona(x, y, w, h, fn) {
  APT.zonas.push({ x: x, y: y, w: w, h: h, fn: fn })
  return aptDentro(x, y, w, h)
}

function aptBotao(g, t, x, y, w, h, vivo, fn) {
  var em = vivo ? aptZona(x, y, w, h, fn) : false
  aptRet(g, x, y, w, h, em ? 0xFF3A3C28 | 0 : 0xFF1A2224 | 0)
  aptMarco(g, x, y, w, h, em ? APT_COR.ambar : vivo ? APT_COR.linha : APT_COR.tenue)
  if (t) { t = aptCabe(t, w - 6); aptTxt(g, t, x + (w - aptLarg(t)) / 2, y + (h - 8) / 2, vivo ? em ? APT_COR.ambar : APT_COR.osso : APT_COR.fraco) }
  return em
}

function aptAbre(w, h, desenha) {
  var root = new $EstGrupo(0, 0, w, h)
  root.addWidget(new $EstBotao(0, 0, w, h, (g, mx, my, x, y, pw, ph) => {
    APT.mx = Number(mx); APT.my = Number(my); APT.zonas = []
    try { desenha(g, Number(x), Number(y)) } catch (e) { aptErro('desenho', e) }
  }, cd => {
    for (var i = APT.zonas.length - 1; i >= 0; i--) {
      var z = APT.zonas[i]
      if (aptDentro(z.x, z.y, z.w, z.h)) { try { z.fn() } catch (e) { aptErro('clique', e) } return }
    }
  }))
  root.setClientSideWidget()
  var ui = new $EstUI(root, $EstHolder.EMPTY, Client.player)
  ui.initWidgets()
  Client.setScreen(new $EstTela(ui, Client.player.containerMenu.containerId))
}
