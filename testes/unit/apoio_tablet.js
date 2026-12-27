// Desenha a tela do Field Tablet sem abrir o jogo: carrega os scripts de pack/ e anota cada comando de desenho.
// As larguras de letra em dados/larguras_fonte.json saem da fonte do pack.
const fs = require('node:fs'), path = require('node:path'), vm = require('node:vm')
const KUBE = path.join(__dirname, '../../pack/kubejs')
const LARGURAS = JSON.parse(fs.readFileSync(path.join(__dirname, 'dados/larguras_fonte.json'), 'utf8'))
const largura = t => [...String(t)].reduce((a, c) => a + (LARGURAS[c] || LARGURAS[c.normalize('NFD')[0]] || 6), 0)
const lang = l => JSON.parse(fs.readFileSync(path.join(KUBE, 'assets/apocalypse_tablet/lang', l + '.json'), 'utf8'))

function tela(idioma, mapa, livro, quests) {
  const textos = Object.assign({}, lang('en_us'), lang(idioma)), enviados = [], erros = []
  const g = { ops: [], fora: [], cor: null, pilha: [], m: [0, 0, 1],
    pose() { return this }, pushPose() { this.pilha.push(this.m.slice()) }, popPose() { this.m = this.pilha.pop() },
    translate(x, y) { this.m = [this.m[0] + x * this.m[2], this.m[1] + y * this.m[2], this.m[2]] }, scale(e) { this.m[2] *= e },
    fill(...a) { this.ops.push(['r', ...a]) }, setColor(...c) { this.cor = c }, blit(...a) { this.ops.push(['i', String(a[0]), ...a.slice(1), this.cor]) },
    drawWordWrap(f, t, x, y, larg, c) {
      const px = this.m[0] + x * this.m[2], py = this.m[1] + y * this.m[2], e = this.m[2], a = this.ops.at(-1)
      // a sombra é a mesma palavra, desenhada antes e um ponto ao lado: conta uma vez só
      if (a && a[0] === 't' && a[1] === t && Math.abs(a[2] - px - e) < 1e-6 && Math.abs(a[3] - py - e) < 1e-6) { this.ops.pop(); if (this.fora.at(-1) && this.fora.at(-1).op === a) this.fora.pop() }
      const op = ['t', t, px, py, c >>> 0], fim = px + largura(t) * e
      this.ops.push(op)
      if (fim > 372 || px < 6 || py < 4 || py + 8 > 222) this.fora.push({ op, txt: `${t} (${Math.round(px)}, ${Math.round(py)}) até ${Math.round(fim)}` })
    } }
  const java = {
    'net.minecraft.client.resources.language.I18n': { get: (k, a) => { if (!(k in textos)) throw new Error('falta o texto ' + k); let i = 0; return textos[k].replace(/%%|%s/g, m => (m === '%%' ? '%' : a[i++])) } },
    // como no jogo: chave sem texto volta igual, e % não é formatado
    'net.minecraft.locale.Language': { getInstance: () => ({ getOrDefault: k => (livro && livro[k]) || k }) },
    'net.minecraft.resources.ResourceLocation': function (n) { this.toString = () => n },
    'com.mojang.blaze3d.systems.RenderSystem': { enableBlend() {} },
    'dev.ftb.mods.ftbquests.net.SubmitTaskMessage': function (id) { this.sendToServer = () => enviados.push(['marca', id]) },
    'dev.ftb.mods.ftbquests.net.ClaimAllRewardsMessage': function () { this.sendToServer = () => enviados.push(['premios']) },
    'dev.ftb.mods.ftbquests.client.ClientQuestFile': { INSTANCE: quests ? { forAllQuests: fn => quests.forEach(fn) } : null, openGui: () => enviados.push(['livro']) }
  }
  const s = vm.createContext({
    global: {}, Java: { loadClass: n => { if (!java[n]) throw new Error('classe inesperada ' + n); return java[n] } }, console: { info() {}, error: m => erros.push(m) },
    StartupEvents: { registry() {} }, NetworkEvents: { dataReceived() {} }, Text: { of: t => String(t) },
    NBT: { compoundTag: () => ({ putString(k, v) { this[k] = v } }) },
    Client: { font: { width: largura }, player: { sendData: (c, t) => enviados.push([c, t.acao]) } }
  })
  const fonte = ['startup_scripts/tablet_campo.js', 'client_scripts/apoc_tela.js', 'client_scripts/tablet_campo.js'].map(f => fs.readFileSync(path.join(KUBE, f), 'utf8')).join('\n')
  vm.runInContext(fonte + '\n;Object.assign(this, { APT, TBC, tbcDesenha, tbcRecebe, aptTxt })', s)
  if (mapa) s.global.mapaAbrir = () => enviados.push(['mapa'])
  const quadro = (d, aba, ato) => {
    g.ops = []; g.fora = []; g.cor = null; s.APT.mx = s.APT.my = -1; s.APT.zonas = []
    s.TBC.d = d; s.TBC.aba = aba; s.TBC.ato = ato === undefined ? -1 : ato; s.TBC.pedido = Date.now()
    s.tbcDesenha(g, 0, 0)
    return { ops: g.ops, fora: g.fora.map(f => f.txt), textos: g.ops.filter(o => o[0] === 't').map(o => o[1]) }
  }
  const clica = (x, y) => { const z = s.APT.zonas.findLast(q => x >= q.x && y >= q.y && x < q.x + q.w && y < q.y + q.h); if (z) z.fn(); return !!z }
  return { s, g, enviados, erros, quadro, clica }
}

// tabCapitulos() de verdade, com um livro de mentira: caps = [{ titulo, sub, quests }]; en = textos do en_us.json
function capitulos(caps, en) {
  const erros = [], evento = new Proxy({}, { get: () => () => {} }), lista = a => ({ size: () => a.length, get: i => a[i] })
  const s = vm.createContext({
    global: { TABLET: {} }, console: { info() {}, error: m => erros.push(m) }, ItemEvents: evento, NetworkEvents: evento, PlayerEvents: evento, ServerEvents: evento,
    JsonIO: { readString: f => { if (!en || f !== 'kubejs/assets/apocalypse/lang/en_us.json') throw new Error('não era para ler ' + f); return JSON.stringify(en) } },
    eqpPremios: () => [],
    $EqpQuests: { INSTANCE: { forAllChapters: fn => caps.forEach(c => fn({ getRawTitle: () => c.titulo, getRawSubtitle: () => lista(c.sub ? [c.sub] : []), getQuests: () => [] })) } }
  })
  vm.runInContext(fs.readFileSync(path.join(KUBE, 'server_scripts/tablet_campo.js'), 'utf8') + '\n;this.saida = tabCapitulos()', s)
  return { l: JSON.parse(JSON.stringify(s.saida)).map(c => [c.n, c.nome, c.sub]), erros }
}

const NOMES = [['Day Zero', 'Survive the first week'], ['Scavengers', 'Exploration: cities, haunted buildings and radio'], ['Cogs', 'Create: the first machines and the tier 1 guns'], ['Steel and Oil', 'The Factory Must Grow: steel, oil and engines'],
  ['Dead Roads', 'Cars, planes, helicopters and expeditions'], ['War Engineering', 'Immersive Engineering: high voltage, industry and tier 3 guns'], ['Fortress', 'Base defense, hordes and hunts (the whole game)'], ['Laboratory', 'Mekanism: processing, chemistry, power and tier 4 guns'],
  ['The Network', 'Applied Energistics 2: storage, autocrafting and the Round Assembler'], ['Project Lazarus', 'Researching the cure: samples, vaccine and the Laboratory Zero signal'], ['Patient Zero', 'Laboratory Zero, the boss, the Definitive Cure and the Last Dawn']]
// a mesma forma que tabDados(player) manda
const DADOS = { dia: 12, horda: 2, premios: 3, ultimas: ['Blast furnace', 'Coke oven', 'Tier 1 guns'], novo: 0, nomeGrupo: 'Larkin Road',
  atos: NOMES.map(([nome, sub], n) => ({ n, nome, sub, feitas: n < 3 ? 10 : n === 3 ? 6 : 0, total: n < 3 ? 10 : 20, ok: n < 3 ? 1 : 0, tudo: n < 3 ? 1 : 0 })),
  obj: { id: 'A', t: 'First steel', desc: 'Smelt steel in the blast furnace. It runs on coal coke and it makes smoke and noise, so pick a place you can defend.', cap: 3, tarefas: [{ id: 'T1', t: 'Coal Coke', tem: 12, max: 12 }, { id: 'T2', t: 'Steel Ingot', tem: 5, max: 16 }], mais: 0 },
  grupo: [{ nome: 'Marta', on: 1, sinal: 1, dist: 240, rumo: 'NE' }, { nome: 'Ilan', on: 1, sinal: 0, motivo: 'radio' }, { nome: 'Desmond', on: 0, sinal: 0 }] }
module.exports = { tela, capitulos, lang, DADOS, LARGURAS, KUBE }
