const test = require('node:test'), assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path')
// O avião e a caixa da torre de rádio são "Monster" no código do Radio Towers, e a regra que barra os hostis de fora da lista os apagava ao entrarem no mundo: o pedido acabava sem entrega.
const REGRAS = JSON.parse(fs.readFileSync(path.join(__dirname, '../../pack/config/incontrol/spawn.json'), 'utf8'))
const decide = (quando, mob, dim) => REGRAS.find(r => r.when === quando && (!r.dimension || r.dimension.includes(dim)) && (r.mob ? r.mob.includes(mob) : r.hostile)).result
for (const quando of [undefined, 'onjoin']) for (const dim of ['minecraft:overworld', 'lostcities:lostcity']) {
  test('avião e caixa da torre entram no mundo: ' + (quando || 'ao nascer') + ', ' + dim, () => { for (const m of ['radiotowers:planeentity', 'radiotowers:airdropentity']) assert.equal(decide(quando, m, dim), 'default', m) })
  test('os outros hostis de fora da lista seguem barrados: ' + (quando || 'ao nascer') + ', ' + dim, () => { for (const m of ['minecraft:creeper', 'minecraft:skeleton']) assert.equal(decide(quando, m, dim), 'deny', m) })
}
