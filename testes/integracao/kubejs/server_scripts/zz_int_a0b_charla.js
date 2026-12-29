// Integração: quem tem um passo que só abre dias depois não repete a última conversa da história: conta o que é seu.
// Achado na partida às cegas: Odell voltava a "You're up. Good." a cada clique. Kovalik, Tully e Sayre tinham a mesma espera.
const ICHARLA = { DE: { odell: 'a1_odell', kovalik: 'a3_kovalik', tully: 'a4_tully', sayre: 'a8_sayre' }, l: null }
intSuite('charla', c => {
  var S = c.server, passos = [[0, () => {
    intPlataforma(S, 900, 200, 900, 8); intDia(S, 1, 2000); c.v.a = intBot(S, 'BotCharla', 900, 200, 900); ismOlvida(c, c.v.a)
    var o = hwManda; c.v.volta = () => { hwManda = o }; hwManda = (p, d) => { if (ICHARLA.l && (d.a == 'dice' || d.a == 'falta')) ICHARLA.l.push(String(d.a == 'falta' ? 'falta ' + d.i : d.l)); return o(p, d) }
  }]]
  Object.keys(ICHARLA.DE).forEach(id => {
    passos.push([5, () => { ICHARLA.l = []; PS.habla(S, c.v.a, id, false); c.v.primeira = ICHARLA.l[0]; c.ok(id + ': a primeira conversa é a da história', ICHARLA.l.length == 1 && HWM.avance(hwCtx(c.v.a)).h[ICHARLA.DE[id]] !== undefined, JSON.stringify(ICHARLA.l)) }])
    for (var i = 0; i < 5; i++) passos.push([20, () => PS.habla(S, c.v.a, id, false)])
    passos.push([1, () => { var l = ICHARLA.l.slice(1), rep = l.filter(t => t == c.v.primeira).length; c.igual(id + ': não a repete em cinco cliques', rep, 0); c.ok(id + ': tem o que dizer (uma frase sua, ou o que falta levar)', l.length > 0, JSON.stringify(l)) }])
  })
  // o passo que espera continua lá: no dia 6 é a história que fala
  passos.push([1, () => { intDia(S, 6, 2000) }])
  passos.push([40, () => { hwCtx(c.v.a).desde = 0; ICHARLA.l = []; var a = hwManda, viu = null; hwManda = (p, d) => { if (d.a == 'pregunta') viu = String(d.q); return a(p, d) }; PS.habla(S, c.v.a, 'odell', false); hwManda = a; c.ok('no dia 6 Odell faz a pergunta dele', viu != null, viu) }])
  passos.push([1, () => { c.v.volta(); ICHARLA.l = null; ismOlvida(c, c.v.a); intSai(S, 'BotCharla') }])
  return passos
})
