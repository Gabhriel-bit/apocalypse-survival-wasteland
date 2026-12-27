// SÓ NO SERVIDOR DE TESTE. O quadro da moto é uma peça de verdade do mod de carros, tem receita, e os helicópteros saem a 0,87 nos dados que o servidor manda.
intSuite('vehiculos', ctx => {
  var r = x => Math.round(Number(x) * 1000) / 1000
  return [[0, () => {
    var q = Item.of('kubejs:motorcycle_frame'), p = q.getItem().getPart(q), n = {}
    ctx.igual('a moto tem duas rodas', p.getWheelOffsets().length, 2)
    ctx.igual('largura', r(p.getWidth()), 0.9)
    ctx.igual('sete receitas da moto', ctx.server.getRecipeManager().getRecipes().stream().filter(x => String(x.getId()).indexOf('apocalypse:veiculos/motorcycle_frame_') == 0).count(), 7)
    Java.loadClass('immersive_aircraft.data.VehicleDataLoader').REGISTRY.forEach((id, d) => { n[String(id)] = d })
    ctx.igual('assento do Ranger', r(n['civilian_aviation:bell206_olive'].getPassengerPositions().get(0).get(0).y()), 0.598)
    ctx.igual('assento do Dragonfly', r(n['civilian_aviation:bell47g'].getPassengerPositions().get(0).get(0).y()), 0.782)
  }]]
})
