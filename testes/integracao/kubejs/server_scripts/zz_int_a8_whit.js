// priority: -18
// SÓ NO SERVIDOR DE TESTE. A8 The Order y A3 Pickering: las dos pruebas, el uniforme una sola vez, y que nada se adelante.
function iwUniformes(c) { return intPerto(c.level, IPX, IPY, IPZ, 40).filter(e => e.getTags().contains('apoc_whit')).length }
// primero sale lo que la historia principal tenga pendiente con esa persona: se habla hasta que llega la pregunta de la misión
function iwElige(c, p, id, cual) { for (var i = 0; i < 14 && !/^(whit|polka)_/.test(String(hwCtx(p).pregunta || '')); i++) { hwCtx(p).pregunto -= 5000; global.histUsa(p, 'habla', id, false) } hwCtx(p).pregunto -= 5000; global.histUsa(p, 'habla', id, cual == 1) }
// la misma planilla también es de la historia principal (a6_lista): el primer clic puede ser suyo
intSuite('whit_orden', c => [
  [0, () => { irPrepara(c, 'iwaa'); c.server.persistentData.remove('apoc_sec_whit'); global.histSitio = (s, id) => id == 'boyle' ? { x: IPX + 0.5, y: IPY, z: IPZ + 14.5, lugar: 'prision' } : null; global.histUsa(c.v.a, 'usa', 'whit_termo', false); c.ok('antes del acto 9 no hay papel', !ismHecho(c.v.a, 'whit_paper')); inHaz(c.v.a, 'a9_lista') }],
  [5, () => { global.histUsa(c.v.a, 'usa', 'whit_termo', false); c.ok('lee la orden', ismHecho(c.v.a, 'whit_paper')); global.histUsa(c.v.a, 'habla', 'boyle', false); c.ok('sin una prueba Boyle no pregunta', hwCtx(c.v.a).pregunta != 'whit_boyle'); ismHasta(c.v.a, 'farrow', 'whit_witness'); c.ok('Farrow es una prueba', ismHecho(c.v.a, 'whit_witness')) }],
  [5, () => { global.histUsa(c.v.a, 'usa', 'lista_412', false); c.ok('la planilla ya no hace falta', !ismHecho(c.v.a, 'whit_list')); iwElige(c, c.v.a, 'boyle', 0); c.igual('la lee en voz alta', SC.dato(c.v.a, 'whit'), 'lee'); c.igual('el pase', intConta(c.v.a, 'securitycraft:keycard_lv3'), 1) }],
  [90, () => { c.igual('el uniforme colgado', iwUniformes(c), 1); c.v.b = intBot(c.server, 'iwab', IPX + 4, IPY, IPZ + 18); ismOlvida(c, c.v.b); inHaz(c.v.b, 'a9_lista'); global.histUsa(c.v.b, 'usa', 'whit_termo', false); for (var i = 0; i < 3 && !ismHecho(c.v.b, 'whit_list'); i++) global.histUsa(c.v.b, 'usa', 'lista_412', false); iwElige(c, c.v.b, 'boyle', 1); c.igual('el segundo jugador, con la planilla, y se la guarda', SC.dato(c.v.b, 'whit'), 'guarda') }],
  [90, () => { c.igual('sigue habiendo un solo uniforme', iwUniformes(c), 1); intPerto(c.level, IPX, IPY, IPZ, 40).forEach(e => { if (e.getTags().contains('apoc_whit')) e.discard() }); c.server.persistentData.remove('apoc_sec_whit'); irFin(c, ['iwaa', 'iwab']) }]
])
intSuite('polka_cinta', c => [
  [0, () => { irPrepara(c, 'iwac'); inHaz(c.v.a, 'a1_cinta_2') }],
  [50, () => { c.ok('oye el hueco', ismHecho(c.v.a, 'polka_hole')); inHaz(c.v.a, 'a3_pickering'); iwElige(c, c.v.a, 'pickering', 1); c.igual('la guarda', SC.dato(c.v.a, 'polka'), 'espera'); inHaz(c.v.a, 'a2_clics'); global.histUsa(c.v.a, 'habla', 'pickering', false); c.ok('cuenta lo de los domingos', ismHecho(c.v.a, 'polka_clicks')); global.histUsa(c.v.a, 'habla', 'pickering', false); c.ok('no habla del resto antes del acto 8', !ismHecho(c.v.a, 'polka_whole') && hwCtx(c.v.a).pregunta != 'polka_whole'); inHaz(c.v.a, 'a8_pickering') }],
  [5, () => { iwElige(c, c.v.a, 'pickering', 0); c.igual('la oye entera', SC.dato(c.v.a, 'polka_fin'), 'entera'); c.igual('la radio, una vez', intConta(c.v.a, 'nolandoapocalypse:radio'), 1); global.histUsa(c.v.a, 'habla', 'pickering', false); c.igual('no se repite', intConta(c.v.a, 'nolandoapocalypse:radio'), 1); irFin(c, ['iwac']) }]
])
