// Nenhum infectado recebe do Improved Mobs a ordem de chamar um Phantom ou um Guardian para montar.
// Olha as ordens de cada um (goalSelector), que o mod sorteia quando ele entra no mundo: não depende de alguém ficar preso.
intSuite('montarias', c => {
  var X = 2800, Y = 200, Z = 2800, L = c.level, TIPOS = ['minecraft:zombie', 'minecraft:husk', 'minecraft:drowned', 'mutantszombies:zombie_brute', 'rottencreatures:swampy']
  c.v.l = []
  return [
    [0, () => intPlataforma(c.server, X, Y, Z, 12)],
    [5, () => { for (var i = 0; i < 200; i++) c.v.l.push(intMob(L, TIPOS[i % 5], X - 10 + i % 20, Y, Z - 5 + Math.floor(i / 20), { PersistenceRequired: true })) }],
    [5, () => {
      var com = 0, ordens = 0, vivos = 0
      c.v.l.forEach(m => {
        if (!m.isAlive() || m.isRemoved()) return
        vivos++
        m.goalSelector.getAvailableGoals().forEach(g => { ordens++; if (/FlyRidingGoal|WaterRidingGoal/.test(String(g.getGoal().getClass().getName()))) com++ })
      })
      console.info('[MONTARIAS] ' + vivos + ' infectados, ' + ordens + ' ordens lidas, ' + com + ' de montar')
      c.ok('150 ou mais no mundo', vivos >= 150, vivos); c.ok('as ordens foram lidas', ordens > vivos * 3, ordens); c.igual('nenhum monta', com, 0)
      intLimpa(L, X, Y, Z, 30)
    }]
  ]
})
