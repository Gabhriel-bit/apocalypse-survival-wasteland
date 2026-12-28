// SÓ NO SERVIDOR DE TESTE. Integração: o pátio de trens de Larkin. Todo bloco das paletas existe, e as curvas gravadas na peça, lidas pelo próprio Lost Cities,
// continuam unidas depois que o Create as confere (ele apaga a que não fecha).

const PATIO_Reg = Java.loadClass('mcjty.lostcities.worldgen.lost.cityassets.AssetRegistries')

intSuite('patio', c => {
  var X = 5008, Y = 200, Z = 5008, curvas = [], cmd = q => c.server.runCommandSilent(q), chunks = q => cmd('forceload ' + q + ' ' + (X - 8) + ' ' + (Z - 8) + ' ' + (X + 120) + ' ' + (Z + 120))
  return [
    [0, () => { chunks('add') }],
    [300, () => {
      var multi = PATIO_Reg.MULTI_BUILDINGS.getOrThrow(c.level, 'apocalypse:larkin_patio'), vazios = [], trilhos = 0, cx, cz
      c.igual('sete por sete chunks', multi.getDimX() + 'x' + multi.getDimZ(), '7x7')
      for (cx = 0; cx < 7; cx++) for (cz = 0; cz < 7; cz++) {
        var nome = 'apocalypse:larkin_patio_' + cx + '_' + cz, parte = PATIO_Reg.PARTS.getOrThrow(c.level, nome + '_0_0_0'), via = {}, x, y, z
        PATIO_Reg.PALETTES.getOrThrow(c.level, nome).getPalette().entrySet().forEach(e => {
          var b = String(e.getValue().blocks()), letra = String(e.getKey()), info = e.getValue().info(); if (letra != ' ' && (b.indexOf('minecraft:air') >= 0 || b == 'null')) vazios.push(nome + ' ' + letra.codePointAt(0))
          if (b.indexOf('create:track}') >= 0) via[letra] = [b.indexOf('turn=true') >= 0, info == null || info.tag() == null ? '' : String(info.tag())]
        })
        if (Object.keys(via).length == 0) continue
        for (y = 0; y < 3; y++) for (x = 0; x < 16; x++) for (z = 0; z < 16; z++) {
          var t = via[String(parte.getPaletteChar(x, y, z))]; if (!t) continue
          var p = [X + cx * 16 + x, Y + y, Z + cz * 16 + z]; trilhos++; if (t[0]) curvas.push(p)
          cmd('setblock ' + p[0] + ' ' + (p[1] - 1) + ' ' + p[2] + ' gravel'); cmd('setblock ' + p.join(' ') + ' create:track[shape=zo,turn=' + t[0] + ']' + t[1])
        }
      }
      c.igual('todo bloco da paleta existe', vazios.join(' | '), ''); c.ok('as vias estão na peça', trilhos > 600, trilhos); c.igual('pontas de curva', curvas.length, 12)
    }],
    [100, () => {
      var n = 0; curvas.forEach(p => { var e = c.level.getBlock(p[0], p[1], p[2]).entity, u = e ? e.getConnections() : null, l; if (u == null || u.size() != 1) return; l = Number(u.values().iterator().next().getLength()); if (l > 13 && l < 17) n++ })
      c.igual('curvas que o Create mantém unidas', n, curvas.length)
      cmd('fill ' + X + ' ' + (Y - 1) + ' ' + Z + ' ' + (X + 111) + ' ' + Y + ' ' + (Z + 111) + ' air'); cmd('fill ' + X + ' ' + (Y + 1) + ' ' + Z + ' ' + (X + 111) + ' ' + (Y + 2) + ' ' + (Z + 111) + ' air'); chunks('remove'); cmd('kill @e[type=item]')
    }]
  ]
})
