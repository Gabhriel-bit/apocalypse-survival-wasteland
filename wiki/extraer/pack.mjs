// Datos que salen solo de los archivos del repositorio (pack/). Cada función devuelve un JSON con su lista de fuentes.
import { lee, lista, recorre, existe, json, toml, snbt, redondea, IDIOMAS } from './lib.mjs'
import { corre, todos, deJson } from './kubejs.mjs'

let cache
export const guiones = () => (cache ??= corre([...todos('startup_scripts'), ...todos('server_scripts')], { recetas: true }))
const seg = t => redondea(t / 20)

// ---------------------------------------------------------------- horda
export function horda () {
  const t = toml(lee('config/hordes-common.toml')); const ev = t['Horde Event']
  const pasos = json(lee('config/hordes/data/hordes/horde_data/scripts/tamanho_por_dia.json')).map(p => {
    const c = p.conditions.find(c => c.name === 'hordes:day')
    return { desde: c ? c.value + 1 : 0, por_oleada: p.value }
  })
  const oleadas = ev.hordeSpawnDuration / ev.hordeSpawnInterval
  const enDia = d => pasos.filter(p => p.desde <= d).at(-1).por_oleada
  const tope = pasos.at(-1)
  const hasta = Math.ceil(tope.desde / ev.hordeSpawnDays) * ev.hordeSpawnDays
  const dias = []
  for (let d = ev.hordeSpawnDays; d <= hasta; d += ev.hordeSpawnDays) dias.push({ dia: d, por_oleada: enDia(d), total: enDia(d) * oleadas })
  const tabla = json(lee('config/hordes/data/hordes/horde_data/tables/default.json'))
  const etapas = [...new Set(tabla.flatMap(e => [e.first_day, ...(e.last_day ? [e.last_day + 1] : [])]))].sort((a, b) => a - b)
  const mezcla = etapas.map(d => {
    const act = tabla.filter(e => e.first_day <= d && (!e.last_day || d <= e.last_day)); const suma = {}
    act.forEach(e => { suma[e.entity] = (suma[e.entity] ?? 0) + e.weight })
    const total = Object.values(suma).reduce((a, b) => a + b, 0)
    return { desde: d, mobs: Object.entries(suma).sort((a, b) => b[1] - a[1]).map(([mob, p]) => ({ mob, parte: redondea(p / total) })) }
  })
  const hora = (ev.hordeStartTime / 1000 + 6) % 24
  return {
    fuentes: ['pack/config/hordes-common.toml', 'pack/config/hordes/data/hordes/horde_data/scripts/tamanho_por_dia.json', 'pack/config/hordes/data/hordes/horde_data/tables/default.json'],
    cada_dias: ev.hordeSpawnDays, hora, duracion_s: seg(ev.hordeSpawnDuration), entre_oleadas_s: seg(ev.hordeSpawnInterval), oleadas,
    dormir: ev.canSleepDuringHorde, maximo_vivos: ev.hordeSpawnMax, distancia: ev.hordeSpawnDistance,
    menos_por_companero: redondea(1 - ev.hordeMultiplayerScaling), dia_s: seg(ev.dayLength), se_pausa_sin_jugadores: ev.pauseEventServer,
    primera: enDia(ev.hordeSpawnDays), tope: { dia: hasta, por_oleada: tope.por_oleada }, dias, mezcla
  }
}

// ---------------------------------------------------------------- dificultad por día, zonas, élites, nivel del mundo
export function dificultad () {
  const g = guiones()
  const fila = d => { const [vida, dano, armadura] = g.json(`difBonus(${d})`); const e = g.json(`difElite(${d})`); return { dia: d, vida: redondea(vida), dano: redondea(dano), armadura: redondea(armadura), elite: e[1] } }
  const paso = g.v('DIF_PASSO_DIAS'); const fase2 = g.v('DIF_DIA_FASE2'); const techo = fase2 + paso * g.v('DIF_MAX_PASSOS_FASE2')
  const dias = []; for (let d = 0; d <= techo; d += paso) dias.push(fila(d))
  const inc = json(lee('config/incontrol/spawn.json')); const caja = json(lee('config/incontrol/areas.json')).find(a => a.name === 'apoc_z0')
  const zonas = g.json('DIF_ZONAS').map(([hasta, vida, dano, elite, nivel, nombre], i, a) => ({
    id: 'z' + i, desde: i ? a[i - 1][0] : 0, hasta: hasta === 'inf' ? null : hasta, vida, dano, elite, nivel_elite: nivel, nombre_pack: nombre
  }))
  const nieg = inc.find(r => r.area === 'apoc_z0')
  if (nieg && caja.dimx === zonas[0].hasta) zonas[0].aparicion_negada = nieg.random
  const fases = Object.fromEntries(json(lee('config/incontrol/phases.json')).map(f => [f.name, f.conditions]))
  const nocturnos = json(lee('config/incontrol/spawner.json')).map(r => ({
    desde: Math.max(0, ...r.phase.map(p => fases[p].mindaycount ?? 0)), mobs: r.mob, grupo: [r.amount.minimum, r.amount.maximum], a_bloques: [r.conditions.mindist, r.conditions.maxdist]
  }))
  return {
    fuentes: ['pack/kubejs/server_scripts/dificuldade.js', 'pack/kubejs/server_scripts/tier_mundo.js', 'pack/config/incontrol/*.json'],
    paso_dias: paso, techo_dia: techo, dias, zonas,
    elites: g.json('DIF_ELITES').map(([dia, chance, pesos]) => ({ dia, chance, niveles: pesos.map(p => redondea(p / pesos.reduce((a, b) => a + b))) })).reverse(),
    piso_por_capitulo: g.json('DIF_PISO_CAPITULO').map(([capitulo, dia]) => ({ capitulo, dia })).reverse(),
    ng_plus: { vida: g.v('DIF_NG_VIDA'), dano: g.v('DIF_NG_DANO'), armadura: g.v('DIF_NG_ARMADURA'), elite: g.v('DIF_NG_ELITE[1]') },
    niveles_mundo: g.json('TIER_NOMES').map((nombre, i) => ({ nivel: i + 1, nombre, desde_dia: g.json('TIER_DIAS_INICIO')[i] ?? null, por_capitulo: g.json('TIER_POR_CAPITULO').find(x => x[1] === i + 1)?.[0] ?? null, suerte: g.json('TIER_SORTE')[i] })),
    nocturnos
  }
}

// ---------------------------------------------------------------- tablas de botín
export function entradas (tabla) { // aplana una tabla de Minecraft: una fila por entrada, con su probabilidad dentro de la tirada
  const num = r => typeof r === 'number' ? [r, r] : [r?.min ?? 1, r?.max ?? 1]
  return (tabla.pools ?? []).map(p => {
    const total = p.entries.reduce((a, e) => a + (e.weight ?? 1), 0)
    return {
      tiradas: num(p.rolls), condiciones: (p.conditions ?? []).map(cond),
      filas: p.entries.map(e => {
        const nbt = (e.functions ?? []).find(f => /set_nbt$/.test(f.function))?.tag
        const gun = /(?:GunId|AmmoId|ConsumableId|ThrowableId):\\?"([^"\\]+)/.exec(nbt ?? '')?.[1]
        const c = (e.functions ?? []).find(f => /set_count$/.test(f.function))?.count
        return {
          ...(/empty$/.test(e.type) ? { vacio: true } : /loot_table$/.test(e.type) ? { tabla: e.name } : /tag$/.test(e.type) ? { tag: e.name } : { item: e.name }),
          ...(gun ? { id: gun } : {}), ...(nbt && !gun ? { nbt } : {}),
          prob: redondea((e.weight ?? 1) / total), n: num(c ?? 1), ...((e.conditions ?? []).length ? { condiciones: e.conditions.map(cond) } : {})
        }
      })
    }
  })
}
function cond (c) {
  const t = c.condition.replace('minecraft:', '')
  if (t === 'killed_by_player') return { por_jugador: true }
  if (t === 'any_of' || t === 'alternative') return { alguna: c.terms.map(cond) }
  if (t === 'all_of') return { todas: c.terms.map(cond) }
  if (t === 'time_check') return { desde_dia: Math.floor((typeof c.value === 'number' ? c.value : c.value.min) / 24000) }
  if (t === 'random_chance' || t === 'random_chance_with_looting') return { chance: c.chance }
  const m = /cap(\d+)_ok/.exec(JSON.stringify(c)); if (m) return { capitulo: Number(m[1]) }
  return { otra: t }
}

export function botin () {
  const lugares = {}; const grupos = {}
  for (const f of lista('kubejs/data/apocalypse/loot_tables/chests', '.json')) lugares[f.slice(0, -5)] = entradas(json(lee('kubejs/data/apocalypse/loot_tables/chests', f)))
  for (const f of lista('kubejs/data/apocalypse/loot_tables/pools', '.json')) grupos[f.slice(0, -5)] = entradas(json(lee('kubejs/data/apocalypse/loot_tables/pools', f)))
  // chance de que un cofre traiga al menos una vez cada grupo, con las tiradas repartidas por igual entre mínimo y máximo
  const chances = Object.fromEntries(Object.entries(lugares).map(([k, pools]) => {
    const no = {}
    pools.forEach(p => p.filas.filter(f => f.tabla).forEach(f => {
      let s = 0; const [a, b] = p.tiradas; for (let n = a; n <= b; n++) s += (1 - f.prob) ** n
      const g = f.tabla.split('/').pop(); no[g] = (no[g] ?? 1) * s / (b - a + 1)
    }))
    return [k, Object.fromEntries(Object.entries(no).map(([g, v]) => [g, redondea(1 - v)]).sort((x, y) => y[1] - x[1]))]
  }))
  const usa = {}
  for (const f of recorre('kubejs/data')) {
    const m = /^([^/]+)\/loot_tables\/(.+)\.json$/.exec(f); if (!m || m[1] === 'apocalypse') continue
    for (const l of new Set([...lee('kubejs/data', f).matchAll(/apocalypse:chests\/(\w+)/g)].map(x => x[1]))) (usa[l] ??= []).push(m[1] + ':' + m[2])
  }
  const g = guiones()
  return {
    fuentes: ['pack/kubejs/data/apocalypse/loot_tables', 'pack/kubejs/server_scripts/loot_armas.js', 'pack/kubejs/server_scripts/drops.js'],
    lugares, chances, grupos, usa,
    por_matar: { clases: g.json('LOOT_CLASSES'), materiales: g.json('LOOT_POOLS'), dia_maximo: g.v('LOOT_DIA_MAX'), extra_por_dia: g.v('LOOT_DIA_BONUS') }
  }
}

// ---------------------------------------------------------------- infección
export function infeccion () {
  const t = toml(lee('config/hordes-common.toml')).Infection; const d = 'config/hordes/data/hordes/infection/'
  const g = guiones(); const nacen = origenes()
  return {
    fuentes: ['pack/config/hordes-common.toml', 'pack/' + d + '*.json', 'pack/kubejs/server_scripts/lazaro.js'],
    resistencia_jugador: t.playerInfectionResistance, etapas: 4, etapa_s: seg(t.ticksForEffectStage), menos_tiempo_por_cura: redondea(1 - t.effectStageTickReduction),
    frena: t.infectSlowness, da_hambre: t.infectHunger, deja_zombi: t.infectionSpawnsZombiePlayers,
    contagian: json(lee(d + 'infection_entities.json')).filter(e => nacen[e.entity]).map(e => ({ mob: e.entity, chance: e.chance })),
    curas: json(lee('config/hordes/data/hordes/tags/items/infection_cures.json')).values.concat(['kubejs:vacina_prototipo', 'kubejs:cura_definitiva']),
    inmunidad: [...json(lee(d + 'immunity_items.json')).map(i => ({ item: i.item, segundos: i.duration })),
      { item: 'kubejs:vacina_prototipo', segundos: seg(g.v('VAC_IMUNIDADE')) }, { item: 'kubejs:cura_definitiva', segundos: seg(g.v('CURA_IMUNIDADE')) }],
    protege: json(lee(d + 'wearables_protection.json')).map(w => ({ item: w.item, proteccion: w.protection, operacion: w.operation }))
  }
}

// ---------------------------------------------------------------- criaturas
/**
 * De dónde nace cada criatura, según los archivos del pack: {id: ['horda', 'noche', 'edificios', 'contagio', 'muerte']}. La que no está acá no aparece nunca, aunque un script la nombre.
 * `horda`: tablas que usa el guion de The Hordes; `noche`: spawner.json de In Control; `edificios`: Lost Souls; `contagio`: en qué se convierte quien muere infectado; `muerte`: el jugador que se levanta.
 */
export function origenes () {
  const r = {}; const pon = (id, de) => { if (!(r[id] ??= []).includes(de)) r[id].push(de) }; const h = 'config/hordes/data/hordes/'
  const t = toml(lee('config/hordes-common.toml')); const tablas = new Set()
  const ve = x => { if (Array.isArray(x)) return x.forEach(ve); if (x?.function === 'hordes:set_spawntable') [x.value].flat().forEach(v => tablas.add(v.split(':')[1])); else if (x?.value && typeof x.value === 'object') ve(x.value) }
  lista(h + 'horde_data/scripts', '.json').forEach(f => ve(json(lee(h + 'horde_data/scripts', f))))
  for (const n of tablas) for (const e of json(lee(h + `horde_data/tables/${n}.json`))) pon(typeof e === 'string' ? /^[a-z0-9_.-]+?:[a-z0-9_]+/.exec(e)[0] : e.entity, 'horda') // "mod:mob{nbt}-peso-desde-hasta" o {entity}
  json(lee('config/incontrol/spawner.json')).forEach(s => [s.mob].flat().forEach(m => pon(m, 'noche')))
  toml(lee('defaultconfigs/lostsouls-server.toml')).general.mobs.forEach(m => pon(m.split('=')[1], 'edificios'))
  if (t.Infection.enableMobInfection) json(lee(h + 'infection/infection_conversions.json')).forEach(c => pon(c.converts_to, 'contagio'))
  const z = t['Zombie Players']; if (t.Infection.infectionSpawnsZombiePlayers || z.zombieGraves) ['zombie', ...(z.drownedPlayers ? ['drowned'] : []), ...(z.huskPlayers ? ['husk'] : [])].forEach(n => pon(`hordes:${n}_player`, 'muerte'))
  // In Control: al entrar al mundo gana la primera regla que la alcanza. Solo cuentan las que valen siempre: sin día, hora, lugar ni azar.
  const siempre = json(lee('config/incontrol/spawn.json')).filter(x => x.when === 'onjoin' && Object.keys(x).every(k => ['when', 'mob', 'hostile', 'dimension', 'result'].includes(k)))
  const negada = (id, dim) => siempre.find(x => (!x.dimension || [x.dimension].flat().includes(dim)) && (x.hostile || [x.mob].flat().includes(id)))?.result === 'deny'
  return Object.fromEntries(Object.entries(r).filter(([id, de]) => !negada(id, 'minecraft:overworld') || (de.includes('contagio') && !negada(id, 'minecraft:the_nether'))))
}
// Grupos de biomas que la ficha nombra. Un bioma que no esté acá hace fallar la extracción: hay que decidir cómo se llama ese lugar.
const LUGARES = { desierto: /^desert$/, nieve: /^(snowy_(taiga|plains|slopes)|ice_spikes)$/, pantano: /swamp$/, playa: /beach$/, agua: /(ocean|river)$|^dripstone_caves$/, nether: /^(nether_wastes|crimson_forest)$/ }
const BAJO_TIERRA = ['rottencreatures:undead_miner'] // su mod solo lo deja nacer sin cielo encima y a la altura del mar o más abajo
function lugarDe (id, biomas) {
  if (BAJO_TIERRA.includes(id)) return ['bajo_tierra']
  if (biomas.length > 40) return ['todos'] // los biomas de la superficie son 53
  return [...new Set(biomas.map(b => { const l = Object.keys(LUGARES).find(k => LUGARES[k].test(b.split(':')[1])); if (!l) throw Error(`${id}: bioma sin lugar: ${b}`); return l }))]
}
function naceSola (id) { // el pack puede apagar las apariciones propias de cada mod
  const [ns, n] = id.split(':')
  if (ns === 'mutantmonsters') return toml(lee('config/mutantmonsters-common.toml'))[n + '_spawn_weight'] > 0
  if (ns !== 'mutantszombies') return true
  const c = Object.entries(toml(lee('defaultconfigs/mutantszombies-server.toml'))).filter(([k]) => k.toLowerCase().startsWith(n.replaceAll('_', ''))); const de = fin => c.find(([k]) => k.endsWith(fin))?.[1]
  return de('SpawnNaturally') === true && de('SpawnWeight') > 0
}
/** Desde qué día, dónde y con qué horda aparece. Lo que solo pasa por un suceso (una tormenta, una muerte) va aparte, en cualquier_dia. */
function apariciones (id, { de, biomas, tope, mezcla, noche }) {
  const cada = toml(lee('config/hordes-common.toml'))['Horde Event'].hordeSpawnDays; const enHorda = n => Math.max(n, cada) // antes de la primera horda no hay ninguna
  const mar = json(lee('config/hordes/data/hordes/horde_data/tables/drowned.json')).map(e => /^([a-z]+:[a-z_]+).*-\d+-(\d+)-\d+$/.exec(e)).filter(m => m[1] === id).map(m => Number(m[2]))
  const sitios = [] // [lugar, desde]
  if (biomas?.length && naceSola(id)) lugarDe(id, biomas).forEach(l => sitios.push([l, tope]))
  if (de.includes('edificios')) sitios.push(['edificios', tope])
  if (!sitios.length && json(lee('config/hordes/data/hordes/infection/infection_conversions.json')).some(c => c.converts_to === id && c.entity === 'minecraft:hoglin')) sitios.push(['hoglin', 0])
  const horda = mezcla.length ? enHorda(mezcla[0].desde) : null; const horda_mar = mar.length ? enHorda(Math.min(...mar)) : null
  if (!sitios.length) { if (horda !== null) sitios.push(['horda', horda]); if (noche.length) sitios.push(['noche', Math.max(tope, noche[0])]); if (horda_mar !== null) sitios.push(['horda_mar', horda_mar]) }
  // Un rayo de tormenta puede traer al Inmortal, y el Inmortal convierte en Zap a los zombis que toca (Rotten Creatures). In Control no los frena: su tope de días solo mira dónde nace una criatura, no lo que otro mod agrega al mundo.
  const suceso = { 'rottencreatures:immortal': 'tormenta', 'rottencreatures:zap': 'toque' }[id] ?? (de.includes('muerte') ? 'muerte' : null)
  return { desde_dia: Math.min(...sitios.map(s => s[1])), cualquier_dia: suceso, lugares: sitios.map(s => s[0]), horda_dia: horda ?? horda_mar, horda_solo_mar: horda === null && horda_mar !== null }
}
export function criaturas (biomas) {
  const g = guiones(); const h = horda(); const inf = infeccion(); const dif = dificultad()
  const inc = json(lee('config/incontrol/spawn.json')); const desde = id => Math.max(0, ...inc.filter(r => r.maxdaycount && r.result === 'deny' && [r.mob].flat().includes(id)).map(r => r.maxdaycount)) // In Control lo niega mientras el día es menor que maxdaycount
  const nucleo = g.json('NUCLEO_DROPS'); const clase = g.json('LOOT_CLASSE_POR_MOB'); const enHorda = g.json('NUCLEO_ZUMBIS')
  const muestras = {}
  for (const [m, c] of Object.entries(g.json('LZ_CLASSES'))) muestras[m] = { item: 'kubejs:amostra_' + c[0], chance: c[1] }
  const mobs = {}; const nacen = origenes()
  for (const id of Object.keys(g.json('DIF_ZUMBIS')).filter(id => nacen[id])) { // la dificultad nombra también criaturas que nunca aparecen
    const [ns, n] = id.split(':'); const prop = `kubejs/data/${ns}/loot_tables/entities/${n}.json`
    const mezcla = h.mezcla.map(e => ({ desde: e.desde, parte: e.mobs.find(m => m.mob === id)?.parte ?? 0 })).filter((e, i, a) => e.parte || a.slice(0, i).some(x => x.parte))
    const noche = dif.nocturnos.filter(x => x.mobs.includes(id)).map(x => x.desde)
    mobs[id] = {
      nace_de: nacen[id],
      ...apariciones(id, { de: nacen[id], biomas: biomas[id], tope: desde(id), mezcla, noche }),
      horda: mezcla,
      noche,
      contagio: inf.contagian.find(c => c.mob === id)?.chance ?? 0,
      nucleo: nucleo[id] ? { chance: nucleo[id][0], n: nucleo[id][1] } : enHorda.includes(id) ? { chance: g.v('NUCLEO_HORDA_CHANCE'), n: 1, solo_noche_de_horda: true } : null,
      clase_botin: clase[id] ?? 1,
      ...(muestras[id] ? { muestra: muestras[id] } : {}),
      ...(existe(prop) ? { suelta: entradas(json(lee(prop))), suelta_de: 'pack' } : {})
    }
  }
  return { fuentes: ['pack/kubejs/server_scripts/dificuldade.js', 'pack/kubejs/server_scripts/drops.js', 'pack/kubejs/server_scripts/loot_armas.js', 'pack/kubejs/server_scripts/lazaro.js', 'pack/config/incontrol/spawn.json', 'pack/config/incontrol/spawner.json', 'pack/config/hordes/', 'pack/config/hordes-common.toml', 'pack/config/mutantmonsters-common.toml', 'pack/defaultconfigs/lostsouls-server.toml', 'pack/defaultconfigs/mutantszombies-server.toml', 'biomas de los mods y de Minecraft (biomas.json)'], mobs }
}

export function jefes () {
  const g = guiones(); const c = n => g.v(n); const tx = leyenda()
  return {
    fuentes: ['pack/kubejs/server_scripts/lazaro.js', 'pack/kubejs/server_scripts/drone_wither.js', 'pack/kubejs/data/apotheosis/minibosses'],
    paciente_cero: { vida: c('PZ_VIDA'), dano_maximo_golpe: c('PZ_TETO_GOLPE'), dano_maximo_segundo: c('PZ_TETO_SEGUNDO'), dano: c('PZ_DANO'), fase2: c('PZ_FASE2'), fase3: c('PZ_FASE3'), pustulas: c('PZ_PUSTULAS'), revancha_s: seg(c('PZ_REVANCHE_TICKS')) },
    laboratorio: { desde: c('LZ_DIST_MIN'), hasta: c('LZ_DIST_MAX') },
    ultimo_amanecer: { radio: c('AM_RAIO_BASE'), noches: Number(/ of (\d+) of the Last Dawn/.exec(json(lee('kubejs/assets/apocalypse/lang/en_us.json'))['apocalypse.avisos.night_of_3_of_the_last'])[1]), oleadas: c('AM_ONDAS'), por_oleada: c('AM_POR_ONDA'), mutantes: c('AM_MUTANTES') },
    dron: { dano_maximo_segundo: c('WD_TETO_SEGUNDO'), arranque_s: seg(c('WD_PARTIDA')) },
    minijefes: lista('kubejs/data/apotheosis/minibosses/overworld', '.json').map(f => ({ id: f.slice(0, -5), ...json(lee('kubejs/data/apotheosis/minibosses/overworld', f)) }))
      .filter(m => !(m.dimensions ?? []).every(d => d === 'apocalypse:desligado')).map(m => ({ id: m.id, nombre: tx(`{${m.name}}`), chance: m.chance, mobs: m.entities }))
  }
}

// ---------------------------------------------------------------- recetas, armas por nivel, objetos propios
export function recetas () {
  const g = guiones()
  const limpia = p => { if (p?.nbt) { const s = typeof p.nbt === 'string' ? p.nbt : JSON.stringify(p.nbt); const m = /(?:GunId|AmmoId|AttachmentId|ThrowableId)"?:\\?"([^"\\]+)/.exec(s); if (m) return { ...p, id: m[1] } } return p }
  // Además de los scripts, el pack trae recetas sueltas que pisan las de un mod.
  const sueltas = recorre('kubejs/data').filter(f => /^[^/]+\/recipes\/.+\.json$/.test(f)).map(f => ({ id: f.replace('/recipes/', ':').replace('.json', ''), ...deJson(f, json(lee('kubejs/data', f))) }))
  const lst = [...g.recetas, ...sueltas].map(r => {
    if (r.llamadas) { // máquina del pack: se rearma desde las llamadas
      const de = k => r.llamadas.filter(l => l[0] === k)
      const ent = de('inputItems').flatMap(l => [].concat(l[1])).map(s => { const m = /^(?:(\d+)x\s*)?(#?)(.+)$/.exec(s); return { [m[2] ? 'tag' : 'item']: m[3], n: Number(m[1] ?? 1) } })
      return { id: r.id, archivo: r.archivo, tipo: r.tipo, entra: ent, sale: limpia(de('outputItems')[0][1]), ticks: de('duration')[0][1], fe_por_tick: de('inputFE')[0][1] }
    }
    const { id, archivo, tipo, ...x } = r; x.sale = limpia(x.sale); if (Array.isArray(x.entra)) x.entra = x.entra.map(limpia); return { id, archivo, tipo, ...x }
  }).sort((a, b) => a.archivo.localeCompare(b.archivo))
  return { fuentes: ['pack/kubejs/server_scripts/*.js', 'pack/kubejs/data/*/recipes'], recetas: lst, quitadas: g.quitadas, cambios: g.cambios }
}
/** retiradas: herramientas y armas de mano que el pack sacó de las recetas, del botín y del JEI. Existen, pero la wiki no las ofrece. */
export function objetos () { const g = guiones(); return { fuentes: ['pack/kubejs/startup_scripts/*.js'], retiradas: g.json('global.APOC_FERRAMENTAS_RETIRADAS') ?? [], armaduras_retiradas: g.json('global.APOC_ARMADURAS_RETIRADAS') ?? [], objetos: g.items } }

/** Armas que el pack sacó de las recetas y del JEI. Quien ya tiene una la conserva. */
export const armasRetiradas = () => guiones().json('global.APOC_ARMAS_RETIRADAS') ?? []
export function nivelesArmas () { // el nivel sale del kit de armero que pide la receta; sin kit = nivel 1
  const r = {}
  for (const x of recetas().recetas) {
    if (x.archivo !== 'tiers_armas.js' || !/^apocalypse:tier\/[^/]+\/gun\//.test(x.id)) continue
    const kit = x.entra.map(e => /kit_armeiro_t(\d)/.exec(e.item ?? '')?.[1]).find(Boolean)
    r[x.sale.id ?? x.sale.item] = { nivel: Number(kit ?? 1), receta: x.id }
  }
  return r
}

// ---------------------------------------------------------------- clases del jugador, hornos y hechos que cambian un texto
export function clases () {
  const n3 = deScript()
  const g = guiones(); const c = g.json('global.CLASSES'); const V = k => c[k]
  // Un atributo queda como { que, valor, formato }. Lo que el juego muestra en corazones, grados o bloques va como número.
  const N = { 'forge:block_reach': 1, 'minecraft:generic.max_health': 0.5, 'minecraft:generic.luck': 1, 'minecraft:generic.armor': 1, 'legendarysurvivaloverhaul:heat_resistance': 1 }
  const REPITE = ['gunsmithlib:horz_recoil', 'legendarysurvivaloverhaul:cold_resistance'] // siempre acompaña a otro con el mismo valor
  const base = infeccion().resistencia_jugador
  const bono = ([, a, op, x, cond]) => ({ que: a.split(':')[1].replace('generic.', '') + (cond ? '_' + cond : ''), valor: redondea(a === 'hordes:infection_resistance' ? base + x : Math.abs(x) * (N[a] ?? 1)), formato: op === 'soma' && a in N ? 'n' : 'pct' })
  const bonos = l => l.filter(x => !REPITE.includes(x[1])).map(bono)
  const suma = (que, k) => ({ que, valor: V(k), formato: 'pct' })
  const PROPIOS = { athlete: [suma('caida', 'QUEDA')], miner: [suma('mineral', 'MINERIO')], scavenger: [suma('cofre', 'BAU'), suma('doble', 'DOBRO')], light_eater: [suma('hambre', 'FOME')], camel: [suma('sed', 'SEDE')], quiet_steps: [suma('ruido', 'RUIDO')], caretaker: [suma('desgaste', 'DESGASTE')],
    ex_con: [suma('desgaste_golpe', 'DESGASTE')], carpenter: [suma('corte', 'CORTE'), { que: 'madera_mueble', valor: V('MADEIRA'), formato: 'n' }], electrician: [suma('choque', 'CHOQUE_FOGO'), suma('pieza_mueble', 'PECA')], diner_cook: [suma('comida', 'COMIDA'), suma('sed', 'SEDE')] }
  const arma = nbt => /(?:GunId|AmmoId):"([^"]+)/.exec(nbt ?? '')?.[1]
  return {
    fuentes: ['pack/kubejs/startup_scripts/classes.js', 'pack/kubejs/server_scripts/classes.js'],
    puntos: V('PONTOS'), espera_dias: V('ESPERA') / 24000, manual: V('MANUAL'), costo_total: V('custoTotal'), maximo_compras: V('maxCompras'),
    clases: V('CLASSES').map(x => ({ id: x.id, nombre: n3(x.nome), bonos: [...bonos(x.attrs), ...(PROPIOS[x.id] ?? [])], kit: x.kit.map(([item, n, nbt]) => ({ item: arma(nbt) ?? item, n })) })),
    extras: V('EXTRAS').map(x => ({ id: x.id, nombre: n3(x.nome), costo: x.custo, bonos: [...bonos(x.attrs), ...(PROPIOS[x.id] ?? [])] })),
    precios: Array.from({ length: V('maxCompras') }, (_, k) => { const p = g.json(`global.CLASSES.preco(${k + 1})`); return { compra: k + 1, xp: p.xp, items: V('PRECO_ITENS').map(([item], n) => ({ item, n: p.itens[n] })) } })
  }
}

/** Cosas que el pack hace o no hace. Un texto con `si:<hecho>` o `no:<hecho>` en la columna estado sale solo cuando corresponde. */
export function hechos () {
  const g = guiones(); const t = toml(lee('config/hordes-common.toml')); const inf = t.Infection
  const pura = p => /purified_water_bottle/.test(p?.item ?? '')
  const misiones = lee('config/ftbquests/quests/chapters/dia_zero.snbt')
  return {
    fuentes: ['pack/kubejs/server_scripts/*.js', 'pack/config/hordes-common.toml', 'pack/config/ftbquests/quests/chapters/dia_zero.snbt'],
    hechos: {
      agua_en_fogata: g.recetas.some(r => r.tipo === 'minecraft:campfire_cooking' && pura(r.sale)),
      guia_en_mision: existe('patchouli_books/guia_de_campo/book.json') && misiones.includes('"patchouli:guia_de_campo"'), // la primera misión entrega la guía corta
      mapa_de_papel: existe('kubejs/server_scripts/mapa_jugador.js'), // apaga los puntos de Xaero para quien empieza
      infectado_zombi: inf.infectionSpawnsZombiePlayers, // quien muere infectado se levanta como zombi
      infectado_se_lleva: inf.infectionSpawnsZombiePlayers && t['Zombie Players'].zombiePlayersStoreItems // y se queda con las cosas
    }
  }
}

// ---------------------------------------------------------------- comida y agua, vehículos, mapa, teclas, misiones
export function supervivencia () {
  const l = toml(lee('config/legendarysurvivaloverhaul/legendarysurvivaloverhaul-common.toml')); const d = 'kubejs/data/rationcraft/legendarysurvivaloverhaul/thirst/consumables'
  const b = toml(lee('config/just_barricades-common.toml'))['Config for Just Barricades']
  const s = Object.fromEntries(lee('config/mobsenses-server.properties').split('\n').filter(x => /^\w+=/.test(x)).map(x => { const [k, v] = x.split('='); return [k, v !== '' && !isNaN(v) ? Number(v) : v] }))
  return {
    fuentes: ['pack/config/legendarysurvivaloverhaul/legendarysurvivaloverhaul-common.toml', 'pack/' + d, 'pack/config/mobsenses-server.properties', 'pack/config/just_barricades-common.toml'],
    temperatura: l.core['Temperature Enabled'], sed: l.core['Thirst Enabled'], dano_por_partes: l.core['Localized Body Damage Enabled'],
    inmunidad_temperatura_inicio_s: seg(l.temperature['temperature-immunity']['Temperature Immunity On First Spawn Time']),
    inmunidad_temperatura_muerte_s: seg(l.temperature['temperature-immunity']['Temperature Immunity On Death Time']),
    cantimplora: l.thirst.canteen['Canteen Capacity'], cantimplora_grande: l.thirst.canteen['Large Canteen Capacity'],
    disparo_cabeza: l['body-damage']['Headshot Multiplier'], corazones_perdidos_al_morir: l['health-overhaul']['heart-loss']['Hearts Lost On Death'],
    agua_raciones: lista(d, '.json').map(f => { const j = json(lee(d, f))[0]; return { item: 'rationcraft:' + f.slice(0, -5), agua: j.hydration, saturacion: j.saturation } }),
    barricada: { repara_con: b.repair_item, zombi_rompe: b.zombie_break_chance },
    ruido: { disparo: s.gunshot_range, disparo_silenciado: s.gunshot_silenced_range, explosion: s.explosion_range, romper_bloque: s.block_break_range, puerta: s.door_range, cofre: s.container_range, pasos: s.step_range, agachado: s.sneak_step_multiplier, corriendo: s.sprint_step_multiplier, motor: s.vehicle_engine_range, comer: s.eat_range, voz: s.voice_range },
    vista: { alcance: s.sight_range, linterna: s.flashlight_beam_range, agachado: s.sneak_sight_multiplier }, olor: { alcance: s.scent_range, vida_menor_a: s.scent_health_threshold }
  }
}

// ---------------------------------------------------------------- torre, planos, minería en cadena y otras reglas propias
export function reglas () {
  const prop = k => Number(new RegExp(`^${k}=(.+)$`, 'm').exec(lee('config/mobsenses-server.properties'))[1])
  const g = guiones(); const T = g.json('({ inclina: [global.TORRE.PITCH_MIN, global.TORRE.PITCH_MAX], cerca: [global.TORRE.PERTO.RAIO, global.TORRE.PERTO.PITCH_MIN], base: global.TORRE.ALCANCE_BASE, up: global.TORRE.UPGRADES, grupos: global.TORRE.MUNICAO.grupos })')
  return {
    fuentes: ['pack/kubejs/startup_scripts/torre_monitoramento.js', 'pack/kubejs/startup_scripts/teto_de_coracoes.js', 'pack/kubejs/server_scripts/progressao.js', 'pack/kubejs/server_scripts/receitas.js', 'pack/defaultconfigs/ftbultimine/ftbultimine-server.snbt', 'pack/config/sereneseasons/seasons.toml', 'pack/config/mobsenses-server.properties', 'pack/kubejs/server_scripts/projetos.js', 'pack/kubejs/server_scripts/herramientas_nuevas.js', 'pack/kubejs/server_scripts/desarme_datos.js', 'pack/kubejs/startup_scripts/cinturon.js', 'pack/kubejs/startup_scripts/drone_recon.js', 'scripts/cf_manifest.py'],
    torre: { armas: T.grupos, alcance: T.base, alcance_maximo: T.base + Math.max(...Object.values(T.up).map(u => u.alcance ?? 0)), arriba: -T.inclina[0], abajo: T.inclina[1], cerca: T.cerca[0], arriba_cerca: -T.cerca[1] },
    plano: { edificio: g.v('PROG_PREDIO_CHANCE_PROJETO'), minijefe: g.v('PROG_MINIBOSS_CHANCE_PROJETO') },
    pocion_balas: g.v('COATING_SHOTS'),
    corazones: { pieza: g.json("global.CORACOES_TETO['simple_hearts:heart_piece'][1]"), eterno: g.json("global.CORACOES_TETO['simple_hearts:eternal_heart'][1]"), cabana: entradas(json(lee('kubejs/data/simple_hearts/loot_tables/blocks/abandoned_shack_loot.json')))[0].filas.find(x => x.item === 'simple_hearts:eternal_heart').prob },
    minado_bloques: snbt(lee('defaultconfigs/ftbultimine/ftbultimine-server.snbt').replace(/^\s*#.*$/gm, '')).max_blocks,
    estacion_dias: 3 * toml(lee('config/sereneseasons/seasons.toml')).time_settings.sub_season_duration, // principio, medio y fin
    lluvia: { apaga: prop('rain_muffling'), tormenta: prop('thunder_muffling') },
    fogata_ticks: g.recetas.find(r => r.tipo === 'minecraft:campfire_cooking' && /purified_water_bottle/.test(r.sale?.item ?? '')).ticks,
    cinta: { arregla: g.json('global.H3.CINTA_PARTE'), veces: g.json('global.H3.CINTA_MAX') }, regadera_usos: g.json('global.H3.REGADERA_ROTA'),
    desarme: { suave: g.json('global.DESARME.RUIDO.bajo.r'), medio: g.json('global.DESARME.RUIDO.medio.r'), golpe: g.json('global.DESARME.RUIDO.alto.r') },
    cinturon: g.json('CIN_CINTOS', 'startup_scripts'), dron: { bateria_s: g.json('global.DRONE_R.BATERIA'), alcance: g.json('global.DRONE_R.ALCANCE') },
    agarre: { desde_dia: g.json('global.AGR.DIA', 'server_scripts'), segundos: g.json('global.AGR.DURA', 'server_scripts') / 20, chance: g.json('global.AGR.CHANCE', 'server_scripts') }, armados_desde_dia: g.json('ARM_DIAS.find(x => x[1])[0]', 'server_scripts'),
    infestado: { comun: g.json('PT_ACORDA.comum', 'server_scripts'), fuerte: g.json('PT_ACORDA.forte', 'server_scripts') }, parada: { minutos: g.json('PARADA.MINUTOS', 'server_scripts'), bloques: g.json('PARADA.DISTANCIA', 'server_scripts') },
    ram_mb: Number(/--recommended-ram (\d+)/.exec(lee('../scripts/cf_manifest.py').split('O pack usa')[1])[1])
  }
}

export function vehiculos () {
  const c = toml(lee('defaultconfigs/car-server.toml')).car.parts; const f = toml(lee('defaultconfigs/car/fuel.toml')); const a = json(lee('config/immersive_aircraft.json'))
  return {
    fuentes: ['pack/defaultconfigs/car-server.toml', 'pack/defaultconfigs/car/fuel.toml', 'pack/config/immersive_aircraft.json', 'pack/kubejs/server_scripts/veiculos.js'],
    motores: Object.entries(c).filter(([k]) => k.startsWith('engine')).map(([k, v]) => ({ item: 'car:' + k, aceleracion: v.acceleration, velocidad: redondea(v.max_speed * 20), eficiencia: v.fuel_efficiency })),
    tanques: Object.entries(c).filter(([k]) => k.endsWith('tank')).map(([k, v]) => ({ item: 'car:' + k, capacidad: v.max_fuel })),
    combustible_auto: f, combustible_avion: a.fuelList, combustible_vanilla: a.acceptVanillaFuel, caida_destruye_bloques: a.enableCrashBlockDestruction
  }
}

export function lugares () {
  const conjuntos = []
  for (const f of recorre('kubejs/data')) {
    const m = /^([^/]+)\/worldgen\/structure_set\/(.+)\.json$/.exec(f); if (!m) continue
    const j = json(lee('kubejs/data', f)); const tot = j.structures.reduce((a, s) => a + s.weight, 0)
    conjuntos.push({ id: m[1] + ':' + m[2], bloques: j.placement.spacing * 16, minimo: j.placement.separation * 16, estructuras: j.structures.map(s => ({ id: s.structure, parte: redondea(s.weight / tot) })) })
  }
  const p = json(lee('config/lostcities/profiles/apocalipse.json'))
  const { airdrop: r, waves: o } = toml(lee('config/radiotowers-common.toml'))
  return {
    fuentes: ['pack/kubejs/data/*/worldgen/structure_set', 'pack/config/lostcities/profiles/apocalipse.json', 'pack/config/radiotowers-common.toml'], conjuntos,
    ciudades: { chance: p.cities.cityChance, radio: [p.cities.cityMinRadius, p.cities.cityMaxRadius] },
    airdrop: { espera_min: r.standardAirdropCooldownMinutes, espera_catalogo_min: r.waveDeliveryCooldownMinutes, puntos_minimos: r.minimumCatalogPoints, puntos_maximos: r.maxTotalDifficulty, oleadas: o.maxWaves, por_oleada: o.baseZombiesPerWave, mas_por_nivel: o.zombiesPerTierStep } // un nivel cada 10 puntos
  }
}

export function teclas () {
  const t = {}
  for (const l of lee('config/defaultoptions/keybindings.txt').split('\n')) { const m = /^key_(.+):(key\.[^:]+):(\w+)$/.exec(l.trim()); if (m) t[m[1]] = { tecla: m[2], con: m[3] === 'NONE' ? null : m[3] } }
  return { fuentes: ['pack/config/defaultoptions/keybindings.txt'], teclas: t }
}

/** Texto del libro en los tres idiomas. El pack guarda claves ("{apocalypse.quest...}"); sin traducción queda en inglés, igual que en el juego. */
function leyenda () {
  const L = Object.fromEntries(IDIOMAS.map(i => [i, Object.assign({}, ...lista('kubejs/assets').map(ns => `kubejs/assets/${ns}/lang/${i}.json`).filter(f => existe(f)).map(f => json(lee(f))))]))
  return s => Object.fromEntries(IDIOMAS.map(i => [i, s.replace(/\{([\w. ]+)\}/g, (_, k) => L[i][k] ?? L.en_us[k] ?? k).replace(/[&§][0-9a-fk-or]/g, '')]))
}
/** Lo mismo para un nombre escrito en un script: textos_claves.js dice qué clave le toca. */
function deScript () {
  const tx = leyenda(); let claves = {}; try { claves = guiones().json('global.TXT_CLAVES') ?? {} } catch {}
  return s => claves[s] ? tx(`{${claves[s]}}`) : Object.fromEntries(IDIOMAS.map(i => [i, s]))
}
export function misiones () {
  const tx = leyenda()
  const caps = lista('config/ftbquests/quests/chapters', '.snbt').map(f => {
    const c = snbt(lee('config/ftbquests/quests/chapters', f))
    return {
      archivo: f.slice(0, -5), orden: c.order_index, titulo: tx(c.title), icono: c.icon?.id ?? c.icon, subtitulo: tx((c.subtitle ?? []).join(' ')),
      misiones: c.quests.map(q => ({
        id: q.id, titulo: tx(q.title ?? ''), requiere: q.dependencies ?? [], ...(q.optional ? { opcional: true } : {}),
        tareas: (q.tasks ?? []).map(t => ({ tipo: t.type, ...(t.item ? { item: t.item.id ?? t.item, n: Number(t.count ?? 1) } : {}), ...(t.title ? { titulo: tx(t.title) } : {}), ...(t.stage ? { etapa: t.stage } : {}) })),
        premios: (q.rewards ?? []).map(r => ({ tipo: r.type, ...(r.item ? { item: r.item.id ?? r.item, n: Number(r.count ?? 1) } : {}), ...(r.xp ? { xp: r.xp } : {}) }))
      }))
    }
  }).sort((a, b) => (b.archivo === 'dia_zero') - (a.archivo === 'dia_zero') || a.orden - b.orden)
  return { fuentes: ['pack/config/ftbquests/quests/chapters'], capitulos: caps }
}

export function version () {
  const p = toml(lee('pack.toml'))
  const mods = lista('mods', '.pw.toml').map(f => { const m = toml(lee('mods', f)); return { archivo: f.slice(0, -8), nombre: m.name, jar: m.filename, lado: m.side, sha1: m.download.hash, proyecto: m.update.curseforge['project-id'], archivo_cf: m.update.curseforge['file-id'] } })
  return { fuentes: ['pack/pack.toml', 'pack/mods/*.pw.toml'], nombre: p.name, version: p.version, minecraft: p.versions.minecraft, forge: p.versions.forge, mods }
}
