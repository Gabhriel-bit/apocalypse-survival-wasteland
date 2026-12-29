// El sitio público no cuenta nada interno: ni ramas, ni rutas o archivos del repositorio, ni textos marcados como propuesta. Tampoco en el buscador.
import test from 'node:test'
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import path from 'node:path'
import { WIKI, RAIZ, IDIOMAS } from '../extraer/lib.mjs'
import { genera } from '../generar.mjs'
import { leeTextos, leeDatos, plano, esc } from '../textos.mjs'
import { conPropuestas } from './propuestas.mjs'
import { PAGINAS } from '../paginas.mjs'

const T = conPropuestas(leeTextos()); const D = leeDatos(); const git = (...a) => { try { return execFileSync('git', a, { cwd: RAIZ, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).split('\n').filter(Boolean) } catch { return [] } }
const slugs = new Set(PAGINAS.flatMap(p => [p.id, ...Object.values(p.slug)]))
// Ramas: las que cita algún texto, las conocidas del proyecto y las que tenga git. Un nombre sin guion ("main") es una palabra común y no se busca.
const RAMAS = [...new Set([
  ...Object.values(T).flat().map(l => l.estado?.replace('propuesta:', '')).filter(Boolean),
  'arte-edificios', 'arte-mapa', 'arte-mobs', 'arte-mods', 'arte-objetos', 'calidad-pruebas', 'cinematicas-3d', 'lore-historia', 'progresion-equipo', 'wiki-modpack',
  ...git('for-each-ref', '--format=%(refname:short)', 'refs/heads', 'refs/remotes').map(r => r.split('/').pop()).filter(r => /[a-z]/i.test(r) && r.includes('-') && !slugs.has(r))
])]
const PROPIOS = new Set(['index.html', 'estilo.css', 'sitio.js', 'icono.svg']) // archivos del propio sitio
const DEL_REPO = [...new Set(git('ls-files').map(f => path.posix.basename(f)).filter(f => /\w\.\w+$/.test(f) && !/\.(png|jpe?g|ogg)$/.test(f) && !PROPIOS.has(f)))]
const RUTAS = [/\b[a-z]:[\\/]+\w/i, /file:\/\//i, /[\\/](?:Users|home|AppData)[\\/]/i, /\b(?:pack|wiki|docs|extraer|pruebas|textos|plantilla|herramientas|kubejs|config|defaultconfigs|testes|test|tools|scripts)\/[\w.-]/i, /[\w-]\.(?:mjs|csv|py|toml|json5?|snbt|nbt|zs|class|java|md|ps1|bat|sh|cfg)\b/i]
const LICENCIA = /https?:\/\/[^\s"'<>\\]+/g // las licencias de los mods se citan con su dirección pública
const llano = s => s.replace(/<(script|style)[\s\S]*?<\/\1>/g, ' ').replace(/<[^>]+>/g, '\n').replace(/\s+/g, ' ')
const limpio = s => s.replace(/\s+/g, ' ').trim()

const legitimos = new Set() // un texto propuesto que también existe sin marca ("Oficios") no es una fuga
function propuestos () {
  const p = []
  for (const l of Object.values(T)) {
    let sec = false; let tapa = 0
    for (const x of l) {
      if (x.tipo === 'h2') sec = !!x.estado
      if (x.tipo === 'tapado' && (x.estado || tapa)) tapa++
      for (const i of IDIOMAS) { const s = x[i] && limpio(plano(x[i], i, D)); if (s) (x.estado || sec || tapa ? p : { push: ([, s]) => legitimos.add(s) }).push([i, s]) }
      if (x.tipo === 'fin_tapado' && tapa) tapa--
    }
  }
  return p.filter(([, s]) => !legitimos.has(s))
}
const PROPUESTOS = propuestos()

/** Todo lo que no debería leer un jugador, como "archivo: qué". */
function fugas (archivos) {
  const r = []
  for (const [f, c] of archivos) {
    if (Buffer.isBuffer(c)) { const s = c.toString('latin1'); for (const b of RAMAS) if (s.includes(b)) r.push(`${f}: rama ${b}`); if (/[\\/]Users[\\/]/i.test(s)) r.push(`${f}: ruta`); continue }
    const crudo = c.replace(LICENCIA, ' ').replaceAll('../r/', ' '); const s = f.endsWith('.html') ? llano(c.replace(LICENCIA, ' ')) : crudo
    for (const b of RAMAS) if (new RegExp(`(?<![\\w-])${b.replace(/[.+]/g, '\\$&')}(?![\\w-])`, 'i').test(crudo)) r.push(`${f}: rama ${b}`)
    for (const x of RUTAS) { const m = crudo.match(x); if (m && !(f.endsWith('.html') && PROPIOS.has(m[0]))) r.push(`${f}: ruta ${crudo.slice(m.index, m.index + 50)}`) }
    for (const a of DEL_REPO) if (s.includes(a)) r.push(`${f}: archivo ${a}`)
    if (/class="[^"]*\b(?:propuesta|sello|interno)\b|\.(?:propuesta|sello|interno)\b/.test(c)) r.push(`${f}: marca de propuesta`)
    const partes = f.endsWith('.html') ? new Set(c.replace(/<\/?(?:strong|a|b|code)\b[^>]*>/g, '').split(/<[^>]+>/).map(limpio)) : f.includes('buscar-') ? new Set(JSON.parse(c.replace('window.INDICE=', '')).flatMap(e => [e[0], e[1]].map(x => limpio(esc(x))))) : new Set()
    const todo = limpio(f.endsWith('.html') ? c.replace(/<\/?(?:strong|a|b|code)\b[^>]*>/g, '') : c)
    for (const [i, t] of PROPUESTOS) {
      const e = esc(t); const j = JSON.stringify(t).slice(1, -1)
      if (partes.has(e) || (t.length >= 20 && (todo.includes(e) || todo.includes(j)))) r.push(`${f}: propuesto (${i}) ${t.slice(0, 40)}`)
    }
  }
  return r
}
const pub = genera({ textos: T }); const int = genera({ textos: T, modo: 'interno' }); const paginas = a => [...a.keys()].filter(f => f.endsWith('.html'))

test('público: ninguna rama, ruta, archivo del repositorio ni texto propuesto, tampoco en el buscador', () => assert.deepEqual(fugas(pub.archivos).slice(0, 20), []))
test('la prueba ve las fugas: en el interno encuentra ramas, rutas y propuestas, en páginas y buscador', () => {
  const l = fugas(int.archivos); assert.ok(PROPUESTOS.length > 30)
  for (const q of [/^es\/muerte-y-radios\.html: rama /, /^es\/armas\.html: ruta /, /^es\/muerte-y-radios\.html: propuesto/, /^en\/characters-and-trades\.html: propuesto/, /^r\/buscar-es\.js: propuesto/, /^r\/buscar-en\.js: propuesto/, /^r\/buscar-pt\.js: propuesto/]) assert.ok(l.some(x => q.test(x)), String(q))
})
test('la prueba ve una fuga suelta metida en una página, en el buscador o en el estilo', () => {
  for (const [f, mete, q] of [['es/armas.html', '<p>ver arte-mobs</p>', /rama/], ['pt/armas.html', '<p>C:/Users/alguien/x</p>', /ruta/], ['r/buscar-es.js', '\n//pack/kubejs/x', /ruta/], ['r/estilo.css', '\n.sello{}', /marca/], ['en/index.html', '<p>index.toml</p>', /ruta|archivo/]]) {
    const a = new Map([[f, (pub.archivos.get(f) ?? '') + mete]]); if (f.includes('buscar')) a.set(f, 'window.INDICE=[["x","pack/kubejs/x","y","z"]]'); assert.ok(fugas(a).some(x => q.test(x)), f)
  }
})
test('público es el modo por defecto y un modo mal escrito no genera nada', () => { assert.deepEqual(paginas(pub.archivos), paginas(genera({ textos: T, modo: 'publico' }).archivos)); assert.throws(() => genera({ modo: 'publica' })) })
test('público: con historia, sin oficios, y lo demás completo', () => {
  const faltan = paginas(int.archivos).filter(f => !pub.archivos.has(f)); assert.deepEqual(faltan.sort(), ['en/characters-and-trades.html', 'es/personajes-y-oficios.html', 'pt/personagens-e-oficios.html'])
  assert.ok(!pub.archivos.get('es/muerte-y-radios.html').includes('id="nueva"')); assert.ok(int.archivos.get('es/muerte-y-radios.html').includes('id="nueva"'))
})
test('interno: conserva las propuestas con su marca, los archivos de cada página y el aviso de no publicar', () => {
  const t = int.archivos.get('es/muerte-y-radios.html'); for (const x of ['class="sello"', 'no publicar', 'noindex']) assert.ok(t.includes(x), x)
  assert.ok(int.archivos.get('es/armas.html').includes('Archivos que usa esta página')); for (const f of paginas(pub.archivos)) assert.ok(!/Archivos que usa|Files used|Arquivos usados|noindex/.test(pub.archivos.get(f)), f)
})
