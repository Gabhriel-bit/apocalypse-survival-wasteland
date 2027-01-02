// Integração: a classe e os 3 pontos se escolhem uma vez só, dentro do ônibus. Jogadores conectados sem classe, com classes.js de verdade.
// Rodar: roda.py --raiz <worktree> --suites cine,onibus   (usa as funções ic* de zz_int_75_cine.js)

const ON_Stats = Java.loadClass('net.minecraft.stats.Stats')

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
  var PONTOS = 'critical_eye,lucky', sede = p => Java.loadClass('sfiomn.legendarysurvivaloverhaul.util.CapabilityUtil').getThirstCapability(p)
  var perto = (p, q) => Math.abs(Number(p.getX()) - q.x) < 0.3 && Math.abs(Number(p.getZ()) - q.z) < 0.3
  return [
    [0, () => {
      CINES.MAX = 2
      intPlataforma(S, X, Y, Z, 30)
      intDia(S, 0, 1000)
      intLimpa(L, X, Y, Z, 34)
      S.persistentData.remove(CLAR.PD)
      // sem Larkin até a suíte construir a sua: nem o mapa do vale nem a reserva de quando o mundo nasceu
      c.v.valle = global.valleLugares; global.valleLugares = () => 'null'       // com null em global o KubeJS dá NullPointerException ao ler
      c.v.antes = VD.antes; VD.antes = null
      c.v.a = entra('BotNovoA', 0); c.v.b = entra('BotNovoB', 4)
      c.ok('entram sem classe', clsClasse(c.v.a) == '' && clsClasse(c.v.b) == '')
      c.ok('os dois esperam o ônibus', global.cineFalta(c.v.a) && global.cineFalta(c.v.b))
      icManda(c.v.a, { a: 'listo' }); icManda(c.v.b, { a: 'listo' })
    }],
    // ---------- dois ao mesmo tempo; um nome que não existe ----------
    [30, () => {
      c.ok('os dois veem o ônibus ao mesmo tempo', icCena(c.v.a) !== undefined && icCena(c.v.a).cena == 'bus' && icCena(c.v.b) !== undefined && icCena(c.v.b).cena == 'bus')
      c.v.nove = global.CLASSES.CLASSES.map(k => String(k.id))
      c.igual('os nove assentos do ônibus são as nove classes', c.v.nove.length + ' ' + c.v.nove.filter(i => CELIGE.indexOf(i) < 0).join() + CELIGE.filter(i => c.v.nove.indexOf(i) < 0).join(), '9 ')
      ;['', 'astronauta', 'Ex_Con', 'ex-con', 'toString'].forEach(i => icManda(c.v.a, { a: 'elige', i: i, x: PONTOS }))
      c.igual('um nome que não existe não é aceito', global.cinePersonaje(c.v.a) + clsClasse(c.v.a), '')
      ;['', 'lucky', 'critical_eye,evasive', 'inventado,lucky,camel'].forEach(x => icManda(c.v.a, { a: 'elige', i: 'miner', x: x }))
      c.ok('sem gastar os 3 pontos não há classe', clsClasse(c.v.a) == '' && global.cineFalta(c.v.a) && global.cinePersonaje(c.v.a) == '')
      c.igual('escolhendo não leva dano', icBate(c.v.a), 0)
      c.v.a.getFoodData().setFoodLevel(9); sede(c.v.a).setHydrationLevel(7)
      // sair no meio, sem escolher
      intSai(S, 'BotNovoB')
      // fechar a tela sem escolher (pular)
      icManda(c.v.a, { a: 'fim', modo: 'salta' })
    }],
    [130, () => {
      c.ok('nem tem fome nem sede', Number(c.v.a.getFoodData().getFoodLevel()) == 20 && Number(sede(c.v.a).getHydrationLevel()) == 20, c.v.a.getFoodData().getFoodLevel() + ' ' + sede(c.v.a).getHydrationLevel())
      c.ok('pular sem escolher mostra o ônibus de novo', icCena(c.v.a) !== undefined && !icCena(c.v.a).fin && icCena(c.v.a).cena == 'bus')
      c.v.b = entra('BotNovoB', 4)
      c.ok('quem se desconectou no meio volta sem classe', clsClasse(c.v.b) == '' && global.cineFalta(c.v.b))
      icManda(c.v.b, { a: 'listo' })
    }],
    [30, () => {
      c.ok('e vê o ônibus de novo', icCena(c.v.b) !== undefined && icCena(c.v.b).cena == 'bus')
      icManda(c.v.a, { a: 'elige', i: 'medic', x: PONTOS }); c.v.nove.forEach(i => icManda(c.v.a, { a: 'elige', i: i, x: PONTOS }))
      c.igual('escolhe uma vez só, e depois nenhuma das nove', global.cinePersonaje(c.v.a) + ' ' + clsClasse(c.v.a), 'medic medic')
      icManda(c.v.b, { a: 'elige', i: 'medic', x: 'lucky,camel,brawler' })
      c.igual('dois podem ter a mesma classe', global.cinePersonaje(c.v.b), 'medic')
      c.ok('a classe, os extras e o kit entram juntos', clsClasse(c.v.a) == 'medic' && clsExtras(c.v.a).join() == PONTOS && intConta(c.v.a, 'legendarysurvivaloverhaul:bandage') == 4, clsClasse(c.v.a) + ' ' + clsExtras(c.v.a).join())
      c.ok('cada um com os seus extras', !global.cineFalta(c.v.b) && clsExtras(c.v.b).join() == 'lucky,camel,brawler', clsExtras(c.v.b).join())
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
      var t = clarGira(1, CLARV.ALVOS[0][0], CLARV.ALVOS[0][1]), g = Number(c.v.a.getYaw()) * 3.14159265 / 180, dx = C + t[0] + 0.5 - c.v.q.x, dz = K + t[1] + 0.5 - c.v.q.z
      c.ok('acorda olhando para a torre', (-Math.sin(g) * dx + Math.cos(g) * dz) / Math.sqrt(dx * dx + dz * dz) > 0.86, c.v.a.getYaw())
    }],
    [10, () => {
      c.ok('acorda em Larkin, no lugar dele', c.v.q !== undefined && Math.abs(c.v.q.x - X) + Math.abs(c.v.q.z - Z) > 1 && perto(c.v.a, c.v.q), c.v.a.getX() + ' ' + c.v.a.getZ())
      icManda(c.v.a, { a: 'fim', modo: 'vista' }); icManda(c.v.b, { a: 'fim', modo: 'vista' })
    }],
    // ---------- depois da descida não há mais nada para escolher ----------
    [130, () => {
      c.ok('REGRESSÃO: ao terminar continua em Larkin', perto(c.v.a, c.v.q), c.v.a.getX() + ' ' + c.v.a.getZ())
      c.ok('outra classe não é aceita', clsEscolhe(c.v.a, 'miner', ['critical_eye', 'lucky']) != null && clsClasse(c.v.a) == 'medic')
      intSai(S, 'BotNovoB')
    }],
    [10, () => {
      c.ok('com a classe, joga normal até a meia-noite', icBate(c.v.a) > 0 && !global.cineOcupado(c.v.a) && icEspera(c.v.a) !== undefined && icEspera(c.v.a).noche === true)
      c.v.b = entra('BotNovoB', 4)
      icManda(c.v.b, { a: 'listo' })
      c.ok('quem já escolheu volta sem ver o ônibus', clsClasse(c.v.b) == 'medic' && !global.cineFalta(c.v.b) && icCena(c.v.b) === undefined && icEspera(c.v.b).cena === undefined)
      intSai(S, 'BotNovoB'); intSai(S, 'BotNovoA')
    }],
    // ---------- mundos antigos ----------
    [5, () => {
      c.v.v = intBot(S, 'BotVelho', X, Y, Z)       // já tem classe
      icManda(c.v.v, { a: 'listo' })
      c.v.s = entra('BotSemClasse', 4)             // jogava antes, sem classe
      // com o nome em texto o KubeJS cria outro ResourceLocation, e o Minecraft procura a estatística pelo próprio objeto: dá erro e trava a suíte
      c.v.s.stats.set(ON_Stats.CUSTOM.get(ON_Stats.PLAY_TIME), 90000)
      c.igual('já jogou bastante', Number(c.v.s.stats.getPlayTime()), 90000)
      icManda(c.v.s, { a: 'listo' })
    }],
    [30, () => {
      c.ok('quem já tem classe não é perguntado de novo', clsClasse(c.v.v) != '' && icCena(c.v.v) === undefined && icEspera(c.v.v) === undefined && !global.cineFalta(c.v.v))
      c.ok('quem jogava sem classe também escolhe no ônibus', icCena(c.v.s) !== undefined && icCena(c.v.s).cena == 'bus' && global.cineFalta(c.v.s))
      c.v.w = { x: Number(c.v.s.getX()), z: Number(c.v.s.getZ()) }
      icManda(c.v.s, { a: 'elige', i: 'ex_con', x: PONTOS }); icManda(c.v.s, { a: 'baja' })
      c.igual('fica com a classe e os itens dela', clsClasse(c.v.s) + ' ' + intConta(c.v.s, 'kubejs:crowbar'), 'ex_con 1')
      icManda(c.v.s, { a: 'fim', modo: 'vista' })
      c.ok('e continua onde estava, sem Larkin e sem The Last Watch', perto(c.v.s, c.v.w) && icEspera(c.v.s) === undefined, c.v.s.getX() + ' ' + c.v.s.getZ())
      intSai(S, 'BotVelho'); intSai(S, 'BotSemClasse')
      // ---------- quem entra num mundo que já passou da primeira noite ----------
      intDia(S, 3, 1000)
      c.v.t = entra('BotTarde', -3)
    }],
    // o cliente dele nunca avisa que carregou: aos 5 segundos o servidor começa igual
    [200, () => {
      c.ok('REGRESSÃO: sem aviso do cliente, o ônibus começa igual; e quem chega outro dia também o vê', icCena(c.v.t) !== undefined && icCena(c.v.t).cena == 'bus')
      icManda(c.v.t, { a: 'elige', i: 'electrician', x: PONTOS })
      c.igual('Electrician também se escolhe', clsClasse(c.v.t) + ' ' + global.cinePersonaje(c.v.t), 'electrician electrician')
      icManda(c.v.t, { a: 'fim', modo: 'vista' })
      c.ok('e não fica esperando The Last Watch', icEspera(c.v.t) === undefined && Number(cineDados(c.v.t).getInt('opening')) == 1)
      intSai(S, 'BotTarde')
    }],
    [2, () => {
      c.ok('sem jogadores não sobra nenhuma cena', Object.keys(CINES.s).length == 0 && Object.keys(CINES.pend).length == 0)
      CINES.MAX = 0
      S.persistentData.remove(CLAR.PD)
      global.valleLugares = c.v.valle; VD.antes = c.v.antes
      intDia(S, 0, 1000)
    }]
  ]
})
