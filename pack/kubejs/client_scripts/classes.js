// Apocalypse Survival - Classes do jogador (26.12.7.0): telas.
//   Escolha (só do cliente, LDLib): classe -> extras -> resumo. Abre na primeira entrada no mundo, para quem ainda não
//   tem classe, e com o Retraining Manual. O servidor confere tudo de novo (server_scripts/classes.js).
//   Atributos: o contêiner é montado em startup_scripts/classes_tela.js; aqui ficam o fundo, os textos e a lista de extras.
// Regras do Rhino no cliente: var nas funções, estado num objeto do topo, relógio com Date.now().
// Texto: o TextTexture passa por String.format, então % vira %% (ccTxt).

const $CcGrupo = Java.loadClass('com.lowdragmc.lowdraglib.gui.widget.WidgetGroup')
const $CcLista = Java.loadClass('com.lowdragmc.lowdraglib.gui.widget.DraggableScrollableWidgetGroup')
const $CcWidget = Java.loadClass('com.lowdragmc.lowdraglib.gui.widget.Widget')
const $CcBotao = Java.loadClass('com.lowdragmc.lowdraglib.gui.widget.ButtonWidget')
const $CcEspaco = Java.loadClass('com.lowdragmc.lowdraglib.gui.widget.SlotWidget')
const $CcTexto = Java.loadClass('com.lowdragmc.lowdraglib.gui.texture.TextTexture')
const $CcTipo = Java.loadClass('com.lowdragmc.lowdraglib.gui.texture.TextTexture$TextType')
const $CcRet = Java.loadClass('com.lowdragmc.lowdraglib.gui.texture.ColorRectTexture')
const $CcImagem = Java.loadClass('com.lowdragmc.lowdraglib.gui.texture.ResourceTexture')
const $CcUI = Java.loadClass('com.lowdragmc.lowdraglib.gui.modular.ModularUI')
const $CcHolder = Java.loadClass('com.lowdragmc.lowdraglib.gui.modular.IUIHolder')
const $CcTela = Java.loadClass('com.lowdragmc.lowdraglib.gui.modular.ModularUIGuiContainer')
const $CcRL = Java.loadClass('net.minecraft.resources.ResourceLocation')
const $CcInventario = Java.loadClass('net.minecraft.client.gui.screens.inventory.InventoryScreen')
const $CcPausa = Java.loadClass('net.minecraft.client.gui.screens.PauseScreen')

const CC_DICA = 180            // largura das linhas do tooltip, em pixels de GUI
const CC_CONFIRMA = 3000       // ms para o segundo clique ao gastar um ponto
const CC_COR = { texto: 0xFFE8DABE | 0, titulo: 0xFFFFC454 | 0, branco: 0xFFFFFFFF | 0, bom: 0xFF8FD468 | 0, ruim: 0xFFFF7A5C | 0,
  fraco: 0xFFA8927A | 0, apagado: 0xFF6E5E52 | 0, regua: 0xFF86401C | 0, zebra: 0x18FFC890 | 0, foco: 0x40F08222 | 0,
  trilho: 0xFF120B08 | 0, barra: 0xFFF08222 | 0, cheio: 0xFF8FD468 | 0, puxador: 0xFFC06024 | 0, espaco: 0xFF120C0A | 0, borda: 0xFF684228 | 0 }
// posições na folha classes_icones.png (scripts/gen_classes_art.py): x, y, largura, altura, um estado embaixo do outro
const CC_PLACA = { nav: [0, 0, 100, 34], carta: [100, 0, 98, 34], acao: [198, 0, 90, 16], comprar: [288, 0, 158, 16], dep: [198, 64, 58, 14],
  tir: [256, 64, 62, 14], enc: [318, 64, 36, 14], mais: [466, 0, 11, 11], volta: [477, 0, 11, 11] }
const CC = { erro: {}, img: {}, txt: {}, nTxt: 0, ret: {}, itens: {},
  pendente: false, aberta: false, onibus: false, modo: 'novo', passo: 1, classe: '', extras: [], aviso: '', esperando: 0, gastar: null, tela: null }

function ccErro(onde, e) {
  if (CC.erro[onde]) return
  CC.erro[onde] = true
  console.error('Classes: ' + onde + ': ' + e)
}

// ---------- desenho ----------
function ccArquivo(nome) {
  if (!CC.img[nome]) CC.img[nome] = new $CcImagem(new $CcRL('kubejs:textures/gui/' + nome + '.png'), 0, 0, 1, 1)
  return CC.img[nome]
}

function ccIcone(x, y, w, h) {
  var k = x + ',' + y + ',' + w
  if (!CC.img[k]) CC.img[k] = new $CcImagem(new $CcRL('kubejs:textures/gui/classes_icones.png'), x / 512, y / 256, w / 512, h / 256)
  return CC.img[k]
}

function ccPlaca(g, nome, estado, x, y) {
  var p = CC_PLACA[nome]
  ccIcone(p[0], p[1] + p[3] * estado, p[2], p[3]).draw(g, 0, 0, x, y, p[2], p[3])
}

function ccBrasao(g, i, aceso, x, y) { ccIcone(24 * i, aceso ? 164 : 140, 24, 24).draw(g, 0, 0, x, y, 24, 24) }
function ccSelo(g, i, estado, x, y) { ccIcone(14 * i, 190 + 14 * estado, 14, 14).draw(g, 0, 0, x, y, 14, 14) }
function ccPonto(g, cheio, x, y) { ccIcone(cheio ? 354 : 363, 64, 7, 7).draw(g, 0, 0, x, y, 7, 7) }

function ccRet(g, x, y, w, h, cor) {
  if (!CC.ret[cor]) CC.ret[cor] = new $CcRet(cor)
  if (w > 0 && h > 0) CC.ret[cor].draw(g, 0, 0, x, y, w, h)
}

// tipo: LEFT, RIGHT ou NORMAL (centro). larg: quebra em linhas dessa largura
function ccTxt(g, texto, x, y, w, h, cor, tipo, larg) {
  texto = global.TS(texto)
  var k = (tipo || 'LEFT') + (larg || 0) + '|' + texto
  var t = CC.txt[k]
  if (!t) {
    if (CC.nTxt > 400) { CC.txt = {}; CC.nTxt = 0 }
    CC.nTxt++
    t = CC.txt[k] = new $CcTexto(String(texto).replace(/%/g, '%%'))
    t.setType($CcTipo[tipo || 'LEFT'])
    t.setDropShadow(true)
    if (larg) t.setWidth(larg)
  }
  t.setColor(cor)
  t.draw(g, 0, 0, x, y, w, h)
}

function ccDentro(mx, my, x, y, w, h) { return mx >= x && my >= y && mx < x + w && my < y + h }

function ccDesenho(x, y, w, h, fn) {
  var wd = new $CcWidget(x, y, w, h)
  wd.setBackground((g, mx, my, px, py, pw, ph) => { try { fn(g, mx, my, px, py, pw, ph) } catch (e) { ccErro('desenho', e) } })
  return wd
}

function ccBotao(x, y, w, h, desenha, clica) {
  return new $CcBotao(x, y, w, h, (g, mx, my, px, py, pw, ph) => {
    try { desenha(g, ccDentro(mx, my, px, py, pw, ph), px, py, pw, ph) } catch (e) { ccErro('botão', e) }
  }, cd => { try { clica(cd) } catch (e) { ccErro('clique', e) } })
}

// botão de ação com texto; ligado() diz se pode clicar
function ccAcao(x, y, placa, texto, ligado, clica) {
  var p = CC_PLACA[placa]
  return ccBotao(x, y, p[2], p[3], (g, sobre, px, py, pw, ph) => {
    var l = ligado()
    ccPlaca(g, placa, l ? (sobre ? 1 : 0) : 3, px, py)
    ccTxt(g, typeof texto == 'function' ? texto() : texto, px, py + 1, pw, ph, l ? (sobre ? CC_COR.titulo : CC_COR.texto) : CC_COR.apagado, 'NORMAL')
  }, cd => { if (ligado()) clica(cd) })
}

function ccQuebra(texto) {
  texto = global.TS(texto)
  var linhas = [], atual = ''
  String(texto).split(' ').forEach(p => {
    var t = atual == '' ? p : atual + ' ' + p
    if (atual != '' && Number(Client.font.width(t)) > CC_DICA) { linhas.push(atual); atual = p } else atual = t
  })
  if (atual != '') linhas.push(atual)
  return linhas
}

// preenche a lista do próprio widget (setHoverTooltips cai na sobrecarga errada pelo Rhino)
function ccDica(wd, linhas) {
  var chave = linhas.join('\n')
  if (wd.ccChave === chave) return
  var l = wd.w.getTooltipTexts()
  l.clear()
  linhas.forEach(t => l.add(Text.of(global.TS(t))))
  wd.ccChave = chave
}

function ccPoeDica(w, linhas) { ccDica({ w: w }, linhas); return w }

function ccItem(k) {
  var chave = k[0] + '|' + k[1]
  if (!CC.itens[chave]) CC.itens[chave] = k.length > 2 ? Item.of(k[0], k[1]).withNBT(k[2]) : Item.of(k[0], k[1])
  return CC.itens[chave]
}

function ccDesenhaItem(g, k, x, y) {
  var s = ccItem(k)
  g.renderItem(s, x, y)
  g.renderItemDecorations(Client.font, s, x, y)
}

function ccPontosTexto(n) { return n + (n == 1 ? ' point' : ' points') }

function ccDicaExtra(x, mais) {
  var l = ['§6' + x.nome]
  ccQuebra(x.texto).forEach(t => l.push('§f' + t))
  l.push('§7Cost: ' + ccPontosTexto(x.custo))
  if (mais) l.push(mais)
  return l
}

// ---------- estado ----------
function ccClasse() { return global.CLASSES.classe(CC.classe) }
function ccIndice(id) { return global.CLASSES.CLASSES.findIndex(c => c.id == id) }
function ccTotal() { return global.CLASSES.PONTOS + global.CLS_CLI.comprados }
function ccSobra() { return ccTotal() - global.CLASSES.custo(CC.extras) }
function ccLivres() { return ccTotal() - global.CLASSES.custo(global.CLS_CLI.extras) }

// ---------- escolha: molduras comuns ----------
function ccRaiz(fundo, titulo) {
  var G = global.CLASSES_GUI
  var root = new $CcGrupo(0, 0, G.w, G.h)
  root.addWidget(ccDesenho(0, 0, G.w, G.h, (g, mx, my, x, y, w, h) => {
    ccArquivo(fundo).draw(g, mx, my, x, y, w, h)
    ccTxt(g, titulo, x + 10, y + 6, 200, 10, CC_COR.titulo)
    ccTxt(g, 'Step ' + CC.passo + ' of 3', x + w - 110, y + 6, 100, 10, CC_COR.fraco, 'RIGHT')
  }))
  return root
}

function ccTitulo(novo) { return CC.modo == 'troca' ? 'Retraining: ' + novo : novo }

function ccVai(passo) {
  CC.passo = passo
  CC.aviso = ''
  ccAbreEscolha()
}

// itens iniciais, com o nome ao passar o mouse
function ccLinhaItens(root, c, x, y) {
  c.kit.forEach((k, i) => {
    var px = x + 20 * i
    var w = ccDesenho(px, y, 18, 18, (g, mx, my, a, b, pw, ph) => {
      ccRet(g, a, b, 18, 18, CC_COR.borda)
      ccRet(g, a + 1, b + 1, 16, 16, CC_COR.espaco)
      ccDesenhaItem(g, k, a + 1, b + 1)
    })
    ccPoeDica(w, ['§f' + String(ccItem(k).getHoverName().getString()) + (k[1] > 1 ? ' §7x' + k[1] : '')])
    root.addWidget(w)
  })
}

// ---------- passo 1: classe ----------
function ccPasso1() {
  var root = ccRaiz('classes_fundo_1', ccTitulo('Choose your class'))
  global.CLASSES.CLASSES.forEach((c, i) => {
    root.addWidget(ccBotao(9, 22 + 36 * i, 100, 34, (g, sobre, x, y, w, h) => {
      var eu = CC.classe == c.id
      ccPlaca(g, 'nav', eu ? 2 : sobre ? 1 : 0, x, y)
      ccBrasao(g, i, eu || sobre, x + 5, y + 5)
      ccTxt(g, c.nome, x + 33, y + 1, 66, h, eu ? CC_COR.titulo : CC_COR.texto)
    }, cd => { CC.classe = c.id; ccAbreEscolha() }))
  })
  var c = ccClasse()
  root.addWidget(ccDesenho(114, 21, 196, 180, (g, mx, my, x, y, w, h) => {
    if (c == null) {
      ccTxt(g, 'Pick a class to see what it does. The bonuses are permanent and survive death.', x + 12, y, w - 24, h, CC_COR.fraco, 'NORMAL', w - 24)
      return
    }
    ccBrasao(g, ccIndice(c.id), true, x + 8, y + 7)
    ccTxt(g, c.nome, x + 38, y + 9, 150, 10, CC_COR.titulo)
    ccTxt(g, c.papel, x + 38, y + 20, 156, 10, CC_COR.fraco)
    ccRet(g, x + 8, y + 36, w - 16, 1, CC_COR.regua)
    ccTxt(g, 'Class bonuses', x + 8, y + 42, 180, 10, CC_COR.titulo)
    c.bonus.forEach((b, i) => {
      ccPonto(g, true, x + 9, y + 57 + 13 * i)
      ccTxt(g, b, x + 21, y + 55 + 13 * i, 170, 11, CC_COR.texto)
    })
    ccRet(g, x + 8, y + 99, w - 16, 1, CC_COR.regua)
    ccTxt(g, CC.modo == 'troca' ? 'Retraining gives no items' : 'Starter items', x + 8, y + 105, 180, 10, CC_COR.titulo)
    ccTxt(g, CC.modo == 'troca' ? 'All your points come back, bought ones too. You can keep your class and change only the extras.' :
      'You only get these items once. The bonuses are permanent.', x + 8, y + (CC.modo == 'troca' ? 120 : 146), 180, CC.modo == 'troca' ? 40 : 24, CC_COR.fraco, 'LEFT', 180)
  }))
  if (c != null && CC.modo != 'troca') ccLinhaItens(root, c, 122, 140)
  root.addWidget(ccAcao(220, 205, 'acao', 'Next: Extras', () => CC.classe != '', () => ccVai(2)))
  return root
}

// ---------- passo 2: extras ----------
function ccAlterna(id) {
  var i = CC.extras.indexOf(id)
  if (i >= 0) CC.extras.splice(i, 1)
  else if (global.CLASSES.extra(id).custo <= ccSobra()) CC.extras.push(id)
}

function ccContador(g, x, y, w) {
  var s = ccSobra(), t = ccTotal()
  ccTxt(g, 'Points left: ' + s + ' of ' + t, x, y, w, 16, s > 0 ? CC_COR.titulo : CC_COR.bom)
}

function ccPasso2() {
  var root = ccRaiz('classes_fundo_2', ccTitulo('Choose your extras'))
  global.CLASSES.EXTRAS.forEach((e, i) => {
    var w = ccBotao(10 + 100 * (i % 3), 22 + 36 * Math.floor(i / 3), 98, 34, (g, sobre, x, y, pw, ph) => {
      var eu = CC.extras.indexOf(e.id) >= 0
      var pode = eu || e.custo <= ccSobra()
      ccPlaca(g, 'carta', eu ? 2 : !pode ? 3 : sobre ? 1 : 0, x, y)
      ccSelo(g, i, eu ? 1 : pode ? 0 : 2, x + 4, y + 16)
      ccTxt(g, e.nome, x + 5, y + 4, 92, 10, eu ? CC_COR.titulo : pode ? CC_COR.texto : CC_COR.apagado)
      ccTxt(g, eu ? 'Picked' : ccPontosTexto(e.custo), x + 22, y + 18, 56, 10, eu ? CC_COR.bom : pode ? CC_COR.fraco : CC_COR.apagado)
      for (var k = 0; k < e.custo; k++) ccPonto(g, pode, x + 86 - 8 * k, y + 20)
    }, cd => ccAlterna(e.id))
    root.addWidget(ccPoeDica(w, ccDicaExtra(e)))
  })
  root.addWidget(ccDesenho(10, 205, 110, 16, (g, mx, my, x, y, w, h) => ccContador(g, x, y, w)))
  root.addWidget(ccAcao(128, 205, 'acao', 'Back', () => !CC.onibus, () => ccVai(1)))
  root.addWidget(ccAcao(220, 205, 'acao', 'Next: Review', () => CC.modo == 'troca' || ccSobra() == 0, () => ccVai(3)))
  return root
}

// ---------- passo 3: resumo ----------
function ccPasso3() {
  var c = ccClasse()
  var root = ccRaiz('classes_fundo_2', ccTitulo('Review'))
  root.addWidget(ccDesenho(9, 21, 301, 180, (g, mx, my, x, y, w, h) => {
    ccBrasao(g, ccIndice(c.id), true, x + 8, y + 7)
    ccTxt(g, c.nome, x + 38, y + 14, 100, 10, CC_COR.titulo)
    c.bonus.forEach((b, i) => ccTxt(g, b, x + 8, y + 38 + 12 * i, 150, 10, CC_COR.texto))
    ccRet(g, x + 150, y + 8, 1, 116, CC_COR.regua)
    ccTxt(g, 'Extras', x + 158, y + 6, 130, 10, CC_COR.titulo)
    var duas = CC.extras.length > 8
    if (CC.extras.length == 0) ccTxt(g, 'None', x + 158, y + 20, 100, 10, CC_COR.fraco)
    CC.extras.forEach((id, i) => {
      var px = x + 156 + (duas ? 18 * (i % 8) : 0), py = y + 18 + (duas ? 18 * Math.floor(i / 8) : 15 * i)
      ccSelo(g, global.CLASSES.EXTRAS.findIndex(e => e.id == id), 1, px, py)
      if (!duas) ccTxt(g, global.CLASSES.extra(id).nome, px + 18, py, 120, 14, CC_COR.texto)
    })
    ccRet(g, x + 8, y + 128, w - 16, 1, CC_COR.regua)
    var nota = CC.modo == 'troca' ? 'Uses 1 Retraining Manual. You can retrain again after 3 in-game days.' : 'To change later you need a Retraining Manual.'
    ccTxt(g, CC.aviso != '' ? CC.aviso : nota, x + 8, y + (CC.modo == 'troca' ? 134 : 162), w - 16, CC.modo == 'troca' ? 40 : 14, CC.aviso != '' ? CC_COR.ruim : CC_COR.fraco, 'LEFT', w - 16)
    if (CC.modo != 'troca') ccTxt(g, 'Starter items', x + 8, y + 134, 120, 22, CC_COR.titulo)
  }))
  if (CC.modo != 'troca') ccLinhaItens(root, c, 118, 157)
  root.addWidget(ccDesenho(10, 205, 110, 16, (g, mx, my, x, y, w, h) => ccContador(g, x, y, w)))
  root.addWidget(ccAcao(128, 205, 'acao', 'Back', () => true, () => ccVai(2)))
  root.addWidget(ccAcao(220, 205, 'acao', 'Confirm', () => Date.now() - CC.esperando > 1500 && (CC.modo == 'troca' || ccSobra() == 0), () => {
    CC.esperando = Date.now()
    Client.player.sendData(global.CLASSES.CANAL, { a: 'escolher', modo: CC.modo, classe: CC.classe, extras: CC.extras.join(',') })
  }))
  return root
}

function ccAbreEscolha() {
  try {
    var root = CC.passo == 1 ? ccPasso1() : CC.passo == 2 ? ccPasso2() : ccPasso3()
    root.setClientSideWidget()
    var ui = new $CcUI(root, $CcHolder.EMPTY, Client.player)
    ui.initWidgets()
    CC.tela = new $CcTela(ui, Client.player.containerMenu.containerId)
    CC.aberta = true
    Client.setScreen(CC.tela)
  } catch (e) { ccErro('a tela de escolha não abriu', e) }
}

// persona: a classe que já foi escolhida no ônibus; então abre direto nos extras
function ccInicia(modo, persona) {
  CC.modo = modo
  CC.onibus = persona != ''
  CC.passo = CC.onibus ? 2 : 1
  CC.aviso = ''
  CC.esperando = 0
  CC.classe = modo == 'troca' ? global.CLS_CLI.classe : persona
  CC.extras = modo == 'troca' ? global.CLS_CLI.extras.slice() : []
  ccAbreEscolha()
}

function ccFecha() {
  CC.pendente = false
  CC.aberta = false
  if (Client.screen != null && CC.tela != null && Client.screen == CC.tela) Client.setScreen(null)
  CC.tela = null
}

// Enquanto a escolha é obrigatória, a tela volta sempre. Esc abre o menu de pausa (para poder sair do mundo) e a
// escolha volta quando ele fecha.
ClientEvents.tick(event => {
  if (!CC.pendente || Client.player == null || Client.screen != null) return
  try {
    if (CC.aberta && Date.now() - global.CLS_ESC < 500) {
      CC.aberta = false
      Client.setScreen(new $CcPausa(true))
    } else ccAbreEscolha()
  } catch (e) { ccErro('volta da escolha', e) }
})

ClientEvents.loggedIn(event => {
  CC.pendente = false
  CC.aberta = false
  CC.tela = null
  Client.player.sendData(global.CLASSES.CANAL, { a: 'pronto' })
})
ClientEvents.loggedOut(event => { CC.pendente = false; CC.aberta = false; CC.tela = null })

NetworkEvents.dataReceived(global.CLASSES.CANAL, event => {
  try {
    var d = event.data, a = String(d.getString('a')), s = global.CLS_CLI
    s.classe = String(d.getString('classe'))
    s.extras = String(d.getString('extras')).split(',').filter(x => x != '')
    s.comprados = Number(d.getInt('comprados'))
    if (d.contains('dep_xp')) {
      s.dep_xp = Number(d.getInt('dep_xp'))
      s.xp = Number(d.getInt('xp'))
      s.nivel = Number(d.getInt('nivel'))
      s.n = [Number(d.getInt('n0')), Number(d.getInt('n1')), Number(d.getInt('n2'))]
    }
    if (a == 'escolher') {
      var modo = String(d.getString('modo'))
      if (modo == 'novo') {
        if (CC.pendente && (CC.onibus || String(d.getString('persona')) == '')) return   // o servidor repete o aviso enquanto espera
        CC.pendente = true
      }
      ccInicia(modo, modo == 'novo' ? String(d.getString('persona')) : '')
    } else if (a == 'feito') ccFecha()
    else if (a == 'erro') { CC.aviso = String(d.getString('texto')); CC.esperando = 0 }
    else if (s.classe != '') CC.pendente = false
  } catch (e) { ccErro('resposta do servidor', e) }
})

// ---------- tela de atributos ----------
global.clsPedeAtributos = () => { Client.player.sendData(global.CLASSES.CANAL, { a: 'atributos' }) }

function ccNum(v) { return String(Math.round(v)).replace(/\B(?=(\d{3})+(?!\d))/g, ',') }
function ccPrecoAtual() { return global.CLS_CLI.comprados >= global.CLASSES.maxCompras ? null : global.CLASSES.preco(global.CLS_CLI.comprados + 1) }
function ccProntoXp() { var p = ccPrecoAtual(); return p != null && global.CLS_CLI.dep_xp >= p.xp }
function ccPronto() {
  var p = ccPrecoAtual()
  return ccProntoXp() && p.itens.every((n, i) => global.CLS_CLI.n[i] >= n)
}

// mesma fórmula do servidor, só para mostrar "level"
function ccNivelDe(pontos) {
  var n = 0, t = 0
  while (n < 500) {
    var c = n >= 30 ? 112 + (n - 30) * 9 : n >= 15 ? 37 + (n - 15) * 5 : 7 + n * 2
    if (t + c > pontos) break
    t += c
    n++
  }
  return n
}

const CC_BOTOES = {
  dep: ['Deposit', () => ccPrecoAtual() != null && !ccProntoXp() && global.CLS_CLI.xp > 0,
    ['§6Deposit experience', '§fClick: 1 level', '§fShift + click: 10 levels', '§fCtrl + click: everything', '§7It never takes more than the price.']],
  tir: ['Withdraw', () => global.CLS_CLI.dep_xp > 0,
    ['§6Withdraw experience', '§fClick: 1 level', '§fShift + click: 10 levels', '§fCtrl + click: everything', '§7No fee: you get back exactly what you put in.']],
  enc: ['Fill', () => ccPrecoAtual() != null && !ccPronto(),
    ['§6Fill what is missing', '§fTakes only the experience and items still', '§fmissing from what you are carrying.']],
  comprar: ['Buy point', () => ccPronto(),
    ['§6Buy 1 attribute point', '§fNeeds the full price in the deposit.', '§7Bought points are never lost, not even on death.']]
}

function ccGastaPonto(e) {
  if (e.custo > ccLivres()) return
  if (CC.gastar != null && CC.gastar.id == e.id && Date.now() - CC.gastar.quando < CC_CONFIRMA) {
    CC.gastar = null
    Client.player.sendData(global.CLASSES.CANAL, { a: 'gastar', extra: e.id })
  } else CC.gastar = { id: e.id, quando: Date.now() }
}

// Só linhas inteiras: a roda do LDLib anda 13 pixels, a altura de uma linha, e a janela mede 8 linhas. Arrastar a barra
// anda pixel a pixel, então o fundo da lista (desenhado antes das linhas) soma o que foi arrastado e encaixa na linha.
function ccListaExtras() {
  var L = 131, H = 13, N = 8
  var lista = new $CcLista(12, 106, L, H * N)
  var rola = { y: 0, linha: 0, fim: H * Math.max(0, global.CLASSES.EXTRAS.length - N) }
  lista.setBackground((g, mx, my, x, y, w, h) => {
    try {
      var agora = Number(lista.getScrollYOffset())
      if (agora == rola.linha) return
      rola.y = Math.max(0, Math.min(rola.fim, rola.y + agora - rola.linha))
      rola.linha = H * Math.round(rola.y / H)
      lista.setScrollYOffset(rola.linha)
    } catch (e) { ccErro('rolagem dos extras', e) }
  })
  lista.setYScrollBarWidth(4)
  lista.setYBarStyle(new $CcRet(CC_COR.trilho), new $CcRet(CC_COR.puxador))
  global.CLASSES.EXTRAS.forEach((e, i) => {
    var dica = { w: null }
    dica.w = ccDesenho(0, H * i, L - 5, H, (g, mx, my, x, y, w, h) => {
      var tem = global.CLS_CLI.extras.indexOf(e.id) >= 0
      var pode = !tem && e.custo <= ccLivres()
      var perto = CC.gastar != null && CC.gastar.id == e.id && Date.now() - CC.gastar.quando < CC_CONFIRMA
      if (i % 2 == 1) ccRet(g, x, y, w, h, CC_COR.zebra)
      if (ccDentro(mx, my, x, y, w, h)) ccRet(g, x, y, w, h, CC_COR.foco)
      ccSelo(g, i, tem ? 1 : pode ? 0 : 2, x + 1, y)
      ccTxt(g, perto ? 'Click again' : e.nome, x + 18, y + 1, 96, h, perto ? CC_COR.bom : tem ? CC_COR.titulo : pode ? CC_COR.texto : CC_COR.apagado)
      ccDica(dica, ccDicaExtra(e, tem ? '§aYou have this extra.' : pode ? '§eClick + twice to spend ' + ccPontosTexto(e.custo) + '.' : '§8Not enough free points.'))
    })
    lista.addWidget(dica.w)
    lista.addWidget(ccBotao(L - 17, H * i + 1, 11, 11, (g, sobre, x, y, w, h) => {
      var tem = global.CLS_CLI.extras.indexOf(e.id) >= 0
      ccPlaca(g, 'mais', tem ? 2 : e.custo > ccLivres() ? 3 : sobre ? 1 : 0, x, y)
    }, cd => { if (global.CLS_CLI.extras.indexOf(e.id) < 0) ccGastaPonto(e) }))
  })
  return lista
}

// chamado por global.clsMonta, depois dos widgets que existem nos dois lados
global.clsTelaDecora = (root, ref) => {
  var G = global.CLASSES_GUI
  CC.gastar = null
  // os espaços já estão desenhados no fundo: tira o quadrado cinza padrão do LDLib
  root.widgets.forEach(w => { if (w instanceof $CcEspaco) w.setBackgroundTexture(null) })
  root.setBackground((g, mx, my, x, y, w, h) => {
    try { ccFundoAtributos(g, mx, my, x, y, w, h) } catch (e) { ccErro('tela de atributos', e) }
  })
  Object.keys(CC_BOTOES).forEach(id => {
    var b = CC_BOTOES[id]
    ref.botoes[id].setBackground((g, mx, my, x, y, w, h) => {
      try {
        var l = b[1](), sobre = ccDentro(mx, my, x, y, w, h)
        ccPlaca(g, id, l ? (sobre ? 1 : 0) : 3, x, y)
        ccTxt(g, b[0], x, y + 1, w, h, l ? (sobre || id == 'comprar' ? CC_COR.titulo : CC_COR.texto) : CC_COR.apagado, 'NORMAL')
      } catch (e) { ccErro('botão ' + id, e) }
    })
    ccPoeDica(ref.botoes[id], b[2])
  })
  root.addWidget(ccListaExtras().setClientSideWidget())
  // dica da barra de XP
  var dica = { w: null }
  dica.w = ccDesenho(152, 34, 158, 19, (g, mx, my, x, y, w, h) => {
    var p = ccPrecoAtual(), s = global.CLS_CLI
    ccDica(dica, p == null ? [] : ['§6Experience', '§fIn the deposit: ' + ccNum(s.dep_xp) + ' §7(level ' + ccNivelDe(s.dep_xp) + ')',
      '§fPrice: ' + ccNum(p.xp) + ' §7(level ' + ccNivelDe(p.xp) + ')', '§fYou have: ' + ccNum(s.xp) + ' §7(level ' + s.nivel + ')'])
  })
  dica.w.setClientSideWidget()
  root.addWidget(dica.w)
  global.CLASSES.PRECO_ITENS.forEach((it, i) => {
    var d = { w: null }
    d.w = ccDesenho(G.dep[i][0] - 14, G.dep[i][1] + 19, 46, 10, (g, mx, my, x, y, w, h) => {
      var p = ccPrecoAtual(), n = p == null ? 0 : p.itens[i], t = global.CLS_CLI.n[i]
      ccTxt(g, n == 0 ? '-' : t + ' / ' + n, x, y, w, h, n == 0 ? CC_COR.apagado : t >= n ? CC_COR.bom : CC_COR.texto, 'NORMAL')
      ccDica(d, ['§6' + it[1], n == 0 ? '§7Not part of this price.' : '§fNeeded: ' + n])
    })
    d.w.setClientSideWidget()
    root.addWidget(d.w)
  })
  var volta = ccBotao(300, 5, 11, 11, (g, sobre, x, y, w, h) => ccPlaca(g, 'volta', sobre ? 1 : 0, x, y), cd => {
    Client.screen.onClose()   // fecha também no servidor, que devolve o depósito
    Client.setScreen(new $CcInventario(Client.player))
  })
  ccPoeDica(volta, ['§fBack to inventory'])
  volta.setClientSideWidget()
  root.addWidget(volta)
}

function ccFundoAtributos(g, mx, my, x, y, w, h) {
  var s = global.CLS_CLI, G = global.CLASSES_GUI, p = ccPrecoAtual()
  var c = global.CLASSES.classe(s.classe)
  ccArquivo('atributos_fundo').draw(g, mx, my, x, y, w, h)
  ccTxt(g, 'Class and Attributes', x + 10, y + 6, 200, 10, CC_COR.titulo)
  if (c != null) {
    ccBrasao(g, ccIndice(c.id), true, x + 13, y + 24)
    ccTxt(g, c.nome, x + 42, y + 31, 100, 10, CC_COR.titulo)
    c.bonus.forEach((b, i) => ccTxt(g, b, x + 13, y + 51 + 11 * i, 130, 10, CC_COR.texto))
  }
  ccRet(g, x + 13, y + 87, 129, 1, CC_COR.regua)
  ccTxt(g, 'Extras', x + 13, y + 91, 60, 10, CC_COR.titulo)
  var livres = ccLivres()
  ccTxt(g, livres + ' free', x + 60, y + 91, 80, 10, livres > 0 ? CC_COR.bom : CC_COR.fraco, 'RIGHT')

  if (p == null) {
    ccTxt(g, 'You bought every point.', x + 154, y + 24, 154, 10, CC_COR.bom)
  } else {
    ccTxt(g, 'Next point: #' + (s.comprados + 1), x + 154, y + 24, 154, 10, CC_COR.titulo)
    ccTxt(g, 'XP', x + 154, y + 35, 30, 10, CC_COR.fraco)
    ccTxt(g, ccNum(s.dep_xp) + ' / ' + ccNum(p.xp), x + 170, y + 35, 138, 10, ccProntoXp() ? CC_COR.bom : CC_COR.texto, 'RIGHT')
    ccRet(g, x + 153, y + 46, 156, 6, CC_COR.borda)
    ccRet(g, x + 154, y + 47, 154, 4, CC_COR.trilho)
    ccRet(g, x + 154, y + 47, Math.round(154 * Math.min(1, s.dep_xp / p.xp)), 4, ccProntoXp() ? CC_COR.cheio : CC_COR.barra)
  }
  ccTxt(g, 'You: ' + ccNum(s.xp) + ' XP, level ' + s.nivel, x + 154, y + 105, 156, 10, CC_COR.fraco)
  // item pedido, apagado, enquanto o espaço está vazio
  global.CLASSES.PRECO_ITENS.forEach((it, i) => {
    if (p == null || p.itens[i] == 0) { ccRet(g, x + G.dep[i][0] + 1, y + G.dep[i][1] + 1, 16, 16, 0x99000000 | 0); return }
    if (s.n[i] > 0) return
    g.renderItem(ccItem([it[0], 1]), x + G.dep[i][0] + 1, y + G.dep[i][1] + 1)
    ccVeu(g, x + G.dep[i][0] + 1, y + G.dep[i][1] + 1)
  })
}

// véu escuro por cima do item fantasma (os itens são desenhados mais perto da câmera)
function ccVeu(g, x, y) {
  var m = g.pose()
  m.pushPose()
  m.translate(0, 0, 180)
  ccRet(g, x, y, 16, 16, 0xA0120C0A | 0)
  m.popPose()
}

LDLibUI.block(global.CLASSES_GUI.UI, event => {
  var root = null
  try { root = global.clsMonta(event.getPlayer()) } catch (e) { ccErro('montagem da tela de atributos', e) }
  if (root != null) event.success(root)
})
