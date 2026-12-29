// Integração: carros e móveis de mais de um bloco. O mod enche o desenho com celdas invisíveis; revistar e quebrar têm de valer por qualquer uma,
// e o mesmo móvel não pode dar duas vezes por celdas diferentes. Passa por todos os blocos de REGISTRO.TIPO.   Dentro de funções é var (Rhino).
const GRA = { X: 2600, Y: 200, Z: 0, N: 8, P: 9, celda: 'doomsday_decoration:vehicle_collision' }

function graId(c, q) { return String(c.level.getBlock(q[0], q[1], q[2]).id) }
function graCeldas(c, x, y, z) {
  var l = []
  for (var a = -4; a <= 4; a++) for (var b = -1; b <= 5; b++) for (var d = -4; d <= 4; d++) if (graId(c, [x + a, y + b, z + d]) == GRA.celda) l.push([x + a, y + b, z + d])
  return l
}
function graClica(c, p, q) {
  p.closeMenu(); p.teleportTo(q[0] + 0.5, q[1], q[2] + 1.5); p.setYaw(180); p.setPitch(40)
  p.gameMode.useItemOn(p, c.level, p.getMainHandItem(), INT_Mao.MAIN_HAND, new INT_Toque(new INT_Vec3(q[0] + 0.5, q[1] + 0.5, q[2] + 0.5), INT_Dir.UP, new INT_BlockPos(q[0], q[1], q[2]), false))
  return global.REG.buscas[String(p.uuid)]
}
// o que fica no lugar de um móvel golpeado: o resto dele, igual ao golpe no próprio bloco; nada, se ele não se desmonta ou não tem resto
function graFica(id) { var r = global.DES.resto(id); return !r || global.DESARME.DA[r].mat ? 'minecraft:air' : 'apocalypse:' + r }
function graSolta(p) { delete global.REG.buscas[String(p.uuid)]; p.closeMenu() }

intSuite('botin_grandes', c => {
  c.folga = 900000
  var ids = Object.keys(global.REGISTRO.TIPO), lote = [], n = 0, falhas = { posto: [], celda: [], outra: [], vez: [], quebra: [], sobra: [] }, multi = 0, celdas = 0, ficha = {}, passos
  var bot = i => INT.bots['BotGra' + i], outro = () => INT.bots.BotGra8
  var dono = i => [GRA.X + (i % 4) * GRA.P, GRA.Y, GRA.Z + Math.floor(i / 4) * GRA.P]
  var limpa = q => { var d = regGuarda(c.server), k = regChave(c.level, q[0], q[1], q[2]); d.remove('v' + k); d.remove('p' + k); d.remove(k); delete global.REG.vivos[k] }
  var poe = i => {
    var q = dono(i), id = lote[i]
    c.server.runCommandSilent('setblock ' + q.join(' ') + ' minecraft:air'); limpa(q)
    c.server.runCommandSilent('setblock ' + q.join(' ') + ' ' + id)
  }
  passos = [
    [0, () => {
      intPlataforma(c.server, GRA.X + 13, GRA.Y, GRA.Z + 4, 22); intDia(c.server, 1, 1000)
      for (var i = 0; i <= 8; i++) { var p = intBot(c.server, 'BotGra' + i, GRA.X, GRA.Y, GRA.Z - 6); p.getInventory().clearContent(); p.setNoGravity(true); p.abilities.invulnerable = true }
    }],
    [40, () => {                                          // põe oito
      lote = ids.slice(n, n + GRA.N)
      for (var i = 0; i < lote.length; i++) poe(i)
    }],
    [3, () => {                                           // cada celda leva ao dono
      for (var i = 0; i < lote.length; i++) {
        var q = dono(i), l = graCeldas(c, q[0], q[1], q[2])
        if (graId(c, q) != lote[i]) { falhas.posto.push(lote[i] + '=' + graId(c, q)); continue }
        ficha[lote[i]] = l.length; celdas += l.length; if (l.length) multi++
        l.concat([q]).forEach(o => {
          var s = graClica(c, bot(i), o)
          if (!s || s.x != q[0] || s.y != q[1] || s.z != q[2]) falhas.celda.push(lote[i] + '@' + (o[0] - q[0]) + ',' + (o[1] - q[1]) + ',' + (o[2] - q[2]))
          graSolta(bot(i))
        })
      }
    }],
    [7, () => {                                           // uma busca inteira, pela celda mais longe
      c.v.abre = Number(global.REG.conta.abre); c.v.foi = 0
      for (var i = 0; i < lote.length; i++) {
        var q = dono(i); if (graId(c, q) != lote[i]) continue
        var l = graCeldas(c, q[0], q[1], q[2]).concat([q]), far = l.reduce((a, o) => Math.abs(o[0] - q[0]) + Math.abs(o[2] - q[2]) > Math.abs(a[0] - q[0]) + Math.abs(a[2] - q[2]) ? o : a, q)
        var s = graClica(c, bot(i), far)
        if (s) { s.t = 1000; c.v.foi++ }
      }
    }],
    [7, () => {                                           // e depois, por nenhuma outra
      for (var i = 0; i < lote.length; i++) if (global.REG.buscas[String(bot(i).uuid)]) falhas.outra.push(lote[i] + ' não terminou')
      if (Number(global.REG.conta.abre) - c.v.abre != c.v.foi - lote.filter(t => global.REGISTRO.TIPO[t] == 'pista').length) falhas.vez.push('lote ' + n + ': ' + (Number(global.REG.conta.abre) - c.v.abre) + ' de ' + c.v.foi)
      for (var i = 0; i < lote.length; i++) {
        bot(i).closeMenu()
        if (global.REGISTRO.TIPO[lote[i]] == 'pista') continue        // a mochila é de cada um
        var q = dono(i)
        graCeldas(c, q[0], q[1], q[2]).concat([q]).forEach(o => { if (graClica(c, outro(), o)) falhas.vez.push(lote[i] + '@' + (o[0] - q[0]) + ',' + (o[1] - q[1]) + ',' + (o[2] - q[2])); graSolta(outro()) })
      }
      for (var i = 0; i < lote.length; i++) if (ficha[lote[i]]) poe(i)
    }],
    [3, () => {                                           // quebrado por uma celda: dá o que tinha, deixa o mesmo resto que o golpe no bloco e nenhuma celda solta
      for (var i = 0; i < lote.length; i++) {
        if (!ficha[lote[i]]) continue
        var q = dono(i), l = graCeldas(c, q[0], q[1], q[2]), o = l[0], a = Number(global.REG.conta.abre)
        if (!o) { falhas.quebra.push(lote[i] + ' sem celdas'); continue }
        bot(i).teleportTo(o[0] + 0.5, o[1], o[2] + 1.5)
        bot(i).gameMode.destroyBlock(new INT_BlockPos(o[0], o[1], o[2]))
        if (graId(c, q) != graFica(lote[i]) || Number(global.REG.conta.abre) != a + 1) falhas.quebra.push(lote[i] + ' ' + graId(c, q) + ' ' + (Number(global.REG.conta.abre) - a))
      }
    }],
    [3, () => {
      for (var i = 0; i < lote.length; i++) { var q = dono(i); c.server.runCommandSilent('setblock ' + q.join(' ') + ' minecraft:air'); limpa(q); if (graCeldas(c, q[0], q[1], q[2]).length) falhas.sobra.push(lote[i]) }
      intLimpa(c.level, GRA.X + 13, GRA.Y, GRA.Z + 4, 24)
      n += GRA.N
      if (n < ids.length) { passos[1][0] = 4; c.i = 0; return }               // o próximo lote volta ao passo de pôr
      JsonIO.write('local/botin_grandes.json', { celdas: ficha, falhas: falhas })
      c.ok('passou por todos os móveis', ids.length > 330, ids.length + ' blocos, ' + multi + ' com celdas, ' + celdas + ' celdas')
      c.ok('os grandes são muitos', multi > 150, multi)
      c.igual('todos foram postos', falhas.posto.join(' '), '')
      c.igual('toda celda abre o seu móvel', falhas.celda.length + ' ' + falhas.celda.slice(0, 12).join(' '), '0 ')
      c.igual('toda busca pela celda mais longe termina', falhas.outra.slice(0, 12).join(' '), '')
      c.igual('nenhum móvel dá duas vezes', falhas.vez.slice(0, 12).join(' '), '')
      c.igual('quebrado por uma celda, dá o que tinha', falhas.quebra.slice(0, 12).join(' '), '')
      c.igual('nenhuma celda sobra', falhas.sobra.slice(0, 12).join(' '), '')
      for (var i = 0; i <= 8; i++) intSai(c.server, 'BotGra' + i)
    }]
  ]
  return passos
})
