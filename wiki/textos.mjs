// Lee los CSV de textos y convierte su marcado. Lo usan el sitio, Patchouli y las pruebas.
import fs from 'node:fs'
import path from 'node:path'
import { WIKI, IDIOMAS } from './extraer/lib.mjs'
import { formatea, teclaTexto } from './extraer/valores.mjs'
import { PAGINAS, EXTERNOS } from './paginas.mjs'

export const DIR = path.join(WIKI, 'textos')
export const COLUMNAS = ['clave', 'tipo', 'en_us', 'es_es', 'pt_br', 'antes', 'nota', 'estado']
export function csv (t) {
  const filas = []; let f = []; let c = ''; let q = false
  t = t.replace(/^\uFEFF/, '').replace(/\r\n/g, '\n')
  for (let i = 0; i < t.length; i++) {
    const x = t[i]
    if (q) { if (x === '"') { if (t[i + 1] === '"') { c += '"'; i++ } else q = false } else c += x } else if (x === '"') q = true
    else if (x === ',') { f.push(c); c = '' } else if (x === '\n') { f.push(c); filas.push(f); f = []; c = '' } else c += x
  }
  if (c || f.length) { f.push(c); filas.push(f) }
  const [cab, ...r] = filas.filter(l => l.some(v => v !== ''))
  return r.map((l, n) => ({ ...Object.fromEntries(cab.map((k, i) => [k, l[i] ?? ''])), _linea: n + 2, _celdas: l.length }))
}
export const CONDICION = /^(si|no):([a-z_]+)$/
/** Un texto con `si:<hecho>` o `no:<hecho>` en `estado` (separados por espacio si son varios) sale solo si el pack de hoy lo cumple. Los hechos están en datos/hechos.json. */
export function segun (filas, hechos) {
  return filas.flatMap(l => {
    const c = l.estado.split(' ').map(x => CONDICION.exec(x)); if (!c.every(Boolean)) return [l]
    for (const [, , h] of c) if (!(h in hechos)) throw new Error(`Hecho desconocido en ${l.clave}: ${h}`)
    return c.every(([, q, h]) => hechos[h] === (q === 'si')) ? [{ ...l, estado: '' }] : []
  })
}
/** Los textos de hoy. Con `crudo`, todas las filas, también las que hoy no salen. */
export const leeTextos = ({ crudo = false, hechos = leeDatos().hechos.hechos } = {}) => Object.fromEntries(fs.readdirSync(DIR).filter(f => f.endsWith('.csv')).map(f => { const l = csv(fs.readFileSync(path.join(DIR, f), 'utf8')); return [f.slice(0, -4), crudo ? l : segun(l, hechos)] }))
/** Deja solo lo que ya está en el juego: saca las filas con `estado`, la sección entera si lo lleva su título, y el bloque tapado entero. */
export function publicables (filas) {
  let seccion = false; let sub = false; let tapa = 0; const quedan = []
  for (const l of filas) {
    if (l.tipo === 'h2') { seccion = !!l.estado; sub = false } else if (l.tipo === 'h3') sub = !!l.estado
    const fuera = seccion || sub || !!l.estado
    if (l.tipo === 'tapado' && (tapa || fuera)) { tapa++; continue }
    if (l.tipo === 'fin_tapado' && tapa) { tapa--; continue }
    if (!fuera && !tapa) quedan.push(l)
  }
  return quedan
}
export const leeDatos = () => Object.fromEntries(fs.readdirSync(path.join(WIKI, 'datos')).filter(f => f.endsWith('.json')).map(f => [f.slice(0, -5), JSON.parse(fs.readFileSync(path.join(WIKI, 'datos', f), 'utf8'))]))

export const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
export const LLAVE = /\{([^{}]+)\}/g
/** Cambia las llaves por su valor en ese idioma. `avisa(tipo, detalle)` recibe lo que no se pudo resolver. */
export function llaves (t, idioma, d, avisa, envuelve = x => x) {
  return t.replace(LLAVE, (_, k) => {
    if (k[0] === '?') { avisa('pendiente', k.slice(1)); return envuelve('[' + k.slice(1).trim() + ']', 'pendiente') }
    const m = /^(item|mob|tecla|capitulo):(.+)$/.exec(k)
    if (m) {
      if (m[1] === 'capitulo') { const x = d.misiones.capitulos.find(c => c.archivo === m[2]); if (!x) { avisa('llave', k); return k } return envuelve(x.titulo[idioma].replace(/^\d+ · /, ''), 'nombre') }
      if (m[1] === 'tecla') { const x = d.teclas.teclas[m[2]]; if (!x) { avisa('llave', k); return k } return envuelve(teclaTexto(x), 'tecla') }
      const n = d.nombres[m[1] === 'mob' ? 'mobs' : 'items'][m[2]]; if (!n) { avisa('llave', k); return k }
      return envuelve(n[idioma], 'nombre')
    }
    const v = d.valores.valores[k]; if (!v) { avisa('llave', k); return k }
    return envuelve(formatea(v, idioma), 'valor')
  })
}
export const ENLACE = /\[([^\][]+)\]\(([a-z0-9-]+)(?:#([a-z0-9_-]+))?\)/g
export function html (t, idioma, d, avisa, url) {
  let s = llaves(esc(t), idioma, d, avisa, (x, c) => c === 'tecla' ? `<kbd>${esc(x)}</kbd>` : c === 'pendiente' ? `<mark>${esc(x)}</mark>` : c === 'valor' ? `<b class="v">${esc(x)}</b>` : esc(x))
  s = s.replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
  return s.replace(ENLACE, (_, txt, pag, sec) => { const u = url(pag, sec); return u ? `<a href="${u}">${txt}</a>` : txt })
}
export const plano = (t, idioma, d) => llaves(t, idioma, d, () => {}).replace(ENLACE, '$1').replace(/\*\*/g, '')
export { IDIOMAS, PAGINAS, EXTERNOS }
