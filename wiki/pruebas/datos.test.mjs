// Los datos guardados tienen que ser los que hoy salen del pack. Además se comparan, por otro camino, los que más se leen.
import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { WIKI, PACK, RAIZ, Zip } from '../extraer/lib.mjs'
import { dePack, deJars, difieren } from '../extraer/extraer.mjs'
import { CARPETA, MINECRAFT } from '../extraer/jars.mjs'
import { valores } from '../extraer/valores.mjs'
import { leeDatos, leeTextos } from '../textos.mjs'
import { ESTACION, TABLAS } from '../tablas.mjs'
import { PAGINAS, AGREGA } from '../paginas.mjs'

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
test('equilibrio de la 26.12.8.0: corazones, torre de radio, armaduras, Jetpack, granadas y botiquines, con otra lectura', () => {
  const v = k => g.valores.valores[k].valor; const s = crudo('kubejs/startup_scripts/teto_de_coracoes.js'); const tope = n => Number(new RegExp(`'simple_hearts:${n}'[^\\]]*?(\\d+)\\s*\\]`).exec(s)[1])
  assert.deepEqual([tope('heart_piece'), tope('eternal_heart')], [5, 1]); assert.equal(v('corazon.pieza.tope'), tope('heart_piece')); assert.equal(g.reglas.corazones.eterno, tope('eternal_heart')); assert.deepEqual([v('corazon.contenedor.tope'), v('corazon.eterno.da'), v('corazon.eterno.chance')], [10, 5, 0.1])
  assert.deepEqual([10, 50, 100].map(p => v(`radio.pedido.${p}`)), [10, 150, 275]); assert.deepEqual([v('radio.puntos_minimos'), v('radio.puntos_maximos')], [10, 100])
  const cfg = (c, e = '') => Number(new RegExp(`refined_obsidian${c}${e} = ([\\d.]+)`).exec(crudo('config/Mekanism/tools.toml'))[1]); const ob = ['helmet', 'chestplate', 'leggings', 'boots'].map(p => g.juego.items['mekanismtools:refined_obsidian_' + p])
  assert.deepEqual(ob.map(o => o.armadura), ['Helmet', 'Chestplate', 'Legging', 'Boot'].map(c => cfg(c, 'Armor'))); assert.deepEqual(ob.map(o => o.armadura), [4, 9, 6, 3]); assert.deepEqual(ob.map(o => o.dureza), Array(4).fill(cfg('Toughness'))); assert.equal(cfg('Toughness'), 3)
  const sale = id => g.recetas.recetas.filter(r => r.sale?.item === id || r.sale?.id === id); assert.match(crudo('kubejs/startup_scripts/a_ferramentas_retiradas.js'), /ARMADURAS_RETIRADAS = .*'mekanismtools:osmium_'/)
  for (const p of ['helmet', 'chestplate', 'leggings', 'boots']) { const id = 'mekanismtools:osmium_' + p; assert.ok(g.objetos.armaduras_retiradas.includes(id), id); assert.deepEqual(sale(id), [], id) }
  assert.match(JSON.stringify(sale('mekanism:jetpack')), /pellet_polonium|pellets\/polonium/); for (const x of ['m67', 'rgn']) { const r = sale('lrtactical:' + x); assert.equal(r.length, 1, x); assert.ok(r[0].entra.some(e => e.tag === 'forge:plates/iron' && e.n === 1), x); assert.equal(r[0].sale.n, 3) }
  const giro = sale('immersive_aircraft:gyrodyne'); assert.equal(giro.length, 1); assert.deepEqual([giro[0].clave.M.item, giro[0].clave.X.item, giro[0].vuelve[0].item], ['tfmg:steel_mechanism', 'kubejs:projeto_oficina', 'kubejs:projeto_oficina'])
  assert.doesNotMatch(crudo('config/improvedmobs/equipment.json'), /(osmium|refined_obsidian)_(helmet|chestplate|leggings|boots)/); for (const m of ['osmium', 'refined_obsidian']) for (const p of ['helmet', 'chestplate', 'leggings', 'boots']) assert.match(crudo('config/Mekanism/tools.toml').split(`[tools.mobArmorSpawnRate.${m}]`)[1].split('[tools.')[0], new RegExp(`${p}Chance = 0\\.0`), m + p)
  assert.equal(v('airdrop.espera_pedido'), 60 * Number(/waveDeliveryCooldownMinutes = (\d+)/.exec(crudo('config/radiotowers-common.toml'))[1]))
  for (const c of ['carfak', 'cms', 'surv12', 'ibuprofen']) assert.ok(!g.infeccion.curas.includes('lrtactical:' + c), c)
})
test('infección: la página nombra todas las curas y ninguna medicina que no cura pasa por cura', () => {
  const l = leeTextos({ crudo: true }).infeccion.filter(x => x.clave.startsWith('wiki.infeccion.cura.')); const no = l.find(x => x.clave.endsWith('.botiquin')); const si = l.filter(x => x.tipo === 'lista')
  const kit = n => JSON.parse(crudo(`kubejs/data/lrtactical/index/consumable/${n}.json`))
  for (const i of ['en_us', 'es_es', 'pt_br']) {
    assert.deepEqual(si.map(x => /^\*\*\{item:([^}]+)\}/.exec(x[i])[1]).sort(), [...g.infeccion.curas].sort()); for (const x of si) assert.match(x[i], /\b(cures|cura)\b/i, x.clave)
    for (const n of ['carfak', 'ibuprofen', 'cms', 'surv12', 'blood_pack', 'amoxycillin']) { assert.ok(no[i].includes(`{item:lrtactical:${n}}`), n); assert.ok(!g.infeccion.curas.includes('lrtactical:' + n), n) }
  }
  for (const n of ['carfak', 'ibuprofen', 'cms', 'surv12', 'blood_pack']) assert.doesNotMatch(JSON.stringify(kit(n)), /@harmful|@all|hordes:/, n)
})
test('muerte: los textos dicen qué corazones se pierden, y nadie dice que se quedan todos', () => {
  const t = fs.readFileSync(path.join(WIKI, 'textos/muerte-y-radios.csv'), 'utf8'); const l = t.split(/\r?\n/).find(x => x.startsWith('wiki.muerte-y-radios.pasa.vida,')); assert.equal(l.match(/\*\*[^*]*\{item:simple_hearts:heart_piece\}[^*]*\*\*/g).length, 3)
  assert.doesNotMatch(t, /keep all your hearts|todos tus corazones|todos os (seus )?corações/i)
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
// Día, lugar y horda de cada criatura, leídos otra vez sobre el texto de los archivos, sin pasar por el extractor.
const reglas = JSON.parse(crudo('config/incontrol/spawn.json')); const tope = id => Math.max(0, ...reglas.filter(r => r.maxdaycount && JSON.stringify(r.mob).includes(`"${id}"`)).map(r => r.maxdaycount))
const cadaHorda = Number(/hordeSpawnDays = (\d+)/.exec(crudo('config/hordes-common.toml'))[1])
const primeraHorda = id => { const de = [...crudo(h + 'horde_data/tables/default.json').matchAll(/\{[^{}]*\}/g)].map(m => JSON.parse(m[0])).filter(e => e.entity === id).map(e => e.first_day); return de.length ? Math.max(cadaHorda, Math.min(...de)) : null }
const hordaDelMar = id => { const de = [...crudo(h + 'horde_data/tables/drowned.json').matchAll(new RegExp(`"${id}(?:\\{.*\\})?-\\d+-(\\d+)-\\d+"`, 'g'))].map(m => Number(m[1])); return de.length ? Math.max(cadaHorda, Math.min(...de)) : null }
const deNoche = id => { const de = JSON.parse(crudo('config/incontrol/spawner.json')).filter(s => JSON.stringify(s.mob).includes(`"${id}"`)).map(s => Number(/dia(\d+)/.exec(JSON.stringify(s))[1])); return de.length ? Math.min(...de) : null }
const enEdificios = id => new RegExp(`=${id}["']`).test(/^\s*mobs = .*$/m.exec(crudo('defaultconfigs/lostsouls-server.toml'))[0])
const LUGAR = { // dónde tiene que decir la wiki que nace sola cada una, y un bioma que lo demuestra
  'minecraft:zombie': ['todos', 'plains'], 'minecraft:zombie_villager': ['todos', 'plains'], 'minecraft:husk': ['desierto', 'desert'], 'minecraft:drowned': ['agua', 'river'], 'minecraft:zombified_piglin': ['nether', 'nether_wastes'],
  'rottencreatures:burned': ['nether', 'nether_wastes'], 'rottencreatures:frostbitten': ['nieve', 'snowy_plains'], 'rottencreatures:swampy': ['pantano', 'swamp'], 'rottencreatures:mummy': ['desierto', 'desert'], 'rottencreatures:undead_miner': ['bajo_tierra', 'plains'], 'rottencreatures:dead_beard': ['playa', 'beach'],
  ...Object.fromEntries(['crawler', 'blister_zombie', 'split_head_zombie', 'spitter', 'zombie_brute', 'mutant_zombie', 'mutant_brute', 'rotten_mutant'].map(n => ['mutantszombies:' + n, ['todos', 'plains']])), 'mutantmonsters:mutant_zombie': ['todos', 'plains']
}
const SUCESO = { 'rottencreatures:immortal': 'tormenta', 'rottencreatures:zap': 'toque' }
test('día en que aparece, lugar y horda de todas las criaturas: lo que dice la wiki es lo que hace el pack', () => {
  const malas = []; const ids = Object.keys(g.criaturas.mobs); assert.equal(ids.length, 26)
  for (const id of ids) {
    const m = g.criaturas.mobs[id]; const horda = primeraHorda(id); const mar = hordaDelMar(id); const noche = deNoche(id); const sitios = []
    if (LUGAR[id]) sitios.push([LUGAR[id][0], tope(id)]); if (enEdificios(id)) sitios.push(['edificios', tope(id)]); if (id === 'minecraft:zoglin') sitios.push(['hoglin', 0])
    if (!sitios.length) { if (horda) sitios.push(['horda', horda]); if (noche) sitios.push(['noche', noche]); if (mar) sitios.push(['horda_mar', mar]) }
    const pack = { dia: Math.min(...sitios.map(s => s[1])), suceso: SUCESO[id] ?? (revive && /^hordes:/.test(id) ? 'muerte' : null), lugares: sitios.map(s => s[0]).join(), horda: horda ?? mar, mar: !horda && !!mar }
    const wiki = { dia: m.desde_dia, suceso: m.cualquier_dia, lugares: m.lugares.join(), horda: m.horda_dia, mar: m.horda_solo_mar }
    if (JSON.stringify(pack) !== JSON.stringify(wiki)) malas.push(`${id}: pack ${JSON.stringify(pack)}, wiki ${JSON.stringify(wiki)}`)
    assert.equal(!!LUGAR[id], !!g.biomas.mobs[id], `${id}: nace sola en ${g.biomas.mobs[id]}`); if (LUGAR[id]) assert.ok(g.biomas.mobs[id].includes('minecraft:' + LUGAR[id][1]), id)
  }
  assert.deepEqual(malas, [])
  // El jugador infectado: desde el día 21 con la horda, y cualquier día solo si el pack deja que un muerto se levante.
  assert.deepEqual([primeraHorda('hordes:zombie_player'), g.criaturas.mobs['hordes:zombie_player'].desde_dia, g.criaturas.mobs['hordes:zombie_player'].cualquier_dia], [21, 21, revive ? 'muerte' : null])
  // La tormenta: ninguna regla que mire a quien entra al mundo frena al Inmortal, y el pack no apaga las tormentas.
  assert.ok(reglas.filter(r => r.when === 'onjoin' && r.maxdaycount).length === 0); assert.match(crudo('config/Weather2/Storm.toml'), /preventServerThunderstorms = false/)
  // El mar: la tabla de ahogados solo se usa en biomas de océano que no estén helados.
  assert.match(guion, /"hordes:drowned"[\s\S]*#minecraft:is_ocean[\s\S]*hordes:not[\s\S]*minecraft:frozen_ocean/)
  for (const k of ['crawlers', 'blisterZombies', 'splitHeadZombie', 'spitterZombies', 'zombieBrutes', 'mutantZombie', 'mutantBrutes', 'rottenMutants']) assert.match(crudo('defaultconfigs/mutantszombies-server.toml'), new RegExp(`^${k}SpawnNaturally = true`, 'm'), k)
  assert.ok(Number(/^\s*mutant_zombie_spawn_weight = ([\d.]+)/m.exec(crudo('config/mutantmonsters-common.toml'))[1]) > 0)
})
test('lugar de las criaturas: los archivos de cada mod dicen lo mismo', { skip: !jars && 'faltan los jars de los mods' }, () => {
  const abre = re => new Zip(path.join(CARPETA, fs.readdirSync(CARPETA).filter(f => re.test(f) && d.version.mods.some(m => m.jar === f))[0])); const rc = abre(/^rottencreatures/); const mz = abre(/^MutantsZombies/)
  const etiqueta = { burned: 'nether_wastes', frostbitten: 'structure/igloo', swampy: 'ruined_portal_swamp', mummy: 'desert_pyramid', undead_miner: 'is_overworld', dead_beard: 'shipwreck_beached' }; const t = 'data/rottencreatures/tags/worldgen/biome/'
  for (const [n, b] of Object.entries(etiqueta)) assert.ok(rc.texto(`${t}can_${n}_spawn_on.json`).includes(b), n)
  for (const n of ['zap', 'immortal', 'zombie_lackey']) assert.equal(rc.texto(`${t}can_${n}_spawn_on.json`), null, n)
  for (const id of Object.keys(LUGAR).filter(i => i.startsWith('mutantszombies:'))) assert.match(mz.texto(`data/mutantszombies/forge/biome_modifier/${id.split(':')[1]}_biome_modifier.json`), /#minecraft:is_overworld/, id)
  const clase = fin => rc.bytes(rc.nombres().find(n => n.endsWith(fin))).toString('latin1'); assert.match(clase('/common/ServerLevelMixin.class'), /immortalChance/); assert.match(clase('/immortal/Immortal.class'), /convertToZap/)
})
test('la ficha y la lista muestran el día, el lugar y la horda en los tres idiomas', () => {
  const ui = Object.fromEntries(fs.readFileSync(path.join(WIKI, 'textos/_interfaz.csv'), 'utf8').split(/\r?\n/).map(l => [l.split(',')[0].replace('wiki.', ''), l]))
  const claves = Object.values(g.criaturas.mobs).flatMap(m => [...m.lugares.map(l => 't.lugar_' + l), ...(m.cualquier_dia ? ['t.suceso_' + m.cualquier_dia] : [])]); assert.deepEqual([...new Set([...claves, 't.suceso_muerte', 't.horda_mar', 't.aparece_en'])].filter(k => !ui[k]), [])
  const dato = (id, otro = {}) => TABLAS.ficha_mob({ d: { ...g, criaturas: { ...g.criaturas, mobs: { ...g.criaturas.mobs, [id]: { ...g.criaturas.mobs[id], ...otro } } } }, i: 'es_es', u: k => k, pag: { mob: id }, img: () => '', hayFoto: () => false }).html
  assert.match(dato('minecraft:drowned'), /<dt>t\.en_horda<\/dt><dd>t\.horda_mar/); assert.match(dato('minecraft:zombified_piglin'), /<dd>t\.no_horda/)
  assert.match(dato('hordes:zombie_player', { cualquier_dia: 'muerte' }), /<dd>t\.desde_dia 21, t\.suceso_muerte<\/dd>/) // si se prende la opción, dice las dos cosas
})
test('toda criatura de la wiki tiene retrato', () => {
  assert.deepEqual(Object.keys(g.criaturas.mobs).filter(id => !fs.existsSync(path.join(WIKI, 'img/mob', id.replace(':', '_') + '.jpg'))), [])
})
test('torre: cuánto se inclina, leído del guion, y los textos que dicen derecho hacia abajo', () => {
  const s = crudo('kubejs/startup_scripts/torre_monitoramento.js'); const n = k => Number(new RegExp(`^ *${k}: (-?\\d+),`, 'm').exec(s)[1]); const p = /PERTO: \{ RAIO: (\d+), PITCH_MIN: (-?\d+)/.exec(s)
  const t = g.reglas.torre; assert.deepEqual([t.arriba, t.abajo, t.cerca, t.arriba_cerca], [-n('PITCH_MIN'), n('PITCH_MAX'), Number(p[1]), -Number(p[2])])
  // La página dice "derecho" en vez de dar el número: si deja de ser 90, hay que escribirla de nuevo.
  assert.deepEqual([t.abajo, t.arriba_cerca], [90, 90]); const l = leeTextos({ crudo: true }).armas.find(x => x.clave === 'wiki.armas.torre.apunta')
  for (const [i, r] of [['en_us', /straight down/], ['es_es', /derecho hacia abajo/], ['pt_br', /reto pra baixo/]]) assert.match(l[i], r)
})
test('una sección que agrega el sitio va al final de otra: nunca se queda con los puntos de la de arriba', () => {
  const T = leeTextos({ crudo: true }); let vistas = 0
  for (const [p, xs] of Object.entries(AGREGA)) for (const [tras, ...nuevas] of xs) {
    if (!nuevas.some(x => x[0] === 'h2')) continue
    let n = T[p].findIndex(l => l.clave === `wiki.${p}.${tras}`); assert.ok(n >= 0, p + ' ' + tras); vistas++
    if (/^(lista|paso)$/.test(T[p][n].tipo)) while (T[p][n + 1]?.tipo === T[p][n].tipo) n++ // el generador la pone después de la lista entera
    assert.ok(!T[p][n + 1] || T[p][n + 1].tipo === 'h2', `${p}: ${T[p][n + 1]?.clave} queda debajo de la sección agregada`)
  }
  assert.ok(vistas >= 3)
})
test('Round Assembler: el visor y los nombres de la pantalla son los del juego, y hay una captura por idioma', () => {
  const l = leeTextos({ crudo: true }).armas; const de = k => l.find(x => x.clave === 'wiki.armas.maquina.' + k)
  for (const [i, c] of [['en_us', 'en'], ['es_es', 'es'], ['pt_br', 'pt']]) {
    const j = JSON.parse(crudo(`kubejs/assets/kubejs/lang/${i}.json`)); const k = x => j['gui.kubejs.ammo_matrix.' + x]
    for (const [f, e] of [['espera', 'state.idle'], ['sin_energia', 'state.no_power'], ['llena', 'state.output_full'], ['p1', 'recipe'], ['p5', 'output']]) assert.ok(de(f)[i].startsWith(`**${k(e)}.**`), `${i} ${f}: ${k(e)}`)
    assert.ok(de('p6')[i].startsWith(`**${k('upgrades')}:**`), i); assert.ok(fs.existsSync(path.join(WIKI, `img/round-assembler-pantalla.${c}.jpg`)))
  }
})
test('nada de licencia cerrada en las imágenes ni correos en los datos: el repositorio es público', () => {
  const abierta = /\bMIT\b|GPL|GNU|Apache|MPL|\bCC0\b|Unlicense|BSD/i; const lic = Object.fromEntries(g.mods.mods.map(m => [m.id, m.licencia])); const dir = path.join(WIKI, 'img')
  // De un mod cerrado solo entra la criatura que dibuja el mod propio: su modelo y su textura son del proyecto.
  const propias = new Set([...fs.readFileSync(path.join(RAIZ, 'mods-propios/infectados/src/main/java/apocalypse/infectados/Tipos.java'), 'utf8').matchAll(/\b(?:pon|como)\("([a-z]+:[a-z_]+)"/g)].map(m => m[1].replace(':', '_') + '.jpg')); assert.ok(propias.size > 15)
  const malas = fs.readdirSync(path.join(dir, 'mob')).filter(f => !f.startsWith('minecraft_') && !propias.has(f) && !abierta.test(lic[f.split('_')[0]] ?? '')); assert.deepEqual(malas, [])
  // Una imagen nueva que no sea de una criatura se revisa a mano y se agrega acá.
  assert.deepEqual(fs.readdirSync(dir).filter(f => /\.(jpe?g|png|webp)$/.test(f)).sort(), ['ciudad.jpg', 'portada.jpg', ...['en', 'es', 'pt'].map(c => `round-assembler-pantalla.${c}.jpg`), 'round-assembler.jpg'])
  for (const f of fs.readdirSync(path.join(WIKI, 'datos'))) assert.ok(!/[\w.+-]+@[\w-]+\.\w/.test(fs.readFileSync(path.join(WIKI, 'datos', f), 'utf8')), 'correo en ' + f)
})
