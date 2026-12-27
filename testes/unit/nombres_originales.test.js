// nombres_originales.js: cada bloque renombrado dice su nombre original, que es lo que JEI usa para encontrarlo.
const { test } = require('node:test')
const assert = require('node:assert/strict')
const fs = require('fs')
const path = require('path')
const vm = require('vm')

const PACK = path.join(process.env.APOC_RAIZ || path.join(__dirname, '..', '..'), 'pack')
const lee = p => JSON.parse(fs.readFileSync(path.join(PACK, p), 'utf8'))

function roda(existe) {
  const puesto = {}
  vm.runInNewContext(fs.readFileSync(path.join(PACK, 'kubejs/client_scripts/nombres_originales.js'), 'utf8'), {
    ItemEvents: { tooltip: f => f({ add(id, t) { assert.ok(!(id in puesto), id); puesto[id] = t } }) },
    JsonIO: { read: lee },
    Item: { exists: existe },
    Text: { translate: (k, ...a) => [k, ...a], darkGray: t => t }
  })
  return puesto
}

test('cada objeto renombrado lleva su nombre original', () => {
  const p = roda(() => true)
  assert.deepEqual([...p['minecraft:enchanting_table']], ['apocalypse_nombres.original', p['minecraft:enchanting_table'][1]])
  assert.equal(p['minecraft:enchanting_table'][1][0], 'apocalypse_nombres.block.minecraft.enchanting_table')
  assert.ok(p['doomsday_decoration:mat'] && p['create:haunted_bell'] && p['securitycraft:reinforced_soul_sand'])
  assert.equal(Object.keys(p).some(id => id.includes('original')), false)
})

test('lo que no existe como objeto se salta', () => {
  const p = roda(id => !id.includes('wall_sign'))
  assert.equal('minecraft:crimson_wall_sign' in p, false)
  assert.ok('minecraft:crimson_sign' in p)
})
