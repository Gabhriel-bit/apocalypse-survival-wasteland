// Tela do Round Assembler: posições, textos do visor nos três idiomas e o estado que ele mostra.   node --test testes/unit/round_assembler.test.js
// As posições vêm de scripts/gen_ammo_matrix_art.py e as do script têm de ser as mesmas. A máquina e o LDLib são imitados.
const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path'), vm = require('vm')
const R = path.join(__dirname, '../..'), K = path.join(R, 'pack/kubejs'), ARTE = fs.readFileSync(path.join(R, 'scripts/gen_ammo_matrix_art.py'), 'utf8')
const layout = nome => { const t = ARTE.slice(ARTE.indexOf(`\n${nome} = {`)), o = {}; for (const m of t.slice(0, t.indexOf('\n}')).matchAll(/'(\w+)': \(([\d, ]+)\)/g)) o[m[1]] = m[2].split(',').map(Number); return o }
const GUI = layout('GUI'), JEI = layout('JEI'), LANG = l => JSON.parse(fs.readFileSync(`${K}/assets/kubejs/lang/${l}.json`, 'utf8')), IDIOMAS = ['en_us', 'pt_br', 'es_es']
// largura de cada letra na fonte do jogo, já com o espaço entre letras; as que faltam têm 6
const LETRA = { ' ': 4, '.': 2, ',': 2, i: 2, 'í': 3, l: 3, I: 4, 'Í': 4, t: 4, k: 5, f: 5 }, larg = s => [...s].reduce((n, c) => n + (LETRA[c] || 6), 0) - 1

function mundo(cliente) {
  const erros = [], ouve = [], M = { t: 100 }
  class W {
    constructor(x, y, w, h, im) { Object.assign(this, { p: [x, y, w, h], im, ve: true }) }
    setVisible(v) { this.ve = v; return this }
  }
  // como no LDLib: ImageWidget não tem setBackgroundTexture (só o SlotWidget), e chamá-la deixava o visor vazio
  class Figura extends W { ['setImage(com.lowdragmc.lowdraglib.gui.texture.IGuiTexture)'](f) { this.im = { draw: f }; return this } }
  class Medidor extends W { constructor(f, ...a) { super(...a); this.f = f; this.v = 0 } getLastProgressValue() { return this.v } }
  class Texto { constructor(s, c) { this.cor = c } setDropShadow() { return this } setType(t) { this.tipo = t } setSupplier(f) { this.f = f } setColor(c) { this.cor = c } }
  class Imagem { constructor(rl, x, y, w, h) { this.r = [x, y, w, h].map(v => v * 256) } draw() { M.luz = this.r } }
  class Nada { register() {} setIcon() {} setUiSize() {} setUiCreator() {} }
  const g = 'com.lowdragmc.lowdraglib.gui.', cls = { [g + 'widget.ProgressWidget']: Medidor, [g + 'widget.ImageWidget']: Figura, [g + 'texture.TextTexture']: Texto, [g + 'texture.ResourceTexture']: Imagem,
    [g + 'texture.TextTexture$TextType']: { NORMAL: 'meio', LEFT: 'esq', RIGHT: 'dir' }, [g + 'texture.IGuiTexture']: { EMPTY: null }, 'com.lowdragmc.mbd2.api.capability.recipe.IO': { IN: 'IN', OUT: 'OUT' },
    'com.lowdragmc.mbd2.common.capability.recipe.ForgeEnergyRecipeCapability': { CAP: 'fe' } }
  const c = vm.createContext({ Object, Math, String, Number, Date, global: {}, console: { error: e => erros.push(String(e)) }, Platform: { isClientEnvironment: () => cliente }, Java: { loadClass: k => cls[k] || Nada },
    MBDRegistryEvents: { recipeType: f => f({}) }, StartupEvents: { postInit() {} }, ForgeEvents: { onEvent: (n, f) => { if (n.endsWith('MachineUIEvent')) ouve.push(f) } }, Text: {} })
  vm.runInContext(fs.readFileSync(`${K}/startup_scripts/ammo_matrix.js`, 'utf8') + '\nglobal.G = AM_GUI; global.J = AM_JEI; global.E = AM_ESTADOS; global.curto = amCurto', c)
  M.abre = m => { const ws = []; ouve.forEach(f => f({ machine: m, root: { getFirstWidgetById: () => null, addWidget: w => ws.push(w) } })); return ws }
  return Object.assign(M, { erros, g: c.global })
}
const ok = b => ({ isSuccess: () => b }), lista = a => ({ size: () => a.length, get: i => a[i] })
// o: o que a máquina tem. falta: 'material', 'saida' ou 'energia'
const receita = (fe, falta) => ({ inputs: { get: () => lista([{ content: fe }]) }, outputs: {}, matchRecipe: (tick, io) => ok(falta != (io == 'IN' ? 'material' : 'saida')), matchTickRecipe: () => ok(falta != 'energia') })
const maquina = (o, M) => ({
  getDefinition: () => ({ id: () => 'kubejs:ammo_matrix' }), getLevel: () => ({ isClientSide: () => !!o.cliente, getTime: () => M.t }), doModifyRecipe: r => { M.mexeu = true; return r },
  getTraitByName: () => ({ storage: { getEnergyStored: () => { M.leu = (M.leu || 0) + 1; return o.fe }, getMaxEnergyStored: () => 400000 } }),
  getRecipeLogic: () => ({ isIdle: () => o.s == 'IDLE', isSuspend: () => false, isWaiting: () => o.s == 'WAITING', getLastRecipe: () => o.lote ? receita(o.lote) : null, getDuration: () => 105, getProgress: () => o.p || 0,
    getRecipeManager: () => ({ getAllRecipesFor: () => { M.buscas = (M.buscas || 0) + 1; return [receita(9, 'material'), receita(1000, o.falta)] } }) }) })
// abre a tela no servidor e no cliente, manda os números e devolve o que se lê na tela
function tela(o) {
  const S = mundo(false), C = mundo(true), ws = S.abre(maquina(o, S)), wc = C.abre(maquina({ ...o, cliente: true }, C))
  assert.equal(ws.length, wc.length)      // o LDLib casa os widgets dos dois lados pela ordem
  const ms = ws.filter(w => w.f), mc = wc.filter(w => w.f); mc.forEach((w, i) => { assert.equal(w.f(), 0); w.v = ms[i].f() })
  assert.ok(ms.length == 5 && ms.every(w => !w.ve)); assert.deepEqual([...S.erros, ...C.erros], [])
  const t = {}; wc.filter(w => w.im && w.im.f).forEach(w => { const s = w.im.f(), k = Object.keys(C.g.G).find(k => C.g.G[k][0] == w.p[0] && C.g.G[k][1] == w.p[1]); t[k] = s.replace('%%', '%'); t[k + '_cor'] = (w.im.cor >>> 0).toString(16) })
  wc.find(w => w.p[2] == 5).im.draw(); t.luz = C.luz
  return Object.assign(t, { S })
}
const visor = t => [t.state.replace('gui.kubejs.ammo_matrix.state.', ''), t.percent, t.time, t.energy, t.use]

test('o script usa as posições do gerador', () => {
  const { G, J } = mundo(true).g
  assert.deepEqual([...G.status], GUI.status); assert.deepEqual([...G.texStatus], GUI.tex_status.slice(0, 2))
  for (const [js, py] of [['size', 'size'], ['energy', 'energy_bar'], ['pattern', 'pattern_slot'], ['grid', 'grid'], ['arrow', 'arrow'], ['output', 'output_slot'], ['count', 'count'], ['text', 'text']]) assert.deepEqual([...J[js]], JEI[py], js)
  assert.deepEqual([...J.texEnergy, ...J.texArrow], [...JEI.tex_energy_full.slice(0, 2), ...JEI.tex_arrow_full.slice(0, 2)])
})
test('nada se encosta: 49 slots, energia, progresso e visor dentro da tela', () => {
  const l = { energia: GUI.energy_bar, progresso: GUI.progress, visor: GUI.screen }, [W, H] = GUI.size, S = (n, x, y) => { l[n] = [x, y, 18, 18] }
  for (const n of ['pattern_slot', 'output_slot', 'speed_slot', 'energy_slot']) S(n, ...GUI[n])
  for (let i = 0; i < 9; i++) { S('grid' + i, GUI.grid[0] + 18 * (i % 3), GUI.grid[1] + 18 * Math.floor(i / 3)); S('mao' + i, GUI.hotbar[0] - 1 + 18 * i, GUI.hotbar[1] - 1); for (let r = 0; r < 3; r++) S('inv' + r + i, GUI.inv[0] - 1 + 18 * i, GUI.inv[1] - 1 + 18 * r) }
  const k = Object.keys(l); assert.equal(k.length, 52)
  k.forEach((a, i) => { const [x, y, w, h] = l[a]; assert.ok(x >= 3 && y >= 3 && x + w <= W - 3 && y + h <= H - 3, a + ' fora'); k.slice(i + 1).forEach(b => { const [X, Y, Q, Z] = l[b]; assert.ok(x + w <= X || X + Q <= x || y + h <= Y || Y + Z <= y, a + ' em cima de ' + b) }) })
})
test('as peças escondidas da textura não aparecem na tela nem se encostam', () => {
  const [W, H] = GUI.size, p = ['tex_energy_full', 'tex_progress_full', 'tex_ph_speed', 'tex_ph_energy'].map(n => GUI[n]); p.push([GUI.tex_status[0], GUI.tex_status[1], 29, 5])
  p.forEach(([x, y, w, h], i) => { assert.ok((x >= W || y >= H) && x + w <= 256 && y + h <= 256); p.slice(i + 1).forEach(([X, Y, Q, Z]) => assert.ok(x + w < X || X + Q < x || y + h < Y || Y + Z < y)) })
  assert.deepEqual(GUI.tex_energy_full.slice(2), GUI.energy_bar.slice(2)); assert.deepEqual(GUI.tex_progress_full.slice(2), GUI.progress.slice(2))
})
test('os textos cabem nos painéis em inglês, português e espanhol', () => {
  const { G, E } = mundo(true).g
  for (const l of IDIOMAS) {
    const T = LANG(l), cabe = (s, w, o) => assert.ok(s && larg(s) <= w, `${l} ${o}: "${s}" tem ${s && larg(s)} px e cabem ${w}`)
    for (const k of ['recipe', 'output', 'upgrades']) cabe(T['gui.kubejs.ammo_matrix.' + k], G[k][2], k)
    E.forEach(e => cabe(T['gui.kubejs.ammo_matrix.state.' + e[0]], G.state[2], e[0]))
    cabe(T['block.kubejs.ammo_matrix'], GUI.status[0] - GUI.title[0] - 4, 'título')
  }
  // o maior de cada número: 8 Speed Upgrades gastam 10.000 FE/t; sem upgrades o lote dura 16,7 s
  for (const [s, w] of [['400k/400k FE', G.energy[2]], ['-10,000 FE/t', G.use[2]], ['100%', G.percent[2]], ['105.3 s', G.time[2]]]) assert.ok(larg(s) <= w, s)
  for (const k of Object.keys(G).filter(k => G[k].length == 3)) { const c = ['output', 'upgrades'].includes(k) ? GUI.module : k == 'recipe' ? [GUI.pattern_slot[0] + 20, 0, 42, 999] : GUI.screen; assert.ok(G[k][0] >= c[0] && G[k][0] + G[k][2] <= c[0] + c[2] && G[k][1] + 9 <= c[1] + c[3], k) }
})
test('trabalhando: progresso, tempo que falta, energia e consumo', () => {
  const t = tela({ s: 'WORKING', p: 65, fe: 264000, lote: 1000 })
  assert.deepEqual(visor(t), ['working', '61%', '2.0 s', '264k/400k FE', '-1,000 FE/t']); assert.equal(t.state_cor, 'ff55ff55'); assert.deepEqual(t.luz, [148, 216, 5, 5]); assert.ok(!t.S.buscas)
  assert.deepEqual([t.recipe, t.output, t.upgrades], ['recipe', 'output', 'upgrades'].map(k => 'gui.kubejs.ammo_matrix.' + k))
})
test('sem energia no meio do lote e antes de começar', () => {
  const meio = tela({ s: 'WAITING', p: 65, fe: 400, lote: 1000 }); assert.deepEqual(visor(meio), ['no_power', '61%', '2.0 s', '400/400k FE', '1,000 FE/t']); assert.equal(meio.use_cor, 'ffff5a50')
  const antes = tela({ s: 'IDLE', fe: 400, falta: 'energia' }); assert.deepEqual(visor(antes), ['no_power', '', '', '400/400k FE', '1,000 FE/t']); assert.ok(antes.S.mexeu); assert.deepEqual(antes.luz, [156, 216, 5, 5])
  assert.deepEqual(visor(tela({ s: 'IDLE', fe: 0, falta: 'material' })), ['no_power', '', '', '0/400k FE', '0 FE/t'])
})
test('saída cheia e parada', () => {
  const cheia = tela({ s: 'IDLE', fe: 400000, falta: 'saida' }); assert.deepEqual(visor(cheia), ['output_full', '', '', '400k/400k FE', '0 FE/t']); assert.deepEqual(cheia.luz, [164, 216, 5, 5])
  const parada = tela({ s: 'IDLE', fe: 1500, falta: 'material' }); assert.deepEqual(visor(parada), ['idle', '', '', '1.5k/400k FE', '0 FE/t']); assert.deepEqual(parada.luz, [140, 216, 5, 5])
})
test('a máquina é lida uma vez por tick e a receita procurada a cada 5', () => {
  const S = mundo(false), ms = S.abre(maquina({ s: 'IDLE', fe: 5, falta: 'saida' }, S)).filter(w => w.f); S.leu = S.buscas = 0
  for (let i = 0; i < 20; i++) { S.t++; ms.forEach(w => w.f()) }
  assert.equal(S.leu, 20); assert.equal(S.buscas, 4)
})
test('a tela de outra máquina fica como está', () => { const S = mundo(false); assert.equal(S.abre({ getDefinition: () => ({ id: () => 'kubejs:torre_monitoramento' }) }).length, 0) })
