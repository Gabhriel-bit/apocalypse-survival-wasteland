import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { toml, snbt, json, Zip } from '../extraer/lib.mjs'
import { entradas } from '../extraer/pack.mjs'
import { eventoRecetas } from '../extraer/kubejs.mjs'
import { trasCadena } from '../extraer/clase.mjs'
import { formatea, teclaTexto } from '../extraer/valores.mjs'
import { csv, llaves } from '../textos.mjs'
import { resumeSuelta, ingredientes } from '../tablas.mjs'

test('toml: secciones con espacios, listas en varios renglones y comentarios', () => {
  const t = toml('a = 1_000 # nota\n["Horde Event"]\n\tdias = 7\n[x.y]\nl = [\n "a", # uno\n "b,c"\n]\n[[m]]\nn="1"\n[[m]]\nn="2"')
  assert.deepEqual(t, { a: 1000, 'Horde Event': { dias: 7 }, x: { y: { l: ['a', 'b,c'] } }, m: [{ n: '1' }, { n: '2' }] })
})
test('snbt: números con sufijo, claves sin comillas y listas sin comas', () => {
  assert.deepEqual(snbt('{ x: 1.5d\n n: 3L\n ok: true\n l: [\n "a"\n "b"\n ] s: "di \\"hola\\"" }'), { x: 1.5, n: 3, ok: true, l: ['a', 'b'], s: 'di "hola"' })
})
test('json: acepta comentarios y coma final sin tocar las cadenas', () => {
  assert.deepEqual(json('{ // nota\n "u": "http://x", /* y */ "l": [1,2,], }'), { u: 'http://x', l: [1, 2] })
})
test('zip: lee un archivo guardado sin comprimir', () => {
  const n = Buffer.from('a.txt'); const c = Buffer.from('hola'); const l = Buffer.alloc(30); l.writeUInt32LE(0x04034b50); l.writeUInt32LE(4, 18); l.writeUInt32LE(4, 22); l.writeUInt16LE(5, 26)
  const d = Buffer.alloc(46); d.writeUInt32LE(0x02014b50); d.writeUInt32LE(4, 20); d.writeUInt32LE(4, 24); d.writeUInt16LE(5, 28)
  const f = Buffer.alloc(22); f.writeUInt32LE(0x06054b50); f.writeUInt16LE(1, 10); f.writeUInt32LE(39, 16)
  const a = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'wiki-')), 'x.zip'); fs.writeFileSync(a, Buffer.concat([l, n, c, d, n, f]))
  assert.equal(new Zip(a).texto('a.txt'), 'hola'); fs.rmSync(path.dirname(a), { recursive: true })
})
test('clase de Java: toma el primer número que se carga después de la cadena', () => {
  const u2 = n => [n >> 8, n & 255]; const u4 = n => [0, 0, ...u2(n)]; const utf = s => [1, ...u2(s.length), ...Buffer.from(s)]
  const codigo = [0x03, 0x12, 4, 0x10, 8, 0x04, 0xb1] // iconst_0, ldc "dias", bipush 8, iconst_1, return
  const at = [...u2(2), ...u2(1), ...u4(codigo.length), ...codigo, ...u2(0), ...u2(0)]
  const b = Buffer.from([0xca, 0xfe, 0xba, 0xbe, ...u4(61), ...u2(5), ...utf('m'), ...utf('Code'), ...[], ...utf('dias'), 8, ...u2(3), ...u2(1), ...u2(0), ...u2(0), ...u2(0), ...u2(0), ...u2(1), ...u2(9), ...u2(1), ...u2(1), ...u2(1), ...u2(2), ...u4(at.length), ...at, ...u2(0)])
  b.copyWithin(0, 0) // cabecera ya incluye minor y major
  // en Code, max_stack y max_locals van antes del largo: at ya empieza con ellos
  assert.equal(trasCadena(b, 'dias'), 8)
  assert.throws(() => trasCadena(b, 'otra'), /no hay un número/)
})
test('botín: reparte los pesos y lee cantidad, arma y condiciones', () => {
  const [t] = entradas({ pools: [{ rolls: { min: 1, max: 3 }, entries: [{ type: 'minecraft:item', name: 'tacz:ammo', weight: 3, functions: [{ function: 'minecraft:set_count', count: { min: 2, max: 5 } }, { function: 'minecraft:set_nbt', tag: '{AmmoId:"tacz:9mm"}' }] }, { type: 'minecraft:empty', weight: 1, conditions: [{ condition: 'minecraft:random_chance', chance: 0.5 }] }] }] })
  assert.deepEqual(t.tiradas, [1, 3]); assert.deepEqual(t.filas[0], { item: 'tacz:ammo', id: 'tacz:9mm', prob: 0.75, n: [2, 5] }); assert.deepEqual(t.filas[1].condiciones, [{ chance: 0.5 }])
})
test('lo que suelta una criatura: varias tiradas y "de 0 a N" bajan o suben la chance', () => {
  const fila = (n, prob = 1) => [{ item: 'x:a', prob, n }]
  assert.equal(resumeSuelta([{ tiradas: [1, 1], condiciones: [], filas: fila([1, 1], 0.5) }])[0].chance, 0.5)
  assert.equal(resumeSuelta([{ tiradas: [2, 2], condiciones: [], filas: fila([1, 1], 0.5) }])[0].chance, 0.75)
  const [r] = resumeSuelta([{ tiradas: [1, 1], condiciones: [{ por_jugador: true }], filas: fila([0, 1]) }]); assert.equal(r.chance, 0.5); assert.deepEqual(r.n, [1, 1]); assert.equal(r.jugador, true)
})
test('recetas: horno, fogata y máquinas con forma propia', () => {
  const s = { recetas: [], quitadas: [], cambios: [] }; const e = eventoRecetas('x.js', s)
  e.smelting('a:b', 'c:d').xp(0.1).cookingTime(200).id('x:1'); e.campfireCooking('a:b', 'c:d').cookingTime(600)
  e.custom({ type: 'immersiveengineering:coke_oven', input: { base_ingredient: { item: 'c:d' }, count: 4 }, result: { item: 'a:b' }, creosote: 250, time: 900 }); e.custom({ type: 'immersiveengineering:squeezer', input: { item: 'c:d' }, fluid: { fluid: 'f:o', amount: 60 }, energy: 5 })
  const [h, f, c, q] = s.recetas; assert.deepEqual([h.tipo, h.id, h.ticks, h.sale.item, h.entra[0].item], ['minecraft:smelting', 'x:1', 200, 'a:b', 'c:d']); assert.deepEqual([f.tipo, f.ticks], ['minecraft:campfire_cooking', 600])
  assert.deepEqual([c.entra, c.sale_extra], [[{ item: 'c:d', n: 4 }], [{ fluido: 'immersiveengineering:creosote', n: 250 }]]); assert.deepEqual(q.sale, { fluido: 'f:o', n: 60 })
})
test('recetas: cuenta cada letra del dibujo y junta repetidos', () => {
  assert.deepEqual(ingredientes({ patron: ['AA ', ' B '], clave: { A: { item: 'x:a', n: 1 }, B: { tag: 'x:b', n: 1 } } }), [{ item: 'x:a', n: 2 }, { tag: 'x:b', n: 1 }])
  assert.deepEqual(ingredientes({ entra: [{ item: 'x:a', n: 2 }, { item: 'x:a', n: 1 }] }), [{ item: 'x:a', n: 3 }])
})
test('formato por idioma', () => {
  assert.equal(formatea({ valor: 12000, formato: 'n' }, 'es_es'), '12.000'); assert.equal(formatea({ valor: 12000, formato: 'n' }, 'en_us'), '12,000'); assert.equal(formatea({ valor: 0.075, formato: 'pct' }, 'pt_br'), '7,5%')
  assert.equal(formatea({ valor: 90, formato: 'min' }, 'en_us'), '1.5'); assert.equal(formatea({ valor: 0.5, formato: 'hora' }, 'en_us'), '00:30'); assert.equal(teclaTexto({ tecla: 'key.keyboard.caps.lock', con: 'ALT' }), 'Alt + Caps Lock')
})
test('textos: comillas, comas y saltos dentro de una celda; llaves sin resolver avisan', () => {
  const [l] = csv('clave,tipo\r\na,"uno, ""dos""\ntres"\r\n'); assert.equal(l.tipo, 'uno, "dos"\ntres')
  const av = []; llaves('{no.existe} {?algo}', 'es_es', { valores: { valores: {} } }, (...x) => av.push(x)); assert.deepEqual(av, [['llave', 'no.existe'], ['pendiente', 'algo']])
})
