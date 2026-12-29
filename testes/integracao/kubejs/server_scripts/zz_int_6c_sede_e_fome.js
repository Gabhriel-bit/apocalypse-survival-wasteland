// Integração: Diner Cook, Camel e Light Eater poupam 20% de cada pouquinho de sede ou fome que se gasta, e não quase tudo.
// O LSO soma cansaço por conta própria (0,05 de vez em quando, 0,5 por parte do corpo que cura): por isso se mede passo a passo e vale o do meio.
intSuite('sede_e_fome', c => {
  var X = 940, Y = 200, Z = 940, S = c.server, a = () => c.v.a, sede = () => clsJ().Sede.getThirstCapability(a()), CASOS = [['ninguem', 'athlete', []], ['diner_cook', 'diner_cook', []], ['camel', 'athlete', ['camel']], ['light_eater', 'athlete', ['light_eater']]]
  var le = () => [Number(sede().getThirstExhaustion()), Number(a().getFoodData().getExhaustionLevel())], meio = l => l.slice().sort((x, y) => x - y)[Math.floor(l.length / 2)]
  var passos = [[0, () => { intPlataforma(S, X, Y, Z, 6); intDia(S, 1, 6000); c.v.a = intBot(S, 'BotPoupa', X, Y, Z); c.v.r = {} }]]
  CASOS.forEach(q => {
    var de = [[], []], antes = null
    passos.push([5, () => { clsGrava(a(), q[1], q[2]); clsAplica(a()); a().setHealth(a().getMaxHealth()); S.runCommandSilent('effect give BotPoupa legendarysurvivaloverhaul:temperature_immunity 60 0 true') }])
    passos.push([20, () => { a().getFoodData().setFoodLevel(10) }])
    for (var n = 0; n < 61; n++) passos.push([2, () => {
      var v = le(); if (antes) [0, 1].forEach(i => { if (v[i] > antes[i]) de[i].push(v[i] - antes[i]) })      // o ponto gasto (menos 4) fica de fora
      antes = v; sede().setExhaustion(v[0] + 0.07); a().getFoodData().setExhaustion(v[1] + 0.07)
    }])
    passos.push([1, () => { c.v.r[q[0]] = de.map(l => Math.round(meio(l) * 1e5) / 1e5); console.info('[POUPA] ' + q[0] + ' ' + JSON.stringify(de.map(l => l.map(x => Math.round(x * 1e4) / 1e4)))) }])
  })
  passos.push([1, () => {
    var r = c.v.r, d = JSON.stringify(r), quase = (x, y) => Math.abs(x - y) < 0.001
    c.ok('sem classe nem extra gasta tudo', quase(r.ninguem[0], 0.07) && quase(r.ninguem[1], 0.07), d)
    c.ok('Diner Cook: 20% menos sede, a fome igual', quase(r.diner_cook[0], 0.056) && quase(r.diner_cook[1], 0.07), d)
    c.ok('Camel: 20% menos sede, a fome igual', quase(r.camel[0], 0.056) && quase(r.camel[1], 0.07), d)
    c.ok('Light Eater: 20% menos fome, a sede igual', quase(r.light_eater[1], 0.056) && quase(r.light_eater[0], 0.07), d)
    intSai(S, 'BotPoupa')
  }])
  return passos
})
