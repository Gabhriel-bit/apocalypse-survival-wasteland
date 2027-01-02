// Arma el sitio a partir de wiki/textos y wiki/datos. Uso: node wiki/generar.mjs [--interno] [--salida <carpeta>]
// Sin nada: modo público, en wiki/sitio. Solo lo que ya está en el juego, sin nombres de ramas ni archivos del repositorio.
// --interno: en wiki/sitio-interno. Suma lo propuesto, con su marca, y los archivos de donde sale cada dato. No es para publicar.
import fs from 'node:fs'
import path from 'node:path'
import { pathToFileURL } from 'node:url'
import { WIKI, IDIOMAS } from './extraer/lib.mjs'
import { leeTextos, leeDatos, publicables, csv, html, plano, esc } from './textos.mjs'
import { PAGINAS, EXTERNOS, GRUPOS, CARPETAS, HTML_LANG, AGREGA, ALIAS } from './paginas.mjs'
import { TABLAS, pon, nombre } from './tablas.mjs'

const NOMBRE_IDIOMA = { en_us: 'English', es_es: 'Español', pt_br: 'Português' }

/** Devuelve { archivos: Map(ruta -> texto o Buffer), avisos: [{tipo, pagina, detalle}] } sin escribir nada. */
export function genera ({ textos: todos = leeTextos(), datos = leeDatos(), modo = 'publico' } = {}) {
  if (!['publico', 'interno'].includes(modo)) throw new Error('Modo desconocido: ' + modo)
  const interno = modo === 'interno'
  const textos = interno ? todos : Object.fromEntries(Object.entries(todos).map(([id, l]) => [id, publicables(l)]))
  const archivos = new Map(); const avisos = new Map()
  const interfaz = Object.fromEntries(textos._interfaz.map(l => [l.clave.replace('wiki.', ''), l]))
  const fotos = Object.fromEntries(csv(fs.readFileSync(path.join(WIKI, 'img/ORIGEN.csv'), 'utf8')).map(l => [l.imagen, l]))
  // En público se va la página que, sin lo propuesto, se queda sin contenido.
  const existe = PAGINAS.filter(p => (p.mob && !todos[p.id] ? true : textos[p.id]?.some(l => interno || !['titulo', 'bajada'].includes(l.tipo))))
  const porId = Object.fromEntries(existe.map(p => [p.id, p]))
  const conocidas = new Set(PAGINAS.map(p => p.id)); const usadas = new Set()
  const version = datos.version.version

  for (const i of IDIOMAS) {
    const u = k => { const l = interfaz[k]; if (!l) throw new Error('Falta en _interfaz.csv: ' + k); return esc(l[i]) }
    const indice = []; const tapados = {} // lo tapado va aparte: la página no lo lleva hasta que alguien lo abre
    const tituloDe = p => { const t = textos[p.id]?.find(l => l.tipo === 'titulo'); return t ? plano(t[i], i, datos) : nombre(datos, i, p.mob, 'mobs') }
    const enlace = p => p.slug[i] + '.html'

    for (const pag of existe) {
      const avisa = (tipo, detalle) => avisos.set([tipo, pag.id, detalle].join('|'), { tipo, pagina: pag.id, detalle })
      const url = (id, sec) => {
        if (EXTERNOS[id]) return EXTERNOS[id]
        const p = porId[id]
        if (!p) { avisa(conocidas.has(id) ? 'pagina_por_escribir' : 'enlace_roto', id); return null }
        if (sec && !/^sale-/.test(sec) && !(textos[id] ?? []).some(l => /^h[23]$/.test(l.tipo) && seccion(l.clave) === sec)) avisa('enlace_roto', `${id}#${sec}`)
        return enlace(p) + (sec ? '#' + sec : '')
      }
      const t = s => html(s, i, datos, avisa, url)
      const img = (archivo, alt, extra = '') => {
        const f = fotos[archivo]; if (!f) { avisa('imagen', archivo); return '' }
        usadas.add(archivo); const [w, h] = f.medida.split('x')
        return `<img src="../r/img/${archivo}" alt="${esc(alt)}" width="${w}" height="${h}"${extra}>`
      }
      let filas = textos[pag.id] ?? soloDatos(pag, interfaz)
      for (const [tras, ...nuevas] of AGREGA[pag.id] ?? []) {
        const n = filas.findIndex(l => l.clave === `wiki.${pag.id}.${tras}`)
        if (n < 0) { if (!todos[pag.id].some(l => l.clave === `wiki.${pag.id}.${tras}`)) avisa('agrega', tras); continue }
        // Si cae en medio de una lista, la tabla va después de la lista entera.
        let fin = n; while (filas[fin + 1] && filas[fin + 1].tipo === filas[n].tipo && /^(lista|paso)$/.test(filas[n].tipo)) fin++
        filas = [...filas.slice(0, fin + 1), ...nuevas.map(([tipo, k]) => ({ ...interfaz[k], clave: `wiki.${pag.id}.${(k ?? tipo).split(/[.:]/).pop()}`, tipo, estado: filas[n].estado })), ...filas.slice(fin + 1)]
      }
      const fuentes = new Set(); const secciones = []
      const cuerpo = arma(filas)
      const titulo = tituloDe(pag)
      const cab = filas.find(l => l.tipo === 'bajada'); const bajada = cab ? t(cab[i]) : `<span>${u('ui.sin_texto')}</span>`
      const vecinos = pag.padre && !porId[pag.padre] ? [] : existe.filter(p => !p.padre && p.id !== 'inicio'); const n = vecinos.findIndex(p => p.id === (pag.padre ?? pag.id))
      const portada = pag.id === 'inicio'
      const cabecera = portada
        ? `<header class="portada">${img('portada.jpg', plano(filas.find(l => l.tipo === 'img:portada')?.[i] ?? '', i, datos), ' fetchpriority="high"')}<div class="rotulo"><h1>${esc(titulo)}</h1><p class="bajada">${bajada}</p></div></header>`
        : `<header class="cabeza"><h1>${esc(titulo)}</h1><p class="bajada">${bajada}</p></header>`
      const pie = portada ? '' : `<nav class="vecinos" aria-label="${u('ui.siguiente')}">${vecinos[n - 1] ? `<a rel="prev" href="${enlace(vecinos[n - 1])}"><small>${u('ui.anterior')}</small>${esc(tituloDe(vecinos[n - 1]))}</a>` : ''}${vecinos[n + 1] ? `<a rel="next" href="${enlace(vecinos[n + 1])}"><small>${u('ui.siguiente')}</small>${esc(tituloDe(vecinos[n + 1]))}</a>` : ''}</nav>`
      const h2 = secciones.filter(s => s.nivel === 2)
      const toc = !portada && h2.length > 2 ? `<nav class="toc" aria-label="${u('ui.en_esta_pagina')}"><p>${u('ui.en_esta_pagina')}</p><ul>${h2.map(s => `<li><a href="#${s.id}">${s.html}</a></li>`).join('')}</ul></nav>` : ''
      const lf = [...fuentes]
      const doc = `<!doctype html>
<html lang="${HTML_LANG[i]}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(titulo)}${portada ? '' : ' · ' + u('ui.sitio')}</title>
<meta name="description" content="${esc(cab ? plano(cab[i], i, datos) : titulo)}">
<meta name="color-scheme" content="dark">${interno ? '\n<meta name="robots" content="noindex">' : ''}
<link rel="icon" href="../r/icono.svg">
<link rel="stylesheet" href="../r/estilo.css">
${IDIOMAS.map(k => `<link rel="alternate" hreflang="${HTML_LANG[k]}" href="../${CARPETAS[k]}/${pag.slug[k]}.html">`).join('\n')}
</head>
<body${portada ? ' class="inicio"' : ''} data-corre="${u('ui.corre')}">
<a class="saltar" href="#contenido">${u('ui.saltar')}</a>
<div class="barra-alta">
<a class="marca" href="index.html"><svg aria-hidden="true" viewBox="0 0 32 32"><use href="#marca"/></svg><span>${u('ui.sitio')}</span></a>
<form class="buscador" role="search" hidden><label class="oculto" for="q">${u('ui.buscar')}</label><input id="q" type="search" autocomplete="off" spellcheck="false" placeholder="${u('ui.buscar')}" aria-controls="res" aria-describedby="res-n"><div class="res" id="res" hidden><p id="res-n" role="status" data-n="${u('ui.resultados')}" data-0="${u('ui.nada')}" data-pista="${u('ui.buscar_pista')}"></p><ul></ul></div></form>
<nav class="idiomas" aria-label="${u('ui.idioma')}">${IDIOMAS.map(k => `<a href="../${CARPETAS[k]}/${pag.slug[k]}.html" lang="${HTML_LANG[k]}" hreflang="${HTML_LANG[k]}"${k === i ? ' aria-current="true"' : ''} title="${NOMBRE_IDIOMA[k]}">${CARPETAS[k].toUpperCase()}<span class="oculto"> ${NOMBRE_IDIOMA[k]}</span></a>`).join('')}</nav>
</div>
<div class="hoja">
<details class="menu"><summary>${u('ui.menu')}</summary>${menu(pag)}</details>
<main id="contenido" tabindex="-1">
<article>${cabecera}
${toc}
${cuerpo}
</article>
${pie}
<footer>
<p>${pon(u('ui.pie_datos'), esc(version))} <a href="${EXTERNOS.errores}">${u('ui.pie_error')}</a></p>
${interno ? `<p class="interno">${u('ui.interno')}</p>` : ''}
${interno && lf.length ? `<details><summary>${u('ui.fuentes')}</summary><ul>${lf.map(f => `<li><code>${esc(f)}</code></li>`).join('')}</ul></details>` : ''}
</footer>
</main>
</div>
<svg hidden><symbol id="marca" viewBox="0 0 32 32">${MARCA}</symbol></svg>
<script src="../r/sitio.js" data-indice="../r/buscar-${CARPETAS[i]}.js" data-tapado="../r/tapado-${CARPETAS[i]}.js"></script>
</body>
</html>
`
      archivos.set(`${CARPETAS[i]}/${pag.slug[i]}.html`, doc)

      function menu (actual) {
        return `<nav aria-label="${u('ui.menu')}">${GRUPOS.map(g => {
          const ps = existe.filter(p => p.grupo === g && !p.padre); if (!ps.length) return ''
          return `<p>${u('ui.grupo.' + g)}</p><ul>${ps.map(p => {
            const hijos = existe.filter(x => x.padre === p.id); const abierto = hijos.length && (actual.id === p.id || actual.padre === p.id)
            return `<li>${liga(p)}${abierto ? `<ul>${hijos.map(h => `<li>${liga(h)}</li>`).join('')}</ul>` : ''}</li>`
          }).join('')}${sueltos(g)}</ul>`
        }).join('')}</nav>`
        function liga (p) { return `<a href="${enlace(p)}"${p.id === actual.id ? ' aria-current="page"' : ''}>${esc(tituloDe(p))}</a>` }
        // Mientras no exista el índice de zombis, sus páginas cuelgan directo del grupo.
        function sueltos (g) { return existe.filter(p => p.grupo === g && p.padre && !porId[p.padre]).map(p => `<li>${liga(p)}</li>`).join('') }
      }

      function arma (ls) {
        let s = ''; let abierto = false; let entrada = null; let tapa = 0; let fuera = ''; let llave = ''
        const cierra = () => { if (abierto) { s += '</section>\n'; abierto = false } }
        const anota = (tx, sub, id) => { if (tapa) { entrada = null; return } // lo tapado no se cuenta en el buscador
          entrada = { t: tx, s: sub, u: enlace(pag) + (id ? '#' + id : ''), x: '' }; indice.push(entrada) }
        const suma = tx => { if (entrada) entrada.x += ' ' + tx }
        const texto = l => { suma(plano(l[i], i, datos)); return t(l[i]) }
        anota(tituloDe(pag), '', '')
        for (let n = 0; n < ls.length; n++) {
          const l = { ...ls[n], tipo: ALIAS[ls[n].tipo] ?? ls[n].tipo }; const [tipo, arg] = parte(l.tipo)
          const marca = l.estado && !/^h[23]$|^fin_tapado$/.test(tipo) && !(abierto && abierto === l.estado) ? sello(l.estado) : null
          let b = ''
          if (tipo === 'titulo') continue
          else if (tipo === 'bajada') { suma(plano(l[i], i, datos)); continue }
          else if (tipo === 'h2') { cierra(); const id = seccion(l.clave); const h = t(l[i]); secciones.push({ nivel: 2, id, html: h }); abierto = l.estado || true; s += `<section class="s${l.estado ? ' propuesta' : ''}" aria-labelledby="${id}"><h2 id="${id}"><span>${h}</span></h2>${l.estado ? sello(l.estado) : ''}`; anota(plano(l[i], i, datos), tituloDe(pag), id); continue }
          else if (tipo === 'h3') { const id = seccion(l.clave); s += `<h3 id="${id}">${t(l[i])}</h3>${l.estado ? sello(l.estado) : ''}`; anota(plano(l[i], i, datos), tituloDe(pag), id); continue }
          else if (tipo === 'p') b = `<p>${texto(l)}</p>`
          else if (tipo === 'lista' || tipo === 'paso') {
            const g = [l]; while (ls[n + 1] && ls[n + 1].tipo === tipo && (ls[n + 1].estado || '') === (l.estado || '')) g.push(ls[++n])
            const hs = g.map(texto); const e = tipo === 'paso' ? 'ol' : 'ul'; const atajos = tipo === 'lista' && g.every(x => /\]\(/.test(x[i])) && pag.id === 'inicio'
            b = `<${e}${atajos ? ' class="atajos"' : tipo === 'paso' ? ' class="pasos"' : ''}>${hs.map(x => `<li>${tipo === 'paso' ? `<div>${x}</div>` : x}</li>`).join('')}</${e}>`
          } else if (tipo === 'aviso' || tipo === 'consejo') b = `<div class="${tipo}"><p class="et">${u('ui.' + tipo)}</p><p>${texto(l)}</p></div>`
          else if (tipo === 'pregunta') {
            const id = seccion(l.clave); anota(plano(l[i], i, datos), tituloDe(pag), id); const p = t(l[i]); let r = ''; while (ls[n + 1]?.tipo === 'respuesta') r += `<p>${texto(ls[++n])}</p>`
            b = `<details class="duda" id="${id}"><summary>${p}</summary>${r}</details>`
          } else if (tipo === 'img') {
            if (pag.id === 'inicio' && arg === 'portada') continue
            const f = fotos[`${arg}.${CARPETAS[i]}.jpg`] ? `${arg}.${CARPETAS[i]}.jpg` : arg + '.jpg'; const puntos = []; while (ls[n + 1]?.tipo.startsWith('punto:')) puntos.push(ls[++n])
            const alt = plano(l[i], i, datos)
            b = `<figure class="${arg.startsWith('mob/') ? 'mob' : 'ancha'}"><div class="marco">${img(f, alt, ' loading="lazy"')}${puntos.map((p, k) => { const [x, y] = p.tipo.slice(6).split(','); return `<span class="punto" style="left:${x}%;top:${y}%" aria-hidden="true">${k + 1}</span>` }).join('')}</div><figcaption>${esc(alt)}. <small>${u(fotos[f]?.clase === 'arte' ? 'ui.arte' : 'ui.captura')}</small></figcaption>${puntos.length ? `<ol class="leyenda">${puntos.map(p => `<li>${texto(p)}</li>`).join('')}</ol>` : ''}</figure>`
          } else if (tipo === 'datos') {
            const fn = TABLAS[arg]; if (!fn) { avisa('tabla', arg); continue }
            const tit = l[i] ? t(l[i]) : ''
            const r = fn({ d: datos, i, u, pag, img, hayFoto: a => !!fotos[a], titulo: tit, enlaceMob: id => { const p = existe.find(x => x.mob === id); return p && enlace(p) } }); r.fuentes.forEach(x => fuentes.add(x))
            ;(tapa ? [] : r.busca ?? []).forEach(x => indice.push({ t: x.t, s: tituloDe(pag), u: enlace(pag) + (x.id ? '#' + x.id : ''), x: x.x ?? '' }))
            b = r.html
          } else if (tipo === 'tapado') {
            if (tapa++) { avisa('tapado_dentro_de_otro', l.clave); continue }
            llave = pag.id + '-' + seccion(l.clave); s += `<details class="tapado${l.estado && abierto !== l.estado ? ' propuesta' : ''}" data-tapado="${llave}"><summary><span>${t(l[i])}</span><small>${u('ui.tapado')}</small></summary>${l.estado && abierto !== l.estado ? sello(l.estado) : ''}`; entrada = null; fuera = s; s = ''; continue
          }
          else if (tipo === 'fin_tapado') { if (--tapa) continue; tapados[llave] = s; s = `${fuera}<p>${u('ui.tapado_carga')}</p></details>`; continue }
          else { avisa('tipo', l.tipo); continue }
          s += marca ? `<div class="propuesta">${marca}${b}</div>` : b
        }
        cierra(); return s
      }
      function sello (e) { const r = e.replace(/^propuesta:/, ''); return `<p class="sello"><strong>${u('ui.propuesta')}</strong> <span>${pon(u('ui.propuesta_nota'), `<code>${esc(r)}</code>`)}</span></p>` }
    }
    archivos.set(`r/tapado-${CARPETAS[i]}.js`, 'window.TAPADO=' + JSON.stringify(tapados) + '\n')
    archivos.set(`r/buscar-${CARPETAS[i]}.js`, 'window.INDICE=' + JSON.stringify(indice.map(e => [e.t, e.s, e.u, e.x.replace(/\s+/g, ' ').trim()])) + '\n')
  }
  archivos.set('index.html', entrada(interfaz, datos))
  for (const f of ['estilo.css', 'sitio.js']) { const s = fs.readFileSync(path.join(WIKI, 'plantilla', f), 'utf8'); archivos.set('r/' + f, interno ? s : sinInterno(s)) }
  archivos.set('r/icono.svg', `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32">${MARCA}</svg>\n`)
  for (const f of usadas) archivos.set('r/img/' + f, fs.readFileSync(path.join(WIKI, 'img', f)))
  return { archivos, avisos: [...avisos.values()] }
}
// Los estilos y el script, sin los bloques internos ni los comentarios del código.
const sinInterno = s => s.replace(/\/\* <interno>[\s\S]*?<\/interno> \*\/\n?/g, '').replace(/^[ \t]*\/\*[\s\S]*?\*\/[ \t]*\n/gm, '').replace(/^[ \t]*\/\/.*\n/gm, '')
const parte = t => { const n = t.indexOf(':'); return n < 0 ? [t] : [t.slice(0, n), t.slice(n + 1)] }
/** wiki.pagina.agua.h -> agua; wiki.pagina.agua.filtro.h -> agua-filtro */
export const seccion = clave => clave.split('.').slice(2).filter(x => x !== 'h' && x !== 'q').join('-').replaceAll('_', '-')
const soloDatos = (pag, ui) => [{ clave: `wiki.${pag.id}.ficha`, tipo: 'datos:ficha_mob' }, { ...ui['t.tit_en_horda'], clave: `wiki.${pag.id}.horda`, tipo: 'datos:mob_en_horda' }, { ...ui['t.tit_botin'], clave: `wiki.${pag.id}.botin`, tipo: 'datos:mob_botin' }]
// Marca propia: un parche de lona cosido con una torre de radio.
const MARCA = '<rect x="1" y="1" width="30" height="30" rx="4" fill="#545838"/><rect x="4" y="4" width="24" height="24" rx="2" fill="none" stroke="#D9C58C" stroke-width="1.4" stroke-dasharray="3 2"/><path d="M16 9 11 25M16 9l5 16M13 19h6M12 23h8" stroke="#F1E6C6" stroke-width="2" fill="none"/><path d="M11.5 12a6 6 0 0 1 0-6M20.5 12a6 6 0 0 0 0-6" stroke="#FFBE5A" stroke-width="1.8" fill="none"/>'
function entrada (ui, datos) {
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Apocalypse Survival: Wasteland</title>
<meta name="color-scheme" content="dark">
<link rel="icon" href="r/icono.svg">
<link rel="stylesheet" href="r/estilo.css">
</head>
<body class="elige">
<main><h1>Apocalypse Survival: Wasteland</h1>
<ul>${IDIOMAS.map(i => `<li lang="${HTML_LANG[i]}"><a href="${CARPETAS[i]}/index.html"><strong>${NOMBRE_IDIOMA[i]}</strong><span>${esc(ui['ui.sitio'][i])}</span></a></li>`).join('')}</ul></main>
</body>
</html>
`
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const t0 = performance.now(); const n = process.argv.indexOf('--salida'); const modo = process.argv.includes('--interno') ? 'interno' : 'publico'
  const dir = path.resolve(n > 0 ? process.argv[n + 1] : path.join(WIKI, modo === 'interno' ? 'sitio-interno' : 'sitio'))
  const { archivos, avisos } = genera({ modo })
  // Solo borra lo que el propio generador hace: si la carpeta tiene otra cosa, se detiene.
  if (fs.existsSync(dir)) { const raro = fs.readdirSync(dir).filter(f => !['index.html', 'r', 'en', 'es', 'pt'].includes(f)); if (raro.length) { console.error(`${dir} tiene archivos que no son del sitio: ${raro.join(', ')}`); process.exit(1) } fs.rmSync(dir, { recursive: true }) }
  let peso = 0
  for (const [f, c] of archivos) { const a = path.join(dir, f); fs.mkdirSync(path.dirname(a), { recursive: true }); fs.writeFileSync(a, c); peso += c.length }
  console.log(`${modo}: ${[...archivos.keys()].filter(f => f.endsWith('.html')).length} páginas, ${archivos.size} archivos, ${(peso / 1e6).toFixed(1)} MB en ${Math.round(performance.now() - t0)} ms`)
  const g = Object.groupBy(avisos, a => a.tipo); for (const [t, l] of Object.entries(g)) console.log(`  ${t}: ${[...new Set(l.map(a => a.detalle))].join(', ')}`)
}
