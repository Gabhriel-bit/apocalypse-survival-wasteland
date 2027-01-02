// Apocalypse Survival - Round Assembler (máquina do Multiblocked2)
// A máquina em si (bloco, traits de itens/energia, GUI) está no projeto do MBD2 ldlib/assets/mbd2/machine/ammo_matrix.sm,
// gerado por scripts/gen_ammo_matrix_sm.py. Aqui: o tipo de receita, a categoria do JEI, os textos do visor da máquina e
// os símbolos dos slots de upgrade. As receitas ficam em server_scripts/ammo_matrix_receitas.js (geradas) e os upgrades em
// server_scripts/ammo_matrix_maquina.js. Os jogos de estojos (Casing Set), gastos um por lote, estão em ammo_matrix_itens.js (gerado por
// scripts/gen_ammo_matrix.py). Texturas: scripts/gen_ammo_matrix_art.py (AM_JEI e AM_GUI abaixo são o layout de lá).
const AM_RecipeType = Java.loadClass('com.lowdragmc.mbd2.api.recipe.MBDRecipeType')
const AM_TypeRegistrar = Java.loadClass('com.lowdragmc.mbd2.common.event.MBDRegistryEvent$MBDRecipeType')
const AM_RL = Java.loadClass('net.minecraft.resources.ResourceLocation')
const AM_FE = Java.loadClass('com.lowdragmc.mbd2.common.capability.recipe.ForgeEnergyRecipeCapability').CAP
const AM_Size = Java.loadClass('com.lowdragmc.lowdraglib.utils.Size')
const AM_WidgetGroup = Java.loadClass('com.lowdragmc.lowdraglib.gui.widget.WidgetGroup')
const AM_ImageWidget = Java.loadClass('com.lowdragmc.lowdraglib.gui.widget.ImageWidget')
const AM_SlotWidget = Java.loadClass('com.lowdragmc.lowdraglib.gui.widget.SlotWidget')
const AM_ProgressWidget = Java.loadClass('com.lowdragmc.lowdraglib.gui.widget.ProgressWidget')
const AM_ResourceTexture = Java.loadClass('com.lowdragmc.lowdraglib.gui.texture.ResourceTexture')
const AM_ItemStackTexture = Java.loadClass('com.lowdragmc.lowdraglib.gui.texture.ItemStackTexture')
const AM_TextTexture = Java.loadClass('com.lowdragmc.lowdraglib.gui.texture.TextTexture')
const AM_TextType = Java.loadClass('com.lowdragmc.lowdraglib.gui.texture.TextTexture$TextType')
const AM_IO = Java.loadClass('com.lowdragmc.mbd2.api.capability.recipe.IO')
const AM_IGuiTexture = Java.loadClass('com.lowdragmc.lowdraglib.gui.texture.IGuiTexture')
const AM_ArrayList = Java.loadClass('java.util.ArrayList')

const AM_ID = 'kubejs:ammo_matrix'
let AM_TYPE = null

// Layout da categoria do JEI (o mesmo de JEI em scripts/gen_ammo_matrix_art.py; textura 256x128)
const AM_JEI = {
  size: [174, 86], energy: [8, 8, 10, 54], pattern: [26, 26], grid: [52, 8], arrow: [113, 27, 24, 17],
  output: [147, 26], count: [143, 51, 26, 9], text: [5, 67, 164, 9], texEnergy: [176, 0], texArrow: [176, 64]
}
const AM_JEI_TEX = new AM_RL('kubejs', 'textures/gui/ammo_matrix_jei.png')

function amJeiTex(x, y, w, h) {
  return new AM_ResourceTexture(AM_JEI_TEX, x / 256, y / 128, w / 256, h / 128)
}

function amNum(n) {
  return String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ',')
}

function amTips(lines) {
  const l = new AM_ArrayList()
  lines.forEach(s => l.add(Text.of(typeof s == 'string' ? global.TR(s) : s)))
  return l
}

// Tooltip dos slots: quem desenha é só o JEI. O renderer que o LDLib 1.0.52.a dá ao JEI devolve um texto vazio, e o JEI
// abria o cartel só com o que ele mesmo soma (nome do mod, "Recipe By"). Ligar o do LDLib (shouldRenderTooltips) punha
// dois cartéis um em cima do outro. Aqui o texto completo do slot entra no cartel do JEI, antes do que ele soma.
// O fundo do slot (vazio: a moldura já está na imagem) anota qual está debaixo do mouse; o JEI desenha o cartel depois,
// no mesmo quadro.
const AM_MIRA = { slot: null, t: 0 }

function amSlot(x, y, id) {
  const s = new AM_SlotWidget()
  s.setSelfPosition(x, y)
  s.setBackgroundTexture((graphics, mouseX, mouseY, px, py, width, height) => {
    if (mouseX >= px && mouseY >= py && mouseX < px + width && mouseY < py + height) { AM_MIRA.slot = s; AM_MIRA.t = Date.now() }
    else if (AM_MIRA.slot === s) AM_MIRA.slot = null
  })
  s.setId(id)
  return s
}

// els: linhas do cartel (Either). O nome vai primeiro; a imagem do item, que o JEI já pôs na frente, fica logo depois dele
function amJunta(els, textos, imagem, Either) {
  var n = 0
  textos.forEach(x => { els.add(n == 0 ? 0 : n + (imagem ? 1 : 0), Either.left(x)); n++ })
}

if (Platform.isClientEnvironment()) {
  ForgeEvents.onEvent('net.minecraftforge.client.event.RenderTooltipEvent$GatherComponents', event => {
    var s = AM_MIRA.slot
    if (s == null) return
    AM_MIRA.slot = null
    try {
      var st = event.getItemStack(), els = event.getTooltipElements()
      if (Date.now() - AM_MIRA.t > 250 || String(st.id) != String(s.getItem().id)) return
      amJunta(els, s.getFullTooltipTexts(), els.size() > 0 && st.getTooltipImage().isPresent(), Java.loadClass('com.mojang.datafixers.util.Either'))
    } catch (err) {
      console.error('[Apocalypse] Round Assembler: tooltip do JEI: ' + err)
    }
  })
}

// Texto centrado numa caixa (TextTexture centra na largura do widget), cor de osso (pack Interface), sem sombra
function amText(box, str) {
  return new AM_ImageWidget(box[0], box[1], box[2], box[3], new AM_TextTexture(str, 0xFFE8DABE | 0).setDropShadow(false))
}

// Uma receita no JEI, com o visual da máquina produzindo. Os slots com id @item_import_<i> / @item_export_<i> são
// preenchidos pelo MBD2 (bindXEIRecipeUI) na ordem das entradas da receita: 0 = o jogo de estojos, 1.. = materiais.
// (var, não const/let: o Rhino do KubeJS acusa "redeclaration" de const dentro de try numa função chamada várias vezes)
function amJeiUI(recipe) {
  var j = AM_JEI
  var ui = new AM_WidgetGroup(0, 0, j.size[0], j.size[1])
  try {
    ui.addWidget(new AM_ImageWidget(0, 0, j.size[0], j.size[1], amJeiTex(0, 0, j.size[0], j.size[1])))
    var feList = recipe.inputs.get(AM_FE)
    var feT = 0
    if (feList) feList.forEach(c => { if (c.perTick) feT += Number(c.content) })
    var ticks = recipe.duration
    var seg = (ticks / 20).toFixed(2)
    var bar = new AM_ImageWidget(j.energy[0], j.energy[1], j.energy[2], j.energy[3],
      amJeiTex(j.texEnergy[0], j.texEnergy[1], j.energy[2], j.energy[3]))
    bar.setHoverTooltips(amTips([Text.translate('apocalypse.matrix.energy', amNum(feT)).yellow(), '§7' + amNum(feT * ticks) + ' FE per batch, without upgrades']))
    ui.addWidget(bar)
    var pat = amSlot(j.pattern[0], j.pattern[1], '@item_import_0')
    pat.setHoverTooltips(amTips(['§6Casing Set slot: one is used per batch']))
    ui.addWidget(pat)
    for (var i = 0; i < 9; i++) {
      ui.addWidget(amSlot(j.grid[0] + 18 * (i % 3), j.grid[1] + 18 * Math.floor(i / 3), '@item_import_' + (i + 1)))
    }
    // Seta: o construtor (..., ResourceTexture) da ProgressWidget corta a imagem ao meio (metade de cima = vazia,
    // de baixo = cheia) e a seta saía partida; aqui a vazia é a do fundo e a cheia é a seta âmbar inteira.
    var arrow = new AM_ProgressWidget(AM_ProgressWidget.JEIProgress, j.arrow[0], j.arrow[1], j.arrow[2], j.arrow[3])
    arrow.setProgressTexture(AM_IGuiTexture.EMPTY, amJeiTex(j.texArrow[0], j.texArrow[1], j.arrow[2], j.arrow[3]))
    arrow.setHoverTooltips(amTips(['§eTime: ' + seg + ' s (' + ticks + ' ticks)', '§7without upgrades; Speed Upgrades make it shorter']))
    ui.addWidget(arrow)
    var out = amSlot(j.output[0], j.output[1], '@item_export_0')
    ui.addWidget(out)
    ui.addWidget(amText(j.text, seg + ' s · ' + amNum(feT) + ' FE/t · ' + amNum(feT * ticks) + ' FE'))
    AM_TYPE.bindXEIRecipeUI(ui, recipe)
    // Quantidade da saída na plaquinha abaixo do slot: o número desenhado no slot ficava em cima do rótulo do
    // calibre que a TaCZ desenha no ícone da munição. O slot desenha a munição sem o número (itemHook).
    var qtd = out.getItem().getCount()
    out.setItemHook(st => {
      if (st.isEmpty() || st.getCount() == 1) return st
      var um = st.copy()
      um.setCount(1)
      return um
    })
    ui.addWidget(amText(j.count, '×' + qtd))
    out['appendHoverTooltips(java.util.List)'](amTips([(qtd == 1 ? Text.translate('apocalypse.matrix.makes_one') : Text.translate('apocalypse.matrix.makes', String(qtd))).yellow()]))   // sobrecarga explícita (List vs varargs)
  } catch (err) {
    console.error('[Apocalypse] Round Assembler: erro montando a receita no JEI (' + recipe.id + '): ' + err)
  }
  return ui
}

MBDRegistryEvents.recipeType(event => {
  // No MBD2 1.0.40 o event.createRecipeType do KubeJS só registra no registro interno do MBD2; sem o registro no Forge
  // (tipo + serializer) as receitas não carregam ("Serializer for type kubejs:ammo_matrix is not found").
  // O registrador que o MBD2 usa para os arquivos .rt faz os três registros de uma vez.
  AM_TYPE = new AM_RecipeType(new AM_RL('kubejs', 'ammo_matrix'))
  // Categoria "Round Assembler" no JEI: o MBD2 cria a categoria e põe a máquina como catalisador, mas sem uiCreator ela
  // fica vazia e o JEI não liga as receitas aos itens. Ícone provisório até o item existir (postInit).
  AM_TYPE.setIcon(new AM_ResourceTexture(new AM_RL('kubejs', 'textures/block/ammo_matrix_press.png'), 0, 0, 1, 1))
  AM_TYPE.setUiSize(new AM_Size(AM_JEI.size[0], AM_JEI.size[1]))
  AM_TYPE.setUiCreator(recipe => amJeiUI(recipe))
  new AM_TypeRegistrar().register(AM_TYPE)
})

StartupEvents.postInit(event => {
  // ícone da categoria do JEI = o bloco Round Assembler (como a aba de cada mesa/máquina)
  if (AM_TYPE) AM_TYPE.setIcon(new AM_ItemStackTexture().setItems(Item.of(AM_ID)))
})

// ---------- Tela da máquina ----------
// Posições do que muda com a máquina: as mesmas de GUI em scripts/gen_ammo_matrix_art.py (o resto da tela está no .sm).
// Textos: [x, y, largura]; cada um cabe na largura em inglês, português e espanhol (testes/unit/round_assembler.test.js).
const AM_GUI = {
  status: [223, 8, 5, 5], texStatus: [140, 216],
  recipe: [48, 32, 42], state: [91, 29, 82], percent: [96, 41, 30], time: [126, 41, 43], energy: [91, 52, 82], use: [91, 62, 82],
  output: [182, 27, 51], upgrades: [182, 76, 51]
}
const AM_GUI_TEX = new AM_RL('kubejs', 'textures/gui/ammo_matrix.png')
// parada, trabalhando, sem energia, saída cheia: chave do texto e cor (as luzes da textura têm a mesma ordem)
const AM_ESTADOS = [['idle', 0xFFA5D0FF | 0], ['working', 0xFF55FF55 | 0], ['no_power', 0xFFFF5A50 | 0], ['output_full', 0xFFF2C21B | 0]]
const AM_AMBAR = 0xFFF2C21B | 0, AM_BRANCO = 0xFFFFFFFF | 0, AM_ACO = 0xFF96B0C4 | 0

// 264000 -> 264k, 1500 -> 1.5k, 320 -> 320
function amCurto(n) {
  if (n < 1000) return String(Math.floor(n))
  return n < 10000 ? String(Math.floor(n / 100) / 10) + 'k' : String(Math.floor(n / 1000)) + 'k'
}

function amFe(r) {
  var l = r ? r.inputs.get(AM_FE) : null
  return l && l.size() > 0 ? Number(l.get(0).content) : 0
}

// Por que a máquina parada não começa: [estado, FE/t da receita]. Com receita e materiais no lugar, falta espaço na saída ou energia.
function amMotivo(m) {
  var achada = null
  m.getRecipeLogic().getRecipeManager().getAllRecipesFor(AM_TYPE).forEach(r => {
    if (achada == null && r.matchRecipe(false, AM_IO.IN, m, r.inputs, false).isSuccess()) achada = r
  })
  if (achada != null) achada = m.doModifyRecipe(achada)
  if (achada == null) return [m.getTraitByName('energy').storage.getEnergyStored() > 0 ? 0 : 2, 0]
  if (!achada.matchRecipe(false, AM_IO.OUT, m, achada.outputs, false).isSuccess()) return [3, 0]
  return achada.matchTickRecipe(m).isSuccess() ? [0, 0] : [2, amFe(achada)]
}

// O que o visor mostra, lido no servidor: [estado, progresso em %, ticks que faltam, FE guardado, FE/t]
function amLe(m, motivo) {
  var l = m.getRecipeLogic(), fe = m.getTraitByName('energy').storage.getEnergyStored()
  if (l.isIdle() || l.isSuspend() || !l.getLastRecipe()) { var x = motivo(); return [x[0], 0, 0, fe, x[1]] }
  var d = l.getDuration(), p = l.getProgress()
  // parada no meio do lote: as receitas só pedem energia por tick
  return [l.isWaiting() ? 2 : 1, d > 0 ? Math.floor(100 * p / d) : 0, Math.max(0, d - p), fe, amFe(l.getLastRecipe())]
}

// Um valor de amLe por vez. Lê a máquina uma vez por tick e procura o motivo da parada só a cada 5 ticks.
function amLeitor(m) {
  var lido = null, quando = -1, motivo = [0, 0], visto = -99
  return i => {
    var nivel = m.getLevel()
    if (!nivel || nivel.isClientSide()) return 0
    var t = Number(nivel.getTime())
    if (lido == null || t != quando) {
      quando = t
      try {
        lido = amLe(m, () => { if (Math.abs(t - visto) >= 5) { visto = t; motivo = amMotivo(m) } return motivo })
      } catch (err) {
        if (lido == null) console.error('[Apocalypse] Round Assembler: erro lendo a máquina: ' + err)
        lido = [0, 0, 0, 0, 0]
      }
    }
    return lido[i]
  }
}

// Texto numa linha do visor. fn devolve o texto ('%%' vira '%': o LDLib formata) e pode trocar a cor; roda só no cliente.
function amLinha(root, box, tipo, cor, fn) {
  var tx = new AM_TextTexture('', cor)
  tx.setDropShadow(false)
  tx.setType(tipo)
  tx.setSupplier(() => String(fn(tx)))
  root.addWidget(new AM_ImageWidget(box[0], box[1], box[2], 9, tx))
}

// O servidor manda os cinco números por medidores invisíveis (o LDLib sincroniza cada um quando muda); o cliente escreve o
// texto no idioma do jogador. Num servidor dedicado o texto escrito no servidor sairia sempre em inglês.
function amVisor(root, m) {
  var le = amLeitor(m), G = AM_GUI
  var n = [0, 1, 2, 3, 4].map(i => {
    var w = new AM_ProgressWidget(() => le(i), 0, 0, 1, 1)
    w.setVisible(false)
    root.addWidget(w)
    return () => Number(w.getLastProgressValue())
  })
  var estado = () => AM_ESTADOS[n[0]()] || AM_ESTADOS[0]
  var anda = () => n[0]() == 1 || (n[0]() == 2 && n[2]() > 0)        // há um lote no meio
  var maximo = m.getTraitByName('energy').storage.getMaxEnergyStored()
  var luzes = AM_ESTADOS.map((e, i) => new AM_ResourceTexture(AM_GUI_TEX, (G.texStatus[0] + 8 * i) / 256, G.texStatus[1] / 256, 5 / 256, 5 / 256))
  ;[['recipe', AM_ACO], ['output', AM_AMBAR], ['upgrades', AM_ACO]].forEach(t =>
    amLinha(root, G[t[0]], AM_TextType.NORMAL, t[1], () => 'gui.kubejs.ammo_matrix.' + t[0]))
  amLinha(root, G.state, AM_TextType.NORMAL, AM_BRANCO, tx => { tx.setColor(estado()[1]); return 'gui.kubejs.ammo_matrix.state.' + estado()[0] })
  amLinha(root, G.percent, AM_TextType.LEFT, AM_AMBAR, () => anda() ? n[1]() + '%%' : '')
  amLinha(root, G.time, AM_TextType.RIGHT, AM_BRANCO, () => anda() ? (n[2]() / 20).toFixed(1) + ' s' : '')
  amLinha(root, G.energy, AM_TextType.NORMAL, AM_ACO, () => amCurto(n[3]()) + '/' + amCurto(maximo) + ' FE')
  // sem energia: o que falta por tick, em vermelho
  amLinha(root, G.use, AM_TextType.NORMAL, AM_ACO, tx => { tx.setColor(n[0]() == 2 ? estado()[1] : AM_ACO); return (n[0]() == 1 ? '-' : '') + amNum(n[4]()) + ' FE/t' })
  var luz = new AM_ImageWidget(G.status[0], G.status[1], G.status[2], G.status[3], AM_IGuiTexture.EMPTY)
  root.addWidget(luz)
  // sobrecarga explícita: a função também serviria de Supplier
  luz['setImage(com.lowdragmc.lowdraglib.gui.texture.IGuiTexture)']((graphics, mouseX, mouseY, x, y, width, height) => (luzes[n[0]()] || luzes[0]).draw(graphics, mouseX, mouseY, x, y, width, height))
}

// Slots de upgrade: o símbolo (">>" no Speed, raio no Energy) é o fundo do slot no .sm; aqui ele passa a ser
// desenhado só com o slot vazio, como os slots de armadura do vanilla. MachineUIEvent sai no barramento do Forge
// quando a GUI da máquina é montada (cliente e servidor; no servidor nada é desenhado).
ForgeEvents.onEvent('com.lowdragmc.mbd2.common.machine.definition.config.event.MachineUIEvent', event => {
  if (String(event.machine.getDefinition().id()) != AM_ID || !event.root) return
  ;['ui:upgrade_speed_0', 'ui:upgrade_energy_0'].forEach(id => {
    const slot = event.root.getFirstWidgetById('^' + id + '$')
    if (!slot) return
    const symbol = slot.getBackgroundTexture()
    if (!symbol) return
    slot.setBackgroundTexture((graphics, mouseX, mouseY, x, y, width, height) => {
      if (slot.getItem().isEmpty()) symbol.draw(graphics, mouseX, mouseY, x, y, width, height)
    })
  })
  try {
    amVisor(event.root, event.machine)
  } catch (err) {
    console.error('[Apocalypse] Round Assembler: erro montando o visor: ' + err)
  }
})
