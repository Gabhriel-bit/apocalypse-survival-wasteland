// SÓ NO SERVIDOR DE TESTE. Integração: um vagão do trem nos quatro giros. Cada pedaço tem de cair no lugar girado e com o facing girado junto:
// place template não gira o facing dos blocos do pack, e sem o molde de cada giro o vagão vira uma fileira de chapas de perfil.
intSuite('giradas', c => {
  var X = 7600, Y = 200, Z = 7200, LADO = ['north', 'east', 'south', 'west'], reto = [], cmd = q => c.server.runCommandSilent(q)
  var le = (x, y, z) => { var m = /apocalypse:([a-z_0-9]+)\}\[.*facing=(\w+)(?:,part=(\d+))?/.exec(String(c.level.getBlockState(new INT_BlockPos(X + x, Y + y, Z + z)))); return m ? [m[1] + '.' + m[3], LADO.indexOf(String(m[2]))] : null }
  var tira = () => { for (var y = 0; y < 9; y++) cmd('fill ' + (X - 19) + ' ' + (Y + y) + ' ' + (Z - 19) + ' ' + (X + 19) + ' ' + (Y + y) + ' ' + (Z + 19) + ' air') }
  return [
    [0, () => { cmd('forceload add ' + (X - 20) + ' ' + (Z - 20) + ' ' + (X + 20) + ' ' + (Z + 20)) }],
    [200, () => {
      var x, y, z, q; tira(); vrMolde(c.level, 'freight/car_7', X, Y, Z, 0)
      for (x = 0; x < 9; x++) for (y = 0; y < 9; y++) for (z = 0; z < 19; z++) { q = le(x, y, z); if (q) reto.push([x, y, z, q]) }
      c.ok('o vagão sem girar está inteiro', reto.length > 200, reto.length)
    }],
    [2, () => {
      for (var g = 1; g < 4; g++) {
        var mal = 0, n = 0; tira(); vrMolde(c.level, 'freight/car_7', X, Y, Z, g)
        reto.forEach(r => { var p = vhEn([0, 0, 0, 0, g], r[0], r[2]), k = le(p[0], r[1], p[1]); if (k && k[0] == r[3][0] && k[1] == (r[3][1] + g) % 4) n++; else mal++ })
        c.ok('o vagão girado ' + g * 90 + ' graus gira inteiro', mal == 0 && n > 200, n + ' certos e ' + mal + ' errados')
      }
      tira(); cmd('kill @e[type=item,x=' + (X - 20) + ',y=' + (Y - 10) + ',z=' + (Z - 20) + ',dx=40,dy=30,dz=40]'); cmd('forceload remove ' + (X - 20) + ' ' + (Z - 20) + ' ' + (X + 20) + ' ' + (Z + 20))
    }]
  ]
})
