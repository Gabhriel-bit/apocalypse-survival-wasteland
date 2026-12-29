// Revistar móveis: tabelas geradas e lógica do registro.js, sem o jogo.   node --test testes/unit/registro.test.js
const { test } = require('node:test'), assert = require('node:assert/strict'), fs = require('fs'), path = require('path'), vm = require('vm')
const D = path.join(__dirname, '../../pack/kubejs')
function carrega() {
  const ev = {}, g = {}, on = n => f => { ev[n] = f }
  const c = { global: g, Java: { loadClass: n => n }, console, BlockEvents: { rightClicked: on('clic'), placed: on('pone'), broken: on('rompe') }, PlayerEvents: { loggedOut: on('sale') }, ServerEvents: { loaded: on('abre') } }
  vm.createContext(c)
  for (const a of ['registro_datos.js', 'registro.js']) vm.runInContext(fs.readFileSync(path.join(D, 'server_scripts', a), 'utf8'), c)
  return Object.assign(c, { ev })
}
const C = carrega(), R = C.global.REGISTRO
const azar = s => () => (s = (s * 16807) % 2147483647) / 2147483647
const conta = (t, l, q, f, g) => { const a = azar(7); let k = 0; for (let i = 0; i < 20000; i++) if (C.regElige(R, t, q, f, a, l) === g) k++; return k }

test('todo móvel tem tabela, tempo e som, e nenhuma versão aberta pode ser revistada de novo', () => {
  for (const id in R.TIPO) {
    const t = R.TIPO[id]
    assert.ok(t === 'pista' || R.TABLA[t], t); assert.ok(R.MODO[t].t >= 20 && R.MODO[t].t <= 40, t)
    if (R.ABRE[id]) assert.equal(R.TIPO[R.ABRE[id]], undefined, R.ABRE[id])
  }
})
test('nenhuma tabela passa de 1000 com nenhum fim de casa, e cada grupo tem o seu arquivo', () => {
  for (const t in R.TABLA) {
    if (t.startsWith('armero')) continue                             // o fim da casa não mexe nele: soma 1000 em qualquer lugar
    const lugar = (t.split('|')[1] || '').split('.')[0], casa = ['', 'cocina', 'dormitorio', 'living', 'garaje', 'estudio', 'bano', 'lavadero'].includes(lugar)
    for (const f in R.FINAL) {
      let s = 0
      for (const g in R.TABLA[t]) { s += R.TABLA[t][g] * (casa ? C.regFactor(R, f, g) : 1); assert.ok(fs.existsSync(path.join(D, 'data/apocalypse/loot_tables/registro/grupo_' + g + '.json')), g) }
      assert.ok(s <= 1000, t + ' ' + f + ' ' + s)
    }
  }
})
test('os móveis baixos dos prédios (moveis_medida.js) se revistam como os do mod', () => {
  const s = fs.readFileSync(path.join(D, 'startup_scripts/moveis_medida.js'), 'utf8'), baixos = [...s.matchAll(/^  b\('(\w+)'/gm)].map(m => m[1])
  assert.ok(baixos.length > 40)
  for (const b of baixos) assert.equal(R.TIPO['apocalypse:low_' + b], R.TIPO['doomsday_decoration:' + b], b)
  assert.equal(R.TIPO['apocalypse:low_desk'], 'escritorio')
})
test('suporte com armas à mostra: sai sempre uma arma, também se a sorteada ainda espera um capítulo', () => {
  const roda = abre => { const c = carrega(), pediu = []; c.global.REG = { conta: { abre: 0, vacio: 0, celdas: 0 } }; c.global.cuartoDe = () => ({ lugar: 'hogar', cuarto: 'living' }); c.regFinDe = () => 'saqueada'; c.regCuarto = () => 'living'
    c.Utils = { rollChestLoot: t => { const g = t.split('grupo_')[1]; pediu.push(g); return abre(g) ? [{ g, isEmpty: () => false }] : [] } }
    return tipo => { pediu.length = 0; const r = c.regSaca({}, 0, 0, 0, tipo); return [r.map(s => s.g), pediu.slice()] } }
  const tudo = roda(() => true), nada = roda(g => g == 'arma_policia')
  for (let i = 0; i < 300; i++) { const [r] = tudo('armero'); assert.equal(r.length, 1); assert.match(r[0], /^arma_(larga|corta)$/); assert.equal(nada('armero')[0].join(), 'arma_policia') }
  assert.ok(Array.from({ length: 60 }, () => nada('cajonera')[1]).every(p => !p.includes('arma_policia')))       // só o suporte tem esse direito
})
test('uma casa saqueada dá menos, e a de um doente dá mais ataduras', () => {
  assert.ok(conta('heladera', '', '', 'saqueada', 'lata') < conta('heladera', '', '', 'caminaron', 'lata') / 2)
  assert.ok(conta('botiquin', '', '', 'enfermo', 'cura') > conta('botiquin', '', '', 'evacuada', 'cura') * 1.8)
})
test('arma só sai de móvel comum uma vez em cada cem, fora dos armários de polícia e exército', () => {
  const bons = { 'alacena|comisaria.armeria': 40, 'escritorio|comisaria.jefe': 25, 'caja_fuerte': 25, 'caja_fuerte|comisaria': 40, 'estuche|comisaria': 20, 'estuche|cuartel': 20, 'estuche|campamento_militar': 20 }
  for (const c of ['venta', 'carpinteria', 'caja_fuerte']) Object.assign(bons, { ['caja_armas|armeria.' + c]: 90, ['caja_fuerte|armeria.' + c]: 40 })
  const deArmas = /^armero|^caja_armas\|(comisaria|puesto|cuartel|campamento_militar|estacion_tren)$/
  for (const t in R.TABLA) { const a = R.TABLA[t]; if (!deArmas.test(t)) assert.ok(['arma_corta', 'arma_larga', 'arma_policia', 'arma_militar', 'arma_pesada'].reduce((s, g) => s + (a[g] || 0), 0) <= (bons[t] || 10), t) }
})
test('lugar sem polícia não dá bala, e mira ou carregador só em comissaria ou lugar militar', () => {
  const civil = ['iglesia', 'escuela', 'estacion', 'bomberos', 'supermercado', 'hotel', 'clinica', 'deposito', 'hospital', 'tienda', 'aceria']
  for (const l of civil) {
    const k = Object.keys(R.TABLA).filter(t => t.split('|')[1] && t.split('|')[1].split('.')[0] === l); assert.ok(k.length >= 4, l)
    for (const t of k) for (const g of ['bala', 'bala_policia', 'bala_fusil', 'arma_corta', 'arma_policia', 'accesorio']) assert.equal(R.TABLA[t][g], undefined, t + ' ' + g)
  }
  for (const t in R.TABLA) if (R.TABLA[t].accesorio) assert.match(t, /\|(comisaria|puesto|cuartel|campamento_militar|armeria\.)/, t)
})
test('a rádio do cinto sai rara na comissaria, no posto militar e na estação', () => {
  const k = Object.keys(R.TABLA).filter(t => R.TABLA[t].radio)
  for (const l of ['comisaria', 'puesto', 'estacion_tren']) assert.ok(k.some(t => t.split('|')[1].split('.')[0] === l), l)
  for (const t of k) assert.ok(R.TABLA[t].radio <= 30, t)
})
test('o cômodo é reconhecido pelo que há dentro, sem olhar através da parede', () => {
  const m = {}, W = 'minecraft:stone'
  for (let x = -5; x <= 5; x++) for (let z = -5; z <= 5; z++) for (let y = -2; y <= 2; y++) m[x + ',' + y + ',' + z] = Math.abs(x) === 3 || Math.abs(z) === 3 || y ? W : 'minecraft:air'
  m['1,0,0'] = 'minecraft:red_bed'; m['4,0,0'] = 'doomsday_decoration:fridge'
  assert.equal(C.regCuarto(R, 0, 0, 0, (x, y, z) => m[x + ',' + y + ',' + z] || W), 'dormitorio')
  m['1,0,0'] = 'minecraft:air'
  assert.equal(C.regCuarto(R, 0, 0, 0, (x, y, z) => m[x + ',' + y + ',' + z] || W), 'paso')
})
test('o fim da casa sai dos sinais dela', () => { assert.equal(C.regFin(R, n => n === 'board'), 'atrincherada'); assert.equal(C.regFin(R, () => false), 'caminaron') })
test('cada texto que o jogador vê existe nos três idiomas', () => {
  const L = ['en_us', 'es_es', 'pt_br'].map(l => JSON.parse(fs.readFileSync(path.join(D, 'assets/apocalypse_botin/lang', l + '.json'), 'utf8')))
  const s = fs.readFileSync(path.join(D, 'server_scripts/registro.js'), 'utf8'), k = new Set(['apocalypse.search.empty.any', 'block.apocalypse.packed_bag'])
  for (const m of s.matchAll(/regTx\('([\w.]+)'\)/g)) k.add('apocalypse.search.' + m[1])
  for (const t of s.match(/REG_VACIO = \{(.*?)\}/)[1].matchAll(/(\w+):/g)) { assert.ok(Object.values(R.TIPO).includes(t[1]), t[1]); k.add('apocalypse.search.empty.' + t[1]) }
  for (const b of new Set(Object.values(R.ABRE))) if (b.startsWith('apocalypse:')) k.add('block.' + b.replace(':', '.'))
  assert.ok(k.size > 30)
  for (const l of L) { for (const x of k) assert.ok(l[x], x); assert.deepEqual(Object.keys(l), Object.keys(L[0])) }
  assert.ok(!/Text\.(of|gray|yellow)\('[A-Z]/.test(s), 'texto escrito no script')
})
// registro_autos.js com classes simuladas: quais = os carros que o mod tem
function autos(quais, falha) {
  const g = {}, feitos = {}, avisos = [], C = class { constructor(p, forma) { this.forma = forma } }
  const J = { loadClass: n => {
    if (n.endsWith('VehicleDecoBlock')) { if (falha) throw Error('sem classe'); return C }
    return { Block: class {}, Blocks: { STONE: 1 }, BlockBehaviour$Properties: { copy: o => o }, FieldUtils: { readField: (o, k) => o[k] }, ResourceLocation: function (a, b) { this.id = b },
      ForgeRegistries: { BLOCKS: { getValue: id => (!quais || quais.includes(id.id)) ? Object.assign(new C(), { shape: 'forma de ' + id.id }) : 'ar' } } }[n.split('.').pop()]
  } }
  const fora = { error: () => assert.fail('console.error no arranque impede o jogo de abrir'), warn: m => avisos.push(m) }
  new Function('global', 'Java', 'StartupEvents', 'console', fs.readFileSync(path.join(D, 'startup_scripts/registro_autos.js'), 'utf8'))(g, J, { registry: (t, f) => f({ createCustom: (id, s) => { feitos[id] = s() } }) }, fora)
  return Object.assign(g, { feitos, avisos })
}
test('carros revistados: a forma de cada um é a do original, e o que falha não derruba o arranque', () => {
  const g = autos(); assert.equal(g.AUTOS_REVISADOS.length, 124); assert.equal(Object.keys(g.AUTOS_OK).length, 124); assert.equal(g.avisos.length, 0)
  for (const n of g.AUTOS_REVISADOS) assert.equal(g.feitos['apocalypse:searched_' + n].forma, 'forma de ' + n)
  const um = autos(['forklifttruck']); assert.deepEqual(Object.keys(um.AUTOS_OK), ['forklifttruck']); assert.equal(Object.keys(um.feitos).length, 124); assert.equal(um.avisos.length, 123)
  const nada = autos(null, true); assert.deepEqual(nada.AUTOS_OK, {}); assert.deepEqual(nada.feitos, {}); assert.equal(nada.avisos.length, 1)
})
test('cada versão aberta própria está registrada e tudo o que o modelo cita existe', () => {
  const reg = fs.readFileSync(path.join(D, 'startup_scripts/registro_bloques.js'), 'utf8'), A = path.join(D, 'assets/apocalypse'), vistos = new Set()
  const ve = arq => {
    if (vistos.has(arq)) return
    vistos.add(arq); assert.ok(fs.existsSync(arq), arq)
    for (const m of fs.readFileSync(arq, 'utf8').matchAll(/"apocalypse:(block\/[\w/]+)"/g)) {
      const modelo = path.join(A, 'models', m[1] + '.json')
      if (fs.existsSync(modelo)) ve(modelo); else assert.ok(fs.existsSync(path.join(A, 'textures', m[1] + '.png')), arq + ' > ' + m[1])
    }
  }
  const abertos = new Set(Object.values(R.ABRE).filter(b => b.startsWith('apocalypse:searched_')).map(b => b.slice(20)))
  for (const n of abertos) ve(path.join(A, 'blockstates/searched_' + n + '.json'))
  const moveis = [...reg.matchAll(/^    (\w+): (?:0|\[)/gm)].map(m => m[1])
  assert.deepEqual([...moveis, ...autos().AUTOS_REVISADOS].sort(), [...abertos].sort())      // cada um registrado uma vez só
  assert.ok(vistos.size > abertos.size * 2)
})
test('prédio público: manda o cômodo do lugar, depois o lugar, e sem a função tudo fica como numa casa', () => {
  const T = C.regTabla
  assert.equal(T(R, 'cajonera', 'hospital', 'farmacia'), R.TABLA['cajonera|hospital.farmacia']); assert.equal(T(R, 'cajonera', 'hospital', 'rayos'), R.TABLA['cajonera|hospital'])
  assert.equal(T(R, 'alacena', 'comisaria', 'cocina'), R.TABLA['alacena|comisaria']); assert.equal(T(R, 'cajonera', '', 'dormitorio'), R.TABLA['cajonera|dormitorio'])
  // só uma casa usa as linhas de 'casa': água do vaso e remédio da cama não saem num prédio, conhecido ou não
  assert.equal(T(R, 'inodoro', '', 'bano'), R.TABLA['inodoro|casa']); assert.equal(T(R, 'colchon', '', 'dormitorio'), R.TABLA['colchon|casa.dormitorio'])
  for (const l of ['hotel', 'bomberos', 'puerto', 'banco', 'lugar_novo']) { assert.ok(!('agua_sucia' in T(R, 'inodoro', l, 'bano'))); assert.ok(!('cura' in T(R, 'colchon', l, 'dormitorio'))) }
  const c = carrega(), visto = []; c.global.REG = { conta: { abre: 0, vacio: 0, celdas: 0 } }; c.Utils = { rollChestLoot: () => [] }; c.regElige = (a, tipo, cuarto, fin, azar, lugar) => { visto.push([lugar, cuarto, fin]); return null }
  c.regFinDe = () => 'saqueada'; c.regCuarto = () => 'cocina'
  c.regSaca({}, 0, 0, 0, 'cajonera')
  for (const q of [{ lugar: 'hogar', cuarto: 'living' }, { lugar: 'hospital', cuarto: 'farmacia' }, { lugar: 'hogar', cuarto: 'local' }]) { c.global.cuartoDe = () => q; c.regSaca({}, 0, 0, 0, 'cajonera') }
  assert.deepEqual(visto, [['', 'cocina', 'saqueada'], ['', 'cocina', 'saqueada'], ['hospital', 'farmacia', ''], ['', 'local', '']])
})

// ---- o jogo de mentira: um mundo de blocos, um relógio e dois jogadores
function jogo(blocos, opc = {}) {
  const c = carrega(), M = { ...blocos }, tag = {}, sons = [], fila = [], solto = []
  const prop = p => p && Object.assign(new Map(Object.entries(p)), { containsKey: k => k in p, get: k => p[k], forEach: f => Object.entries(p).forEach(([a, b]) => f(a, b)) })
  const comp = { contains: k => k in tag, getString: k => tag[k] || '', putString: (k, v) => { tag[k] = v }, putBoolean: (k, v) => { tag[k] = v }, remove: k => { delete tag[k] }, put: (k, v) => { tag[k] = v } }
  const srv = { runCommandSilent: s => { assert.match(s, /^execute in d run playsound /); sons.push(s) }, persistentData: { contains: () => true, getCompound: () => comp }, scheduleInTicks: (n, f) => fila.push(f), overworld: () => ({ getLevelData: () => ({ getGameTime: () => opc.idade || 0 }) }) }
  const level = { dimension: 'd', getDimension: () => 'd', getServer: () => srv, runCommandSilent: () => assert.fail('roda com a permissão de cada jogador: sem operador não soa'), isThundering: () => !!opc.trovoada, getLevelData: () => ({ getDayTime: () => opc.hora || 1000 }), getChunk: () => ({ getInhabitedTime: () => opc.habitado || 0 }), getBlock: (x, y, z) => bloco(x, y, z) }
  const bloco = (x, y, z) => { const q = M[x + ',' + y + ',' + z] || { id: 'minecraft:air' }; return { id: q.id, x, y, z, level, properties: prop(q.p), set: (id, p) => { M[x + ',' + y + ',' + z] = { id, p } }, popItem: s => solto.push(s) } }
  const txt = k => { const t = { k, gray: () => t, append: () => t }; return t }
  const pilha = s => ({ id: s, isEmpty: () => !s })
  Object.assign(c, {
    Text: { translate: txt, of: txt, yellow: txt, darkGray: txt }, regMostra: (p, x) => p.abriu.push(x), regRuido() {}, regCuarto: () => '', regFinDe: () => 'caminaron',
    Utils: { rollChestLoot: (t, p) => { p.rolou.push(t); return [pilha('minecraft:bread')] } }, regElige: () => 'lata',
    regCaja: (l, x, y, z, itens, de) => { const k = c.regChave(l, x, y, z) + (de || ''); if (itens) tag[k] = itens.slice(); return tag[k] && tag[k].length ? { getItem: i => tag[k][i] || pilha(''), tira: () => { delete tag[k] } } : null }
  })
  const jogador = n => ({ uuid: n, x: .5, y: 0, z: .5, hurtTime: 0, isFake: () => false, isAlive: () => true, getLevel: () => level, isPlayer: () => true, displayClientMessage: t => p[n].disse.push(t.k), abriu: [], rolou: [], disse: [], mainHandItem: pilha('') })
  const p = { A: jogador('A'), B: jogador('B') }
  if (opc.idade !== undefined) c.ev.abre({ server: srv })
  const clica = n => { let parou = false; c.ev.clic({ hand: 'MAIN_HAND', player: p[n], server: srv, block: bloco(0, 0, 0), cancel: () => { parou = true } }); return parou }
  const clicaEm = (n, x, y, z) => { let parou = false; c.ev.clic({ hand: 'MAIN_HAND', player: p[n], server: srv, block: bloco(x, y, z), cancel: () => { parou = true } }); return parou }
  const passa = () => { let n = 0; while (fila.length && n++ < 200) fila.shift()() }
  return { bloco, srv, c, M, tag, sons, p, clica, clicaEm, passa, solto, quebra: n => c.ev.rompe({ block: bloco(0, 0, 0), server: srv, player: p[n] }), poe: n => c.ev.pone({ block: bloco(0, 0, 0), level, entity: p[n], server: srv }) }
}
const VAN = { '0,0,0': { id: 'doomsday_decoration:discardblackvan_1', p: { facing: 'north' } } }
const CORPO = { '0,0,0': { id: 'doomsday_decoration:bodybag', p: { facing: 'north' } } }

test('móvel com versão aberta: o primeiro leva, e o bloco muda', () => {
  const j = jogo({ '0,0,0': { id: 'doomsday_decoration:freezer', p: { facing: 'east' } } })
  assert.ok(j.clica('A')); j.passa()
  assert.equal(j.p.A.abriu.length, 1); assert.deepEqual(JSON.parse(JSON.stringify(j.M['0,0,0'])), { id: 'apocalypse:searched_freezer', p: { facing: 'east' } })
  assert.equal(Object.keys(j.tag).filter(k => k[0] === 'v').length, 0)
})
test('sem versão aberta: fica igual, toca um som, avisa e não dá outra vez a ninguém', () => {
  const j = jogo(CORPO)
  j.clica('A'); j.passa()
  assert.deepEqual(j.M['0,0,0'], CORPO['0,0,0']); assert.ok(j.sons.some(s => s.includes('barrel.close')))
  const rolou = j.p.A.rolou.length; assert.ok(rolou > 0)
  assert.ok(j.clica('B'), 'o que sobrou continua lá para o outro'); assert.equal(j.p.B.abriu.length, 1); j.p.B.abriu[0].tira()
  assert.equal(j.clica('B'), false, 'vazio, o clique volta a ser do mod'); assert.ok(j.p.B.disse.includes('apocalypse.search.again'))
  j.passa(); assert.equal(j.p.A.rolou.length + j.p.B.rolou.length, rolou)
  j.quebra('B'); assert.equal(j.p.B.rolou.length, 0, 'quebrar depois de revistar não dá saque'); assert.deepEqual(Object.keys(j.tag), [])
})
test('dois revistam o mesmo carro ao mesmo tempo: só um leva', () => {
  const j = jogo(VAN)
  j.clica('A'); j.clica('B'); j.passa()
  assert.equal((j.p.A.rolou.length > 0) + (j.p.B.rolou.length > 0), 1); assert.ok(j.p.B.disse.includes('apocalypse.search.stopped'))
})
test('o sedã do mod tem pose aberta: usa, sem perder as outras propriedades', () => {
  const j = jogo({ '0,0,0': { id: 'doomsday_decoration:frontredsedan', p: { facing: 'west', waterlogged: 'true', parts: '0' } } })
  j.clica('A'); j.passa()
  assert.deepEqual(JSON.parse(JSON.stringify(j.M['0,0,0'])), { id: 'doomsday_decoration:frontredsedan', p: { facing: 'west', waterlogged: 'true', parts: '1' } })
})
test('a mochila pronta é de cada jogador', () => {
  const j = jogo({ '0,0,0': { id: 'apocalypse:packed_bag', p: { facing: 'north' } } })
  j.clica('A'); j.passa(); j.clica('B'); j.passa()
  assert.deepEqual([j.p.A.rolou, j.p.B.rolou], [['apocalypse:registro/cofre_pista'], ['apocalypse:registro/cofre_pista']])
  j.clica('A'); j.passa(); assert.equal(j.p.A.rolou.length, 1)
})
test('móvel de jogador não dá saque, nem ao quebrar', () => {
  const j = jogo(CORPO)
  j.poe('A'); assert.equal(j.clica('B'), false); j.passa(); j.quebra('B')
  assert.equal(j.p.B.rolou.length, 0)
})
// ---- carros e móveis de mais de um bloco: o clique chega numa celda invisível do mod
const CELDA = { id: 'doomsday_decoration:vehicle_collision' }, CELDAS = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, 0, 1], [0, 0, -1], [1, 1, 2]]
function grande(id, opc) {
  const m = { '0,0,0': { id, p: { facing: 'north' } } }
  for (const q of CELDAS) m[q.join(',')] = CELDA
  const j = jogo(m, opc)
  j.c.REG_DONOS = { pickOwner: (level, pos, quem) => { assert.ok(quem); return { getX: () => 0, getY: () => 0, getZ: () => 0 } } }
  j.quebraEm = (n, x, y, z) => j.c.ev.rompe({ block: j.bloco(x, y, z), server: j.srv, player: j.p[n] })
  return j
}
test('cada bloco revistável responde por qualquer celda, e só uma vez entre todas', () => {
  const ids = Object.keys(R.TIPO).filter(i => R.TIPO[i] !== 'pista' && !i.endsWith('_bed'))
  assert.ok(ids.length > 330)
  ids.forEach((id, i) => {
    const q = CELDAS[i % CELDAS.length], j = grande(id); j.p.A.x = q[0] + .5; j.p.A.z = q[2] + 2; j.p.A.y = q[1]      // ao lado da celda, às vezes longe do dono
    assert.ok(j.clicaEm('A', ...q), id); j.passa(); assert.equal(j.p.A.abriu.length, 1, id + ' pela celda ' + q); j.p.A.abriu[0].tira()
    const n = j.p.A.rolou.length
    for (const o of [[0, 0, 0], ...CELDAS]) { j.p.B.x = o[0] + .5; j.p.B.y = o[1]; j.p.B.z = o[2] + 1; j.clicaEm('B', ...o); j.passa() }
    assert.equal(j.p.B.rolou.length, 0, id); assert.equal(j.p.A.rolou.length, n)
  })
})
test('dois na mesma hora, cada um numa ponta do carro: só um leva', () => {
  const j = grande('doomsday_decoration:discardblackvan_1'); j.clicaEm('A', 1, 0, 0); j.clicaEm('B', -1, 0, 0); j.passa()
  assert.equal(j.p.A.rolou.length + j.p.B.rolou.length, j.p.A.rolou.length || j.p.B.rolou.length); assert.equal(j.p.A.abriu.length + j.p.B.abriu.length, 1)
})
test('quebrar por uma celda dá o que havia, uma vez; o de um jogador, nada', () => {
  let j = grande('doomsday_decoration:trashcan_4'); j.quebraEm('A', 1, 0, 0); assert.ok(j.solto.length > 0)
  j = grande('doomsday_decoration:trashcan_4'); j.clicaEm('A', 1, 0, 0); j.passa(); j.p.A.abriu[0].tira(); const n = j.p.A.rolou.length; j.quebraEm('A', 0, 1, 0); assert.equal(j.p.A.rolou.length, n); assert.equal(j.solto.length, 0)
  j = grande('doomsday_decoration:trashcan_4'); j.poe('A'); j.clicaEm('B', 1, 0, 0); j.passa(); j.quebraEm('B', 0, 1, 0); assert.equal(j.p.B.rolou.length, 0)
})
test('celda sem dono, ou de um bloco que não se revista: o clique segue para o jogo', () => {
  const j = grande('doomsday_decoration:sandbag'); assert.equal(j.clicaEm('A', 1, 0, 0), false)
  j.c.REG_DONOS = { pickOwner: () => null }; assert.equal(j.clicaEm('A', 1, 0, 0), false); j.quebraEm('A', 1, 0, 0); j.passa(); assert.equal(j.p.A.rolou.length, 0)
})
// ---- camas do jogo
const CAMA = { '0,0,0': { id: 'minecraft:red_bed', p: { facing: 'east', part: 'foot', occupied: 'false' } }, '1,0,0': { id: 'minecraft:red_bed', p: { facing: 'east', part: 'head', occupied: 'false' } } }
test('cama: as duas metades são uma só, não muda de bloco e o clique segue para o jogo', () => {
  const j = jogo(CAMA)
  assert.equal(j.clicaEm('A', 1, 0, 0), false, 'marca o ponto de volta'); j.passa(); assert.equal(j.p.A.abriu.length, 1); j.p.A.abriu[0].tira()
  const n = j.p.A.rolou.length; j.clicaEm('B', 0, 0, 0); j.passa(); j.clicaEm('A', 1, 0, 0); j.passa()
  assert.equal(j.p.A.rolou.length + j.p.B.rolou.length, n); assert.deepEqual(j.M, CAMA); assert.deepEqual(Object.keys(j.tag).filter(k => k[0] === 'v'), ['vd|0,0,0'])
})
test('cama: de noite ou com trovoada só serve para dormir', () => {
  for (const opc of [{ hora: 13000 }, { hora: 24000 * 5 + 18000 }, { trovoada: true }]) {
    const j = jogo(CAMA, opc); assert.equal(j.clica('A'), false); j.passa(); assert.equal(j.p.A.rolou.length, 0); assert.equal(j.p.A.disse.length, 0)
  }
})
test('cama de jogador não dá nada, pela cabeceira nem ao quebrar', () => {
  const j = jogo(CAMA); j.poe('A'); j.clicaEm('B', 1, 0, 0); j.passa(); j.quebra('B'); assert.equal(j.p.B.rolou.length, 0)
})
test('tipos novos num mundo que já existia: os de uma base ficam de fora', () => {
  for (const [hab, da] of [[200000, 0], [900, 1]]) { const j = jogo(CAMA, { idade: 90000, habitado: hab }); j.clica('A'); j.passa(); assert.equal(j.p.A.abriu.length, da) }
  const novos = vm.runInContext('Object.keys(REG_NOVOS)', C); for (const t of novos) assert.ok(R.MODO[t], t)
})
test('mundo velho: base e estante ficam de fora, o resto se revista; mundo novo: tudo', () => {
  const est = { '0,0,0': { id: 'minecraft:bookshelf' } }
  for (const [blocos, opc, da] of [[CORPO, { idade: 90000, habitado: 200000 }, 0], [CORPO, { idade: 90000, habitado: 900 }, 1], [est, { idade: 90000 }, 0], [est, { idade: 0 }, 1], [CORPO, { idade: 0, habitado: 200000 }, 1]]) {
    const j = jogo(blocos, opc); j.clica('A'); j.passa(); assert.equal(j.p.A.abriu.length, da, JSON.stringify(opc))
    if (!da) { j.quebra('A'); assert.equal(j.p.A.rolou.length, 0) }
  }
})
// a lista do Java chama a função com um dado só: com dois parâmetros o KubeJS falha (visto no servidor)
test('o que alguém deixa num móvel volta igual depois de reiniciar', () => {
  const c = carrega(), salvo = { 'd|1,2,3': [{ id: 'minecraft:bread', n: 3 }, { id: 'minecraft:iron_sword', n: 1, t: { Damage: 7 } }] }, puso = []
  const tag = o => ({ getString: k => o[k], getInt: k => o[k], contains: k => k in o, get: k => o[k] })
  const lista = l => ({ size: () => l.length, getCompound: i => tag(l[i]), forEach: f => { if (f.length > 1) throw Error('Index 1 out of bounds for length 1'); l.forEach(q => f(tag(q))) } })
  const datos = { contains: k => k in salvo, getList: k => lista(salvo[k]), put() { }, remove() { } }
  vm.runInContext('regGuarda = () => DATOS; regSalva = () => { }; regChave = () => "d|1,2,3"', Object.assign(c, { DATOS: datos }))
  c.Item = { of: (id, n) => ({ id, n, withNBT(t) { return { id, n, t } } }) }
  vm.runInContext('regNuevaCaja = () => CAJA', Object.assign(c, { CAJA: { setItem: (i, s) => { puso[i] = s }, addListener() { } } }))
  c.regCaja({ getServer: () => ({}) }, 1, 2, 3, null)
  assert.deepEqual(JSON.parse(JSON.stringify(puso)), [{ id: 'minecraft:bread', n: 3 }, { id: 'minecraft:iron_sword', n: 1, t: { Damage: 7 } }])
})
test('revistado quando ainda não tinha versão aberta: na versão nova não dá outra vez, só muda de aspecto', () => {
  for (const sobra of [false, true]) {
    const j = jogo({ '0,0,0': { id: 'doomsday_decoration:freezer', p: { facing: 'east' } } }); j.tag['vd|0,0,0'] = true
    if (sobra) j.tag['d|0,0,0'] = [{ id: 'minecraft:bread', isEmpty: () => false }]
    assert.ok(j.clica('A')); j.passa()
    assert.equal(j.p.A.rolou.length, 0); assert.equal(j.p.A.abriu.length, sobra ? 1 : 0, 'o que ficou dentro continua lá')
    assert.equal(j.M['0,0,0'].id, 'apocalypse:searched_freezer'); assert.equal('vd|0,0,0' in j.tag, false)
  }
})
test('regressão: com a caixa cheia o papel do lugar espera o móvel seguinte e nenhum item se perde', () => {
  const pilha = { isEmpty: () => false }
  for (const [n, vem] of [[8, true], [9, false]]) {
    const c = carrega(); c.global.REG = { conta: { abre: 0, vacio: 0, celdas: 0 } }; c.Utils = { rollChestLoot: () => Array(n).fill(pilha) }
    let pedidos = 0; c.global.REGISTRO = { ...c.global.REGISTRO, TIRADAS: { cajonera: 1 } }; c.regElige = () => 'x'; c.regFinDe = () => ''; c.regCuarto = () => ''
    c.global.cuartoDe = () => ({ lugar: 'hospital', cuarto: 'farmacia' }); c.global.notaDoLugar = () => { pedidos++; return 'papel' }
    const r = c.regSaca({}, 0, 0, 0, 'cajonera')
    assert.equal(r.length, 9); assert.equal(r[0] === 'papel', vem); assert.equal(pedidos, vem ? 1 : 0)
  }
})
