// SÓ NO SERVIDOR DE TESTE. Os helicópteros saem a 0,87 nos dados que o servidor manda; o avião não muda.
intSuite('aeronaves', ctx => {
  var n = {}, r = x => Math.round(Number(x) * 1000) / 1000, assento = (id, k) => r(n['civilian_aviation:' + id].getPassengerPositions().get(0).get(0)[k]())
  return [[0, () => {
    Java.loadClass('immersive_aircraft.data.VehicleDataLoader').REGISTRY.forEach((id, d) => { n[String(id)] = d })
    ctx.igual('assento do Ranger', assento('bell206_olive', 'y'), 0.598)
    ctx.igual('assento do Dragonfly', assento('bell47g', 'y'), 0.782)
    ctx.igual('a cauda do Ranger encurta', r(n['civilian_aviation:bell206_olive'].getBoundingBoxes().get(3).z()), -7.313)
    ctx.ok('o Skyhawk continua igual', assento('skyhawk_blank', 'y') > 0)
  }]]
})
