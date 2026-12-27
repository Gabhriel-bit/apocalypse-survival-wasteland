// Apocalypse Survival - Classes do jogador (26.12.7.0): tela de atributos (parte comum) e o botão no inventário.
//
// A tela de atributos é um contêiner de verdade (LDLib, evento LDLibUI.block): tem os espaços do depósito e o inventário
// do jogador, e os botões chegam ao servidor com a validação do próprio LDLib (a janela precisa ser a que está aberta).
// global.clsMonta roda nos dois lados e tem de criar os mesmos widgets na mesma ordem: a parte só do cliente (fundo,
// textos, lista de extras) entra no fim, por global.clsTelaDecora (client_scripts/classes.js). Quem faz a conta é o
// servidor, em global.clsSv (server_scripts/classes_atributos.js); o cliente só desenha e prevê o limite dos espaços.
//
// Quem registra o evento são os scripts de servidor e de cliente (o LDLib não aceita o evento no startup).

global.CLASSES_GUI = {
  // medidas em pixels de GUI; as mesmas em scripts/gen_classes_art.py
  w: 318, h: 226, UI: 'apoc_attributes',
  dep: [[167, 74], [219, 74], [271, 74]],
  inv: [150, 142],
  botoes: { dep: [152, 55, 58, 14], tir: [211, 55, 62, 14], enc: [274, 55, 36, 14], comprar: [152, 118, 158, 16] }
}
// último estado recebido do servidor (só no cliente)
global.CLS_CLI = { classe: '', extras: [], comprados: 0, dep_xp: 0, xp: 0, nivel: 0, n: [0, 0, 0] }
global.CLS_ESC = 0   // relógio do último Esc apertado numa tela (só no cliente)

const CLS_TELA = { J: null, tela: null, botao: null, avisou: false }

function clsTelaJ() {
  if (CLS_TELA.J == null) {
    CLS_TELA.J = {
      Grupo: Java.loadClass('com.lowdragmc.lowdraglib.gui.widget.WidgetGroup'),
      Botao: Java.loadClass('com.lowdragmc.lowdraglib.gui.widget.ButtonWidget'),
      Espaco: Java.loadClass('com.lowdragmc.lowdraglib.gui.widget.SlotWidget'),
      Itens: Java.loadClass('com.lowdragmc.lowdraglib.misc.ItemStackTransfer')
    }
  }
  return CLS_TELA.J
}

// quantos itens cabem no espaço i do depósito: a quantidade do preço atual, e nada depois da última compra
global.clsLimite = (comprados, i) => comprados >= global.CLASSES.maxCompras ? 0 : global.CLASSES.preco(comprados + 1).itens[i]

// Os espaços do depósito: o contêiner comum do LDLib por trás de uma interface que põe o limite e o tipo de cada espaço.
// Não use JavaAdapter aqui: ele chama o script sem a trava do Rhino e, no mundo de um jogador, a tela e o servidor
// integrado entram juntos ("FAILED ASSERTION" no log e clique perdido). A interface passa pela trava (Context.callSync).
function clsRegras(caixa, limite) {
  var aceita = (i, s) => limite(i) > 0 && String(s.getId()) == global.CLASSES.PRECO_ITENS[i][0]
  return {
    getSlots: () => caixa.getSlots(),
    getStackInSlot: i => caixa.getStackInSlot(i),
    setStackInSlot: (i, s) => { caixa.setStackInSlot(i, s) },
    getSlotLimit: i => limite(i),
    isItemValid: (i, s) => aceita(i, s),
    // o jogo chama com 3 ou com 4 argumentos; sem o 4º, avisa a mudança quando não é simulação
    insertItem: (i, s, simula, avisa) => {
      if (s.isEmpty() || !aceita(i, s)) return s
      var cabe = limite(i) - Number(caixa.getStackInSlot(i).getCount()), n = Number(s.getCount())
      if (cabe <= 0) return s
      var a = avisa === undefined ? !simula : avisa
      if (n <= cabe) return caixa.insertItem(i, s, simula, a)
      var parte = s.copy(), volta = s.copy()
      parte.setCount(cabe)
      volta.setCount(n - cabe + Number(caixa.insertItem(i, parte, simula, a).getCount()))
      return volta
    },
    extractItem: (i, n, simula, avisa) => caixa.extractItem(i, n, simula, avisa === undefined ? !simula : avisa),
    createSnapshot: () => caixa.createSnapshot(),
    restoreFromSnapshot: foto => { caixa.restoreFromSnapshot(foto) }
  }
}

global.clsMonta = player => {
  var J = clsTelaJ(), G = global.CLASSES_GUI
  var cliente = player.level.isClientSide()
  var root = new J.Grupo(0, 0, G.w, G.h)
  var ref = { botoes: {}, dep: [] }
  var caixa = new J.Itens()
  caixa.setSize(global.CLASSES.PRECO_ITENS.length)   // new Itens(3) vira o construtor de ItemStack
  var regras = clsRegras(caixa, cliente ? i => global.clsLimite(global.CLS_CLI.comprados, i) : i => global.clsSv.limite(player, i))
  if (!cliente) global.clsSv.abre(player, caixa)
  Object.keys(G.botoes).forEach(id => {
    var b = G.botoes[id]
    var w = new J.Botao(b[0], b[1], b[2], b[3], cd => {
      if (!cd.isRemote) global.clsSv.botao(player, caixa, id, cd.isShiftClick, cd.isCtrlClick)
    })
    ref.botoes[id] = w
    root.addWidget(w)
  })
  G.dep.forEach((p, i) => {
    var s = new J.Espaco(caixa, i, p[0], p[1], true, true)
    s['setHandlerSlot(com.lowdragmc.lowdraglib.side.item.IItemTransfer,int)'](regras, i)
    // cada mudança no espaço vai para os dados do jogador. O aviso vem do espaço: o da interface não chega ao script
    if (!cliente) s.setChangeListener(() => global.clsSv.guarda(player, caixa))
    ref.dep.push(s)
    root.addWidget(s)
  })
  var inv = player.getInventory()
  for (var l = 0; l < 4; l++) {
    for (var c = 0; c < 9; c++) {
      var barra = l == 3
      root.addWidget(new J.Espaco(inv, barra ? c : 9 + l * 9 + c, G.inv[0] + 18 * c, G.inv[1] + 18 * l + (barra ? 3 : 0), true, true)
        .setLocationInfo(true, barra))
    }
  }
  if (cliente) global.clsTelaDecora(root, ref)
  return root
}

// ---------- botão no inventário (só no cliente) ----------
// À direita do botão de estatísticas (startup_scripts/estatisticas.js), e anda junto com ele.
function clsBotaoErro(onde, e) {
  if (CLS_TELA.avisou) return
  CLS_TELA.avisou = true
  console.error('Classes: ' + onde + ': ' + e)
}

function clsBotaoX(tela) {
  var est = typeof EST_BOTAO != 'undefined' && EST_BOTAO.tela == tela ? EST_BOTAO.botao : null
  return est == null ? tela.getGuiLeft() + 126 : est.getX() + 22
}

function clsBotaoInit(event) {
  var tela = event.getScreen()
  var classe = String(tela.getClass().getName())
  if (classe != 'net.minecraft.client.gui.screens.inventory.InventoryScreen' && !/^top\.theillusivec4\.curios\..*CuriosScreen(V2)?$/.test(classe)) return
  try {
    var Botao = Java.loadClass('net.minecraft.client.gui.components.ImageButton')
    var Dica = Java.loadClass('net.minecraft.client.gui.components.Tooltip')
    var RL = Java.loadClass('net.minecraft.resources.ResourceLocation')
    var b = new Botao(tela.getGuiLeft() + 126, tela.getGuiTop() + 61, 20, 18, 446, 0, 18, new RL('kubejs:textures/gui/classes_icones.png'), 512, 256,
      () => { if (global.clsPedeAtributos) global.clsPedeAtributos() })
    b.setTooltip(Dica.create(Text.of(Text.translate('apocalypse.clases.class_and_attributes'))))
    event.addListener(b)
    CLS_TELA.tela = tela
    CLS_TELA.botao = b
  } catch (e) { clsBotaoErro('botão do inventário', e) }
}

function clsBotaoPosicao(event) {
  if (CLS_TELA.botao == null || event.getScreen() != CLS_TELA.tela) return
  try { CLS_TELA.botao.setX(clsBotaoX(CLS_TELA.tela)) } catch (e) { clsBotaoErro('posição do botão', e) }
}

if (Platform.isClientEnvironment()) {
  ForgeEvents.onEvent('net.minecraftforge.client.event.ScreenEvent$Init$Post', event => clsBotaoInit(event))
  ForgeEvents.onEvent('net.minecraftforge.client.event.ScreenEvent$Render$Pre', event => clsBotaoPosicao(event))
  ForgeEvents.onEvent('net.minecraftforge.client.event.ScreenEvent$KeyPressed$Pre', event => { if (event.getKeyCode() == 256) global.CLS_ESC = Date.now() })
}
