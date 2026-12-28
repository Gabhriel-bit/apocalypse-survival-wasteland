// La moto anda con Ultimate Car Mod, que el pack ya trae. Su "carroceria" es un objeto nuestro: la del SUV (acepta la rueda grande, que sube un bloque)
// con dos ruedas, 0,9 m de ancho y la aceleracion del deportivo. El mod no deja elegir esas medidas, asi que se escriben una sola vez, al arrancar.
// No se hereda la clase desde aca: el cliente y el servidor llamarian al guion a la vez. El dibujo: vehiculos_instalados.js. El color va en el NBT del objeto: {cor:"7"}.

function vmoCarroceria() {
  var Campo = Java.loadClass('org.apache.commons.lang3.reflect.FieldUtils'), Rueda = Java.loadClass('org.joml.Vector3d'), Sport = Java.loadClass('de.maxhenkel.car.entity.car.parts.PartBodySport')
  var Suv = Java.loadClass('de.maxhenkel.car.entity.car.parts.PartBodySUV'), RL = Java.loadClass('net.minecraft.resources.ResourceLocation'), Lista = Java.loadClass('java.util.ArrayList')
  var c = new Suv(new RL('car', 'textures/entity/car_wood_oak.png'), 'white'), dos = new Lista(), dep = new Sport(new RL('car', 'textures/entity/car_wood_oak.png'), 'white')
  dos.add(new Rueda(0, 0.375, 0.78)); dos.add(new Rueda(0, 0.375, -0.78))
  function pone(campo, valor) { Campo.writeField(c, campo, valor, true) }
  pone('wheelOffsets', dos.toArray(c.getPlayerOffsets()))
  pone('width', Java.loadClass('java.lang.Float').valueOf('0.9')); pone('height', Java.loadClass('java.lang.Float').valueOf('1.5'))
  ;['maxSpeed', 'acceleration', 'fuelEfficiency'].forEach(function (k) { pone(k, Campo.readField(dep, k, true)) })
  pone('translationKey', 'motorcycle')
  return c
}

if (Platform.isLoaded('car') && Platform.isLoaded('doomsday_decoration')) StartupEvents.registry('item', event => {
  event.createCustom('kubejs:motorcycle_frame', () => {
    var Pieza = Java.loadClass('de.maxhenkel.car.items.ItemCarPart')
    return new Pieza(vmoCarroceria())
  })
})
