// Integração: o lampião com meia do porto (startup_scripts/farol_com_meia.js): coloca, pendura, ilumina, apaga, quebra e devolve o item.
function fmtEst(c, x, y, z) { return c.level.getBlockState(new INT_BlockPos(x, y, z)) }

intSuite('farol', c => [
  [0, () => {
    intPlataforma(c.server, 0, 200, 0, 8)
    intLimpa(c.level, 0, 200, 0, 8)      // o que o jogador morto da suíte anterior deixou no chão
    c.server.runCommandSilent('setblock 0 200 0 apocalypse:sock_lantern')
    c.server.runCommandSilent('setblock 3 202 0 minecraft:stone')
    c.server.runCommandSilent('setblock 3 201 0 apocalypse:sock_lantern[hanging=true]')
  }],
  [4, () => {
    c.igual('de pé', String(fmtEst(c, 0, 200, 0)), 'Block{apocalypse:sock_lantern}[hanging=false,waterlogged=false]')
    c.igual('pendurado', String(fmtEst(c, 3, 201, 0)), 'Block{apocalypse:sock_lantern}[hanging=true,waterlogged=false]')
    c.igual('a meia deixa passar metade da luz', Number(fmtEst(c, 0, 200, 0).getLightEmission()), 7)
    c.igual('a mão apaga', fmeiaTroca(c.level.getBlock(3, 201, 0)), 'apaga')
    c.igual('apagado, continua pendurado', String(fmtEst(c, 3, 201, 0)), 'Block{apocalypse:sock_lantern_off}[hanging=true,waterlogged=false]')
    c.igual('apagado não dá luz', Number(fmtEst(c, 3, 201, 0).getLightEmission()), 0)
    c.server.runCommandSilent('setblock 3 202 0 minecraft:air')
  }],
  [4, () => {
    c.igual('sem o apoio de cima, cai', String(fmtEst(c, 3, 201, 0).getBlock().getId()), 'minecraft:air')
    c.level.destroyBlock(new INT_BlockPos(0, 200, 0), true)
  }],
  [4, () => {
    var chao = intItensNoChao(c.level, 0, 200, 0, 8)
    c.igual('aceso ou apagado, devolve o mesmo lampião', JSON.stringify(chao), '{"apocalypse:sock_lantern":2}')
    intLimpa(c.level, 0, 200, 0, 8)
    c.server.runCommandSilent('fill -8 199 -8 8 203 8 air')
  }]
])
