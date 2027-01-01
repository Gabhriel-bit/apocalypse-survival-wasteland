// As frases que o Simple Hearts e o TFMG escrevem em inglês no próprio código viram texto traduzido, só no cliente.
//   node --test testes/unit/textos_fijos.test.js
const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path'), vm = require('vm')
const R = path.join(__dirname, '../../pack/kubejs'), le = p => fs.readFileSync(path.join(R, p), 'utf8')
const lang = l => JSON.parse(le('assets/simple_hearts/lang/' + l + '.json'))

function carrega(cliente) {
  const ouve = {}, g = {}
  vm.runInNewContext(le('startup_scripts/textos_fijos.js'), {
    global: g, Platform: { isClientEnvironment: () => cliente }, Text: { translate: c => ({ chave: c, getString: () => c }), of: t => ({ append: c => ({ aqua: () => ({ chave: t + c.chave }) }) }) },
    ForgeEvents: { onEvent: (n, f) => { ouve[n.split('.').pop()] = f } }
  })
  return { g, ouve }
}
const lit = t => ({ getString: () => t }), lista = a => ({ a, size: () => a.length, get: i => a[i], set: (i, v) => { a[i] = v } })

test('no servidor dedicado não escuta nada do cliente', () => assert.deepEqual(Object.keys(carrega(false).ouve), []))
test('cada frase tem chave nas três línguas, e o inglês é o do mod', () => {
  const { g } = carrega(true), en = lang('en_us'), sem = t => t.replace(/§./g, '')
  assert.equal(Object.keys(g.TXF.FRASES).length, 17)
  for (const f in g.TXF.FRASES) {
    const c = g.TXF.CHAVE + g.TXF.FRASES[f]; assert.equal(sem(en[c]), f)
    for (const l of ['es_es', 'pt_br']) { assert.ok(lang(l)[c], l + ' ' + c); assert.notEqual(sem(lang(l)[c]), f); assert.deepEqual(lang(l)[c].match(/§./g), en[c].match(/§./g), 'cores de ' + c) }
  }
})
test('a ficha troca só as linhas do mod e só nos objetos dele', () => {
  const { ouve } = carrega(true), nome = lit('Eternal Heart'), l = lista([nome, lit('§1Immense power radiates from this beautifully blue heart.'), lit('§7Gives 5 hearts that persist after death.'), lit('Simple Hearts')])
  ouve.ItemTooltipEvent({ getItemStack: () => ({ getId: () => 'simple_hearts:eternal_heart' }), getToolTip: () => l })
  assert.deepEqual(l.a.map(x => x.chave || x.getString()), ['Eternal Heart', 'simple_hearts.apoc.eternal_heart.1', 'simple_hearts.apoc.eternal_heart.2', 'Simple Hearts'])
  const outro = lista([lit('Gives 5 hearts that persist after death.'), lit('- Diesel')]), antes = outro.a.slice()
  ouve.ItemTooltipEvent({ getItemStack: () => ({ getId: () => 'minecraft:apple' }), getToolTip: () => outro }); assert.deepEqual(outro.a, antes)
})
test('os combustíveis dos cilindros saem com o nome do líquido', () => {
  const { g, ouve } = carrega(true), ve = (id, a) => { const l = lista(a.map(lit)); ouve.ItemTooltipEvent({ getItemStack: () => ({ getId: () => id }), getToolTip: () => l }); return l.a.map(x => x.chave || x.getString()) }
  assert.deepEqual(ve('tfmg:simple_engine_cylinder', ['Cilindro', 'Combustíveis aceitos:', '- Creosote', '- Furnace Gas', '- Water']), ['Cilindro', 'Combustíveis aceitos:', '- fluid.tfmg.creosote', '- fluid.tfmg.furnace_gas', '- Water'])
  assert.deepEqual(ve('tfmg:steel_ingot', ['- Diesel']), ['- Diesel'])
  const pt = JSON.parse(le('assets/tfmg/lang/pt_br.json')); for (const c of g.TXF.COMBUSTIVEIS) assert.ok(pt['fluid.tfmg.' + c], c)   // em espanhol, cinco vêm do próprio mod
})
test('o aviso do mod é trocado, mesmo com espaço no fim, e a conversa passa intacta', () => {
  const ev = ouve => t => { let novo = null; ouve['ClientChatReceivedEvent$System']({ getMessage: () => lit(t), setMessage: c => { novo = c.chave } }); return novo }, diz = ev(carrega(true).ouve)
  assert.equal(diz('Your health is lower due to the Eternal Heart limit being changed. '), 'simple_hearts.apoc.limit.eternal_heart')
  assert.equal(diz('You have no hearts left to give.'), 'simple_hearts.apoc.drain.none')
  assert.equal(diz('<Ana> You have no hearts left to give.'), null); assert.equal(diz('constructor'), null)
})
