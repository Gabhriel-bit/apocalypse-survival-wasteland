// Lectores mínimos, sin dependencias: zip, TOML, SNBT y JSON con comentarios.
import fs from 'node:fs'
import path from 'node:path'
import zlib from 'node:zlib'
import crypto from 'node:crypto'
import { fileURLToPath } from 'node:url'

export const WIKI = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
export const RAIZ = process.env.WIKI_RAIZ ? path.resolve(process.env.WIKI_RAIZ) : path.resolve(WIKI, '..')
export const PACK = path.join(RAIZ, 'pack')
export const IDIOMAS = ['en_us', 'es_es', 'pt_br']

export const lee = (...p) => fs.readFileSync(path.join(PACK, ...p), 'utf8').replace(/^\uFEFF/, '').replace(/\r\n/g, '\n')
export const existe = (...p) => fs.existsSync(path.join(PACK, ...p))
export const lista = (dir, ext = '') => existe(dir) ? fs.readdirSync(path.join(PACK, dir)).filter(f => f.endsWith(ext)).sort() : []
export function recorre (dir) {
  const base = path.join(PACK, dir)
  if (!fs.existsSync(base)) return []
  return fs.readdirSync(base, { recursive: true, withFileTypes: true }).filter(e => e.isFile())
    .map(e => path.relative(base, path.join(e.parentPath, e.name)).replaceAll('\\', '/')).sort()
}
export const redondea = (n, d = 4) => Number(Number(n).toFixed(d))

export function json (txt) {
  txt = txt.replace(/^\uFEFF/, '')
  try { return JSON.parse(txt) } catch {}
  // quita comentarios fuera de cadenas y comas finales
  const limpio = txt.replace(/"(?:\\.|[^"\\])*"|\/\/[^\n]*|\/\*[\s\S]*?\*\//g, m => m[0] === '"' ? m : '')
    .replace(/"(?:\\.|[^"\\])*"|,(?=\s*[}\]])/g, m => m[0] === '"' ? m : '')
  return JSON.parse(limpio)
}

// ---------------------------------------------------------------- TOML (lo que usan Forge y packwiz)
export function toml (txt) {
  const raiz = {}
  let act = raiz
  const L = txt.replace(/^\uFEFF/, '').split(/\r?\n/)
  const clave = s => [...s.matchAll(/"([^"]*)"|'([^']*)'|([^.\s"']+)/g)].map(m => m[1] ?? m[2] ?? m[3])
  for (let i = 0; i < L.length; i++) {
    const l = L[i].trim()
    if (!l || l[0] === '#') continue
    let m
    if ((m = /^\[\[(.+?)\]\]/.exec(l))) {
      const k = clave(m[1]); const fin = k.pop(); let o = raiz
      for (const p of k) { o = (o[p] ??= {}); if (Array.isArray(o)) o = o.at(-1) }
      if (!Array.isArray(o[fin])) o[fin] = []
      o[fin].push(act = {})
    } else if ((m = /^\[(.+?)\]\s*(#.*)?$/.exec(l))) {
      act = raiz
      for (const p of clave(m[1])) { act = (act[p] ??= {}); if (Array.isArray(act)) act = act.at(-1) }
    } else if ((m = /^("[^"]*"|'[^']*'|[^=]+?)\s*=\s*(.*)$/.exec(l))) {
      const ks = clave(m[1]); let v = m[2]
      const tri = v.startsWith("'''") ? "'''" : v.startsWith('"""') ? '"""' : null
      if (tri) {
        v = v.slice(3)
        while (!v.includes(tri) && i + 1 < L.length) v += '\n' + L[++i]
        v = v.split(tri)[0].replace(/^\n/, '')
      } else {
        if (v[0] === '[') { v = sinNota(v); while (!cerrado(v) && i + 1 < L.length) v += ' ' + sinNota(L[++i].trim()) }
        v = valorToml(v)
      }
      const fin = ks.pop(); let o = act
      for (const p of ks) o = (o[p] ??= {})
      o[fin] = v
    }
  }
  return raiz
}
const sinCadenas = s => s.replace(/"(?:\\.|[^"\\])*"|'[^']*'/g, '')
const sinNota = s => s.replace(/("(?:\\.|[^"\\])*"|'[^']*')|#.*$/g, (_, c) => c ?? '')
const cerrado = s => { const t = sinCadenas(s); return t.split('[').length === t.split(']').length }
function valorToml (v) {
  v = v.trim()
  if (v[0] === '"') { const m = /^"((?:\\.|[^"\\])*)"/.exec(v); return m ? JSON.parse('"' + m[1].replace(/\\'/g, "'").replace(/\t/g, '\\t') + '"') : v }
  if (v[0] === "'") return v.slice(1, v.indexOf("'", 1))
  if (v[0] === '[') return [...v.slice(1, v.lastIndexOf(']')).matchAll(/"((?:\\.|[^"\\])*)"|'([^']*)'|([^,\s\[\]]+)/g)].map(m => m[1] ?? m[2] ?? valorToml(m[3]))
  v = v.replace(/\s+#.*$/, '').trim()
  if (v === 'true' || v === 'false') return v === 'true'
  const n = Number(v.replaceAll('_', ''))
  return Number.isNaN(n) ? v : n
}

// ---------------------------------------------------------------- SNBT (FTB Quests: sin comas entre líneas)
export function snbt (t) {
  let i = 0
  const esp = () => { while (i < t.length && /[\s,]/.test(t[i])) i++ }
  const cad = () => {
    const c = t[i++]; let s = ''
    while (t[i] !== c) { if (t[i] === '\\') { i++; s += t[i] === 'n' ? '\n' : t[i] } else s += t[i]; i++; if (i > t.length) throw Error('cadena sin cerrar') }
    i++; return s
  }
  const val = () => {
    esp()
    if (t[i] === '{') {
      i++; const o = {}
      for (;;) {
        esp(); if (t[i] === '}') { i++; return o }
        if (i >= t.length) throw Error('objeto sin cerrar')
        let k; if (t[i] === '"') k = cad(); else { const m = /^[\w.+\-]+/.exec(t.slice(i, i + 200)); k = m[0]; i += k.length }
        esp(); if (t[i] !== ':') throw Error('falta : en ' + i); i++
        o[k] = val()
      }
    }
    if (t[i] === '[') {
      i++; if (/^[BIL];/.test(t.slice(i, i + 2))) i += 2
      const a = []
      for (;;) { esp(); if (t[i] === ']') { i++; return a } if (i >= t.length) throw Error('lista sin cerrar'); a.push(val()) }
    }
    if (t[i] === '"' || t[i] === "'") return cad()
    const m = /^[^\s,\]}]+/.exec(t.slice(i, i + 200)); i += m[0].length
    const n = /^(-?[\d.]+(?:E-?\d+)?)([bslfd]?)$/i.exec(m[0])
    if (n) return n[2]?.toLowerCase() === 'l' && n[1].length > 15 ? n[1] : Number(n[1])
    return m[0] === 'true' ? true : m[0] === 'false' ? false : m[0]
  }
  return val()
}

// ---------------------------------------------------------------- ZIP (jars): solo lectura
export class Zip {
  constructor (archivo) {
    this.b = fs.readFileSync(archivo)
    const b = this.b; let e = b.length - 22
    while (e >= 0 && b.readUInt32LE(e) !== 0x06054b50) e--
    if (e < 0) throw Error('no es un zip: ' + archivo)
    let p = b.readUInt32LE(e + 16); this.f = new Map()
    for (let n = b.readUInt16LE(e + 10); n > 0; n--) {
      const ln = b.readUInt16LE(p + 28)
      this.f.set(b.toString('utf8', p + 46, p + 46 + ln), [b.readUInt16LE(p + 10), b.readUInt32LE(p + 20), b.readUInt32LE(p + 42)])
      p += 46 + ln + b.readUInt16LE(p + 30) + b.readUInt16LE(p + 32)
    }
  }
  nombres () { return [...this.f.keys()] }
  bytes (n) {
    const f = this.f.get(n); if (!f) return null
    const [met, tam, o] = f
    const d = o + 30 + this.b.readUInt16LE(o + 26) + this.b.readUInt16LE(o + 28)
    const c = this.b.subarray(d, d + tam)
    return met === 0 ? c : zlib.inflateRawSync(c)
  }
  texto (n) { return this.bytes(n)?.toString('utf8') ?? null }
  sha1 () { return crypto.createHash('sha1').update(this.b).digest('hex') }
}

// JSON estable: claves en el orden en que se crearon, un renglón por elemento corto
export function escribe (archivo, dato) {
  const t = JSON.stringify(dato, null, 1) + '\n'
  fs.mkdirSync(path.dirname(archivo), { recursive: true })
  if (!fs.existsSync(archivo) || fs.readFileSync(archivo, 'utf8') !== t) fs.writeFileSync(archivo, t)
}
