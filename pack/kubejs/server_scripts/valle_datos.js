// El valle de este mundo: se mira una sola vez, de a pocos milisegundos por tick, y queda guardado.
// Qué hace: 1) lee biomas, alturas y ciudades de 9600 x 6400 bloques sin generar terreno; 2) reparte pueblos, caminos y lugares;
// 3) le dice a Lost Cities qué edificio va en cada lugar, con su propia lista de edificios fijos; 4) manda todo a cada jugador.
var VD = { V: 2, X: 4800, Z: 3200, P: 32, NX: 301, NZ: 201, C: null, g: null, cam: null, r: null, uso: 0, rapido: false, t0: 0, ticks: 0, fase: '', textos: null }
var VD_Util = Java.loadClass('net.minecraft.Util'), VD_LC = Java.loadClass('mcjty.lostcities.LostCities'), VD_Reg = Java.loadClass('mcjty.lostcities.worldgen.lost.cityassets.AssetRegistries')
var VD_City = Java.loadClass('mcjty.lostcities.worldgen.lost.City'), VD_Info = Java.loadClass('mcjty.lostcities.worldgen.lost.BuildingInfo'), VD_Fijo = Java.loadClass('mcjty.lostcities.worldgen.lost.regassets.data.PredefinedBuilding')
var VD_HM = Java.loadClass('net.minecraft.world.level.levelgen.Heightmap$Types'), VD_Est = Java.loadClass('net.minecraft.world.level.chunk.ChunkStatus'), VD_RL = Java.loadClass('net.minecraft.resources.ResourceLocation')
var VD_CR = Java.loadClass('mcjty.lostcities.setup.CustomRegistries'), VD_Ciudad = Java.loadClass('mcjty.lostcities.worldgen.lost.regassets.PredefinedCityRE'), VD_Opt = Java.loadClass('java.util.Optional')
var VD_Mundo = Java.loadClass('mcjty.lostcities.worldgen.LostCityWorldGenData'), VD_CC = Java.loadClass('mcjty.lostcities.varia.ChunkCoord'), VD_Bloques = Java.loadClass('mcjty.lostcities.worldgen.lost.MultiChunk'), VD_Lista = Java.loadClass('java.util.ArrayList'), VD_Azar = Java.loadClass('java.util.Random'), VD_Entero = Java.loadClass('java.math.BigInteger'), VD_Inicio = Java.loadClass('net.minecraft.world.level.levelgen.structure.StructureStart')
var VD_RK = Java.loadClass('net.minecraft.resources.ResourceKey'), VD_Regs = Java.loadClass('net.minecraft.core.registries.Registries')

function vdTiempos() { var s = [], k; for (k in VD.tiempos) s.push(k + ' ' + Math.round(VD.tiempos[k]) + ' ms'); return s.join(', ') }
function vdEstado() { return VD.fase + ' | ticks ' + VD.ticks + ' | hilo ' + Math.round(VD.usoTotal || 0) + ' ms | peor tick ' + Math.round(VD.peor || 0) + ' ms | edificios fijos ' + (VD.fijos || 0) + ' | caminos ' + VR.hechos + ' chunks, en cola ' + VR.cola.length + (VD.tiempos ? ' | ' + vdTiempos() : '') + (VD.igual ? ' | ' + VD.igual : '') }
// las pruebas del cliente leen esto sin pasar por el chat
global.valleEstado = vdEstado; global.valleLugares = () => JSON.stringify(VD.r ? { l: VD.r.lugares, p: VD.r.pueblos, k: VD.r.larkin, nace: VD.nace } : null)
// alguien abrió el mapa y todavía no hay qué dibujar: el cálculo pasa a usar más de cada tick, y se le dice cuánto va. Fase: [desde, cuánto], de 100
var VD_VA = { biomas: [0, 10], alturas: [10, 4], ciudades: [14, 27], 'pueblos y caminos': [41, 11], 'plano de Larkin': [52, 0], edificios: [52, 17], 'perfil de los caminos': [69, 30] }
function vdApura(server) { if (!VD.C) return VD.r ? 100 : 0; VD.apuro = server.getTickCount() + 60; var f = VD_VA[VD.fase]; return VD.va = Math.max(VD.va || 0, f ? Math.round(f[0] + f[1] * VD.C.va()) : 0) }   // una fase puede tener varias partes: la barra nunca retrocede
function vdNanos() { return Number(VD_Util.getNanos()) }
function vdEmpieza(server) {
  var lv = server.overworld(), src = lv.getChunkSource(), gen = src.getGenerator(), rs = src.randomState(), bs = gen.getBiomeSource(), sam = rs.sampler(), inf = VD_LC.lostCitiesImp.getLostInfo(lv), C = vlCola(), mira = vdMira(lv)
  var N = VD.NX * VD.NZ, g = { nx: VD.NX, nz: VD.NZ, paso: VD.P, x0: -VD.X, z0: -VD.Z, agua: new Array(N), bosque: new Array(N), ciudad: new Array(N), casa: new Array(N), alto: new Array(N), mult: new Array(N), edif: [], hay: {}, lab: lzLab(server), haven: VD.antes ? VD.antes.haven : null, evita: VD.antes ? VD.antes.k.m.filter(m => m[3] == 'suelta').map(m => [m[1] * 16 + 16, m[2] * 16 + 16]) : [] }
  var tipos = {}, hx = 151, hz = 101, h = new Array(hx * hz), sp = lv.getSharedSpawnPos(), inicio = [sp.getX(), sp.getZ()], calc = null
  VD.C = C; VD.g = g; VD.t0 = Date.now(); VD.ticks = 0; VD.usoTotal = 0; VD.peor = 0; VD.va = 0; VD.tiempos = {}
  C.luego([
    () => { VD.fase = 'biomas' },
    C.partes(N, 120, n => {
      var i = n % VD.NX, j = Math.floor(n / VD.NX), k = mira.bioma(g.x0 + i * VD.P, g.z0 + j * VD.P), t = tipos[k]
      if (t === undefined) t = tipos[k] = /ocean|river/.test(k) ? 1 : /swamp/.test(k) ? 3 : /forest|taiga|grove|jungle/.test(k) ? 2 : 0
      // el bioma solo no alcanza: hay orilla seca en un río y charcos en un pantano. Decide también la altura estimada del suelo
      var h2 = mira.crudo(g.x0 + i * VD.P, g.z0 + j * VD.P); g.agua[n] = (t == 1 ? h2 <= 67 : t == 3 ? h2 < 62 : h2 < 59) ? 1 : 0; g.bosque[n] = t == 2 ? 1 : 0; g.mult[n] = /ocean/.test(k) ? 0.1 : /river/.test(k) ? 0.3 : 1   // lo que pone worldstyles/standard.json
    }),
    () => { VD.fase = 'alturas' },
    () => vdAlturas(C, mira, h, hx, hz, g),
    C.partes(VD.NZ, 4, j => { for (var i = 0, a, b, c; i < VD.NX; i++) { a = (j >> 1) * hx + (i >> 1); b = i & 1 ? 1 : 0; c = j & 1 ? hx : 0; g.alto[j * VD.NX + i] = (h[a] + h[a + b] + h[a + c] + h[a + b + c]) / 4 } }),
    () => { VD.fase = 'ciudades' },
    () => { if (inf && !VD.viejo && vdCiudades(C, lv, inf, g)) return; C.luego([C.partes(N, 3, n => {
      var cx = (n % VD.NX) * 2 - VD.X / 16, cz = Math.floor(n / VD.NX) * 2 - VD.Z / 16, c = inf ? vdInfo(inf, cx, cz) : null, ci = c != null && c.isCity(), e = ci && c.getBuildingType() != null
      g.ciudad[n] = ci ? 1 : 0; g.casa[n] = e; if (e && c.getMaxHighwayLevel() < 0) g.edif.push([cx * 16 + 8, cz * 16 + 8])
    })]) },
    () => { VD.fase = 'pueblos y caminos'; calc = vlHaz(g, inicio, VALLE_REF.historia, VALLE_REF.menores.length) },
    () => { calc.paso(); return calc.r != null },
    () => { VD.r = calc.r; VD.r.sobre = vlSobre(VD.r.pueblos, VD.r.caminos, VD.g); VD.fase = 'plano de Larkin'; vdLarkin(C, lv, inf) },
    () => { VD.fase = 'edificios'; C.luego(VD.r.lugares.map(l => () => vdReserva(lv, inf, l))) },
    () => { VD.fase = 'perfil de los caminos'; C.luego(VD.r.caminos.map(c => () => { c.h = []; var q = vrMuestras(c.p, 16); C.luego([C.partes(q.length, 2, i => { c.h.push(mira.agua(q[i][0], q[i][1]) ? VR_MAR : mira.alto(q[i][0], q[i][1])) })]) })) },
    () => { vdGuarda(server, h); vdCompara(g); VD.fase = 'listo'; VD.C = null; VD.g = null; VD.falta = 1; server.players.forEach(p => vdManda(p)); console.info('[Apocalypse] valle listo: ' + VD.ticks + ' ticks, ' + Math.round(VD.usoTotal) + ' ms de hilo, ' + Math.round((Date.now() - VD.t0) / 1000) + ' s | ' + vdTiempos()) }])
}
// ---------- mirar el terreno sin generarlo ----------
// Una altura verdadera cuesta más de 1 ms. El clima del mundo ya trae a qué profundidad está el suelo, cambia parejo con la altura y cuesta doscientas veces menos:
// alcanza para elegir sitios y para las curvas de nivel (error medio 1,5 bloques). Lo que se apoya en el suelo usa la verdadera.
function vdMira(lv) {
  var src = lv.getChunkSource(), gen = src.getGenerator(), rs = src.randomState(), bs = gen.getBiomeSource(), sam = rs.sampler(), ya = {}
  var m = { bioma: (x, z) => String(bs.getNoiseBiome(x >> 2, 16, z >> 2, sam).unwrapKey().get().location()), alto: (x, z) => { var c = x + ',' + z; return ya[c] === undefined ? (ya[c] = Number(gen.getBaseHeight(x, z, VD_HM.WORLD_SURFACE_WG, lv, rs))) : ya[c] } }   // cuesta más de 1 ms: el mismo punto no se lee dos veces
  m.fondo = (x, z) => { var c = 'f' + x + ',' + z; return ya[c] === undefined ? (ya[c] = Number(gen.getBaseHeight(x, z, VD_HM.OCEAN_FLOOR_WG, lv, rs))) : ya[c] }   // la que usa Lost Cities: el fondo, no el agua
  m.agua = (x, z) => /ocean|river/.test(m.bioma(x, z))         // Lost Cities achica la ciudad en estos biomas: ahí no entra una manzana
  m.crudo = (x, z) => 0.0128 * Number(sam.sample(x >> 2, 0, z >> 2).depth()) + 2
  m.casi = (x, z) => Math.max(VL_MAR, m.crudo(x, z))
  m.seco = (cx, cz) => !m.agua(cx * 16 + 8, cz * 16 + 8)
  return m
}
// Alturas del valle, una cada 64 bloques. Con la del clima, corregida con 120 verdaderas repartidas; si en este mundo no se parecen, se leen todas de verdad.
function vdAlturas(C, mira, h, hx, hz, g) {
  var N = hx * hz, P = Math.floor(N / 120), dif = [], en = n => [g.x0 + (n % hx) * 64, g.z0 + Math.floor(n / hx) * 64], todas = C.partes(N, 2, n => { var p = en(n); h[n] = mira.alto(p[0], p[1]) })
  if (VD.viejo) { C.luego([todas]); return }
  C.luego([C.partes(N, 60, n => { var p = en(n); h[n] = mira.casi(p[0], p[1]) }),
    C.partes(120, 1, i => { var n = i * P + (i * 7) % hx, p; if (n < N && h[n] > VL_MAR) { p = en(n); dif.push(mira.alto(p[0], p[1]) - h[n]) } }),
    () => {
      if (dif.length < 10) return
      var o = dif.slice().sort((a, b) => a - b), m = o[Math.floor(o.length / 2)], e = 0; dif.forEach(d => { e += Math.abs(d - m) }); e /= dif.length; VD.error = Math.round(e * 10) / 10
      if (e > 7) { console.warn('[Apocalypse] valle: el terreno de este mundo no sigue al clima (' + VD.error + ' bloques): se leen todas las alturas'); C.luego([todas]); return }
      C.luego([C.partes(N, 600, n => { h[n] = h[n] > VL_MAR ? Math.max(VL_MAR, Math.round(h[n] + m)) : VL_MAR })])
    }])
}
// Qué es ciudad. Lost Cities, para contestar por un solo chunk, revisa todos los centros posibles alrededor: 1.681 con ciudades de hasta 320 bloques, y otra vez por cada vecino.
// Acá se hace al revés: se buscan los centros una vez y cada uno pinta lo suyo, con la misma cuenta (City.getCityFactor). Si el perfil usa otra forma de repartir ciudades, devuelve false y se pregunta chunk por chunk.
function vdCiudades(C, lv, inf, g) {
  var pv = vdPerfil(lv), pr = pv.getProfile(), calles = pv.getStreetPlanner(), dim = pv.getType(), CC = Java.loadClass('mcjty.lostcities.varia.ChunkCoord')
  if (!calles || Number(pr.CITY_CHANCE) < 0 || Number(pr.CITY_SPAWN_DISTANCE2) > 0 || pr.isSpace() || pr.isSpheres()) return false
  var R = Math.ceil(Number(pr.CITY_MAXRADIUS) / 16), ax = -VD.X / 16 - R, az = -VD.Z / 16 - R, nx = VD.X / 8 + 2 * R + 1, nz = VD.Z / 8 + 2 * R + 1, N = g.nx * g.nz, f = new Array(N), um = Number(pr.CITY_THRESHOLD), lo = Number(pr.CITY_MINHEIGHT), hi = Number(pr.CITY_MAXHEIGHT), cen = [], cand = [], n
  for (n = 0; n < N; n++) f[n] = 0
  C.luego([
    C.partes(nx * nz, 150, n => { var x = ax + n % nx, z = az + Math.floor(n / nx), c = new CC(dim, x, z); if (VD_City.isCityCenter(c, pv)) cen.push([x, z, Number(VD_City.getCityRadius(c, pv))]) }),
    () => C.luego([C.partes(cen.length, 2, q => {
      var c = cen[q], r = c[2] / 16, i, j, d, i0 = Math.max(0, Math.ceil((c[0] - r - ax - R) / 2)), i1 = Math.min(g.nx - 1, Math.floor((c[0] + r - ax - R) / 2)), j0 = Math.max(0, Math.ceil((c[1] - r - az - R) / 2)), j1 = Math.min(g.nz - 1, Math.floor((c[1] + r - az - R) / 2))
      for (j = j0; j <= j1; j++) for (i = i0; i <= i1; i++) { d = vlDist([i * 2 + ax + R, j * 2 + az + R], c); if (d < r) f[j * g.nx + i] += (r - d) / r }
    })]),
    C.partes(N, 300, n => {
      var a = g.alto[n], cx = (n % g.nx) * 2 + ax + R, cz = Math.floor(n / g.nx) * 2 + az + R, ci = f[n] * g.mult[n] > um && a >= lo && a <= hi
      g.ciudad[n] = ci ? 1 : 0; g.casa[n] = false; if (ci && String(calles.getRoadType(cx, cz)) == 'NONE') cand.push(n)
    }),
    // Las casas del papel tienen que ser edificios de verdad, y preguntar por todos los terrenos llevaría minutos: se busca uno por cuadro de 128 bloques, con hasta 4 preguntas. Lo que no se preguntó no se imprime
    () => {
      var cu = {}, l = [], k; cand.forEach(n => { k = ((n % g.nx) >> 2) + ',' + (Math.floor(n / g.nx) >> 2); if (!cu[k]) { cu[k] = []; l.push(cu[k]) } cu[k].push(n) })
      C.luego([C.partes(l.length * 4, 1, q => {
        var t = l[q >> 2], v = q & 3, n, cx, cz, c; if (t.ya || v >= t.length) return
        n = t[(v * 5 + ((q >> 2) * 7)) % t.length]; if (t.vi && t.vi[n]) return; (t.vi = t.vi || {})[n] = 1; cx = (n % g.nx) * 2 + ax + R; cz = Math.floor(n / g.nx) * 2 + az + R; c = vdInfo(inf, cx, cz)
        if (c != null && c.isCity() && c.getBuildingType() != null) { t.ya = 1; g.casa[n] = true; if (c.getMaxHighwayLevel() < 0) g.edif.push([cx * 16 + 8, cz * 16 + 8]) }
      })])
    }
  ])
  return true
}
// Solo para las pruebas: /valle nuevo y /valle viejo en el mismo mundo. Guarda lo que dio cada método y dice en cuánto coinciden
function vdCompara(g) {
  var o = VD.foto, n, N = g.ciudad.length, c = 0, a = 0, b = 0, e = 0
  VD.foto = { v: !!VD.viejo, ciudad: g.ciudad, alto: g.alto, edif: g.edif.length }; if (!o || o.v == VD.foto.v) return
  for (n = 0; n < N; n++) { if (o.ciudad[n] == g.ciudad[n]) c++; if (o.ciudad[n]) a++; if (g.ciudad[n]) b++; e += Math.abs(o.alto[n] - g.alto[n]) }
  VD.igual = 'comparación: ciudad igual en ' + (100 * c / N).toFixed(1) + ' % (' + a + ' y ' + b + ' celdas), altura a ' + (e / N).toFixed(1) + ' bloques, edificios ' + o.edif + ' y ' + g.edif.length; console.info('[Apocalypse] valle, ' + VD.igual)
}
// ---------- edificios fijos ----------
function vdMulti(lv, id) { try { return VD_Reg.MULTI_BUILDINGS.getOrThrow(lv, id) } catch (e) { console.warn('[Apocalypse] valle: no está el edificio ' + id); return null } }   // 'get' es ambiguo para Rhino
// Lost Cities se detiene con error si el edificio que sortea para un chunk está roto (una paleta que pide un bloque que no existe). Ese chunk se salta y el valle sigue; el motivo queda una vez en el registro
function vdInfo(inf, cx, cz) {
  try { return inf.getChunkInfo(cx, cz) } catch (e) { var t = String(e).split('\n')[0]; VD.rotos = VD.rotos || {}; if (!VD.rotos[t]) { VD.rotos[t] = 1; console.error('[Apocalypse] valle: un edificio de la ciudad está roto y Lost Cities no puede usarlo. ' + t) } return null }
}
function vdLibre(lv, inf, cx, cz) {                              // ciudad, sin autopista elevada y todavía sin generar
  if (VD.g && VD.g.ciudad[vlIndice(VD.g, cx * 16 + 8, cz * 16 + 8)] === 0) return false   // preguntar cuesta: si la grilla dice campo, alcanza
  var c = vdInfo(inf, cx, cz); if (c == null || !c.isCity() || c.getMaxHighwayLevel() >= 0 || VD.usados[cx + ',' + cz]) return false
  return vdSinGenerar(lv, cx, cz)
}
// Larkin entera, con el plano de arte-edificios (kubejs-ciudad: ciudad_datos.js y ciudad.js). Sin esos archivos, o sin su perfil de calles, el pueblo queda como estaba.
// Una pieza entra solo si todos sus chunks son ciudad y todavía no se generaron: el papel dibuja las que entraron, no el plano ideal. k.m: [id, cx, cz, uso, ruina, ancho, fondo] en chunks.
// un lote para una casa de campo: seco y con hasta 10 bloques de desnivel, que la pieza absorbe. Primero con la altura estimada, que descarta casi todo sin costo
function vdLote(t, x, z, r) { return vlParejo((a, b) => t.agua(a, b), t.casi, x, z, r, 14) && vlParejo((a, b) => t.alto(a, b) <= VL_MAR, t.alto, x, z, r, 10) }
function vlAnillos(n) { var o = [], r, a, b; for (r = 0; r <= n; r++) for (a = -r; a <= r; a++) for (b = -r; b <= r; b++) if (Math.max(Math.abs(a), Math.abs(b)) == r) o.push([a, b]); return o }
function vdPiezas(lv, inf, cr, k, sirveCampo, seco) {                 // una tarea por pieza: de a poco en un mundo abierto, todas juntas cuando nace
  var pon = (m, sirve) => {
    var w = Number(m.w || 3), d = Number(m.d || 3), n; if (vdMulti(lv, m.id) == null) return false
    for (n = 0; n < w * d; n++) if (!sirve(m.cx + n % w, m.cz + Math.floor(n / w))) return false
    for (n = 0; n < w * d; n++) VD.usados[(m.cx + n % w) + ',' + (m.cz + Math.floor(n / w))] = 1
    k.m.push([m.id, m.cx, m.cz, m.uso, m.ruina, w, d]); return true
  }
  var l = global.ciudadManzanas(cr).map(m => () => { pon(m, (x, z) => seco(x, z) && vdLibre(lv, inf, x, z)) })
  // las casas sueltas: su posición en el plano es una idea, el terreno manda. Si ahí hay agua, barranco u otra ciudad, se busca alrededor, hasta 7 chunks, sin pegarse a otra casa
  if (global.ciudadSueltas) global.ciudadSueltas(cr).forEach(m => {
    var o = vlAnillos(7), i = 0
    l.push(() => {
      for (var n = 0; n < 4 && i < o.length; n++, i++) {
        var q = { id: m.id, uso: m.uso, ruina: m.ruina, w: m.w, d: m.d, cx: m.cx + o[i][0], cz: m.cz + o[i][1] }
        if (k.m.some(e => e[3] == 'suelta' && Math.abs(e[1] - q.cx) < 5 && Math.abs(e[2] - q.cz) < 5)) continue
        if (sirveCampo(q.cx * 16 + q.w * 8, q.cz * 16 + q.d * 8, q.w * 8) && pon(q, (x, z) => vdCampo(lv, inf, x, z))) return true
      }
      return i >= o.length
    })
  })
  if (global.ciudadCalles) global.ciudadCalles(cr).forEach(c => { k.s.push([String(c.nombre), c.eje == 'x' ? 1 : 0, Number(c.en), c.ancha ? 1 : 0]) })
  return l
}
// en un mundo que ya existe: se busca el cruce cerca del pueblo elegido y entra lo que todavía no se generó
function vdLarkin(C, lv, inf) {
  if (VD.antes) { VD.r.larkin = VD.antes.k; vlLarkinLugares(VD.r.lugares, VD.r.larkin); return }
  if (!global.CIUDAD || !inf) return
  var h = VD.r.pueblos.haven, g = VD.g, cr, k = { c: null, m: [], s: [] }
  try { cr = global.ciudadCruce(h[0], h[1], global.ciudadAvenidas(lv), (cx, cz) => g.ciudad[vlIndice(g, cx * 16 + 8, cz * 16 + 8)] > 0) } catch (e) { console.warn('[Apocalypse] valle: Larkin sin plano, ' + e); return }
  k.c = [Number(cr[0]), Number(cr[1])]
  var mi = vdMira(lv); C.luego(vdPiezas(lv, inf, k.c, k, (x, z, r) => vlLejos(VD.r.caminos, x, z, r) && vdLote(mi, x, z, r), mi.seco).concat([() => { vdCuenta(k, 'en un mundo ya empezado'); if (k.m.length) { VD.r.larkin = k; vlLarkinLugares(VD.r.lugares, k); vdSinMeteoro(lv, k) } }]))
}
// Cuando el mundo nace. El juego genera el terreno del punto de inicio antes de que este script pueda mirar el valle entero, y Larkin está ahí:
// por eso el pueblo se elige y se reserva primero, en unos segundos, antes de que exista un solo chunk. Lo llama startup_scripts/valle_nace.js.
var VD_INICIO_EN_LARKIN = false                                  // true: el mundo empieza en la plaza de Larkin. Espera decisión; las pruebas lo encienden
// Lost Cities lee una sola altura por cada grupo de 3 x 3 chunks (heightSampleSize = 3), la del chunk del medio, y si está fuera de 50 a 150 todo el grupo deja de ser ciudad: la boca de una cueva se lleva dos manzanas.
function vdMuestra(n) { return (n < 0 ? Math.ceil(n / 3) : Math.floor(n / 3)) * 3 + (n < 0 ? -1 : 1) }
function vdHondo(t, cx, cz) { var h = t.fondo(vdMuestra(cx) * 16 + 8, vdMuestra(cz) * 16 + 8); return h < 50 || h > 150 }
// De los mejores sitios, el cruce donde caben más manzanas en seco. Si no entra la mayor parte del plano no se funda: un pueblo sin centro es peor que buscarlo después.
function vdElige(lv, t, lejos) {
  var av = global.ciudadAvenidas(lv), me = null, mv = 0, can = []
  var cuenta = (c, sirve) => {
    var n = 0, hay = {}, l = global.ciudadManzanas(c); l.forEach(m => {
      var w = Number(m.w || 3), d = Number(m.d || 3), i; for (i = 0; i < w * d; i++) if (!sirve(m.cx + i % w, m.cz + Math.floor(i / w))) return
      if (t.alto(m.cx * 16 + w * 8, m.cz * 16 + d * 8) <= VL_MAR) return
      n++; hay[m.uso] = 1
    })
    n /= l.length; l.forEach(m => { if ((m.uso == 'plaza' || m.uso == 'parada') && !hay[m.uso]) n = 0 })   // la historia empieza en la parada y pasa por la plaza: sin una de las dos, otro cruce
    return n < 0.7 ? 0 : n + (hay.comisaria ? 0.06 : 0) + (hay.tienda ? 0.04 : 0) + (hay.via ? 0.02 : 0)
  }
  vlSitios((x, z) => t.agua(x, z) ? VL_MAR : t.casi(x, z), lejos, 288, 24).forEach((p, i) => { var c = [0, 1].map(j => Math.round((p[j] / 16 - Number(av[j])) / 8) * 8 + Number(av[j])), n = cuenta(c, t.seco); if (n) can.push([n, i, c]) })
  // con las alturas de Lost Cities la cuenta solo puede bajar: se miran de mayor a menor y se deja de mirar cuando ninguno puede ganar
  can.sort((a, b) => b[0] - a[0] || a[1] - b[1]).forEach(q => { if (q[0] <= mv) return; var n = cuenta(q[2], (cx, cz) => t.seco(cx, cz) && !vdHondo(t, cx, cz)); if (n > mv) { mv = n; me = q[2] } })
  return me
}
// en el registro, separado: cuántas manzanas del centro entraron y cuántas casas sueltas. Sin manzanas, es un error
function vdCuenta(k, cuando) {
  var s = k.m.filter(m => m[3] == 'suelta').length, n = k.m.length - s, t = global.CIUDAD.length; k.n = [n, t, s]
  var a = '[Apocalypse] Larkin ' + cuando + ': ' + n + ' de ' + t + ' manzanas y ' + s + ' casas sueltas'
  var falta = ['plaza', 'parada'].filter(u => global.CIUDAD.some(m => m.uso == u) && !k.m.some(m => m[3] == u)); if (k.f && falta.length) console.error(a + '. La historia necesita: ' + falta.join(', '))
  else if (n >= t / 2) console.info(a); else if (k.f) console.error(a + '. Falta la mayor parte del pueblo'); else console.warn(a)   // en un mundo ya empezado es normal que entren pocas
}
function vdNace(lv) {
  VD.antes = null; VD.g = null; VD.usados = {}; VD.calma = null; VD.mundo = lv; VD.naciendo = true          // todavía no hay chunks: preguntar por uno lo crearía
  if (!global.CIUDAD || String(lv.dimension) != 'minecraft:overworld') return null
  VD_Mundo.initializeNewWorld(lv)                                 // Lost Cities lo hace en este mismo evento, pero después: sin esto elegiría el trazado de calles de los mundos viejos
  var t0 = vdNanos(), inf = VD_LC.lostCitiesImp.getLostInfo(lv); if (!inf) return null
  var t = vdMira(lv), k = { c: null, m: [], s: [] }, me = vdElige(lv, t, 640) || vdElige(lv, t, 1536)   // cerca del 0, 0; si ahí es todo mar, más lejos
  if (!me) { console.warn('[Apocalypse] Larkin: no hay tierra seca y pareja cerca del centro; el valle la busca después'); return null }
  k.c = me; k.f = 1; vdAplica(lv, [], k)
  vdPiezas(lv, inf, k.c, k, (a, b, r) => vdLote(t, a, b, r), t.seco).forEach(f => { while (f() === false); })
  vdCuenta(k, 'al nacer el mundo')
  if (!k.m.length) return null
  VD.antes = { haven: [k.c[0] * 16 + 8, k.c[1] * 16 + 8], k: k }; vdAplica(lv, []); vdSinMeteoro(lv, k); VD.nace = Math.round((vdNanos() - t0) / 1e6)
  console.info('[Apocalypse] Larkin reservada al nacer el mundo: ' + k.m.length + ' piezas, ' + VD.nace + ' ms, cruce en ' + VD.antes.haven.join(','))
  var pl = k.m.filter(m => m[3] == 'plaza')[0]; return VD_INICIO_EN_LARKIN && pl ? [pl[1] * 16 + 8, 90, pl[2] * 16 + 44] : null
}
global.valleNace = lv => vdNace(lv)
// Lost Cities sortea el tamaño de cada ciudad y casi ninguna alcanza para el plano entero. Larkin es fija, del radio que pide el plano (global.CIUDAD_RADIO), con centro en el cruce de este mundo.
// Va por el mismo registro que los archivos de predefinedcities; como el cruce depende de la semilla, no puede ser un archivo. Dura lo que dura el servidor: se repone cada vez que abre.
// La lista de edificios también vive en el registro, y esta función la devuelve para llenarla: cuando el mundo abre, Lost Cities borra sus ciudades y las arma otra vez desde ahí. Lo que no esté en el registro se pierde.
function vdFunda(lv, nombre, cx, cz, radio, estilo) {
  var clave = VD_CR.PREDEFINEDCITIES_REGISTRY_KEY, reg = lv.registryAccess().registryOrThrow(clave), id = new VD_RL(nombre)
  if (!reg.containsKey(id)) {
    try { VD_Reg.CITYSTYLES.getOrThrow(lv, estilo) } catch (e) { estilo = 'lcmt:citystyle_standard' }
    reg.unfreeze(); try { reg.register(VD_RK.create(clave, id), new VD_Ciudad('minecraft:overworld', cx, cz, radio, estilo, VD_Opt.of(new VD_Lista()), VD_Opt.empty()), reg.registryLifecycle()) } finally { reg.freeze() }
  }
  return reg.get(id).getPredefinedBuildings()
}
function vdFijosLarkin(k) { return k.m.map(m => [m[0], m[1], m[2], true]) }
function vdCampo(lv, inf, cx, cz) {                              // para las casas sueltas: al revés que vdLibre, fuera de la ciudad
  var c = vdInfo(inf, cx, cz); if (c == null || c.isCity() || c.getMaxHighwayLevel() >= 0 || VD.usados[cx + ',' + cz]) return false
  return vdSinGenerar(lv, cx, cz)
}
function vdSinGenerar(lv, cx, cz) { if (VD.naciendo) return true; var k = lv.getChunkSource().getChunk(cx, cz, VD_Est.EMPTY, true); return k == null || !k.getStatus().isOrAfter(VD_Est.STRUCTURE_STARTS) }
function vdReserva(lv, inf, l) {
  VD.usados = VD.usados || {}
  var id = VALLE_REF.edificios[l.q], m = id && inf ? vdMulti(lv, id) : null, bx = Math.floor(l.x / 16), bz = Math.floor(l.z / 16), r, a, b, i, j, ok, w, d
  if (m == null || l.real || l.p) return
  w = m.getDimX(); d = m.getDimZ()
  for (r = 0; r <= 5; r++) for (a = -r; a <= r; a++) for (b = -r; b <= r; b++) {
    if (Math.max(Math.abs(a), Math.abs(b)) != r) continue
    ok = true; for (i = 0; ok && i < w; i++) for (j = 0; ok && j < d; j++) ok = vdLibre(lv, inf, bx + a + i, bz + b + j)
    if (!ok) continue
    for (i = -1; i <= w; i++) for (j = -1; j <= d; j++) VD.usados[(bx + a + i) + ',' + (bz + b + j)] = 1
    l.f = [id, bx + a, bz + b]; l.x = (bx + a) * 16 + w * 8; l.z = (bz + b) * 16 + d * 8; return
  }
}
var VD_LEJOS = 1800000                                           // la ciudad que solo lleva la lista de los demás edificios fijos: fuera de todo, radio 1
function vdAplica(lv, lista, larkin) {                           // lista: [id, cx, cz, no arruinar], sin Larkin, que entra sola
  VD_LC.lostCitiesImp.getLostInfo(lv)                            // si Lost Cities tiene pendiente su limpieza de apertura, que sea ahora y no después de llenar las listas
  var k = larkin || (VD.antes ? VD.antes.k : VD.r ? VD.r.larkin : null), li, todo = lista
  var pon = (c, x, z, l) => { c.clear(); l.forEach(q => { c.add(new VD_Fijo(q[0], q[1] - x, q[2] - z, true, q[3])) }) }
  if (k && k.f) pon(vdFunda(lv, 'apocalypse:larkin', k.c[0], k.c[1], global.CIUDAD_RADIO || 289, 'apocalypse:larkin_center'), k.c[0], k.c[1], vdFijosLarkin(k)); else if (k) todo = vdFijosLarkin(k).concat(lista)
  pon(vdFunda(lv, 'apocalypse:valle_fijos', VD_LEJOS, VD_LEJOS, 1, 'lcmt:citystyle_standard'), VD_LEJOS, VD_LEJOS, todo)
  VD_Reg.loadPredefinedStuff(lv); VD_Reg.PREDEFINED_CITIES.reset(); VD_Reg.PREDEFINED_CITIES.loadAll(lv); VD_City.cleanCache(); VD_Bloques.cleanCache(); VD_Info.cleanCache()
  VD.fijos = todo.length + (k && k.f ? k.m.length : 0); vdCalma(lv, k); vdCalla(lv, true); vdRevisa(lv)
}
// Las piezas de Larkin tienen que estar en la lista que Lost Cities usa de verdad. Si falta una, se dice en el registro
function vdRevisa(lv) {
  var k = VD.antes && VD.antes.k, n = 0, dim; if (!k || !k.m.length) return 0
  dim = vdPerfil(lv).getType(); k.m.forEach(m => { if (VD_City.getPredefinedBuildingAtTopLeft(lv, new VD_CC(dim, m[1], m[2])) == null) n++ })
  if (n) console.error('[Apocalypse] Larkin: Lost Cities perdió ' + n + ' de ' + k.m.length + ' piezas reservadas'); return n
}
// ---------- Larkin sin explosiones ni meteoritos ----------
// La destrucción de Larkin está diseñada edificio por edificio. Lost Cities sortea sus cráteres por chunk y no deja apagarlos por zona: el perfil y los estilos valen para todas las ciudades.
// Lo que sí se puede es vaciar, chunk por chunk y antes de que se genere, la lista de explosiones que le toca. Las demás ciudades siguen igual.
// Lost Cities olvida lo que no se usa en 5 minutos y lo calcula otra vez, con sus explosiones: por eso se repite cada 100 segundos hasta que el chunk esté construido.
var VD_CADA = 100000
var VD_LARKIN_EN_CALMA = true                                 // sin explosiones ni meteoritos al azar en Larkin; las otras ciudades siguen igual
// Qué chunks toca alguna explosión: la misma cuenta que mcjty.lostcities.worldgen.lost.DamageArea (centro, radio y distancia), sin preguntarle nada al mundo. La altura no se mira: sobra algún chunk, no falta ninguno
function vdPerfil(lv) { return Java.loadClass('mcjty.lostcities.setup.Registration').LOSTCITY_FEATURE.get().getDimensionInfo(lv) }
function vdCalma(lv, k) {
  VD.calma = []; VD.calmaT = 0; if (!VD_LARKIN_EN_CALMA || !k || !k.m.length) return
  var pv = vdPerfil(lv), pr = pv.getProfile(), s = VD_Entero.valueOf(pv.getSeed()), R = Math.ceil((global.CIUDAD_RADIO || 289) / 16) + 2, si = {}, ya = {}, x0 = k.c[0] - R, x1 = k.c[0] + R, z0 = k.c[1] - R, z1 = k.c[1] + R, x, z
  for (x = -R; x <= R; x++) for (z = -R; z <= R; z++) if (x * x + z * z <= R * R) si[(k.c[0] + x) + ',' + (k.c[1] + z)] = 1
  k.m.forEach(m => { for (var n = 0, a, b; n < m[5] * m[6]; n++) { a = m[1] + n % m[5]; b = m[2] + Math.floor(n / m[5]); si[a + ',' + b] = 1; x0 = Math.min(x0, a); x1 = Math.max(x1, a); z0 = Math.min(z0, b); z1 = Math.max(z1, b) } })
  ;[[295075153, 797003437, pr.EXPLOSION_CHANCE, pr.EXPLOSION_MINRADIUS, pr.EXPLOSION_MAXRADIUS], [1400305337, 573259391, pr.MINI_EXPLOSION_CHANCE, pr.MINI_EXPLOSION_MINRADIUS, pr.MINI_EXPLOSION_MAXRADIUS]].forEach(e => {
    var p = Number(e[2]), lo = Number(e[3]), hi = Number(e[4]), v = Math.floor((hi + 15) / 16), cx, cz, a, r, px, pz, i, j, dx, dz
    for (cx = x0 - v; cx <= x1 + v; cx++) for (cz = z0 - v; cz <= z1 + v; cz++) {
      a = new VD_Azar(s.add(VD_Entero.valueOf(cz * e[0] + cx * e[1])).longValue()); if (Number(a.nextFloat()) >= p) continue
      r = lo + Number(a.nextInt(hi - lo)); px = cx * 16 + Number(a.nextInt(16)); a.nextInt(Math.max(1, vdAltos(pr, e[0]))); pz = cz * 16 + Number(a.nextInt(16))
      for (i = cx - v; i <= cx + v; i++) for (j = cz - v; j <= cz + v; j++) { dx = Math.max(i * 16 - px, 0, px - i * 16 - 16); dz = Math.max(j * 16 - pz, 0, pz - j * 16 - 16); if (dx * dx + dz * dz <= r * r && si[i + ',' + j] && !ya[i + ',' + j]) { ya[i + ',' + j] = 1; VD.calma.push([i, j]) } }
    }
  })
}
function vdAltos(pr, e) { return e == 295075153 ? Number(pr.EXPLOSION_MAXHEIGHT) - Number(pr.EXPLOSION_MINHEIGHT) : Number(pr.MINI_EXPLOSION_MAXHEIGHT) - Number(pr.MINI_EXPLOSION_MINHEIGHT) }
function vdHecho(lv, cx, cz) { return !VD.naciendo && lv.getChunkSource().getChunk(cx, cz, VD_Est.FEATURES, false) != null }   // construido y cargado; con false no carga ni crea nada
// Vacía una vez la lista de cada chunk pendiente. todo: de una sola vez; si no, hasta 3 ms por tick
function vdCalla(lv, todo) {
  var t = vdNanos(), inf = VD_LC.lostCitiesImp.getLostInfo(lv), q, c; if (!inf || !VD.calma) return
  VD.calmaI = todo ? 0 : VD.calmaI || 0
  while (VD.calmaI < VD.calma.length && (todo || (vdNanos() - t) / 1e6 < 3)) {
    q = VD.calma[VD.calmaI]; if (vdHecho(lv, q[0], q[1])) { VD.calma.splice(VD.calmaI, 1); continue }
    c = vdInfo(inf, q[0], q[1]); if (c != null) c.getDamageArea().getExplosions().clear(); VD.calmaI++
  }
  if (VD.calmaI >= VD.calma.length) { VD.calmaI = 0; VD.calmaT = Date.now() }
}
// ¿se está por generar ahora mismo un chunk pendiente? Lost Cities genera en otros hilos: mientras sea así no se le vacía la memoria
function vdPorNacer(server, d) {
  var lv = server.overworld(), v = Number(server.getPlayerList().getViewDistance()) + d, p = [], i = 0; server.players.forEach(j => { if (String(j.level.dimension) == 'minecraft:overworld') p.push([Math.floor(j.x / 16), Math.floor(j.z / 16)]) })
  return p.length > 0 && (VD.calma || []).some(q => p.some(j => Math.abs(j[0] - q[0]) <= v && Math.abs(j[1] - q[1]) <= v) && !vdHecho(lv, q[0], q[1]))
}
// Los meteoritos de Applied Energistics caen uno por cuadro de 32 x 32 chunks, en un chunk que sale de la semilla. Si ese chunk está en Larkin o a menos de 5, se anula ahí su comienzo, antes de que nadie lo construya.
function vdSinMeteoro(lv, k) { if (!VD_LARKIN_EN_CALMA) return 0; try { return vdSinMeteoros(lv, k) } catch (e) { console.error('[Apocalypse] Larkin: no se pudieron anular los meteoritos. ' + e); return 0 } }   // un pueblo con un cráter es mejor que un mundo sin pueblo
function vdSinMeteoros(lv, k) {
  var ra = lv.registryAccess(), id = new VD_RL('ae2:meteorite'), ser = ra.registryOrThrow(VD_Regs.STRUCTURE_SET).get(id), que = ra.registryOrThrow(VD_Regs.STRUCTURE).get(id), src = lv.getChunkSource(), R = Math.ceil((global.CIUDAD_RADIO || 289) / 16) + 5, ya = {}
  if (ser == null || que == null) return 0
  var gs = src.getGeneratorState(), pl = ser.placement(), a, b, p, c, n = 0
  for (a = -R; a <= R; a += Math.min(16, R)) for (b = -R; b <= R; b += Math.min(16, R)) {
    p = pl.getPotentialStructureChunk(gs.getLevelSeed(), k.c[0] + a, k.c[1] + b); if (ya[p.x + ',' + p.z]) continue; ya[p.x + ',' + p.z] = 1
    if (Math.max(Math.abs(p.x - k.c[0]), Math.abs(p.z - k.c[1])) > R) continue
    if (vdHecho(lv, p.x, p.z)) continue
    c = src.getChunk(p.x, p.z, VD_Est.STRUCTURE_STARTS, true); if (c == null || c.getStatus().isOrAfter(VD_Est.FEATURES)) continue
    c.setStartForStructure(que, VD_Inicio.INVALID_START); n++
  }
  if (n) console.info('[Apocalypse] Larkin: ' + n + ' meteorito(s) anulado(s)'); return n
}
function vdAplicaTodo(server) { vdAplica(server.overworld(), VD.r.lugares.filter(l => l.f && !l.p).map(l => [l.f[0], l.f[1], l.f[2], false])) }
// ---------- guardar, leer, mandar ----------
function vdGuarda(server, h) {
  var pd = server.persistentData, g = VD.g, s = '', a = '', j, t
  for (j = 0; j < g.nz; j++) s += vcFila(g, j)
  h.forEach(q => { a += vcAlto(q) })
  VD.r.caminos.forEach(c => { var p = c.h; c.h = vrPerfil(p) })
  t = vcParte(s, 30000).map(q => ['c', q]).concat(vcParte(a, 30000).map(q => ['a', q]), vcParte(JSON.stringify(VD.r), 30000).map(q => ['j', q]))
  pd.putInt('apoc_valle_v', VD.V); pd.putInt('apoc_valle_n', t.length); t.forEach((q, i) => { pd.putString('apoc_valle_' + i, q[0] + q[1]) }); VD.textos = t.map(q => q[0] + q[1])
}
function vdLee(server) {
  var pd = server.persistentData, i, n, j = ''
  if (pd.getInt('apoc_valle_v') != VD.V) return false
  n = pd.getInt('apoc_valle_n'); VD.textos = []
  for (i = 0; i < n; i++) VD.textos.push(String(pd.getString('apoc_valle_' + i)))
  VD.textos.forEach(q => { if (q.charAt(0) == 'j') j += q.substring(1) }); VD.r = JSON.parse(j); VD.fase = 'listo'; return true
}
// lo reservado al nacer se guarda enseguida: si el juego se cierra antes de terminar el valle, Larkin ya está construida ahí
function vdRecuerda(server) {
  var pd = server.persistentData, t = String(pd.getString('apoc_larkin'))
  if (VD.antes) pd.putString('apoc_larkin', JSON.stringify(VD.antes)); else if (t) VD.antes = JSON.parse(t)
  if (VD.antes) VD.antes.k.m.forEach(m => { for (var n = 0; n < m[5] * m[6]; n++) VD.usados[(m[1] + n % m[5]) + ',' + (m[2] + Math.floor(n / m[5]))] = 1 })
}
function vdManda(p) { if (VD.textos) VD.textos.forEach((s, i) => { p.sendData('apoc_valle', { i: i, n: VD.textos.length, s: s }) }) }

ServerEvents.loaded(event => { VD.C = null; VD.falta = 0; VD.calma = null; VD.mundo = null; VD.otra = false; VD.viejo = false; VD.rotos = null; VD.r = null; VD.usados = {}; try { VD.naciendo = false; vdRecuerda(event.server); if (vdLee(event.server)) vdAplicaTodo(event.server); else { if (VD.antes) vdAplica(event.server.overworld(), []); vdEmpieza(event.server) }; vrPrepara() } catch (e) { console.error('valle: ' + e + ' ' + (e.stack || '')); VD.C = null } })
PlayerEvents.loggedIn(event => { vdManda(event.player) })
// Al terminar el valle entran los demás edificios fijos, y Lost Cities tiene que olvidar lo que ya había calculado. Se espera un momento sin chunks de Larkin a medio generar; a los 30 segundos alcanza con los que están a la vista
function vdVigila(server) {
  var n = server.getTickCount(), lv = server.overworld()
  if (VD.falta && (VD.falta == 1 || n % 20 == 0) && VD.r) { if (!vdPorNacer(server, VD.falta < 30 ? 2 : 1) || VD.falta > 300) { VD.falta = 0; vdAplicaTodo(server) } else VD.falta++ }
  if (!VD.calma || !VD.calma.length) return
  if (Date.now() - VD.calmaT > 2.5 * VD_CADA) vdCalla(lv, true)       // el juego estuvo en pausa: lo calculado ya venció
  else if (VD.calmaI > 0 || Date.now() - VD.calmaT > VD_CADA) vdCalla(lv, false)
}
// Al nacer, Lost Cities puede limpiar su memoria después de nuestro turno. Las otras dimensiones se cargan enseguida, antes del primer chunk: es el momento de vaciar las explosiones otra vez. Lo llama startup_scripts/valle_nace.js
global.valleOtra = () => { if (VD.naciendo && VD.antes && VD.mundo) { vdCalla(VD.mundo, true); vdRevisa(VD.mundo) } }
ServerEvents.tick(event => {
  try { vdVigila(event.server) } catch (e) { if (!VD.queja) { VD.queja = 1; console.error('valle, Larkin en calma: ' + e + ' ' + (e.stack || '')) } }
  if (!VD.C) return
  // deja aire: usa lo que sobra del tick, entre 2 y 8 ms; con alguien esperando frente al mapa, hasta 25
  var t = vdNanos(), libre = VD.rapido ? 45 : VD.apuro > event.server.getTickCount() ? 25 : Math.max(2, Math.min(8, 38 - (Number(event.server.getAverageTickTime()) - VD.uso)))
  var a = t, b, f, sigue = true; try { while (sigue && VD.C && (a - t) / 1e6 < libre) { f = VD.fase; sigue = VD.C.paso(); b = vdNanos(); VD.tiempos[f] = (VD.tiempos[f] || 0) + (b - a) / 1e6; a = b } } catch (e) { console.error('valle, ' + VD.fase + ': ' + e + ' ' + (e.stack || '')); VD.C = null; VD.fase = 'error'; if (!VD.otra) { VD.otra = true; VD.viejo = true; console.warn('[Apocalypse] valle: se intenta una vez más, preguntando chunk por chunk'); vdEmpieza(event.server) } }   // sin esto, quien espera frente al mapa esperaría para siempre
  t = (vdNanos() - t) / 1e6; VD.uso = VD.uso * 0.95 + t * 0.05; VD.usoTotal += t; VD.ticks++; VD.peor = Math.max(VD.peor || 0, t)
  if (!VD.C) vrPrepara()
})
function vdOtra(server, viejo) { VD.C = null; VD.r = null; VD.usados = {}; VD.viejo = viejo; vdRecuerda(server); VD_City.cleanCache(); VD_Info.cleanCache(); VD.calmaT = 0; vdEmpieza(server); return 1 }
ServerEvents.commandRegistry(event => {
  var C = event.commands, A = event.arguments
  event.register(C.literal('valle').requires(s => s.hasPermission(2))
    .then(C.literal('estado').executes(ctx => { ctx.source.sendSystemMessage(Text.of('valle: ' + vdEstado())); return 1 }))
    .then(C.literal('nuevo').executes(ctx => vdOtra(ctx.source.server, false))).then(C.literal('viejo').executes(ctx => vdOtra(ctx.source.server, true)))   // vuelve a leer el mundo
    .then(C.literal('rapido').executes(ctx => { VD.rapido = true; return 1 }))
    .then(C.literal('lista').executes(ctx => { ctx.source.sendSystemMessage(Text.of(VD.r ? VD.r.lugares.map(l => l.id + ':' + l.q + (l.f ? '*' : '') + ' ' + l.x + ',' + l.z).join('  ') : VD.fase)); return 1 }))
    .then(C.literal('acto').then(C.argument('n', A.INTEGER.create(event)).executes(ctx => { var p = ctx.source.player, d = mjsLee(p); d.acto = Number(A.INTEGER.getResult(ctx, 'n')); mjsGuarda(p, d); mjsManda(p); return 1 })))   // solo para probar: qué notas de la historia ya están
    .then(C.literal('ir').then(C.argument('id', A.STRING.create(event)).executes(ctx => {
      var id = String(A.STRING.getResult(ctx, 'id')), l = VD.r ? VD.r.lugares.filter(q => q.id == id)[0] : null, p = VD.r && !l && VD.r.pueblos[id] ? { x: VD.r.pueblos[id][0], z: VD.r.pueblos[id][1] } : l
      if (!p) return 0
      ctx.source.server.overworld().getChunkSource().getChunk(Math.floor(p.x / 16), Math.floor(p.z / 16), VD_Est.FULL, true)   // 'positioned over' falla si el chunk no está cargado
      ctx.source.server.runCommandSilent('execute positioned ' + p.x + ' 0 ' + p.z + ' positioned over motion_blocking run tp ' + ctx.source.player.username + ' ~ ~12 ~'); return 1
    }))))
})
