// Botiquins, Baseball Bat e granadas: os dados que o pack põe por cima da LRTactical.
// No jogo de verdade: testes/integracao/.../zz_int_botiquins.js.      node --test testes/unit/botiquins_e_granadas.test.js
const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path')
const R = path.join(__dirname, '../../pack/kubejs'), le = p => fs.readFileSync(path.join(R, p), 'utf8'), lr = p => JSON.parse(le('data/lrtactical/' + p + '.json'))

test('os quatro botiquins e a Blood Pack tiram cinco males, nunca todos os nocivos: a infecção fica', () => {
  const vida = { carfak: [12, 0], cms: [4, 5], surv12: [6, 15], ibuprofen: [2, 4], blood_pack: [6, 0] }
  for (const k in vida) {
    const d = lr('index/consumable/' + k).data; assert.deepEqual(d.remove_effects, ['poison', 'weakness', 'slowness', 'blindness', 'nausea'].map(e => 'minecraft:' + e), k)
    assert.deepEqual([d.heal, d.max_durability], vida[k], k)          // cura de vida e usos, como no mod
  }
})
test('as fichas do CMS e do Ibuprofen já não prometem tirar tudo, nas três línguas', () => {
  for (const l of ['en_us', 'es_es', 'pt_br']) { const t = JSON.parse(le('assets/lrtactical/lang/' + l + '.json')); for (const k of ['cms', 'ibuprofen']) assert.match(t[`item.lrtactical.${k}.desc`], /infecti|infecci|infecç/, l + ' ' + k) }
})
test('Baseball Bat: 9 de dano com o 1 da mão', () => { const d = lr('index/melee/baseball_bat').data; assert.equal(d.attributes['generic.attack_damage'] + 1, 9); assert.deepEqual([d.attack.attack_left.cooldown, d.attack.attack_right.factor, d.max_durability], [16, 1.5, 240]) })
test('M67 e RGN pedem uma chapa de ferro a mais, e seguem saindo três', () => {
  for (const [k, outro] of [['m67', 'forge:gems/quartz'], ['rgn', 'minecraft:tripwire_hook']]) {
    const r = lr('recipes/throwable/' + k), m = Object.fromEntries(r.materials.map(x => [x.item.tag || x.item.item, x.count]))
    assert.deepEqual(m, { 'forge:ingots/iron': 3, 'forge:plates/iron': 1, 'forge:gunpowder': 6, [outro]: k == 'm67' ? 1 : 2 }); assert.equal(r.result.item.count, 3); assert.equal(r.result.item.nbt.ThrowableId, 'lrtactical:' + k)
  }
})
