// Integração: prédios de Larkin (ciudad*.js, data/apocalypse/lostcities), cômodos (cuartos*.js) e trilho posto por modelo.

const CID_Reg = Java.loadClass('mcjty.lostcities.worldgen.lost.cityassets.AssetRegistries')

intSuite('cidades', c => [
  [0, () => {
    var falta = [], n = 0
    global.CIUDAD.concat(global.CIUDAD_SUELTAS).forEach(m => {
      try {
        var q = CID_Reg.MULTI_BUILDINGS.getOrThrow(c.level, m.id), x, z, b
        for (x = 0; x < q.getDimX(); x++) for (z = 0; z < q.getDimZ(); z++) { b = CID_Reg.BUILDINGS.getOrThrow(c.level, String(q.getBuilding(x, z))); n++ }
      } catch (e) { falta.push(m.id + ' ' + String(e).split('\n')[0]) }
    })
    c.igual('o Lost Cities carrega todos os prédios do plano', falta.join(' | '), '')
    c.ok('com todas as partes', n > 500, n)
    ;['apocalypse:larkin_center', 'apocalypse:larkin_suburb'].forEach(s => { var ok = true; try { CID_Reg.CITYSTYLES.getOrThrow(c.level, s) } catch (e) { ok = false } c.ok('estilo ' + s, ok) })
    c.igual('avenidas deste mundo', global.ciudadAvenidas(c.level).length, 2)
    c.igual('todas as peças têm lugar', global.ciudadManzanas([0, 0]).length, global.CIUDAD.length)
    // cinco metros de trilho reto e um cômodo de banheiro fechado
    c.server.runCommandSilent('fill -6 199 -6 6 199 6 stone')
    for (var i = -2; i < 3; i++) c.server.runCommandSilent('setblock ' + i + ' 200 -4 create:track[shape=xo,turn=false]')
    c.server.runCommandSilent('fill -3 200 0 3 203 5 doomsday_decoration:cement_2 hollow')
    c.server.runCommandSilent('setblock -2 201 1 doomsday_decoration:closestool[facing=south]')
    c.server.runCommandSilent('setblock 0 201 1 doomsday_decoration:washbasin[facing=south]')
    c.server.runCommandSilent('setblock 2 201 1 doomsday_decoration:bathtub[facing=south]')
    c.server.runCommandSilent('setblock 0 202 1 doomsday_decoration:mirror[facing=south]')
  }],
  [40, () => {
    var n = 0, i      // no Rhino, o var do cabeçalho de um for não existe depois do laço
    for (i = -2; i < 3; i++) if (String(c.level.getBlock(i, 200, -4).id) == 'create:track') n++
    c.igual('o trilho posto pelo prédio fica no lugar', n, 5)
    var q = global.cuartoDe(c.level, 0, 202, 1)
    c.igual('fora de um prédio público, é casa', q.lugar, 'hogar')
    c.igual('e o cômodo é o banheiro', q.cuarto, 'bano')
    c.server.runCommandSilent('fill -6 199 -6 6 204 6 air')
  }]
])
