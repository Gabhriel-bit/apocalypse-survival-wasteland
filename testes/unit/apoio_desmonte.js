// Quanto material se ganha ao desmontar um móvel e quanto custa fabricá-lo, com as tabelas e os scripts de pack/.
const fs = require('fs'), path = require('path'), vm = require('vm'), zlib = require('zlib')
const { carrega } = require('./ambiente')
const K = path.join(__dirname, '../../pack/kubejs'), S = path.join(K, 'server_scripts'), le = f => fs.readFileSync(f, 'utf8')

// cada item em material de base. O que não está aqui é material dele mesmo: se sai no desmonte, tem que entrar na receita
const VALE = [
  [/planks$/, { madeira: 1 }], [/^minecraft:stick$|rods\/wooden$/, { madeira: 0.5 }], [/wooden_slabs$|(oak|spruce|birch|jungle|acacia|mangrove|cherry)_slab$/, { madeira: 0.5 }],
  [/[_:]wool$/, { linha: 4 }], [/^minecraft:string$/, { linha: 1 }], [/[_:/]beds?$/, { madeira: 3, linha: 12 }],
  [/^minecraft:iron_nugget$/, { ferro: 1 / 9 }], [/^minecraft:iron_ingot$|ingots\/iron$|plates\/iron$|:iron_sheet$|:plate_iron$/, { ferro: 1 }],
  [/^minecraft:paper$/, { papel: 1 }], [/^minecraft:book$/, { papel: 3, couro: 1 }], [/glass_panes?(\/\w+)?$/, { vidro: 0.375 }], [/^minecraft:glass$|glass\/colorless$/, { vidro: 1 }]
]
const vale = id => (VALE.find(v => v[0].test(id)) || [0, { [id]: 1 }])[1]
const soma = l => l.reduce((t, [id, n]) => { const v = vale(id); for (const m in v) t[m] = (t[m] || 0) + v[m] * n; return t }, {})
// vários itens servem no mesmo lugar: conta o que há em todos, o mais barato
const menor = l => l.length ? l.reduce((a, b) => Object.fromEntries(Object.keys(a).filter(m => m in b).map(m => [m, Math.min(a[m], b[m])]))) : {}

let tabelas = null
function desmonte() {
  if (tabelas) return tabelas
  const nada = new Proxy(function () {}, { get: (t, k) => k === Symbol.toPrimitive ? () => '' : k === 'then' ? undefined : nada, apply: () => nada, construct: () => nada }), g = {}
  const c = { global: g, console, Java: { loadClass: () => nada } }
  for (const n of ['StartupEvents', 'ServerEvents', 'EntityEvents', 'PlayerEvents', 'BlockEvents', 'ItemEvents', 'NetworkEvents', 'Text', 'Item', 'Utils']) c[n] = nada
  vm.createContext(c)
  for (const f of ['startup_scripts/ruina_moveis.js', 'server_scripts/registro_datos.js', 'server_scripts/desarme_datos.js', 'server_scripts/desarme.js']) vm.runInContext(le(path.join(K, f)), c)
  return tabelas = { DES: g.DES, D: g.DESARME, ids: g.DES.ids }
}
// o máximo que sai, sem sorte de por meio: tudo no maior número, mais o prêmio do ofício, que é um a mais do que sai sempre
function rende(id) {
  const { DES, D } = desmonte(), r = DES.resto(id), max = l => l.map(q => [q[0], q[2]]), da = DES.da(id, r), m = {}
  const casos = [max(D.DA[r].golpe), max(da)]
  if (D.NIVEL.some(n => n.mas > 0)) da.filter(q => q[3] === 1).forEach(q => casos.push(max(da).concat([[q[0], 1]])))
  casos.map(soma).forEach(c => { for (const k in c) m[k] = Math.max(m[k] || 0, c[k]) })
  return m
}
const lucro = (custo, id) => Object.entries(rende(id)).filter(([m, n]) => n > (custo[m] || 0) + 1e-9).map(([m, n]) => m + ': custa ' + (custo[m] || 0) + ', devolve até ' + n)

// ---- receitas dos scripts do pack
const parte = t => { const m = /^(?:(\d+)x )?(.+)$/.exec(String(t)); return [m[2], Number(m[1] || 1)] }
const pilha = x => typeof x === 'string' ? parte(x) : [String(x.id || x.item || '?'), Number(x.n || x.count || 1)]
function doScript(arquivo) {
  const l = [], seg = new Proxy({}, { get: (t, k) => k === 'then' ? undefined : () => seg })
  const nota = (sai, pede) => { l.push({ sai: pilha(sai), pede }); return seg }, op = x => [].concat(x).map(i => soma([pilha(i)]))
  const ev = { shaped: (s, f, q) => nota(s, f.join('').split('').filter(c => c !== ' ').map(c => op(q[c]))), shapeless: (s, p) => nota(s, p.map(op)) }
  for (const k of ['smelting', 'blasting', 'smoking', 'campfireCooking', 'stonecutting']) ev[k] = (s, e) => nota(s, [op(e)])
  carrega(['server_scripts/' + arquivo], {}).dispara('ServerEvents.recipes', new Proxy(ev, { get: (t, k) => t[k] || (() => seg) }))
  return l
}
const custo = r => { const t = {}; r.pede.forEach(p => { const v = menor(p); for (const m in v) t[m] = (t[m] || 0) + v[m] / r.sai[1] }); return t }

// todo id que algum script do pack fabrica: [id, arquivo, linha]
function saidas() {
  const l = []
  for (const f of fs.readdirSync(S).filter(f => f.endsWith('.js') && !/_datos\.js$/.test(f))) {
    const t = le(path.join(S, f)), nomes = {}
    for (const m of t.matchAll(/(\w+) = '([a-z0-9_]+:[a-z0-9_/]*)'/g)) nomes[m[1]] = m[2]
    for (const m of t.matchAll(/\.(shaped|shapeless|smelting|blasting|smoking|campfireCooking|stonecutting)\(([^\[\]{}\n]{1,120}?),/g)) {
      const s = m[2].replace(/^Item\.of\(/, '').replace(/\b(\w+)\b(?=\s*(?:\+|$))/g, (x, n) => nomes[n] ? "'" + nomes[n] + "'" : x).replace(/'\s*\+\s*'/g, '')
      l.push([(/([a-z0-9_]+:[a-z0-9_/]+)/.exec(s) || [])[1] || '?' + s, f, m[0]])
    }
    for (const m of t.matchAll(/(?:results?|output): *[\[{][^\n]*/g)) for (const i of m[0].matchAll(/([a-z0-9_]+:[a-z0-9_/]+)/g)) l.push([i[1], f, m[0]])
  }
  return l
}

// ---- receitas dos jars dos mods, só leitura. APOC_JARS = pasta dos mods; o jar do jogo é procurado ao lado, como no CurseForge
function* zip(b) {
  let f = b.length - 22; while (f >= 0 && b.readUInt32LE(f) !== 0x06054b50) f--
  if (f < 0) return
  for (let n = b.readUInt16LE(f + 10), p = b.readUInt32LE(f + 16); n > 0; n--) {
    const modo = b.readUInt16LE(p + 10), tam = b.readUInt32LE(p + 20), ln = b.readUInt16LE(p + 28), o = b.readUInt32LE(p + 42), nome = b.toString('utf8', p + 46, p + 46 + ln)
    yield { nome, dado: () => { const i = o + 30 + b.readUInt16LE(o + 26) + b.readUInt16LE(o + 28), d = b.subarray(i, i + tam); return modo ? zlib.inflateRawSync(d) : d } }
    p += 46 + ln + b.readUInt16LE(p + 30) + b.readUInt16LE(p + 32)
  }
}
const JARS = process.env.APOC_JARS || '', temJars = !!JARS && fs.existsSync(JARS) && fs.readdirSync(JARS).some(f => /^create-1\.20\.1-/.test(f))
function dosJars() {
  const l = [], jogo = path.join(JARS, '../../../Install/versions/1.20.1/1.20.1.jar')
  const abre = b => { for (const e of zip(b)) {
    if (e.nome.endsWith('.jar')) abre(e.dado())
    else if (/^data\/[^/]+\/(recipes|tags\/items)\/.*\.json$/.test(e.nome)) try { l.push([e.nome, JSON.parse(e.dado().toString('utf8').replace(/^\uFEFF/, ''))]) } catch (x) { if (!(x instanceof SyntaxError)) throw x }
  } }
  for (const f of fs.readdirSync(JARS).filter(f => f.endsWith('.jar'))) abre(fs.readFileSync(path.join(JARS, f)))
  const comJogo = fs.existsSync(jogo); if (comJogo) abre(fs.readFileSync(jogo))
  return { l, comJogo }
}
const ENTRA = ['ingredient', 'ingredients', 'key', 'input', 'inputs', 'input0', 'input1', 'itemInput', 'chemicalInput', 'additives', 'base', 'addition', 'template', 'conditions', 'pattern', 'transitionalItem']
// uma receita de jar -> [{ sai: [id, n], pede: [[material...]] }], uma por item que sai
function receita(d) {
  const sai = [], op = x => Array.isArray(x) ? x.flatMap(op) : x.ingredient ? op(x.ingredient) : x.base ? op(x.base) : x.item || x.tag ? [soma([[x.item || x.tag, 1]])] : []
  const anda = (v, k) => { if (typeof v === 'string') { if (/^[a-z0-9_.-]+:[a-z0-9_/.-]+$/.test(v) && ['item', 'id', 'result', 'output', 'results'].includes(k)) sai.push([v, 1]) } else if (Array.isArray(v)) v.forEach(x => anda(x, k)); else if (v && typeof v === 'object') { const i = v.item || v.id; if (typeof i === 'string') sai.push([i, Number(v.count || v.amount || 1)]); else for (const q in v) anda(v[q], q) } }
  for (const k in d) if (!ENTRA.includes(k) && k !== 'type') anda(d[k], k)
  if (typeof d.count === 'number') sai.forEach(s => { if (typeof d.result === 'string') s[1] = d.count })
  let pede = []
  if (d.key && d.pattern) pede = d.pattern.join('').split('').filter(c => c !== ' ').map(c => op(d.key[c]))
  else for (const k of ENTRA.filter(k => !['key', 'pattern', 'conditions', 'chemicalInput'].includes(k) && d[k])) (k.endsWith('s') && Array.isArray(d[k]) ? d[k] : [d[k]]).forEach(x => { const o = op(x), n = Number(x.count || x.amount || 1); if (o.length) for (let i = 0; i < n; i++) pede.push(o) })
  return sai.map(s => ({ sai: s, pede }))
}
module.exports = { K, S, le, vale, soma, desmonte, rende, lucro, doScript, custo, saidas, temJars, dosJars, receita, ENTRA }
