// Integração: a classe se escolhe uma vez só, no ônibus. Jogadores conectados sem classe, com classes.js de verdade.
// Rodar: roda.py --raiz <worktree> --suites cine,onibus   (usa as funções ic* de zz_int_75_cine.js)

intSuite('onibus', c => {
  var X = 500, Y = 200, Z = 500, L = c.level, S = c.server, D = 'minecraft:', C = X - 24, K = Z - 24
  // como intBot, mas sem escolher a classe por ele
  var entra = (nome, dx) => {
    var id = INT_UUID.nameUUIDFromBytes(Java.loadClass('java.lang.String').valueOf('OfflinePlayer:' + nome).getBytes('UTF-8'))
    var p = new INT_ServerPlayer(S, S.overworld(), new INT_Perfil(id, nome))
    S.getPlayerList().placeNewPlayer(INT_Canal.liga(new INT_Connection(INT_Fluxo.SERVERBOUND)), p)
    INT.bots[nome] = p
    p.setGameMode('survival')
    if (dx !== undefined) { intLeva(p, X + dx, Y, Z); if (clsMemDe(p).pendente) clsMemDe(p).lugar = [X + dx + 0.5, Y, Z + 0.5] }
    p.setOnGround(true)
    return p
  }
  var perto = (p, q) => Math.abs(Number(p.getX()) - q.x) < 0.3 && Math.abs(Number(p.getZ()) - q.z) < 0.3
  return [
    [0, () => {
      CINES.MAX = 2
      intPlataforma(S, X, Y, Z, 30)
      intDia(S, 0, 1000)
      intLimpa(L, X, Y, Z, 34)
      S.persistentData.remove(CLAR.PD)
      c.v.valle = global.valleLugares; global.valleLugares = null
      c.v.a = entra('BotNovoA', 0); c.v.b = entra('BotNovoB', 4)
      c.ok('entram sem classe', clsClasse(c.v.a) == '' && clsClasse(c.v.b) == '')
      c.ok('a tela de classes espera o ônibus', global.cineFalta(c.v.a) && global.cineFalta(c.v.b))
      icManda(c.v.a, { a: 'listo' }); icManda(c.v.b, { a: 'listo' })
    }],
    // ---------- dois ao mesmo tempo; os quatro sem classe ----------
    [30, () => {
      c.ok('os dois veem o ônibus ao mesmo tempo', icCena(c.v.a) !== undefined && icCena(c.v.a).cena == 'bus' && icCena(c.v.b) !== undefined && icCena(c.v.b).cena == 'bus')
      ;['ex_con', 'carpenter', 'electrician', 'diner_cook', 'astronauta'].forEach(i => icManda(c.v.a, { a: 'elige', i: i }))
      c.igual('quem não tem classe não pode ser escolhido', global.cinePersonaje(c.v.a), '')
      c.ok('sem escolher no ônibus não há classe', clsClasse(c.v.a) == '' && global.cineFalta(c.v.a))
      // sair no meio, sem escolher
      intSai(S, 'BotNovoB')
      // fechar a tela sem escolher (pular)
      icManda(c.v.a, { a: 'fim', modo: 'salta' })
    }],
    [130, () => {
      c.ok('pular sem escolher mostra o ônibus de novo', icCena(c.v.a) !== undefined && !icCena(c.v.a).fin && icCena(c.v.a).cena == 'bus')
      c.v.b = entra('BotNovoB', 4)
      c.ok('quem se desconectou no meio volta sem classe', clsClasse(c.v.b) == '' && global.cineFalta(c.v.b))
      icManda(c.v.b, { a: 'listo' })
    }],
    [30, () => {
      c.ok('e vê o ônibus de novo', icCena(c.v.b) !== undefined && icCena(c.v.b).cena == 'bus')
      icManda(c.v.a, { a: 'elige', i: 'medic' }); icManda(c.v.a, { a: 'elige', i: 'miner' })
      c.igual('escolhe uma vez só', global.cinePersonaje(c.v.a), 'medic')
      icManda(c.v.b, { a: 'elige', i: 'medic' })
      c.igual('dois podem ter a mesma classe', global.cinePersonaje(c.v.b), 'medic')
      c.ok('a tela de classes abre nos extras, com a classe do ônibus', !global.cineFalta(c.v.a) && clsPersona(c.v.a) == 'medic')
      // ---------- descida em Larkin ----------
      c.igual('sem Larkin a descida usa o cenário', global.cineBaja(c.v.a, icCena(c.v.a)), false)
      var poe = (x, z, id) => { var g = clarGira(1, x, z); L.getBlock(C + g[0], Y - 1, K + g[1]).set(id) }
      CLAR.X.forEach(x => CLAR.Z.forEach(z => poe(x, z, D + 'coarse_dirt')))
      poe(CLAR.YO[0], CLAR.YO[1] + 1, D + 'dirt_path')
      var r = clarEn(L, [C, K])
      c.ok('reconhece a parada pelo chão', r != null && r.v == 1 && r.n == 48 && r.y == Y, JSON.stringify(r))
      if (r == null) return
      clarGuarda(S, r)
      icCena(c.v.a).baja = false
      icManda(c.v.a, { a: 'baja' })
      c.v.q = { x: icCena(c.v.a).p[0], z: icCena(c.v.a).p[2] }
      var t = clarGira(1, CLAR.TORRE[0], CLAR.TORRE[1]), g = Number(c.v.a.getYaw()) * 3.14159265 / 180, dx = C + t[0] + 0.5 - c.v.q.x, dz = K + t[1] + 0.5 - c.v.q.z
      c.ok('acorda olhando para a torre', (-Math.sin(g) * dx + Math.cos(g) * dz) / Math.sqrt(dx * dx + dz * dz) > 0.98, c.v.a.getYaw())
    }],
    [10, () => {
      c.ok('acorda em Larkin, na marca dele', c.v.q !== undefined && Math.abs(c.v.q.x - X) + Math.abs(c.v.q.z - Z) > 1 && perto(c.v.a, c.v.q), c.v.a.getX() + ' ' + c.v.a.getZ())
      icManda(c.v.a, { a: 'fim', modo: 'vista' }); icManda(c.v.b, { a: 'fim', modo: 'vista' })
    }],
    // ---------- os 3 pontos, logo depois ----------
    [130, () => {
      c.ok('REGRESSÃO: enquanto escolhe os extras continua em Larkin', perto(c.v.a, c.v.q), c.v.a.getX() + ' ' + c.v.a.getZ())
      c.igual('ainda não leva dano', icBate(c.v.a), 0)
      c.ok('outra classe não é aceita', clsEscolhe(c.v.a, 'miner', ['critical_eye', 'lucky']) != null && clsClasse(c.v.a) == '')
      intSai(S, 'BotNovoB')        // sai antes de gastar os pontos
      c.igual('gasta os pontos', String(clsEscolhe(c.v.a, 'medic', ['critical_eye', 'lucky'])), 'null')
      c.ok('fica com a classe do ônibus e o kit dela', clsClasse(c.v.a) == 'medic' && intConta(c.v.a, 'legendarysurvivaloverhaul:bandage') == 4, intConta(c.v.a, 'legendarysurvivaloverhaul:bandage'))
    }],
    [10, () => {
      c.ok('com a classe, joga normal até a meia-noite', icBate(c.v.a) > 0 && !global.cineOcupado(c.v.a) && icEspera(c.v.a) !== undefined && icEspera(c.v.a).noche === true)
      c.v.b = entra('BotNovoB', 4)
      icManda(c.v.b, { a: 'listo' })
      c.ok('quem saiu antes dos pontos volta direto aos extras, sem ônibus', clsClasse(c.v.b) == '' && clsPersona(c.v.b) == 'medic' && !global.cineFalta(c.v.b) && icEspera(c.v.b).cena === undefined)
      intSai(S, 'BotNovoB'); intSai(S, 'BotNovoA')
    }],
    // ---------- mundos antigos ----------
    [5, () => {
      c.v.v = intBot(S, 'BotVelho', X, Y, Z)       // já tem classe
      icManda(c.v.v, { a: 'listo' })
      c.v.s = entra('BotSemClasse', 4)             // jogava antes, sem classe
      cineDados(c.v.s).putInt('opening', 1)
      icManda(c.v.s, { a: 'listo' })
    }],
    [30, () => {
      c.ok('quem já tem classe não é perguntado de novo', clsClasse(c.v.v) != '' && icCena(c.v.v) === undefined && icEspera(c.v.v) === undefined && !global.cineFalta(c.v.v))
      c.ok('quem jogava sem classe usa a tela de sempre', !global.cineFalta(c.v.s) && clsPersona(c.v.s) == '')
      c.igual('e escolhe a que quiser', String(clsEscolhe(c.v.s, 'miner', ['critical_eye', 'lucky'])), 'null')
      intSai(S, 'BotVelho'); intSai(S, 'BotSemClasse')
      // ---------- quem entra num mundo que já passou da primeira noite ----------
      intDia(S, 3, 1000)
      c.v.t = entra('BotTarde', -3)
      icManda(c.v.t, { a: 'listo' })
    }],
    [30, () => {
      c.ok('quem chega tarde também vê o ônibus', icCena(c.v.t) !== undefined && icCena(c.v.t).cena == 'bus')
      icManda(c.v.t, { a: 'elige', i: 'miner' })
      icManda(c.v.t, { a: 'fim', modo: 'vista' })
      c.ok('e não fica esperando The Last Watch', icEspera(c.v.t) === undefined && Number(cineDados(c.v.t).getInt('opening')) == 1)
      intSai(S, 'BotTarde')
    }],
    [2, () => {
      c.ok('sem jogadores não sobra nenhuma cena', Object.keys(CINES.s).length == 0 && Object.keys(CINES.pend).length == 0)
      CINES.MAX = 0
      S.persistentData.remove(CLAR.PD)
      global.valleLugares = c.v.valle
      intDia(S, 0, 1000)
    }]
  ]
})
