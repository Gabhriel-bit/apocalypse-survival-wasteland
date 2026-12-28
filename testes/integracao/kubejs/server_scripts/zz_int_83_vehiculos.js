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

// A subida de degraus vista pelo servidor: recebe as posições que o jogo de quem dirige manda. Uma por tique, não pode recusar nenhuma.
// Com meio segundo de atraso chegam dez juntas: entre uma e outra o carro não tem tique, o Minecraft mede com a caixa de fábrica (1 x 1) e sem saber que ele está no chão, e recusa algum degrau.
// Aí quem dirige volta para onde o servidor o deixou, como no jogo, e tem de chegar em cima mesmo assim, com cinco voltas no máximo.
// Mais de dez blocos num tique o próprio Minecraft recusa, em qualquer veículo: com a moto a fundo são dezesseis avisos.
// O servidor só ouve quem dirige depois que o tique da conexão anota o veículo; os jogadores da prova não têm esse tique, então ele é chamado aqui.
// O guia só serve para montar o aviso e fica fora do mundo: dentro dele, os dois carros batem um no outro.
intSuite('subida', ctx => {
  var s = ctx.server, L = ctx.level, X = 480, Y = 200, Z = 400, v = ctx.v, passos = [], bordas = [4, 8, 12, 14, 16, 18, 19, 20, 21]      // degraus de um bloco: a cada quatro, a cada dois e um atrás do outro
  var alto = z => Y + bordas.filter(b => z > Z + b + 0.001).length
  var monta = (pecas, x) => {
    var c = L.createEntity('car:car'), inv = c.getPartInventory(), i = 0
    c.setPosition(x, Y, Z - 6); pecas.forEach(q => { for (var k = 0; k < q[1]; k++) inv.setItem(i++, Item.of(q[0])) }); c.setPartSerializer(); c.spawn(); return c
  }
  var P = () => INT.bots.Subida, Pacote = Java.loadClass('net.minecraft.network.protocol.game.ServerboundMoveVehiclePacket')
  var anda = (c, vezes) => {
    var antes = v.volta
    P().connection.tick()
    for (var k = 0; k < vezes && v.z < Z + 30; k++) {
      v.z += v.passo; var y = alto(v.z + v.meio); v.guia.setPosition(v.x, y, v.z); P().connection.handleMoveVehicle(new Pacote(v.guia)); v.n++
      if (Math.abs(Number(c.getZ()) - v.z) > 0.01 || Math.abs(Number(c.getY()) - y) > 0.01) { if (v.volta++ == 0) v.onde = 'primeiro em ' + r1(v.z - Z) + ', altura ' + r1(y - Y) + ', o veículo ficou em ' + r1(c.getZ() - Z) + ', altura ' + r1(c.getY() - Y) }
    }
    if (v.volta > antes) { v.z = Number(c.getZ()); v.devolve++ }
  }
  ;[['moto', [['kubejs:motorcycle_frame', 1], ['car:engine_3_cylinder', 1], ['car:big_wheel', 2], ['car:small_tank', 1]]], ['caminhonete', [['car:green_suv_body', 1], ['car:engine_6_cylinder', 1], ['car:big_wheel', 4], ['car:medium_tank', 1]]]].forEach(q => [[1, 'um aviso por tique'], [10, 'dez de uma vez']].forEach(m => {
    passos.push([10, () => { if (P()) intSai(s, 'Subida'); intBot(s, 'Subida', X + 6, Y, Z - 6); v.x = X + 0.5; v.z = Z - 6; v.passo = q[0] == 'moto' ? 0.65 : 0.55; v.n = 0; v.volta = 0; v.devolve = 0; v.onde = ''; v.c = monta(q[1], v.x); v.guia = L.createEntity('car:car') }])
    passos.push([10, () => { P().startRiding(v.c, true) }]); passos.push([10, () => { v.c.setMaxUpStep(1); v.meio = Number(v.c.getCarWidth()) / 2; ctx.igual(q[0] + ', ' + m[1] + ': jogador ao volante', String(v.c.getControllingPassenger()) == String(P()) && String(P().getVehicle()) == String(v.c), true); P().connection.tick() }])
    for (var k = 0; k < (m[0] == 1 ? 70 : 14); k++) passos.push([1, () => anda(v.c, m[0])])
    passos.push([2, () => { if (m[0] == 1) ctx.ok(q[0] + ', ' + m[1] + ': nenhum aviso recusado', v.volta == 0, v.volta + ' de ' + v.n + ' ' + v.onde); else ctx.ok(q[0] + ', ' + m[1] + ': cinco voltas no máximo', v.devolve <= 5, v.devolve + ' voltas, ' + v.volta + ' recusados de ' + v.n + ' ' + v.onde); ctx.igual(q[0] + ', ' + m[1] + ': chegou em cima', r1(v.c.getY()), Y + bordas.length); ctx.ok('andou', v.n > 40, String(v.n)); P().stopRiding(); v.c.discard() }])
  }))
  function r1(n) { return Math.round(Number(n) * 10) / 10 }
  return [[0, () => { intPlataforma(s, X, Y, Z + 10, 24); bordas.forEach((b, k) => s.runCommandSilent('fill ' + (X - 3) + ' ' + (Y + k) + ' ' + (Z + b) + ' ' + (X + 3) + ' ' + (Y + k) + ' ' + (Z + 34) + ' stone')) }], [30, () => {}]].concat(passos).concat([[0, () => intSai(s, 'Subida')]])
})
