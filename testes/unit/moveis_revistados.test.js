// Móveis já revistados (searched_*): cada um tem aparência, nome nos três idiomas e conta como o móvel inteiro para descobrir o cômodo.
const test = require('node:test'), assert = require('node:assert/strict'), fs = require('fs'), path = require('path'), vm = require('vm')
const K = path.join(__dirname, '../../pack/kubejs'), A = path.join(K, 'assets/apocalypse'), le = p => JSON.parse(fs.readFileSync(p, 'utf8'))

function registrados() {
  const L = {}, cria = id => { const b = L[id] = { colide: true }; const p = new Proxy({}, { get: (_, m) => (...a) => { if (m == 'box') b.box = a; if (m == 'noCollision') b.colide = false; return p } }); return p }
  vm.runInNewContext(fs.readFileSync(path.join(K, 'startup_scripts/registro_bloques.js'), 'utf8'), { StartupEvents: { registry: (t, f) => f({ create: cria }) } })
  return L
}
const L = registrados(), IDS = Object.keys(L).filter(i => i.startsWith('apocalypse:searched_')).map(i => i.slice(11))

test('cada móvel revistado tem estado, modelo, textura e nome', () => {
  assert.ok(IDS.length >= 126)
  const vistos = new Set(), modelo = id => {
    if (vistos.has(id) || !id.startsWith('apocalypse:')) return
    vistos.add(id); const m = le(path.join(A, 'models', id.slice(11) + '.json'))
    for (const t of Object.values(m.textures || {})) if (t.startsWith('apocalypse:')) assert.ok(fs.existsSync(path.join(A, 'textures', t.slice(11) + '.png')), id + ' ' + t)
    if (m.parent) modelo(m.parent)
    for (const c of Object.values(m.children || {})) modelo(c.parent)
  }
  for (const n of IDS) JSON.stringify(le(path.join(A, 'blockstates', n + '.json')), (k, v) => { if (k == 'model') modelo(v); return v })
  for (const l of ['en_us', 'es_es', 'pt_br']) { const t = le(path.join(K, 'assets/apocalypse_botin/lang', l + '.json')); for (const n of IDS) assert.ok(t['block.apocalypse.' + n], l + ' ' + n) }
})

test('a versão baixa fica 25 cm abaixo, e as folhas soltas não seguram ninguém', () => {
  for (const n of IDS.filter(n => n.startsWith('searched_low_') && !/desk/.test(n))) {
    const baixo = L['apocalypse:' + n].box, alto = L['apocalypse:' + n.replace('low_', '')].box
    assert.ok(Math.abs(alto[1] - baixo[1] - 4) < 0.11 && Math.abs(alto[4] - baixo[4] - 4) < 0.11, n)
  }
  for (const n of ['newspaper', 'book', 'laboratoryreport']) assert.equal(L['apocalypse:searched_' + n].colide, false, n)
  assert.equal(L['apocalypse:searched_closestool'].colide, true)
})

test('esvaziar um cômodo não muda o cômodo que o jogo reconhece, mesmo com um móvel que a tabela do saque ainda não abre', () => {
  const c = vm.createContext({ console }); vm.runInContext('var global = {}', c)
  for (const f of ['cuartos_datos.js', 'cuartos.js']) vm.runInContext(fs.readFileSync(path.join(K, 'server_scripts', f), 'utf8'), c)
  const cuarto = (dim, M) => vm.runInContext('global', c).cuartoDe({ getDimension: () => dim, getBlock: (x, y, z) => ({ id: M[x + ',' + y + ',' + z] || (y == 63 ? 'minecraft:stone' : 'minecraft:air') }) }, 5, 64, 5)
  const inteiro = { '5,64,5': 'doomsday_decoration:closestool', '6,64,5': 'doomsday_decoration:washbasin', '7,64,5': 'doomsday_decoration:bathtub' }, revistado = {}
  for (const k in inteiro) revistado[k] = inteiro[k].replace('doomsday_decoration:', 'apocalypse:searched_')
  const igual = (a, b) => assert.deepEqual({ ...a }, { ...b }); assert.notEqual(cuarto('a', inteiro).cuarto, 'paso'); igual(cuarto('b', revistado), cuarto('a', inteiro))
  const mesa = { '5,64,5': 'apocalypse:low_teddybear', '6,64,5': 'apocalypse:low_book', '7,64,5': 'doomsday_decoration:bed' }, aberta = { '5,64,5': 'apocalypse:searched_low_teddybear', '6,64,5': 'apocalypse:searched_low_book', '7,64,5': 'doomsday_decoration:bed' }
  igual(cuarto('c', aberta), cuarto('d', mesa))
})
