// Cartel dos slots do Round Assembler no JEI: um só, com o nome do item em cima e o nome do mod embaixo.   node --test testes/unit/cartel_jei.test.js
// Imita, na ordem do jogo, o LDLib 1.0.52.a (desenha o slot e, se mandarem, o cartel dele) e o JEI 15.75 (cartel com o texto que o LDLib
// devolve, vazio, mais o que o próprio JEI soma). Conta quantos cartéis saem num quadro e o que diz cada um.
const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path'), vm = require('vm')
const K = path.join(__dirname, '../../pack/kubejs'), L = l => Object.assign({}, ...fs.globSync('assets/*/lang/' + l + '.json', { cwd: K }).map(a => JSON.parse(fs.readFileSync(path.join(K, a), 'utf8'))))

function mundo(idioma) {
  const T = L(idioma), erros = [], ouve = [], M = { hoje: 1000, mouse: [-1, -1], carteis: [] }
  const texto = s => { const o = { s, append: q => texto(s + q.s), toString: () => s }; for (const c of ['black', 'darkBlue', 'darkGreen', 'darkAqua', 'darkRed', 'darkPurple', 'gold', 'gray', 'darkGray', 'blue', 'green', 'aqua', 'red', 'lightPurple', 'yellow', 'white', 'bold', 'italic', 'underlined']) o[c] = () => o; return o }
  const Text = { of: x => (typeof x == 'string' ? texto(x.replace(/§./g, '')) : x), translate: (k, ...v) => { let i = 0; v = Array.isArray(v[0]) ? v[0] : v; assert.ok(T[k], 'falta ' + k); return texto(T[k].replace(/%(?:(\d+)\$)?s/g, (m, n) => String((v[n ? n - 1 : i++] || {}).s || v[n ? n - 1 : i - 1]))) } }
  const Either = { left: x => ({ esq: x }), right: x => ({ dir: x }) }
  class Lista extends Array { add(a, b) { if (arguments.length == 1) this.push(a); else { assert.ok(a <= this.length, 'IndexOutOfBounds'); this.splice(a, 0, b) } return true } get(i) { return this[i] } size() { return this.length } }
  class W {
    constructor(x, y, w, h) { this.p = [x, y, w, h]; this.dicas = [] }
    setHoverTooltips(l) { this.dicas = [...l]; return this } 'appendHoverTooltips(java.util.List)'(l) { this.dicas.push(...l) }
    emCima() { const [x, y, w, h] = this.p, [a, b] = M.mouse; return a >= x && b >= y && a < x + w && b < y + h }
  }
  class Slot extends W {
    constructor() { super(0, 0, 18, 18) } setSelfPosition(x, y) { this.p = [x, y, 18, 18] } setId(i) { this.id = i } setBackgroundTexture(f) { this.fundo = f } setItemHook() {} getItem() { return this.item || { id: 'minecraft:air', getCount: () => 0 } }
    getFullTooltipTexts() { return this.item ? [...this.item.linhas.map(s => texto(s)), ...this.dicas] : [] }
  }
  class Grupo extends W { constructor(...a) { super(...a); this.f = [] } addWidget(w) { this.f.push(w); return this } getGui() { return { getModularUIGui: () => M.capa } } }
  class Seta extends W { constructor(f, x, y, w, h) { super(x, y, w, h) } setProgressTexture() {} }
  class Pintura { setDropShadow() { return this } setItems() { return this } }
  let monta
  class Tipo { setIcon() {} setUiSize() {} setUiCreator(f) { monta = f } bindXEIRecipeUI(ui, r) { ui.f.forEach(w => { if (w.id && r.itens[w.id]) w.item = r.itens[w.id] }) } }
  const cls = { 'com.lowdragmc.mbd2.api.recipe.MBDRecipeType': Tipo, 'com.lowdragmc.mbd2.common.event.MBDRegistryEvent$MBDRecipeType': class { register() {} }, 'net.minecraft.resources.ResourceLocation': class {}, 'com.lowdragmc.mbd2.common.capability.recipe.ForgeEnergyRecipeCapability': { CAP: 'fe' },
    'com.lowdragmc.lowdraglib.utils.Size': class {}, 'com.lowdragmc.lowdraglib.gui.widget.WidgetGroup': Grupo, 'com.lowdragmc.lowdraglib.gui.widget.ImageWidget': W, 'com.lowdragmc.lowdraglib.gui.widget.SlotWidget': Slot, 'com.lowdragmc.lowdraglib.gui.widget.ProgressWidget': Seta,
    'com.lowdragmc.lowdraglib.gui.texture.ResourceTexture': Pintura, 'com.lowdragmc.lowdraglib.gui.texture.ItemStackTexture': Pintura, 'com.lowdragmc.lowdraglib.gui.texture.TextTexture': Pintura, 'com.lowdragmc.lowdraglib.gui.texture.TextTexture$TextType': {}, 'com.lowdragmc.mbd2.api.capability.recipe.IO': {}, 'com.lowdragmc.lowdraglib.gui.texture.IGuiTexture': { EMPTY: null }, 'java.util.ArrayList': Lista, 'com.mojang.datafixers.util.Either': Either }
  const c = vm.createContext({ Object, Math, String, Number, Array, RegExp, JSON, Date: { now: () => M.hoje }, Text, console: { error: e => erros.push(String(e)), warn() {}, info() {} }, Platform: { isClientEnvironment: () => true }, Item: { of: x => x }, global: {},
    Java: { loadClass: k => { assert.ok(cls[k], 'sem ' + k); return cls[k] } }, MBDRegistryEvents: { recipeType: f => { M.registra = f } }, StartupEvents: { postInit() {} }, ForgeEvents: { onEvent: (n, f) => { if (n.endsWith('GatherComponents')) ouve.push(f) } } })
  for (const f of ['textos_claves', 'textos', 'ammo_matrix']) vm.runInContext(fs.readFileSync(`${K}/startup_scripts/${f}.js`, 'utf8'), c)
  M.registra({})
  const cartel = els => { const v = els.filter(Boolean).map(e => (e.esq ? String(e.esq.s || e.esq) : '[imagem]')); if (v.length) M.carteis.push(v) }
  M.jei = (item, linhas) => { const els = new Lista(...[]); linhas.forEach(e => els.add(e)); ouve.forEach(f => f({ getItemStack: () => item, getTooltipElements: () => els })); cartel(els) }
  // um quadro: a capa do LDLib desenha a receita, e depois o JEI abre o cartel do slot debaixo do mouse
  M.quadro = (receita, x, y) => {
    M.carteis = []; M.mouse = [x, y]
    if (M.receita !== receita) { M.receita = receita; let liga = false; M.capa = { setShouldRenderTooltips: v => { liga = v }, isShouldRenderTooltips: () => liga }; M.ui = monta(receita) }
    M.ui.f.forEach(w => { if (w.fundo) w.fundo({}, x, y, w.p[0], w.p[1], w.p[2], w.p[3]) })
    const alvo = M.ui.f.find(w => w.emCima() && (w.item || w.dicas.length)), meu = alvo ? (alvo.item ? alvo.getFullTooltipTexts() : alvo.dicas) : []
    if (M.capa.isShouldRenderTooltips()) cartel(meu.map(Either.left))
    if (alvo && alvo.item) { const i = alvo.item; M.jei(i, [...(i.imagem ? [Either.right('img')] : []), ...(i.jei || []).map(s => Either.left(s)), Either.left(i.mod)]) } else if (meu.length) cartel(meu.map(Either.left))
    return M.carteis
  }
  return Object.assign(M, { erros })
}
const item = (id, mod, linhas, n = 1, o = {}) => ({ id, mod, linhas, getCount: () => n, getTooltipImage: () => ({ isPresent: () => !!o.imagem }), ...o })
const receita = (o = {}) => ({ id: 'kubejs:12g', duration: 333, inputs: new Map([['fe', [{ perTick: true, content: 100 }]]]), itens: {
  '@item_import_0': item('kubejs:recipe_12g', 'KubeJS', ['Round Assembler Recipe (12 GA)', 'Makes 18 per batch']), '@item_import_1': item('minecraft:copper_ingot', 'Minecraft', ['Copper Ingot']),
  '@item_import_2': item('minecraft:gunpowder', 'Minecraft', ['Gunpowder'], 1, { jei: ['Accepts any:', 'gunpowders'] }), '@item_import_3': item('tacz:ammo_box', 'TaCZ', ['Caixa de munição com um nome bem comprido que não cabe', 'linha 2', 'linha 3'], 1, { imagem: true }),
  '@item_export_0': item('tacz:ammo', 'TaCZ', ['12 GA'], o.n || 18, { jei: ['Recipe By: KubeJS'] }) } })

test('um cartel por slot: nome do item em cima, nome do mod sozinho na última linha', () => {
  const m = mundo('en_us'), r = receita()
  assert.deepEqual(m.quadro(r, 55, 10), [['Copper Ingot', 'Minecraft']])
  assert.deepEqual(m.quadro(r, 73, 10), [['Gunpowder', 'Accepts any:', 'gunpowders', 'Minecraft']])
  assert.deepEqual(m.quadro(r, 30, 30), [['Round Assembler Recipe (12 GA)', 'Makes 18 per batch', 'Recipe slot: one is used per batch', 'KubeJS']])
  assert.deepEqual(m.quadro(r, 150, 30), [['12 GA', 'Makes 18 rounds per batch', 'Recipe By: KubeJS', 'TaCZ']]); assert.deepEqual(m.erros, [])
})
test('nome longo, várias linhas e imagem do item: o nome continua em cima e a imagem logo abaixo', () => {
  assert.deepEqual(mundo('en_us').quadro(receita(), 90, 10), [['Caixa de munição com um nome bem comprido que não cabe', '[imagem]', 'linha 2', 'linha 3', 'TaCZ']])
})
test('barra de energia, seta e lugares vazios: um cartel ou nenhum', () => {
  const m = mundo('en_us'), r = receita(); assert.deepEqual(m.quadro(r, 10, 20), [['Energy: 100 FE/t', '33,300 FE per batch, without upgrades']])
  assert.equal(m.quadro(r, 120, 30).length, 1); assert.deepEqual(m.quadro(r, 55, 46), [])
})
test('os outros cartéis do jogo não ganham nada', () => {
  const m = mundo('en_us'), r = receita(), cobre = r.itens['@item_import_1'], solto = () => { m.carteis = []; m.jei(cobre, [{ esq: 'Copper Ingot' }, { esq: 'Minecraft' }]); return m.carteis }
  assert.deepEqual(solto(), [['Copper Ingot', 'Minecraft']]); m.quadro(r, 55, 10); assert.deepEqual(solto(), [['Copper Ingot', 'Minecraft']])
  m.ui.f.forEach(w => { if (w.fundo) w.fundo({}, 55, 10, ...w.p) }); m.hoje += 1000; assert.deepEqual(solto(), [['Copper Ingot', 'Minecraft']], 'a anotação de um quadro velho não vale')
})
test('as dicas da tela saem nos três idiomas', () => {
  const v = ['en_us', 'es_es', 'pt_br'].map(l => { const m = mundo(l), r = receita(), u = receita({ n: 1 }); return [m.quadro(r, 10, 20)[0][0], m.quadro(r, 10, 20)[0][1], m.quadro(r, 30, 30)[0][2], m.quadro(r, 120, 30)[0][0], m.quadro(r, 150, 30)[0][1], m.quadro(u, 150, 30)[0][1]] })
  for (let i = 0; i < v[0].length; i++) assert.equal(new Set(v.map(l => l[i])).size, 3, v.map(l => l[i]).join(' | '))
})
