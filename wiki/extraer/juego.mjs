// Guarda en wiki/datos/juego.json lo que solo existe con el juego abierto (vida, armadura, comida...).
// Uso: node wiki/extraer/juego.mjs <wiki_atributos.json>   (sin archivo: solo vuelve a leer la configuración de Mekanism)   El archivo lo escribe volcar_atributos.js en un servidor de prueba.
// Va con la huella de los mods de ese día (los que son solo del cliente no cambian vida, daño ni armadura): si el pack cambia de mods, una prueba avisa que hay que volver a medir.
import fs from 'node:fs'
import path from 'node:path'
import crypto from 'node:crypto'
import { pathToFileURL } from 'node:url'
import { WIKI, escribe, redondea, lee } from './lib.mjs'
import { version, origenes } from './pack.mjs'
export const ARCHIVO = path.join(WIKI, 'datos/juego.json')
export const huella = v => crypto.createHash('sha1').update(v.mods.filter(m => m.lado !== 'client').map(m => m.sha1).sort().join()).digest('hex').slice(0, 12)
// La armadura de Mekanism Tools sale de la configuración del pack: si cambia, no hace falta abrir el juego para corregir lo medido.
export function deMekanism (items) {
  const t = lee('config/Mekanism/tools.toml'); const n = k => { const m = new RegExp(`^\\s*${k} = ([\\d.]+)`, 'm').exec(t); if (!m) throw Error('falta en tools.toml: ' + k); return Number(m[1]) }
  for (const [id, x] of Object.entries(items)) {
    const m = /^mekanismtools:(\w+)_(helmet|chestplate|leggings|boots)$/.exec(id); if (!m) continue
    const pieza = m[1] + { helmet: 'Helmet', chestplate: 'Chestplate', leggings: 'Legging', boots: 'Boot' }[m[2]]
    Object.assign(x, { armadura: n(pieza + 'Armor'), dureza: n(m[1] + 'Toughness'), durabilidad: n(pieza + 'Durability') })
  }
  return items
}
export function limpia (j, v) { // las criaturas que nunca aparecen se miden igual, porque la dificultad las nombra, pero no se guardan
  const nacen = { ...origenes(), 'minecraft:wither': true }; const mobs = Object.fromEntries(Object.entries(j.mobs).filter(([id]) => nacen[id]))
  const orden = o => Object.fromEntries(Object.entries(o).sort((a, b) => a[0].localeCompare(b[0])).map(([k, x]) => [k, Object.fromEntries(Object.entries(x).map(([c, n]) => [c, typeof n === 'number' ? redondea(n, 3) : n]))]))
  return { fuentes: ['medido en un servidor de prueba con wiki/extraer/volcar_atributos.js', 'pack/config/Mekanism/tools.toml'], version: v.version, huella: huella(v), mobs: orden(mobs), items: orden(deMekanism(j.items)), errores: j.errores ?? [] }
}
if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  const nuevo = process.argv[2]; const d = JSON.parse(fs.readFileSync(nuevo ?? ARCHIVO, 'utf8')); if (nuevo) Object.assign(d, limpia(d, version())); else { deMekanism(d.items); d.fuentes = limpia({ mobs: {}, items: {} }, version()).fuentes }
  escribe(ARCHIVO, d)
  console.log(`${Object.keys(d.mobs).length} criaturas, ${Object.keys(d.items).length} objetos, ${d.errores.length} errores`); d.errores.slice(0, 10).forEach(e => console.log('  ' + e))
}
