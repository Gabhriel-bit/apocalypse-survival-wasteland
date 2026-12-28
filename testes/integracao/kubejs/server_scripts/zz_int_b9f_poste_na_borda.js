// SÓ NO SERVIDOR DE TESTE. Ao gerar um chunk o jogo procura onde pôr animais e pede a forma dos blocos, com só esse chunk à mão. Um poste do Immersive Engineering
// na borda olhava o vizinho, que ainda não existe, e o servidor fechava. O conserto está no mod próprio (PosteEnElBorde). Sem ele, esta suíte falha.
const PNB = {
  CX: 21, CZ: 81, Y: 200, Regiao: Java.loadClass('net.minecraft.server.level.WorldGenRegion'), Estado: Java.loadClass('net.minecraft.world.level.chunk.ChunkStatus'),
  Lista: Java.loadClass('java.util.ArrayList'), Blocos: Java.loadClass('net.minecraft.core.registries.BuiltInRegistries')
}
function pnbRegiao(L) { var l = new PNB.Lista(); l.add(L.getChunk(PNB.CX, PNB.CZ)); return new PNB.Regiao(L, l, PNB.Estado.SPAWN, 0) }
function pnbForma(e, mundo, pos) { try { e.getShape(mundo, pos); e.getCollisionShape(mundo, pos); return '' } catch (x) { return String(x) } }

intSuite('poste_na_borda', c => {
  var L = c.level, X = PNB.CX * 16, Z = PNB.CZ * 16, Y = PNB.Y, v = c.v, s = c.server
  var pos = (x, y, z) => new INT_BlockPos(X + x, y, Z + z)
  return [
    [0, () => { L.getChunk(PNB.CX, PNB.CZ); s.runCommandSilent('forceload add ' + X + ' ' + Z) }],
    [40, () => {
      var reg = pnbRegiao(L), ruins = [], n = 0
      ;['treated', 'steel', 'alu'].forEach((m, i) => [0, 1, 2, 3].forEach(k => [[0, 7], [15, 7], [7, 0], [7, 15]].forEach(q => {
        var id = 'immersiveengineering:' + m + '_post', p = pos(q[0], Y + 6 * i + k, q[1]), e = Block.getBlock(id).defaultBlockState()
        s.runCommandSilent('setblock ' + p.getX() + ' ' + p.getY() + ' ' + p.getZ() + ' ' + id + '[post_slave=' + k + ']')
        e = L.getBlockState(p); n++; if (String(e).indexOf(m + '_post') < 0 || String(e).indexOf('post_slave=' + k) < 0) { ruins.push(m + k + ' não ficou no lugar'); return }
        var r = pnbForma(e, reg, p); if (r) ruins.push(m + k + ' em ' + q + ': ' + r.slice(0, 90))
      })))
      c.ok('a forma do poste sai com o vizinho por gerar', n == 48 && ruins.length == 0, n + ' postes, ' + ruins.length + ' ruins: ' + ruins.slice(0, 3).join(' ; '))
      // com o chunk pronto o poste continua se ligando ao que tem ao lado: a forma dele chega até a face
      var p = pos(7, Y + 1, 7); s.runCommandSilent('setblock ' + p.getX() + ' ' + p.getY() + ' ' + p.getZ() + ' immersiveengineering:treated_post[post_slave=1]')
      s.runCommandSilent('setblock ' + p.getX() + ' ' + p.getY() + ' ' + (p.getZ() - 1) + ' minecraft:lightning_rod[facing=north]')
      var a = L.getBlockState(p).getShape(L, p).bounds().minZ, b = L.getBlockState(p).getShape(reg, p).bounds().minZ
      c.ok('com vizinho, o poste continua ligado', a == 0 && b == 0, a + ' no mundo, ' + b + ' na região')
    }],
    // tudo o que é do Immersive Engineering no terreno em volta do início, bloco a bloco: a lista tem de sair igual com e sem o conserto no mesmo mundo
    [0, () => { v.c = []; v.ie = []; var q = L.getSharedSpawnPos(), a = q.getX() >> 4, b = q.getZ() >> 4; for (var i = -7; i <= 7; i++) for (var j = -7; j <= 7; j++) v.c.push([a + i, b + j]) }],
    [0, () => {
      var t = Date.now()
      while (v.c.length && Date.now() - t < 40) {
        var q = v.c.pop(), h = L.getChunk(q[0], q[1]), ss = h.getSections(), i, x, y, z, e, y0 = L.getMinBuildHeight()
        for (i = 0; i < ss.length; i++) if (!ss[i].hasOnlyAir() && ss[i].maybeHas(e => String(e).indexOf('immersiveengineering:') >= 0)) for (y = 0; y < 16; y++) for (x = 0; x < 16; x++) for (z = 0; z < 16; z++) {
          e = String(ss[i].getBlockState(x, y, z)); if (e.indexOf('immersiveengineering:') >= 0) v.ie.push((q[0] * 16 + x) + ' ' + (y0 + i * 16 + y) + ' ' + (q[1] * 16 + z) + ' ' + e)
        }
      }
      if (v.c.length) c.i--
    }],
    [0, () => {
      v.ie.sort(); JsonIO.write('local/ie_no_terreno.json', { blocos: v.ie }); console.info('[POSTE] Immersive Engineering no terreno: ' + v.ie.length + ' blocos, ' + v.ie.filter(q => q.indexOf('_post') > 0).length + ' de poste')
      c.ok('há postes no terreno para comparar', v.ie.some(q => q.indexOf('_post') > 0), v.ie.length)
    }],
    // os outros blocos: a forma de cada estado, nos dois cantos do chunk
    [5, () => { v.b = []; PNB.Blocos.BLOCK.iterator().forEachRemaining(b => { v.b.push(b) }); v.i = 0; v.n = 0; v.olham = []; v.reg = pnbRegiao(L) }],
    [0, () => {
      var t = Date.now(), cantos = [pos(0, Y + 20, 0), pos(15, Y + 20, 15)]
      while (v.i < v.b.length && Date.now() - t < 40) {
        var l = v.b[v.i++].getStateDefinition().getPossibleStates(), pula = Math.max(1, Math.ceil(l.size() / 400)), ruim = false, k, r
        for (k = 0; k < l.size() && !ruim; k += pula) cantos.forEach(p => { if (ruim) return; v.n++; r = pnbForma(l.get(k), v.reg, p); if (r.indexOf('out of bound') >= 0) ruim = true })
        if (ruim) v.olham.push(String(v.b[v.i - 1].getId()))
      }
      if (v.i < v.b.length) c.i--
    }],
    [0, () => {
      console.info('[POSTE] ' + v.b.length + ' blocos, ' + v.n + ' formas; olham para fora: ' + v.olham.length + ': ' + v.olham.join(' '))
      c.ok('nenhum poste olha para fora', v.olham.filter(q => /_post$/.test(q)).length == 0, v.olham.length + ' blocos olham')
      s.runCommandSilent('fill ' + X + ' ' + Y + ' ' + Z + ' ' + (X + 15) + ' ' + (Y + 18) + ' ' + (Z + 15) + ' minecraft:air'); s.runCommandSilent('forceload remove ' + X + ' ' + Z)
    }]
  ]
})
