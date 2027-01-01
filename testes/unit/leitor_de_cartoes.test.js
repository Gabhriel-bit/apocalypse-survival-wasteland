// Leitor de cartões da SecurityCraft. No jogo de verdade: testes/integracao/.../zz_int_cartoes.js.      node --test testes/unit/leitor_de_cartoes.test.js
const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path'), vm = require('vm')
const le = p => fs.readFileSync(path.join(__dirname, '../../pack/kubejs', p), 'utf8')

test('o leitor de cartões troca a pedra reforçada pela comum, e só ele', () => {
  const troca = [], elo = { keepIngredient: () => elo, id: () => elo }, nada = { get: () => null }
  vm.runInNewContext(le('server_scripts/securitycraft_receitas.js'), { console: { warn() {} }, global: {}, Ingredient: { of: i => i }, Java: { loadClass: n => /ResourceLocation/.test(n) ? function (i) { this.i = i } : /ForgeRegistries/.test(n) ? { BLOCKS: { getValue: () => null, getKey: () => null } } : { SECURITYCRAFT_TO_VANILLA: nada } },
    ServerEvents: { loaded() {}, recipes: f => f({ replaceInput: (...a) => troca.push(a), remove() {}, shaped: () => elo, shapeless: () => elo }) } })
  assert.deepEqual(JSON.parse(JSON.stringify(troca)), [[{ id: 'securitycraft:keycard_reader' }, '#securitycraft:reinforced/stone_crafting_materials', '#minecraft:stone_crafting_materials']])
})
