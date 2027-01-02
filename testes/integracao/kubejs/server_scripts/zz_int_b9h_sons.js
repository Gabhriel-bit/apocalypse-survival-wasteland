// Integração: os sons que passam por comando chegam a quem não é operador, uma vez a cada jogador, e não se repetem com dois operadores.
// Conta os pacotes de som que saem para os jogadores (testes/mod Canal.java); level.runCommandSilent dava zero sem operador.
function isoSons(fn) { INT_Canal.pacotes(); fn(); var n = INT_Canal.pacotes().get('ClientboundSoundPacket'); return n == null ? 0 : Number(n) }
function isoTodos(c, quando) {
  var L = c.level, b = L.getBlock(0, 199, 0), t = () => global.SONS_ARMA.desde = -99
  c.igual(quando + ': peça de defesa', isoSons(() => defSuena(b, 'minecraft:block.sand.break', 1, 0.8)), 2)
  c.igual(quando + ': drone', isoSons(() => drSuena(c.v.a, 'minecraft:block.piston.extend', 0.6, 2)), 2)
  c.igual(quando + ': revistar um móvel', isoSons(() => regSom(L, 0, 200, 0, 'block.barrel.close', 0.7, 0.8)), 2)
  t(); global.SONS_ARMA.quem = {}
  c.igual(quando + ': golpe, só para o outro (quem bate já ouviu no cliente)', isoSons(() => global.somArmaToca(c.v.a, 'axe.hit_block', 0.8, 0.2, 16)), 1)
  global.ROTURA_SOM.desde = -99
  c.igual(quando + ': móvel que quebra', isoSons(() => global.roturaSonido(L, 0, 200, 0, 1, 'madera')), 2)
  c.igual(quando + ': ferramenta', isoSons(() => global.herramientaSonido(L, 0, 200, 0, 'palanca')), 2)
}
intSuite('sons_sem_operador', c => [
  [0, () => {
    intPlataforma(c.server, 0, 200, 0, 10); c.server.runCommandSilent('gamerule doMobSpawning false')
    c.v.a = intBot(c.server, 'BotSomA', 0, 200, 0); c.v.b = intBot(c.server, 'BotSomB', 3, 200, 0)
  }],
  [20, () => {
    c.ok('nenhum dos dois é operador', !c.v.a.hasPermissions(1) && !c.v.b.hasPermissions(1))
    c.igual('pelo nível não sai nada: é o defeito do KubeJS', isoSons(() => c.level.runCommandSilent('playsound minecraft:block.sand.break block @a 0 200 0')), 0)
    isoTodos(c, 'sem operador')
    c.v.s = intMob(c.level, 'securitycraft:sentry', 8, 200, 0)
  }],
  [5, () => {
    // o disparo tem o som dele; o aviso de sem balas sai só no primeiro (de novo só depois de 30 s)
    var t = intMob(c.level, 'minecraft:husk', 8, 200, 6, { NoAI: true }), tira = () => isoSons(() => c.v.s.performRangedAttack(t, 1)), um = tira(), dois = tira()
    c.igual('sentinela sem balas', um - dois, 2); c.v.s.discard(); t.discard()
    c.server.runCommandSilent('setblock -6 200 0 immersiveengineering:turret_gun[facing=north]')
  }],
  [5, () => {
    var t = c.level.getBlockEntity(new INT_BlockPos(-6, 200, 0)), k
    c.ok('a torreta está posta', t != null)
    k = String(c.level.dimension) + t.getBlockPos().toShortString(); t.energyStorage.setStoredEnergy(0); DEFT_estado[k] = ''
    c.igual('torreta sem energia', isoSons(() => deftMira(c.level, t)), 2)
    ;[c.v.a, c.v.b].forEach(p => c.server.getPlayerList().op(p.getGameProfile()))
    c.ok('agora os dois são operadores', c.v.a.hasPermissions(2) && c.v.b.hasPermissions(2))
  }],
  [10, () => {
    isoTodos(c, 'dois operadores')
    ;[c.v.a, c.v.b].forEach(p => c.server.getPlayerList().deop(p.getGameProfile()))
  }],
  [20, () => { ['BotSomA', 'BotSomB'].forEach(n => intSai(c.server, n)); intLimpa(c.level, 0, 200, 0, 12); c.server.runCommandSilent('fill -10 199 -10 10 204 10 air') }]
])
