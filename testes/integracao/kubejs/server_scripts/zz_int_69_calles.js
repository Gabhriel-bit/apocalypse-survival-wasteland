// SÓ NO SERVIDOR DE TESTE. Integração: paleta das ruas vestidas e fios entre os postes.

const CAL_Regs = Java.loadClass('net.minecraftforge.registries.ForgeRegistries')

intSuite('calles', c => {
  var pos = (x, y, z) => new INT_BlockPos(x, y, z)
  var poe = (x, y, z, q) => c.server.runCommandSilent('setblock ' + x + ' ' + y + ' ' + z + ' ' + q)
  var poste = (x, z) => { poe(x, 200, z, 'immersiveengineering:treated_wallmount[facing=north,orientation=side_up]'); poe(x, 201, z, 'immersiveengineering:connector_lv[facing=down]') }
  return [
    [0, () => {
      var ha = {}, faltam = {}, n = 0
      CAL_Regs.BLOCKS.getKeys().forEach(k => { ha[String(k)] = true })
      JsonIO.read('kubejs/data/apocalypse/lostcities/palettes/streets_n.json').palette.forEach(e => {
        if (!e.block) return
        var id = String(e.block).split('[')[0]; n++
        if (!ha[id]) faltam[id] = true
      })
      c.ok('todo bloco da paleta das ruas existe', n > 1000 && Object.keys(faltam).length == 0, n + ' estados; faltam: ' + Object.keys(faltam).slice(0, 8).join(' '))
      c.ok('o script dos fios carregou', !!global.fiosDasRuas)
      c.server.runCommandSilent('forceload add 1000 1000 1070 1030')
    }],
    [40, () => { poste(1026, 1010); poste(1042, 1010); poste(1058, 1012); poe(1026, 201, 1026, 'immersiveengineering:connector_lv[facing=down]') }],
    [20, () => {
      var f = global.fiosDasRuas, n = f.estende(c.level, pos(1026, 201, 1010)) + f.estende(c.level, pos(1042, 201, 1010))
      c.igual('um fio entre dois postes a 16 blocos', n, 1)
      c.igual('repetir não duplica', f.estende(c.level, pos(1026, 201, 1010)) + f.estende(c.level, pos(1042, 201, 1010)), 0)
      c.igual('poste fora da linha fica sem fio', f.estende(c.level, pos(1058, 201, 1012)), 0)
      c.igual('isolador sem braço (posto por jogador) não é tocado', f.estende(c.level, pos(1026, 201, 1026)), 0)
      for (var y = 198; y < 203; y++) poe(1027, y, 1010, 'immersiveengineering:treated_post')
      var antes = c.server.persistentData.getString('apoc_sirenes')
      c.server.persistentData.putString('apoc_sirenes', '')
      c.ok('sirene no alto do poste', f.sirene(c.level, pos(1026, 201, 1010)) && String(c.level.getBlock(1027, 203, 1010).id) == 'weather2:tornado_siren', c.level.getBlock(1027, 203, 1010).id)
      c.igual('só uma sirene por perto', f.sirene(c.level, pos(1042, 201, 1010)), false)
      c.server.persistentData.putString('apoc_sirenes', antes)
      c.server.runCommandSilent('fill 1027 198 1010 1027 203 1010 air')
      c.server.runCommandSilent('fill 1026 200 1010 1058 201 1026 air')
      c.server.runCommandSilent('forceload remove 1000 1000 1070 1030')
    }]
  ]
})
