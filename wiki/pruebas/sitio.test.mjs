import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import { PACK, IDIOMAS } from '../extraer/lib.mjs'
import { origenes } from '../extraer/pack.mjs'
import { genera } from '../generar.mjs'
import { leeTextos, leeDatos, publicables, plano, esc } from '../textos.mjs'
import { conPropuestas } from './propuestas.mjs'
import { EXTERNOS } from '../paginas.mjs'

for (const modo of ['publico', 'interno']) {
  const T = conPropuestas(leeTextos()); const { archivos, avisos } = genera({ modo, textos: T }); const html = [...archivos].filter(([f]) => f.endsWith('.html'))
  const ids = new Map(html.map(([f, t]) => [f, [...t.matchAll(/\sid="([^"]+)"/g)].map(m => m[1])]))
  const falla = l => assert.deepEqual(l.slice(0, 20), [])
  const existe = (de, u) => { const [r, h] = u.split('#'); const f = r ? path.posix.join(path.posix.dirname(de), r) : de; return archivos.has(f) && (!h || ids.get(f)?.includes(h)) }

  const tapados = Object.fromEntries(['en', 'es', 'pt'].map(c => [c, JSON.parse(archivos.get(`r/tapado-${c}.js`).replace('window.TAPADO=', ''))])); const llano = t => t.replace(/<[^>]+>/g, '').replace(/\s+/g, ' ')
  test(modo + ': las mismas páginas en los tres idiomas', () => { const n = c => html.filter(([f]) => f.startsWith(c + '/')).length; assert.ok(n('es') > 20); assert.equal(n('en'), n('es')); assert.equal(n('pt'), n('es')) })
  test(modo + ': sin enlaces rotos: páginas, secciones, imágenes, estilos y scripts', () => falla(html.flatMap(([f, t]) => [...t.matchAll(/(?:href|src|data-indice|script src="[^"]*" data-tapado)="([^"]+)"/g)].map(m => m[1]).filter(u => !Object.values(EXTERNOS).includes(u) && !existe(f, u)).map(u => `${f} -> ${u}`))))
  test(modo + ': no nombra criaturas que el pack nunca genera: ni en las páginas ni en el buscador', () => {
    const nacen = origenes(); const script = fs.readFileSync(path.join(PACK, 'kubejs/server_scripts/dificuldade.js'), 'utf8'); const bloque = /let DIF_ZUMBIS = [\s\S]*?DIF_ZUMBIS\[id\] = true/.exec(script)[0]
    const todas = [...new Set([...bloque.matchAll(/'([a-z]+:[a-z_]+)'/g)].map(x => x[1]))]; assert.ok(todas.length > 25); const faltan = todas.filter(id => !nacen[id])
    const lang = (ns, i) => { const f = path.join(PACK, `kubejs/assets/${ns}/lang/${i}.json`); return fs.existsSync(f) ? JSON.parse(fs.readFileSync(f, 'utf8')) : {} }
    const nombres = faltan.flatMap(id => { const [ns, n] = id.split(':'); return [id, n.split('_').map(x => x[0].toUpperCase() + x.slice(1)).join(' '), ...IDIOMAS.map(i => lang(ns, i)[`entity.${ns}.${n}`]).filter(Boolean)] }); assert.ok(!faltan.length || nombres.length > faltan.length * 2)
    falla([...archivos].filter(([f]) => /\.(html|js|json)$/.test(f)).flatMap(([f, t]) => nombres.filter(n => String(t).toLowerCase().includes(n.toLowerCase())).map(n => `${f}: ${n}`)))
  })
  test(modo + ': no pide nada a internet; el único enlace que sale es el de avisar errores', () => {
    const sin = t => Object.values(EXTERNOS).reduce((s, u) => s.replaceAll(`<a href="${u}">`, '<a>'), t)
    falla([...archivos].filter(([f, t]) => /\.(html|css|js|svg)$/.test(f) && /(?:(?:src|href)="|url\(["']?|fetch\(["'])\s*(?:https?:)?\/\//.test(sin(t))).map(x => x[0]))
    for (const p of ['en/common-problems.html', 'es/problemas.html', 'pt/problemas-comuns.html']) assert.equal(archivos.get(p).split(`<a href="${EXTERNOS.errores}">`).length, 3, p) // en la respuesta y en el pie
    falla(html.filter(([f, t]) => f !== 'index.html' && !t.includes(EXTERNOS.errores)).map(x => x[0]))
  })
  test(modo + ': lo único pendiente son páginas por escribir', t => { const p = avisos.filter(a => a.tipo === 'pagina_por_escribir'); t.diagnostic('por escribir: ' + [...new Set(p.map(a => a.detalle))].join(', ')); falla(avisos.filter(a => !(modo === 'interno' ? ['pagina_por_escribir', 'pendiente'] : ['pendiente']).includes(a.tipo)).map(a => Object.values(a).join(' '))) })
  test(modo + ': no quedan llaves ni marcas sin convertir', () => falla(html.filter(([, t]) => /\{[a-z?][^}]*\}|\*\*|%\d?\$?s|undefined|NaN|\[object/.test(t.replace(/<script[\s\S]*?<\/script>/g, ''))).map(x => x[0])))
  test(modo + ': ids sin repetir', () => falla([...ids].flatMap(([f, l]) => l.filter((x, n) => l.indexOf(x) !== n).map(x => f + '#' + x))))
  test(modo + ': un h1 por página y ningún nivel de título saltado', () => falla(html.filter(([, t]) => { const h = [...t.matchAll(/<h([1-6])[\s>]/g)].map(m => +m[1]); return h.filter(x => x === 1).length !== 1 || h.some((x, n) => n && x > h[n - 1] + 1) }).map(x => x[0])))
  test(modo + ': imágenes con texto alternativo y medida', () => falla(html.flatMap(([f, t]) => [...t.matchAll(/<img [^>]*>/g)].filter(m => !/ alt="/.test(m[0]) || !/width="\d+" height="\d+"/.test(m[0])).map(m => f + ' ' + m[0]))))
  test(modo + ': idioma declarado y etiquetas cerradas', () => {
    falla(html.filter(([f, t]) => !t.includes(`<html lang="${{ en: 'en', es: 'es', pt: 'pt-BR' }[f.slice(0, 2)] ?? 'en'}"`)).map(x => x[0]))
    const E = ['div', 'section', 'ul', 'ol', 'li', 'details', 'table', 'nav', 'p', 'figure', 'article', 'main', 'span', 'strong', 'small', 'b', 'a']
    falla(html.flatMap(([f, t]) => E.filter(e => t.split(new RegExp(`<${e}[\\s>]`)).length !== t.split(`</${e}>`).length).map(e => `${f} <${e}>`)))
  })
  test(modo + ': propuestas: todas llevan su marca con palabras', () => { for (const [f, t] of html) assert.ok((t.match(/class="(?:s )?propuesta"/g) ?? []).length <= (t.match(/class="sello"/g) ?? []).length, f) })
  test(modo + ': buscador: cada resultado lleva a algo que existe y encuentra lo básico', () => {
    for (const c of ['en', 'es', 'pt']) {
      const l = JSON.parse(archivos.get(`r/buscar-${c}.js`).replace('window.INDICE=', '')); falla(l.filter(e => !e[0] || !existe(c + '/x.html', e[2])).map(e => c + ' ' + e.slice(0, 3)))
      for (const q of [/AKM|AK-?47/i, { en: /water/i, es: /agua/i, pt: /água/i }[c]]) assert.ok(l.some(e => q.test(e[0]) || q.test(e[3])), c + ' ' + q)
    }
  })
  test(modo + ': lo que cuenta la trama solo está en su archivo aparte: ni en las páginas, ni en el buscador, ni en la vista previa', () => {
    const L = { en: 'en_us', es: 'es_es', pt: 'pt_br' }; const D = leeDatos(); let n = 0; const visto = []
    const todo = [...archivos].filter(([f]) => /\.(html|js|css|svg)$/.test(f) && !f.startsWith('r/tapado-')).map(([f, t]) => [f, llano(t), t])
    for (const [c, i] of Object.entries(L)) {
      const dentro = []; const fuera = new Set() // cada texto tapado, y los que además están a la vista
      for (const l of Object.values(modo === 'interno' ? T : Object.fromEntries(Object.entries(T).map(([k, v]) => [k, publicables(v)])))) { let d = 0; for (const x of l) { if (x.tipo === 'tapado') d++; else if (x.tipo === 'fin_tapado') d--; else if (x[i]) { const s = plano(x[i], i, D); d ? dentro.push([x.clave, s]) : fuera.add(s) } } assert.equal(d, 0) }
      const tapado = llano(Object.values(tapados[c]).join(' '))
      for (const [k, s] of dentro) {
        n++; assert.ok(tapado.includes(llano(esc(s))), 'no está en su archivo: ' + k)
        if (!fuera.has(s)) for (const trozo of [s.slice(0, 40), s.slice(-40)]) { const h = llano(esc(trozo)); const j = JSON.stringify(trozo).slice(1, -1); for (const [f, limpio, t] of todo) if (limpio.includes(h) || t.includes(j)) visto.push(`${f}: ${k}`) }
      }
    }
    assert.ok(n > 90, String(n)); falla(visto)
  })
  test(modo + ': la historia: sale en los tres idiomas, con aviso, cerrada, y lo que se ve antes de abrirla no nombra a nadie ni adelanta un acto', () => {
    for (const [c, f] of [['en', 'en/story.html'], ['es', 'es/historia.html'], ['pt', 'pt/historia.html']]) {
      const t = archivos.get(f); assert.ok(t, f); const b = [...t.matchAll(/<details class="tapado" data-tapado="([^"]+)"( open)?>/g)]
      assert.equal(b.length, 12, f); assert.ok(b.every(m => !m[2] && tapados[c][m[1]]), f); assert.ok(t.indexOf('class="aviso"') > 0 && t.indexOf('class="aviso"') < t.indexOf('class="tapado"'), f)
      // nombres propios: palabras con mayúscula que no abren una frase en lo tapado
      const v = llano(t.match(/<article>[\s\S]*<\/article>/)[0]) + ' ' + t.match(/<title>.*|<meta name="description".*/g).join(' ')
      const nombres = new Set(Object.entries(tapados[c]).filter(([k]) => k.startsWith('historia-')).flatMap(([, h]) => [...llano(h.replace(/<h3[\s\S]*?<\/h3>/g, '')).matchAll(/(?<=[\p{Ll},;] )\p{Lu}\p{Ll}{2,}/gu)].map(m => m[0]))); nombres.delete('The')
      assert.ok(nombres.size > 10, [...nombres].join()); falla([...nombres].filter(x => new RegExp(`(?<!\\p{L})${x}(?!\\p{L})`, 'u').test(v)).map(x => f + ' ' + x))
      const titulos = Object.values(tapados[c]).flatMap(h => [...h.matchAll(/<h3[^>]*>(.*?)<\/h3>/g)].map(m => m[1])); assert.equal(titulos.length, 10); falla(titulos.filter(x => v.includes(x)))
    }
  })
  test(modo + ': lo tapado también está bien armado: etiquetas cerradas, enlaces que existen y sin marcas sueltas', () => {
    for (const [c, m] of Object.entries(tapados)) for (const [k, t] of Object.entries(m)) {
      falla([...t.matchAll(/(?:href|src)="([^"]+)"/g)].filter(x => !existe(c + '/x.html', x[1])).map(x => k + ' ' + x[1])); assert.doesNotMatch(t, /\{[a-z?][^}]*\}|\*\*|undefined|NaN|\[object/, k)
      for (const e of ['p', 'ul', 'ol', 'li', 'h3', 'div', 'table', 'section', 'strong', 'b', 'a']) assert.equal(t.split(new RegExp(`<${e}[\\s>]`)).length, t.split(`</${e}>`).length, `${c} ${k} <${e}>`)
    }
  })
  test(modo + ': recetas: con resultado variable dice que vuelve la misma arma, no el ejemplo', () => { const t = archivos.get('es/recetas.html'); assert.equal(t.split('La misma arma, con balas con poción').length, 4); assert.ok(!/Glock 17<\/th><td>[^<]*<\/td><td>Cualquier arma/.test(t)) })
  test(modo + ': liviano: ninguna página pasa de 400 KB', () => falla(html.filter(([, t]) => t.length > 4e5).map(([f, t]) => `${f} ${t.length}`)))
}

test('cuando entren los arreglos de la fogata y del infectado, los textos cambian solos y no queda ningún enlace roto', () => {
  const hoy = leeDatos().hechos.hechos; const lee = (hechos, f) => genera({ textos: leeTextos({ hechos: { ...hoy, ...hechos } }) }).archivos.get(f)
  const agua = v => lee({ agua_en_fogata: v }, 'es/comida-y-agua.html'); assert.match(agua(false), /La fogata no sirve/); assert.match(agua(true), /Una fogata encendida hierve/); assert.doesNotMatch(agua(true), /La fogata no sirve/)
  const dudas = v => lee({ agua_en_fogata: v }, 'es/problemas.html'); assert.match(dudas(false), /La misión está mal/); assert.doesNotMatch(dudas(false), /anterior a la 26\.12\.8\.0/); assert.match(dudas(true), /anterior a la 26\.12\.8\.0/); assert.doesNotMatch(dudas(true), /La misión está mal/)
  for (const [zombi, lleva, si, no] of [[true, true, /se queda con todo/, /No pierdes tus cosas/], [false, false, /No pierdes tus cosas/, /se levanta un zombi|se queda con todo/], [true, false, /se levanta un zombi con tu aspecto/, /se queda con todo/]]) {
    const { archivos, avisos } = genera({ textos: leeTextos({ hechos: { ...hoy, infectado_zombi: zombi, infectado_se_lleva: lleva, agua_en_fogata: !zombi } }) }); const t = archivos.get('es/infeccion.html'); assert.match(t, si); assert.doesNotMatch(t, no); assert.deepEqual(avisos.filter(a => a.tipo !== 'pendiente'), [])
  }
})
