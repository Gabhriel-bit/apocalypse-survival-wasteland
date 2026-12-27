// Dibuja sobre el vehiculo que anda el modelo de adorno que el pack YA TRAE, leido del juego, sin copiar nada. Solo cliente, sin mod nuevo.
// Tabla: vehiculos_instalados_tabla.js. Si algo falla, avisa una vez, deja de dibujar y vuelve el dibujo del mod.
// Reglas del Rhino: var adentro de funciones, nada de const/let en el if del cliente, tiempo por Date.now(), sin Math.PI.

var VEI = { j: null, piezas: {}, rueda: {}, roto: false, n: 0, cual: {}, dentro: false, auto: null, viejos: null }

function veiClases() {
  if (VEI.j) return VEI.j
  var RL = Java.loadClass('net.minecraft.resources.ResourceLocation')
  VEI.j = {
    RL: RL, mc: Java.loadClass('net.minecraft.client.Minecraft').getInstance(), Modelo: Java.loadClass('net.minecraft.client.renderer.block.model.BlockModel'),
    Cara: Java.loadClass('net.minecraft.client.renderer.block.model.BlockElementFace'), Horno: Java.loadClass('net.minecraft.client.renderer.block.model.FaceBakery'), Giro: Java.loadClass('net.minecraft.client.resources.model.BlockModelRotation'), Caja: Java.loadClass('net.minecraft.world.phys.AABB'), Auto: Java.loadClass('de.maxhenkel.car.entity.car.base.EntityVehicleBase'),
    Hecho: Java.loadClass('net.minecraft.client.resources.model.SimpleBakedModel'), Trans: Java.loadClass('net.minecraft.client.renderer.block.model.ItemTransforms').NO_TRANSFORMS, Sobre: Java.loadClass('net.minecraft.client.renderer.block.model.ItemOverrides').EMPTY,
    lados: Java.loadClass('net.minecraft.core.Direction').values(), Mapa: Java.loadClass('java.util.HashMap'), Lista: Java.loadClass('java.util.ArrayList'), Eje: Java.loadClass('com.mojang.math.Axis'), Luz: Java.loadClass('net.minecraft.client.renderer.LevelRenderer'),
    atlas: Java.loadClass('net.minecraft.world.inventory.InventoryMenu').BLOCK_ATLAS, ejes: Java.loadClass('net.minecraft.core.Direction$Axis'), capa: null
  }
  VEI.j.capa = Java.loadClass('net.minecraft.client.renderer.RenderType').entityCutout(VEI.j.atlas)
  return VEI.j
}

// Una cara con chapa y vidrio juntos se parte en rectangulos, para tenir solo la chapa. Cada pedazo es la misma cara horneada de nuevo con las esquinas corridas:
// 8 enteros por vertice, posicion en 0-2 y textura en 4-5. La esquina se reconoce por su lugar en la textura, no por el orden.
function veiCorta(rs, de, lista) {
  var F = Java.loadClass('java.lang.Float'), x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9
  rs.forEach(function (g) { x0 = Math.min(x0, g[0]); y0 = Math.min(y0, g[1]); x1 = Math.max(x1, g[2]); y1 = Math.max(y1, g[3]) })
  rs.forEach(function (g) {
    var q = de(g[4] == 1), v = q.getVertices(), esq = [], punta = {}, i, j, n = [0, 1, 2, 4, 5]
    for (i = 0; i < 4; i++) { esq.push(n.map(function (k) { return Number(F.intBitsToFloat(v[i * 8 + k])) })) }
    var um = Math.min(esq[0][3], esq[1][3], esq[2][3], esq[3][3]), ux = Math.max(esq[0][3], esq[1][3], esq[2][3], esq[3][3]), vm = Math.min(esq[0][4], esq[1][4], esq[2][4], esq[3][4]), vx = Math.max(esq[0][4], esq[1][4], esq[2][4], esq[3][4])
    var lado = esq.map(function (p) { return [p[3] - um > ux - p[3] ? 1 : 0, p[4] - vm > vx - p[4] ? 1 : 0] })
    for (i = 0; i < 4; i++) punta[lado[i][0] + '' + lado[i][1]] = esq[i]
    for (i = 0; i < 4; i++) {
      var a = (g[lado[i][0] == 1 ? 2 : 0] - x0) / (x1 - x0), b = (g[lado[i][1] == 1 ? 3 : 1] - y0) / (y1 - y0)
      for (j = 0; j < 5; j++) v[i * 8 + n[j]] = F.floatToRawIntBits(F.valueOf(String((punta['00'][j] * (1 - a) + punta['10'][j] * a) * (1 - b) + (punta['01'][j] * (1 - a) + punta['11'][j] * a) * b)))
    }
    lista.add(q)
  })
}

// Corre una cara horneada: la mitad de atras del auto se hornea ya girada, y el horno gira alrededor de su propio bloque
function veiCorre(q, dz) {
  var F = Java.loadClass('java.lang.Float'), v = q.getVertices(), i
  for (i = 2; i < 32; i += 8) v[i] = F.floatToRawIntBits(F.valueOf(String(Number(F.intBitsToFloat(v[i])) + dz)))
}

// Un modelo con todo lo que no se mueve, uno por cada grupo que si, y uno con el auto entero, sin las caras que no se ven desde ningun lado. Se hace una vez por vehiculo.
function veiHornea(id, cor, tinte) {
  var chave = id + cor + (tinte ? '+' : '')
  if (VEI.piezas[chave]) return VEI.piezas[chave]
  var J = veiClases(), T = global.VEHICULOS_INSTALADOS[id], horno = new J.Horno(), r = { entero: null, partes: [] }, fijas = new J.Lista(), todas = new J.Lista(), sp = null
  var hecho = function (lista) {
    var vacio = new J.Mapa(), k
    for (k = 0; k < J.lados.length; k++) vacio.put(J.lados[k], new J.Lista())
    return new J.Hecho(lista, vacio, true, true, true, sp, J.Trans, J.Sobre)
  }
  T.mitades.forEach(function (m) {
    var bm = J.Modelo.fromStream(J.mc.getResourceManager().openAsReader(new J.RL(T.mod, 'models/' + m.modelo + '.json')))
    var es = bm.getElements(), nombre = new J.RL('apocalypse', 'instalado'), vuelta = m.vuelta === true, giro = vuelta ? J.Giro.X0_Y180 : J.Giro.X0_Y0
    sp = J.mc.getModelManager().getAtlas(J.atlas).getSprite(new J.RL(T.mod, m.textura.replace('{c}', cor)))
    if (es.size() != m.cajas) throw 'el modelo ' + m.modelo + ' cambio: ' + es.size() + ' cajas, esperaba ' + m.cajas
    var listas = [new J.Lista()], i, k, g, c, e, f, antes, no = m.ocultas || []
    for (g = 0; g < m.grupos.length; g++) listas.push(new J.Lista())
    for (i = 0; i < m.cajas; i++) {
      e = es.get(i); c = 0
      for (g = 0; g < m.grupos.length; g++) if (i >= m.grupos[g][1] && i <= m.grupos[g][2]) c = g + 1
      for (k = 0; k < J.lados.length; k++) {
        f = e.faces.get(J.lados[k])
        if (f == null) continue
        var de = function (tinte) { return horno.bakeQuad(e.from, e.to, tinte ? new J.Cara(f.cullForDirection, 0, f.texture, f.uv) : f, sp, J.lados[k], giro, e.rotation, true, nombre) }      // el juego solo tine las caras marcadas
        var mezcla = tinte && m.mixtas ? m.mixtas[String(i * 6 + k)] : null
        antes = listas[c].size()
        if (mezcla) veiCorta(mezcla, de, listas[c]); else listas[c].add(de(tinte && m.chapa != null && m.chapa.indexOf(i * 6 + k) >= 0))
        for (g = antes; g < listas[c].size(); g++) {
          if (vuelta) veiCorre(listas[c].get(g), 3)
          if (no.indexOf(i * 6 + k) < 0) todas.add(listas[c].get(g))
        }
      }
    }
    for (g = 0; g < listas.length; g++) {
      if (g == 0) { fijas.addAll(listas[g]); continue }
      e = m.grupos[g - 1][3]
      c = m.grupos[g - 1][0]
      r.partes.push({ rueda: T.dos_ruedas ? { rueda_dir: 1, rueda: 2 }[c] || 0 : c == 'rueda' || c == 'rueda_dir' ? (c == 'rueda' ? 3 : 1) + ((vuelta ? 16 - e[0] : e[0]) > 8 ? 0 : 1) : 0, tipo: m.grupos[g - 1][0], eje: e == null ? null : vuelta ? [1 - e[0] / 16, e[1] / 16, 4 - e[2] / 16] : [e[0] / 16, e[1] / 16, e[2] / 16], modelo: hecho(listas[g]) })
    }
  })
  r.fijo = hecho(fijas); r.entero = hecho(todas)
  VEI.piezas[chave] = r
  console.info('[Apocalypse] vehiculo instalado listo: ' + chave + ', ' + r.partes.length + ' piezas que se mueven')
  return r
}

// Un objeto de adentro del auto -> [clave de la tabla, color de Doomsday, tinte] o null si no es una carroceria que cambiemos
function veiColor(pila) {
  var id = String(pila.getItem().id), m = /^car:(.+)_(suv|sport|transporter)_body$/.exec(id), T, c
  if (id == 'kubejs:motorcycle_frame') { T = pila.getNbt(); return ['car:moto', T == null ? '' : String(T.getString('cor')), null] }
  if (m == null) { m = /^car:((?:big_)?\w+)_body$/.exec(id); if (m == null) return null; m = [id, m[1], m[1].indexOf('big_') == 0 ? 'suv' : 'sport'] }      // de madera: la grande es la camioneta y la chica el sedan
  T = global.VEHICULOS_INSTALADOS['car:' + m[2]]; c = T.colores[m[1]]
  return c === undefined ? null : typeof c == 'string' ? ['car:' + m[2], c, null] : ['car:' + m[2], c[0], c]
}

// Nuestro dibujo fallo: se apaga, avisa una vez y cada auto recupera el del mod. Sin esto quedarian invisibles
function veiFalla(que, e) {
  VEI.roto = true; VEI.dentro = false
  console.warn('[Apocalypse] vehiculos instalados' + que + ': ' + e)
  if (VEI.viejos != null) VEI.viejos.forEach(function (ent, lista) { if (ent.getModels().isEmpty()) ent.getModels().addAll(lista) })
  VEI.viejos = null
}

// Ruedas puestas: null si estan todas, o los lugares que tienen (1 y 2 adelante, izquierda y derecha; 3 y 4 atras; en la moto 1 es la de adelante). Lo marca carro_quebrado.js en cada rueda;
// sin marca cuenta cuantas hay.
function veiRuedas(inv, total) {
  var hay = 0, r = {}, marca = false, k, it, n
  for (k = 0; k < inv.getContainerSize(); k++) {
    it = inv.getItem(k)
    if (it.isEmpty() || !/^car:(big_)?wheel$/.test(String(it.getItem().id))) continue
    n = it.getNbt(); n = n == null ? 0 : Number(n.getInt('apoc_roda')); hay++
    if (n > 0) marca = true
    r[n > 0 ? n : hay] = true
  }
  return hay >= total && !marca ? null : r
}

// Que dibuja esta entidad: [clave de la tabla, color, tinte, ruedas] o null. Los de Ultimate Car Mod se miran cada segundo, por si les cambian la carroceria.
function veiCual(ent) {
  if (!ent.getPartInventory || !ent.getModels) return null
  var n = Number(ent.getId()), v = VEI.cual[n], t = Date.now()
  if (!v || t > v.ate) {
    v = VEI.cual[n] = { ate: t + 1000, r: null }
    var inv = ent.getPartInventory(), k
    v.ate = 0      // las piezas llegan del servidor un momento despues que el auto: hasta que haya una se mira en cada cuadro, o se veria un segundo el dibujo del mod
    for (k = 0; k < inv.getContainerSize() && v.r == null; k++) if (!inv.getItem(k).isEmpty()) { v.ate = t + 1000; v.r = veiColor(inv.getItem(k)) }
    if (v.r != null) {
      v.r[3] = veiRuedas(inv, global.VEHICULOS_INSTALADOS[v.r[0]].dos_ruedas ? 2 : 4)
      // el asiento del auto de hoy es una lista viva: (adelante, alto, derecha)
      var as = global.VEHICULOS_INSTALADOS[v.r[0]].asiento, of = ent.getPlayerOffsets()
      for (k = 0; k < of.length && k < 2; k++) { of[k].setComponent(0, as[2]); of[k].setComponent(1, as[1]); of[k].setComponent(2, k == 0 ? -as[0] : as[0]) }
    }
  }
  if (v.r != null && !ent.getModels().isEmpty()) {      // el dibujo del mod se queda sin piezas; el auto sigue siendo el mismo. Se guardan para devolverlas si el nuestro falla
    if (VEI.viejos == null) VEI.viejos = new (Java.loadClass('java.util.WeakHashMap'))()
    VEI.viejos.put(ent, new (veiClases().Lista)(ent.getModels())); ent.getModels().clear()
  }
  return v.r
}

// Lo caro no son las caras sino las llamadas desde el guion: lo parado y lo lejano sale en un solo dibujo
function veiUno(ps, ent, q, vc, cx, cy, cz, pt) {
  var J = VEI.j, T = global.VEHICULOS_INSTALADOS[q[0]], n = Number(ent.getId()), E = J.Eje, w = VEI.rueda[n], t = Date.now()
  var x1 = Number(ent.getX()), y1 = Number(ent.getY()), z1 = Number(ent.getZ()), x = Number(ent.xo), y = Number(ent.yo), z = Number(ent.zo)
  x += (x1 - x) * pt; y += (y1 - y) * pt; z += (z1 - z) * pt
  var lejos = (x - cx) * (x - cx) + (z - cz) * (z - cz)
  if (lejos > 25600) return
  var yaw = Number(ent.getViewYRot(pt)), cab = Number(ent.getViewXRot(pt)), anda = ent.isVehicle()
  if (!w) { if (++VEI.n > 200) { VEI.rueda = {}; VEI.n = 1 } w = VEI.rueda[n] = { x: x, z: z, yaw: yaw, giro: 0, dir: 0, luz: 0, ate: 0 } }
  if (t > w.ate) { w.luz = J.Luz.getLightColor(ent.level, ent.blockPosition().above()); w.ate = t + 100 }
  if (x != w.x || z != w.z || yaw != w.yaw) {
    // cuanto avanzo desde el cuadro anterior: de ahi salen el giro de la rueda y el del manubrio, igual para todos los que miran
    var rad = yaw * 0.0174532925, av = -(x - w.x) * Math.sin(rad) + (z - w.z) * Math.cos(rad), dy = ((yaw - w.yaw + 540) % 360) - 180
    if (Math.abs(av) > 4) av = 0
    w.giro = (w.giro + av / T.radio * 57.29578) % 360
    if (Math.abs(av) > 0.002) { var meta = Math.max(-32, Math.min(32, dy / av * (T.dos_ruedas ? 1.56 : 3))); w.dir += (meta - w.dir) * 0.12 }
    w.x = x; w.z = z; w.yaw = yaw
  } else if (!anda && w.dir != 0) w.dir = Math.abs(w.dir) < 0.05 ? 0 : w.dir * 0.9
  var P = veiHornea(q[0], q[1], q[2] != null), r = 1, g = 1, b = 1, k, p, e, dib = J.mc.getBlockRenderer().getModelRenderer(), faltan = q[3], entero = faltan == null && (lejos > 1600 || (!anda && w.giro == 0 && w.dir == 0))
  if (q[2]) { r = q[2][1]; g = q[2][2]; b = q[2][3] }
  ps.pushPose()
  ps.translate(x - cx, y - cy, z - cz)
  ps.mulPose(E.YP.rotationDegrees(-yaw)); if (cab != 0) ps.mulPose(E.XP.rotationDegrees(cab))
  if (T.dos_ruedas) { w.cae = anda ? Math.max(-12, Math.min(12, w.dir * 0.5)) : 6; ps.mulPose(E.ZP.rotationDegrees(w.cae)) }
  ps.scale(T.escala[0], T.escala[1], T.escala[2]); ps.translate(-T.centro[0] / 16, 0, -T.centro[1] / 16)
  dib.renderModel(ps.last(), vc, null, entero ? P.entero : P.fijo, r, g, b, w.luz, 655360)
  for (k = 0; k < P.partes.length && !entero; k++) {
    p = P.partes[k]
    if (faltan != null && p.rueda > 0 && !faltan[p.rueda]) continue
    ps.pushPose()
    if (p.tipo == 'manubrio' || (p.tipo == 'rueda_dir' && T.dos_ruedas)) { ps.translate(0.5, 0.71875, 1.125); ps.mulPose(E.XP.rotationDegrees(-22.5)); ps.mulPose(E.YP.rotationDegrees(-w.dir)); ps.mulPose(E.XP.rotationDegrees(22.5)); ps.translate(-0.5, -0.71875, -1.125) }
    if (p.eje != null && p.tipo != 'manubrio') {
      e = p.eje; ps.translate(e[0], e[1], e[2])
      if (p.tipo == 'pata') { if (anda) ps.mulPose(E.XP.rotationDegrees(75)) }
      else { if (p.tipo == 'rueda_dir' && !T.dos_ruedas && w.dir != 0) ps.mulPose(E.YP.rotationDegrees(-w.dir)); ps.mulPose(E.XP.rotationDegrees(w.giro)) }
      ps.translate(-e[0], -e[1], -e[2])
    }
    dib.renderModel(ps.last(), vc, null, p.modelo, r, g, b, w.luz, 655360)
    ps.popPose()
  }
  ps.popPose()
}

function veiPinta(ev) {
  if (VEI.roto || String(ev.getStage()).indexOf('after_entities') < 0) return
  try {
    var J = veiClases()
    if (J.mc.level == null) return
    var c = ev.getCamera().getPosition(), D = J.ejes, cx = Number(c.get(D.X)), cy = Number(c.get(D.Y)), cz = Number(c.get(D.Z)), i, buf = null, vc = null
    // solo los autos: mirar cada zombi desde aca costaba mas que dibujar
    var autos = J.mc.level.getEntitiesOfClass(J.Auto, new J.Caja(cx - 160, cy - 160, cz - 160, cx + 160, cy + 160, cz + 160)), cuantos = autos.size()
    if (cuantos == 0) return
    var pt = Number(ev.getPartialTick()), vista = ev.getFrustum(), ps = ev.getPoseStack()
    for (i = 0; i < cuantos; i++) {
      var ent = autos.get(i), q = veiCual(ent)
      if (q == null || !vista.isVisible(ent.getBoundingBoxForCulling().inflate(2))) continue
      if (buf == null) { buf = J.mc.renderBuffers().bufferSource(); vc = buf.getBuffer(J.capa) }
      veiUno(ps, ent, q, vc, cx, cy, cz, pt)
    }
    if (buf != null) buf.endBatch(J.capa)
  } catch (e) { veiFalla('', e) }
}

// 1) El que maneja una moto: manos en el manubrio y pies en los pedalines. El juego calcula su postura y enseguida pide donde pintar: en ese momento se cambian los angulos,
// asi la ropa, la armadura y lo que lleva en la mano siguen la misma postura.
// 2) El mod de autos dibuja a todos los jugadores al 70 % y 0,2 m mas arriba mientras quien mira va en un auto suyo. Con autos de tamano real no hace falta:
// la escala vuelve a 1 y se restan los 0,2 m, dibujandolo dentro de un tramo propio para que la sombra no se corra. El que va en un auto que no cambiamos (otro mod, o si el dibujo fallo) sigue al 70 %, o no entraria.
function veiJinete(ev) {
  if (VEI.roto || VEI.dentro) return
  var p = ev.getEntity(), v = p.getVehicle()
  try {
    if (!VEI.auto) VEI.auto = Java.loadClass('de.maxhenkel.car.entity.car.base.EntityVehicleBase')
    var mio = Java.loadClass('net.minecraft.client.Minecraft').getInstance().player.getVehicle(), chico = v != null && v.getPartInventory && veiCual(v) == null
    var baja = mio != null && mio.getPartInventory && !chico
    if (mio != null && mio.getPartInventory) VEI.auto.SCALE_FACTOR = chico ? 0.7 : 1
    var J = veiClases(), q = v == null ? null : veiCual(v), T = q == null ? null : global.VEHICULOS_INSTALADOS[q[0]], pose = T == null || !T.pose ? null : T.pose
    if (!baja && pose == null) return
    var R = ev.getRenderer(), m = R.getModel(), real = ev.getMultiBufferSource(), ps = ev.getPoseStack(), pt = Number(ev.getPartialTick()), yaw = Number((v == null ? p : v).getViewYRot(pt)), w = v == null ? null : VEI.rueda[Number(v.getId())], hecho = pose == null
    VEI.dentro = true
    ev.setCanceled(true)
    ps.pushPose()
    if (baja) ps.translate(0, -0.2, 0)
    if (pose != null) {
      var alto = T.asiento[1]
      p.yBodyRot = yaw; p.yBodyRotO = yaw
      ps.translate(0, -alto, 0); ps.mulPose(J.Eje.YP.rotationDegrees(-yaw)); ps.mulPose(J.Eje.ZP.rotationDegrees(w && w.cae ? w.cae : 0)); ps.mulPose(J.Eje.YP.rotationDegrees(yaw)); ps.translate(0, alto, 0)
    }
    R.render(p, yaw, pt, ps, function (capa) {
      if (!hecho) {
        hecho = true
        Object.keys(pose).forEach(function (parte) { var a = pose[parte], o = m[parte]; o.xRot = a[0]; o.yRot = a[1]; o.zRot = a[2]; o.z = a[3]; if (a[4]) o.y = 12 - a[4] })
        m.leftSleeve.copyFrom(m.leftArm); m.rightSleeve.copyFrom(m.rightArm); m.leftPants.copyFrom(m.leftLeg); m.rightPants.copyFrom(m.rightLeg)
      }
      return real.getBuffer(capa)
    }, ev.getPackedLight())
    ps.popPose()
  } catch (e) { veiFalla(', jinete', e) }
  VEI.dentro = false
}

if (Platform.isClientEnvironment()) ForgeEvents.onEvent('net.minecraftforge.client.event.RenderPlayerEvent$Pre', function (event) { veiJinete(event) })
if (Platform.isClientEnvironment()) ForgeEvents.onEvent('net.minecraftforge.client.event.RenderLevelStageEvent', function (event) { veiPinta(event) })

global.veiCarroceria = veiColor      // lo usa vehiculos_trompa.js, tambien en el servidor
