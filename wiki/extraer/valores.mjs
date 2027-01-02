// Lista plana de valores que los textos pueden citar con {llave}. Cada uno sale de los datos ya extraídos.
// formato: n (número), pct (fracción a porcentaje), min / seg (segundos), hora, txt
export function valores (d) {
  const v = {}
  const pon = (k, valor, formato, que) => { if (valor === undefined || valor === null || Number.isNaN(valor)) throw Error('valor vacío: ' + k); v[k] = { valor, formato, que } }
  const h = d.horda; const f = d.dificultad; const i = d.infeccion; const s = d.supervivencia; const j = d.jefes; const dia = n => f.dias.find(x => x.dia === n)
  pon('pack.version', d.version.version, 'txt', 'Versión del pack'); pon('pack.minecraft', d.version.minecraft, 'txt', 'Versión de Minecraft'); pon('pack.forge', d.version.forge, 'txt', 'Versión de Forge')
  pon('pack.mods', d.version.mods.length, 'n', 'Cantidad de mods'); pon('pack.misiones', d.misiones.capitulos.reduce((a, c) => a + c.misiones.length, 0), 'n', 'Misiones del libro'); pon('pack.capitulos', d.misiones.capitulos.length, 'n', 'Capítulos del libro')
  pon('dia.minutos', h.dia_s, 'min', 'Minutos reales que dura un día del juego')
  pon('horda.cada_dias', h.cada_dias, 'n', 'Días entre hordas'); pon('horda.primer_dia', h.dias[0].dia, 'n', 'Día de la primera horda'); pon('horda.segundo_dia', h.dias[1].dia, 'n', 'Día de la segunda horda')
  pon('horda.hora', h.hora, 'hora', 'Hora del juego en que empieza'); pon('horda.minutos', h.duracion_s, 'min', 'Minutos reales que dura'); pon('horda.oleadas', h.oleadas, 'n', 'Oleadas por horda'); pon('horda.entre_oleadas', h.entre_oleadas_s, 'seg', 'Segundos entre oleadas')
  pon('horda.primera.por_oleada', h.dias[0].por_oleada, 'n', 'Zombis por oleada en la primera horda, a solas'); pon('horda.primera.total', h.dias[0].total, 'n', 'Zombis en toda la primera horda, a solas'); pon('horda.segunda.por_oleada', h.dias[1].por_oleada, 'n', 'Zombis por oleada en la segunda horda')
  pon('horda.tope.por_oleada', h.tope.por_oleada, 'n', 'Zombis por oleada como máximo'); pon('horda.tope.dia', h.tope.dia, 'n', 'Día en que se llega a ese máximo'); pon('horda.maximo_vivos', h.maximo_vivos, 'n', 'Zombis de horda vivos a la vez, por jugador')
  pon('horda.menos_por_companero', h.menos_por_companero, 'pct', 'Cuánto encoge cada oleada por cada jugador cercano'); pon('horda.distancia', h.distancia, 'n', 'Bloques a los que aparece la horda')
  h.mezcla.slice(1).forEach((m, n) => pon(`horda.cambio_${n + 1}`, m.desde, 'n', `Día en que cambia por ${n + 1}.ª vez la mezcla de zombis de la horda`))
  pon('dificultad.paso_dias', f.paso_dias, 'n', 'Cada cuántos días nacen más fuertes'); pon('dificultad.techo_dia', f.techo_dia, 'n', 'Día en que dejan de crecer')
  pon('dificultad.paso_vida', dia(10).vida, 'pct', 'Vida extra por paso'); pon('dificultad.paso_dano', dia(10).dano, 'pct', 'Daño extra por paso'); pon('dificultad.paso_armadura', dia(10).armadura, 'n', 'Armadura extra por paso')
  for (const n of [30, 60, 100, 150, 400]) { pon(`dificultad.dia_${n}.vida`, dia(n).vida, 'pct', `Vida extra el día ${n}`); pon(`dificultad.dia_${n}.dano`, dia(n).dano, 'pct', `Daño extra el día ${n}`); pon(`dificultad.dia_${n}.armadura`, dia(n).armadura, 'n', `Armadura extra el día ${n}`) }
  pon('elite.primer_dia', f.elites[0].chance, 'pct', 'Chance de élite al empezar'); pon('elite.maxima', f.elites.at(-1).chance, 'pct', 'Chance de élite máxima'); pon('elite.maxima_dia', f.elites.at(-1).dia, 'n', 'Día de la chance de élite máxima')
  f.zonas.forEach(z => {
    if (z.hasta) pon(`zona.${z.id}.hasta`, z.hasta, 'n', `Zona ${z.id}: hasta cuántos bloques del centro`); if (z.desde) pon(`zona.${z.id}.desde`, z.desde, 'n', `Zona ${z.id}: desde cuántos bloques`)
    if (z.vida !== 1) { pon(`zona.${z.id}.vida`, Math.abs(z.vida - 1), 'pct', `Zona ${z.id}: vida ${z.vida < 1 ? 'de menos' : 'de más'}`); pon(`zona.${z.id}.dano`, Math.abs(z.dano - 1), 'pct', `Zona ${z.id}: daño ${z.dano < 1 ? 'de menos' : 'de más'}`) }
    if (z.elite) pon(`zona.${z.id}.elite`, z.elite, 'pct', `Zona ${z.id}: chance de élite que se suma`)
  })
  pon('zona.z0.aparicion_negada', f.zonas[0].aparicion_negada, 'pct', 'Zona z0: parte de los zombis que no llega a aparecer')
  f.nocturnos.forEach((n, k) => pon(`noche.refuerzo_${k + 1}`, n.desde, 'n', `Día desde el que aparecen más zombis de noche (${k + 1})`))
  pon('mutantes.desde_dia', d.criaturas.mobs['mutantmonsters:mutant_zombie'].desde_dia, 'n', 'Día desde el que aparecen los mutantes grandes')
  const C = d.criaturas.mobs; pon('bruto.desde_dia', C['mutantszombies:zombie_brute'].desde_dia, 'n', 'Día desde el que aparece el Zombie Brute'); pon('barba.desde_dia', C['rottencreatures:dead_beard'].desde_dia, 'n', 'Día desde el que Dead Beard puede estar en una playa')
  for (const [k, id, que] of [['mutados', 'mutantszombies:crawler', 'los mutados'], ['infectado', 'hordes:zombie_player', 'el jugador infectado'], ['zap', 'rottencreatures:zap', 'el Zap'], ['minero', 'rottencreatures:undead_miner', 'el minero']]) pon(k + '.horda_dia', C[id].horda_dia, 'n', `Primera horda en que viene ${que}`)
  pon('nucleo.horda', d.criaturas.mobs['minecraft:zombie'].nucleo.chance, 'pct', 'Chance de Mutant Core de un zombi común en noche de horda')
  pon('infeccion.etapas', i.etapas, 'n', 'Etapas de la infección'); pon('infeccion.etapa', i.etapa_s, 'min', 'Minutos por etapa'); pon('infeccion.total', i.etapa_s * i.etapas, 'min', 'Minutos desde el contagio hasta el final'); pon('infeccion.resistencia', i.resistencia_jugador, 'pct', 'Resistencia base del jugador al contagio')
  i.contagian.forEach(c => pon(`infeccion.chance.${c.mob}`, c.chance, 'pct', 'Chance de contagio de ' + c.mob)); pon('infeccion.menos_por_cura', i.menos_tiempo_por_cura, 'pct', 'Cuánto se acorta la próxima infección por cada cura con manzana dorada común')
  i.inmunidad.forEach(c => pon(`inmunidad.${c.item}`, c.segundos, 'min', 'Minutos de inmunidad de ' + c.item))
  pon('ruido.disparo', s.ruido.disparo, 'n', 'Bloques a los que se oye un disparo'); pon('ruido.silenciado', s.ruido.disparo_silenciado, 'n', 'Bloques a los que se oye un disparo con silenciador'); pon('ruido.romper', s.ruido.romper_bloque, 'n', 'Bloques a los que se oye romper un bloque'); pon('ruido.puerta', s.ruido.puerta, 'n', 'Bloques a los que se oye una puerta'); pon('ruido.pasos', s.ruido.pasos, 'n', 'Bloques a los que se oyen los pasos'); pon('ruido.agachado', 1 - s.ruido.agachado, 'pct', 'Cuánto menos ruido se hace agachado'); pon('ruido.motor', s.ruido.motor, 'n', 'Bloques a los que se oye un motor'); pon('ruido.explosion', s.ruido.explosion, 'n', 'Bloques a los que se oye una explosión')
  pon('vista.alcance', s.vista.alcance, 'n', 'Bloques a los que ve un zombi'); pon('vista.agachado', 1 - s.vista.agachado, 'pct', 'Cuánto menos lejos te ven agachado'); pon('olor.vida', s.olor.vida_menor_a / 100, 'pct', 'Vida por debajo de la que te huelen'); pon('olor.alcance', s.olor.alcance, 'n', 'Bloques a los que huelen la sangre')
  pon('temperatura.inmune_inicio', s.inmunidad_temperatura_inicio_s, 'seg', 'Segundos sin frío ni calor al empezar'); pon('cantimplora.usos', s.cantimplora, 'n', 'Capacidad de la cantimplora'); pon('cantimplora.grande', s.cantimplora_grande, 'n', 'Capacidad de la cantimplora grande')
  pon('lazaro.desde', j.laboratorio.desde, 'n', 'Laboratory Zero: distancia mínima al inicio'); pon('lazaro.hasta', j.laboratorio.hasta, 'n', 'Laboratory Zero: distancia máxima al inicio')
  pon('paciente.vida', j.paciente_cero.vida, 'n', 'Vida de Patient Zero'); pon('paciente.dano', j.paciente_cero.dano, 'n', 'Daño de Patient Zero'); pon('paciente.tope_golpe', j.paciente_cero.dano_maximo_golpe, 'n', 'Daño máximo que recibe por golpe'); pon('paciente.tope_segundo', j.paciente_cero.dano_maximo_segundo, 'n', 'Daño máximo que recibe por segundo')
  pon('dron.tope_segundo', j.dron.dano_maximo_segundo, 'n', 'Daño máximo por segundo que recibe el dron'); pon('dron.arranque', j.dron.arranque_s, 'seg', 'Segundos que tarda en arrancar el dron')
  pon('armas.total', Object.keys(d.armas.armas).length, 'n', 'Armas de fuego del pack')
  for (const n of [1, 2, 3, 4]) pon(`armas.nivel_${n}`, Object.values(d.armas.armas).filter(a => a.nivel === n).length, 'n', `Armas de nivel ${n}`)
  pon('airdrop.espera', d.lugares.airdrop.espera_min * 60, 'min', 'Minutos entre airdrops pedidos por radio')
  pon('airdrop.espera_pedido', d.lugares.airdrop.espera_catalogo_min * 60, 'min', 'Minutos entre pedidos del catálogo de la torre de radio')
  // premios de la primera misión del libro, que se cobran al empezar
  d.misiones.capitulos[0].misiones[0].premios.filter(p => p.item).forEach(p => pon(`inicio.premio.${p.item}`, p.n, 'n', 'Cuántos da la primera misión del libro: ' + p.item))
  for (const t of d.misiones.capitulos[0].misiones.flatMap(m => m.tareas).filter(t => t.item && t.n > 1)) pon(`inicio.pide.${t.item}`, t.n, 'n', 'Cuántos pide el capítulo 0: ' + t.item)
  // llaves que pidió lore-historia para el resto de las páginas
  const cruda = d.agua.bebidas['minecraft:potion'].find(x => x.si?.Potion === 'minecraft:water'); const pura = d.agua.bebidas['legendarysurvivaloverhaul:purified_water_bottle'][0]; const r = d.reglas; const pr = d.propios
  pon('agua.cruda.agua', cruda.agua, 'n', 'Agua que da una botella sin tratar'); pon('agua.cruda.chance', cruda.efectos[0].chance, 'pct', 'Chance de que el agua sin tratar dé más sed'); pon('agua.pura.agua', pura.agua, 'n', 'Agua que da una botella purificada')
  pon('temperatura.inmune_muerte', s.inmunidad_temperatura_muerte_s, 'seg', 'Segundos sin frío ni calor después de morir'); pon('estacion.dias', r.estacion_dias, 'n', 'Días que dura cada estación')
  pon('ruido.cofre', s.ruido.cofre, 'n', 'Bloques a los que se oye abrir un cofre'); pon('ruido.voz', s.ruido.voz, 'n', 'Bloques a los que se oye la voz'); pon('ruido.comer', s.ruido.comer, 'n', 'Bloques a los que se oye comer'); pon('ruido.corriendo', s.ruido.corriendo - 1, 'pct', 'Cuánto más ruido hacen los pasos al correr'); pon('vista.linterna', s.vista.linterna, 'n', 'Bloques a los que se ve la luz de una linterna')
  pon('barricada.capas', pr.barricada_capas, 'n', 'Capas de una barricada entera'); pon('ultimine.bloques', r.minado_bloques, 'n', 'Bloques que se rompen de una vez, como máximo'); pon('pocion.balas', r.pocion_balas, 'n', 'Tiros que dura una poción puesta en un arma')
  for (const [k, x] of Object.entries(pr.caja_municion_pilas)) pon('caja.' + k, x, 'n', `Pilas de munición que guarda la Ammo Box de ${k}`)
  pon('torre.armas', r.torre.armas, 'n', 'Armas que lleva la Monitoring Tower'); pon('torre.radio', r.torre.alcance, 'n', 'Alcance de la torre, en bloques'); pon('torre.radio_max', r.torre.alcance_maximo, 'n', 'Alcance de la torre con la mejor mejora'); pon('torre.arriba', r.torre.arriba, 'n', 'Grados que la torre se inclina hacia arriba'); pon('torre.cerca', r.torre.cerca, 'n', 'Distancia hacia el costado, en bloques, a la que la torre apunta derecho hacia arriba')
  pon('proyecto.edificio', r.plano.edificio, 'pct', 'Chance de Blueprint al limpiar un edificio'); pon('proyecto.minijefe', r.plano.minijefe, 'pct', 'Chance de Blueprint de un minijefe')
  for (const n of [2, 3, 4, 5]) { pon(`elite.nivel_${n}`, f.elites.find(e => e.niveles[n - 1] > 0).dia, 'n', `Día en que empiezan los élites de nivel ${n}`); pon(`mundo.nivel_${n}`, f.niveles_mundo[n - 1].desde_dia, 'n', `Día en que el mundo sube solo al nivel ${n}`) }
  pon('botin.nivel_3_dia', d.botin.grupos.armas_t3[0].filas[0].condiciones.find(c => c.desde_dia).desde_dia, 'n', 'Día desde el que hay armas y munición de nivel 3 en cofres')
  const am = j.ultimo_amanecer; pon('amanecer.noches', am.noches, 'n', 'Noches del Last Dawn'); pon('amanecer.radio', am.radio, 'n', 'Bloques de la base de los que no hay que salir'); pon('amanecer.oleadas', am.oleadas, 'n', 'Oleadas por noche'); pon('amanecer.por_oleada', am.por_oleada, 'n', 'Zombis por oleada'); pon('paciente.pustulas', j.paciente_cero.pustulas, 'n', 'Pústulas de Patient Zero')
  pon('ngplus.vida', f.ng_plus.vida, 'pct', 'Vida extra en NG+'); pon('ngplus.dano', f.ng_plus.dano, 'pct', 'Daño extra en NG+'); pon('ngplus.elite', f.ng_plus.elite, 'pct', 'Chance de élite en NG+')
  const pedido = d.lugares.airdrop; pon('radio.puntos_maximos', pedido.puntos_maximos, 'n', 'Puntos que puede costar un pedido de la torre de radio'); pon('radio.puntos_minimos', pedido.puntos_minimos, 'n', 'Puntos que tiene que costar por lo menos un pedido de la torre de radio')
  for (const p of [10, 50, 100]) pon(`radio.pedido.${p}`, Math.min(pedido.oleadas, p / 10) * (pedido.por_oleada + pedido.mas_por_nivel * (p / 10 - 1)), // el mod manda una oleada por nivel, hasta el tope
    'n', `Zombis que trae un pedido de ${p} puntos`)
  pon('corazon.pieza.tope', r.corazones.pieza, 'n', 'Corazones que se pueden sumar con Heart Piece'); pon('corazon.eterno.da', pr.corazones.eterno_da, 'n', 'Corazones que da un Eternal Heart'); pon('corazon.eterno.chance', r.corazones.cabana, 'pct', 'Chance de Eternal Heart en el cofre de una cabaña abandonada'); pon('corazon.contenedor.tope', pr.corazones.contenedor_tope, 'n', 'Corazones que se pueden sumar con Heart Container')
  pon('radio.torres', Math.max(...d.misiones.capitulos.flatMap(c => c.misiones).flatMap(m => m.tareas).map(t => Number(/^torre_(\d+)$/.exec(t.etapa ?? '')?.[1] ?? 0))), 'n', 'Torres de radio que pide la triangulación')
  pon('estacion.hordas', r.estacion_dias / h.cada_dias, 'n', 'Hordas que caben en una estación'); pon('anio.dias', r.estacion_dias * 4, 'n', 'Días que dura un año')
  pon('lluvia.apaga', r.lluvia.apaga, 'pct', 'Cuánto apaga la lluvia el ruido que oyen los zombis'); pon('lluvia.tormenta', r.lluvia.tormenta, 'pct', 'Lo mismo con tormenta')
  pon('fogata.segundos', r.fogata_ticks / 20, 'seg', 'Segundos que tarda una fogata en hervir una botella')
  pon('cinta.arregla', r.cinta.arregla, 'pct', 'Desgaste que quita la cinta adhesiva'); pon('cinta.veces', r.cinta.veces, 'n', 'Veces que se puede encintar la misma herramienta')
  pon('desarme.suave', r.desarme.suave, 'n', 'Bloques a los que se oye desmontar con herramienta silenciosa'); pon('desarme.medio', r.desarme.medio, 'n', 'Bloques a los que se oye desmontar con palanca, martillo o hacha'); pon('desarme.golpe', r.desarme.golpe, 'n', 'Bloques a los que se oye romper un mueble a golpes')
  pon('cinturon.trabajo', r.cinturon['kubejs:work_belt'], 'n', 'Lugares que suma el cinturón de trabajo'); pon('cinturon.militar', r.cinturon['kubejs:military_belt'], 'n', 'Lugares que suma el cinturón militar')
  pon('dron_vigia.minutos', r.dron.bateria_s, 'min', 'Minutos de vuelo del dron de reconocimiento'); pon('dron_vigia.alcance', r.dron.alcance, 'n', 'Bloques a los que llega el dron de reconocimiento')
  pon('armas.retiradas', d.armas.retiradas.length, 'n', 'Armas que ya no se fabrican')
  pon('agarre.desde_dia', r.agarre.desde_dia, 'n', 'Día desde el que un zombi común puede agarrar'); pon('agarre.segundos', r.agarre.segundos, 'n', 'Segundos para soltarse de un agarre'); pon('zombi.armado_dia', r.armados_desde_dia, 'n', 'Día desde el que los zombis pueden llevar un arma en la mano')
  pon('infestado.comun', r.infestado.comun, 'n', 'Zombis que despierta un cofre común de un edificio infestado'); pon('infestado.fuerte', r.infestado.fuerte, 'n', 'Lo mismo con el cofre de una comisaría, un lugar militar, un laboratorio, una caja fuerte o un escondite')
  pon('parada.minutos', r.parada.minutos, 'n', 'Minutos sin zombis cerca y sin daño por clima al despertar en Larkin'); pon('parada.bloques', r.parada.bloques, 'n', 'Bloques sin zombis alrededor de la parada en esos minutos')
  pon('pack.ram', r.ram_mb / 1024, 'n', 'GB de memoria recomendados')
  const c = d.clases; pon('clases.total', c.clases.length, 'n', 'Clases que se pueden elegir'); pon('clases.extras', c.extras.length, 'n', 'Extras de la pantalla de clases'); pon('clases.puntos', c.puntos, 'n', 'Puntos para extras al elegir la clase'); pon('clases.compras', c.maximo_compras, 'n', 'Puntos que se pueden comprar'); pon('clases.espera', c.espera_dias, 'n', 'Días del juego entre dos cambios de clase')
  pon('carne.recetas', d.recetas.recetas.filter(r => r.archivo === 'carne_podre.js').length, 'n', 'Recetas del pack para aprovechar la carne podrida')
  return { fuentes: ['wiki/datos/*.json'], valores: v }
}

const num = (n, i) => new Intl.NumberFormat(i, { maximumFractionDigits: 2, useGrouping: 'always' }).format(n)
const LOC = { en_us: 'en-US', es_es: 'es-ES', pt_br: 'pt-BR' }
export function formatea ({ valor, formato }, idioma) {
  const l = LOC[idioma]
  if (formato === 'txt') return String(valor)
  if (formato === 'pct') return num(valor * 100, l) + (idioma === 'es_es' ? '\u00a0%' : '%')
  if (formato === 'min') return num(valor / 60, l)
  if (formato === 'hora') return String(Math.floor(valor)).padStart(2, '0') + ':' + String(Math.round(valor % 1 * 60)).padStart(2, '0')
  return num(valor, l)
}

export function llavesMd (v, d) {
  const U = { min: 'minutos', seg: 'segundos', pct: 'porcentaje, ya con su signo', hora: 'hora', txt: 'texto', n: 'número' }
  let t = '# Llaves para los textos\n\nGenerado por `wiki/extraer/extraer.mjs`; no editar. Se escribe `{llave}` y sale el valor en el formato del idioma. La unidad (minutos, bloques) se escribe en el texto.\n\n| Llave | Hoy vale | Es | Qué es |\n|---|---|---|---|\n'
  for (const [k, x] of Object.entries(v.valores)) t += `| \`{${k}}\` | ${formatea(x, 'es_es')} | ${U[x.formato]} | ${x.que} |\n`
  t += '\n## Teclas\n\nSolo las que el pack cambia. `{tecla:key...}`\n\n| Llave | Tecla | Acción |\n|---|---|---|\n'
  for (const [k, x] of Object.entries(d.teclas.teclas)) if (d.nombres.teclas[k] && !x.tecla.endsWith('unknown')) t += `| \`{tecla:${k}}\` | ${teclaTexto(x)} | ${d.nombres.teclas[k].es_es} |\n`
  t += '\n## Criaturas\n\n`{mob:id}`\n\n| Id | Inglés | Español | Portugués |\n|---|---|---|---|\n'
  for (const [k, x] of Object.entries(d.nombres.mobs)) t += `| \`${k}\` | ${x.en_us} | ${x.es_es} | ${x.pt_br} |\n`
  return t + '\n## Objetos\n\n`{item:id}` con cualquier id del juego. Los nombres están en `nombres.json`; si falta uno, se agrega solo al volver a generar.\n'
}
export const teclaTexto = x => (x.con ? { ALT: 'Alt', CONTROL: 'Ctrl', SHIFT: 'Shift' }[x.con] + ' + ' : '') + x.tecla.replace(/^key\.(keyboard|mouse)\./, '').split('.').map(p => p.length === 1 ? p.toUpperCase() : p[0].toUpperCase() + p.slice(1)).join(' ')
