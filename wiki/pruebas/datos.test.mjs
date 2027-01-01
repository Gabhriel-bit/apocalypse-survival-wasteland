// Los datos guardados tienen que ser los que hoy salen del pack. Además se comparan, por otro camino, los que más se leen.
import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { WIKI, PACK, RAIZ } from '../extraer/lib.mjs'
import { dePack, deJars, difieren } from '../extraer/extraer.mjs'
import { CARPETA, MINECRAFT } from '../extraer/jars.mjs'
import { valores } from '../extraer/valores.mjs'
import { leeDatos } from '../textos.mjs'
import { ESTACION, TABLAS } from '../tablas.mjs'
import { PAGINAS } from '../paginas.mjs'

const d = dePack(); const g = leeDatos(); const crudo = (...f) => fs.readFileSync(path.join(PACK, ...f), 'utf8')
// De dónde nace una criatura, leído por otro camino que el extractor, sobre el texto de los archivos: tablas de la horda, apariciones de noche, edificios infestados y en qué se convierte quien muere infectado.
const h = 'config/hordes/data/hordes/'; const guion = crudo(h + 'horde_data/scripts/default.json'); const tablas = [...guion.matchAll(/"hordes:(\w+)"/g)].map(m => m[1]).filter(n => fs.existsSync(path.join(PACK, h, `horde_data/tables/${n}.json`)))
const nacen = [...tablas.map(n => crudo(h + `horde_data/tables/${n}.json`)), crudo('config/incontrol/spawner.json'), /^\s*mobs = .*$/m.exec(crudo('defaultconfigs/lostsouls-server.toml'))[0], ...crudo(h + 'infection/infection_conversions.json').match(/"converts_to": "[^"]+"/g)].join('\n')
const revive = /(infectionSpawnsZombiePlayers|zombieGraves) = true/.test(crudo('config/hordes-common.toml')); const nace = id => new RegExp(`["=]${id}(?![a-z_])`).test(nacen) || (revive && /^hordes:\w+_player$/.test(id))
const jars = fs.existsSync(CARPETA) && fs.existsSync(MINECRAFT)
test('lo que sale del repositorio coincide con lo guardado', () => { assert.deepEqual(difieren(Object.entries(d)), []) })
test('lo que sale de los jars y los valores coinciden con lo guardado', { skip: !jars && 'faltan los jars o Minecraft 1.20.1 en esta PC' }, () => {
  const x = { ...d, ...deJars(d) }; assert.deepEqual(difieren([...Object.entries(x), ['valores', valores(x)]]), [])
})
test('la comparación se da cuenta de un número cambiado y de un archivo que falta', () => {
  const t = fs.mkdtempSync(path.join(os.tmpdir(), 'wiki-')); fs.copyFileSync(path.join(WIKI, 'datos/horda.json'), path.join(t, 'horda.json'))
  assert.deepEqual(difieren([['horda', d.horda]], t), []); assert.deepEqual(difieren([['horda', { ...d.horda, cada_dias: 8 }], ['jefes', d.jefes]], t), ['horda', 'jefes']); fs.rmSync(t, { recursive: true })
})
test('horda: días y tamaños leídos con otra lectura, y los que promete el README', () => {
  assert.equal(g.horda.cada_dias, Number(/hordeSpawnDays\s*=\s*(\d+)/.exec(crudo('config/hordes-common.toml'))[1]))
  const pasos = JSON.parse(crudo('config/hordes/data/hordes/horde_data/scripts/tamanho_por_dia.json')); assert.equal(g.horda.tope.por_oleada, Math.max(...pasos.map(p => p.value)))
  const en = n => g.horda.dias.find(x => x.dia === n).por_oleada; assert.deepEqual([7, 70, 196, 371].map(en), [28, 100, 200, 300])
})
test('contagio, élites y vida del jefe leídos con otra lectura', () => {
  for (const e of JSON.parse(crudo('config/hordes/data/hordes/infection/infection_entities.json'))) assert.equal(g.infeccion.contagian.find(c => c.mob === e.entity)?.chance, nace(e.entity) ? e.chance : undefined, e.entity)
  assert.equal(g.jefes.paciente_cero.vida, Number(/const PZ_VIDA = (\d+)/.exec(crudo('kubejs/server_scripts/lazaro.js'))[1]))
  assert.equal(g.valores.valores['elite.maxima'].valor, 0.3)
})
test('clases: las mismas que promete docs/CLASSES.md, con sus precios', () => {
  const c = g.clases; const md = fs.readFileSync(path.join(RAIZ, 'docs/CLASSES.md'), 'utf8'); const filas = [...md.matchAll(/^\| ([A-Z][A-Za-z ]+) \| (\d) \|/gm)]
  for (const x of c.clases) assert.ok(md.includes(`| ${x.nombre.en_us} |`), x.nombre.en_us); assert.equal(c.clases.length, 9); assert.deepEqual(filas.map(m => [m[1], Number(m[2])]), c.extras.map(e => [e.nombre.en_us, e.costo]))
  assert.equal(c.costo_total, 19); assert.equal(c.precios.length, 16); assert.equal(c.precios.reduce((a, p) => a + p.xp, 0), 132623); assert.deepEqual([0, 1, 2].map(n => c.precios.reduce((a, p) => a + p.items[n].n, 0)), [272, 91, 90])
  assert.equal(c.clases.find(x => x.id === 'medic').bonos.find(b => b.que === 'infection_resistance').valor, 0.5)
  const b = (id, que) => c.clases.find(x => x.id === id).bonos.find(x => x.que === que)?.valor; assert.deepEqual([b('ex_con', 'desgaste_golpe'), b('carpenter', 'corte'), b('carpenter', 'madera_mueble'), b('electrician', 'choque'), b('electrician', 'pieza_mueble'), b('diner_cook', 'comida'), b('diner_cook', 'sed')], [0.25, 0.3, 2, 0.5, 0.2, 0.2, 0.2])
})
test('desde qué día aparece cada mutante: todas las reglas de In Control, no solo la primera', () => {
  const m = g.criaturas.mobs; for (const r of JSON.parse(crudo('config/incontrol/spawn.json')).filter(r => r.maxdaycount && r.result === 'deny')) for (const id of [r.mob].flat()) if (m[id]) assert.ok(m[id].desde_dia >= r.maxdaycount, id)
  assert.equal(m['mutantszombies:zombie_brute'].desde_dia, 21); assert.equal(g.valores.valores['mutantes.desde_dia'].valor, 20); assert.equal(m['minecraft:zombie'].desde_dia, 0)
})
test('herramientas que el pack quitó: ni en las recetas ni en la tabla de armas de mano', () => {
  const r = g.objetos.retiradas; assert.equal(r.length, Number(/saem do pack \((\d+)\)/.exec(crudo('kubejs/startup_scripts/a_ferramentas_retiradas.js'))[1])); assert.ok(r.includes('minecraft:golden_sword'))
  assert.deepEqual(g.recetas.recetas.filter(x => r.includes(x.sale.item)).map(x => x.id), [])
  const l = leeDatos(); const { html } = TABLAS.armas_de_mano({ d: l, i: 'en_us', u: k => k, titulo: '' }); assert.ok(html.includes('Machete'))
  for (const id of r) { const n = l.nombres.items[id]?.en_us; if (n) assert.ok(!html.includes(`>${n}</th>`), id) }
})
test('agarre, primeros minutos y cofres de edificio infestado, con otra lectura', () => {
  const v = k => g.valores.valores[k].valor; const s = f => crudo('kubejs/server_scripts/' + f)
  assert.deepEqual([v('parada.bloques'), v('parada.minutos')], /DISTANCIA: (\d+), MINUTOS: (\d+)/.exec(s('parada_segura.js')).slice(1).map(Number))
  assert.deepEqual([v('agarre.desde_dia'), v('agarre.segundos'), v('zombi.armado_dia'), v('infestado.comun'), v('infestado.fuerte')], [2, 3, 2, 2, 4])
})
test('hornos y carne podrida: los números del registro de cambios', () => {
  assert.deepEqual(g.hornos.niveles.map(h => h.ticks), [180, 160, 140, 120, 80, 40, 40, 20, 5]); assert.equal(g.valores.valores['carne.recetas'].valor, 13)
})
test('hechos: lo que dice el pack hoy, con otra lectura', () => {
  const t = crudo('config/hordes-common.toml'); const v = k => new RegExp(k + '\\s*=\\s*true').test(t); const h = g.hechos.hechos
  assert.equal(h.infectado_zombi, v('infectionSpawnsZombiePlayers')); assert.equal(h.infectado_se_lleva, v('infectionSpawnsZombiePlayers') && v('zombiePlayersStoreItems'))
  assert.equal(h.guia_en_mision, fs.readdirSync(PACK).includes('patchouli_books') && /patchouli:guide_book/.test(crudo('config/ftbquests/quests/chapters/dia_zero.snbt')))
  assert.equal(h.mapa_de_papel, /xaerominimap:no_waypoints/.test(fs.readdirSync(path.join(PACK, 'kubejs/server_scripts')).map(f => crudo('kubejs/server_scripts/' + f)).join('\n')))
  assert.equal(h.agua_en_fogata, g.recetas.recetas.some(r => /campfire/.test(r.tipo) && /purified/.test(r.sale.item)))
})
test('versión y mods: uno por archivo, todos con versión y licencia', () => {
  assert.equal(g.version.version, /^version = "(.+)"/m.exec(crudo('pack.toml'))[1]); assert.equal(g.mods.mods.length, fs.readdirSync(path.join(PACK, 'mods')).filter(f => f.endsWith('.pw.toml')).length)
  assert.deepEqual(g.mods.mods.filter(m => !m.version || !m.licencia).map(m => m.nombre), [])
})
test('recetas: un ingrediente que es un arma o un accesorio concreto se nombra, no dice "cualquier arma"', () => {
  let n = 0; for (const r of g.recetas.recetas) for (const e of [].concat(r.entra ?? [])) { const m = /"?(?:GunId|AmmoId|AttachmentId)"?:\\?"([^"\\]+)/.exec(typeof e.nbt === 'string' ? e.nbt : JSON.stringify(e.nbt ?? '')); if (m) { n++; assert.equal(e.id, m[1], r.id); assert.ok(g.nombres.items[e.id], e.id) } }
  assert.ok(n > 5)
})
test('recetas: cada tipo tiene su mesa, y cada fluido y objeto que sale tiene nombre', () => {
  const r = g.recetas.recetas; assert.deepEqual([...new Set(r.map(x => x.tipo))].filter(t => !(t in ESTACION)), [])
  assert.deepEqual([...JSON.stringify(r).matchAll(/"fluido":"#?([^"]+)"/g)].map(m => m[1]).filter(x => !g.nombres.fluidos[x]?.es_es), []); assert.deepEqual(r.filter(x => !x.sale || x.sale.otro).map(x => x.id), [])
  assert.ok(r.length > 400)
})
test('ningún valor quedó vacío y las fuentes nombradas existen', () => {
  for (const [k, v] of Object.entries(g.valores.valores)) assert.ok(v.valor !== null && v.valor !== '' && !Number.isNaN(v.valor), k)
  const malas = Object.values(g).flatMap(x => x.fuentes ?? []).filter(f => /^(pack|scripts)\//.test(f)).filter(f => !fs.existsSync(path.join(RAIZ, f.split('*')[0].replace(/\/[^/]*$/, m => f.includes('*') ? '' : m)))); assert.deepEqual(malas, [])
})
test('lo medido en el juego es de los mods de hoy', { skip: !g.juego && 'todavía no hay medida (wiki/datos/juego.json)' }, async () => {
  const { huella } = await import('../extraer/juego.mjs'); assert.equal(g.juego.huella, huella(d.version), 'cambiaron los mods: hay que volver a medir con volcar_atributos.js')
  assert.equal(g.juego.mobs['minecraft:zombie'].vida, 20); assert.equal(g.juego.items['minecraft:diamond_chestplate'].armadura, 8); assert.equal(g.juego.items['minecraft:bread'].hambre, 5)
})
test('toda criatura de la wiki nace en el pack: ninguna que solo esté nombrada en un script', () => {
  assert.deepEqual(tablas.sort(), ['default', 'drowned'])
  assert.ok(nace('minecraft:zombie') && nace('hordes:drowned_player')); assert.ok(!nace('mutantmonsters:mutant_zombie_villager') && (revive || !nace('hordes:husk_player')), 'la prueba dejó de distinguir las que no aparecen')
  const lista = { criaturas: Object.keys(g.criaturas.mobs), contagio: g.infeccion.contagian.map(c => c.mob), nombres: Object.keys(g.nombres.mobs), medidas: Object.keys(g.juego?.mobs ?? {}).filter(id => id !== 'minecraft:wither'), botin: Object.keys(g.sueltan.mobs), minijefes: g.jefes.minijefes.flatMap(m => m.mobs), paginas: PAGINAS.map(p => p.mob).filter(Boolean) }
  for (const [de, ids] of Object.entries(lista)) { assert.ok(ids.length, de); assert.deepEqual(ids.filter(id => !nace(id)), [], `${de}: el pack nunca genera estas criaturas`) }
  // Para un id que ningún mod registra, el juego da los valores de un cerdo, que no tiene daño.
  assert.deepEqual(Object.entries(g.juego?.mobs ?? {}).filter(([, m]) => !m.dano).map(([id]) => id).filter(id => id !== 'minecraft:wither'), [], 'criaturas que no existen en ningún mod')
  for (const id of lista.criaturas) assert.ok(g.criaturas.mobs[id].nace_de.length, id)
})
test('toda criatura de la wiki tiene retrato', () => {
  assert.deepEqual(Object.keys(g.criaturas.mobs).filter(id => !fs.existsSync(path.join(WIKI, 'img/mob', id.replace(':', '_') + '.jpg'))), [])
})
test('nada de licencia cerrada en las imágenes ni correos en los datos: el repositorio es público', () => {
  const abierta = /\bMIT\b|GPL|GNU|Apache|MPL|\bCC0\b|Unlicense|BSD/i; const lic = Object.fromEntries(g.mods.mods.map(m => [m.id, m.licencia])); const dir = path.join(WIKI, 'img')
  // De un mod cerrado solo entra la criatura que dibuja el mod propio: su modelo y su textura son del proyecto.
  const propias = new Set([...fs.readFileSync(path.join(RAIZ, 'mods-propios/infectados/src/main/java/apocalypse/infectados/Tipos.java'), 'utf8').matchAll(/\b(?:pon|como)\("([a-z]+:[a-z_]+)"/g)].map(m => m[1].replace(':', '_') + '.jpg')); assert.ok(propias.size > 15)
  const malas = fs.readdirSync(path.join(dir, 'mob')).filter(f => !f.startsWith('minecraft_') && !propias.has(f) && !abierta.test(lic[f.split('_')[0]] ?? '')); assert.deepEqual(malas, [])
  // Una imagen nueva que no sea de una criatura se revisa a mano y se agrega acá.
  assert.deepEqual(fs.readdirSync(dir).filter(f => /\.(jpe?g|png|webp)$/.test(f)).sort(), ['ciudad.jpg', 'portada.jpg'])
  for (const f of fs.readdirSync(path.join(WIKI, 'datos'))) assert.ok(!/[\w.+-]+@[\w-]+\.\w/.test(fs.readFileSync(path.join(WIKI, 'datos', f), 'utf8')), 'correo en ' + f)
})
