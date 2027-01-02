// Ejecuta los scripts de pack/kubejs fuera del juego, para leer sus constantes, usar sus propias funciones
// (difBonus, tierDoDia...) y anotar las recetas que declaran. No se copia ninguna regla: se corre el archivo del pack.
import vm from 'node:vm'
import { lee, lista, existe, json } from './lib.mjs'

function comodin (nombre) {
  const f = function () {}
  return new Proxy(f, {
    get (t, k) {
      if (k === Symbol.toPrimitive || k === 'toString' || k === 'valueOf') return () => nombre
      if (k === 'then' || k === Symbol.iterator) return undefined
      if (k === 'prototype') return t.prototype
      return (t[k] ??= comodin(nombre + '.' + String(k)))
    },
    set (t, k, v) { t[k] = v; return true },
    apply: () => comodin(nombre + '()'),
    construct: () => comodin('new ' + nombre)
  })
}

// Un ingrediente o resultado queda como { item | tag | alguno: [...], n, nbt }
export function pila (v) {
  if (v == null) return null
  if (v.__pila) return v.__pila
  if (Array.isArray(v)) return v.length === 1 ? pila(v[0]) : { alguno: v.map(pila) }
  if (typeof v === 'string') {
    const m = /^(\d+)x\s*(.+)$/.exec(v); const n = m ? Number(m[1]) : 1; const id = m ? m[2] : v
    return id[0] === '#' ? { tag: id.slice(1), n } : { item: id, n }
  }
  if (typeof v !== 'object') return { otro: String(v) }
  const n = v.count ?? v.amount ?? 1
  if (v.ingredient ?? v.base_ingredient) return { ...pila(v.ingredient ?? v.base_ingredient), n }
  if (typeof v.item === 'object') return v.item.count ? pila(v.item) : { ...pila(v.item), n }
  if (v.item) return { item: v.item, n, ...(v.nbt ? { nbt: v.nbt } : {}), ...(v.chance ? { chance: v.chance } : {}) }
  if (v.tag && v.fluid === undefined) return { tag: v.tag, n }
  if (v.gas) return { gas: v.gas, n }
  if (v.fluid || v.fluidTag) return { fluido: v.fluid ?? '#' + v.fluidTag, n }
  if (v.id) return { item: v.id, n, ...(v.type ? { clase: v.type } : {}) }
  return { otro: JSON.stringify(v) }
}
const envuelve = (id, n, nbt) => {
  if (id?.__pila) return envuelve2({ ...id.__pila, ...(typeof n === 'number' ? { n } : {}) })
  if (n != null && typeof n !== 'number') { nbt = n; n = 1 }
  const p = { ...pila(id), n: n ?? pila(id)?.n ?? 1 }
  if (nbt) p.nbt = nbt
  return envuelve2(p)
}
const envuelve2 = p => {
  const o = { __pila: p, id: p.item }
  for (const k of ['weakNBT', 'strongNBT', 'ignoreNBT', 'withCount', 'withNBT', 'withChance']) o[k] = a => k === 'withCount' ? envuelve2({ ...p, n: a }) : o
  o.isEmpty = () => false
  return o
}

export function eventoRecetas (archivo, sale) {
  const nueva = r => {
    sale.recetas.push(r)
    const h = {
      id (i) { r.id = String(i); return h },
      keepIngredient (i) { (r.vuelve ??= []).push(pila(i)); return h },
      customIngredientAction () { return h },
      cookingTime (t) { r.ticks = t; return h },
      xp () { return h },
      damageIngredient (i) { (r.gasta ??= []).push(pila(i)); return h }
    }
    return new Proxy(h, { get: (t, k) => k in t ? t[k] : k === 'then' ? undefined : (...a) => { if (k === 'modifyResult') r.resultado_variable = true; return new Proxy(h, { get: (u, q) => u[q] ?? (() => h) }) } })
  }
  const ev = {
    shaped: (s, patron, clave) => nueva({ archivo, tipo: 'mesa', sale: pila(s), patron, clave: Object.fromEntries(Object.entries(clave).map(([k, v]) => [k, pila(v)])) }),
    shapeless: (s, ing) => nueva({ archivo, tipo: 'mesa_sin_forma', sale: pila(s), entra: ing.map(pila) }),
    custom: j => nueva(deJson(archivo, j)),
    remove: f => { sale.quitadas.push({ archivo, ...Object.fromEntries(Object.entries(f).map(([k, v]) => [k, String(v)])) }) },
    replaceInput: (f, de, a) => { sale.cambios.push({ archivo, receta: f.id ? String(f.id) : JSON.stringify(f), de: pila(de), a: pila(a) }) },
    forEachRecipe: () => {}
  }
  for (const [k, tipo] of Object.entries(COCINA)) ev[k] = (s, e) => nueva({ archivo, tipo, sale: pila(s), entra: [pila(e)] })
  ev.recipes = new Proxy({}, {
    get: (_, mod) => new Proxy({}, {
      get: (_, tipo) => () => {
        const r = { archivo, tipo: `${String(mod)}:${String(tipo)}`, llamadas: [] }
        sale.recetas.push(r)
        const h = new Proxy({}, { get: (_, k) => k === 'then' ? undefined : (...a) => { if (k === 'id') r.id = String(a[0]); else r.llamadas.push([String(k), ...a.map(x => x?.__pila ?? x)]); return h } })
        return h
      }
    })
  })
  return ev
}

const COCINA = { smelting: 'minecraft:smelting', blasting: 'minecraft:blasting', smoking: 'minecraft:smoking', campfireCooking: 'minecraft:campfire_cooking', stonecutting: 'minecraft:stonecutting' }

export function deJson (archivo, j) {
  const r = { archivo, tipo: j.type }
  if (j.pattern) { r.patron = j.pattern; r.clave = Object.fromEntries(Object.entries(j.key).map(([k, v]) => [k, pila(v)])) }
  const ent = j.materials ?? j.ingredients ?? j.inputs ?? [j.itemInput, j.mainInput, j.extraInput, j.ingredient, j.input, j.fluidInput && { ...fl(j.fluidInput) }, j.gasInput, j.chemicalInput && gas(j.chemicalInput)]
  if (!j.pattern) r.entra = [].concat(ent).filter(Boolean).map(pila)
  const sal = j.result ?? j.output ?? j.itemOutput ?? j.results ?? j.fluid
  r.sale = Array.isArray(sal) ? pila(sal[0]) : pila(sal)
  if (Array.isArray(sal) && sal.length > 1) r.sale_extra = sal.slice(1).map(pila)
  if (j.creosote) r.sale_extra = [{ fluido: 'immersiveengineering:creosote', n: j.creosote }]
  const t = j.processingTime ?? j.duration ?? j.time ?? j.cookingtime; if (t) r.ticks = t
  if (j.energy) r.energia = j.energy
  if (j.heatRequirement) r.calor = j.heatRequirement
  return r
}
const fl = f => ({ fluid: f.fluid ?? '#' + f.tag, amount: f.amount })
const gas = g => ({ gas: g.gas ?? '#' + g.tag, amount: g.amount })

/** Text de KubeJS, lo justo para leer un nombre o una ayuda: translate(clave) da el texto en inglés del pack. */
function textos () {
  const en = Object.assign({}, ...lista('kubejs/assets').map(ns => `kubejs/assets/${ns}/lang/en_us.json`).filter(f => existe(f)).map(f => json(lee(f))))
  const hace = s => { const h = new Proxy({}, { get: (_, k) => k === 'then' ? undefined : k === 'toString' || k === Symbol.toPrimitive || k === 'getString' ? () => s : k === 'append' ? x => { s += String(x); return h } : typeof k === 'symbol' ? undefined : () => h }); return h }
  return new Proxy({}, { get: (_, k) => k === 'translate' || k === 'translatable' ? (c, ...a) => { const v = a.flat(); let n = 0; return hace((en[c] ?? c).replace(/%(?:(\d)\$)?s/g, (_, i) => String(v[i ? i - 1 : n++] ?? '')).replace(/%%/g, '%')) } : k === 'empty' ? () => hace('') : x => hace(String(x ?? '')) })
}

/** Corre los scripts dados. Como en el juego, startup y server tienen espacios separados y comparten `global`.
 *  Devuelve { json(expresión): valor leído del último espacio, recetas, quitadas, cambios, items } */
export function corre (archivos, { recetas = false } = {}) {
  const sale = { recetas: [], quitadas: [], cambios: [], items: {} }
  const comun = {}
  let actual = ''
  const eventos = nombre => new Proxy({}, {
    get: (_, ev) => (a, b) => {
      const f = typeof a === 'function' ? a : b
      if (nombre === 'ServerEvents' && ev === 'recipes' && recetas) f(eventoRecetas(actual, sale))
      if (nombre === 'StartupEvents' && ev === 'registry' && ['item', 'block'].includes(a)) f({ create: (id, clase) => creador(sale.items, id.includes(':') ? id : 'kubejs:' + id, clase), createCustom: () => creador({}, 'x') }) // createCustom: copias de bloques de un mod (autos ya revisados), sin nombre propio
    }
  })
  const creador = (items, id, clase) => {
    const o = (items[id] ??= { ayuda: [] })
    const h = new Proxy({}, {
      get: (_, k) => k === 'then' ? undefined : (...a) => {
        if (k === 'displayName') o.nombre = String(a[0])
        if (k === 'tooltip') o.ayuda.push(String(a[0]).replace(/§./g, ''))
        if (k === 'tier' && clase) o.como = `minecraft:${a[0]}_${clase}` // mismos números que esa herramienta del juego
        if (k === 'rarity') o.rareza = String(a[0])
        if (k === 'maxStackSize') o.pila = a[0]
        if (k === 'tag') (o.tags ??= []).push(String(a[0]))
        return h
      }
    })
    return h
  }
  const mudo = () => {}
  const espacio = () => {
   const ctx = {
    global: comun, console: { info: mudo, warn: mudo, error: mudo, log: mudo },
    Java: { loadClass: n => comodin(n) },
    Item: { of: envuelve, empty: envuelve2({ item: 'minecraft:air', n: 0 }) },
    Ingredient: { registerCustomIngredientAction: mudo, all: envuelve2({ item: '*' }), of: v => envuelve2(Array.isArray(v) ? { alguno: v.map(pila), n: 1 } : pila(v)) },
    Fluid: { of: (f, n) => ({ __pila: { fluido: f, n } }) },
    Text: textos(), Component: comodin('Component'), Utils: comodin('Utils'), JsonIO: comodin('JsonIO'),
    Platform: { isLoaded: () => true, isClientEnvironment: () => false, getMods: () => ({}) },
    NBT: comodin('NBT'), Client: comodin('Client'), Painter: comodin('Painter')
  }
  for (const e of ['ServerEvents', 'EntityEvents', 'PlayerEvents', 'BlockEvents', 'ItemEvents', 'StartupEvents', 'ForgeEvents', 'NetworkEvents', 'LevelEvents', 'MBDMachineEvents', 'MBDRegistryEvents', 'ClientEvents', 'JEIEvents', 'LDLibUI']) ctx[e] = eventos(e)
  return vm.createContext(ctx)
  }
  const espacios = {}; let ctx
  for (const a of archivos) {
    const [tipo, nombre] = a.split('/'); actual = nombre
    ctx = espacios[tipo] ??= espacio()
    vm.runInContext(lee('kubejs', a), ctx, { filename: a })
  }
  sale.v = n => vm.runInContext(n, ctx)
  sale.json = (n, tipo) => JSON.parse(vm.runInContext(`JSON.stringify(${n}, (k, v) => v === Infinity ? 'inf' : v)`, espacios[tipo] ?? ctx)) // tipo: para una constante suelta de los scripts de arranque
  return sale
}
// KubeJS corre primero los de más prioridad (`// priority: N`); entre iguales, por nombre.
const prioridad = f => Number(/^\/\/ *priority: *(-?\d+)/m.exec(lee('kubejs', f))?.[1] ?? 0)
export const todos = tipo => lista('kubejs/' + tipo, '.js').map(f => tipo + '/' + f).map(f => [prioridad(f), f]).sort((a, b) => b[0] - a[0]).map(x => x[1])
