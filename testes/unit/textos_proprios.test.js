// Todo texto próprio do pack tem inglês, espanhol e português: nomes e descrições de objetos e blocos, avisos dos scripts, telas,
// nomes de chefes e os espaços de idioma. Um texto novo sem tradução reprova aqui.
// As missões já são cobertas por testes/py/test_idiomas.py. Os nomes dos outros mods (Doomsday Decoration e os demais) ficam fora:
// têm as suas próprias provas.
const { test, describe } = require('node:test'), assert = require('node:assert/strict'), fs = require('fs'), path = require('path'), vm = require('vm')
const PACK = path.join(__dirname, '../../pack'), K = path.join(PACK, 'kubejs'), GEN = path.join(__dirname, '../../scripts/gen_textos.js')
if (!process.execArgv.includes('--expose-internals')) test('textos próprios nos três idiomas', () => {      // gen_textos.js usa o leitor de código que o Node traz por dentro
  const env = { ...process.env }; delete env.NODE_TEST_CONTEXT
  const r = require('node:child_process').spawnSync(process.execPath, ['--expose-internals', '--no-warnings', __filename], { env, encoding: 'utf8' }); assert.equal(r.status, 0, r.stdout + r.stderr)
})
else {
const G = require(GEN), le = p => (fs.existsSync(p) ? JSON.parse(fs.readFileSync(p, 'utf8')) : null), IDIOMAS = ['es_es', 'pt_br']
const letras = t => /[A-Za-z]{3}/.test(String(t).replace(/§.|%\d?\$?s/g, ''))

// ---------- o que pode ficar igual ao inglês: nomes próprios, marcas, calibres e palavras que são as mesmas. Texto novo aqui só com motivo ----------
const IGUAIS = new Set([
  // nomes do pack e dos mods que o glossário deixa em inglês
  'Extras', 'Normal', '☣ Apocalypse Survival', 'Apocalypse Survival', 'Round Assembler', 'Ammo Refill: ', 'Ammo Refill Card', 'Ammo Refill Card (interface)', 'Monitoring Tower', 'Laboratory Zero', 'Project Lazarus', '9 · Project Lazarus',
  'Blueprints', 'Blueprint: Monitoring Tower', 'ExtendedAE', 'Fluix', 'Dragonfly', 'IMS', 'Ranger', 'Claymores', '§7Weaponized Infantry-Tracking Heavy Extermination', '§7Weaponized Infantry-Tracking Heavy Extermination Rig.', '.22 Winchester Magnum', "Daffa's Phone Battery",
  // a mesma palavra no outro idioma
  'Buses', 'Cables', 'Jetpack', 'Interface', 'Circuit Slicer', 'Capacitor', 'Elite', 'Laser', 'Hotel', 'Radio', 'HOSPITAL', 'DIESEL', 'METAL', 'NADINE: Oh.', 'TOBY: No.', 'REESE: Terrible.', 'ABEL: No.', 'NORA: No.', 'RENNER: No.', 'PRIYA: No.', 'PRIYA: Sam.', 'ODELL: ...Honk.', 'TRAN: ...',
  // pessoas, lugares e indicativos da história; placas pintadas no cenário
  'LARKIN RELAY', 'HARROW BASIN', '1st Cordon', '2nd Cordon', 'Ashe & Son', 'Tamarack Field', 'C Block', 'Camp Ellery', 'Dennis Ashe', 'Carol Dunn', 'Neil Osborne', 'Paul Dunn', 'Pearl, Duchess, Gravy', 'The Seventh Night', 'THE SEVENTH NIGHT',
  '- ODELL', 'DOYLE', 'PINE', 'LABORATORY', 'ZERO', '10:00 VANCE', 'KOVALIK', '- LUND', 'SITE BELOW', 'BASIN GARRISON', 'BASIN RADIO', 'LARKIN', 'C BLOCK', 'WEEMS', 'BASIN STONE', 'BIRCH', 'HOLLOW', 'MEDEVAC 2', 'TAMARACK FIELD', 'HANGAR 1', 'HANGAR 2', 'CINDER GAP',
  'The Second Shift', 'Medevac 2', 'Highfield', 'Site Below', '- D. Boyle, C Block', 'SGT. AMOS TILLERY'])
const podeIgual = t => IGUAIS.has(t) || /^Round Assembler Recipe: /.test(t)
// objetos que o jogador não vê como objeto: ícones da tela do Ammo Refill e peças do modelo da torre (sem item, invisíveis)
const SEM_NOME = /^item\.kubejs\.ar_|^block\.kubejs\.torre_peca_/

// ---------- os espaços do pack; apocalypse_nombres guarda nomes de outros mods e tem a sua prova ----------
const PASTAS = fs.readdirSync(path.join(K, 'assets')).filter(n => /^apocalypse|^kubejs$/.test(n) && n != 'apocalypse_nombres').map(n => [n, path.join(K, 'assets', n, 'lang')])
for (const p of fs.readdirSync(path.join(PACK, 'resourcepacks'))) if (/^Apocalypse Survival - /.test(p) && fs.existsSync(path.join(PACK, 'resourcepacks', p, 'assets'))) for (const n of fs.readdirSync(path.join(PACK, 'resourcepacks', p, 'assets'))) PASTAS.push([p + '/' + n, path.join(PACK, 'resourcepacks', p, 'assets', n, 'lang')])
const LANG = PASTAS.filter(([, d]) => fs.existsSync(d)).map(([n, d]) => ({ n, en: le(path.join(d, 'en_us.json')), es_es: le(path.join(d, 'es_es.json')), pt_br: le(path.join(d, 'pt_br.json')) }))
const TUDO = Object.fromEntries(['en', ...IDIOMAS].map(i => [i, Object.assign({}, ...LANG.map(l => l[i]))]))
// chaves sem tradução ou iguais ao inglês. Numa placa a frase traduzida pode ocupar menos linhas: vale se a placa inteira tem texto
function faltas(en, tr, nome) {
  const r = [], placa = k => /^apocalypse\.sign\..*\.\d$/.test(k) && [1, 2, 3, 4].some(n => String(tr[k.replace(/\d$/, n)] || '').trim())
  for (const k in en) { if (!(k in tr) || !String(tr[k]).trim() && String(en[k]).trim() && !placa(k)) r.push(`${nome}: falta ${k} (${en[k]})`); else if (tr[k] === en[k] && letras(en[k]) && !podeIgual(en[k])) r.push(`${nome}: em inglês ${k} (${en[k]})`) }
  return r
}

// ---------- os objetos que os scripts registram, com nome e descrição ----------
function mudo(n) { const f = function () {}; return new Proxy(f, { get: (t, p) => p === Symbol.toPrimitive ? () => 0 : p === 'prototype' ? t.prototype : p === Symbol.iterator ? function* () {} : p === 'length' ? 0 : p === 'toString' ? () => n : mudo(n), apply: () => mudo(n), construct: () => mudo(n), set: () => true, has: () => true }) }
class Texto { constructor(k, s) { this.k = k; this.s = s; this.partes = [] } append(o) { this.partes.push(o); return this } }
const CORES = 'black darkBlue darkGreen darkAqua darkRed darkPurple gold gray darkGray blue green aqua red lightPurple yellow white'.split(' ')
CORES.concat('bold italic underlined strikethrough obfuscated color noColor withStyle copy'.split(' ')).forEach(c => { Texto.prototype[c] = function () { return this } })
function registrados(extra) {
  const T = { of: s => (s instanceof Texto ? s : new Texto(null, String(s))), translate: k => new Texto(k), translatable: k => new Texto(k), string: s => new Texto(null, s), literal: s => new Texto(null, s), empty: () => new Texto(null, ''), join: () => new Texto(null, '') }
  CORES.forEach(c => { T[c] = s => T.of(s) })
  const regs = [], erros = [], objetos = []; let arquivo = ''
  const g = { console: { log() {}, info() {}, warn() {}, error() {} }, Text: T, Component: T, global: {}, Java: { loadClass: mudo, extend: () => mudo('x'), to: a => a }, Platform: { isClientEnvironment: () => false, isLoaded: () => true, isForge: () => true },
    StartupEvents: new Proxy({}, { get: (t, p) => (p === 'registry' ? (tipo, f) => regs.push([arquivo, String(tipo).replace('minecraft:', ''), f]) : () => {}) }), JsonIO: { read: p => le(path.join(PACK, p)), readString: p => fs.readFileSync(path.join(PACK, p), 'utf8'), write() {} } }
  const ctx = vm.createContext(new Proxy(g, { has: (t, p) => (typeof p === 'string' && !(p in globalThis)) || p in t, get: (t, p) => (p in t ? t[p] : p === Symbol.unscopables ? undefined : p in globalThis ? globalThis[p] : mudo(String(p))) }))
  const d = path.join(K, 'startup_scripts'), ordem = c => Number((c.match(/^\/\/ *priority: *(-?\d+)/m) || [0, 0])[1])
  fs.readdirSync(d).filter(f => f.endsWith('.js')).map(f => [f, fs.readFileSync(path.join(d, f), 'utf8')]).concat(extra || []).sort((a, b) => ordem(b[1]) - ordem(a[1]) || (a[0] < b[0] ? -1 : 1))
    .forEach(([f, c]) => { arquivo = f; try { vm.runInContext(c, ctx, { filename: f }) } catch (e) { erros.push(f + ': ' + e.message) } })
  for (const [f, tipo, fn] of regs) {
    const cria = id => {
      id = String(id); const o = { f, tipo, id: id.includes(':') ? id : 'kubejs:' + id, dicas: [] }; objetos.push(o)
      const b = new Proxy(function () {}, { get: (t, q) => (q === Symbol.toPrimitive ? () => '' : q === 'displayName' || q === 'formattedDisplayName' ? n => { o.nome = n; return b } : q === 'translationKey' ? n => { o.chave = n; return b } : q === 'tooltip' ? x => { o.dicas.push(...(Array.isArray(x) ? x : [x])); return b } : q === 'item' ? h => { if (typeof h === 'function') h(b); return b } : () => b), apply: () => b })
      return b
    }
    try { fn(new Proxy({}, { get: (t, p) => (p === 'create' || p === 'createCustom' ? cria : mudo(String(p))) })) } catch (e) { erros.push(f + ' (' + tipo + '): ' + e.message) }
  }
  return { objetos: objetos.filter(o => !/sound|point_of|particle|block_entity/.test(o.tipo)), erros }
}
function faltasDeObjetos(objetos) {
  const r = []
  for (const o of objetos) {      // o item de um bloco usa o nome do bloco
    const k = (o.nome instanceof Texto && o.nome.k) || o.chave || ({ entity_type: 'entity', mob_effect: 'effect' }[o.tipo] || o.tipo) + '.' + o.id.replace(':', '.')
    if (!SEM_NOME.test(k)) for (const i of IDIOMAS) { const t = TUDO[i][k] || (o.tipo == 'item' && TUDO[i][k.replace(/^item/, 'block')]), en = typeof o.nome === 'string' ? o.nome : TUDO.en[k]; if (!t || !t.trim()) r.push(`${o.f}: ${k} sem nome em ${i}`); else if (t === en && letras(t) && !podeIgual(t)) r.push(`${o.f}: ${k} com o nome em inglês em ${i} (${t})`) }
    const solta = d => (d instanceof Texto ? d.partes.concat(d.k ? [] : [d.s]).some(solta) : typeof d === 'string' && letras(d))
    for (const d of o.dicas) { if (solta(d)) r.push(`${o.f}: ${o.id} com descrição fixa em inglês: ${d instanceof Texto ? d.s : d}`); if (d instanceof Texto && d.k) for (const i of ['en', ...IDIOMAS]) if (!(d.k in TUDO[i])) r.push(`${o.f}: ${o.id} usa ${d.k}, que falta em ${i}`) }
  }
  return r
}

// ---------- o texto dos scripts ----------
const CLAVES = (() => { const c = { global: {} }; vm.runInNewContext(fs.readFileSync(path.join(K, 'startup_scripts/textos_claves.js'), 'utf8'), c); return c.global.TXT_CLAVES })()
const FONTES = ['startup_scripts', 'server_scripts', 'client_scripts'].flatMap(d => fs.readdirSync(path.join(K, d)).filter(f => f.endsWith('.js')).map(f => [d, f, fs.readFileSync(path.join(K, d, f), 'utf8')]))
// texto que o jogador lê e que não passa por uma chave
let NOMES = null      // o nome de um objeto já é conferido no objeto
function faltasDeScript(d, f, c) {
  NOMES = NOMES || new Set(registrados().objetos.map(o => o.nome))
  const r = []
  if (!G.NO.test(f) && !G.TRILINGUE(c)) {
    const t = {}, q = G.convierte(c, G.parteDe(f), {}, t, { sueltos: G.SUELTOS[d + '/' + f] })
    if (q.n) r.push(`${f}: ${q.n} texto(s) direto(s) no chat, na dica ou no JEI sem Text.translate`)
    for (const x in t) if (!(x in CLAVES) && !NOMES.has(x)) r.push(`${f}: "${x}" sem chave em textos_claves.js (rode scripts/gen_textos.js)`)
  }
  c.split('\n').forEach((l, i) => {
    if (/^\s*\/\//.test(l)) return
    // JSON de texto montado à mão: nomes de mobs, linhas de objeto, comandos title
    for (const m of l.matchAll(/["']?\btext["']?: ?(["'])((?:(?!\1).)*)\1/g)) if (letras(m[2].replace(/' \+.*?\+ '/g, '')) && !JSON_FIXO.has(m[2])) r.push(`${f}:${i + 1}: texto fixo "${m[2]}"`)
    for (const m of l.matchAll(/displayname "([^"]*)"|objectives add [^{]*"([^"]*)"/g)) r.push(`${f}:${i + 1}: placar com nome fixo "${m[1] || m[2]}"`)
    // o aviso chega numa variável: tem de passar por global.TR
    if (/\.(tell|displayClientMessage|setStatusMessage)\(Text\.of\((?:'[^']*' \+ )?[a-z]\w*(?: \+ [^)]*)?\)/.test(l) && f !== 'historia_mundo.js') r.push(`${f}:${i + 1}: mostra uma variável sem global.TR: ${l.trim().slice(0, 100)}`)
  })
  return r
}
// "[Lazarus]" é um título, igual nos três idiomas e nas missões; o painel de dias só aparece com o cinturão desligado e os dados dele são lidos por código
const JSON_FIXO = new Set(['[Lazarus] ', '§eDay §f'])

describe('textos próprios', () => {
  test('todo espaço do pack tem espanhol e português completos', () => {
    assert.ok(LANG.length > 25, 'só ' + LANG.length + ' espaços')
    const r = []
    for (const l of LANG) if (l.en && Object.keys(l.en).length) for (const i of IDIOMAS) r.push(...(l[i] ? faltas(l.en, l[i], l.n + '/' + i) : [`${l.n}: sem ${i}.json`]))
    for (const l of LANG.filter(q => /^apocalypse|^kubejs$/.test(q.n))) r.push(...Object.keys(l.es_es || {}).filter(k => !(k in (l.pt_br || {}))).map(k => `${l.n}: ${k} só em espanhol`), ...Object.keys(l.pt_br || {}).filter(k => !(k in (l.es_es || {}))).map(k => `${l.n}: ${k} só em português`))
    assert.deepEqual(r, [])
  })
  test('todo objeto e bloco dos scripts tem nome e descrição nos três idiomas', () => {
    const { objetos, erros } = registrados(); assert.deepEqual(erros, []); assert.ok(objetos.length > 1000, 'só ' + objetos.length)
    assert.deepEqual(faltasDeObjetos(objetos), [])
  })
  test('nenhum aviso, dica ou tela dos scripts fica fora das chaves', () => { assert.deepEqual(FONTES.flatMap(x => faltasDeScript(...x)), []) })
  test('toda chave da tabela de textos existe nos três idiomas', () => {
    const r = []; for (const [t, k] of Object.entries(CLAVES)) for (const i of IDIOMAS) if (!(k in TUDO[i])) r.push(`${k} (${t}) em ${i}`)
    assert.deepEqual(r, [])
  })
  test('os minichefes do pack têm nome nos três idiomas: o Apotheosis procura o nome como chave', () => {
    const d = path.join(K, 'data/apotheosis/minibosses/overworld'), nomes = fs.readdirSync(d).map(f => le(path.join(d, f)).name).filter(Boolean); assert.ok(nomes.length >= 5)
    assert.deepEqual(nomes.flatMap(n => IDIOMAS.filter(i => !TUDO[i][n] || TUDO[i][n] === n).map(i => n + ' em ' + i)), [])
  })
})
describe('a prova pega o que aparecer sem tradução', () => {
  test('bloco sem nome, objeto com nome só em inglês e descrição fixa', () => {
    const { objetos } = registrados([['zz_novo.js', "StartupEvents.registry('block', e => { e.create('apocalypse:novo_muro').hardness(1) }); StartupEvents.registry('item', e => { e.create('novo_item').displayName('New Thing').tooltip('§7Does something new.').tooltip(Text.translate('apocalypse.objetos.nao_existe')) })"]])
    const r = faltasDeObjetos(objetos).join('\n')
    for (const q of [/block\.apocalypse\.novo_muro sem nome em es_es/, /block\.apocalypse\.novo_muro sem nome em pt_br/, /item\.kubejs\.novo_item sem nome/, /descrição fixa em inglês: §7Does something new/, /nao_existe, que falta em pt_br/]) assert.match(r, q)
  })
  test('aviso novo, texto de tabela, nome de mob e aviso numa variável', () => {
    const p = c => faltasDeScript('server_scripts', 'novo.js', c).length
    for (const c of ["p.tell('Something new happened')", "const A = ['Something new happened here']", "e.n({ CustomName: JSON.stringify({ text: 'Big Boss' }) })", 'function a(p, msg) { p.tell(Text.of(msg)) }', "s.runCommandSilent('title @a title {\"text\":\"Run away\"}')"]) assert.ok(p(c) > 0, c)
    assert.equal(p("p.tell(Text.translate('apocalypse.avisos.died', n))"), 0); assert.equal(p('function a(p, msg) { p.tell(Text.of(global.TR(msg))) }'), 0)
  })
  test('chave sem tradução e chave deixada em inglês', () => { assert.deepEqual(faltas({ a: 'New text', b: 'Other text', c: 'Monitoring Tower', d: '9 mm' }, { b: 'Other text', c: 'Monitoring Tower', d: '9 mm' }, 'x'), ['x: falta a (New text)', 'x: em inglês b (Other text)']) })
})
}
