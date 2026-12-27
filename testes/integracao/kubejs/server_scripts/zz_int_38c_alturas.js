// Integração: o mapa de alturas do jogo diz onde está o chão de verdade. Nas cidades do Lost Cities ficava velho, e quem o lê errava por
// vários blocos: o início, a parada do ônibus, as pessoas. Olha os chunks já carregados em volta do início; roda.py --suites alturas
const ALT_Tipo = Java.loadClass('net.minecraft.world.level.levelgen.Heightmap$Types'), ALT_Pos = Java.loadClass('net.minecraft.core.BlockPos')
intSuite('alturas', c => {
  var L = c.level
  return [
    [0, () => {
      var sp = L.getSharedSpawnPos(), cx = Math.floor(Number(sp.getX()) / 16), cz = Math.floor(Number(sp.getZ()) / 16), n = 0, ruins = [], a, b, k, x, z, y, r, t
      var P = ALT_Tipo.MOTION_BLOCKING_NO_LEAVES.isOpaque(), topo = Number(L.getMaxBuildHeight())
      for (a = -8; a <= 8; a++) for (b = -8; b <= 8; b++) {
        if (!L.hasChunk(cx + a, cz + b)) continue
        for (k = 0; k < 3; k++) {
          x = (cx + a) * 16 + [2, 8, 13][k]; z = (cz + b) * 16 + [5, 8, 11][k]; n++
          for (r = topo - 1; r > -64 && !P.test(L.getBlockState(new ALT_Pos(x, r, z))); r--);
          y = Number(L.getHeight(ALT_Tipo.MOTION_BLOCKING_NO_LEAVES, x, z))
          if (y != r + 1) ruins.push(x + ' ' + z + ': diz ' + y + ', é ' + (r + 1))
        }
      }
      c.ok('há terreno para olhar', n > 300, n + ' colunas')
      c.ok('a altura guardada é a do chão', ruins.length == 0, ruins.length + ' erradas de ' + n + '; ' + ruins.slice(0, 5).join(' | '))
      if (!global.alturaDoChao) { c.ok('o script de alturas carregou', false); return }
      t = Date.now(); for (k = 0; k < 200; k++) global.alturaDoChao.mede(L.getChunk(cx, cz))
      t = (Date.now() - t) / 200; c.ok('medir um chunk custa menos de 1 ms', t < 1, t + ' ms')
    }]
  ]
})
