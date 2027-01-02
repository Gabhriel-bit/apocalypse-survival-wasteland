// SÓ NO SERVIDOR DE TESTE. Tiros ao longe no Rhino do pack: a série sai, o ponto fica onde deve, a escuta é chamada só quando atrai, e nada soa com cena ou horda.
intSuite('tiros', c => {
  var v = c.v, s = c.server, X = 2352, Z = 2112, p = [], eu = () => [{ p: INT.bots.tiros, x: Number(INT.bots.tiros.x), z: Number(INT.bots.tiros.z) }]
  p.push([0, () => { intPlataforma(s, X, 160, Z, 7); intBot(s, 'tiros', X, 160, Z); v.n = 0; v.ouve = (srv, d) => { v.n++; v.d = d }; global.DISPAROS.oyen.push(v.ouve) }])
  p.push([20, () => {
    var a = global.tirosSoa(s, eu(), 'dois', false), b = global.tirosSoa(s, eu(), 'cerco', true), k
    c.ok('a série de longe tem lugar', a != null); c.igual('a de longe não chama ninguém e a de perto chama uma vez', v.n, 1)
    if (b) { k = Math.sqrt(Math.pow(b.x - X, 2) + Math.pow(b.z - Z, 2)); c.ok('a de perto fica entre 88 e 162 blocos', k > 88 && k < 162, Math.round(k)); c.igual('leva a dimensão', String(v.d.dim), 'minecraft:overworld'); c.igual('alcance combinado', Number(v.d.alcance), 96) }
    c.igual('fica guardada a última', Number(global.DISPAROS.ultimo.x), b ? b.x : 0)
    PS.fingeHorda = true; c.igual('em noite de horda não', String(global.tirosAgora(s).nao), 'horda'); PS.fingeHorda = undefined
    // quem chama é o bot: ele acabou de entrar e ainda não tem os dez minutos jogados, e pelo console o comando não acha ninguém em volta
    global.DISPAROS.ultimo = null; s.runCommandSilent('execute as ' + String(INT.bots.tiros.username) + ' run apoc_disparo um_so longe')
    c.igual('o comando toca a série pedida', global.DISPAROS.ultimo ? Number(global.DISPAROS.ultimo.dura) : 0, 20); c.igual('e a de longe não chama ninguém', v.n, 1)
  }])
  p.push([5, () => { var i = global.DISPAROS.oyen.indexOf(v.ouve); if (i >= 0) global.DISPAROS.oyen.splice(i, 1); intSai(s, 'tiros') }])
  return p
})
