// El Dragonfly (Bell 47G), el Ranger (Bell 206) y el Comanche de Civilian Aviation miden hasta 1,46 veces el real. Aca se achican a 0,87:
// asientos, zonas de choque, soportes y estelas en los datos ya cargados, y el dibujo envolviendo el del mod. No se copia ni se reparte ningun archivo suyo.
// 0,87 es la escala mas chica en la que entra la cabeza del piloto. asiento: altura corregida en metros; sin ella, se achica como lo demas.
global.AERONAVES = [
  { id: /^civilian_aviation:bell206_/, k: 0.87, asiento: 0.598 },
  { id: /^civilian_aviation:bell47g/, k: 0.87, asiento: 0.782 },
  { id: /^civilian_aviation:comanche_/, k: 0.87, asiento: 0.755 }
]

var AER = { hechos: null, erro: false }

function aerCual(id) { var l = global.AERONAVES.filter(function (a) { return a.id.test(id) }); return l.length ? l[0] : null }

// Achica los datos de una aeronave. Las listas del mod son las mismas que despues manda a cada jugador.
function aerAchica(d, a, Asiento, Caja, Estela) {
  var k = a.k, i, j, l, p, listas = d.getPassengerPositions()
  for (i = 0; i < listas.size(); i++) for (l = listas.get(i), j = 0; j < l.size(); j++) { p = l.get(j); l.set(j, new Asiento(p.x() * k, a.asiento === undefined ? p.y() * k : a.asiento, p.z() * k, p.yaw(), p.pitch(), p.roll())) }
  l = d.getBoundingBoxes()
  for (i = 0; i < l.size(); i++) { p = l.get(i); l.set(i, new Caja(p.width() * k, p.height() * k, p.x() * k, p.y() * k, p.z() * k)) }
  l = d.getTrails()
  for (i = 0; i < l.size(); i++) { p = l.get(i); l.set(i, new Estela(p.x() * k, p.y() * k, p.z() * k, p.size() * k, p.rotate(), p.gray(), p.length())) }
  d.getWeaponMounts().values().forEach(function (tipos) {
    tipos.values().forEach(function (mont) { mont.forEach(function (w) { var t = w.transform(); t.setTranslation(t.m30() * k, t.m31() * k, t.m32() * k) }) })
  })
}

// Corre cada vez que el servidor termina de cargar los datos, antes de mandarlos. El mapa recuerda lo hecho: nada se achica dos veces.
function aerDatos() {
  var L = Java.loadClass('immersive_aircraft.data.VehicleDataLoader').REGISTRY, m = 'immersive_aircraft.entity.misc.', n = 0
  if (AER.hechos == null) AER.hechos = new (Java.loadClass('java.util.WeakHashMap'))()
  var Asiento = Java.loadClass(m + 'PositionDescriptor'), Caja = Java.loadClass(m + 'BoundingBoxDescriptor'), Estela = Java.loadClass(m + 'TrailDescriptor')
  L.forEach(function (id, d) {
    var a = aerCual(String(id))
    if (a == null || AER.hechos.containsKey(d)) return
    AER.hechos.put(d, true); aerAchica(d, a, Asiento, Caja, Estela); n++
  })
  if (n > 0) console.info('[Apocalypse] aeronaves a escala: ' + n)
  return n
}

// El dibujo: el del mod, achicado. Se vuelve a poner cada vez que el juego recarga los paquetes de recursos.
function aerDibujo(ctx) {
  var Base = Java.loadClass('net.minecraft.client.renderer.entity.EntityRenderer'), Tipos = Java.loadClass('net.minecraft.core.registries.BuiltInRegistries').ENTITY_TYPE
  var disp = Java.loadClass('net.minecraft.client.Minecraft').getInstance().getEntityRenderDispatcher(), mapa = new (Java.loadClass('java.util.HashMap'))(disp.renderers), n = 0
  disp.renderers.forEach(function (tipo, orig) {
    var a = aerCual(String(Tipos.getKey(tipo)))
    if (a == null) return
    var k = a.k
    // nombres internos de EntityRenderer: m_7392_ = render, m_5478_ = getTextureLocation, m_5523_ = shouldRender
    mapa.put(tipo, new JavaAdapter(Base, {
      m_7392_: function (e, yaw, pt, pose, buf, luz) {
        pose.pushPose()
        pose.scale(k, k, k)
        try { orig.render(e, yaw, pt, pose, buf, luz) } catch (err) { if (!AER.erro) { AER.erro = true; console.error('[Apocalypse] aeronaves: dibujo: ' + err) } }
        pose.popPose()
      },
      m_5478_: function (e) { return orig.getTextureLocation(e) },
      m_5523_: function (e, vista, x, y, z) { return orig.shouldRender(e, vista, x, y, z) }
    }, ctx))
    n++
  })
  disp.renderers = mapa
  console.info('[Apocalypse] aeronaves dibujadas a escala: ' + n)
}

if (Platform.isLoaded('civilian_aviation') && Platform.isLoaded('immersive_aircraft')) {
  ForgeEvents.onEvent('net.minecraftforge.event.TagsUpdatedEvent', function (event) { try { aerDatos() } catch (e) { console.error('[Apocalypse] aeronaves: datos: ' + e) } })
  if (Platform.isClientEnvironment()) ForgeModEvents.onEvent('net.minecraftforge.client.event.EntityRenderersEvent$AddLayers', function (event) { try { aerDibujo(event.getContext()) } catch (e) { console.error('[Apocalypse] aeronaves: dibujante: ' + e) } })
}
