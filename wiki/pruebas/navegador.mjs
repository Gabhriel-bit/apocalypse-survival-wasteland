// Pruebas en Chrome sin ventana: capturas de PC y celular contra las de referencia, desborde, teclado, buscador y pedidos a la red.
//   node wiki/pruebas/navegador.mjs            compara; falla si algo cambió
//   node wiki/pruebas/navegador.mjs --acepta   guarda las capturas de hoy como referencia
//   node wiki/pruebas/navegador.mjs --entrega  además guarda en docs/progreso/img/wiki las capturas de la entrega
//   WIKI_CON_JUEGO=1: corre con el juego de otro abierto, si nadie mide cuadros por segundo ni hay un render (mirarlo antes) y quedan 8 GB
// Se niega a abrir con poca memoria o poco disco (WIKI_GB_MEMORIA, WIKI_GB_DISCO) o si otro tiene la trava del juego.
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import zlib from 'node:zlib'
import { spawn } from 'node:child_process'
import { pathToFileURL } from 'node:url'
import { WIKI, RAIZ } from '../extraer/lib.mjs'
import { genera } from '../generar.mjs'

const op = n => process.argv.includes('--' + n)
const SITIO = path.join(WIKI, 'sitio'); const INTERNO = path.join(WIKI, 'sitio-interno'); const REF = path.join(WIKI, 'pruebas/referencia'); const SALIDA = path.join(WIKI, 'pruebas/salida'); const ENTREGA = path.join(RAIZ, 'docs/progreso/img/wiki')
const CHROME = process.env.CHROME ?? ['C:/Program Files/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', '/usr/bin/google-chrome', '/usr/bin/chromium'].find(f => fs.existsSync(f))
const VISTAS = ['es/index', 'es/primeros-10-minutos', 'es/mob-zombi-comun', 'es/armas', 'es/botin', 'es/zombis', 'es/historia', 'index']
const TAM = { pc: { width: 1600, height: 1000, deviceScaleFactor: 1, mobile: false }, celular: { width: 390, height: 844, deviceScaleFactor: 2, mobile: true } }

function permiso () {
  const mem = os.freemem() / 2 ** 30; const s = fs.statfsSync(RAIZ); const disco = s.bavail * s.bsize / 2 ** 30
  const trava = process.env.APOC_TRAVA ?? path.resolve(RAIZ, '..', '..', '.apocalypse-minecraft.lock'); const alt = path.resolve(RAIZ, '..', '.apocalypse-minecraft.lock'); let dueno = null
  for (const t of [trava, alt]) if (fs.existsSync(t)) dueno = fs.readdirSync(t).map(f => fs.readFileSync(path.join(t, f), 'utf8')).join(' ') || 'alguien'
  const no = []
  if (mem < Number(process.env.WIKI_GB_MEMORIA ?? (process.env.WIKI_CON_JUEGO ? 8 : 10))) no.push(`memoria libre ${mem.toFixed(1)} GB`)
  if (disco < Number(process.env.WIKI_GB_DISCO ?? 15)) no.push(`disco libre ${disco.toFixed(1)} GB`)
  if (dueno && !process.env.WIKI_CON_JUEGO && !dueno.startsWith('wiki-modpack')) no.push('la trava del juego la tiene ' + dueno.trim())
  if (!CHROME) no.push('no hay Chrome')
  return { no, mem, disco }
}
const { no, mem, disco } = permiso()
if (no.length) { console.error('No abro el navegador: ' + no.join('; ')); process.exit(2) }
console.log(`memoria ${mem.toFixed(1)} GB, disco ${disco.toFixed(1)} GB`)

// ---------------------------------------------------------------- PNG de 8 bits, lo justo para comparar
function png (b) {
  let p = 8; let w; let h; let bpp; const d = []
  while (p < b.length) { const l = b.readUInt32BE(p); const t = b.toString('latin1', p + 4, p + 8); const c = b.subarray(p + 8, p + 8 + l); if (t === 'IHDR') { w = c.readUInt32BE(0); h = c.readUInt32BE(4); bpp = c[9] === 6 ? 4 : 3 } else if (t === 'IDAT') d.push(c); p += 12 + l }
  const r = zlib.inflateSync(Buffer.concat(d)); const n = w * bpp; const o = Buffer.alloc(n * h)
  for (let y = 0; y < h; y++) {
    const f = r[y * (n + 1)]
    for (let x = 0; x < n; x++) {
      const v = r[y * (n + 1) + 1 + x]; const a = x >= bpp ? o[y * n + x - bpp] : 0; const u = y ? o[(y - 1) * n + x] : 0; const c = x >= bpp && y ? o[(y - 1) * n + x - bpp] : 0; let q = 0
      if (f === 1) q = a; else if (f === 2) q = u; else if (f === 3) q = (a + u) >> 1; else if (f === 4) { const e = a + u - c; const A = Math.abs(e - a); const U = Math.abs(e - u); const C = Math.abs(e - c); q = A <= U && A <= C ? a : U <= C ? u : c }
      o[y * n + x] = v + q
    }
  }
  return { w, h, bpp, o }
}
export function distinta (a, b) { // parte de los píxeles que cambió de forma visible
  const x = png(a); const y = png(b); if (x.w !== y.w || x.h !== y.h || x.bpp !== y.bpp) return 1
  let n = 0; for (let i = 0; i < x.o.length; i += x.bpp) if (Math.max(Math.abs(x.o[i] - y.o[i]), Math.abs(x.o[i + 1] - y.o[i + 1]), Math.abs(x.o[i + 2] - y.o[i + 2])) > 24) n++
  return n / (x.w * x.h)
}

// ---------------------------------------------------------------- Chrome
const { archivos } = genera(); const { archivos: internos } = genera({ modo: 'interno' })
const viejo = [[SITIO, archivos], [INTERNO, internos]].flatMap(([d, m]) => [...m].filter(([f, c]) => { const a = path.join(d, f); return !fs.existsSync(a) || !fs.readFileSync(a).equals(Buffer.from(c)) }))
if (viejo.length) { console.error('El sitio en disco no está al día: corre node wiki/generar.mjs, y otra vez con --interno'); process.exit(1) }
const perfil = fs.mkdtempSync(path.join(os.tmpdir(), 'wiki-chrome-')); const t0 = performance.now()
const chrome = spawn(CHROME, ['--headless=new', '--remote-debugging-port=0', '--user-data-dir=' + perfil, '--no-first-run', '--no-default-browser-check', '--disable-extensions', '--disable-background-networking', '--disable-sync', '--disable-gpu', '--hide-scrollbars', '--force-color-profile=srgb', '--renderer-process-limit=1', '--allow-file-access-from-files', 'about:blank'], { stdio: 'ignore' })
const espera = ms => new Promise(r => setTimeout(r, ms)); const fallas = []
const mal = (c, que) => { if (!c) fallas.push(que) }
let ws
try {
  const pf = path.join(perfil, 'DevToolsActivePort'); for (let i = 0; i < 150 && !fs.existsSync(pf); i++) await espera(100)
  await espera(100); const puerto = fs.readFileSync(pf, 'utf8').split('\n')[0]
  const pag = (await (await fetch(`http://127.0.0.1:${puerto}/json/list`)).json()).find(t => t.type === 'page')
  ws = new WebSocket(pag.webSocketDebuggerUrl); await new Promise((resolve, reject) => { ws.onopen = resolve; ws.onerror = reject })
  let n = 0; const pend = new Map(); const oye = new Set(); const pedidos = []; const errores = []
  ws.onmessage = e => { const m = JSON.parse(e.data); if (m.id) { const [ok, no] = pend.get(m.id); pend.delete(m.id); m.error ? no(Error(m.error.message)) : ok(m.result) } else { if (m.method === 'Network.requestWillBeSent') pedidos.push(m.params.request.url); if (m.method === 'Runtime.exceptionThrown') errores.push(m.params.exceptionDetails.exception?.description ?? m.params.exceptionDetails.text); for (const f of oye) f(m) } }
  const cdp = (method, params = {}) => new Promise((resolve, reject) => { pend.set(++n, [resolve, reject]); ws.send(JSON.stringify({ id: n, method, params })) })
  const js = async expression => { const r = await cdp('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true }); if (r.exceptionDetails) throw Error(r.exceptionDetails.exception?.description); return r.result.value }
  const tecla = async (key, code = key, extra = {}) => { const text = key.length === 1 ? key : key === 'Enter' ? '\r' : undefined; const vk = { Tab: 9, Enter: 13, Escape: 27, ArrowDown: 40, ArrowUp: 38 }[key] ?? 0; await cdp('Input.dispatchKeyEvent', { type: 'keyDown', key, code, text, windowsVirtualKeyCode: vk, ...extra }); await cdp('Input.dispatchKeyEvent', { type: 'keyUp', key, code, windowsVirtualKeyCode: vk, ...extra }) }
  const abre = async (f, sitio = SITIO) => { const carga = new Promise(resolve => { const g = m => { if (m.method === 'Page.loadEventFired') { oye.delete(g); resolve() } }; oye.add(g) }); await cdp('Page.navigate', { url: pathToFileURL(path.join(sitio, f)).href }); await carga; await js('document.fonts.ready.then(() => 1)') }
  const quieto = () => js(`(async () => { document.querySelectorAll('img[loading]').forEach(i => i.loading = 'eager'); await Promise.all([...document.images].map(i => i.decode().catch(() => {}))); return 1 })()`)
  const foto = async (entera, format = 'png') => { const { cssContentSize: c, cssLayoutViewport: v } = await cdp('Page.getLayoutMetrics'); const r = await cdp('Page.captureScreenshot', { format, ...(format === 'jpeg' ? { quality: 68 } : {}), ...(entera ? { captureBeyondViewport: true, clip: { x: 0, y: 0, width: v.clientWidth, height: Math.min(c.height, 9000), scale: 1 } } : {}) }); return Buffer.from(r.data, 'base64') }
  await Promise.all(['Page.enable', 'Runtime.enable', 'Network.enable'].map(m => cdp(m)))

  // 1. Capturas contra la referencia
  fs.mkdirSync(REF, { recursive: true }); fs.rmSync(SALIDA, { recursive: true, force: true }); fs.mkdirSync(SALIDA, { recursive: true })
  for (const [t, m] of Object.entries(TAM)) {
    await cdp('Emulation.setDeviceMetricsOverride', m); await cdp('Emulation.setTouchEmulationEnabled', { enabled: m.mobile })
    for (const v of VISTAS) {
      await abre(v + '.html'); await quieto(); const b = await foto(false); const f = `${v.replace('/', '_')}.${t}.png`; const r = path.join(REF, f); fs.writeFileSync(path.join(SALIDA, f), b)
      if (op('acepta')) fs.writeFileSync(r, b); else if (!fs.existsSync(r)) mal(false, 'sin referencia: ' + f)
      else { const p = distinta(fs.readFileSync(r), b); mal(p < 0.002, `cambió ${f}: ${(p * 100).toFixed(2)}% de los píxeles`) }
    }
  }
  // 2. Desborde y tamaño de lo que se toca, en todas las páginas, con un celular angosto
  await cdp('Emulation.setDeviceMetricsOverride', { ...TAM.celular, width: 340 })
  const todas = [...[...archivos.keys()].filter(f => f.endsWith('.html')).map(f => [f, SITIO]), ...[...internos].filter(([f, t]) => f.endsWith('.html') && t.includes('class="sello"')).map(([f]) => [f, INTERNO])] // del interno, las páginas con propuestas
  for (const [f, sitio] of todas) {
    await abre(f, sitio)
    const r = await js(`(() => { const w = document.documentElement.clientWidth; const fuera = [...document.querySelectorAll('body *')].filter(e => !e.closest('.tabla, svg, .oculto, .saltar') && e.getBoundingClientRect().right > w + 1).slice(0, 3).map(e => e.tagName + '.' + e.className); const chico = [...document.querySelectorAll('.barra-alta a, .menu summary, .vecinos a, .atajos a, .toc a, .filtro input')].filter(e => e.offsetHeight && e.offsetHeight < 24).map(e => e.textContent.trim()); return { ancho: document.documentElement.scrollWidth - w, fuera, chico } })()`)
    mal(r.ancho <= 0 && !r.fuera.length, `${f} se sale del celular: ${r.ancho} px ${r.fuera}`); mal(!r.chico.length, `${f} toque chico: ${r.chico}`)
  }
  // Los retratos no se estiran: al lado de los datos, en la computadora, conservan la proporción de la foto
  await cdp('Emulation.setDeviceMetricsOverride', TAM.pc)
  for (const f of [...archivos].filter(([f, t]) => f.endsWith('.html') && t.includes('/img/mob/')).map(([f]) => f)) {
    await abre(f); await quieto(); const estira = await js(`[...document.querySelectorAll('img[src*="/img/mob/"]')].filter(i => Math.abs(i.clientWidth / i.clientHeight / (i.naturalWidth / i.naturalHeight) - 1) > 0.02).map(i => i.src.split('/').pop())`); mal(!estira.length, `${f} deforma el retrato: ${estira}`)
  }
  // Los números sobre una captura no se pisan, y la tabla que no entra lo dice
  await cdp('Emulation.setDeviceMetricsOverride', { ...TAM.celular, width: 360 }); await abre('es/primeros-10-minutos.html'); await quieto()
  const pisa = await js('(() => { const r = [...document.querySelectorAll(".punto")].map(e => e.getBoundingClientRect()); return r.flatMap((a, i) => r.slice(i + 1).map((b, k) => [i + 1, i + k + 2, Math.hypot(a.x - b.x, a.y - b.y) - a.width])).filter(x => x[2] < -1).map(x => x.join("/")) })()'); mal(!pisa.length, 'números encimados: ' + pisa)
  await abre('pt/mob-zumbi-comum.html'); await espera(100); const calla = await js('[...document.querySelectorAll(".tabla")].filter(t => (t.scrollWidth > t.clientWidth + 2) !== t.classList.contains("corre")).length'); mal(!calla, 'tablas cortadas sin aviso: ' + calla)
  // 3. Teclado y buscador
  await cdp('Emulation.setDeviceMetricsOverride', TAM.pc); await cdp('Emulation.setTouchEmulationEnabled', { enabled: false }); await abre('es/primeros-10-minutos.html')
  const activo = () => js('document.activeElement.className + "|" + document.activeElement.id + "|" + document.activeElement.tagName')
  await tecla('Tab'); mal((await activo()).startsWith('saltar'), 'el primer Tab no llega a "Ir al contenido"')
  mal(await js('getComputedStyle(document.activeElement).outlineStyle !== "none" && document.activeElement.getBoundingClientRect().top >= 0'), 'el foco no se ve'); await tecla('Enter'); mal((await activo()).includes('contenido'), '"Ir al contenido" no mueve el foco')
  await tecla('/', 'Slash'); mal((await activo()).includes('|q|'), 'la tecla / no lleva al buscador')
  await cdp('Input.insertText', { text: 'AGUA' }); await espera(400)
  const res = await js('[...document.querySelectorAll(".res a")].map(a => a.textContent)'); mal(res.length > 3 && /agua/i.test(res[0]), 'buscar "AGUA" no encuentra: ' + res[0]); await foto(false).then(b => fs.writeFileSync(path.join(SALIDA, 'buscador.png'), b))
  await tecla('ArrowDown'); mal((await activo()).endsWith('|A'), 'la flecha no baja a los resultados'); await tecla('Escape'); mal(await js('document.querySelector(".res").hidden'), 'Esc no cierra los resultados')
  await js('document.querySelector("#q").select()'); await cdp('Input.insertText', { text: 'infeccion' }); await espera(150); mal(/infecci/i.test(await js('document.querySelector(".res a")?.textContent ?? ""')), 'sin tilde no encuentra "infección"')
  await js('document.querySelector("#q").select()'); await cdp('Input.insertText', { text: 'akm' }); await espera(150); mal((await js('document.querySelectorAll(".res a").length')) > 0, '"akm" no encuentra nada')
  await abre('es/armas.html'); await js('(() => { const i = [...document.querySelectorAll(".tabla")].find(t => /escopeta/i.test(t.querySelector("tbody").textContent)).querySelector(".filtro input"); i.value = "escopeta"; i.dispatchEvent(new Event("input")) })()'); const vis = await js('(() => { const t = [...document.querySelectorAll(".tabla")].find(t => t.querySelector(".filtro input")?.value); const f = [...t.querySelectorAll("tbody tr")]; return [f.filter(x => x.offsetHeight).length, f.length] })()'); mal(vis[0] > 0 && vis[0] < vis[1], 'el filtro de armas no filtra: ' + vis)
  // Lo que cuenta la trama: antes de abrirlo no está en la página, ni para el teclado ni para un lector de pantalla; se abre con clic o con Enter
  await Promise.all([cdp('Accessibility.enable'), cdp('Emulation.setDeviceMetricsOverride', TAM.pc)])
  const lector = async () => (await cdp('Accessibility.getFullAXTree')).nodes.filter(x => !x.ignored).map(x => x.name?.value ?? '').join('\n')
  for (const [c, f] of [['en', 'story'], ['es', 'historia'], ['pt', 'historia']]) {
    const tapado = Object.entries(JSON.parse(archivos.get(`r/tapado-${c}.js`).replace('window.TAPADO=', ''))).filter(([k]) => k.startsWith('historia-')); const frases = tapado.map(([k, h]) => [k, h.replace(/<h3[\s\S]*?<\/h3>/g, '').match(/<p>([^<{]{25,60})/)[1].replaceAll('&quot;', '"')])
    const antes = pedidos.length; await abre(`${c}/${f}.html`); const donde = `${c}/${f}`
    const se = async (que, texto) => { for (const [k, x] of frases) mal(!texto.includes(x), `${donde}: ${que} deja ver ${k} antes de abrirlo`) }
    await se('el HTML', await js('document.documentElement.outerHTML')); await se('el lector de pantalla', await lector()); await se('la búsqueda del navegador', await js('document.body.textContent'))
    mal(await js('document.querySelectorAll("details.tapado").length === 12 && !document.querySelector("details.tapado[open]")'), donde + ': hay partes abiertas o faltan')
    await js('document.querySelector(".aviso").tabIndex = -1, document.querySelector(".aviso").focus()'); const paradas = []; for (let k = 0; k < 12; k++) { await tecla('Tab'); paradas.push(await js('document.activeElement.tagName + (document.activeElement.closest("details.tapado")?.dataset.tapado ?? "")')) }
    mal(paradas.join() === tapado.map(([k]) => 'SUMMARY' + k).join(), `${donde}: el teclado no va de tapa en tapa: ${paradas}`); mal(!pedidos.slice(antes).some(u => u.includes('/tapado-')), donde + ': pide lo tapado antes de que alguien lo abra')
    await js('document.querySelector("#q").focus()'); await cdp('Input.insertText', { text: 'June Pask' }); await espera(300); mal(await js('document.querySelectorAll(".res a").length === 0'), donde + ': el buscador encuentra la trama')
    await js(`document.querySelector("details.tapado summary").focus()`); await tecla('Enter'); await espera(200); const uno = await lector(); mal(uno.includes(frases[0][1]), donde + ': con Enter no se abre'); mal(frases.slice(1).every(([, x]) => !uno.includes(x)), donde + ': al abrir una parte se ven otras')
    const p = await js('(() => { const s = document.querySelectorAll("details.tapado summary")[2]; s.scrollIntoView({ block: "center" }); const r = s.getBoundingClientRect(); return [r.x + 40, r.y + r.height / 2] })()'); for (const type of ['mousePressed', 'mouseReleased']) await cdp('Input.dispatchMouseEvent', { type, x: p[0], y: p[1], button: 'left', clickCount: 1 })
    await espera(150); mal((await js('document.querySelectorAll("details.tapado")[2].innerText')).includes(frases[2][1]), donde + ': con un clic no se abre'); if (c === 'es') fs.writeFileSync(path.join(SALIDA, 'historia-abierta.png'), await foto(false))
    await tecla('Enter'); await espera(100); mal(!(await lector()).includes(frases[2][1]), donde + ': al cerrarla se sigue leyendo')
  }
  await cdp('Accessibility.disable')
  // 4. Sin scripts la página se lee igual
  await cdp('Emulation.setScriptExecutionDisabled', { value: true }); await abre('es/mob-zombi-comun.html').catch(() => {}); await cdp('Emulation.setScriptExecutionDisabled', { value: false }); mal(await js('document.querySelector("main").innerText.length > 800 && !!document.querySelector(".menu")'), 'sin scripts no se lee')
  // 5. Entrega
  if (op('entrega')) {
    fs.mkdirSync(ENTREGA, { recursive: true })
    for (const [t, m] of Object.entries(TAM)) { await cdp('Emulation.setDeviceMetricsOverride', m); for (const c of ['es', 'en', 'pt']) for (const [k, f] of [['portada', 'index'], ['primeros-10-minutos', { es: 'primeros-10-minutos', en: 'first-10-minutes', pt: 'primeiros-10-minutos' }[c]], ['zombi', { es: 'mob-zombi-comun', en: 'mob-zombie', pt: 'mob-zumbi-comum' }[c]]]) { await abre(`${c}/${f}.html`); await quieto(); fs.writeFileSync(path.join(ENTREGA, `${k}.${c}.${t}.jpg`), await foto(true, 'jpeg')) } }
  }
  mal(!errores.length, 'errores de script: ' + [...new Set(errores)].slice(0, 3)); const red = pedidos.filter(u => !/^(file|data|about|blob):/.test(u)); mal(!red.length, 'pide a la red: ' + red.slice(0, 3))
  console.log(`${todas.length} páginas revisadas en ${((performance.now() - t0) / 1000).toFixed(0)} s`); await cdp('Browser.close').catch(() => {})
} finally {
  ws?.close(); if (chrome.exitCode === null) { await Promise.race([new Promise(resolve => chrome.once('exit', resolve)), espera(3000)]); chrome.kill() }
  await espera(300); fs.rmSync(perfil, { recursive: true, force: true, maxRetries: 5, retryDelay: 300 })
}
fallas.forEach(f => console.log('✖ ' + f)); console.log(fallas.length ? `${fallas.length} fallas` : '✔ navegador: todo bien'); process.exit(fallas.length ? 1 : 0)
