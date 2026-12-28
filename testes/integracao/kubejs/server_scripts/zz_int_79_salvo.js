// Integração: os primeiros minutos depois de acordar (parada_segura.js), com zumbis de verdade, dois jogadores e as classes do jogo.
// Rodar: roda.py --raiz <worktree> --suites cine,salvo   (usa as funções ic* de zz_int_75_cine.js)

intSuite('salvo', c => {
  var X = 700, Y = 200, Z = 700, L = c.level, S = c.server
  var zumbi = (dx, dz, nbt) => intMob(L, 'minecraft:zombie', X + dx, Y, Z + dz, Object.assign({ ArmorItems: [{}, {}, {}, { id: 'minecraft:iron_helmet', Count: 1 }] }, nbt || {}))
  var fica = p => Number(cineDados(p).getInt('parada_fica')), vivo = e => e.isAlive() && !e.isRemoved()
  return [
    [0, () => {
      intPlataforma(S, X, Y, Z, 60); intDia(S, 0, 1000); intLimpa(L, X, Y, Z, 80)
      c.v.a = intBot(S, 'BotSalvo', X, Y, Z); c.v.b = intBot(S, 'BotDeOutro', X + 58, Y, Z)
      ;[c.v.a, c.v.b].forEach(p => { clsMemDe(p).pendente = false; cineDados(p).putString('personaje', 'miner') })
      c.v.antes = zumbi(12, 0)
      c.ok('abre uma vez', global.paradaAbre(c.v.a, [X, Y, Z]) && !global.paradaAbre(c.v.a, [X, Y, Z]))
      c.ok('quem já estava perto sai na hora', !vivo(c.v.antes))
      c.v.l = [zumbi(15, 0), zumbi(0, -38), zumbi(-25, 10)]; c.v.fora = zumbi(0, 50, { NoAI: 1 }); c.v.nome = zumbi(5, 5, { CustomName: '"Teste"' })
      c.v.deB = zumbi(36, 0); c.v.deB.setTarget(c.v.b)
    }],
    [3, () => {
      c.igual('o que nasce a menos de 40 blocos some', c.v.l.filter(vivo).length, 0)
      c.ok('o de fora fica', vivo(c.v.fora)); c.ok('o que tem nome fica', vivo(c.v.nome)); c.ok('o que persegue o outro jogador fica', vivo(c.v.deB))
      c.v.nome.setTarget(c.v.a); c.ok('e não pode ter o protegido como alvo', c.v.nome.getTarget() == null)
      c.v.fora.discard(); c.v.anda = zumbi(0, 46); c.v.anda.setTarget(c.v.a); c.v.anda.getNavigation().moveTo(X, Y, Z, 1.2)
      c.v.t = fica(c.v.a)
    }],
    [160, () => {
      c.ok('o tempo anda', c.v.t - fica(c.v.a) >= 140 && c.v.t - fica(c.v.a) <= 180, c.v.t + ' -> ' + fica(c.v.a))
      c.igual('ninguém bateu nele', Number(c.v.a.getHealth()), Number(c.v.a.getMaxHealth()))
      c.igual('nenhum infectado solto a menos de 40 blocos', intPerto(L, X, Y, Z, 39).filter(e => e.isLiving() && e.isMonster() && !e.hasCustomName() && e.getTarget() == null && Math.pow(e.x - X, 2) + Math.pow(e.z - Z, 2) < 1500).length, 0)
      cineDados(c.v.a).putInt('parada_fica', 10)
    }],
    [20, () => {
      c.igual('acabou o tempo', global.CINE.parada, 0); c.v.depois = zumbi(10, 0)
    }],
    [10, () => {
      c.ok('e o jogo volta ao normal', vivo(c.v.depois)); intSai(S, 'BotSalvo'); intSai(S, 'BotDeOutro'); intLimpa(L, X, Y, Z, 80)
    }]
  ]
})
