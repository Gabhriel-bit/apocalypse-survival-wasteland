// A pilha de rádio pode ser feita, custa metal de verdade, e não abre caminho para o GPS nem para a placa do drone.  node --test testes/unit/pilha_de_radio.test.js
const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path'), vm = require('vm')
const R = path.join(__dirname, '../..'), KJS = path.join(R, 'pack/kubejs'), le = p => fs.readFileSync(path.join(KJS, p), 'utf8')
const PILHA = 'apocalypse:radio_battery', GPS = 'apocalypse:army_gps', PLACA = 'apocalypse:drone_board', NAV = 'apocalypse:drone_navigator'

const feitas = {}, fonte = le('server_scripts/mapa_jugador.js')
const nota = (sai, pede, forma) => ({ id(i) { assert.ok(!feitas[i], 'id repetido ' + i); feitas[i] = { sai, pede, forma }; return this } })
const item = id => ({ id, ignoreNBT() { return this } }), nome = x => typeof x == 'string' ? x : x.id
vm.runInNewContext(fonte.slice(fonte.indexOf('ServerEvents.recipes(')), {
  MJS: { GPS }, MJ_NAV: NAV, Item: { of: item },
  ServerEvents: { recipes: f => f({
    shapeless: (sai, pede) => nota(sai, pede.map(nome)),
    shaped: (sai, forma, q) => nota(sai, forma.join('').split('').filter(c => c != ' ').map(c => { assert.ok(q[c], 'letra sem item ' + c); return nome(q[c]) }), forma),
  }) },
})
const conta = l => l.reduce((n, x) => (n[x] = (n[x] || 0) + 1, n), {})

test('os ids usados aqui são os do script e estão registrados', () => {
  const reg = le('startup_scripts/mapa_jugador.js')
  assert.ok(fonte.includes(`'${GPS}'`)); assert.ok(fonte.includes(`'${NAV}'`))
  ;[PILHA, GPS, PLACA, NAV].forEach(i => assert.ok(reg.includes(i.split(':')[1]), i))
})
test('a pilha tem uma receita só, dá uma unidade e cabe na bancada', () => {
  const r = Object.entries(feitas).filter(([, x]) => x.sai == PILHA)
  assert.deepEqual(r.map(x => x[0]), [PILHA])
  assert.deepEqual(r[0][1].forma.map(l => l.length), [3, 3, 3])
})
test('custa quatro de zinco, uma chapa de cobre, dois de redstone e carvão', () => assert.deepEqual(conta(feitas[PILHA].pede), { '#forge:ingots/zinc': 4, '#forge:plates/copper': 1, 'minecraft:redstone': 2, '#minecraft:coals': 1 }))
test('a pilha recarrega o GPS e o navegador, e o navegador continua pedindo GPS e placa', () => {
  assert.deepEqual(feitas['apocalypse:gps_nueva_pila'].pede, [GPS, PILHA])
  assert.deepEqual(feitas['apocalypse:navigator_nueva_pila'].pede, [NAV, PILHA])
  assert.deepEqual(feitas[NAV].pede, [GPS, PLACA, PILHA])
})
test('nenhuma receita dá um GPS a quem não tem, nem uma placa do drone', () => {
  Object.entries(feitas).forEach(([i, r]) => { assert.notEqual(r.sai, PLACA, i); if (r.sai == GPS) assert.ok(r.pede.includes(GPS), i) })
})
