// SÓ NO SERVIDOR DE TESTE. Integração: o trem de carga parado no mundo de verdade. Os vagões 31 e 32 sobre uma via, o piso que
// passa por cima da célula do trilho, a sucata, a lã e o bilhete do maquinista.

const TRI_Toque = Java.loadClass('net.minecraft.world.phys.BlockHitResult'), TRI_Mao = Java.loadClass('net.minecraft.world.InteractionHand')
const TRI_Vec3 = Java.loadClass('net.minecraft.world.phys.Vec3'), TRI_Dir = Java.loadClass('net.minecraft.core.Direction')

intSuite('trem', c => {
  var X = 0, Y = 200, Z = 0, cmd = q => c.server.runCommandSilent(q), id = (x, y, z) => String(c.level.getBlock(X + x, Y + y, Z + z).id)
  // há espaço livre nessa caixa? A mesma pergunta que o jogo faz para mover o jogador
  var livre = (x, y0, y1, z) => !!c.level.noCollision(new INT_AABB(X + x - 0.3, Y + y0, Z + z - 0.3, X + x + 0.3, Y + y1, Z + z + 0.3))
  var conta = pre => { var n = 0, x, y, z; for (x = 0; x < 9; x++) for (y = 0; y < 9; y++) for (z = 0; z < 19; z++) if (id(x, y, z).indexOf('apocalypse:' + pre) == 0) n++; return n }
  var usa = () => { var p = INT.bots.trem; p.gameMode.useItemOn(p, c.level, p.getMainHandItem(), TRI_Mao.MAIN_HAND, new TRI_Toque(new TRI_Vec3(X + 2, Y + 2.5, Z + 6.5), TRI_Dir.WEST, new INT_BlockPos(X + 2, Y + 2, Z + 6), false)) }
  return [
    [0, () => { intPlataforma(c.server, X, Y, Z, 20); intLimpa(c.level, X, Y, Z, 24) }],
    [2, () => {
      cmd('fill ' + (X + 4) + ' ' + Y + ' ' + Z + ' ' + (X + 4) + ' ' + Y + ' ' + (Z + 18) + ' create:track[shape=zo]')
      cmd('place template apocalypse:freight/car_7 ' + X + ' ' + Y + ' ' + Z)
    }],
    [4, () => {
      var vias = 0, z, chao = 0, passa = 0; for (z = 0; z < 19; z++) if (id(4, 0, z) == 'create:track') vias++
      c.ok('o vagão 31 nasceu inteiro', conta('rolling_stock') > 200, conta('rolling_stock')); c.ok('com o número pintado', conta('car_number_31') > 0); c.ok('e com cobertores', conta('blanket') > 8, conta('blanket'))
      c.igual('a via continua inteira embaixo', vias, 19)
      for (z = 7; z <= 10; z++) { if (!livre(4.5, 0.7, 0.95, z)) chao++; if (livre(4.5, 1.02, 2.8, z)) passa++ }
      c.igual('o piso segura no meio do vagão, sobre a via', chao, 4); c.igual('e há altura para ficar de pé', passa, 4)
      cmd('fill ' + X + ' ' + Y + ' ' + Z + ' ' + (X + 8) + ' ' + (Y + 8) + ' ' + (Z + 18) + ' air'); intLimpa(c.level, X, Y, Z, 24)
    }],
    // girado: cada pedaço no lugar girado e com o facing girado junto. Sem isso o vagão vira uma fileira de chapas de perfil
    [2, () => {
      var LADO = ['north', 'east', 'south', 'west'], le = (x, z, y) => { var q = String(c.level.getBlockState(new INT_BlockPos(X + x, Y + y, Z + z))), m = /apocalypse:([a-z_0-9]+)\}\[.*facing=(\w+)(?:,part=(\d+))?/.exec(q); return m ? [m[1] + '.' + m[3], LADO.indexOf(String(m[2]))] : null }
      var reto = [], x, y, z, g, mal, n, tira = () => { for (y = 0; y < 9; y++) cmd('fill ' + (X - 19) + ' ' + (Y + y) + ' ' + (Z - 19) + ' ' + (X + 19) + ' ' + (Y + y) + ' ' + (Z + 19) + ' air') }
      cmd('forceload add ' + (X - 20) + ' ' + (Z - 20) + ' ' + (X + 20) + ' ' + (Z + 20)); tira(); vrMolde(c.level, 'freight/car_7', X, Y, Z, 0)
      for (x = 0; x < 9; x++) for (y = 0; y < 9; y++) for (z = 0; z < 19; z++) { var q = le(x, z, y); if (q) reto.push([x, y, z, q]) }
      for (g = 1; g < 4; g++) {
        tira(); vrMolde(c.level, 'freight/car_7', X, Y, Z, g); mal = 0; n = 0
        reto.forEach(r => { var p = vhEn([0, 0, 0, 0, g], r[0], r[2]), k = le(p[0], p[1], r[1]); if (k && k[0] == r[3][0] && k[1] == (r[3][1] + g) % 4) n++; else mal++ })
        c.ok('o vagão girado ' + g * 90 + ' graus gira inteiro', mal == 0 && n > 200, n + ' certos e ' + mal + ' errados')
      }
      tira(); intLimpa(c.level, X, Y, Z, 24)
    }],
    [2, () => { for (var i = 0; i < 40; i++) { cmd('setblock ' + X + ' ' + Y + ' ' + Z + ' apocalypse:rolling_stock_1'); c.level.destroyBlock(new INT_BlockPos(X, Y, Z), true); cmd('setblock ' + X + ' ' + Y + ' ' + Z + ' apocalypse:blanket_bale_1'); c.level.destroyBlock(new INT_BlockPos(X, Y, Z), true) } }],
    [2, () => {
      var q = intItensNoChao(c.level, X, Y, Z, 14)
      c.ok('vagão quebrado solta ferro', (q['minecraft:iron_nugget'] || 0) > 0, JSON.stringify(q)); c.ok('cobertor quebrado solta lã', (q['minecraft:gray_wool'] || 0) > 0, JSON.stringify(q)); intLimpa(c.level, X, Y, Z, 24)
      cmd('place template apocalypse:freight/car_1 ' + X + ' ' + Y + ' ' + Z); intBot(c.server, 'trem', X, Y, Z + 5)
    }],
    [40, () => { c.ok('o bilhete está na cabine', id(2, 2, 6).indexOf('apocalypse:engineer_note') == 0, id(2, 2, 6)); usa() }],
    [4, () => { c.igual('clicar no bilhete dá o livro', intConta(INT.bots.trem, 'minecraft:written_book'), 1); usa() }],
    [4, () => {
      c.igual('clicar de novo não dá outro', intConta(INT.bots.trem, 'minecraft:written_book'), 1); intSai(c.server, 'trem')
      cmd('fill ' + X + ' ' + Y + ' ' + Z + ' ' + (X + 8) + ' ' + (Y + 8) + ' ' + (Z + 19) + ' air'); cmd('forceload remove ' + (X - 20) + ' ' + (Z - 20) + ' ' + (X + 20) + ' ' + (Z + 20))
    }]
  ]
})
