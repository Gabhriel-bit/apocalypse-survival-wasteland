// Juega la historia entera sin abrir el juego: node scripts/historia/recorre.js [--detalle]
// Prueba el motor y los datos (pack/kubejs/server_scripts/historia_*.js). No prueba el puente con Minecraft.
// El jugador simulado solo hace lo que se puede hacer en el juego: ir, usar, hablar, entregar, matar, cumplir una etapa del libro o dejar pasar el tiempo.
const H = require('./carga'), detalle = process.argv.includes('--detalle')
const lista = x => x === undefined || x === null ? [] : Array.isArray(x) ? x : [x]
let fallas = 0
const porPaso = {}                      // paso -> { recorrido: veces }
H.orden.forEach(id => { porPaso[id] = { ok: 0, mal: [] } })

class Mundo {
  constructor(dia) { this.t = (dia || 0) * 24000 + 1000; this.disco = {}; this.mem = {}; this.js = [] }
  dia() { return Math.floor(this.t / 24000) } hora() { return this.t % 24000 }
  entra(nombre, op) { const j = new Jugador(this, nombre, op || {}); this.js.push(j); return j }
  reinicia() { this.mem = {}; this.js.forEach(j => j.reconecta()) }
}
class Jugador {
  constructor(m, nombre, op) { this.m = m; this.n = nombre; this.g = op.grupo || ''; this.et = new Set(op.etapas || []); this.ci = new Set(op.cine || []); this.en = op.en || 'parada'; this.op = op.elige || (() => 0); this.premios = {}; this.dicho = []; this.reconecta() }
  reconecta() {
    const j = this, m = this.m, entro = m.dia()
    this.reloj = (this.reloj || 0) + 5000; this.conectado = true
    this.ctx = { uuid: j.n, mem: m.mem, grupo: () => j.g, lee: k => m.disco[k] || '', guarda: (k, v) => { m.disco[k] = v }, dia: () => m.dia(), hora: () => m.hora(), minuto: () => Math.floor(m.t / 1200), entro: () => entro,
      etapa: s => j.et.has(s), cine: n => j.ci.has(n), dist: l => l == j.en ? 0 : 9999, reloj: () => j.reloj, saca: () => true,
      da: s => { j.premios[s.id] = (j.premios[s.id] || 0) + 1 },
      paso: (s, como, op) => {
        if (!JSON.parse(m.disco['j:' + j.n]).h.hasOwnProperty(s.id)) mal(s.id, 'se muestra antes de guardarse')
        H.lineas(j.ctx, s, como, op).forEach(k => { if (!k) mal(s.id, 'línea vacía') })
        if (como == 'normal' && !lista(H.lineas(j.ctx, s, como, op)).length && !s.cartel.length && !s.papel && !s.cinta && !s.efecto && !s.cine && !/^(a1_turno|a1_guardia)$/.test(s.id)) mal(s.id, 'no muestra nada')
        if (como == 'tarde' ? s.dice_tarde : H.lineas(j.ctx, s, como, op).length || s.cartel.length || s.papel) j.dicho.push(s.id + ':' + como)
      } }
  }
  ciclo() { if (!this.conectado) return; H.ciclo(this.ctx) }
  hecho(id) { const s = H.pasos[id]; return H.hecho(this.ctx, id) || (s.alterna && H.hecho(this.ctx, s.alterna)) }
  faltan() { return H.orden.filter(id => !this.hecho(id)) }
}
let caso = '', malos = []
function mal(id, por) { const t = caso + ': ' + por; if (porPaso[id] && porPaso[id].mal.indexOf(t) < 0) porPaso[id].mal.push(t); malos.push(id + ' ' + por); }
function sitio(j, p) { const e = H.personas[p].esta.find(q => H.cumple(j.ctx, q.si)); return e ? e.lugar : null }
const manual = c => c.usa !== undefined || c.habla !== undefined || c.entrega !== undefined
// intenta una cosa para este paso. Devuelve true si pudo hacer algo, 'tiempo' si solo queda esperar
function hace(j, s) {
  const cs = lista(s.cuando), otras = cs.filter(c => !manual(c)), m = cs.find(manual)
  let espera = false
  for (const c of otras) {
    if (H.cumple(j.ctx, c)) continue
    if (c.alguna !== undefined) { j.et.add(c.alguna.find(q => q.etapa).etapa); return true }
    if (c.etapa !== undefined) { j.et.add(c.etapa); return true }
    if (c.cine !== undefined) { if (c.cine == 'opening' && (j.m.dia() == 0 && j.m.hora() < 18000)) return 'tiempo'; j.ci.add(c.cine); return true }
    if (c.llega !== undefined) { j.en = c.llega; return true }
    if (c.despierta !== undefined) { if (j.en == 'lejos' || j.en == 'base propia') j.en = 'escuela'; H.despierta(j.ctx); return true }
    if (c.mata !== undefined) { H.cuenta(j.ctx, 'mata:' + c.mata + (c.en ? '@' + c.en : ''), 1); return true }
    if (c.evento !== undefined) { H.cuenta(j.ctx, 'evento:' + c.evento, 1); return true }
    espera = true
  }
  if (espera || !m) return 'tiempo'
  let clase, id
  if (m.entrega) { clase = m.a ? 'habla' : 'usa'; id = m.a || m.en } else { clase = m.usa ? 'usa' : 'habla'; id = m.usa || m.habla }
  const donde = clase == 'usa' ? (H.cumple(j.ctx, H.marcas[id].si) ? H.marcas[id].lugar : null) : sitio(j, id)
  if (!donde) return 'tiempo'
  j.en = donde; H.despierta(j.ctx)
  let r = H.usa(j.ctx, clase, id, false)
  if (r.tipo == 'pregunta') { j.reloj += 2000; const k = j.op(r.paso.id), tres = r.paso.elige.length > 2; for (let i = 0; tres && i < k; i++) { H.usa(j.ctx, clase, id, true); j.reloj += 2000 } r = H.usa(j.ctx, clase, id, !tres && k == 1) }
  j.reloj += 2000
  return r.tipo == 'paso' ? true : 'tiempo'
}
// juega hasta terminar. orden: función que ordena los pendientes. alPaso: lo que pasa en el medio
function juega(j, orden, alPaso, hasta) {
  let quieto = 0, n = 0
  while (quieto < 250 && n++ < 6000) {
    j.m.js.forEach(o => o.ciclo())
    if (alPaso) alPaso(j, n)
    const f = j.faltan(); if (!f.length || (hasta && hasta(j))) return true
    let l = orden(H.pendientes(j.ctx).slice()), algo = false
    for (const s of l) { if (H.hecho(j.ctx, s.id)) continue; if (hace(j, s) === true) { algo = true; break } }
    j.m.t += algo ? 400 : 3000; quieto = algo ? 0 : quieto + 1
  }
  j.faltan().forEach(id => mal(id, 'nunca se pudo hacer')); return false
}
const enOrden = l => l, alReves = l => l.reverse()
const azar = sem => { let x = sem * 7919 + 13; const r = () => (x = (x * 1103515245 + 12345) % 2147483648) / 2147483648; return { r, orden: l => l.map(s => [r(), s]).sort((a, b) => a[0] - b[0]).map(q => q[1]) } }
// Se reparte en procesos: cada uno corre las pruebas de su parte. --parte=i/n lo pone el propio script
const cp = require('child_process'), PARTES = 4, arg = process.argv.find(a => a.startsWith('--parte=')), parte = arg ? arg.slice(8).split('/').map(Number) : null
let nPrueba = 0
function prueba(nombre, f, peso) {
  if (!parte || nPrueba++ % parte[1] != parte[0]) return
  caso = nombre; malos = []
  try { f() } catch (e) { malos.push(String(e.stack || e)) }
  if (malos.length) fallas++
  else H.orden.forEach(id => { porPaso[id].ok++ })
  console.log((malos.length ? 'FALLA ' : 'OK    ') + nombre + (malos.length ? '\n        ' + malos.slice(0, 6).join('\n        ') + (malos.length > 6 ? '\n        y ' + (malos.length - 6) + ' más' : '') : ''))
}
const exige = (c, t) => { if (!c) malos.push(t) }
const vivo = (j, p) => H.cumple(j.ctx, { vivo: p })
const premioUnico = j => Object.keys(j.premios).forEach(k => { if (j.premios[k] > 1) malos.push(j.n + ' cobró dos veces ' + k) })

prueba('datos', () => H.revisa().forEach(e => malos.push(e)))
prueba('en orden, solo', () => { const j = new Mundo().entra('a'); juega(j, enOrden); premioUnico(j) })
prueba('al revés, solo', () => { const j = new Mundo().entra('a'); juega(j, alReves); premioUnico(j) })
for (let v = 0; v < 4; v++) prueba('10 órdenes al azar, tanda ' + (v + 1), () => { for (let i = v * 10; i < v * 10 + 10; i++) { const z = azar(i), j = new Mundo().entra('a', { elige: () => z.r() < 0.5 ? 0 : 1 }); juega(j, z.orden); premioUnico(j) } })
for (let va = 0; va < 2; va++) prueba('todas las decisiones, ' + (va ? 'yendo' : 'sin ir') + ' a la fila 5', () => {
  const ds = H.orden.filter(id => H.pasos[id].elige && /^a\d/.test(id))
  for (let i = 0; i < 1 << ds.length; i++) {
    const j = new Mundo().entra('a', { elige: id => (i >> ds.indexOf(id)) & 1 })
    juega(j, l => H.hecho(j.ctx, 'a8_fila5') && !j.hecho('a8_defiende') ? [] : l, q => { if (H.hecho(q.ctx, 'a8_fila5') && !q.hecho('a8_defiende')) q.en = va ? 'parada' : 'escuela'; else if (H.pendientes(q.ctx).some(s => s.id == 'a8_fila5')) q.en = va ? 'parada' : 'escuela' })
    exige(vivo(j, 'odell') == !!va, 'Odell ' + (va ? 'murió aunque fueron' : 'vive aunque no fueron') + ' (' + i + ')')
  }
})
prueba('dos en un grupo, por turnos', () => {
  const m = new Mundo(), a = m.entra('a', { grupo: 'G' }), b = m.entra('b', { grupo: 'G' }); let q = 0
  juega(a, l => { const s = l[q++ % Math.max(1, l.length)]; if (q % 2 && s) hace(b, s); return l })
  m.js.forEach(o => o.ciclo()); exige(!b.faltan().length, 'al compañero le faltan ' + b.faltan().slice(0, 4)); premioUnico(a); premioUnico(b)
  exige(JSON.stringify(Object.keys(a.premios).sort()) == JSON.stringify(Object.keys(b.premios).sort()), 'los dos no recibieron los mismos premios')
})
prueba('dos grupos en el mismo mundo', () => {
  const m = new Mundo(), a = m.entra('a', { elige: () => 0 }), b = m.entra('b', { elige: () => 1 })
  juega(a, enOrden); juega(b, enOrden); exige(H.dato(a.ctx, 'horno') == 'si' && H.dato(b.ctx, 'horno') == 'no', 'la decisión de uno pisó la del otro')
})
prueba('una decisión de tres salidas: se ofrecen de a una y vale la que se ve', () => {
  const s = H.pasos.a9_decide_sayre, llegan = {};
    [['lee', 0], ['carga', 1], ['juzga', 2], ['lee', 3]].forEach(([v, n]) => {
      const j = new Mundo().entra('a'); juega(j, enOrden, null, q => H.pendientes(q.ctx).some(o => o.id == s.id)); j.reloj += 5000; j.ctx.pregunta = ''
      let r = H.usa(j.ctx, 'habla', 'sayre', false); exige(r.tipo == 'pregunta' && r.va === 0, 'no preguntó: ' + r.tipo)
      for (let i = 0; i < n; i++) { j.reloj += 2000; r = H.usa(j.ctx, 'habla', 'sayre', true); exige(r.tipo == 'pregunta' && r.va == (i + 1) % 3, 'no pasó a la siguiente') }
      j.reloj += 2000; r = H.usa(j.ctx, 'habla', 'sayre', false); exige(r.tipo == 'paso' && H.dato(j.ctx, 'sayre') == v, 'quedó ' + H.dato(j.ctx, 'sayre') + ' y no ' + v)
    })
  // y la segunda noche llega gente distinta, con ayuda distinta
  ;['lee', 'carga', 'juzga'].forEach((v, k) => {
    const j = new Mundo().entra('a', { elige: id => id == s.id ? k : 0 }); juega(j, enOrden); const n = H.pasos.a10_noche_2, m = H.mundo(j.ctx)
    exige(H.dato(j.ctx, 'sayre') == v, v + ': quedó ' + H.dato(j.ctx, 'sayre')); m.d.muro = 'si'
    const quien = Object.keys(H.personas).filter(p => sitio(j, p) == 'muro').sort().join(' '), t = H.lineas(j.ctx, n, 'normal').join(' ')
    exige(!Object.values(llegan).some(x => x[0] == quien || x[1] == t), v + ': llegan los mismos que en otra salida: ' + quien); llegan[v] = [quien, t]; exige((n.da_segun[v] || []).length > 0, v + ': sin ayuda')
    m.d.muro = 'no'; exige(!Object.keys(H.personas).some(p => sitio(j, p) == 'muro'), v + ': siguen en el muro al terminar')
  })
  if (process.argv.includes('--detalle')) console.log(JSON.stringify(llegan, null, 1))
})
prueba('el que entra tarde a un grupo que va por la mitad', () => {
  const m = new Mundo(), a = m.entra('a', { grupo: 'G' }); juega(a, enOrden, null, j => H.hecho(j.ctx, 'a5_cierre'))
  const b = m.entra('b'); b.ciclo(); const antes = a.faltan().length; b.g = 'G'; b.ciclo(); exige(a.faltan().length == antes, 'el nuevo cambió el avance del grupo'); juega(a, enOrden)
  b.ciclo(); exige(!b.faltan().length, 'al nuevo le falta algo'); b.g = ''; b.ciclo(); exige(!b.faltan().length, 'al salir perdió lo que hicieron juntos'); premioUnico(b)
})
prueba('entra solo a un mundo donde otro ya terminó', () => { const m = new Mundo(), a = m.entra('a'); juega(a, enOrden); const b = m.entra('b'); juega(b, enOrden); premioUnico(b) })
prueba('entra y sale del grupo muchas veces', () => { const m = new Mundo(), a = m.entra('a', { grupo: 'G' }), b = m.entra('b'); let q = 0; juega(b, enOrden, () => { if (++q % 9 == 0) b.g = b.g ? '' : 'G' }); premioUnico(b) })
prueba('se desconecta o muere en cada paso', () => { const m = new Mundo(), j = m.entra('a'); juega(j, enOrden, (q, n) => { if (n % 2) q.reconecta(); q.en = 'lejos' }); premioUnico(j) })
prueba('el servidor se reinicia en cada paso', () => { const m = new Mundo(), j = m.entra('a'); juega(j, enOrden, () => m.reinicia()); premioUnico(j) })
prueba('mundo que ya existía: día 60 y libro avanzado', () => {
  const m = new Mundo(60), j = m.entra('a', { cine: ['opening'], etapas: ['cap0_ok', 'cap2_ok', 'cap3_ok', 'cap5_ok', 'cap7_ok', 'cap8_ok', 'torre_1', 'torre_3', 'airdrop_1', 'aviao'] })
  j.ciclo(); const l = j.dicho.length; exige(l <= 1, 'le caen ' + l + ' diálogos en el primer segundo'); juega(j, enOrden); premioUnico(j)
})
prueba('mundo que ya había terminado el final del libro', () => { const et = ['cap0_ok', 'cap2_ok', 'cap3_ok', 'cap5_ok', 'cap7_ok', 'cap8_ok', 'cap9_ok', 'cap10_ok', 'torre_3', 'airdrop_1', 'aviao', 'lab_coordenadas', 'lab_chegou', 'lab_arena', 'paciente_zero', 'amanhecer_1', 'amanhecer_2', 'amanhecer_ok']; const j = new Mundo(200).entra('a', { cine: ['opening'], etapas: et }); juega(j, enOrden) })
for (let v = 0; v < 8; v++) prueba('se va 30 días a construir después de cada paso, y vuelve, tanda ' + (v + 1), () => {
  const total = H.orden.length
  for (let k = v; k < total; k += 8) {
    const m = new Mundo(), j = m.entra('a'); juega(j, enOrden, null, q => H.orden.length - q.faltan().length >= k)
    if (H.hecho(j.ctx, 'a8_fila5') && !j.hecho('a8_defiende')) continue                // esa noche ya está en curso: tiene su propia prueba
    const quedan = H.pendientes(j.ctx).filter(s => s.elige || lista(s.cuando).some(manual)).map(s => s.id), odell = vivo(j, 'odell')
    j.en = 'base propia'; for (let d = 0; d < 30 * 8; d++) { m.t += 3000; j.ciclo() }
    exige(vivo(j, 'odell') == odell, 'tras ' + k + ' pasos, Odell murió mientras construía')
    quedan.forEach(id => { if (H.hecho(j.ctx, id) && !/^a1_june$/.test(id) && !(H.pasos[id].tarde && H.pasos[id].tarde.mundo)) malos.push('tras ' + k + ' pasos, venció ' + id) })
    juega(j, enOrden); if (malos.length > 8) return
  }
})
prueba('100 días sin tocar la historia, y empieza', () => { const m = new Mundo(), j = m.entra('a', { en: 'base propia' }); for (let d = 0; d < 800; d++) { m.t += 3000; j.ciclo() } exige(vivo(j, 'odell') && vivo(j, 'reese'), 'alguien murió sin que empezara la historia'); juega(j, enOrden) })

if (parte) { console.log('@' + JSON.stringify(porPaso)); process.exitCode = fallas ? 1 : 0 }
else {
  const salidas = [], junta = {}; let quedan = PARTES
  H.orden.forEach(id => { junta[id] = [] })
  for (let i = 0; i < PARTES; i++) cp.execFile(process.execPath, [__filename, '--parte=' + i + '/' + PARTES], { maxBuffer: 1 << 26 }, (e, out, err) => {
    if (err) console.error(err)
    const m = out.lastIndexOf('@{'); salidas[i] = m < 0 ? out + 'FALLA la parte ' + i + ' se cortó\n' : out.slice(0, m)
    if (m >= 0) { const q = JSON.parse(out.slice(m + 1)); for (const id in q) junta[id] = junta[id].concat(q[id].mal) }
    if (--quedan) return
    process.stdout.write(salidas.join(''))
    const malosP = H.orden.filter(id => junta[id].length), roto = /^FALLA/m.test(salidas.join(''))
    console.log('\n' + H.orden.length + ' pasos en ' + H.misiones.length + ' misiones: ' + (H.orden.length - malosP.length) + ' OK, ' + malosP.length + ' FALLA')
    if (detalle) H.orden.forEach(id => console.log((junta[id].length ? 'FALLA ' : 'OK    ') + id + (junta[id].length ? ': ' + junta[id].join('; ') : '')))
    process.exitCode = roto || malosP.length ? 1 : 0
  })
}
