// Os nomes dos chefes do Apotheosis saem das listas do pack: 3000 nomes sorteados pelo próprio mod e um chefe de verdade.
intSuite('nomes_dos_chefes', c => {
  var X = 2900, Y = 200, Z = 2900, L = c.level, R = Java.loadClass('net.minecraft.util.RandomSource').create(), N = Java.loadClass('dev.shadowsoffire.apotheosis.util.NameHelper')
  var FORA = /Morbius|Herobrine|Rizz|Ninja|President|Senpai|Cheese|Duke|Duchess|Dame |Lord|Lady|Overseer|Ogre|Dragon|Tyrael|Alien|\u00a7/
  return [
    [0, () => { intPlataforma(c.server, X, Y, Z, 8); intBot(c.server, 'BotNomes', X + 6, Y, Z) }],
    [5, () => {
      var z = intMob(L, 'minecraft:zombie', X, Y, Z, { NoAI: true }), ruins = [], amostra = [], titulo = 0, apelido = 0, n, i
      for (i = 0; i < 3000; i++) {
        N.setEntityName(R, z); n = String(z.getCustomName().getString())   // o que a função devolve é só o nome, sem título nem apelido
        if (FORA.test(n) || !/^[A-Z][a-z]+( [A-Z][a-z]+)?( the [A-Z][a-z]+( [A-Z][a-z]+)?)?$/.test(n)) ruins.push(n)
        if (/^\w+ \w+( the |$)/.test(n)) titulo++
        if (n.indexOf(' the ') > 0) apelido++
        if (i < 25) amostra.push(n)
      }
      console.info('[NOMES] ' + amostra.join(' | '))
      c.igual('nenhum fora das listas', ruins.slice(0, 5).join(' | '), '')
      c.ok('uns 30% com título', titulo > 750 && titulo < 1050, titulo); c.ok('uns 80% com apelido', apelido > 2250 && apelido < 2550, apelido)
      z.discard()
      c.server.runCommandSilent('execute as BotNomes at @s run apoth spawn_boss ' + X + ' ' + Y + ' ' + Z + ' apotheosis:overworld/zombie')
    }],
    [5, () => {
      var l = intPerto(L, X, Y, Z, 12).filter(e => String(e.type) == 'minecraft:zombie')
      c.ok('nasceu um chefe', l.length > 0, l.length)
      if (l.length) { var n = String(l[0].getCustomName().getString()); console.info('[NOMES] chefe: ' + n + ', vida ' + l[0].getMaxHealth() + ', na mão ' + l[0].getMainHandItem().getHoverName().getString()); c.ok('com nome das listas', !FORA.test(n), n) }
      intLimpa(L, X, Y, Z, 20); intSai(c.server, 'BotNomes')
    }]
  ]
})
