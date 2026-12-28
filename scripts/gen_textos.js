// Pasa a claves de idioma los textos escritos en los scripts del pack. Corre al final, sobre la version armada (como scripts/gen_idiomas.py con las quests).
//   node --expose-internals --no-warnings scripts/gen_textos.js pack/kubejs [--escribe] [--claves CARPETA] [--falta]
// --escribe cambia los scripts y suma las claves a assets/apocalypse/lang/en_us.json; --claves deja un en_us.json por parte para traducir; --falta lista lo que hay que pasar a mano
// Tres casos: (1) el texto va directo a chat, tooltip o JEI: se cambia por Text.translate; (2) sale de una tabla y termina en un tooltip: pasa por global.TR;
// (3) lo dibuja una pantalla propia, que solo acepta cadenas: pasa por global.TS, que lo busca en el idioma del jugador (textos.js).
// 'Uno ' + n + ' dos' queda como "Uno %1$s dos". Un texto con singular y plural da dos claves. La clave sale de las primeras palabras: si el ingles cambia mucho, cambia la clave y se nota.
const fs = require('fs'), path = require('path'), acorn = require('internal/deps/acorn/acorn/dist/acorn')
const COLOR = 'of black darkBlue darkGreen darkAqua darkRed darkPurple gold gray darkGray blue green aqua red lightPurple yellow white string literal'.split(' ')
const NO = /receita|projetos\.js|zz_|selftest|unific|tiers_armas|idiomas\.js|^textos|ambientacao\.js|^valle_|^a_(valle|mapa|lugares)|_datos\.js|^zonas_sonido|^personas_(mente|cuerpo|quince|vidas)/, PALABRA = /[A-Za-z][a-z]{2,}/, TECNICO = /^(\[|execute |playsound |particle |scoreboard |gamerule |title |effect |dbg |ambience_mini|erro|minecraft:|kubejs:|[a-z_0-9]+:[a-z_0-9\/]+$)/
const PARTE = [[/_jei\.js$/, 'jei'], [/classes/, 'clases'], [/estatisticas/, 'estadisticas'], [/torre_monitoramento/, 'torre'], [/ammo_refill/, 'recarga'], [/hud|senses/, 'hud'], [/_itens\.js$|amuleto|armas_eventos|ammo_matrix\.js/, 'objetos'], [/./, 'avisos']]
// palabras que en el pack solo aparecen en textos internos en portugues o español
const OTRA = /\b(das|dos|de|los|las|una|uma|em|con|sem|para|fora|zona|vermelha|negra|areia|cascalho|fundo|profundo|mundo|respuesta|hilo|perfil|plano|valle|nacer|rueda|toca)\b/i
// textos cortos o armados de a pedazos que ninguna regla general distingue de un dato interno
const SUELTOS = { 'server_scripts/lazaro.js': ['The pustules shield Patient Zero. Kill the %1$s glowing pustules!', 'Patient Zero flies into a rage. Every hit infects you!', '%1$s died'],
  'server_scripts/drone_wither.js': ['Blocks of Steel %1$s/4', 'Encased Fans %1$s/4'], 'startup_scripts/cinturon.js': ['DAY %1$s', 'TONIGHT', 'HORDE-%1$s'],
  'client_scripts/classes.js': ['%1$s free', '1 free', '1 point', '%1$s points'], 'client_scripts/estatisticas.js': ['details'], 'server_scripts/torre_monitoramento.js': ['● NO POWER', '● OFF', '● IN COMBAT', '● ACTIVE', 'No FE', ' §8· saves %1$s%%'],
  'startup_scripts/torre_monitoramento.js': ['AI: §f%1$s', 'AI: §8locked', 'RS: §f%1$s', '%1$s: On', 'north', 'east', 'south', 'west'],
  'server_scripts/classes.js': ['%1$s day', '%1$s days', '%1$s hour', '%1$s hours', '%1$s day and %2$s hour', '%1$s day and %2$s hours', '%1$s days and %2$s hour', '%1$s days and %2$s hours'] }
// lo que se queda en inglés a propósito: nombres de personas y lugares, y mensajes que solo ve quien arma la historia o el operador
const PROPIOS = new Set(['Marisol Vega', 'Pete Gorman', 'June Pask', 'Odell Pruitt', 'Toby Pruitt', 'Nadine Haddad', 'Imelda Farrow', 'Stan Kovalik', 'Hal Pickering', 'Walter Deegan', 'Arlo Kessinger', 'Ana Reyes', 'Dot Boyle',
  'Lonnie Reese', 'Rosa Vitale', 'Renata Sayre', 'Ruth Marsh', 'Caleb Marsh', 'Nora Whitlock', 'Abel Crane', 'Tess Moody', 'Cinder Gap', '9 Mill Street', 'Camp Ellery'])
const INTERNOS = new Set(['%1$s: no such step %2$s', '%1$s: no such person %2$s', '%1$s: unknown condition %2$s', '%1$s: no such mark %2$s', '%1$s: nobody to hand it to', '%1$s: no such place %2$s', '%1$s: asks for a step that does not exist, %2$s',
  '%1$s: a decision needs two options or more', '%1$s: depends on a step that does not exist', '%1$s: `alterna` goes in both steps', '%1$s: asks for %2$s, which may never happen', '%1$s: %2$s can die and the step has no way out for that',
  '%1$s: missing text %2$s', 'mark %1$s: no such place %2$s', 'mark %1$s: missing text %2$s', 'door %1$s: missing text %2$s', 'person %1$s: no such place %2$s', 'search at %1$s', 'old marks', 'standing at %1$s', 'map note at %1$s',
  'No such place, or the valley is still being worked out', 'No spot yet: go to the place first', 'No such step', 'Story reset',
  'wet %1$s cold %2$s rain in %3$s drips %4$s steam %5$s ash %6$s %7$s %8$s error %9$s'])
// un archivo que ya trae sus textos en tres idiomas se resuelve solo
const TRILINGUE = c => /\bes(_es)?['"]?\s*:\s*[\[{'"]/.test(c) && /\bpt(_br)?['"]?\s*:\s*[\[{'"]/.test(c)
const parteDe = f => PARTE.find(p => p[0].test(f))[1]
// las funciones por donde pasa todo el texto de cada pantalla. Si una cambia de forma, el conversor corta y avisa
const EMBUDO = { 'client_scripts/estatisticas.js': [['function estTxt(o, texto, cor) {', '$&\n  texto = global.TS(texto)'], ['function estQuebra(texto) {', '$&\n  texto = global.TS(texto)'], ['lista.add(Text.of(t))', 'lista.add(Text.of(global.TS(t)))']],
  'client_scripts/classes.js': [['function ccTxt(g, texto, x, y, w, h, cor, tipo, larg) {', '$&\n  texto = global.TS(texto)'], ['function ccQuebra(texto) {', '$&\n  texto = global.TS(texto)'], ['l.add(Text.of(t))', 'l.add(Text.of(global.TS(t)))']],
  'server_scripts/ammo_refill.js': [['return Text.of(s)[AR_CORES', 'return Text.of(global.TR(s))[AR_CORES']],
  'startup_scripts/torre_monitoramento.js': [['setSupplier(() => String(fn()))', 'setSupplier(() => global.TS(fn()))'], ['lista.add(Text.of(String(t)))', 'lista.add(Text.of(global.TS(t)))']] }
function convierte(codigo, parte, claves, tabla, extra) {
  tabla = tabla || {}
  const sueltos = (extra && extra.sueltos) || [], nombres = (extra && extra.nombres) || {}, previas = (extra && extra.previas) || {}, ya = {}
  Object.keys(previas).forEach(k => { if (k.startsWith(`apocalypse.${parte}.`)) ya[previas[k]] = k })      // un texto que ya tenia clave la conserva
  const pantalla = /^(estadisticas|clases|torre|recarga)$/.test(parte), ast = acorn.parse(codigo, { ecmaVersion: 2022, sourceType: 'script', allowReturnOutsideFunction: true }), cambios = [], hechos = new Set(), listas = {}, usados = new Set()
  const src = n => codigo.slice(n.start, n.end)
  // una expresion de texto -> variantes: [{ cond, piezas: [string | nodo] }]
  const piezas = n => n.type == 'Literal' && typeof n.value == 'string' ? [n.value] : n.type == 'TemplateLiteral' ? n.quasis.flatMap((q, i) => [q.value.cooked, ...(n.expressions[i] ? [n.expressions[i]] : [])])
    : n.type == 'BinaryExpression' && n.operator == '+' && textual(n) ? [...piezas(n.left), ...piezas(n.right)] : [n]
  const textual = n => n.type == 'Literal' ? typeof n.value == 'string' : n.type == 'TemplateLiteral' ? true : n.type == 'BinaryExpression' && n.operator == '+' && (textual(n.left) || textual(n.right))
  const clave = t => {
    const s = t.replace(/§./g, '').replace(/%\d\$s/g, ' ').replace(/%%/g, ' ').toLowerCase().normalize('NFD').replace(/[^a-z0-9]+/g, ' ').trim().split(' ').slice(0, 6).join('_') || 'texto'
    if (ya[t]) { claves[ya[t]] = t; return ya[t] }
    const libre = k => (claves[k] === undefined || claves[k] == t) && (previas[k] === undefined || previas[k] == t)
    let k = `apocalypse.${parte}.${s}`; for (let i = 2; !libre(k); i++) k = `apocalypse.${parte}.${s}_${i}`
    claves[k] = t; return k
  }
  function hace(n, directo) {
    if (n.type == 'ArrayExpression') return n.elements.forEach(e => e && hace(e, directo))
    if (n.type == 'ConditionalExpression') { hace(n.consequent); hace(n.alternate); return }
    if (n.type == 'Identifier' && listas[n.name]) { usados.add(n.name); return }
    if (!textual(n)) { if (directo && !/^(Text\.|global\.T[RS]|\(|\w+ =>)/.test(src(n)) && !hechos.has(n.start) && n.type != 'Literal' && n.type != 'ArrowFunctionExpression' && n.type != 'CallExpression') { hechos.add(n.start); cambios.push([n.start, n.end, `global.TR(${src(n)})`]) } return }
    if (hechos.has(n.start)) return
    const r = arma(piezas(n)); if (r) { hechos.add(n.start); cambios.push([n.start, n.end, r]) }
  }
  function arma(p) {
    const i = p.findIndex(q => typeof q != 'string' && q.type == 'ConditionalExpression' && [q.consequent, q.alternate].some(b => textual(b) && PALABRA.test(piezas(b).filter(x => typeof x == 'string').join(' '))))
    if (i >= 0) { const q = p[i], v = b => arma([...p.slice(0, i), ...piezas(b), ...p.slice(i + 1)]); const a = v(q.consequent), b = v(q.alternate); return a && b && `(${src(q.test)} ? ${a} : ${b})` }
    let t = '', args = []
    for (const q of p) if (typeof q == 'string') t += q.replace(/%/g, '%%'); else { args.push(q.type == 'Literal' || /^(String|Number|Math\.\w+)\(/.test(src(q)) ? `String(${src(q)})` : `global.TR(${src(q)})`); t += `%${args.length}$s` }
    const limpio = t.replace(/§./g, '').replace(/%\d\$s/g, ' ')
    if (!PALABRA.test(limpio) || TECNICO.test(limpio.trim())) return null
    return `Text.translate('${clave(t)}'${args.map(a => ', ' + a).join('')})`
  }
  const nombre = c => c.type == 'MemberExpression' && !c.computed ? c.property.name : null
  function anda(n, f) { if (!n || typeof n.type != 'string') return; f(n); for (const k in n) { const v = n[k]; if (Array.isArray(v)) v.forEach(x => x && anda(x, f)); else if (v && typeof v.type == 'string') anda(v, f) } }
  const evento = [] // rangos de ItemEvents.tooltip y JEIEvents.information
  anda(ast, n => { if (n.type == 'VariableDeclarator' && n.init && n.id.name) listas[n.id.name] = n.init; if (n.type == 'CallExpression' && n.callee.type == 'MemberExpression' && /^(ItemEvents\.(modifyT|t)ooltip|JEIEvents\.information)$/.test(src(n.callee))) evento.push([n.start, n.end]) })
  anda(ast, n => {
    if (n.type != 'CallExpression' || !n.arguments.length) return
    const m = nombre(n.callee), obj = n.callee.object && src(n.callee.object), en = evento.some(e => n.start > e[0] && n.end < e[1])
    if (obj == 'Text' && COLOR.includes(m)) hace(n.arguments[0])
    else if (m == 'append' && textual(n.arguments[0])) hace(n.arguments[0])
    else if (['tell', 'setStatusMessage', 'tooltip'].includes(m)) n.arguments.forEach(a => hace(a, m == 'tooltip'))
    else if (en && ['add', 'addItem', 'addAdvanced', 'addToAll'].includes(m) && n.arguments[1]) hace(n.arguments[1])
  })
  usados.forEach(u => { if (listas[u] && listas[u].type == 'ArrayExpression') hace(listas[u]) })
  cambios.sort((a, b) => b[0] - a[0]); let r = codigo
  for (const [a, b, t] of cambios) r = r.slice(0, a) + t + r.slice(b)
  // lo que queda son datos de tablas y pantallas: se anotan para TR y TS. Fuera los avisos de consola y los errores
  // comandos title: {"text":"Mother Sample"} pasa a {"translate":clave}; con un numero en el medio lleva "with"
  r = r.replace(/"text":"([A-Z][a-z][^"'{}]*?)(?:' \+ ([\w.()]+) \+ ')?"/g, (m, t, x) => x ? `"translate":"${clave(t + '%1$s')}","with":["' + ${x} + '"]` : `"translate":"${clave(t)}"`)
    .replace(/"text":"([a-z]{3,} [^"'{}]*)"/g, (m, t) => `"translate":"${clave(t)}"`)
  const falta = [], arbol = acorn.parse(r, { ecmaVersion: 2022, allowReturnOutsideFunction: true }), fuera = []; codigo = r
  anda(arbol, n => { if (n.type == 'ThrowStatement' || (n.type == 'CallExpression' && /^(console\.\w+|\w*(Erro|erro|Error|Log|Avisa)|global\.\w*(Erro|erro)|Java\.loadClass|(Text|Component)\.translat\w+|[\s\S]*\.(put\w*|getCompound|getList|getString|contains|remove|runCommand\w*|displayName)|event\.(shaped|shapeless|recipes.*))$/.test(src(n.callee)))) fuera.push([n.start, n.end]) })
  const visto = new Set()
  anda(arbol, n => {
    if (!textual(n) || fuera.some(f => n.start >= f[0] && n.end <= f[1]) || visto.has(n.start)) return
    const junta = q => { visto.add(q.start); if (q.type == 'BinaryExpression' && textual(q)) { junta(q.left); junta(q.right) } }; junta(n)
    let t = '', k = 0; for (const q of piezas(n)) t += typeof q == 'string' ? q.replace(/%/g, '%%') : `%${++k}$s`
    const limpio = t.replace(/§./g, '').replace(/%\d+\$s/g, ' ').replace(/%%/g, '%').trim(), visible = pantalla ? /[A-Z][a-z]|[a-z]{2,} [a-z]{2,}|^[+-]\d/ : /§|[a-z]{3,},? [a-z]{2,}|[A-Z][a-z]+ [A-Z]/
    if (!/^(On|Off)$/.test(limpio) && (!PALABRA.test(limpio) || TECNICO.test(limpio) || OTRA.test(limpio) || !visible.test(t.replace(/%\d+\$s/g, ' ')) || /[ãõçáéíóúâêô]|[{}_\/\\]|^\w*[a-z][A-Z]\w*$|\w+\.\w+\.\w+|^[A-Z_]+$/.test(limpio))) return
    const cod = (t.match(/^(§.)+/) || [''])[0], q = t.slice(cod.length)       // los colores del principio no hacen otro texto
    if (/^(?:[\w.$]*[a-z.][A-Z][\w.$]*(?: |$))+$/.test(limpio)) return      // una lista de clases de Java
    if (k > 0 && limpio.length < 4 || PROPIOS.has(q) || INTERNOS.has(q)) return
    tabla[q] = nombres[q] || clave(q); falta.push(t)      // el nombre de un objeto ya tiene su clave
  })
  sueltos.forEach(q => { tabla[q] = clave(q); falta.push(q) })
  return { codigo: r, n: cambios.length, falta }
}
function embudo(c, f) {
  for (const [a, b] of EMBUDO[f] || []) {
    const nuevo = b.replace('$&', () => a); if (c.split(nuevo).length == 2) continue        // ya estaba hecho
    if (c.split(a).length != 2) throw new Error(`${f}: no encuentro una vez "${a}"`)
    c = c.replace(a, () => nuevo)
  }
  return c
}
module.exports = { NO, SUELTOS, PROPIOS, INTERNOS, convierte, parteDe, TRILINGUE, embudo, EMBUDO }
if (require.main === module) {
  const A = process.argv.slice(2), K = A[0], op = x => A.includes(x), dir = op('--claves') && A[A.indexOf('--claves') + 1], P = {}, T = {}; let faltan = 0, total = 0
  const lee = p => fs.existsSync(p) ? JSON.parse(fs.readFileSync(p, 'utf8')) : {}, previas = lee(path.join(K, 'assets/apocalypse/lang/en_us.json'))
  if (dir && fs.existsSync(dir)) for (const q of fs.readdirSync(dir)) Object.assign(previas, lee(path.join(dir, q, 'en_us.json')))
  const nombres = {}; for (const n of fs.readdirSync(path.join(K, 'assets'))) { const l = path.join(K, 'assets', n, 'lang/en_us.json'); if (fs.existsSync(l)) for (const [k, v] of Object.entries(JSON.parse(fs.readFileSync(l, 'utf8')))) if (/^(item|block)\./.test(k)) nombres[v] = k }
  for (const d of ['startup_scripts', 'server_scripts', 'client_scripts']) for (const f of fs.readdirSync(path.join(K, d)).sort()) {
    if (!f.endsWith('.js') || NO.test(f)) continue
    const parte = parteDe(f), p = path.join(K, d, f), texto = fs.readFileSync(p, 'utf8')
    if (TRILINGUE(texto)) { console.log(`${d[0]} ${f}: ya trae sus idiomas`); continue }
    const r = convierte(texto, parte, P[parte] = P[parte] || {}, T, { sueltos: SUELTOS[d + '/' + f], nombres, previas }); total += r.n; faltan += r.falta.length
    let c = r.codigo
    c = embudo(c, d + '/' + f)
    acorn.parse(c, { ecmaVersion: 2022, allowReturnOutsideFunction: true })
    if (op('--escribe') && c != fs.readFileSync(p, 'utf8')) fs.writeFileSync(p, c)
    if (r.n || r.falta.length) console.log(`${d[0]} ${f}: ${r.n} a clave, ${r.falta.length} por tabla`)
    if (op('--falta')) r.falta.forEach(t => console.log('     ' + t.slice(0, 140)))
  }
  const json = o => JSON.stringify(Object.fromEntries(Object.entries(o).sort()), null, 2) + '\n'
  for (const q in P) if (dir && Object.keys(P[q]).length) { fs.mkdirSync(path.join(dir, q), { recursive: true }); fs.writeFileSync(path.join(dir, q, 'en_us.json'), json(P[q])) }
  if (op('--escribe')) fs.writeFileSync(path.join(K, 'startup_scripts/textos_claves.js'), '// priority: 9000\n// Generado por scripts/gen_textos.js: no editar. Texto en ingles -> clave\nglobal.TXT_CLAVES = ' + JSON.stringify(T, null, 1) + '\n')
  if (op('--escribe')) { const l = path.join(K, 'assets/apocalypse/lang/en_us.json'), o = fs.existsSync(l) ? JSON.parse(fs.readFileSync(l, 'utf8')) : {}; fs.mkdirSync(path.dirname(l), { recursive: true }); Object.assign(o, ...Object.values(P))
    const todo = ['startup_scripts', 'server_scripts', 'client_scripts'].flatMap(d => fs.readdirSync(path.join(K, d)).filter(f => f.endsWith('.js')).map(f => fs.readFileSync(path.join(K, d, f), 'utf8'))).join('\n')
    for (const k in o) if (new RegExp('^apocalypse\\.(' + [...new Set(PARTE.map(q => q[1]))].join('|') + ')\\.').test(k) && !todo.includes(`'${k}'`) && !todo.includes(`"${k}"`)) delete o[k]      // claves de una corrida anterior que ya nadie usa
    fs.writeFileSync(l, json(o)) }
  console.log('partes:', Object.entries(P).map(([k, v]) => k + ' ' + Object.keys(v).length).join(', '), '| convertidos', total, '| por tabla', faltan)
}
