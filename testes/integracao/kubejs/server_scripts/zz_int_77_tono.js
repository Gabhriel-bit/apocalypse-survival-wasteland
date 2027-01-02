// Integração: The Tone, na primeira noite de horda. Rodar: roda.py --raiz <worktree> --suites cine,tono   (usa as funções ic* de zz_int_75_cine.js)

intSuite('tono', c => {
  var X = 600, Y = 200, Z = 600, L = c.level, S = c.server, D = 'minecraft:'
  var tocou = p => Number(cineDados(p).getInt('tone')) == 1
  // graus entre para onde o mob olha e onde está o jogador
  var desvio = (e, p) => { var a = Math.atan2(-(Number(p.getX()) - Number(e.getX())), Number(p.getZ()) - Number(e.getZ())) * 180 / 3.14159265; return Math.abs(((Number(e.getYaw()) - a) % 360 + 540) % 360 - 180) }
  return [
    [0, () => {
      intPlataforma(S, X, Y, Z, 16)
      intDia(S, 6, 17000)
      c.v.a = intBot(S, 'BotTom', X, Y, Z); c.v.b = intBot(S, 'BotMorto', X + 6, Y, Z)
      c.v.a.setOnGround(true)
      clsMemDe(c.v.a).pendente = false          // quem não escolheu a classe não é alvo de mob: na noite da horda todos já escolheram
    }],
    [30, () => { intDia(S, 6, 18000) }],
    [30, () => {
      c.ok('numa noite sem horda não toca', !tocou(c.v.a))
      intDia(S, 7, 17000)
      c.v.b.kill()
    }],
    [30, () => { c.ok('antes da hora não toca', !tocou(c.v.a)); intLimpa(L, X, Y, Z, 34); intDia(S, 7, 18000) }],
    [12, () => {
      c.ok('toca quando a horda começa', tocou(c.v.a))
      c.ok('quem está morto não a gasta', !tocou(c.v.b))
      c.ok('o jogador continua no controle', !global.cineOcupado(c.v.a) && !global.cineProtegido(c.v.a))
      intLimpa(L, X, Y, Z, 34)
      c.v.z = intMob(L, D + 'zombie', X, Y, Z + 9, {})
      c.v.s = intMob(L, D + 'zombie', X + 9, Y, Z, { NoAI: true, Rotation: [33.0, 0.0] })
      c.v.s.addTag('apoc_standing')
      c.v.giro = Number(c.v.s.getYaw())
    }],
    [60, () => {
      c.v.h = []
      c.ok('os infectados viram para o jogador', c.v.z.isAlive() && desvio(c.v.z, c.v.a) < 25, desvio(c.v.z, c.v.a))
      c.ok('quem está parado esperando não se mexe', Math.abs(Number(c.v.s.getYaw()) - c.v.giro) < 0.5)
    }],
    [2, () => { c.v.h.push(c.v.z.getTarget() == null ? "-" : String(c.v.z.getTarget().getUsername ? c.v.z.getTarget().getUsername() : c.v.z.getTarget())) }],
    [2, () => { c.v.h.push(c.v.z.getTarget() == null ? "-" : String(c.v.z.getTarget().getUsername ? c.v.z.getTarget().getUsername() : c.v.z.getTarget())) }],
    [2, () => { c.v.h.push(c.v.z.getTarget() == null ? "-" : String(c.v.z.getTarget().getUsername ? c.v.z.getTarget().getUsername() : c.v.z.getTarget())) }],
    [2, () => { c.v.h.push(c.v.z.getTarget() == null ? "-" : String(c.v.z.getTarget().getUsername ? c.v.z.getTarget().getUsername() : c.v.z.getTarget())) }],
    [2, () => { c.v.h.push(c.v.z.getTarget() == null ? "-" : String(c.v.z.getTarget().getUsername ? c.v.z.getTarget().getUsername() : c.v.z.getTarget())) }],
    [2, () => { c.v.h.push(c.v.z.getTarget() == null ? "-" : String(c.v.z.getTarget().getUsername ? c.v.z.getTarget().getUsername() : c.v.z.getTarget())) }],
    [2, () => { c.v.h.push(c.v.z.getTarget() == null ? "-" : String(c.v.z.getTarget().getUsername ? c.v.z.getTarget().getUsername() : c.v.z.getTarget())) }],
    [2, () => { c.v.h.push(c.v.z.getTarget() == null ? "-" : String(c.v.z.getTarget().getUsername ? c.v.z.getTarget().getUsername() : c.v.z.getTarget())) }],
    [2, () => { c.v.h.push(c.v.z.getTarget() == null ? "-" : String(c.v.z.getTarget().getUsername ? c.v.z.getTarget().getUsername() : c.v.z.getTarget())) }],
    [2, () => { c.v.h.push(c.v.z.getTarget() == null ? "-" : String(c.v.z.getTarget().getUsername ? c.v.z.getTarget().getUsername() : c.v.z.getTarget())) }],
    [0, () => {
      c.ok('e depois vão atrás dele', c.v.z.getTarget() == c.v.a, 'alvo a cada 2 ticks: ' + c.v.h.join(' ') + ', distância ' + c.v.z.distanceToEntity(c.v.a))
      c.ok('acaba sozinho', Object.keys(CTONO.v).length == 0)
      c.igual('a história pode pedir sem repetir', global.cineSolo(c.v.a, 'tone'), true)
      c.ok('e não toca de novo', Object.keys(CTONO.v).length == 0)
      intLimpa(L, X, Y, Z, 34)
      intSai(S, 'BotTom'); intSai(S, 'BotMorto')
      intDia(S, 0, 1000)
    }]
  ]
})
