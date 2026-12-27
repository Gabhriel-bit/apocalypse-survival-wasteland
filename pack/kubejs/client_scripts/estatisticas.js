// Apocalypse Survival - Estatísticas do jogador (26.12.6.0): a tela.
// Aberta pelo botão do inventário (startup_scripts/estatisticas.js). É uma tela do LDLib só do cliente (nenhum
// contêiner novo no servidor): os valores vêm de server_scripts/estatisticas.js pelo canal apoc_stats, pedidos de novo
// a cada EST_PEDIR ms enquanto a tela está aberta. Fechar (Esc ou E) fecha o inventário, como numa tela normal.
// Esquerda: um botão por categoria (pula a lista até ela). Direita: a lista com rolagem, uma linha por estatística:
// ícone [!] (explicação no tooltip), nome e valor. Valor verde = melhor que o valor base; vermelho = pior.
// Regras do Rhino no cliente: var nas funções, estado num objeto do topo, relógio com Date.now().
// LDLib: o TextTexture passa o texto por String.format, então % vira %% (estTxt).

const $EstGrupo = Java.loadClass('com.lowdragmc.lowdraglib.gui.widget.WidgetGroup')
const $EstLista = Java.loadClass('com.lowdragmc.lowdraglib.gui.widget.DraggableScrollableWidgetGroup')
const $EstWidget = Java.loadClass('com.lowdragmc.lowdraglib.gui.widget.Widget')
const $EstBotao = Java.loadClass('com.lowdragmc.lowdraglib.gui.widget.ButtonWidget')
const $EstTexto = Java.loadClass('com.lowdragmc.lowdraglib.gui.texture.TextTexture')
const $EstTipoTexto = Java.loadClass('com.lowdragmc.lowdraglib.gui.texture.TextTexture$TextType')
const $EstRet = Java.loadClass('com.lowdragmc.lowdraglib.gui.texture.ColorRectTexture')
const $EstImagem = Java.loadClass('com.lowdragmc.lowdraglib.gui.texture.ResourceTexture')
const $EstUI = Java.loadClass('com.lowdragmc.lowdraglib.gui.modular.ModularUI')
const $EstHolder = Java.loadClass('com.lowdragmc.lowdraglib.gui.modular.IUIHolder')
const $EstTela = Java.loadClass('com.lowdragmc.lowdraglib.gui.modular.ModularUIGuiContainer')
const $EstCRL = Java.loadClass('net.minecraft.resources.ResourceLocation')
const $EstInventario = Java.loadClass('net.minecraft.client.gui.screens.inventory.InventoryScreen')

const EST_PEDIR = 500        // ms entre os pedidos de valores
const EST_TIP_LARGURA = 190  // largura das linhas do tooltip, em pixels de GUI
const EST_COR = { nome: 0xFFE8DABE | 0, titulo: 0xFFFFC454 | 0, valor: 0xFFFFFFFF | 0, bom: 0xFF8FD468 | 0, ruim: 0xFFFF7A5C | 0,
  fraco: 0xFFA8927A | 0, zebra: 0x22FFC890 | 0, foco: 0x40F08222 | 0, regua: 0xFF86401C | 0, barra: 0xFF1A100C | 0, puxador: 0xFFC06024 | 0 }
const ESTC = { dados: null, pedido: 0, lista: null, inicio: [], total: 0, ret: {}, erro: false, mobSenses: null }

// a lista aponta para a tela, o jogador e o mundo: sem isto o mundo ficava na memória depois de sair dele
ClientEvents.loggedOut(event => {
  ESTC.lista = null
  ESTC.dados = null
})

function estcErro(onde, e) {
  if (ESTC.erro) return
  ESTC.erro = true
  console.error('Estatísticas: ' + onde + ': ' + e)
}

// ---------- desenho ----------
function estImg(arquivo, x, y, w, h, tw, th) {
  return new $EstImagem(new $EstCRL('kubejs:textures/gui/' + arquivo + '.png'), x / tw, y / th, w / tw, h / th)
}

function estIcone(x, y, w, h) { return estImg('estatisticas_icones', x, y, w, h, 128, 64) }

function estRet(g, x, y, w, h, cor) {
  if (!ESTC.ret[cor]) ESTC.ret[cor] = new $EstRet(cor)
  ESTC.ret[cor].draw(g, 0, 0, x, y, w, h)
}

// Texto que só refaz a textura quando muda
function estTexto(tipo) {
  var t = new $EstTexto('')
  t.setType(tipo)
  t.setDropShadow(true)
  return { t: t, atual: null }
}

function estTxt(o, texto, cor) {
  texto = global.TS(texto)
  if (o.atual !== texto) { o.atual = texto; o.t.updateText(String(texto).replace(/%/g, '%%')) }
  o.t.setColor(cor)
  return o.t
}

function estDentro(mx, my, x, y, w, h) { return mx >= x && my >= y && mx < x + w && my < y + h }

// widget que só desenha: setBackground recebe IGuiTexture, que aceita a função direto
function estDesenho(x, y, w, h, fn) {
  var wd = new $EstWidget(x, y, w, h)
  wd.setBackground(fn)
  return wd
}

// ---------- valores ----------
function estNumero(v) {
  if (Math.abs(v) >= 1000) return String(Math.round(v)).replace(/\B(?=(\d{3})+(?!\d))/g, ',')
  return String(Math.round(v * 100) / 100)
}

function estPorcento(v) { return String(Math.round(v * 10) / 10) + '%' }

function estFormata(tipo, v) { return tipo == 'p' || tipo == 'pi' || tipo == 'a' ? estPorcento(v) : estNumero(v) }

// Caution, Noise e Light: o painel do Mob Senses só existe com o Amuleto de Alerta, e aqui vale a mesma regra
function estMobSenses(id) {
  if (!(global.amuletoAlertaEquipado && global.amuletoAlertaEquipado(Client.player))) return null
  if (ESTC.mobSenses == null) ESTC.mobSenses = Java.loadClass('com.kasper.mobsenses.MobSenses')
  var hud = ESTC.mobSenses.hud()
  if (id == 'noise') return Number(hud.noisePercent())
  if (id == 'light') return Number(hud.lightPercent())
  return Number(hud.overallExposure(true, true, false))
}

// [texto, cor] do valor de uma estatística
function estValor(it) {
  var id = it[0], tipo = it[2], d = ESTC.dados
  if (tipo == 'a') {
    var a = estMobSenses(id)
    return a == null ? ['Needs charm', EST_COR.fraco] : [estPorcento(a), a >= 60 ? EST_COR.ruim : EST_COR.valor]
  }
  if (d == null) return ['...', EST_COR.fraco]
  var v = d[id]
  if (v === undefined) return ['-', EST_COR.fraco]
  var cor = EST_COR.valor
  if (d[id + '_b'] !== undefined) {
    var melhor = d[id + '_v'] > d[id + '_b']
    if (tipo == 'pi') melhor = !melhor
    cor = melhor ? EST_COR.bom : EST_COR.ruim
  } else if (id.indexOf('m_') == 0) {
    cor = v >= 99.5 ? EST_COR.valor : EST_COR.ruim
  } else if (v == 'No gun') cor = EST_COR.fraco
  return [typeof v == 'string' ? v : estFormata(tipo, v), cor]
}

// ---------- tooltip do [!] ----------
function estQuebra(texto) {
  texto = global.TS(texto)
  var linhas = [], atual = ''
  String(texto).split(' ').forEach(p => {
    var t = atual == '' ? p : atual + ' ' + p
    if (atual != '' && Number(Client.font.width(t)) > EST_TIP_LARGURA) { linhas.push(atual); atual = p } else atual = t
  })
  if (atual != '') linhas.push(atual)
  return linhas
}

function estDica(it) {
  var d = ESTC.dados, id = it[0]
  var l = ['§6' + it[1]]
  estQuebra(it[3]).forEach(x => l.push('§f' + x))
  if (d != null && d[id + '_b'] !== undefined) {
    var pct = it[5] >= 100 ? 'p' : 'n'
    var b = d[id + '_b'], dif = d[id + '_v'] - b
    l.push('§7Base: ' + estFormata(pct, b) + '  Bonus: ' + (dif > 0 ? '+' : '') + estFormata(pct, dif))
  }
  if (d != null && d[id + '_r'] !== undefined) l.push('§7Armor protection here: ' + estPorcento(d[id + '_r']))
  return l
}

function estPoeDica(wd, linhas) {
  var chave = linhas.join('\n')
  if (wd.chave === chave) return
  wd.chave = chave
  // a lista do próprio widget: setHoverTooltips(List) cai na sobrecarga de Component... e junta tudo numa linha
  var lista = wd.w.getTooltipTexts()
  lista.clear()
  linhas.forEach(t => lista.add(Text.of(global.TS(t))))
}

// ---------- montagem ----------
function estLinha(lista, it, y, i, G, info, infoH) {
  var w = G.listaW - G.barra
  var nome = estTexto($EstTipoTexto.LEFT)
  var valor = estTexto($EstTipoTexto.RIGHT)
  lista.addWidget(estDesenho(0, y, w, G.linha, (g, mx, my, x, py, pw, ph) => {
    try {
      if (i % 2 == 1) estRet(g, x, py, pw, ph, EST_COR.zebra)
      if (estDentro(mx, my, x, py, pw, ph)) estRet(g, x, py, pw, ph, EST_COR.foco)
      estTxt(nome, it[1], EST_COR.nome).draw(g, mx, my, x + 16, py + 1, 160, ph)
      var v = estValor(it)
      estTxt(valor, v[0], v[1]).draw(g, mx, my, x + 60, py + 1, pw - 64, ph)
    } catch (e) { estcErro('linha ' + it[0], e) }
  }))
  var dica = { w: null, chave: null }
  dica.w = estDesenho(3, y + 1, 10, 10, (g, mx, my, x, py, pw, ph) => {
    try {
      var h = estDentro(mx, my, x, py, pw, ph)
      ;(h ? infoH : info).draw(g, mx, my, x, py, pw, ph)
      if (h || dica.chave === null) estPoeDica(dica, estDica(it))
    } catch (e) { estcErro('dica ' + it[0], e) }
  })
  lista.addWidget(dica.w)
}

function estSecao(lista, nome, y, G) {
  var t = estTexto($EstTipoTexto.LEFT)
  lista.addWidget(estDesenho(0, y, G.listaW - G.barra, G.linha, (g, mx, my, x, py, pw, ph) => {
    estRet(g, x + 3, py + ph - 2, pw - 7, 1, EST_COR.regua)
    estTxt(t, nome, EST_COR.titulo).draw(g, mx, my, x + 4, py, pw - 8, ph)
  }))
}

// rolagem atual: a posição da primeira linha dentro da lista, com o sinal trocado
function estRolagem() { return -Number(ESTC.lista.widgets.get(0).getSelfPosition().y) }

function estCategoriaAtual(G) {
  var r = estRolagem()
  if (r >= ESTC.total - G.listaH) return ESTC.clicada === undefined ? ESTC.inicio.length - 1 : ESTC.clicada
  var c = 0
  for (var i = 0; i < ESTC.inicio.length; i++) if (ESTC.inicio[i] <= r + G.linha) c = i
  return c
}

function estNav(root, nome, i, G, tex) {
  var t = estTexto($EstTipoTexto.NORMAL)
  root.addWidget(new $EstBotao(G.navX, G.navY + G.navPasso * i, G.navW, G.navH, (g, mx, my, x, y, w, h) => {
    try {
      var sel = estCategoriaAtual(G) == i
      tex[sel ? 2 : estDentro(mx, my, x, y, w, h) ? 1 : 0].draw(g, mx, my, x, y, w, h)
      estTxt(t, nome, sel ? EST_COR.titulo : EST_COR.nome).draw(g, mx, my, x, y + 1, w, h)
    } catch (e) { estcErro('categoria ' + nome, e) }
  }, cd => {
    ESTC.clicada = i
    ESTC.lista.setScrollYOffset(Math.max(0, Math.min(ESTC.inicio[i], ESTC.total - G.listaH)))
  }))
}

function estPede() {
  var agora = Date.now()
  if (agora - ESTC.pedido < EST_PEDIR) return
  ESTC.pedido = agora
  Client.player.sendData(global.ESTATISTICAS.CANAL, {})
}

function estAbre() {
  var D = global.ESTATISTICAS, G = D.GUI
  ESTC.dados = null
  ESTC.pedido = 0
  ESTC.clicada = undefined
  ESTC.inicio = []
  var root = new $EstGrupo(0, 0, G.w, G.h)
  var fundo = estImg('estatisticas_fundo', 0, 0, G.w, G.h, G.w, G.h)
  var titulo = estTexto($EstTipoTexto.LEFT)
  var ajuda = [estTexto($EstTipoTexto.NORMAL), estTexto($EstTipoTexto.NORMAL), estTexto($EstTipoTexto.NORMAL)]
  root.addWidget(estDesenho(0, 0, G.w, G.h, (g, mx, my, x, y, w, h) => {
    try {
      estPede()
      fundo.draw(g, mx, my, x, y, w, h)
      estTxt(titulo, D.TITULO, EST_COR.titulo).draw(g, mx, my, x + 10, y + 6, 200, 10)
      ;['Hover the', 'icons for', 'details'].forEach((s, i) => {
        estTxt(ajuda[i], s, EST_COR.fraco).draw(g, mx, my, x + G.navX, y + G.h - 49 + 11 * i, G.navW, 10)
      })
    } catch (e) { estcErro('fundo', e) }
  }))

  var lista = new $EstLista(G.listaX, G.listaY, G.listaW, G.listaH)
  lista.setYScrollBarWidth(G.barra)
  lista.setYBarStyle(new $EstRet(EST_COR.barra), new $EstRet(EST_COR.puxador))
  ESTC.lista = lista
  var info = estIcone(20, 0, 10, 10), infoH = estIcone(20, 10, 10, 10)
  var y = 0
  D.GRUPOS.forEach(gr => {
    ESTC.inicio.push(y)
    estSecao(lista, gr.nome, y, G)
    y += G.linha
    gr.itens.forEach((it, i) => { estLinha(lista, it, y, i, G, info, infoH); y += G.linha })
  })
  ESTC.total = y
  root.addWidget(lista)

  var nav = [estIcone(48, 0, G.navW, G.navH), estIcone(48, 14, G.navW, G.navH), estIcone(48, 28, G.navW, G.navH)]
  D.GRUPOS.forEach((gr, i) => estNav(root, gr.nome, i, G, nav))

  var volta = estIcone(30, 0, 11, 11), voltaH = estIcone(30, 11, 11, 11)
  var bv = new $EstBotao(G.voltarX, G.voltarY, 11, 11, (g, mx, my, x, py, w, h) => {
    ;(estDentro(mx, my, x, py, w, h) ? voltaH : volta).draw(g, mx, my, x, py, w, h)
  }, cd => { Client.setScreen(new $EstInventario(Client.player)) })
  bv.getTooltipTexts().add(Text.of(Text.translate('apocalypse.estadisticas.back_to_inventory')))
  root.addWidget(bv)

  root.setClientSideWidget()
  var ui = new $EstUI(root, $EstHolder.EMPTY, Client.player)
  ui.initWidgets()
  Client.setScreen(new $EstTela(ui, Client.player.containerMenu.containerId))
}

global.estatAbrir = function () {
  try { estAbre() } catch (e) { console.error('Estatísticas: a tela não abriu: ' + e) }
}

NetworkEvents.dataReceived(global.ESTATISTICAS.CANAL, event => {
  try {
    var t = event.data, d = {}
    var k = t.getAllKeys().iterator()
    while (k.hasNext()) {
      var id = String(k.next())
      d[id] = t.contains(id, 8) ? String(t.getString(id)) : Number(t.getDouble(id))
    }
    ESTC.dados = d
  } catch (e) { estcErro('resposta do servidor', e) }
})
