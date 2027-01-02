// Integração: The Last Watch, a proteção e os comandos, com jogadores conectados. O que o cliente manda entra por
// cineRecibe, a mesma função que atende o canal de rede. O desenho e a câmera não passam por aqui.
// Rodar: roda.py --raiz <worktree> --suites cine   (docs/CINEMATICAS.md)

function icManda(p, dados) { var t = NBT.compoundTag(); Object.keys(dados).forEach(k => t.putString(k, dados[k])); cineRecibe(p, t) }
function icCena(p) { return CINES.s[String(p.getUuid())] }
function icEspera(p) { return CINES.pend[String(p.getUuid())] }
function icBate(p) { var antes = Number(p.getHealth()); p.invulnerableTime = 0; p.attack(p.level.damageSources().generic(), 3); return antes - Number(p.getHealth()) }

intSuite('cine', c => {
  var X = 400, Y = 200, Z = 400, L = c.level, S = c.server, D = 'minecraft:'
  // já escolheu personagem: com o ônibus instalado, é quem espera a meia-noite. Sem cliente ninguém avisa que ele está no chão
  var entra = (nome, dx) => { var p = intBot(S, nome, X + dx, Y, Z); p.setOnGround(true); cineDados(p).putString('personaje', 'miner'); return p }
  var longe = p => Math.abs(Number(p.getX()) - (X + 0.5)) + Math.abs(Number(p.getZ()) - (Z + 0.5))
  // o jogo devolve o jogador ao chão sozinho: quem cai é posto no ar a cada tick, senão a cena começa com razão
  var noAr = n => { var l = []; for (var i = 0; i < n; i++) l.push([1, () => { intLeva(c.v.a, X, Y + 8, Z); c.v.a.setOnGround(false) }]); return l }
  return [
    [0, () => {
      CINES.MAX = 2          // a base das suítes desliga a abertura
      intPlataforma(S, X, Y, Z, 12)
      intDia(S, 0, 1000)
      intLimpa(L, X, Y, Z, 34)
      c.v.a = entra('BotVigia', 0); c.v.b = entra('BotOutro', 3)
      ;[c.v.a, c.v.b].forEach(p => { icManda(p, { a: 'listo' }); icManda(p, { a: 'firme' }) })
    }],
    [80, () => {
      c.ok('de dia não começa', icCena(c.v.a) === undefined && icCena(c.v.b) === undefined && icEspera(c.v.a).noche === true)
      c.ok('enquanto espera a noite, joga normal', !global.cineOcupado(c.v.a) && icBate(c.v.a) > 0)
      c.v.a.setHealth(c.v.a.getMaxHealth())
      intDia(S, 0, 18000)
      intLeva(c.v.a, X, Y + 8, Z); c.v.a.setOnGround(false)
    }]
  ].concat(noAr(90), [
    [1, () => {
      c.ok('quem está caindo não perde o controle', icCena(c.v.a) === undefined && icEspera(c.v.a) !== undefined, 'cena ' + (icCena(c.v.a) !== undefined) + ', espera ' + (icEspera(c.v.a) !== undefined) + ', no chão ' + c.v.a.onGround() + ', hora ' + c.level.getDayTime())
      intLeva(c.v.a, X, Y, Z); c.v.a.setOnGround(true); c.v.b.setOnGround(true)
    }],
    [170, () => {
      c.ok('à meia-noite começa para os dois', icCena(c.v.a) !== undefined && icCena(c.v.b) !== undefined)
      if (icCena(c.v.a) === undefined || icCena(c.v.b) === undefined) return
      c.ok('com o mesmo relógio', CINES.ini > 0 && cineSegundo() < 21, cineSegundo())
      c.ok('os outros sistemas sabem', global.cineOcupado(c.v.a))
      c.igual('não leva dano', icBate(c.v.a), 0)
      c.v.a.potionEffects.add(D + 'poison', 200)
      c.v.a.potionEffects.add(D + 'speed', 200)
      c.ok('efeito nocivo não pega, o bom pega', !c.v.a.hasEffect(D + 'poison') && c.v.a.hasEffect(D + 'speed'))
      c.v.a.setSecondsOnFire(5)
      icManda(c.v.b, { a: 'fim', modo: 'salta' })
      c.ok('pular não corta a do outro', icCena(c.v.b).fin && !icCena(c.v.a).fin)
      c.ok('ao voltar, segue protegido por um tempo', icBate(c.v.b) == 0)
      c.v.a.teleportTo(X + 5.5, Y, Z + 0.5)
    }],
    [5, () => {
      c.ok('empurrado, volta ao lugar', longe(c.v.a) < 0.5, longe(c.v.a))
      c.ok('não queima', !c.v.a.isOnFire())
      intSai(S, 'BotOutro')        // sem outro jogador por perto lutando
      c.v.z = intMob(L, D + 'zombie', X + 4, Y, Z, {})
      c.v.n = intMob(L, D + 'zombie', X - 4, Y, Z, { CustomName: '{"text":"Fica"}' })
      c.v.n.setTarget(c.v.a)
    }],
    [15, () => {
      c.ok('o zumbi que chegou some', c.v.z.isRemoved())
      c.ok('o que tem nome fica, sem alvo', !c.v.n.isRemoved() && c.v.n.getTarget() == null)
      intLimpa(L, X, Y, Z, 34)
      if (icCena(c.v.a)) icCena(c.v.a).lim = CINES.tick           // o cliente deixou de responder
    }],
    [5, () => {
      c.ok('sem resposta do cliente, o servidor solta o jogador', icCena(c.v.a) !== undefined && icCena(c.v.a).fin === true)
      c.igual('vista uma vez, não volta', cineDados(c.v.a).getInt('opening'), 1)
    }],
    [120, () => {
      c.ok('ninguém fica protegido para sempre', !global.cineProtegido(c.v.a) && Number(global.CINE.n) == 0 && icBate(c.v.a) > 0)
      S.getCommands().performPrefixedCommand(c.v.a.createCommandSourceStack(), 'cine opening')
      c.ok('sem permissão o comando não faz nada', icEspera(c.v.a) === undefined && icCena(c.v.a) === undefined)
      S.runCommandSilent('execute as BotVigia run cine opening')
      c.ok('operador pede a cena de novo', icEspera(c.v.a) !== undefined || icCena(c.v.a) !== undefined)
      intSai(S, 'BotVigia')
    }],
    [5, () => {
      c.ok('ao sair não sobra nada', Object.keys(CINES.s).length == 0 && Object.keys(CINES.pend).length == 0)
      c.v.a = intBot(S, 'BotVigia', X, Y, Z)
      icManda(c.v.a, { a: 'listo' })
      c.ok('ao entrar de novo, a vista está gravada', Number(cineDados(c.v.a).getInt('opening')) == 1 && icEspera(c.v.a) === undefined)
      // uma cena de um só jogador, só para esta prova
      CINES.SOLO.prova = 20
      c.v.z = intMob(L, D + 'zombie', X + 8, Y, Z, { NoAI: 1 })
      c.v.a.setOnGround(true)
      c.v.a.setLastHurtByMob(c.v.z)
      c.ok('a história pede uma cena', global.cineSolo(c.v.a, 'prova') === true)
      c.ok('pedida duas vezes, vale uma', global.cineSolo(c.v.a, 'prova') === false)
    }],
    [30, () => {
      c.ok('quem luta não perde o controle', icCena(c.v.a) === undefined && icEspera(c.v.a) !== undefined)
      c.v.z.discard()
      c.v.a.setLastHurtByMob(null)
      c.v.m = intMob(L, D + 'pig', X, Y, Z, { NoAI: 1 })
      c.ok('monta', c.v.a.startRiding(c.v.m, true))
    }],
    [30, () => {
      c.ok('num veículo também espera', icCena(c.v.a) === undefined && icEspera(c.v.a) !== undefined)
      c.v.a.stopRiding()
      c.v.m.discard()
      intLeva(c.v.a, X, Y, Z)
      c.v.a.setOnGround(true)
    }],
    [15, () => {
      c.ok('começa assim que pode', icCena(c.v.a) !== undefined && icCena(c.v.a).cena == 'prova')
      S.runCommandSilent('execute in minecraft:the_nether run tp BotVigia 10 200 10')
    }],
    [5, () => {
      c.igual('REGRESSÃO: levado a outra dimensão, fica nela', String(c.v.a.level.dimension), 'minecraft:the_nether')
      c.ok('e não volta às coordenadas de antes', Math.abs(Number(c.v.a.getX()) - 10) < 2, Number(c.v.a.getX()))
      c.ok('a cena termina para ele', !global.cineOcupado(c.v.a))
      intSai(S, 'BotVigia')
      delete CINES.SOLO.prova
      CINES.MAX = 0
      intDia(S, 0, 1000)
    }]
  ])
})
