// Integração: num prédio infestado de Larkin, o clique no baú chega ao nosso script antes de o Lost Souls cancelar, e a conta é a do mod (predio_trancado.js).
// Rodar: roda.py --raiz <worktree> --sementes -3590386801903754608 --suites predio
var IP_Mao = Java.loadClass('net.minecraft.world.InteractionHand'), IP_Toque = Java.loadClass('net.minecraft.world.phys.BlockHitResult'), IP_Vec3 = Java.loadClass('net.minecraft.world.phys.Vec3'), IP_Dir = Java.loadClass('net.minecraft.core.Direction')
var IP = { conta: null, disse: [] }

intSuite('predio', c => {
  var L = c.level, S = c.server, k = VD.antes && VD.antes.k, D = Java.loadClass('mcjty.lostsouls.data.LostSoulData'), Cfg = Java.loadClass('mcjty.lostsouls.setup.Config'), info = Java.loadClass('mcjty.lostsouls.setup.ModSetup').lostCities.getLostInfo(L), alvo = null, d = null, y = 200
  var toca = () => { IP.disse = []; var p = c.v.p; p.gameMode.useItemOn(p, L, p.getMainHandItem(), IP_Mao.MAIN_HAND, new IP_Toque(new IP_Vec3(alvo[0] + 0.5, y + 0.5, alvo[1] + 0.5), IP_Dir.UP, new INT_BlockPos(alvo[0], y, alvo[1]), false)) }
  return [
    [0, () => {
      intDia(S, 0, 1000)
      ;(k ? k.m : []).forEach(m => { if (alvo != null || m[3] != 'hotel') return
        for (var i = 0; i < 3; i++) for (var j = 0; j < 3; j++) { var x = Number(m[1]) + i, z = Number(m[2]) + j, q = D.getSoulData(L, x, z, info); if (alvo == null && q.isHaunted() && info.getChunkInfo(x, z).getBuildingType() != null) { alvo = [x * 16 + 8, z * 16 + 8]; d = q } } })
      c.ok('há um hotel infestado', alvo != null); if (alvo == null) return
      L.getChunk(alvo[0] >> 4, alvo[1] >> 4); intPlataforma(S, alvo[0], y, alvo[1], 3); S.runCommandSilent('setblock ' + alvo[0] + ' ' + y + ' ' + alvo[1] + ' chest')
      c.v.p = intBot(S, 'BotPredio', alvo[0] + 1, y, alvo[1])
      IP.conta = ptFaltam; ptFaltam = (l, p) => { var n = IP.conta(l, p); IP.disse.push(String(n)); return n }
    }],
    [40, () => {
      if (alvo == null) return
      var t = Math.round(Number(d.getTotalMobs())), antes = Math.round(Number(d.getNumberKilled())), p = c.v.p
      toca(); c.igual('diz quantos faltam', IP.disse.join(), String(t - antes)); c.ok('o baú não abriu', p.containerMenu == p.inventoryMenu)
      d.setNumberKilled(t - 1); toca(); c.igual('falta um', IP.disse.join(), '1')
      d.setNumberKilled(t); toca(); c.igual('limpo: não diz nada', IP.disse.join(), 'null'); c.ok('limpo: o baú abre', p.containerMenu != p.inventoryMenu); p.closeContainer()
      d.setNumberKilled(antes); ptFaltam = IP.conta
      ;[['MESSAGE_UNSAFE_BUILDING', 'trancado'], ['MESSAGE_BUILDING_HAUNTED', 'infestado'], ['MESSAGE_BUILDING_CLEARED', 'limpo'], ['MESSAGE_BUILDING_HALFWAY', 'metade']].forEach(q => c.igual(q[0], String(Cfg[q[0]].get()), 'apocalypse.predio.' + q[1]))
      S.runCommandSilent('setblock ' + alvo[0] + ' ' + y + ' ' + alvo[1] + ' air'); intSai(S, 'BotPredio')
    }]
  ]
})
