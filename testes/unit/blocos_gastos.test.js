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
// as nossas texturas saem sem filtro de linha: dá para ler os pontos direto
const pontos = f => { const b = fs.readFileSync(f), l = b.readUInt32BE(16), p = []; let i = 8, d = []; while (i < b.length) { const n = b.readUInt32BE(i); if (b.toString('latin1', i + 4, i + 8) === 'IDAT') d.push(b.subarray(i + 8, i + 8 + n)); i += n + 12 } const r = require('zlib').inflateSync(Buffer.concat(d)); for (let y = 0; y < l; y++) for (let x = 0; x < l; x++) { const o = y * (l * 4 + 1) + 1 + x * 4; p.push((.2126 * r[o] + .7152 * r[o + 1] + .0722 * r[o + 2]) / 255) } return p }
const media = v => v.reduce((a, b) => a + b, 0) / v.length
test('as paredes gastas não escurecem o cômodo: luz perto da original e tábua branca com pouca tinta caída, em seis desenhos', () => {
  const T = `${K}/textures/block/worn`, orig = { paper_wall_stripe: .712, paper_wall_lozenge: .546, paper_wall_sprig: .756 }
  for (const [n, o] of Object.entries(orig)) { const m = media([1, 2, 3, 4, 5, 6].map(i => media(pontos(`${T}/${n}_${i}.png`)))); assert.ok(m > o * .75, `${n}: ${m.toFixed(3)} de ${o}`) }
  const P = [1, 2, 3, 4, 5, 6].map(i => pontos(`${T}/siding_white_${i}.png`)); assert.ok(media(P.map(media)) > .53)
  assert.equal(new Set(P.map(p => p.join())).size, 6)
  // fora da sombra entre tábuas (última linha de cada 8), ponto escuro é madeira à vista
  const caida = P.map(p => media(p.filter((_, i) => (i >> 5) % 8 !== 7).map(v => +(v < .47)))); assert.ok(media(caida) > .06 && media(caida) < .17, caida.map(x => x.toFixed(2)).join())
  for (const b of ['planking_0', 'planking_02', 'planking_1', 'planking_12', 'planking_22']) assert.equal(lista(Object.values(le(`${D}/${b}.json`).variants)[0]).length, 6, b)
})
test('a lixeira revistada continua azul e o sofá claro não leva a mancha dura', () => {
  for (const m of lista(Object.values(le(`${K}/blockstates/searched_indoorgarbagebin.json`).variants)[0])) assert.match(JSON.stringify(modelo(m.model)), /worn\/bin_piece/, m.model)
  for (const f of [`${D}/sofa.json`, `${D}/sofa_2.json`, `${K}/blockstates/searched_sofa.json`, `${K}/blockstates/searched_sofa_2.json`]) { const s = JSON.stringify(modelo(lista(Object.values(le(f).variants)[0])[2].model)); assert.match(s, /soil_light/, f); assert.ok(!/grime/.test(s), f) }
})
test('o sofá marrom e o verde, que dão saque, aparecem num cômodo escuro', () => {
  for (const [c, i] of [['brown', 0], ['green', 1]]) {
    const m = media(pontos(`${K}/textures/block/worn/couch_${c}.png`)); assert.ok(m > .3, `${c}: ${m.toFixed(3)}`)      // a lã do pack dá 0,18 e 0,25
    for (const f of [`${D}/sofa.json`, `${D}/sofa_2.json`, `${K}/blockstates/searched_sofa.json`, `${K}/blockstates/searched_sofa_2.json`]) { const s = JSON.stringify(modelo(lista(Object.values(le(f).variants)[0])[i].model)); assert.match(s, new RegExp('worn/couch_' + c), f); assert.ok(!/_wool/.test(s), f) }
  }
})
