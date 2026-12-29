import test from 'node:test'
import assert from 'node:assert/strict'
import { leeTextos, leeDatos, llaves, segun, CONDICION, COLUMNAS, LLAVE, ENLACE, IDIOMAS, PAGINAS } from '../textos.mjs'
import { TABLAS } from '../tablas.mjs'
import { ALIAS } from '../paginas.mjs'

const T = leeTextos({ crudo: true }); const D = leeDatos(); const filas = Object.entries(T).flatMap(([p, l]) => l.map(x => ({ ...x, p, donde: `${p}.csv:${x._linea} ${x.clave}` }))); const pag = filas.filter(l => l.p !== '_interfaz')
const mal = (l, f) => assert.deepEqual(l.filter(f).map(x => x.donde), [])
const TIPOS = /^(titulo|bajada|h2|h3|p|lista|paso|aviso|consejo|pregunta|respuesta|tapado|fin_tapado|img:.+|datos:.+|punto:[\d.]+,[\d.]+|ui|tabla)$/
const RAMAS = ['arte-edificios', 'arte-mapa', 'arte-mobs', 'arte-mods', 'arte-objetos', 'lore-historia', 'cinematicas-3d', 'progresion-equipo']
const sinTexto = l => l.tipo === 'fin_tapado' || l.tipo.startsWith('datos:')

test('cada archivo es una página conocida', () => assert.deepEqual(Object.keys(T).filter(p => p !== '_interfaz' && !PAGINAS.some(x => x.id === p)), []))
test('columnas completas', () => mal(filas, l => l._celdas !== COLUMNAS.length || Object.keys(l).length !== COLUMNAS.length + 4))
test('claves únicas y con el nombre de su página', () => { const v = new Set(); mal(filas, l => v.has(l.clave) || !v.add(l.clave)); mal(pag, l => !l.clave.startsWith(`wiki.${l.p}.`)) })
test('tipos, tablas y estados que existen', () => {
  mal(filas, l => !TIPOS.test(l.tipo)); mal(filas, l => { const t = ALIAS[l.tipo] ?? l.tipo; return t.startsWith('datos:') && !TABLAS[t.slice(6)] }); mal(filas, l => l.estado && !(l.estado.startsWith('propuesta:') && RAMAS.includes(l.estado.slice(10))) && !l.estado.split(' ').every(c => CONDICION.exec(c)?.[2] in D.hechos.hechos))
})
test('sin traducir: los tres idiomas llenos', () => { for (const i of IDIOMAS) mal(filas, l => !sinTexto(l) && !l[i].trim()) })
test('mismas llaves y mismos enlaces en los tres idiomas', () => {
  const k = (s, r) => [...s.matchAll(r)].map(m => m[2] ?? m[1]).sort().join('|')
  for (const i of ['es_es', 'pt_br']) { mal(pag, l => k(l.en_us, LLAVE) !== k(l[i], LLAVE)); mal(pag, l => k(l.en_us, ENLACE) !== k(l[i], ENLACE)) }
})
test('toda llave existe', () => { const av = []; for (const l of filas) for (const i of IDIOMAS) llaves(l[i], i, D, (t, x) => t === 'llave' && av.push(l.donde + ' ' + x)); assert.deepEqual(av, []) })
test('ninguna cifra suelta: todo número sale del pack', () => { for (const i of IDIOMAS) mal(pag, l => !/cifra-ok/.test(l.nota) && /\d/.test(l[i].replace(LLAVE, '').replace(ENLACE, '$1').replace(/NG\+|AE2|3D/g, ''))) })
test('negritas cerradas', () => { for (const i of IDIOMAS) mal(filas, l => l[i].split('**').length % 2 === 0) })
test('cada página empieza por título y bajada', () => assert.deepEqual(Object.entries(T).filter(([p, l]) => p !== '_interfaz' && (l[0].tipo !== 'titulo' || l[1].tipo !== 'bajada')).map(x => x[0]), []))
test('textos con condición: sale el que corresponde al pack, y un hecho que no existe es un error', () => {
  const l = (clave, estado) => ({ clave, estado }); const v = segun([l('a', ''), l('b', 'si:x'), l('c', 'no:x'), l('d', 'si:x no:y'), l('e', 'propuesta:arte-mapa')], { x: true, y: true })
  assert.deepEqual(v.map(r => r.clave + r.estado), ['a', 'b', 'epropuesta:arte-mapa']); assert.throws(() => segun([l('a', 'si:nada')], {}), /nada/)
})
test('datos pedidos con {?...}: se listan, no fallan', t => { const p = pag.filter(l => l.en_us.includes('{?')); p.forEach(l => t.diagnostic(l.donde)); t.diagnostic(`${p.length} pendientes`) })
