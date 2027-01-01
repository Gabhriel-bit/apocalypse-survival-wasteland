// Genera wiki/datos/*.json. Uso:
//   node wiki/extraer/extraer.mjs           todo (necesita los jars; ver jars.mjs)
//   node wiki/extraer/extraer.mjs --pack    solo lo que sale del repositorio
//   node wiki/extraer/extraer.mjs --revisa  no escribe: falla si algo guardado ya no coincide con el pack
import fs from 'node:fs'
import path from 'node:path'
import { WIKI, IDIOMAS, escribe } from './lib.mjs'
import * as P from './pack.mjs'
import * as J from './jars.mjs'
import { NIVELES_HORNO } from './jars.mjs'
import { valores, llavesMd } from './valores.mjs'

const DATOS = path.join(WIKI, 'datos')
const biomasGuardados = () => { const f = path.join(DATOS, 'biomas.json'); return fs.existsSync(f) ? JSON.parse(fs.readFileSync(f, 'utf8')).mobs : {} }
export const dePack = () => ({
  horda: P.horda(), dificultad: P.dificultad(), infeccion: P.infeccion(), criaturas: P.criaturas(biomasGuardados()), jefes: P.jefes(), botin: P.botin(),
  recetas: P.recetas(), objetos: P.objetos(), supervivencia: P.supervivencia(), reglas: P.reglas(), vehiculos: P.vehiculos(), lugares: P.lugares(),
  clases: P.clases(), hechos: P.hechos(), teclas: P.teclas(), misiones: P.misiones(), version: P.version()
})

export function idsUsados (d) { // todo id de objeto o criatura que aparece en los datos o en los textos
  const items = new Set(); const mobs = new Set(Object.keys(d.criaturas.mobs))
  const ve = v => {
    if (Array.isArray(v)) return v.forEach(ve)
    if (v && typeof v === 'object') { for (const [k, x] of Object.entries(v)) { if (typeof x === 'string' && !(k === 'id' && v.archivo) && ['item', 'icono', 'id', 'de', 'a', 'repara_con'].includes(k) && /^[a-z0-9_.-]+:[a-z0-9_/.-]+$/.test(x)) items.add(x); ve(x) } }
  }
  ve([d.recetas.recetas, d.recetas.cambios, d.botin, d.infeccion, d.criaturas, d.supervivencia, d.vehiculos, d.misiones, d.jefes, d.sueltan, d.agua, d.clases.clases, d.clases.precios])
  ESTACIONES.forEach(i => items.add(i)); Object.values(d.etiquetas ?? {}).forEach(i => i && items.add(i))
  Object.keys(d.objetos.objetos).forEach(i => items.add(i)); d.infeccion.curas.forEach(i => items.add(i))
  Object.values(d.botin.por_matar.materiales).flat().forEach(x => items.add(x[0]))
  Object.keys(d.vehiculos.combustible_avion).forEach(i => items.add(i)); d.infeccion.protege.forEach(p => items.add(p.item))
  Object.keys(d.vehiculos.combustible_auto).forEach(i => items.add(i + '_bucket'))
  const juego = path.join(DATOS, 'juego.json'); if (fs.existsSync(juego)) for (const [i, x] of Object.entries(JSON.parse(fs.readFileSync(juego, 'utf8')).items)) if (x.parte || x.escudo || x.hambre || x.dano > 4) items.add(i)
  Object.keys(d.agua?.bebidas ?? {}).forEach(i => items.add(i)); Object.keys(d.agua?.curas ?? {}).forEach(i => items.add(i))
  Object.entries(d.armas?.armas ?? {}).forEach(([i, a]) => { items.add(i); items.add(a.municion) })
  d.infeccion.contagian.forEach(c => mobs.add(c.mob))
  const dir = path.join(WIKI, 'textos')
  for (const f of fs.readdirSync(dir).filter(f => f.endsWith('.csv'))) for (const m of fs.readFileSync(path.join(dir, f), 'utf8').matchAll(/\{(item|mob):([^}]+)\}/g)) (m[1] === 'mob' ? mobs : items).add(m[2])
  return { items: [...items].sort(), mobs: [...mobs].sort() }
}

const ESTACIONES = ['minecraft:crafting_table', 'create:mechanical_mixer', 'create:crushing_wheel', 'create:encased_fan', 'create:mechanical_press', 'create:deployer', 'create:mechanical_crafter', 'tacz:gun_smith_table', 'mekanism:metallurgic_infuser', 'mekanism:chemical_injection_chamber', 'mekanism:pressurized_reaction_chamber', 'mekanism:combiner', 'mekanism:osmium_compressor', 'kubejs:ammo_matrix', 'minecraft:furnace', 'minecraft:campfire', 'create:millstone', 'mekanism:crusher', 'immersiveengineering:coke_oven', 'immersiveengineering:squeezer', 'immersiveengineering:fermenter', ...NIVELES_HORNO.map(n => `ironfurnaces:${n}_furnace`)]
const etiquetasDe = v => { const s = new Set(); const ve = x => { if (Array.isArray(x)) x.forEach(ve); else if (x && typeof x === 'object') { if (typeof x.tag === 'string' && x.tag.includes(':')) s.add(x.tag); Object.values(x).forEach(ve) } }; ve(v); return [...s].sort() }

export function deJars (d) {
  const { jars, faltan, distintos } = J.abre(d.version)
  if (faltan.length || distintos.length) throw Error(`Jars que faltan: ${faltan.join(', ') || 'ninguno'}. Con otro sha1: ${distintos.join(', ') || 'ninguno'}. Carpeta: ${J.CARPETA}`)
  const { L, mc } = J.textos(jars)
  const { armas, nombres: indices } = J.armas(jars, P.nivelesArmas()); const retiradas = P.armasRetiradas().filter(k => delete armas[k]) // sin receta ni lugar en el JEI: no se listan
  const r = { armas: { fuentes: ['índices y datos de armas dentro de los jars de TaCZ y sus complementos', 'pack/kubejs/server_scripts/tiers_armas.js'], retiradas, armas } }
  r.sueltan = { fuentes: ['data/*/loot_tables/entities dentro de los jars y de Minecraft 1.20.1'], mobs: J.sueltan(jars, mc, Object.keys(d.criaturas.mobs)) }
  r.biomas = { fuentes: ['biomas de Minecraft 1.20.1 y, dentro de los jars, data/*/forge/biome_modifier y las etiquetas de bioma de Rotten Creatures'], mobs: J.biomas(jars, mc, Object.keys(d.criaturas.mobs)) }
  r.agua = { fuentes: ['data/*/legendarysurvivaloverhaul dentro del jar de Legendary Survival Overhaul'], ...J.agua(jars) }
  r.mods = { fuentes: ['pack/mods/*.pw.toml', 'META-INF/mods.toml de cada jar'], minecraft: d.version.minecraft, forge: d.version.forge, mods: J.mods(d.version, jars) }
  r.hornos = { fuentes: ['pack/config/ironfurnaces-client.toml', 'valores propios de Iron Furnaces para los que el pack no cambia'], ...J.hornos(jars) }
  r.propios = { fuentes: ['valor propio del mod, leído del jar porque el pack no lo cambia (TaCZ, Just Barricades, Simple Hearts)'], ...J.propios(jars) }
  const etiquetas = J.etiquetas(jars, mc, etiquetasDe([d.recetas.recetas, d.botin]))
  const ids = idsUsados({ ...d, ...r, etiquetas }); const nom = J.nombra(L, d.objetos.objetos, indices); const sin = []
  const tabla = (clase, lst) => Object.fromEntries(lst.map(id => { const n = nom(clase, id); if (!n) sin.push(`${clase}:${id}`); return [id, n] }).filter(x => x[1]))
  const teclas = Object.fromEntries(Object.keys(d.teclas.teclas).map(k => [k, Object.fromEntries(IDIOMAS.map(i => [i, L[i][k] ?? L.en_us[k] ?? null]))]).filter(([, v]) => v.en_us))
  const quimicos = Object.fromEntries(['mekanism:oxygen', 'mekanism:hydrogen_chloride', '#mekanism:carbon'].map(k => { const c = k.replace('#', 'infuse_type.').replace(/^mekanism:/, 'gas.mekanism.').replace(':', '.'); return [k, Object.fromEntries(IDIOMAS.map(i => [i, L[i][c] ?? L.en_us[c]]))] }))
  const fluidos = Object.fromEntries([...new Set([...JSON.stringify(d.recetas.recetas).matchAll(/"fluido":"([^"]+)"/g)].map(m => m[1]))].sort().map(k => { const [ns, n] = k.split(':'); const c = ns === 'minecraft' ? [`block.${k.replace(':', '.')}`] : [`fluid.${ns}.${n}`, `fluid_type.${ns}.${n}`]; const de = i => c.map(x => L[i][x]).find(Boolean); return [k, Object.fromEntries(IDIOMAS.map(i => [i, de(i) ?? de('en_us') ?? null]))] }))
  for (const [k, v] of Object.entries(fluidos)) if (!v.en_us) sin.push('fluido:' + k)
  const clases = Object.fromEntries([...new Set(Object.values(armas).map(a => a.clase))].sort().map(c => [c, Object.fromEntries(IDIOMAS.map(i => [i, L[i][`tacz.type.${c}.name`] ?? L.en_us[`tacz.type.${c}.name`]]))]))
  r.nombres = { fuentes: ['archivos lang de los mods, del pack y de Minecraft 1.20.1. Si un idioma no trae el nombre queda en inglés, igual que en el juego'], items: tabla('item', ids.items), mobs: tabla('mob', ids.mobs), teclas, etiquetas, quimicos, fluidos, clases_arma: clases, agua_botella: Object.fromEntries(IDIOMAS.map(i => [i, L[i]['item.minecraft.potion.effect.water']])), sin_nombre: sin }
  return r
}

/** Nombres de los datos guardados que ya no coinciden con lo que sale del pack. */
export const difieren = (lista, dir = DATOS) => lista.filter(([k, x]) => { const f = path.join(dir, k + '.json'); return !fs.existsSync(f) || fs.readFileSync(f, 'utf8').replace(/\r\n/g, '\n') !== JSON.stringify(x, null, 1) + '\n' }).map(x => x[0])

async function principal () {
  const modo = process.argv[2]
  const d = dePack(); if (modo !== '--pack') { Object.assign(d, deJars(d)); d.criaturas = P.criaturas(d.biomas.mobs) } // el lugar sale de los biomas recién leídos
  for (const [id, m] of Object.entries(d.criaturas.mobs)) if (!m.lugares.length) throw Error(`${id}: no se sabe dónde aparece`)
  const lista = Object.entries(d)
  if (modo === '--pack') for (const k of ['armas', 'sueltan', 'biomas', 'agua', 'mods', 'hornos', 'propios', 'nombres']) d[k] = JSON.parse(fs.readFileSync(path.join(DATOS, k + '.json'), 'utf8'))
  const v = valores(d); lista.push(['valores', v])
  if (modo === '--revisa') {
    const mal = difieren(lista)
    console.log(mal.length ? 'No coinciden con el pack: ' + mal.join(', ') : `Los ${lista.length} archivos de datos coinciden con el pack`)
    process.exit(mal.length ? 1 : 0)
  }
  for (const [k, x] of lista) escribe(path.join(DATOS, k + '.json'), x)
  fs.writeFileSync(path.join(DATOS, 'LLAVES.md'), llavesMd(v, d))
  console.log(`${lista.length} archivos, ${Object.keys(v.valores).length} valores, ${Object.keys(d.nombres.items).length} objetos con nombre; sin nombre: ${d.nombres.sin_nombre.length}`)
}
if (import.meta.url.endsWith(process.argv[1]?.replaceAll('\\', '/').split('/').pop())) await principal()
