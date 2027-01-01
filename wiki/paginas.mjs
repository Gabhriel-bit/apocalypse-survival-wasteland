// Orden, grupo y dirección de cada página. Una página existe en el sitio cuando existe su CSV en wiki/textos.
const p = (id, grupo, en, pt, mas) => ({ id, grupo, slug: { en_us: en, es_es: id, pt_br: pt }, ...mas })
// Dirección externa que los textos nombran como si fuera una página: [GitHub](errores). Es la única que hay.
export const EXTERNOS = { errores: 'https://github.com/Gabhriel-bit/apocalypse-survival-wasteland/issues' }
export const PAGINAS = [
  p('inicio', null, 'index', 'index', { slug: { en_us: 'index', es_es: 'index', pt_br: 'index' } }),
  p('primeros-10-minutos', 'empezar', 'first-10-minutes', 'primeiros-10-minutos'),
  p('primera-horda', 'empezar', 'first-horde', 'primeira-horda'),
  p('clases', 'empezar', 'classes', 'classes'),
  p('personajes-y-oficios', 'empezar', 'characters-and-trades', 'personagens-e-oficios'),
  p('comida-y-agua', 'sobrevivir', 'food-and-water', 'comida-e-agua'),
  p('clima-y-radiacion', 'sobrevivir', 'weather-and-radiation', 'clima-e-radiacao'),
  p('ruido-y-luz', 'sobrevivir', 'noise-and-light', 'barulho-e-luz'),
  p('infeccion', 'sobrevivir', 'infection', 'infeccao'),
  p('armas', 'sobrevivir', 'guns', 'armas'),
  p('armaduras-y-escudos', 'sobrevivir', 'armor-and-shields', 'armaduras-e-escudos'),
  p('muerte-y-radios', 'sobrevivir', 'death-and-radios', 'morte-e-radios'),
  p('zombis', 'mundo', 'zombies', 'zumbis'),
  p('jefes', 'mundo', 'bosses', 'chefes'),
  p('hordas-y-dias', 'mundo', 'hordes-and-days', 'hordas-e-dias'),
  p('mapa-y-lugares', 'mundo', 'map-and-places', 'mapa-e-lugares'),
  p('botin', 'mundo', 'loot', 'saque'),
  p('vehiculos', 'mundo', 'vehicles', 'veiculos'),
  p('mesas-y-maquinas', 'mundo', 'workstations-and-machines', 'mesas-e-maquinas'),
  p('progresion', 'mundo', 'progression', 'progressao'),
  p('recetas', 'mundo', 'recipes', 'receitas'),
  p('instalar', 'jugar', 'install', 'instalar'),
  p('multijugador', 'jugar', 'multiplayer', 'multijogador'),
  p('servidor', 'jugar', 'server', 'servidor'),
  p('problemas', 'jugar', 'common-problems', 'problemas-comuns'),
  p('creditos', 'jugar', 'credits', 'creditos'),
  p('historia', 'historia', 'story', 'historia') // pública, con la trama tapada: nada de adentro queda en la página hasta abrirlo
]
// Páginas de criatura: mob-<nombre> -> id del juego. Cuelgan de "zombis" en el menú.
export const MOBS = {
  'mob-zombi-comun': 'minecraft:zombie', 'mob-husk': 'minecraft:husk', 'mob-ahogado': 'minecraft:drowned', 'mob-aldeano-zombi': 'minecraft:zombie_villager',
  'mob-jugador-zombi': 'hordes:zombie_player', 'mob-burned': 'rottencreatures:burned', 'mob-frostbitten': 'rottencreatures:frostbitten', 'mob-swampy': 'rottencreatures:swampy',
  'mob-undead-miner': 'rottencreatures:undead_miner', 'mob-mummy': 'rottencreatures:mummy', 'mob-zombie-lackey': 'rottencreatures:zombie_lackey', 'mob-zap': 'rottencreatures:zap',
  'mob-immortal': 'rottencreatures:immortal', 'mob-dead-beard': 'rottencreatures:dead_beard', 'mob-crawler': 'mutantszombies:crawler', 'mob-blister-zombie': 'mutantszombies:blister_zombie',
  'mob-split-head-zombie': 'mutantszombies:split_head_zombie', 'mob-spitter': 'mutantszombies:spitter', 'mob-zombie-brute': 'mutantszombies:zombie_brute', 'mob-mutant-zombie': 'mutantszombies:mutant_zombie',
  'mob-rotten-mutant': 'mutantszombies:rotten_mutant', 'mob-mutant-brute': 'mutantszombies:mutant_brute', 'mob-mutant-zombie-grande': 'mutantmonsters:mutant_zombie'
}
const MOB_EN = { 'mob-zombi-comun': 'mob-zombie', 'mob-ahogado': 'mob-drowned', 'mob-aldeano-zombi': 'mob-zombie-villager', 'mob-jugador-zombi': 'mob-player-zombie', 'mob-mutant-zombie-grande': 'mob-giant-mutant-zombie' }
const MOB_PT = { 'mob-zombi-comun': 'mob-zumbi-comum', 'mob-ahogado': 'mob-afogado', 'mob-aldeano-zombi': 'mob-aldeao-zumbi', 'mob-jugador-zombi': 'mob-jogador-zumbi' }
for (const [id, mob] of Object.entries(MOBS)) PAGINAS.splice(PAGINAS.findIndex(x => x.id === 'jefes'), 0, p(id, 'mundo', MOB_EN[id] ?? id, MOB_PT[id] ?? id, { mob, padre: 'zombis' }))
export const GRUPOS = ['empezar', 'sobrevivir', 'mundo', 'jugar', 'historia']
export const CARPETAS = { en_us: 'en', es_es: 'es', pt_br: 'pt' }
export const HTML_LANG = { en_us: 'en', es_es: 'es', pt_br: 'pt-BR' }
// Bloques que el sitio agrega a los textos: [clave después de la que van, [tipo, fila de _interfaz], ...]. Así los CSV de lore no cambian.
export const AGREGA = {
  'mob-zombi-comun': [['crece.p', ['datos:dificultad_por_dia', 't.tit_dificultad']], ['resumen.sol', ['datos:mob_base', 't.tit_base'], ['datos:mob_en_horda', 't.tit_en_horda']]],
  'mapa-y-lugares': [['bajada', ['img:ciudad', 'ui.foto_ciudad']]],
  'armaduras-y-escudos': [['escudo.p', ['datos:escudos', 't.tit_escudos']], ['extra.mochila', ['h2', 't.tit_armaduras'], ['datos:armaduras']]],
  armas: [['torre.aviso', ['h2', 't.tit_mano'], ['datos:armas_de_mano']]],
  'comida-y-agua': [['tabla', ['h2', 't.tit_comidas'], ['datos:comidas']]],
  'primeros-10-minutos': [
    ['antes.escucha', ['datos:misiones_dia_cero', 't.tit_dia_cero']],
    ['mordida.p', ['h2', 'ui.mira'], ['lista', 'ui.p.vida'], ['lista', 'ui.p.agua'], ['lista', 'ui.p.hambre'], ['consejo', 'ui.p.quieto']]
  ]
}
export const ALIAS = { 'img:mob-zombi-comun': 'img:mob/minecraft_zombie', 'datos:suelta.minecraft:zombie': 'datos:mob_botin' }
