// Móveis das cidades em três estados: mesmo bloco, modelo do mod por referência e camada nossa por cima.  node --test testes/unit/blocos_gastos.test.js
const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path')
const P = path.join(__dirname, '../../pack'), K = `${P}/kubejs/assets/apocalypse`, W = `${P}/resourcepacks/Apocalypse Survival - World/assets`, D = `${W}/doomsday_decoration/blockstates`
const le = f => JSON.parse(fs.readFileSync(f, 'utf8')), lista = v => [].concat(v), USA = /"apocalypse:block\/worn\//
const ESTADOS = [...fs.readdirSync(D).map(f => [f, `${D}/${f}`]), ...fs.readdirSync(`${K}/blockstates`).map(f => ['apocalypse/' + f, `${K}/blockstates/${f}`])].filter(([, f]) => USA.test(fs.readFileSync(f, 'utf8')))
const WORN = fs.readdirSync(`${K}/models/block/worn`), modelo = m => le(`${K}/models/${m.split(':')[1]}.json`)
const filhos = m => Object.values(m.children || {})
test('entram os móveis combinados e nenhum bloco perde uma posição', () => {
  assert.ok(ESTADOS.length >= 75, String(ESTADOS.length))
  for (const [n, f] of ESTADOS) { const b = le(f); assert.ok(b.variants, `${n}: sem multipart, que sorteia de novo e troca a cor ao revistar`); for (const [k, v] of Object.entries(b.variants)) { assert.ok(lista(v).length <= 6, n); for (const x of lista(v)) { assert.ok(!('weight' in x), `${n}: partes iguais`); assert.ok(fs.existsSync(`${K}/models/${x.model.split(':')[1]}.json`), x.model) } } if (/facing/.test(Object.keys(b.variants)[0])) for (const l of ['north', 'east', 'south', 'west']) assert.ok(Object.keys(b.variants).some(k => k.includes('facing=' + l)), `${n} ${l}`) }
})
test('o móvel revistado tem o mesmo número de estados, na mesma ordem e com as mesmas camadas', () => {
  let n = 0
  for (const [f, p] of ESTADOS) {
    const b = path.basename(f, '.json'); if (b.startsWith('searched_')) continue
    const r = `${K}/blockstates/searched_${b}.json`; if (!fs.existsSync(r)) continue
    const a = lista(Object.values(le(p).variants)[0]), c = lista(Object.values(le(r).variants)[0]); assert.equal(a.length, c.length, b); n++
    // com a mesma quantidade o jogo escolhe o mesmo número na mesma posição; aqui, que cada número seja o mesmo aspecto
    const camadas = m => [...new Set(filhos(modelo(m.model)).filter(x => x.render_type && !/worn\/(crate|book|clothes)/.test(JSON.stringify(x.textures))).flatMap(x => Object.values(x.textures).map(t => t.split('/').pop().match(/^(dust_\d|grime|rust|soil)/)?.[0])))].filter(Boolean).sort()
    a.forEach((m, i) => assert.deepEqual(camadas(m), camadas(c[i]), `${b} estado ${i + 1}`))
  }
  assert.ok(n >= 18, String(n))
})
test('toda textura nossa existe e nada do mod foi copiado', () => {
  const T = new Set()
  for (const f of WORN) { const s = fs.readFileSync(`${K}/models/block/worn/${f}`, 'utf8'), m = JSON.parse(s); for (const [, t] of s.matchAll(/"(apocalypse:block\/(?:worn|ruin)\/[\w]+)"/g)) { assert.ok(fs.existsSync(`${K}/textures/${t.split(':')[1]}.png`), `${f}: ${t}`); T.add(t.split('/').pop()) } if (!f.startsWith('blood_')) assert.ok(!s.includes('"elements"'), `${f}: a forma vem do mod por referência`); if (m.children) for (const c of filhos(m)) assert.match(c.parent, /^(doomsday_decoration:block|apocalypse:block\/searched)\//, f) }
  for (const m of ['burnt_car', 'burnt_car_rear', 'burnt_van', 'burnt_van_rear']) { const s = fs.readFileSync(`${K}/models/block/ruin/${m}.json`, 'utf8'); assert.ok(!s.includes('burntcoat'), m); for (const [, t] of s.matchAll(/worn\/(\w+)"/g)) T.add(t) }
  const sobra = fs.readdirSync(`${K}/textures/block/worn`).filter(f => !T.has(f.replace('.png', ''))); assert.deepEqual(sobra, [], 'textura sem uso')
})
test('texturas quadradas, em potência de 2, e auto queimado com 32 pontos por bloco', () => {
  for (const f of fs.readdirSync(`${K}/textures/block/worn`)) { const b = fs.readFileSync(`${K}/textures/block/worn/${f}`), l = b.readUInt32BE(16); assert.equal(l, b.readUInt32BE(20), f); assert.equal(l & (l - 1), 0, f); if (f.startsWith('burnt_')) assert.equal(l, 512, f) }
})
test('papel de parede: pelo menos três desenhos, para a mancha não virar estampa', () => {
  for (const b of ['wallpaper', 'wallpaper_4', 'wallpaper_5']) { const v = lista(Object.values(le(`${D}/${b}.json`).variants)[0]); assert.ok(v.length >= 3, b); assert.equal(new Set(v.map(x => JSON.stringify(modelo(x.model).children))).size, v.length, b) }
})
test('o estado mais gasto tem manchas grandes, que se notam a três blocos, e a bolsa tem o mesmo tecido fechada e revistada', () => {
  const primeiro = f => JSON.stringify(modelo(lista(Object.values(le(f).variants)[0])[0].model))
  for (const b of ['toolbox', 'redluggage', 'jar', 'trashcan_2', 'trashcan_3', 'classroomdesk', 'cup', 'classroomchairs', 'parkbenches', 'indoorgarbagebin', 'subwayseats', 'closestool', 'knapsack']) assert.match(primeiro(`${D}/${b}.json`), /worn\/soil/, b)
  for (const m of lista(Object.values(le(`${K}/blockstates/searched_knapsack.json`).variants)[0])) assert.match(JSON.stringify(modelo(m.model)), /worn\/bag_piece/, m.model)
})
test('a armadilha em forma de forno fica igual ao forno apagado que imita', () => {
  const A = path.dirname(path.dirname(D))
  for (const b of ['furnace', 'smoker', 'blast_furnace']) for (const f of ['north', 'east', 'south', 'west']) {
    const forno = Object.entries(le(`${A}/minecraft/blockstates/${b}.json`).variants).find(([k]) => k.split(',').sort().join() === `facing=${f},lit=false`)[1]
    assert.deepEqual(le(`${A}/securitycraft/blockstates/${b}_mine.json`).variants[`facing=${f}`], forno, `${b} ${f}`)
  }
})
test('o véu translúcido não vai em paredes inteiras', () => {
  for (const f of WORN.filter(f => /^(planking|wallpaper|blackandwhite)/.test(f))) assert.ok(!fs.readFileSync(`${K}/models/block/worn/${f}`, 'utf8').includes('translucent'), f)
})
