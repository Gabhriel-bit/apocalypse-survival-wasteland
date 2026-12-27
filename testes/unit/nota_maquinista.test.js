// Bilhete do maquinista: entrega o livro uma vez, de novo só se o jogador o perdeu.  node --test testes/unit/nota_maquinista.test.js
const test = require('node:test'), assert = require('node:assert')
const { carrega } = require('./ambiente')

function clica(itens, id = 'apocalypse:engineer_note', hand = 'MAIN_HAND') {
  const deu = [], s = carrega(['server_scripts/nota_maquinista.js'], { globais: { Item: { of: (i, nbt) => ({ i, nbt }) } } })
  const inv = { getContainerSize: () => itens.length, getItem: i => itens[i] }
  let cancelou = false
  s.dispara('BlockEvents.rightClicked', { block: { id }, hand, player: { getInventory: () => inv, give: l => deu.push(l) }, cancel: () => { cancelou = true } })
  return { deu, cancelou }
}
const livro = nota => ({ getId: () => 'minecraft:written_book', nbt: { getString: () => nota } }), pedra = { getId: () => 'minecraft:stone', nbt: null }

test('quem não tem o livro recebe um, com o texto traduzível', () => {
  const r = clica([pedra]); assert.equal(r.deu.length, 1); assert.ok(r.cancelou)
  assert.match(JSON.stringify(r.deu[0]), /apocalypse\.place\.train\.note/)
})
test('quem já tem não recebe outro', () => assert.equal(clica([pedra, livro('train')]).deu.length, 0))
test('outro livro escrito não conta', () => assert.equal(clica([livro('')]).deu.length, 1))
test('outro bloco ou a outra mão: nada', () => { assert.equal(clica([], 'minecraft:stone').deu.length, 0); assert.equal(clica([], 'apocalypse:engineer_note', 'OFF_HAND').deu.length, 0) })
