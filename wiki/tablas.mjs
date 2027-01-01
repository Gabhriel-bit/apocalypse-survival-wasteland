// Bloques generados con datos del pack. Cada uno recibe { d: datos, i: idioma, u: textos de interfaz, pag, url } y
// devuelve { html, busca: [textos para el buscador], fuentes }.
import { esc } from './textos.mjs'
import { formatea, teclaTexto } from './extraer/valores.mjs'

// Cabeza dibujada para una criatura nueva que todavía no tiene foto. El arte de mods de licencia cerrada no se muestra en un repositorio público; el del mod propio, sí.
const SIN_FOTO = '<span class="sinfoto" aria-hidden="true"><svg viewBox="0 0 8 8" shape-rendering="crispEdges"><path d="M0 0h8v8H0z"/><path class="ojo" d="M1 3h2v1H1zM5 3h2v1H5zM3 5h2v2H3z"/></svg></span>'
export const f = (valor, formato, i) => formatea({ valor, formato }, i)
const pct = (x, i) => f(x > 0 && x < 0.0995 ? Math.round(x * 1000) / 1000 : Math.round(x * 100) / 100, 'pct', i)
const mas = (x, formato, i) => x === 0 ? '0' : '+' + f(x, formato, i)
export const rango = ([a, b], i) => a === b ? f(a, 'n', i) : f(a, 'n', i) + '–' + f(b, 'n', i)
const pon = (t, ...a) => a.reduce((s, x, n) => s.replace(`%${n + 1}$s`, x).replace('%s', x), t)
export const nombre = (d, i, id, clase = 'items') => d.nombres[clase][id]?.[i] ?? id

// Día y lugar de una criatura, igual en la ficha y en la lista.
const apareceDesde = (m, d, i, u) => (m.desde_dia ? `${u('t.desde_dia')} ${f(m.desde_dia, 'n', i)}` : u('t.primer_dia')) + (m.cualquier_dia ? ', ' + pon(u('t.suceso_' + m.cualquier_dia), esc(nombre(d, i, 'rottencreatures:immortal', 'mobs'))) : '')
const lugaresDe = (m, i, u) => { const t = junta((m.lugares.join() === 'todos,edificios' ? ['todos_edificios'] : m.lugares).map(l => u('t.lugar_' + l)), i); return t[0].toUpperCase() + t.slice(1) }
const junta = (l, i) => new Intl.ListFormat(i.replace('_', '-'), { type: 'conjunction' }).format(l)

export function tabla (titulo, cab, filas, { num = [], ids, filtra } = {}) {
  const c = n => num.includes(n) ? ' class="n"' : ''
  return `<div class="tabla"${filtra ? ` data-filtra="${filtra}"` : ''} role="region" tabindex="0" aria-label="${esc(titulo || cab.join(', '))}"><table>${titulo ? `<caption>${titulo}</caption>` : ''}<thead><tr>${cab.map((x, n) => `<th scope="col"${c(n)}>${x}</th>`).join('')}</tr></thead><tbody>` +
    filas.map((l, y) => `<tr${ids?.[y] ? ` id="${ids[y]}"` : ''}>${l.map((x, n) => n ? `<td${c(n)}>${x}</td>` : `<th scope="row"${c(n)}>${x}</th>`).join('')}</tr>`).join('') + '</tbody></table></div>'
}

/** Junta las tiradas de una tabla de Minecraft: chance de que salga al menos uno y cantidad posible, sin encantamientos. */
export function resumeSuelta (tiradas) {
  const r = {}
  for (const t of tiradas ?? []) {
    for (const e of t.filas) {
      const id = e.id ?? e.item; if (!id) continue
      let p = e.prob; const cs = [...t.condiciones, ...(e.condiciones ?? [])]
      cs.forEach(c => { if (c.chance) p *= c.chance })
      const [a, b] = t.tiradas; let no = 0; for (let n = a; n <= b; n++) no += (1 - p) ** n; no /= (b - a + 1)
      const cero = e.n[0] === 0 ? 1 / (e.n[1] + 1) : 0 // "de 0 a N": el 0 también cuenta como nada
      const x = r[id] ??= { no: 1, n: [Infinity, 0], jugador: true }
      x.no *= 1 - (1 - no) * (1 - cero); x.n = [Math.min(x.n[0], Math.max(1, e.n[0])), x.n[1] + e.n[1] * b]; x.jugador &&= cs.some(c => c.por_jugador)
    }
  }
  return Object.entries(r).map(([id, x]) => ({ id, chance: 1 - x.no, n: x.n, jugador: x.jugador })).sort((a, b) => b.chance - a.chance)
}

export const TABLAS = {
  horda_por_dia ({ d, i, u, titulo }) {
    const dias = d.horda.dias.filter(x => [7, 14, 21, 28, 42, 70, 98, 140, 196, 294].includes(x.dia) || x.dia === d.horda.tope.dia)
    return { html: tabla(titulo, [u('t.dia'), u('t.por_oleada'), u('t.total')], dias.map(x => [f(x.dia, 'n', i), f(x.por_oleada, 'n', i), f(x.total, 'n', i)]), { num: [0, 1, 2] }), fuentes: d.horda.fuentes }
  },
  dificultad_por_dia ({ d, i, u, titulo }) {
    const dias = d.dificultad.dias.filter(x => [0, 10, 30, 60, 100, 150, 200, 300, 400].includes(x.dia))
    return { html: tabla(titulo, [u('t.dia'), u('t.vida'), u('t.dano'), u('t.armadura'), u('t.elite')], dias.map(x => [f(x.dia, 'n', i), mas(x.vida, 'pct', i), mas(x.dano, 'pct', i), mas(x.armadura, 'n', i), pct(x.elite, i)]), { num: [0, 1, 2, 3, 4] }), fuentes: d.dificultad.fuentes }
  },
  ficha_mob ({ d, i, u, pag, img, hayFoto }) {
    const m = d.criaturas.mobs[pag.mob]; const filas = []
    filas.push([u('t.aparece'), apareceDesde(m, d, i, u)], [u('t.aparece_en'), lugaresDe(m, i, u)])
    const b = d.juego?.mobs[pag.mob]
    if (b?.vida) filas.push([u('t.vida_base'), f(b.vida, 'n', i)]); if (b?.dano) filas.push([u('t.dano_base'), f(b.dano, 'n', i)]); if (b?.armadura) filas.push([u('t.armadura_base'), f(b.armadura, 'n', i)])
    filas.push([u('t.contagia'), m.contagio ? pon(u('t.contagia_golpe'), pct(m.contagio, i)) : u('t.no_contagia')])
    filas.push([u('t.en_horda'), m.horda_dia === null ? u('t.no_horda') : m.horda_solo_mar ? pon(u('t.horda_mar'), f(m.horda_dia, 'n', i)) : `${u('t.desde_dia')} ${f(m.horda_dia, 'n', i)}`])
    if (m.noche.length) filas.push([u('t.noche'), pon(u('t.noche_desde'), junta(m.noche.map(x => f(x, 'n', i)), i))])
    const foto = !hayFoto(`mob/${pag.mob.replace(':', '_')}.jpg`) ? '' : img(`mob/${pag.mob.replace(':', '_')}.jpg`, nombre(d, i, pag.mob, 'mobs'))
    return { html: `<aside class="ficha">${foto}<dl>${filas.map(([a, b]) => `<div><dt>${a}</dt><dd>${b}</dd></div>`).join('')}</dl></aside>`, fuentes: [...d.criaturas.fuentes, ...(b ? d.juego.fuentes : [])] }
  },
  mob_base ({ d, i, u, pag, titulo }) {
    const b = d.juego?.mobs[pag.mob]; if (!b) return { html: '', fuentes: [] }
    return { html: tabla(titulo, [u('t.vida_base'), u('t.dano_base'), u('t.armadura_base')], [[f(b.vida, 'n', i), f(b.dano, 'n', i), f(b.armadura, 'n', i)]], { num: [0, 1, 2] }), fuentes: d.juego.fuentes }
  },
  mob_en_horda ({ d, i, u, pag, titulo }) {
    const h = d.criaturas.mobs[pag.mob].horda
    if (!h.length) return { html: '', fuentes: [] }
    return { html: tabla(titulo, [u('t.desde_dia'), u('t.parte_horda')], h.map(x => [f(Math.max(x.desde, d.horda.cada_dias), 'n', i), `<span class="barra" style="--p:${Math.round(x.parte * 100)}%"></span>${pct(x.parte, i)}`]), { num: [0] }), fuentes: d.horda.fuentes }
  },
  mob_botin ({ d, i, u, pag, titulo }) {
    const m = d.criaturas.mobs[pag.mob]; const s = resumeSuelta(m.suelta ?? d.sueltan.mobs[pag.mob]); const bm = d.botin.por_matar
    const filas = s.map(x => [nombre(d, i, x.id), pct(x.chance, i), rango(x.n, i), x.jugador ? u('t.si_lo_matas') : u('t.siempre')])
    if (m.nucleo) filas.push([nombre(d, i, 'kubejs:nucleo_mutante'), pct(m.nucleo.chance, i), f(m.nucleo.n, 'n', i), `${u('t.si_lo_matas')}${m.nucleo.solo_noche_de_horda ? '. ' + u('t.noche_horda') : ''}`])
    if (m.muestra) filas.push([nombre(d, i, m.muestra.item), pct(m.muestra.chance, i), '1', `${u('t.si_lo_matas')} + ${nombre(d, i, 'kubejs:kit_coleta')}`])
    for (const [t, c] of bm.clases[m.clase_botin]) { const ns = bm.materiales[t].map(x => [x[1], x[2]]); filas.push([pon(u('t.material_t'), t), pct(c, i), rango([Math.min(...ns.map(x => x[0])), Math.max(...ns.map(x => x[1]))], i), `${u('t.si_lo_matas')}. ${pon(u('t.crece_con_dia'), pct(c * (1 + bm.extra_por_dia), i), f(bm.dia_maximo, 'n', i))}`]) }
    return { html: tabla(titulo, [u('t.objeto'), u('t.chance'), u('t.cantidad'), u('t.cuando')], filas, { num: [1, 2] }), fuentes: [...(m.suelta ? ['pack/kubejs/data/minecraft/loot_tables/entities'] : d.sueltan.fuentes), ...d.botin.fuentes.slice(1)] }
  },
  misiones_dia_cero ({ d, i, u, titulo }) {
    const c = d.misiones.capitulos[0]
    const cosa = t => t.item ? `${t.n > 1 ? f(t.n, 'n', i) + '\u00a0×\u00a0' : ''}${nombre(d, i, t.item)}` : t.titulo?.[i] ?? u('t.aceptar')
    const premio = r => r.item ? cosa(r) : r.xp ? pon(u('t.experiencia'), f(r.xp, 'n', i)) : r.tipo === 'random' ? u('t.al_azar') : null
    return { html: tabla(titulo, [u('t.mision'), u('t.pide'), u('t.premio')], c.misiones.map(m => [esc(m.titulo[i]) + (m.opcional ? ` <small>(${u('t.opcional')})</small>` : ''), m.tareas.map(cosa).map(esc).join(', '), m.premios.map(premio).filter(Boolean).map(esc).join(', ')])), fuentes: d.misiones.fuentes }
  }
}

// ---------------------------------------------------------------- nombres dentro de las tablas
export const idFila = id => id.replace(/[^a-z0-9]+/g, '-')
const GENERICOS = { 'tacz:ammo': 't.municion_suelta', 'tacz:ammo_box': 't.caja_municion', 'tacz:modern_kinetic_gun': 't.cualquier_arma' }
const cosa = (d, i, u, x) => { // un ingrediente o resultado de receta
  const id = x.id ?? x.item; let n
  if (x.alguno) { const c = { ...x, alguno: null }; return (x.n > 1 ? f(x.n, 'n', i) + '\u00a0×\u00a0' : '') + [...new Set(x.alguno.map(y => cosa(d, i, u, { ...c, ...y, n: 1 })))].join(` ${u('t.o')} `) }
  if (x.misma) n = u('t.misma_arma')
  else if (id) n = d.nombres.items[id]?.[i] ?? (GENERICOS[id] ? u(GENERICOS[id]) : id)
  else if (x.tag) { const r = d.nombres.etiquetas[x.tag]; n = r ? nombre(d, i, r) : x.tag.split(/[:/]/).slice(1).reverse().join(' ').replaceAll('_', ' ') } else if (x.gas) n = d.nombres.quimicos[x.gas]?.[i] ?? x.gas
  else if (x.fluido) n = d.nombres.fluidos[x.fluido.replace('#', '')][i]
  const c = x.gas || x.fluido ? f(x.n, 'n', i) + ' mB ' : x.n > 1 ? f(x.n, 'n', i) + '\u00a0×\u00a0' : ''
  return c + esc(n)
}
const ESTACION = {
  mesa: 'minecraft:crafting_table', mesa_sin_forma: 'minecraft:crafting_table', 'mekanism:mek_data': 'minecraft:crafting_table', 'create:mixing': 'create:mechanical_mixer', 'create:crushing': 'create:crushing_wheel',
  'create:splashing': 'create:encased_fan', 'create:compacting': 'create:mechanical_press', 'create:mechanical_crafting': 'create:mechanical_crafter', 'tacz:gun_smith_table_crafting': 'tacz:gun_smith_table',
  'mekanism:metallurgic_infusing': 'mekanism:metallurgic_infuser', 'mekanism:injecting': 'mekanism:chemical_injection_chamber', 'mekanism:reaction': 'mekanism:pressurized_reaction_chamber',
  'minecraft:smelting': 'minecraft:furnace', 'minecraft:campfire_cooking': 'minecraft:campfire', 'create:milling': 'create:millstone', 'mekanism:crushing': 'mekanism:crusher',
  'immersiveengineering:coke_oven': 'immersiveengineering:coke_oven', 'immersiveengineering:squeezer': 'immersiveengineering:squeezer', 'immersiveengineering:fermenter': 'immersiveengineering:fermenter',
  'mekanism:combining': 'mekanism:combiner', 'mekanism:compressing': 'mekanism:osmium_compressor', 'kubejs:ammo_matrix': 'kubejs:ammo_matrix', 'create:item_application': null
}
const GRUPO_RECETA = {
  'tiers_armas.js': 'armas', 'receitas.js': 'armas', 'ammo_matrix_maquina.js': 'municion', 'ammo_matrix_receitas.js': 'municion', 'ammo_refill.js': 'municion', 'ammo_box_receita.js': 'municion', 'polvora.js': 'municion',
  'lrtactical/recipes/throwable/m67.json': 'armas', 'lrtactical/recipes/throwable/rgn.json': 'armas',
  'projetos.js': 'planos', 'veiculos.js': 'vehiculos', 'torre_monitoramento.js': 'torre', 'lazaro_receitas.js': 'lazaro', 'iron_furnaces.js': 'hornos', 'cobblegen.js': 'piedra', 'carne_podre.js': 'carne',
  'defensa.js': 'defensa', 'drone_recon.js': 'defensa', 'securitycraft_receitas.js': 'defensa', 'drone_wither.js': 'defensa'
}
export function ingredientes (r) { // junta los repetidos; en las recetas con forma cuenta cada letra del dibujo
  const l = []
  if (r.patron) for (const c of r.patron.join('').replaceAll(' ', '')) l.push(r.clave[c]); else l.push(...r.entra)
  const m = new Map()
  for (const x of l.filter(Boolean)) { const k = JSON.stringify({ ...x, n: 0 }); m.has(k) ? m.get(k).n += x.n ?? 1 : m.set(k, { ...x, n: x.n ?? 1 }) }
  return [...m.values()]
}
/** Una receta como fila: qué sale, dónde se hace y qué lleva. */
function filaReceta (d, i, u, r) {
  const vuelve = new Set((r.vuelve ?? []).map(x => x.item)); const e = ESTACION[r.tipo]; const chance = x => x.chance ? ` <small>(${pct(x.chance, i)})</small>` : ''
  return [[r.sale, ...(r.sale_extra ?? [])].map(x => cosa(d, i, u, x) + chance(x)).join('<br>'), (e ? esc(nombre(d, i, e)) : u('t.mano')) + (r.calor ? ` <small>(${u('t.calor.' + r.calor)})</small>` : ''), ingredientes(r).map(x => cosa(d, i, u, x) + (vuelve.has(x.item) ? ` <small>(${u('t.no_se_gasta')})</small>` : '')).join(', ')]
}
const bonos = (l, i, u) => l.map(b => pon(u('t.b.' + b.que + (b.que === 'max_health' && b.valor === 1 ? '_uno' : '')), f(b.valor, b.formato, i)))
const cuando = (cs, i, u) => (cs ?? []).map(c => c.alguna ? c.alguna.map(x => cuando([x], i, u)).join(` ${u('t.o')} `) : c.desde_dia ? pon(u('t.desde_dia_n'), f(c.desde_dia, 'n', i)) : c.capitulo ? pon(u('t.tras_capitulo'), c.capitulo) : null).filter(Boolean).join(', ')

Object.assign(TABLAS, {
  bebidas ({ d, i, u, titulo }) {
    const filas = []
    for (const [id, vs] of Object.entries({ ...d.agua.bebidas, ...Object.fromEntries(d.supervivencia.agua_raciones.map(r => [r.item, [r]])) })) {
      const n = nombre(d, i, id)
      const v = id === 'minecraft:potion' ? vs.filter(x => x.si?.Potion === 'minecraft:water') : vs
      for (const x of v) {
        const pureza = x.si?.['legendarysurvivaloverhaul:HydrationPurity']; const extra = id === 'minecraft:potion' ? u('t.sin_tratar') : pureza === 'normal' ? u('t.sin_tratar') : pureza ? u('t.purificada') : ''
        const nom = id === 'minecraft:potion' ? d.nombres.agua_botella[i] : n; const e = x.efectos?.[0]
        filas.push({ agua: x.agua, l: [esc(nom) + (extra ? ` <small>(${extra})</small>` : ''), f(x.agua, 'n', i), f(x.saturacion, 'n', i), e ? pon(u('t.mas_sed'), pct(e.chance, i)) : u('t.sin_riesgo')] })
      }
    }
    return { html: tabla(titulo, [u('t.bebida'), u('t.agua'), u('t.saturacion'), u('t.efecto')], filas.sort((a, b) => b.agua - a.agua).map(x => x.l), { num: [1, 2] }), fuentes: [...d.agua.fuentes, d.supervivencia.fuentes[1]] }
  },
  ruidos ({ d, i, u, titulo }) {
    const r = d.supervivencia.ruido; const v = { ...r, corriendo: r.pasos * r.corriendo, agachado: r.pasos * r.agachado }; delete v.voz // el pack no trae chat de voz
    return { html: tabla(titulo, [u('t.ruido'), u('t.se_oye')], Object.entries(v).sort((a, b) => b[1] - a[1]).map(([k, n]) => [u('t.r.' + k), f(n, 'n', i)]), { num: [1] }), fuentes: [d.supervivencia.fuentes[2]] }
  },
  contagio ({ d, i, u, titulo }) {
    return { html: tabla(titulo, [u('t.criatura'), u('t.contagia')], [...d.infeccion.contagian].sort((a, b) => b.chance - a.chance).map(c => [esc(nombre(d, i, c.mob, 'mobs')), pct(c.chance, i)]), { num: [1] }), fuentes: d.infeccion.fuentes.slice(0, 2) }
  },
  proteccion_infeccion ({ d, i, u, titulo }) {
    const l = d.infeccion.protege.filter(p => !/horse_armor/.test(p.item)).sort((a, b) => b.proteccion - a.proteccion)
    return { html: tabla(titulo, [u('t.pieza'), u('t.proteccion')], l.map(p => [esc(nombre(d, i, p.item)), pct(p.proteccion, i)]), { num: [1] }), fuentes: [d.infeccion.fuentes[1]] }
  },
  medicinas ({ d, i, u, titulo }) {
    return { html: tabla(titulo, [u('t.medicina'), u('t.partes'), u('t.vida_cura'), u('t.en_segundos')], Object.entries(d.agua.curas).map(([id, c]) => [esc(nombre(d, i, id)), c.healing_charges ? pon(u('t.hasta_n'), c.healing_charges) : u('t.todas'), f(c.healing_value, 'n', i), f(c.healing_time / 20, 'n', i)]), { num: [2, 3] }), fuentes: d.agua.fuentes }
  },
  mezcla_horda ({ d, i, u, titulo }) {
    const e = d.horda.mezcla; const mobs = [...new Set(e.flatMap(x => x.mobs.map(m => m.mob)))]
    return { html: tabla(titulo, [u('t.criatura'), ...e.map(x => pon(u('t.dia_n'), f(Math.max(x.desde, d.horda.cada_dias), 'n', i)))], mobs.map(m => [esc(nombre(d, i, m, 'mobs')), ...e.map(x => { const p = x.mobs.find(y => y.mob === m); return p ? pct(p.parte, i) : '–' })]), { num: e.map((_, n) => n + 1) }), fuentes: d.horda.fuentes }
  },
  elites_por_dia ({ d, i, u, titulo }) {
    return { html: tabla(titulo, [u('t.dia'), u('t.elite'), ...[1, 2, 3, 4, 5].map(n => pon(u('t.nivel_elite'), n))], d.dificultad.elites.map(e => [f(e.dia, 'n', i), pct(e.chance, i), ...e.niveles.map(n => n ? pct(n, i) : '–')]), { num: [0, 1, 2, 3, 4, 5, 6] }), fuentes: d.dificultad.fuentes.slice(0, 1) }
  },
  zonas ({ d, i, u, titulo }) {
    const s = x => x === 1 ? '0' : (x > 1 ? '+' : '−') + pct(Math.abs(x - 1), i)
    return { html: tabla(titulo, [u('t.zona'), u('t.vida_zona'), u('t.dano_zona'), u('t.elite_zona')], d.dificultad.zonas.map(z => [z.hasta ? rango([z.desde, z.hasta], i) : pon(u('t.o_mas'), f(z.desde, 'n', i)), s(z.vida), s(z.dano), z.elite ? '+' + pct(z.elite, i) : '0']), { num: [1, 2, 3] }), fuentes: d.dificultad.fuentes }
  },
  criaturas ({ d, i, u, img, hayFoto, enlaceMob }) {
    const l = Object.entries(d.criaturas.mobs).sort((a, b) => a[1].desde_dia - b[1].desde_dia || !!b[1].horda_dia - !!a[1].horda_dia)
    const li = l.map(([id, m]) => {
      const n = nombre(d, i, id, 'mobs'); const h = enlaceMob(id)
      const a = `mob/${id.replace(':', '_')}.jpg`
      return `<li>${hayFoto(a) ? img(a, '', ' loading="lazy"') : SIN_FOTO}<div>${h ? `<a href="${h}">${esc(n)}</a>` : `<b>${esc(n)}</b>`}<span>${apareceDesde(m, d, i, u)}</span><span>${lugaresDe(m, i, u)}</span><span>${u('t.contagia')}: ${m.contagio ? pct(m.contagio, i) : u('t.no_contagia')}</span></div></li>`
    })
    return { html: `<ul class="criaturas">${li.join('')}</ul>`, fuentes: d.criaturas.fuentes }
  },
  minijefes ({ d, i, u, titulo }) {
    return { html: tabla(titulo, [u('t.minijefe'), u('t.chance'), u('t.de_que')], d.jefes.minijefes.map(m => [esc(m.nombre[i]), pct(m.chance, i), m.mobs.map(x => esc(nombre(d, i, x, 'mobs'))).join(', ')]), { num: [1] }), fuentes: [d.jefes.fuentes[2]], busca: d.jefes.minijefes.map(m => ({ t: m.nombre[i], x: m.mobs.map(x => nombre(d, i, x, 'mobs')).join(', ') })) }
  },
  botin_por_lugar ({ d, i, u, titulo }) {
    const b = d.botin; const usados = new Set(); const busca = []
    const lugar = Object.keys(b.usa).map(k => ({ k, n: u('t.l.' + k) })).sort((x, y) => x.n.localeCompare(y.n, i.slice(0, 2)))
    let h = titulo ? `<p>${titulo}</p>` : ''
    for (const { k, n } of lugar) {
      const c = Object.entries(b.chances[k]); c.forEach(([g]) => usados.add(g)); busca.push({ t: n, id: 'lugar-' + k, x: c.map(([g]) => u('t.g.' + g)).join(', ') })
      h += `<h3 id="lugar-${k}">${n}</h3>` + tabla('', [u('t.grupo'), u('t.chance_cofre')], c.map(([g, p]) => [`<a href="#grupo-${g.replaceAll('_', '-')}">${u('t.g.' + g)}</a>`, pct(p, i)]), { num: [1] })
    }
    const filas = [...usados].sort((x, y) => u('t.g.' + x).localeCompare(u('t.g.' + y), i.slice(0, 2))).map(g => {
      const v = new Map(); for (const x of b.grupos[g].flatMap(p => p.filas)) if (!x.vacio) v.set(cosa(d, i, u, { ...x, n: 1 }), cuando(x.condiciones, i, u))
      busca.push({ t: u('t.g.' + g), id: 'grupo-' + g.replaceAll('_', '-'), x: [...v.keys()].join(', ') })
      return { g, l: [u('t.g.' + g), [...v].map(([n, c]) => n + (c ? ` <small>(${c})</small>` : '')).join(', ')] }
    })
    h += tabla(u('t.adentro'), [u('t.grupo'), u('t.adentro')], filas.map(x => x.l), { ids: filas.map(x => 'grupo-' + x.g.replaceAll('_', '-')), filtra: u('ui.filtra') })
    return { html: h, busca, fuentes: b.fuentes.slice(0, 1) }
  },
  armas_por_nivel ({ d, i, u }) {
    const busca = []; const l = Object.entries(d.armas.armas)
    const h = [1, 2, 3, 4].map(n => {
      const a = l.filter(x => x[1].nivel === n).sort((x, y) => nombre(d, i, x[0]).localeCompare(nombre(d, i, y[0])))
      a.forEach(([id, x]) => busca.push({ t: nombre(d, i, id), id: idFila(id), x: `${pon(u('t.nivel_elite'), n)}. ${d.nombres.clases_arma[x.clase][i]}. ${nombre(d, i, x.municion)}` }))
      return `<h3 id="nivel-${n}">${pon(u('t.nivel_n'), n)}</h3>` + tabla('', [u('t.arma'), u('t.clase'), u('t.municion'), u('t.dano_arma'), u('t.cabeza'), u('t.cargador'), u('t.por_minuto')],
        a.map(([id, x]) => [esc(nombre(d, i, id)), esc(d.nombres.clases_arma[x.clase][i]), esc(nombre(d, i, x.municion)), x.perdigones > 1 ? `${x.perdigones} × ${f(x.dano / x.perdigones, 'n', i)}` : f(x.dano, 'n', i), '× ' + f(x.cabeza, 'n', i), x.cargador === 'inventario' ? u('t.del_inventario') : f(x.cargador, 'n', i), f(x.por_minuto, 'n', i)]), { num: [3, 4, 5, 6], ids: a.map(x => idFila(x[0])), filtra: u('ui.filtra') })
    })
    return { html: h.join(''), busca, fuentes: d.armas.fuentes }
  },
  municion ({ d, i, u, titulo }) {
    const m = {}; for (const [id, a] of Object.entries(d.armas.armas)) { (m[a.municion] ??= { a: [], n: 9 }).a.push(nombre(d, i, id)); m[a.municion].n = Math.min(m[a.municion].n, a.nivel ?? 9) }
    const l = Object.entries(m).sort((a, b) => a[1].n - b[1].n || b[1].a.length - a[1].a.length)
    return { html: tabla(titulo, [u('t.municion'), u('t.desde_nivel'), u('t.la_usan')], l.map(([id, x]) => [esc(nombre(d, i, id)), x.n, esc(x.a.sort().join(', '))]), { num: [1], ids: l.map(x => 'municion-' + idFila(x[0])) }), busca: l.map(([id, x]) => ({ t: nombre(d, i, id), id: 'municion-' + idFila(id), x: x.a.join(', ') })), fuentes: d.armas.fuentes }
  },
  niveles_mundo ({ d, i, u, titulo }) {
    const l = d.dificultad.niveles_mundo.filter(n => n.desde_dia !== null)
    return { html: tabla(titulo, [u('t.nivel_mundo'), u('t.solo'), u('t.con_capitulo'), u('t.suerte')], l.map(n => [`${n.nivel} · ${esc(n.nombre)}`, pon(u('t.dia_n'), f(n.desde_dia, 'n', i)), n.por_capitulo ? pon(u('t.cap_n'), n.por_capitulo) : '–', n.suerte ? '+' + n.suerte : '0']), { num: [3] }), fuentes: [d.dificultad.fuentes[1]] }
  },
  piso_por_capitulo ({ d, i, u, titulo }) {
    return { html: tabla(titulo, [u('t.con_capitulo'), u('t.como_minimo')], d.dificultad.piso_por_capitulo.map(p => [pon(u('t.cap_n'), p.capitulo), pon(u('t.dia_n'), f(p.dia, 'n', i)).toLowerCase()])), fuentes: [d.dificultad.fuentes[0]] }
  },
  capitulos ({ d, i, u, titulo }) {
    return { html: tabla(titulo, [u('t.capitulo'), u('t.misiones'), u('t.de_que_trata')], d.misiones.capitulos.map(c => [esc(c.titulo[i]), c.misiones.length, esc(c.subtitulo[i])]), { num: [1] }), fuentes: d.misiones.fuentes }
  },
  motores ({ d, i, u, titulo }) {
    return { html: tabla(titulo, [u('t.motor'), u('t.velocidad'), u('t.aceleracion'), u('t.eficiencia')], d.vehiculos.motores.map(m => [esc(nombre(d, i, m.item)), f(m.velocidad, 'n', i), new Intl.NumberFormat(i.replace('_', '-'), { maximumFractionDigits: 3 }).format(m.aceleracion), pct(m.eficiencia, i)]), { num: [1, 2, 3] }), fuentes: [d.vehiculos.fuentes[0]] }
  },
  combustibles ({ d, i, u, titulo }) {
    const v = d.vehiculos; const n = id => d.nombres.items[id + '_bucket']?.[i] ?? id.split(':')[1].replaceAll('_', ' ')
    return { html: tabla(titulo, [u('t.combustible'), u('t.para'), u('t.eficiencia')], [...Object.entries(v.combustible_auto).map(([id, x]) => [esc(n(id)), u('t.auto'), pct(x.efficiency / 100, i)]), ...Object.entries(v.combustible_avion).map(([id, t]) => [esc(nombre(d, i, id)), u('t.avion'), pon(u('t.dura'), f(t / 1200, 'n', i))])]), fuentes: v.fuentes.slice(1, 3) }
  },
  teclas ({ d, i, u, titulo }) {
    const l = Object.entries(d.teclas.teclas).filter(([k, x]) => d.nombres.teclas[k] && !x.tecla.endsWith('unknown'))
    return { html: tabla(titulo, [u('t.accion'), u('t.tecla')], l.map(([k, x]) => [esc(d.nombres.teclas[k][i]), `<kbd>${esc(teclaTexto(x))}</kbd>`])), fuentes: d.teclas.fuentes }
  },
  mods ({ d, i, u, pag, titulo }) {
    const L = pag.id === 'servidor' // solo ahí importa dónde va cada mod
    const v = x => /^(not specified|insert license here|)$/i.test(x ?? '') ? `<em>${u('t.no_dice')}</em>` : esc(x)
    return { html: tabla(titulo, [u('t.mod'), u('t.version'), ...(L ? [u('t.lado')] : []), u('t.licencia'), u('t.autores')], d.mods.mods.map(m => [esc(m.nombre), v(m.version), ...(L ? [u('t.lado.' + m.lado)] : []), v(m.licencia), v([].concat(m.autores ?? []).join(', '))]), { filtra: u('ui.filtra') }), fuentes: d.mods.fuentes }
  },
  recetas ({ d, i, u }) {
    const g = {}; const busca = []; const visto = new Set()
    // Con resultado variable, el objeto de la receta es solo un ejemplo: vuelve la misma arma o caja que se puso.
    for (const r of d.recetas.recetas) (g[GRUPO_RECETA[r.archivo] ?? 'otras'] ??= []).push(r.resultado_variable ? { ...r, sale: { item: r.sale.item, n: r.sale.n, misma: r.sale.item === 'tacz:modern_kinetic_gun' } } : r)
    const h = ['armas', 'municion', 'planos', 'vehiculos', 'torre', 'defensa', 'lazaro', 'hornos', 'piedra', 'carne', 'otras'].map(k => {
      const ids = []
      const filas = g[k].map(r => {
        const id = 'sale-' + idFila(r.sale.id ?? r.sale.item ?? r.sale.fluido); ids.push(visto.has(id) ? null : id)
        if (!visto.has(id)) { visto.add(id); busca.push({ t: cosa(d, i, u, { ...r.sale, n: 1 }), id, x: ingredientes(r).map(x => cosa(d, i, u, x)).join(', ') }) }
        return filaReceta(d, i, u, r)
      })
      return `<details class="duda grupo" id="recetas-${k}"><summary><p>${u('t.gr.' + k)}</p> <small>${pon(u('t.n_recetas'), g[k].length)}</small></summary>${tabla('', [u('t.sale'), u('t.donde'), u('t.entra')], filas, { ids, filtra: u('ui.filtra') })}</details>`
    })
    return { html: h.join(''), busca, fuentes: d.recetas.fuentes }
  },
  usos_carne ({ d, i, u, titulo }) {
    const l = d.recetas.recetas.filter(r => ingredientes(r).some(x => x.item === 'minecraft:rotten_flesh'))
    return { html: tabla(titulo, [u('t.sale'), u('t.donde'), u('t.entra')], l.map(r => filaReceta(d, i, u, r))), fuentes: ['pack/kubejs/server_scripts/carne_podre.js'] }
  },
  hornos ({ d, i, u, titulo }) {
    const l = [{ item: 'minecraft:furnace', ticks: d.hornos.comun }, ...d.hornos.niveles]
    return { html: tabla(titulo, [u('t.horno'), u('t.seg_objeto'), u('t.por_minuto_obj')], l.map(h => [esc(nombre(d, i, h.item)), f(h.ticks / 20, 'n', i), f(Math.round(12000 / h.ticks) / 10, 'n', i)]), { num: [1, 2] }), fuentes: d.hornos.fuentes }
  },
  clases ({ d, i, u, titulo }) {
    const l = d.clases.clases; const kit = c => c.kit.map(x => cosa(d, i, u, x))
    return { html: tabla(titulo, [u('t.clase_jugador'), u('t.bonos'), u('t.empieza_con')], l.map(c => [esc(c.nombre[i]), bonos(c.bonos, i, u).join('<br>'), kit(c).join(', ')]), { ids: l.map(c => 'clase-' + c.id) }), busca: l.map(c => ({ t: c.nombre[i], id: 'clase-' + c.id, x: [...bonos(c.bonos, i, u), ...kit(c)].join(', ') })), fuentes: d.clases.fuentes }
  },
  extras ({ d, i, u, titulo }) {
    const l = d.clases.extras
    return { html: tabla(titulo, [u('t.extra'), u('t.puntos'), u('t.que_hace')], l.map(c => [esc(c.nombre[i]), f(c.costo, 'n', i), bonos(c.bonos, i, u).join('<br>')]), { num: [1], ids: l.map(c => 'extra-' + idFila(c.id)) }), busca: l.map(c => ({ t: c.nombre[i], id: 'extra-' + idFila(c.id), x: bonos(c.bonos, i, u).join(', ') })), fuentes: d.clases.fuentes }
  },
  precio_puntos ({ d, i, u, titulo }) {
    const l = d.clases.precios
    return { html: tabla(titulo, [u('t.compra'), u('t.xp'), ...l[0].items.map(x => esc(nombre(d, i, x.item)))], l.map(p => [f(p.compra, 'n', i), f(p.xp, 'n', i), ...p.items.map(x => x.n ? f(x.n, 'n', i) : '–')]), { num: [0, 1, 2, 3, 4] }), fuentes: d.clases.fuentes }
  }
})
// Lo que solo se puede medir con el juego abierto. Sin esa medida, la tabla dice que falta en vez de inventar.
const medida = (d, u, hace) => d.juego ? hace(Object.entries(d.juego.items).filter(([id]) => d.nombres.items[id] && !d.objetos.retiradas.includes(id) && !d.objetos.armaduras_retiradas.includes(id))) : { html: `<p><mark>${u('t.sin_medir')}</mark></p>`, fuentes: [] }
Object.assign(TABLAS, {
  armaduras: ({ d, i, u, titulo }) => medida(d, u, l => {
    const P = ['cabeza', 'pecho', 'piernas', 'pies']; const c = l.filter(([, x]) => x.parte).sort((a, b) => P.indexOf(a[1].parte) - P.indexOf(b[1].parte) || b[1].armadura - a[1].armadura || (b[1].dureza ?? 0) - (a[1].dureza ?? 0))
    return { html: tabla(titulo, [u('t.pieza'), u('t.donde_va'), u('t.armadura_n'), u('t.dureza'), u('t.durabilidad')], c.map(([id, x]) => [esc(nombre(d, i, id)), u('t.parte.' + x.parte), f(x.armadura, 'n', i), f(x.dureza ?? 0, 'n', i), x.durabilidad ? f(x.durabilidad, 'n', i) : '–']), { num: [2, 3, 4], filtra: u('ui.filtra'), ids: c.map(x => 'pieza-' + idFila(x[0])) }), busca: c.map(([id, x]) => ({ t: nombre(d, i, id), id: 'pieza-' + idFila(id), x: `${u('t.parte.' + x.parte)}. ${u('t.armadura_n')}: ${f(x.armadura, 'n', i)}` })), fuentes: d.juego.fuentes }
  }),
  escudos: ({ d, i, u, titulo }) => medida(d, u, l => ({ html: tabla(titulo, [u('t.pieza'), u('t.durabilidad')], l.filter(([, x]) => x.escudo).sort((a, b) => (b[1].durabilidad ?? 0) - (a[1].durabilidad ?? 0)).map(([id, x]) => [esc(nombre(d, i, id)), x.durabilidad ? f(x.durabilidad, 'n', i) : '–']), { num: [1] }), fuentes: d.juego.fuentes })),
  armas_de_mano: ({ d, i, u, titulo }) => medida(d, u, medidos => {
    // Las que el pack crea copiando una herramienta del juego llevan los números de esa herramienta.
    const l = [...medidos, ...Object.entries(d.objetos.objetos).filter(([id, o]) => o.como && !d.juego.items[id]).map(([id, o]) => [id, d.juego.items[o.como]])]
    const c = l.filter(([, x]) => x.dano > 4).sort((a, b) => b[1].dano * b[1].golpes_por_segundo - a[1].dano * a[1].golpes_por_segundo)
    return { html: tabla(titulo, [u('t.arma'), u('t.dano_arma'), u('t.golpes'), u('t.durabilidad')], c.map(([id, x]) => [esc(nombre(d, i, id)), f(x.dano, 'n', i), f(x.golpes_por_segundo, 'n', i), x.durabilidad ? f(x.durabilidad, 'n', i) : '–']), { num: [1, 2, 3], filtra: u('ui.filtra') }), fuentes: d.juego.fuentes }
  }),
  comidas: ({ d, i, u, titulo }) => medida(d, u, l => {
    const c = l.filter(([, x]) => x.hambre).sort((a, b) => b[1].hambre - a[1].hambre || b[1].saturacion - a[1].saturacion)
    return { html: tabla(titulo, [u('t.comida'), u('t.hambre'), u('t.saturacion')], c.map(([id, x]) => [esc(nombre(d, i, id)), f(x.hambre, 'n', i), f(2 * x.hambre * x.saturacion, 'n', i)]), { num: [1, 2], filtra: u('ui.filtra') }), fuentes: d.juego.fuentes }
  })
})
export { pon, pct, ESTACION, GRUPO_RECETA }
