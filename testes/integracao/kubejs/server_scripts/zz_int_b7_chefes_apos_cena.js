// Nenhum chefe nasce nos 3 minutos depois de uma cena: cena de verdade (radio) para um jogador, outro só está no servidor.
// Nascem 1600 zumbis como os do jogo (NATURAL) durante a espera e 1600 depois; sem a regra, uns 16 seriam minichefes e um chefe chegaria.
// Tudo à meia-noite: o Apotheosis só deixa entrar o chefe onde um monstro nasceria (checkSpawnRules), e ao sol isso nunca passa.
// Os dois jogadores têm nome só desta suíte: quem entra aqui fica com a abertura dada por vista, e a suíte cine precisa de quem não a viu.
const ICH = { Nasce: Java.loadClass('net.minecraft.world.entity.MobSpawnType').NATURAL, Tipo: Java.loadClass('net.minecraft.world.entity.EntityType'), Regra: Java.loadClass('net.minecraft.world.level.GameRules').RULE_DOMOBSPAWNING }
intSuite('chefes_apos_cena', c => {
  var X = 3000, Y = 200, Z = 3000, S = c.server, L = c.level, passos = [], conta = { a: [0, 0, 0], d: [0, 0, 0] }
  var leva = k => {
    for (var j = 0; j < 16; j++) passos.push([2, () => {
      for (var i = 0; i < 100; i++) ICH.Tipo.byString('minecraft:zombie').get().spawn(L, new INT_BlockPos(X + (i % 10) * 2 - 9, Y, Z + Math.floor(i / 10) * 2 - 9), ICH.Nasce)
      intPerto(L, X, Y, Z, 20).forEach(e => {
        if (!DIF_ZUMBIS[String(e.type)]) return
        var m = lootForgeData(e); conta[k][0]++
        if (m != null && m.contains('apoth.boss')) conta[k][1]++; else if (m != null && m.contains('apoth.miniboss')) conta[k][2]++
        e.discard()
      })
    }])
  }
  passos.push([0, () => {
    c.v.hora = L.getDayTime(); intDia(S, 3, 18000); intPlataforma(S, X, Y, Z, 16); intBot(S, 'BotChefeCena', X + 14, Y, Z + 14); intBot(S, 'BotChefeLonge', X - 14, Y, Z + 14)
    // um chefe nascido sozinho na espera deixaria o Apotheosis 3600 ticks em pausa, bem quando a prova conta com ele
    c.v.nasce = L.getGameRules().getBoolean(ICH.Regra); S.runCommandSilent('gamerule doMobSpawning false')
    // a prova dura mais de 3 minutos a 200 de altura: sem isto os dois morrem de frio, e sem jogador vivo por perto nenhum chefe nasce
    ;[INT.bots.BotChefeCena, INT.bots.BotChefeLonge].forEach(p => p.setInvulnerable(true))
    c.igual('antes, as regras do Apotheosis estão no lugar', CHE_REGRAS.isEmpty(), false); c.v.regras = Number(CHE_REGRAS.size())
  }])
  passos.push([80, () => { c.igual('a cena é aceita', global.cineSolo(INT.bots.BotChefeCena, 'radio'), true) }])
  passos.push([40, () => { c.ok('a cena corre', Number(global.CINE.n) > 0, global.CINE.n); c.igual('sem regras durante a cena', CHE_REGRAS.isEmpty(), true) }])
  // sem cliente ninguém responde: a cena acaba sozinha 12 segundos depois do seu tempo
  passos.push([600, () => { c.igual('a cena acabou', Number(global.CINE.n), 0); c.ok('a espera é de 3 minutos', CHE.ate - Number(L.getLevelData().getGameTime()) > 3300 && CHE.ate - Number(L.getLevelData().getGameTime()) <= 3600, CHE.ate - Number(L.getLevelData().getGameTime())) }])
  leva('a')
  passos.push([1, () => {
    console.info('[CHEFES] na espera: ' + conta.a.join(' / ') + ' (nascidos / chefes / minichefes)')
    c.ok('nasceram zumbis', conta.a[0] > 1000, conta.a[0]); c.igual('nenhum chefe na espera', conta.a[1], 0); c.igual('nenhum minichefe na espera', conta.a[2], 0)
    CHE.ate = Number(L.getLevelData().getGameTime())
  }])
  // entre um chefe e outro o Apotheosis espera 3600 ticks, e as suítes de antes também fazem nascer chefes
  passos.push([3620, () => { c.igual('as regras voltam todas', Number(CHE_REGRAS.size()), c.v.regras); intDia(S, 3, 18000) }])
  leva('d')
  passos.push([1, () => {
    console.info('[CHEFES] depois: ' + conta.d.join(' / '))
    c.ok('depois voltam os minichefes', conta.d[2] > 0, conta.d[2]); c.ok('e chega um chefe', conta.d[1] > 0, conta.d[1])
    c.ok('os dois jogadores chegam vivos ao fim', INT.bots.BotChefeCena.isAlive() && INT.bots.BotChefeLonge.isAlive())
    ;[INT.bots.BotChefeCena, INT.bots.BotChefeLonge].forEach(p => p.setInvulnerable(false))
    S.persistentData.putDouble(CHE.PD, 0); intLimpa(L, X, Y, Z, 40); intSai(S, 'BotChefeCena'); intSai(S, 'BotChefeLonge'); L.setDayTime(c.v.hora); S.runCommandSilent('gamerule doMobSpawning ' + (c.v.nasce ? 'true' : 'false'))
  }])
  return passos
})
