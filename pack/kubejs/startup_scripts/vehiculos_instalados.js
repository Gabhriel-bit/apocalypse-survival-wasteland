// Dibuja sobre el vehiculo que anda el modelo de adorno que el pack YA TRAE, leido del juego, sin copiar nada. Solo cliente, sin mod nuevo.
// Tabla: vehiculos_instalados_tabla.js. Si algo falla, avisa una vez, deja de dibujar y vuelve el dibujo del mod.
// Reglas del Rhino: var adentro de funciones, nada de const/let en el if del cliente, tiempo por Date.now(), sin Math.PI.

var VEI = { j: null, piezas: {}, rueda: {}, roto: false, n: 0, cual: {}, dentro: false, auto: null, viejos: null }

function veiClases() {
  if (VEI.j) return VEI.j
  var RL = Java.loadClass('net.minecraft.resources.ResourceLocation')
  VEI.j = {
    RL: RL, mc: Java.loadClass('net.minecraft.client.Minecraft').getInstance(), Modelo: Java.loadClass('net.minecraft.client.renderer.block.model.BlockModel'),
    Cara: Java.loadClass('net.minecraft.client.renderer.block.model.BlockElementFace'), Horno: Java.loadClass('net.minecraft.client.renderer.block.model.FaceBakery'), Giro: Java.loadClass('net.minecraft.client.resources.model.BlockModelRotation').X0_Y0,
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

// Un modelo chico por cada grupo que se mueve, mas el resto. Se hace una vez por vehiculo.
function veiHornea(id, cor) {
  var chave = id + cor
  if (VEI.piezas[chave]) return VEI.piezas[chave]
  var J = veiClases(), T = global.VEHICULOS_INSTALADOS[id], horno = new J.Horno(), r = []
  T.mitades.forEach(function (m) {
    var bm = J.Modelo.fromStream(J.mc.getResourceManager().openAsReader(new J.RL(T.mod, 'models/' + m.modelo + '.json')))
    var es = bm.getElements(), sp = J.mc.getModelManager().getAtlas(J.atlas).getSprite(new J.RL(T.mod, m.textura.replace('{c}', cor))), nombre = new J.RL('apocalypse', 'instalado')
    if (es.size() != m.cajas) throw 'el modelo ' + m.modelo + ' cambio: ' + es.size() + ' cajas, esperaba ' + m.cajas
    var listas = [new J.Lista()], i, k, g, c, e, f
    for (g = 0; g < m.grupos.length; g++) listas.push(new J.Lista())
    for (i = 0; i < m.cajas; i++) {
      e = es.get(i); c = 0
      for (g = 0; g < m.grupos.length; g++) if (i >= m.grupos[g][1] && i <= m.grupos[g][2]) c = g + 1
      for (k = 0; k < J.lados.length; k++) {
        f = e.faces.get(J.lados[k])
        if (f == null) continue
        var de = function (tinte) { return horno.bakeQuad(e.from, e.to, tinte ? new J.Cara(f.cullForDirection, 0, f.texture, f.uv) : f, sp, J.lados[k], J.Giro, e.rotation, true, nombre) }      // el juego solo tine las caras marcadas
        var mezcla = m.mixtas ? m.mixtas[String(i * 6 + k)] : null
        if (mezcla) veiCorta(mezcla, de, listas[c]); else listas[c].add(de(m.chapa != null && m.chapa.indexOf(i * 6 + k) >= 0))
      }
    }
    for (g = 0; g < listas.length; g++) {
      var vacio = new J.Mapa()
      for (k = 0; k < J.lados.length; k++) vacio.put(J.lados[k], new J.Lista())
      r.push({ vuelta: m.vuelta === true, tipo: g == 0 ? 'fijo' : m.grupos[g - 1][0], eje: g == 0 ? null : m.grupos[g - 1][3], modelo: new J.Hecho(listas[g], vacio, true, true, true, sp, J.Trans, J.Sobre) })
    }
  })
  VEI.piezas[chave] = r
  console.info('[Apocalypse] vehiculo instalado listo: ' + chave + ', ' + r.length + ' piezas')
  return r
}

// Un objeto de adentro del auto -> [clave de la tabla, color de Doomsday, tinte] o null si no es una carroceria que cambiemos
function veiColor(pila) {
  var id = String(pila.getItem().id), m = /^car:(.+)_(suv|sport|transporter)_body$/.exec(id), T, c
  if (id == 'kubejs:motorcycle_frame') { T = pila.getNbt(); return ['car:moto', T == null ? '' : String(T.getString('cor')), null] }
  if (m == null) return null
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

// Que dibuja esta entidad: [clave de la tabla, color, tinte] o null. Los de Ultimate Car Mod se miran cada segundo, por si les cambian la carroceria.
function veiCual(ent) {
  var tipo = String(ent.getType())
  if (tipo.indexOf('car') < 0 || !ent.getPartInventory || !ent.getModels) return null
  var n = Number(ent.getId()), v = VEI.cual[n], t = Date.now()
  if (!v || t > v.ate) {
    v = VEI.cual[n] = { ate: t + 1000, r: null }
    var inv = ent.getPartInventory(), k
    v.ate = 0      // las piezas llegan del servidor un momento despues que el auto: hasta que haya una se mira en cada cuadro, o se veria un segundo el dibujo del mod
    for (k = 0; k < inv.getContainerSize() && v.r == null; k++) if (!inv.getItem(k).isEmpty()) { v.ate = t + 1000; v.r = veiColor(inv.getItem(k)) }
    if (v.r != null) {      // el asiento del auto de hoy es una lista viva: (adelante, alto, derecha)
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

function veiUno(ev, ent, q, buf, vc, cx, cy, cz, pt) {
  var J = VEI.j, id = q[0], cor = q[1], T = global.VEHICULOS_INSTALADOS[id], r = q[2] ? q[2][1] : 1, g = q[2] ? q[2][2] : 1, b = q[2] ? q[2][3] : 1, P = veiHornea(id, cor), n = Number(ent.getId()), E = J.Eje, ps = ev.getPoseStack()
  var x = Number(ent.xo) + (Number(ent.getX()) - Number(ent.xo)) * pt, y = Number(ent.yo) + (Number(ent.getY()) - Number(ent.yo)) * pt, z = Number(ent.zo) + (Number(ent.getZ()) - Number(ent.zo)) * pt
  if ((x - cx) * (x - cx) + (z - cz) * (z - cz) > 25600) return
  var yaw = Number(ent.getViewYRot(pt)), rad = yaw * 0.0174532925, w = VEI.rueda[n]
  if (!w) { if (++VEI.n > 200) { VEI.rueda = {}; VEI.n = 1 } w = VEI.rueda[n] = { x: x, z: z, yaw: yaw, giro: 0, dir: 0 } }
  // cuanto avanzo desde el cuadro anterior: de ahi salen el giro de la rueda y el del manubrio, igual para todos los que miran
  var av = -(x - w.x) * Math.sin(rad) + (z - w.z) * Math.cos(rad), dy = ((yaw - w.yaw + 540) % 360) - 180
  if (Math.abs(av) > 4) av = 0
  w.giro = (w.giro + av / T.radio * 57.29578) % 360
  if (Math.abs(av) > 0.002) { var meta = Math.max(-32, Math.min(32, dy / av * (T.dos_ruedas ? 1.56 : 3))); w.dir += (meta - w.dir) * 0.12 } else if (!ent.isVehicle()) w.dir *= 0.9
  w.x = x; w.z = z; w.yaw = yaw
  var luz = J.Luz.getLightColor(ent.level, ent.blockPosition().above()), anda = ent.isVehicle(), k, p, e
  ps.pushPose()
  ps.translate(x - cx, y - cy, z - cz)
  ps.mulPose(E.YP.rotationDegrees(-yaw)); ps.mulPose(E.XP.rotationDegrees(Number(ent.getViewXRot(pt))))
  if (T.dos_ruedas) { w.cae = anda ? Math.max(-12, Math.min(12, w.dir * 0.5)) : 6; ps.mulPose(E.ZP.rotationDegrees(w.cae)) }
  ps.scale(T.escala[0], T.escala[1], T.escala[2]); ps.translate(-T.centro[0] / 16, 0, -T.centro[1] / 16)
  for (k = 0; k < P.length; k++) {
    p = P[k]; ps.pushPose()
    if (p.vuelta) { ps.translate(0.5, 0, 2); ps.mulPose(E.YP.rotationDegrees(180)); ps.translate(-0.5, 0, -2) }
    if (p.tipo == 'manubrio' || (p.tipo == 'rueda_dir' && T.dos_ruedas)) { ps.translate(0.5, 0.71875, 1.125); ps.mulPose(E.XP.rotationDegrees(-22.5)); ps.mulPose(E.YP.rotationDegrees(-w.dir)); ps.mulPose(E.XP.rotationDegrees(22.5)); ps.translate(-0.5, -0.71875, -1.125) }
    if (p.eje != null && p.tipo != 'manubrio') {
      e = p.eje; ps.translate(e[0] / 16, e[1] / 16, e[2] / 16)
      if (p.tipo == 'pata') { if (anda) ps.mulPose(E.XP.rotationDegrees(75)) }
      else { if (p.tipo == 'rueda_dir' && !T.dos_ruedas) ps.mulPose(E.YP.rotationDegrees(-w.dir)); ps.mulPose(E.XP.rotationDegrees(p.vuelta ? -w.giro : w.giro)) }
      ps.translate(-e[0] / 16, -e[1] / 16, -e[2] / 16)
    }
    J.mc.getBlockRenderer().getModelRenderer().renderModel(ps.last(), vc, null, p.modelo, r, g, b, luz, 655360)
    ps.popPose()
  }
  ps.popPose()
}

function veiPinta(ev) {
  if (VEI.roto || String(ev.getStage()).indexOf('after_entities') < 0) return
  try {
    var J = veiClases()
    if (J.mc.level == null) return
    var it = J.mc.level.entitiesForRendering().iterator(), pt = Number(ev.getPartialTick()), buf = null, vc = null, vista = ev.getFrustum()
    var c = ev.getCamera().getPosition(), D = J.ejes, cx = Number(c.get(D.X)), cy = Number(c.get(D.Y)), cz = Number(c.get(D.Z))
    while (it.hasNext()) {
      var ent = it.next()
      var q = veiCual(ent)
      if (q == null || !vista.isVisible(ent.getBoundingBoxForCulling().inflate(2))) continue
      if (buf == null) { buf = J.mc.renderBuffers().bufferSource(); vc = buf.getBuffer(J.capa) }
      veiUno(ev, ent, q, buf, vc, cx, cy, cz, pt)
    }
    if (buf != null) buf.endBatch(J.capa)
  } catch (e) { veiFalla('', e) }
}

// 1) El que maneja una moto: manos en el manubrio y pies en los pedalines. El juego calcula su postura y enseguida pide donde pintar: en ese momento se cambian los angulos,
// asi la ropa, la armadura y lo que lleva en la mano siguen la misma postura.
// 2) El mod de autos dibuja a todos los jugadores al 70 % y 0,2 m mas arriba mientras quien mira va en un auto suyo. Con autos de tamano real no hace falta:
// la escala vuelve a 1 y se restan los 0,2 m, dibujandolo dentro de un tramo propio para que la sombra no se corra. El que va en un auto que no cambiamos (madera) sigue al 70 %, o no entraria.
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
