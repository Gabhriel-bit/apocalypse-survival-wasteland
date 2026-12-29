// node --test testes/unit/gen_textos.test.js   (el conversor usa el lector de codigo que trae Node, por eso la prueba se vuelve a abrir con --expose-internals)
const { test } = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path'), vm = require('vm')
const PACK = path.join(__dirname, '../../pack/kubejs')
if (!process.execArgv.includes('--expose-internals')) test('conversor de textos', () => {
  const env = { ...process.env }; delete env.NODE_TEST_CONTEXT
  const r = require('child_process').spawnSync(process.execPath, ['--expose-internals', '--no-warnings', __filename], { env, encoding: 'utf8' }); assert.strictEqual(r.status, 0, r.stdout + r.stderr)
})
else {
const { convierte, parteDe, TRILINGUE } = require('../../scripts/gen_textos.js'), va = (c, p) => { const k = {}, t = {}, r = convierte(c, p || 'avisos', k, t); return { ...r, k, t } }
test('texto directo, con valores y con porcentaje', () => {
  let r = va("p.tell('§6Hello there')"); assert.strictEqual(r.codigo, "p.tell(Text.translate('apocalypse.avisos.hello_there'))"); assert.strictEqual(r.k['apocalypse.avisos.hello_there'], '§6Hello there')
  r = va("p.tell('Night ' + (n + 1) + ' of 3, 50% done')"); assert.ok(r.codigo.includes('global.TR((n + 1))') || r.codigo.includes('global.TR(n + 1)'), r.codigo); assert.deepStrictEqual(Object.values(r.k), ['Night %1$s of 3, 50%% done'])
})
test('un texto agregado con append tambien pasa a clave', () => { const r = va("p.tell(Text.of('Crafting of ').append(nome).append(' requested from the network'))"); assert.ok(r.codigo.endsWith(".append(nome).append(Text.translate('apocalypse.avisos.requested_from_the_network')))"), r.codigo) })
test('singular y plural son dos claves', () => { const r = va("p.tell('Coated: ' + n + (n == 1 ? ' round left' : ' rounds left'))"); assert.strictEqual(Object.keys(r.k).length, 2); assert.ok(/\(n == 1 \? Text/.test(r.codigo)) })
test('un titulo por comando pasa a translate', () => { const r = va(`s.run('title @a title {"text":"Mother Sample","color":"red"}'); s.run('title @a subtitle {"text":"World tier ' + n + '","color":"red"}')`); assert.ok(r.codigo.includes('"translate":"apocalypse.avisos.mother_sample"')); assert.ok(r.codigo.includes(`"with":["' + n + '"]`), r.codigo) })
test('los avisos de consola y los ids no se tocan', () => { const c = "console.error('Something went wrong here'); x = 'minecraft:iron_ingot'; throw 'Bad thing happened'"; const r = va(c); assert.strictEqual(r.codigo, c); assert.deepStrictEqual(r.t, {}) })
test('una lista de clases de Java no es un texto', () => { assert.deepStrictEqual(va("x = 'FenceBlock StairBlock cloth.StripCurtainBlock'").t, {}); assert.strictEqual(Object.keys(va("x = 'Bent Rail over there'").t).length, 1) })
test('dos textos distintos nunca comparten clave', () => { const r = va("p.tell('One two three four five six A'); p.tell('One two three four five six B')"); assert.strictEqual(Object.keys(r.k).length, 2) })
test('lo que no ve el jugador no recibe clave: etiquetas, comandos, depuracion y portugues interno', () => {
  const r = va("d.put('Lore', l); p.server.runCommandSilent('effect give ' + n + ' infinite 0 true'); x = 'Z3 Zona vermelha'; y = 'fora das zonas'; z = '     dbg piv=' + a + ' pa=' + b; w = { 'areia_negra': 1 }", 'torre'); assert.deepStrictEqual(r.t, {})
})
test('bonos cortos, textos sueltos y nombres de objeto que ya tienen clave', () => {
  const k = {}, t = {}; convierte("const a = ['+2 hearts', '+15% speed', 'Field Tablet']", 'clases', k, t, { sueltos: ['%1$s free'], nombres: { 'Field Tablet': 'item.kubejs.tablet' } })
  assert.deepStrictEqual(Object.keys(t).sort(), ['%1$s free', '+15%% speed', '+2 hearts', 'Field Tablet']); assert.strictEqual(t['Field Tablet'], 'item.kubejs.tablet'); assert.ok(!Object.values(k).includes('Field Tablet'))
})
test('un archivo con sus tres idiomas se saltea', () => { assert.ok(TRILINGUE("const Z = { en: 'A', es: 'Rueda', pt: 'Uma boia' }")); assert.ok(!TRILINGUE("const Z = { en: 'A' }")) })
// como en el juego: I18n.get formatea aunque no le pasen valores, y con un %1$s o un % suelto devuelve "Format error: ..."
const I18n = L => ({ exists: k => k in L, get: k => { const t = k in L ? L[k] : k; return /%(?!%)/.test(t.replace(/%%/g, '')) ? 'Format error: ' + t : t.replace(/%%/g, '%') } })
function juego(T, L) {
  const c = { global: { TXT_CLAVES: T }, Text: { of: s => ({ s: String(s), append(o) { this.s += o.s; return this } }), translate: (k, a) => ({ s: '<' + k + (a ? ':' + a.map(x => x.s || x).join(',') : '') + '>', gray() { this.cor = 'gray'; return this }, darkRed() { this.cor = 'darkRed'; return this }, bold() { this.negrita = true; return this } }) }, Client: { options: { languageCode: 'es_es' } }, Java: { loadClass: n => n.endsWith('.Language') ? { getInstance: () => ({ getOrDefault: k => k in L ? L[k] : k }) } : I18n(L) } }
  vm.createContext(c); for (const f of ['startup', 'client']) vm.runInContext(fs.readFileSync(path.join(PACK, f + '_scripts/textos.js'), 'utf8'), c); return c.global
}
test('TS traduce exacto, con molde, anidado y deja lo desconocido', () => {
  const g = juego({ 'Attack Damage': 'a', '+15%% reload speed': 'b', '%1$s: On': 'c', 'Zombies': 'd' }, { a: 'Daño', b: '+15%% al recargar', c: '%1$s: activado', d: 'Zombis' })
  assert.strictEqual(g.TS('§6Attack Damage'), '§6Daño'); assert.strictEqual(g.TS('+15% reload speed'), '+15% al recargar'); assert.strictEqual(g.TS('§aZombies: On'), '§aZombis: activado'); assert.strictEqual(g.TS('Glock 17'), 'Glock 17'); assert.strictEqual(g.TS(12), '12')
})
test('los puntos de la clase salen en singular y plural en los tres idiomas', () => {
  const T = {}; vm.runInNewContext(fs.readFileSync(path.join(PACK, 'startup_scripts/textos_claves.js'), 'utf8'), { global: T })
  const dice = l => { const g = juego(T.TXT_CLAVES, JSON.parse(fs.readFileSync(path.join(PACK, 'assets/apocalypse/lang/' + l + '.json'), 'utf8'))); return ['§7Cost: 1 point', '§eClick + twice to spend 2 points.', '1 free', '0 free'].map(t => g.TS(t)) }
  assert.deepStrictEqual(dice('en_us'), ['§7Cost: 1 point', '§eClick + twice to spend 2 points.', '1 free', '0 free'])
  assert.deepStrictEqual(dice('es_es'), ['§7Costo: 1 punto', '§eHaz clic dos veces en + para gastar 2 puntos.', '1 libre', '0 libres'])
  assert.deepStrictEqual(dice('pt_br'), ['§7Custo: 1 ponto', '§eClique duas vezes no + para gastar 2 pontos.', '1 livre', '0 livres'])
})
test('ningun texto con porcentaje o con valores sale como Format error, en ningun idioma', () => {
  const T = {}, D = path.join(PACK, 'assets/apocalypse/lang'); let n = 0
  vm.runInNewContext(fs.readFileSync(path.join(PACK, 'startup_scripts/textos_claves.js'), 'utf8'), { global: T })
  for (const f of fs.readdirSync(D)) {
    const L = JSON.parse(fs.readFileSync(path.join(D, f), 'utf8')), g = juego(T.TXT_CLAVES, L)
    for (const [ingles, k] of Object.entries(T.TXT_CLAVES)) {
      if (!ingles.includes('%') || !(k in L)) continue
      const x = g.TS(ingles.replace(/%\d\$s/g, '7').replace(/%%/g, '%')); n++
      assert.ok(!/Format error|%%|%\d\$s/.test(x), f + ' ' + k + ': ' + x)
    }
  }
  assert.ok(n > 40, 'solo ' + n)
})
test('la espera de dos dias y tres horas se traduce entera', () => { const g = juego({ '%1$s days': 'a', '%1$s hours': 'b', '%1$s days and %2$s hours': 'c' }, { a: '%1$s días', b: '%1$s horas', c: '%1$s días y %2$s horas' }); assert.strictEqual(g.TS('2 days and 3 hours'), '2 días y 3 horas'); assert.strictEqual(g.TS('3 hours'), '3 horas') })
test('el estado de la torre se traduce entero, tambien con la reparacion al lado', () => {
  const g = juego({ '● ACTIVE': 'a', '● IN COMBAT': 'b', ' §8· §6Auto Repair: §f%1$s §6pts left': 'c', ' §8· §cAuto Repair: no spare FE': 'd' }, { a: '● ACTIVA', b: '● EN COMBATE', c: ' §8· §6Reparación: faltan §f%1$s', d: ' §8· §cReparación: sin FE' })
  assert.strictEqual(g.TS('§a● ACTIVE'), '§a● ACTIVA'); assert.strictEqual(g.TS('§c● IN COMBAT §8· §6Auto Repair: §f120 §6pts left'), '§c● EN COMBATE §8· §6Reparación: faltan §f120'); assert.strictEqual(g.TS('§a● ACTIVE §8· §cAuto Repair: no spare FE'), '§a● ACTIVA §8· §cReparación: sin FE')
  assert.strictEqual(g.TS('Glock §8· Colt'), 'Glock §8· Colt')
})
test('los cuatro estados de la torre tienen clave', () => {
  const v = Object.values(JSON.parse(fs.readFileSync(path.join(PACK, 'assets/apocalypse/lang/en_us.json'), 'utf8'))), t = fs.readFileSync(path.join(PACK, 'server_scripts/torre_monitoramento.js'), 'utf8').match(/● [A-Z ]+/g)
  assert.strictEqual(t.length, 4); t.forEach(q => assert.ok(v.includes(q), q))
})
test('TR da un componente con la clave', () => { const g = juego({ 'Raw Serum': 'a' }, {}); const c = g.TR('§7Raw Serum'); assert.deepStrictEqual([c.s, c.cor], ['<a>', 'gray']); const d = g.TR('§4§lRaw Serum'); assert.deepStrictEqual([d.cor, d.negrita], ['darkRed', true]); assert.strictEqual(g.TR('Glock'), 'Glock'); assert.strictEqual(g.TR(3), '3') })
test('los scripts de verdad: todo compila y correrlo dos veces no cambia nada', () => {
  for (const d of ['startup_scripts', 'server_scripts', 'client_scripts']) for (const f of fs.readdirSync(path.join(PACK, d))) { if (!f.endsWith('.js')) continue; const r = va(fs.readFileSync(path.join(PACK, d, f), 'utf8'), parteDe(f)); assert.strictEqual(convierte(r.codigo, parteDe(f), {}, {}).codigo, r.codigo, f) }
})
test('el armado entero corrido dos veces deja los mismos archivos', () => {
  const os = require('os'), cp = require('child_process'), d = fs.mkdtempSync(path.join(os.tmpdir(), 'idi')), k = path.join(d, 'kubejs'); fs.cpSync(PACK, k, { recursive: true })
  const corre = () => cp.execFileSync(process.execPath, ['--expose-internals', '--no-warnings', path.join(__dirname, '../../scripts/gen_textos.js'), k, '--escribe']), foto = () => ['startup', 'server', 'client'].flatMap(x => fs.readdirSync(path.join(k, x + '_scripts')).map(f => fs.readFileSync(path.join(k, x + '_scripts', f), 'utf8'))).concat(fs.readFileSync(path.join(k, 'assets/apocalypse/lang/en_us.json'), 'utf8')).join('\0')
  try { corre(); const a = foto(); corre(); assert.ok(a === foto()) } finally { fs.rmSync(d, { recursive: true }) }
})
}
