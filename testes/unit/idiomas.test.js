// idiomas.js (cliente): completa o idioma escolhido com o que existe nos irmãos dele. Carregado direto do pack, sem o jogo.
const { test } = require('node:test')
const assert = require('node:assert/strict')
const fs = require('fs')
const path = require('path')
const vm = require('vm')

const RAIZ = path.join(process.env.APOC_RAIZ || path.join(__dirname, '..', '..'), 'pack', 'kubejs')

// mods = {espaço: {idioma: {chave: texto}}}; pack = o mesmo, para kubejs/assets. Devolve o que o script acrescentou e os erros
function roda(idioma, mods, pack, emUso) {
  const ouve = {}, posto = {}, erros = []
  class RL { constructor(n, p) { this.n = n; this.idioma = p.slice(5, -5) } }
  const pacote = {
    getNamespaces: () => Object.keys(mods),
    getResource: (_, rl) => { const t = (mods[rl.n] || {})[rl.idioma]; return t ? { get: () => ({ t, close() {} }) } : null }
  }
  const classes = {
    'net.minecraft.resources.ResourceLocation': RL,
    'net.minecraft.server.packs.PackType': { CLIENT_RESOURCES: 0 },
    'net.minecraft.locale.Language': { loadFromJson: (f, poe) => Object.keys(f.t).forEach(k => poe(k, f.t[k])) }
  }
  vm.runInNewContext(fs.readFileSync(path.join(RAIZ, 'client_scripts', 'idiomas.js'), 'utf8'), {
    Java: { loadClass: n => classes[n] },
    Client: { options: { languageCode: emUso || idioma }, getResourcePackRepository: () => ({ getSelectedPacks: () => [{ open: () => pacote }] }) },
    JsonIO: { read: p => { const m = p.match(/assets\/(\w+)\/lang\/(\w+)\.json/); return ((pack || {})[m[1]] || {})[m[2]] || null } },
    ClientEvents: { lang: (i, f) => { ouve[i] = f }, tick() {} },
    console: { info() {}, error: e => erros.push(String(e)) }
  })
  if (ouve[idioma]) ouve[idioma]({
    add(n, k, v) {
      if (!n || !k || !v) throw new Error('Invalid namespace, key or value: [' + [n, k, v] + ']') // como o KubeJS 2001.6.5
      posto[k] = v
    }
  })
  return { posto, erros }
}

test('completa o que falta e respeita o que o idioma já tem', () => {
  const r = roda('es_ar', { create: { es_ar: { a: 'propio' }, es_es: { a: 'ajeno', b: 'de España' } } })
  assert.deepEqual(r, { posto: { b: 'de España' }, erros: [] })
})

test('usa primeiro o país mais próximo', () => {
  assert.equal(roda('es_ar', { x: { es_es: { a: 'es' }, es_mx: { a: 'mx' }, es_uy: { a: 'uy' } } }).posto.a, 'uy')
})

test('regressão: texto vazio de um mod não interrompe o resto (ModernFix)', () => {
  const r = roda('es_ar', { modernfix: { es_mx: { vazio: '', bom: 'texto' } }, create: { es_es: { b: 'rueda' } } }, { apocalypse: { es_es: { q: 'Día cero' } } })
  assert.deepEqual(r, { posto: { bom: 'texto', b: 'rueda', q: 'Día cero' }, erros: [] })
})

test('textos do pack chegam a todos os países, e o português de Portugal usa o do Brasil', () => {
  const pack = { apocalypse: { es_es: { q: 'Día cero' }, pt_br: { q: 'Dia zero' } } }
  for (const i of ['es_mx', 'es_ar', 'es_uy', 'es_cl', 'es_ec', 'es_ve']) assert.equal(roda(i, {}, pack).posto.q, 'Día cero', i)
  assert.equal(roda('pt_pt', {}, pack).posto.q, 'Dia zero')
})

test('só trabalha para o idioma em uso', () => {
  assert.deepEqual(roda('es_ar', { x: { es_es: { a: 'es' } } }, {}, 'en_us').posto, {})
})

test('regressão: trocar de idioma renova o livro de quests, e a janela uma vez só', () => {
  let limpezas = 0, janelas = 0, existe = true, vista = 'horda1', pendente = false, tick
  const classe = n => ({ getName: () => n })
  const livro = { getClass: () => classe('dev.ftb.mods.ftblibrary.ui.ScreenWrapper'), getGui: () => ({ getViewedQuest: () => vista, viewQuest: q => { vista = q }, open: q => { vista = q; pendente = false }, getClass: () => classe('dev.ftb.mods.ftbquests.client.gui.quests.QuestScreen') }) }
  const outra = { getClass: () => classe('net.minecraft.client.gui.screens.PauseScreen') }
  const Client = { options: { languageCode: 'en_us' }, screen: livro, tela: null, getOverlay() { return this.tela } }
  vm.runInNewContext(fs.readFileSync(path.join(RAIZ, 'client_scripts', 'idiomas.js'), 'utf8'), {
    Client, console: { info() {}, error: e => assert.fail(e) }, ClientEvents: { lang() {}, tick: f => { tick = f } },
    Java: { loadClass: () => ({ exists: () => existe, INSTANCE: { clearCachedData() { limpezas++ }, refreshGui() { janelas++; vista = null; pendente = true } } }) }
  })
  const quero = (l, j, m) => { tick(); assert.deepEqual([limpezas, janelas], [l, j], m) }
  quero(0, 0, 'ao entrar não há o que limpar')
  Client.options.languageCode = 'pt_br'; Client.tela = {}; Client.screen = outra
  quero(0, 0, 'ainda carregando')
  Client.tela = null
  quero(1, 0, 'limpa o livro, a janela não está aberta')
  Client.screen = null; quero(1, 0)
  Client.screen = livro; quero(1, 1, 'abriu: monta outra')
  if (pendente) vista = null // no primeiro tick da janela nova o mod restaura o capítulo e fecha a quest (QuestScreen.tick)
  assert.equal(vista, 'horda1', 'a quest que estava aberta continua aberta')
  quero(1, 1, 'só uma vez')
  Client.options.languageCode = 'es_ar'; existe = false; quero(1, 1, 'sem mundo aberto não faz nada')
  existe = true; quero(1, 1, 'livro novo já nasce no idioma certo')
})
