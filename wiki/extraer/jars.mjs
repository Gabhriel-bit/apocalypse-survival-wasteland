// Datos que están dentro de los mods y de Minecraft 1.20.1: nombres oficiales por idioma, armas, licencias, botín propio
// de cada criatura, agua y curas. Solo lee; cada jar se comprueba con el sha1 que fija pack/mods/*.pw.toml.
import fs from 'node:fs'
import path from 'node:path'
import os from 'node:os'
import { RAIZ, IDIOMAS, Zip, json, toml, lee, existe, lista, redondea } from './lib.mjs'
import { entradas } from './pack.mjs'
import { trasCadena } from './clase.mjs'

// Los jars que baja scripts/fetch.py: en esta copia del repositorio o en la de al lado.
export const CARPETA = process.env.WIKI_JARS ?? [path.join(RAIZ, 'tools', 'jarcache')].find(d => fs.existsSync(d)) ?? path.join(RAIZ, 'tools', 'jarcache')
export const MINECRAFT = process.env.WIKI_MINECRAFT ?? path.join(os.homedir(), 'curseforge', 'minecraft', 'Install')

export function abre (version) {
  const jars = []; const faltan = []; const distintos = []
  for (const m of version.mods) {
    const a = path.join(CARPETA, m.jar)
    if (!fs.existsSync(a)) { faltan.push(m.jar); continue }
    const z = new Zip(a)
    if (z.sha1() !== m.sha1) { distintos.push(m.jar); continue }
    jars.push({ ...m, z })
  }
  return { jars, faltan, distintos }
}

// ---------------------------------------------------------------- nombres
function idiomasMinecraft () {
  const indice = json(fs.readFileSync(path.join(MINECRAFT, 'assets', 'indexes', '5.json'), 'utf8')).objects
  const v = new Zip(path.join(MINECRAFT, 'versions', '1.20.1', '1.20.1.jar'))
  const de = l => { const h = indice[`minecraft/lang/${l}.json`].hash; return json(fs.readFileSync(path.join(MINECRAFT, 'assets', 'objects', h.slice(0, 2), h), 'utf8')) }
  const f = lee('pack.toml').match(/forge = "([\d.]+)"/)[1]; const forge = new Zip(path.join(MINECRAFT, 'libraries', 'net', 'minecraftforge', 'forge', `1.20.1-${f}`, `forge-1.20.1-${f}-universal.jar`))
  return { en_us: json(v.texto('assets/minecraft/lang/en_us.json')), es_es: de('es_es'), pt_br: de('pt_br'), v, forge }
}

export function textos (jars) {
  const mc = idiomasMinecraft()
  const L = Object.fromEntries(IDIOMAS.map(i => [i, { ...mc[i] }]))
  for (const { z } of jars) {
    for (const n of z.nombres()) {
      const m = /(?:^|\/)assets\/[^/]+\/lang\/(en_us|es_es|pt_br)\.json$/.exec(n)
      if (m) try { Object.assign(L[m[1]], json(z.texto(n))) } catch {}
    }
  }
  for (const ns of lista('kubejs/assets')) for (const i of IDIOMAS) { const f = `kubejs/assets/${ns}/lang/${i}.json`; if (existe(f)) Object.assign(L[i], json(lee(f))) }
  for (const i of IDIOMAS) { const n = L[i]['book.patchouli.guia_de_campo.name']; if (n) L[i]['item.patchouli.guide_book'] = n } // el objeto muestra el nombre del libro que abre
  return { L, mc }
}

const limpio = s => s?.replace(/§./g, '').trim()
export function nombra (L, objetos, indices) {
  return (clase, id) => { // clase: item | mob
    const [ns, n] = id.split(':'); const k = `${ns}.${n.replaceAll('/', '.')}`
    const camello = n.split('_').map(p => p[0]?.toUpperCase() + p.slice(1)).join('')
    const claves = clase === 'mob' ? [`entity.${k}`, `entity.${ns}.${camello}.name`] : [indices[id], `item.${k}`, `block.${k}`].filter(Boolean)
    const en = claves.map(c => L.en_us[c]).find(Boolean) ?? objetos[id]?.nombre
    if (!en) return null
    const r = { en_us: limpio(en) }
    for (const i of ['es_es', 'pt_br']) r[i] = limpio(claves.map(c => L[i][c]).find(Boolean)) ?? r.en_us
    return r
  }
}

// ---------------------------------------------------------------- armas y munición (TaCZ y Daffa's Arsenal)
export function armas (jars, niveles) {
  const guns = {}; const nombres = {}
  for (const { z, jar } of jars) {
    for (const n of z.nombres()) {
      const m = /^(.*\/data\/)([^/]+)\/index\/(guns|ammo|attachments)\/(.+)\.json$/.exec(n); if (!m) continue
      const j = json(z.texto(n)); const id = m[2] + ':' + m[4]; nombres[id] = j.name
      if (m[3] !== 'guns') continue
      const [dns, dn] = j.data.split(':'); const d = json(z.texto(`${m[1]}${dns}/data/guns/${dn}.json`)); const b = d.bullet
      guns[id] = {
        clase: j.type, nivel: niveles[id]?.nivel ?? null, municion: d.ammo, cargador: d.ammo_amount ?? (d.reload?.type === 'inventory' ? 'inventario' : null), dano: b.damage, perdigones: b.bullet_amount ?? 1,
        cabeza: b.extra_damage?.head_shot_multiplier ?? 1, perfora: b.extra_damage?.armor_ignore ?? 0, por_minuto: d.rpm, modos: d.fire_mode, jar
      }
    }
  }
  return { armas: Object.fromEntries(Object.entries(guns).sort((a, b) => (a[1].nivel ?? 9) - (b[1].nivel ?? 9) || a[0].localeCompare(b[0]))), nombres }
}

// ---------------------------------------------------------------- botín propio de cada criatura
// Biomas en que cada criatura nace sola, según los archivos de los mods y de Minecraft. Si el pack lo apaga, lo mira pack.mjs.
export function biomas (jars, mc, mobs) {
  const r = {}; const pon = (id, bs) => { if (mobs.includes(id)) r[id] = [...new Set([...(r[id] ?? []), ...bs])].sort() }
  const abre = x => [x].flat().flatMap(b => b.startsWith('#') ? abre(json(mc.v.texto(`data/minecraft/tags/worldgen/biome/${b.split(':')[1]}.json`)).values) : [b])
  for (const n of mc.v.nombres()) { const m = /^data\/minecraft\/worldgen\/biome\/(\w+)\.json$/.exec(n); if (m) Object.values(json(mc.v.texto(n)).spawners).flat().forEach(s => pon(s.type, ['minecraft:' + m[1]])) }
  for (const { z } of jars) {
    for (const n of z.nombres()) {
      if (/^data\/[^/]+\/forge\/biome_modifier\/.+\.json$/.test(n)) { const j = json(z.texto(n)); const ids = [j.entity, ...[j.spawners ?? []].flat().map(s => s.type)].filter(id => mobs.includes(id)); ids.forEach(id => pon(id, abre(j.biomes))) }
      const m = /^data\/rottencreatures\/tags\/worldgen\/biome\/can_(\w+)_spawn_on\.json$/.exec(n); if (m) pon('rottencreatures:' + m[1], abre(json(z.texto(n)).values)) // Rotten Creatures nombra sus biomas con etiquetas propias
    }
  }
  pon('mutantmonsters:mutant_zombie', r['minecraft:zombie']) // lo dice su configuración: nace en todo bioma donde nace el común
  return r
}

export function sueltan (jars, mc, mobs) {
  const r = {}
  for (const id of mobs) {
    const [ns, n] = id.split(':'); const ruta = `data/${ns}/loot_tables/entities/${n}.json`
    const t = ns === 'minecraft' ? mc.v.texto(ruta) : jars.map(j => j.z.texto(ruta)).find(Boolean)
    r[id] = t ? entradas(json(t)) : null
  }
  return r
}

// ---------------------------------------------------------------- agua y curas de Legendary Survival Overhaul
export function agua (jars) {
  const { z } = jars.find(j => j.archivo === 'legendary-survival-overhaul'); const r = {}; const curas = {}
  for (const n of z.nombres()) {
    let m = /^data\/(minecraft|legendarysurvivaloverhaul)\/legendarysurvivaloverhaul\/thirst\/consumables\/(.+)\.json$/.exec(n)
    if (m) { r[`${m[1]}:${m[2]}`] = [].concat(json(z.texto(n))).map(j => ({ agua: j.hydration, saturacion: j.saturation, ...(Object.keys(j.properties ?? {}).length ? { si: j.properties } : {}), ...(j.effects?.length ? { efectos: j.effects.map(e => ({ efecto: e.effect ?? e.name, chance: e.chance, ticks: e.duration })) } : {}) })) }
    m = /^data\/(minecraft|legendarysurvivaloverhaul)\/legendarysurvivaloverhaul\/body_damage\/consumables\/(.+)\.json$/.exec(n)
    if (m) curas[`${m[1]}:${m[2]}`] = json(z.texto(n))
  }
  return { bebidas: r, curas }
}

// ---------------------------------------------------------------- valores que el pack no cambia y salen del propio mod
export function propios (jars) {
  const de = a => { const j = jars.find(j => j.jar.toLowerCase().startsWith(a)); if (!j) throw Error('falta el jar ' + a); return j.z }
  const salud = Object.keys(json(de('just_barricades').texto('assets/just_barricades/blockstates/oak_barricade.json')).variants).map(v => Number(/health=(\d)/.exec(v)[1]))
  const pilas = trasCadena(de('tacz-forge').bytes('com/tacz/guns/config/sync/SyncConfig.class'), 'AmmoBoxStackSize')
  return {
    caja_municion_pilas: { hierro: pilas, oro: pilas * 2, diamante: pilas * 3 }, // AmmoBoxItem: pila × AmmoBoxStackSize × (nivel + 1)
    barricada_capas: Math.max(...salud),
    corazones: { contenedor_tope: trasCadena(de('simple_hearts').bytes('net/yrit/simplehearts/procedures/ConfigInitProcedure.class'), 'HeartContainerLimit'), eterno_da: Number(/Gain (\d+) hearts/.exec(json(de('simple_hearts').texto('assets/simple_hearts/lang/en_us.json'))['advancements.eternal_power.descr'])[1]) }
  }
}

// ---------------------------------------------------------------- etiquetas (#forge:ingots/steel): un objeto que las represente
export function etiquetas (jars, mc, usadas) {
  const t = {}
  for (const z of [mc.v, mc.forge, ...jars.map(j => j.z)]) for (const n of z.nombres()) {
    const m = /^data\/([^/]+)\/tags\/items\/(.+)\.json$/.exec(n); if (!m) continue
    try { (t[m[1] + ':' + m[2]] ??= []).push(...json(z.texto(n)).values.map(v => v.id ?? v)) } catch {}
  }
  const orden = json(lee('config/almostunified/unify.json')).modPriorities
  const abre = (k, visto = new Set()) => visto.has(k) ? [] : (visto.add(k), (t[k] ?? []).flatMap(v => v[0] === '#' ? abre(v.slice(1), visto) : [v]))
  const peso = i => { const n = orden.indexOf(i.split(':')[0]); return n < 0 ? 99 : n }
  return Object.fromEntries(usadas.map(k => { const l = [...new Set(abre(k))]; return [k, l.sort((a, b) => peso(a) - peso(b))[0] ?? null] }))
}

// ---------------------------------------------------------------- versión y licencia de cada mod
export function mods (version, jars) {
  return version.mods.map(m => {
    const j = jars.find(x => x.jar === m.jar)
    const t = j?.z.texto('META-INF/mods.toml'); let r = { version: null, licencia: null, autores: null }
    if (t) {
      const d = toml(t); const x = d.mods?.[0] ?? {}
      const man = /^Implementation-Version:\s*(.+)$/m.exec(j.z.texto('META-INF/MANIFEST.MF') ?? '')?.[1].trim()
      let v = String(x.version ?? ''); if (!v || v.includes('${')) v = man ?? null
      r = { version: v, licencia: d.license ?? null, autores: (x.authors ?? d.authors)?.replace(/\s*[(<]?[\w.+-]+@[\w-]+\.[\w.]+[)>]?/g, '') ?? null, // sin correos
        id: x.modId, ...(x.displayURL ? { pagina: x.displayURL } : {}) }
    }
    return { nombre: m.nombre, jar: m.jar, lado: m.lado, proyecto: m.proyecto, sha1: m.sha1, ...r }
  }).sort((a, b) => a.nombre.replace(/^\W+/, '').localeCompare(b.nombre.replace(/^\W+/, '')))
}

// ---------------------------------------------------------------- hornos por nivel: el valor del pack o, si no lo cambia, el del mod
export const NIVELES_HORNO = ['copper', 'iron', 'silver', 'gold', 'diamond', 'emerald', 'crystal', 'obsidian', 'netherite']
export function hornos (jars) {
  const clase = jars.find(j => /^ironfurnaces/i.test(j.jar)).z.bytes('ironfurnaces/Config.class'); const pack = toml(lee('config/ironfurnaces-client.toml')).furnaces
  return { comun: 200, niveles: NIVELES_HORNO.map(n => ({ item: `ironfurnaces:${n}_furnace`, ticks: pack[n + '_furnace']?.speed ?? trasCadena(clase, n + '_furnace.speed') })) }
}
