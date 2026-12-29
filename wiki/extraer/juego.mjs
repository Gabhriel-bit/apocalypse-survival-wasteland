// Guarda en wiki/datos/juego.json lo que solo existe con el juego abierto (vida, armadura, comida...).
// Uso: node wiki/extraer/juego.mjs <wiki_atributos.json>   El archivo lo escribe volcar_atributos.js en un servidor de prueba.
// Va con la huella de los mods de ese día (los que son solo del cliente no cambian vida, daño ni armadura): si el pack cambia de mods, una prueba avisa que hay que volver a medir.
import fs from 'node:fs'
import path from 'node:path'
import crypto from 'node:crypto'
import { pathToFileURL } from 'node:url'
import { WIKI, escribe, redondea } from './lib.mjs'
import { version } from './pack.mjs'
export const ARCHIVO = path.join(WIKI, 'datos/juego.json')
export const huella = v => crypto.createHash('sha1').update(v.mods.filter(m => m.lado !== 'client').map(m => m.sha1).sort().join()).digest('hex').slice(0, 12)
export function limpia (j, v) {
  const orden = o => Object.fromEntries(Object.entries(o).sort((a, b) => a[0].localeCompare(b[0])).map(([k, x]) => [k, Object.fromEntries(Object.entries(x).map(([c, n]) => [c, typeof n === 'number' ? redondea(n, 3) : n]))]))
  return { fuentes: ['medido en un servidor de prueba con wiki/extraer/volcar_atributos.js'], version: v.version, huella: huella(v), mobs: orden(j.mobs), items: orden(j.items), errores: j.errores ?? [] }
}
if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  const d = limpia(JSON.parse(fs.readFileSync(process.argv[2], 'utf8')), version()); escribe(ARCHIVO, d)
  console.log(`${Object.keys(d.mobs).length} criaturas, ${Object.keys(d.items).length} objetos, ${d.errores.length} errores`); d.errores.slice(0, 10).forEach(e => console.log('  ' + e))
}
