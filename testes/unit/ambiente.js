// Carrega scripts do KubeJS no Node, sem o jogo, para testar a lógica pura deles.
//
//   const { carrega } = require('./ambiente')
//   const s = carrega(['server_scripts/tier_mundo.js'])
//   s.tierDoDia(90)                 // funções, const e let do topo do script
//   s.dispara('EntityEvents.death', evento)
//
// Os scripts são lidos direto de pack/kubejs: não há cópia da lógica nos testes. Java.loadClass devolve um objeto que
// aceita qualquer chamada; o teste troca só as classes que importam (opção `java`). O Node não tem as limitações do
// Rhino (const em função chamada várias vezes, Math.PI...): quem cobre isso é a bateria no servidor de verdade.
const fs = require('fs')
const path = require('path')
const url = require('url')
const vm = require('vm')

// APOC_RAIZ: testar outra worktree com estas mesmas provas
const RAIZ = path.join(process.env.APOC_RAIZ || path.join(__dirname, '..', '..'), 'pack', 'kubejs')

// Text.translate no inglês do pack, como um jogador em inglês vê. Sem a chave, devolve a chave: a prova percebe
let ingles = null
function traduz(chave, valores) {
  if (!ingles) {
    ingles = {}
    fs.globSync('assets/*/lang/en_us.json', { cwd: RAIZ }).forEach(a => Object.assign(ingles, JSON.parse(fs.readFileSync(path.join(RAIZ, a), 'utf8'))))
  }
  let i = 0
  return String(ingles[chave] || chave).replace(/%(?:(\d+)\$)?([sd%])/g, (m, n, c) => (c === '%' ? '%' : String((valores || [])[n ? n - 1 : i++])))
}

// aceita qualquer leitura, chamada ou new, e devolve outro igual
function curinga(nome) {
  const alvo = function () {}
  return new Proxy(alvo, {
    get(t, k) {
      if (k === Symbol.toPrimitive) return () => nome
      if (k === 'toString' || k === 'valueOf') return () => nome
      if (k === 'then') return undefined
      if (k === 'prototype') return t.prototype
      if (!(k in t)) t[k] = curinga(nome + '.' + String(k))
      return t[k]
    },
    set(t, k, v) { t[k] = v; return true },
    apply() { return curinga(nome + '()') },
    construct() { return curinga('new ' + nome) }
  })
}

// CompoundTag / persistentData
class Tag {
  constructor(o) { this.o = {}; Object.keys(o || {}).forEach(k => { this.o[k] = Tag.de(o[k]) }) }
  static de(v) {
    if (Array.isArray(v)) return new Lista(v.map(Tag.de))
    return v !== null && typeof v === 'object' && v.constructor === Object ? new Tag(v) : v
  }
  contains(k) { return k in this.o }
  remove(k) { delete this.o[k] }
  isEmpty() { return Object.keys(this.o).length === 0 }
  getAllKeys() { return Object.keys(this.o) }
  put(k, v) { this.o[k] = v }
  getCompound(k) { return this.o[k] instanceof Tag ? this.o[k] : new Tag() }
  getList(k) { return this.o[k] instanceof Lista ? this.o[k] : new Lista([]) }
  copy() { return new Tag(this.simples()) }
  simples() {
    const r = {}
    Object.keys(this.o).forEach(k => { const v = this.o[k]; r[k] = v instanceof Tag || v instanceof Lista ? v.simples() : v })
    return r
  }
}
['Int', 'Double', 'Long', 'Float', 'Byte', 'Short'].forEach(t => {
  Tag.prototype['get' + t] = function (k) { return typeof this.o[k] === 'number' ? (t === 'Double' || t === 'Float' ? this.o[k] : Math.trunc(this.o[k])) : 0 }
  Tag.prototype['put' + t] = function (k, v) { this.o[k] = v }
})
Tag.prototype.getString = function (k) { return typeof this.o[k] === 'string' ? this.o[k] : '' }
Tag.prototype.putString = function (k, v) { this.o[k] = String(v) }
Tag.prototype.getBoolean = function (k) { return !!this.o[k] }
Tag.prototype.putBoolean = function (k, v) { this.o[k] = !!v }

class Lista {
  constructor(l) { this.l = l || [] }
  size() { return this.l.length }
  add(v) { this.l.push(v); return true }
  getString(i) { return String(this.l[i]) }
  getCompound(i) { return this.l[i] }
  simples() { return this.l.map(v => (v instanceof Tag ? v.simples() : v)) }
}

// ItemStack
class Pilha {
  constructor(id, n, tag, extra) {
    this.id = id || 'minecraft:air'
    this.n = n === undefined ? 1 : n
    this.tag = tag instanceof Tag ? tag : tag ? new Tag(tag) : null
    this.dano = 0
    Object.assign(this, extra)
  }
  get nbt() { return this.tag }
  isEmpty() { return this.id === 'minecraft:air' || this.n <= 0 }
  getId() { return this.id }
  getItem() { return this.item || this }
  getCount() { return this.n }
  setCount(n) { this.n = n }
  shrink(n) { this.n -= n }
  getNbt() { return this.tag }
  getOrCreateTag() { if (!this.tag) this.tag = new Tag(); return this.tag }
  getOrCreateTagElement(k) { const t = this.getOrCreateTag(); if (!t.contains(k)) t.put(k, new Tag()); return t.getCompound(k) }
  getMaxStackSize() { return this.max || 64 }
  getDamageValue() { return this.dano }
  setDamageValue(d) { this.dano = d }
  getMaxDamage() { return this.maxDano || 0 }
  isDamageableItem() { return this.getMaxDamage() > 0 }
  copy() { return Object.assign(new Pilha(this.id, this.n, this.tag ? this.tag.copy() : null), { max: this.max, dano: this.dano, maxDano: this.maxDano, item: this.item }) }
  copyWithCount(n) { const c = this.copy(); c.n = n; return c }
  static get EMPTY() { return new Pilha('minecraft:air', 0) }
  static isSameItemSameTags(a, b) {
    const t = x => JSON.stringify(x.tag ? x.tag.simples() : {})
    return a.id === b.id && t(a) === t(b)
  }
}

// Armário de slots (IItemTransfer / Container)
class Caixa {
  constructor(n, itens) { this.s = Array.from({ length: n }, (_, i) => (itens && itens[i]) || Pilha.EMPTY) }
  getSlots() { return this.s.length }
  getContainerSize() { return this.s.length }
  getStackInSlot(i) { return this.s[i] }
  getItem(i) { return this.s[i] }
  setStackInSlot(i, p) { this.s[i] = p }
  setItem(i, p) { this.s[i] = p }
  extractItem(i, n) { const t = this.s[i].copyWithCount(Math.min(n, this.s[i].n)); this.s[i].n -= t.n; if (this.s[i].n <= 0) this.s[i] = Pilha.EMPTY; return t }
  insertItem(i, p) {
    const a = this.s[i]
    if (!a.isEmpty() && !Pilha.isSameItemSameTags(a, p)) return p
    const cabe = Math.min(p.n, p.getMaxStackSize() - (a.isEmpty() ? 0 : a.n))
    if (cabe <= 0) return p
    this.s[i] = p.copyWithCount(cabe + (a.isEmpty() ? 0 : a.n))
    return p.n === cabe ? Pilha.EMPTY : p.copyWithCount(p.n - cabe)
  }
  total() { return this.s.reduce((a, p) => a + (p.isEmpty() ? 0 : p.n), 0) }
}

class Optional {
  constructor(v) { this.v = v }
  isPresent() { return this.v !== undefined && this.v !== null }
  get() { return this.v }
  resolve() { return this }
}

function stages(lista) {
  const s = new Set(lista || [])
  return { has: k => s.has(k), add: k => { const novo = !s.has(k); s.add(k); return novo }, remove: k => s.delete(k), lista: () => [...s].sort() }
}

// servidor com relógio e dados salvos
function servidor(o) {
  o = o || {}
  const s = {
    persistentData: new Tag(o.dados), players: o.players || [], comandos: [], falas: [],
    tick: 0, tempo: (o.dia || 0) * 24000 + (o.hora || 0),
    getTickCount: () => s.tick,
    overworld: () => ({
      getDayTime: () => s.tempo, getSharedSpawnPos: () => ({ x: 0, y: 64, z: 0, getX: () => 0, getY: () => 64, getZ: () => 0 }),
      getLevelData: () => ({ getDayTime: () => s.tempo, getGameTime: () => s.tempo })
    }),
    runCommandSilent: c => { s.comandos.push(c) },
    tell: t => { s.falas.push(String(t)) }
  }
  return s
}

function carrega(arquivos, opcoes) {
  opcoes = opcoes || {}
  const ouvintes = {}
  const log = { info: [], warn: [], error: [] }
  const classes = {}
  const texto = t => {
    const o = { t: String(t), append: x => { o.t += String(x); return o }, toString: () => o.t }
    ;['black', 'darkBlue', 'darkGreen', 'darkAqua', 'darkRed', 'darkPurple', 'gold', 'gray', 'darkGray', 'blue', 'green', 'aqua', 'red', 'lightPurple', 'yellow', 'white', 'bold', 'italic', 'underlined'].forEach(c => { o[c] = () => o })
    return o
  }
  const grupo = nome => new Proxy({}, {
    get: (t, ev) => (...a) => {
      const fn = a[a.length - 1]
      const chave = nome + '.' + String(ev)
      ;(ouvintes[chave] = ouvintes[chave] || []).push({ filtro: a.length > 1 ? a[0] : null, fn })
    }
  })
  const contexto = {
    console: { info: m => log.info.push(String(m)), warn: m => log.warn.push(String(m)), error: m => log.error.push(String(m)), log: m => log.info.push(String(m)) },
    Java: { loadClass: n => {
      if (opcoes.java && n in opcoes.java) return opcoes.java[n]
      if (!classes[n]) classes[n] = curinga(n)
      return classes[n]
    } },
    JavaAdapter: curinga('JavaAdapter'),
    Platform: { isLoaded: () => true, isClientEnvironment: () => !!opcoes.cliente },
    Item: { of: (id, n) => (id instanceof Pilha ? id : new Pilha(id, n)), empty: Pilha.EMPTY },
    Text: { of: texto, translatable: texto, translate: (k, ...v) => texto(traduz(k, v)) },
    NBT: { compoundTag: () => new Tag(), i: v => v, toTagCompound: o => new Tag(o) },
    ResourceLocation: curinga('ResourceLocation')
  }
  ;['Ingredient', 'Block', 'Client', 'Fluid', 'Utils'].forEach(n => { contexto[n] = curinga(n) })
  ;['ServerEvents', 'EntityEvents', 'PlayerEvents', 'BlockEvents', 'ItemEvents', 'LevelEvents', 'StartupEvents', 'ClientEvents',
    'NetworkEvents', 'ForgeEvents', 'ForgeModEvents', 'MBDMachineEvents', 'JEIEvents', 'LDLibUI', 'WorldgenEvents', 'CommonAddedEvents',
    'MBDRecipeTypeEvents', 'MBDRegistryEvents', 'LootJS', 'MoreJSEvents', 'TimelessGunEvents'].forEach(g => { contexto[g] = grupo(g) })
  const barramento = grupo('eventBus'), forge = contexto.ForgeEvents; contexto.ForgeEvents = new Proxy({}, { get: (_, k) => (k === 'eventBus' ? () => barramento : forge[k]) })      // ouvir com prioridade: ForgeEvents.eventBus().addListener
  contexto.global = {}
  Object.assign(contexto, opcoes.globais)
  // textos.js: em inglês o texto passa igual
  ;['TR', 'TS'].forEach(k => { if (!contexto.global[k]) contexto.global[k] = t => t })
  if (!contexto.Text.translate) contexto.Text.translate = (k, ...v) => contexto.Text.of(traduz(k, v))
  vm.createContext(contexto)
  arquivos.forEach(a => {
    vm.runInContext(fs.readFileSync(path.join(RAIZ, a), 'utf8'), contexto, { filename: url.pathToFileURL(path.join(RAIZ, a)).href })   // URL: a cobertura do V8 ignora o resto
  })
  const lei = {
    ouvintes, log, global: contexto.global,
    // valor de qualquer nome do topo dos scripts (const e let também)
    v: nome => vm.runInContext(nome, contexto),
    roda: codigo => vm.runInContext(codigo, contexto),
    // como no KubeJS: event.cancel() corta a função ali mesmo, e os outros ouvintes do evento não rodam
    dispara: (ev, evento, filtro) => {
      const cancela = evento && evento.cancel, SAIDA = {}
      if (typeof cancela === 'function') evento.cancel = (...a) => { cancela.apply(evento, a); throw SAIDA }
      try {
        ;(ouvintes[ev] || []).filter(o => o.filtro === null || filtro === undefined || o.filtro === filtro).forEach(o => o.fn(evento))
      } catch (e) {
        if (e !== SAIDA) throw e
      } finally {
        if (typeof cancela === 'function') evento.cancel = cancela
      }
    },
    // Math.random devolve os números da lista, em ordem (o último se repete)
    sorteio: lista => {
      let i = 0
      contexto.__sorteio = () => lista[Math.min(i++, lista.length - 1)]
      vm.runInContext('Math.random = () => __sorteio()', contexto)
    }
  }
  return new Proxy(lei, { get: (t, k) => (k in t || typeof k !== 'string' || k === 'then' ? t[k] : t.v(k)) })
}

// valores criados dentro do contexto têm outro Array/Object: compara pelo conteúdo
const simples = v => JSON.parse(JSON.stringify(v))

module.exports = { carrega, curinga, simples, Tag, Lista, Pilha, Caixa, Optional, stages, servidor, traduz, RAIZ }
