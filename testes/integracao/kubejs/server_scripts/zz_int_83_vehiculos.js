// SÓ NO SERVIDOR DE TESTE. O quadro da moto é uma peça de verdade do mod de carros, tem receita e os carros de madeira também têm desenho novo.
intSuite('vehiculos', ctx => {
  var r = x => Math.round(Number(x) * 1000) / 1000
  return [[0, () => {
    var q = Item.of('kubejs:motorcycle_frame'), p = q.getItem().getPart(q), qual = id => { var c = global.veiCarroceria(Item.of(id)); return c == null ? null : String(c[0]) }
    ctx.igual('a moto tem duas rodas', p.getWheelOffsets().length, 2)
    ctx.igual('largura', r(p.getWidth()), 0.9)
    ctx.igual('sete receitas da moto', ctx.server.getRecipeManager().getRecipes().stream().filter(x => String(x.getId()).indexOf('apocalypse:veiculos/motorcycle_frame_') == 0).count(), 7)
    ctx.igual('carros de madeira: o pequeno é sedã, o grande caminhonete', qual('car:dark_oak_body') + ' ' + qual('car:big_dark_oak_body'), 'car:sport car:suv'); ctx.igual('uma roda não é carroceria', qual('car:wheel'), null)
    var sem = [], corpos = 0
    Java.loadClass('net.minecraft.core.registries.BuiltInRegistries').ITEM.keySet().forEach(id => { if (/^car:.*_body$/.test(String(id))) { corpos++; if (qual(String(id)) == null) sem.push(String(id)) } })
    ctx.igual('nenhuma carroceria do mod ficou sem desenho', corpos + ' ' + sem.join(','), '64 ')
  }]]
})

// A subida de degraus vista pelo servidor: recebe as posições que o jogo de quem dirige manda, uma por tique e depois vinte de uma vez, como quando o servidor está atrasado. Se ele recusa uma, devolve o veículo para trás.
intSuite('subida', ctx => {
  var s = ctx.server, L = ctx.level, X = 480, Y = 200, Z = 400, v = ctx.v, passos = [], bordas = [4, 8, 12, 14, 16, 18, 19, 20, 21]      // degraus de um bloco: a cada quatro, a cada dois e um atrás do outro
  var alto = z => Y + bordas.filter(b => z >= Z + b).length
  var monta = (pecas, x) => {
    var c = L.createEntity('car:car'), inv = c.getPartInventory(), i = 0
    c.setPosition(x, Y, Z - 6); pecas.forEach(q => { for (var k = 0; k < q[1]; k++) inv.setItem(i++, Item.of(q[0])) }); c.setPartSerializer(); c.spawn(); return c
  }
  var P = () => INT.bots.Subida, Pacote = Java.loadClass('net.minecraft.network.protocol.game.ServerboundMoveVehiclePacket')
  var anda = (c, vezes) => { for (var k = 0; k < vezes && v.z < Z + 30; k++) { v.z += v.passo; var y = alto(v.z + v.meio); v.guia.setPosition(v.x, y, v.z); P().connection.handleMoveVehicle(new Pacote(v.guia)); v.n++; if (Math.abs(Number(c.getZ()) - v.z) > 0.01 || Math.abs(Number(c.getY()) - y) > 0.01) v.volta++ } }
  ;[['moto', [['kubejs:motorcycle_frame', 1], ['car:engine_3_cylinder', 1], ['car:big_wheel', 2], ['car:small_tank', 1]], 0.45], ['caminhonete', [['car:green_suv_body', 1], ['car:engine_6_cylinder', 1], ['car:big_wheel', 4], ['car:medium_tank', 1]], 0.8]].forEach(q => [[1, 'um aviso por tique'], [20, 'vinte de uma vez']].forEach(m => {
    passos.push([10, () => { v.x = X + 0.5; v.z = Z - 6; v.passo = q[0] == 'moto' ? 0.65 : 0.55; v.meio = q[2]; v.n = 0; v.volta = 0; v.c = monta(q[1], v.x); v.guia = monta(q[1], v.x + 9); v.guia.setNoGravity(true) }])
    passos.push([10, () => { P().startRiding(v.c, true) }]); passos.push([10, () => { v.c.setMaxUpStep(1) }])
    for (var k = 0; k < Math.ceil(70 / m[0]); k++) passos.push([1, () => anda(v.c, m[0])])
    passos.push([2, () => { ctx.igual(q[0] + ', ' + m[1] + ': avisos recusados', v.volta, 0); ctx.igual(q[0] + ', ' + m[1] + ': chegou em cima', r1(v.c.getY()), Y + bordas.length); ctx.ok('andou', v.n > 40, String(v.n)); P().stopRiding(); v.c.discard(); v.guia.discard() }])
  }))
  function r1(n) { return Math.round(Number(n) * 10) / 10 }
  return [[0, () => { intPlataforma(s, X, Y, Z + 10, 24); bordas.forEach((b, k) => s.runCommandSilent('fill ' + (X - 3) + ' ' + (Y + k) + ' ' + (Z + b) + ' ' + (X + 3) + ' ' + (Y + k) + ' ' + (Z + 34) + ' stone')); intBot(s, 'Subida', X + 6, Y, Z - 6) }], [30, () => {}]].concat(passos).concat([[0, () => intSai(s, 'Subida')]])
})
