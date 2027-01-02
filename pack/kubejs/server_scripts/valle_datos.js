// El valle de este mundo: se mira una sola vez, de a pocos milisegundos por tick, y queda guardado.
// Qué hace: 1) lee biomas, alturas y ciudades de 9600 x 6400 bloques sin generar terreno; 2) reparte pueblos, caminos y lugares;
// 3) le dice a Lost Cities qué edificio va en cada lugar, con su propia lista de edificios fijos; 4) manda todo a cada jugador.
var VD = { hasta: 0, nueva: 0, espera: false, sabe: {}, nuevo: {}, zona: null, V: 2, X: 4800, Z: 3200, P: 32, NX: 301, NZ: 201, C: null, g: null, cam: null, r: null, uso: 0, rapido: false, t0: 0, ticks: 0, fase: '', textos: null }
var VD_Util = Java.loadClass('net.minecraft.Util'), VD_LC = Java.loadClass('mcjty.lostcities.LostCities'), VD_Reg = Java.loadClass('mcjty.lostcities.worldgen.lost.cityassets.AssetRegistries')
var VD_City = Java.loadClass('mcjty.lostcities.worldgen.lost.City'), VD_Info = Java.loadClass('mcjty.lostcities.worldgen.lost.BuildingInfo'), VD_Fijo = Java.loadClass('mcjty.lostcities.worldgen.lost.regassets.data.PredefinedBuilding'), VD_Calle = Java.loadClass('mcjty.lostcities.worldgen.lost.regassets.data.PredefinedStreet')
var VD_HM = Java.loadClass('net.minecraft.world.level.levelgen.Heightmap$Types'), VD_Est = Java.loadClass('net.minecraft.world.level.chunk.ChunkStatus'), VD_RL = Java.loadClass('net.minecraft.resources.ResourceLocation')
var VD_CR = Java.loadClass('mcjty.lostcities.setup.CustomRegistries'), VD_Ciudad = Java.loadClass('mcjty.lostcities.worldgen.lost.regassets.PredefinedCityRE'), VD_Opt = Java.loadClass('java.util.Optional')
var VD_Mundo = Java.loadClass('mcjty.lostcities.worldgen.LostCityWorldGenData'), VD_CC = Java.loadClass('mcjty.lostcities.varia.ChunkCoord'), VD_Bloques = Java.loadClass('mcjty.lostcities.worldgen.lost.MultiChunk'), VD_Vias = Java.loadClass('mcjty.lostcities.worldgen.lost.Railway'), VD_Autopista = Java.loadClass('mcjty.lostcities.worldgen.lost.Highway'), VD_Lista = Java.loadClass('java.util.ArrayList'), VD_Azar = Java.loadClass('java.util.Random'), VD_Entero = Java.loadClass('java.math.BigInteger'), VD_Inicio = Java.loadClass('net.minecraft.world.level.levelgen.structure.StructureStart')
var VD_RK = Java.loadClass('net.minecraft.resources.ResourceKey'), VD_Regs = Java.loadClass('net.minecraft.core.registries.Registries')

var VD_Adelanto = null; if (Platform.isLoaded('infectados')) try { VD_Adelanto = Java.loadClass('apocalypse.infectados.Adelanto') } catch (e) { console.warn('[Apocalypse] valle: the infectados mod is older than this script, nothing is prepared ahead') }

function vdTiempos() { var s = [], k; for (k in VD.tiempos) s.push(k + ' ' + Math.round(VD.tiempos[k]) + ' ms'); return s.join(', ') }
function vdEstado() { return VD.fase + ' | ticks ' + VD.ticks + ' | hilo ' + Math.round(VD.usoTotal || 0) + ' ms | peor tick ' + Math.round(VD.peor || 0) + ' ms | edificios fijos ' + (VD.fijos || 0) + ' | caminos ' + VR.hechos + ' chunks, en cola ' + VR.cola.length + (VD.tiempos ? ' | ' + vdTiempos() : '') + (VD.igual ? ' | ' + VD.igual : '') }
// las pruebas del cliente leen esto sin pasar por el chat
global.valleEstado = vdEstado; global.valleLugares = () => JSON.stringify(VD.r ? { l: VD.r.lugares, p: VD.r.pueblos, k: VD.r.larkin, nace: VD.nace, v: VD.r.via } : null)
// alguien abrió el mapa y todavía no hay qué dibujar: el cálculo pasa a usar más de cada tick, y se le dice cuánto va. Fase: [desde, cuánto], de 100
var VD_VA = { biomas: [0, 10], alturas: [10, 4], ciudades: [14, 27], 'pueblos y caminos': [41, 11], 'plano de Larkin': [52, 0], edificios: [52, 14], estructuras: [66, 3], ferrocarril: [69, 3], 'zonas': [72, 0], 'perfil de los caminos': [72, 27] }
function vdApura(server) { if (!VD.C) return VD.r ? 100 : 0; VD.apuro = server.getTickCount() + 60; var f = VD_VA[VD.fase]; return VD.va = Math.max(VD.va || 0, f ? Math.round(f[0] + f[1] * VD.C.va()) : 0) }   // una fase puede tener varias partes: la barra nunca retrocede
function vdNanos() { return Number(VD_Util.getNanos()) }
var VD_VEREDA = 10                                               // lo que se separa el medio de una ruta de una casa suelta
function vdEmpieza(server) {
  var lv = server.overworld(), src = lv.getChunkSource(), gen = src.getGenerator(), rs = src.randomState(), bs = gen.getBiomeSource(), sam = rs.sampler(), inf = VD_LC.lostCitiesImp.getLostInfo(lv), C = vlCola(), mira = VD.mira = vdMira(lv)
  var N = VD.NX * VD.NZ, g = { nx: VD.NX, nz: VD.NZ, paso: VD.P, x0: -VD.X, z0: -VD.Z, agua: new Array(N), bosque: new Array(N), ciudad: new Array(N), casa: new Array(N), alto: new Array(N), mult: new Array(N), edif: [], hay: {}, lab: lzLab(server), haven: VD.antes ? VD.antes.haven : null, evita: VD.antes ? VD.antes.k.m.filter(m => m[3] == 'suelta').map(m => [m[1] * 16 + 16, m[2] * 16 + 16]) : [] }
  var tipos = {}, hx = 151, hz = 101, h = new Array(hx * hz), sp = lv.getSharedSpawnPos(), inicio = [sp.getX(), sp.getZ()], calc = null
  g.lote = {}; g.cajas = []; if (VD.antes) VD.antes.k.m.forEach(m => { for (var a = 0; a < m[5]; a++) for (var b = 0; b < m[6]; b++) g.lote[(m[1] + a) + ',' + (m[2] + b)] = 1; var v = m[3] == 'suelta' ? VD_VEREDA : 5; g.cajas.push([m[1] * 16 - v, m[2] * 16 - v, (m[1] + m[5]) * 16 + v, (m[2] + m[6]) * 16 + v]) })
  g.calle = vdCalle(lv); VD.C = C; VD.g = g; VD.conEstacion = undefined; VD.conMuseo = undefined; VD.t0 = Date.now(); VD.ticks = 0; VD.usoTotal = 0; VD.peor = 0; VD.va = 0; VD.tiempos = {}; VD.sabe = {}; VD.nuevo = {}; VD.zona = vdZonaDe(lv); if (VD_Adelanto) VD_Adelanto.limpia()
  C.luego([
    () => { VD.fase = 'biomas' },
    C.partes(N, 120, n => {
      var i = n % VD.NX, j = Math.floor(n / VD.NX), k = mira.bioma(g.x0 + i * VD.P, g.z0 + j * VD.P), t = tipos[k]
      if (t === undefined) t = tipos[k] = vdTipo(k)
      // el bioma solo no alcanza: hay orilla seca en un río y charcos en un pantano. Decide también la altura estimada del suelo
      var h2 = mira.crudo(g.x0 + i * VD.P, g.z0 + j * VD.P); g.agua[n] = vdMojado(t, h2) ? 1 : 0; g.bosque[n] = t == 2 ? 1 : 0; g.mult[n] = /ocean/.test(k) ? 0.1 : /river/.test(k) ? 0.3 : 1   // lo que pone worldstyles/standard.json
    }),
    () => { VD.fase = 'alturas' },
    () => vdAlturas(C, mira, h, hx, hz, g),
    C.partes(VD.NZ, 4, j => { for (var i = 0, a, b, c; i < VD.NX; i++) { a = (j >> 1) * hx + (i >> 1); b = i & 1 ? 1 : 0; c = j & 1 ? hx : 0; g.alto[j * VD.NX + i] = (h[a] + h[a + b] + h[a + c] + h[a + b + c]) / 4 } }),
    () => { VD.fase = 'ciudades' },
    () => { if (inf && !VD.viejo && vdCiudades(C, lv, inf, g)) return; C.luego([C.partes(N, 3, n => {
      var cx = (n % VD.NX) * 2 - VD.X / 16, cz = Math.floor(n / VD.NX) * 2 - VD.Z / 16, c = inf ? vdCasa(inf, cx, cz) : null, ci = c != null && c.isCity(), e = ci && c.getBuildingType() != null
      g.ciudad[n] = ci ? 1 : 0; g.casa[n] = e; if (e && c.getMaxHighwayLevel() < 0) g.edif.push([cx * 16 + 8, cz * 16 + 8])
    })]) },
    () => { VD.fase = 'pueblos y caminos'; calc = vlHaz(g, inicio, VALLE_REF.historia, VALLE_REF.menores.length) },
    () => { calc.paso(); return calc.r != null },
    () => { VD.r = calc.r; vlSobreP(C, VD.r.pueblos, VD.r.caminos, VD.g, o => { VD.r.sobre = o }) },
    () => { VD.usados = VD.usados || {}; for (var cu in (g.usadas || {})) VD.usados[cu] = 1; vdPasan(C) },   // ninguna pieza se apoya por donde pasa una ruta impresa: ni en su calle ni en el campo
    () => { VD.fase = 'plano de Larkin'; vdLarkin(C, lv, inf) },
    () => { VD.fase = 'edificios'; C.luego(VD.r.lugares.map(l => () => vdReserva(lv, inf, l))) },
    () => { VD.r.lugares.forEach(l => { if (l.q == 'harbor' && !l.f && !l.real && !l.p && inf) C.luego(vdPuertoLejos(lv, l)) }) },
    () => { VD.r.lugares.forEach(l => { if (!l.f && !l.real && !l.p && inf && (l.q == 'airfield' || l.q == 'prison')) C.luego(l.q == 'airfield' ? vdAerodromoLejos(lv, inf, l) : vdPrisionLejos(lv, inf, l)) }) },
    C.cuida('river by the harbor', () => { VD.r.lugares.forEach(l => { if (l.q == 'harbor' && l.f && /_[neso]$/.test(l.f[0])) vdAgua(C, lv, inf, l) }) }),
    C.cuida('broken bridge', () => { var q = vlCorte(VD.r.caminos, VD.r.pueblos, VD.r.sobre, VD.g, (x, z) => vdHayRio(lv, x, z) && vdDespejado(lv, inf, x, z)); if (q) { VD.r.sobre.cortado = q; VD.r.sobre.puentes.push(q) } }),
    C.cuida('town buildings', () => { vdPropias(C, lv, inf) }),
    C.cuida('streets under the routes', () => { vdPaso(C, lv, inf, g) }),
    C.cuida('street levels', () => { vdCallesParejas(C, lv, g.usadas) }),
    C.cuida('structures over buildings', () => { vdDespeja(C, lv) }),
    C.cuida('loose structures', () => { VD.fase = 'estructuras'; vdSueltas(C, lv) }),
    () => { VD.fase = 'ferrocarril'; vdVia(C, inf) },
    C.cuida('places in the open', () => { vdCampos(C, lv, inf) }),   // después de la vía, para no quedar debajo
    C.cuida('streets under the moved routes', () => { if (VD.r.zonas && VD.r.zonas.campo) vdPaso(C, lv, inf, g) }),   // el camión endereza su tramo de ruta
    C.cuida('dam', () => { vdRepresa(C, lv) }),
    C.cuida('structures over buildings in the open', () => { if (VD.r.zonas && VD.r.zonas.campo) vdDespeja(C, lv, 'campo') }),
    () => { VD.fase = 'zonas'; vdZonas(C, lv, inf) },
    () => { VD.fase = 'perfil de los caminos'; C.luego(VD.r.caminos.concat(VD.r.via ? [VD.r.via] : []).map(c => () => { c.h = []; var q = c.via ? vvCeldas(c.p).filter((o, i) => i % 16 == 0) : vrMuestras(c.p, 16); C.luego([C.partes(q.length, 2, i => { c.h.push(mira.agua(q[i][0], q[i][1]) ? VR_MAR : mira.alto(q[i][0], q[i][1])) })]) })) },
    () => { vdGuarda(C, server, h) },
    () => { vdCompara(g); VD.fase = 'listo'; VD.C = null; VD.g = null; VD.falta = 1; server.players.forEach(p => vdManda(p)); console.info('[Apocalypse] valle listo: ' + VD.ticks + ' ticks, ' + Math.round(VD.usoTotal) + ' ms de hilo, ' + Math.round((Date.now() - VD.t0) / 1000) + ' s | ' + vdTiempos()) }])
}
// 0, 1 o 2 según lo que Lost Cities tiene planeado en ese chunk: nada, calle o avenida. null si este mundo no usa un plano de calles
function vdCalle(lv) { var ca, ya = {}; try { ca = vdPerfil(lv).getStreetPlanner() } catch (e) { ca = null } return ca ? (x, z) => { var k = x + ',' + z, t; if (ya[k] === undefined) { t = String(ca.getRoadType(x, z)); ya[k] = t == 'NONE' ? 0 : t == 'PRIMARY' ? 2 : 1 } return ya[k] } : null }
// ---------- mirar el terreno sin generarlo ----------
function vdTipo(k) { return /ocean|river/.test(k) ? 1 : /swamp/.test(k) ? 3 : /forest|taiga|grove|jungle/.test(k) ? 2 : 0 }
function vdMojado(t, h) { return t == 1 ? h <= 67 : t == 3 ? h < 62 : h < 59 }
// ¿el chunk está en el agua? La grilla del papel va de a dos chunks: para apoyar una pieza hace falta mirar cada uno
function vdMoja(cx, cz) { var m = VD.mira, x = cx * 16 + 8, z = cz * 16 + 8, y = m.mojas || (m.mojas = {}), k = cx + ',' + cz; if (y[k] === undefined) { y[k] = vdMojado(vdTipo(m.bioma(x, z)), m.crudo(x, z)); vdRespira() } return y[k] }   // el puerto pregunta muchas veces por el mismo chunk
// Una altura verdadera cuesta más de 1 ms. El clima del mundo ya trae a qué profundidad está el suelo, cambia parejo con la altura y cuesta doscientas veces menos:
// alcanza para elegir sitios y para las curvas de nivel (error medio 1,5 bloques). Lo que se apoya en el suelo usa la verdadera.
// Se llama después de cada mirada nueva al mundo, cuando ya quedó anotada: si se acabó el tiempo de este tick, la tarea para acá y sigue en el próximo. Fuera del cálculo por ticks (VD.hasta en 0) no hace nada.
// VD.nueva: la primera mirada nueva de esta vuelta. Una tarea que gasta el tick en repasar lo anotado igual avanza 2 ms por vuelta; sin eso avanzaría de a una mirada por tick
function vdRespira() { if (!VD.hasta) return; var t = vdNanos(); if (!VD.nueva) VD.nueva = t; if (t > VD.hasta && t - VD.nueva > 2e6) throw VL_PAUSA }
function vdMira(lv) {
  var src = lv.getChunkSource(), gen = src.getGenerator(), rs = src.randomState(), bs = gen.getBiomeSource(), sam = rs.sampler(), ya = {}
  var m = { bioma: (x, z) => String(bs.getNoiseBiome(x >> 2, 16, z >> 2, sam).unwrapKey().get().location()), alto: (x, z) => { var c = x + ',' + z; if (ya[c] === undefined) { ya[c] = Number(gen.getBaseHeight(x, z, VD_HM.WORLD_SURFACE_WG, lv, rs)); vdRespira() } return ya[c] } }   // cuesta más de 1 ms: el mismo punto no se lee dos veces
  m.fondo = (x, z) => { var c = 'f' + x + ',' + z; if (ya[c] === undefined) { ya[c] = Number(gen.getBaseHeight(x, z, VD_HM.OCEAN_FLOOR_WG, lv, rs)); vdRespira() } return ya[c] }   // la que usa Lost Cities: el fondo, no el agua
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
    // Las casitas del papel son edificios confirmados. Lost Cities resuelve los edificios por zonas (multisettings.areasize) y cada zona nueva cuesta caro; una vez resuelta, preguntar por otro terreno de ahí casi no cuesta.
    // Por eso se eligen pocas zonas, separadas entre sí, y en cada una hasta cuatro casas. Lo que no se preguntó no se imprime
    () => {
      var S = 10, zo = {}, l = [], el = [], k, mu = 0, si = 0, max; try { S = Number(pv.getWorldStyle().getMultiSettings().areasize()) || 10 } catch (e) {}
      max = S > 20 ? 14 : 40
      cand.forEach(n => { var cx = (n % g.nx) * 2 + ax + R, cz = Math.floor(n / g.nx) * 2 + az + R, u = Math.floor(cx / S), v = Math.floor(cz / S), a = cx - u * S, b = cz - v * S; if (g.agua[n] || a < 2 || b < 2 || a > S - 3 || b > S - 3) return; k = u + ',' + v; if (!zo[k]) { zo[k] = { u: u, v: v, n: [] }; l.push(zo[k]) } zo[k].n.push([n, cx, cz]) })
      l.sort((p, q) => q.n.length - p.n.length || p.u - q.u || p.v - q.v)
      ;[1, 0].forEach(sep => { l.forEach(z => { if (el.length < max && el.every(o => Math.max(Math.abs(o.u - z.u), Math.abs(o.v - z.v)) > sep)) el.push(z) }) })
      VD.zonas = el.length
      C.luego([C.partes(el.length * 12, 1, i => {                  // tres vueltas de cuatro: un terreno distinto por vuelta en cada cuarto de la zona
        var z = el[Math.floor(i / 12)], q = i % 4, t, c, h = z.h = z.h || {}, li = z.q = z.q || [0, 1, 2, 3].map(w => z.n.filter(p => ((p[1] - z.u * S) * 2 >= S ? 1 : 0) + ((p[2] - z.v * S) * 2 >= S ? 2 : 0) == w)); if (h[q] || !li[q].length) return
        k = (z.u * 7 + z.v * 13 + i * 31 & 1023) % li[q].length; t = li[q][k]; c = vdCasa(inf, t[1], t[2]); li[q].splice(k, 1); if (c == null) return; mu++
        if (c.isCity() && c.getBuildingType() != null) { si++; h[q] = 1; g.casa[t[0]] = true }
      }),
      // los terrenos donde podría ir un lugar de la historia: alcanza con la proporción, porque el sitio definitivo lo confirma vdReserva
      C.partes(cand.length, 400, i => { var n = cand[i], cx = (n % g.nx) * 2 + ax + R, cz = Math.floor(n / g.nx) * 2 + az + R; if (g.casa[n] || (((cx * 73856093) ^ (cz * 19349663)) >>> 0) % 1000 < 1000 * si / Math.max(1, mu)) g.edif.push([cx * 16 + 8, cz * 16 + 8]) })])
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
// Lost Cities guarda lo que calcula solo mientras construye: cada pregunta de acá la calcula entera otra vez, unos 5 ms, con el edificio, la paleta y los vecinos. Por eso, dentro del cálculo, se anota la respuesta,
// y se le piden solo los cuatro datos que el valle usa (VdFicha), que salen de las mismas funciones que usa el chunk entero y cuestan mucho menos. Si algo de eso falla, se pregunta por el chunk entero, como siempre
function vdInfo(inf, cx, cz) {
  if (!VL_U) return vdPregunta(inf, cx, cz)
  var k = cx + ',' + cz; if (VD.sabe[k] === undefined) { vdZona(cx, cz); VD.sabe[k] = vdFicha(inf, cx, cz); vdRespira() } return VD.sabe[k]
}
// lo mismo, con el edificio que Lost Cities pondría ahí: solo lo sabe el chunk entero
function vdCasa(inf, cx, cz) {
  if (!VL_U) return vdPregunta(inf, cx, cz)
  var k = 'c' + cx + ',' + cz, c; if (VD.sabe[k] === undefined) { vdZona(cx, cz); c = vdPregunta(inf, cx, cz); VD.sabe[k] = c == null ? null : new VdFicha(c.isCity() == true, Number(c.getCityLevel()), Number(c.getMaxHighwayLevel()), String(c.getRailType()), c.getBuildingType() == null ? null : String(c.getBuildingType())); vdRespira() } return VD.sabe[k]
}
function VdFicha(ciudad, nivel, autopista, tren, casa) { this.d = [ciudad, nivel, autopista, tren, casa] }
VdFicha.prototype.isCity = function () { return this.d[0] }
VdFicha.prototype.getCityLevel = function () { return this.d[1] }
VdFicha.prototype.getMaxHighwayLevel = function () { return this.d[2] }
VdFicha.prototype.getRailType = function () { return this.d[3] }
VdFicha.prototype.getBuildingType = function () { return this.d[4] }
function vdFicha(inf, cx, cz) {
  var s = VD.zona, c, h; if (s) try { c = new VD_CC(s.dim, cx, cz); h = VD_Info.getChunkCharacteristics(c, s.pv); return new VdFicha(h.isCity == true, Number(h.cityLevel), Math.max(Number(VD_Autopista.getXHighwayLevel(c, s.pv, s.pr)), Number(VD_Autopista.getZHighwayLevel(c, s.pv, s.pr))), String(VD_Vias.getRailChunkType(c, s.pv, s.pr).getType()), null) } catch (e) {}
  h = vdPregunta(inf, cx, cz); return h == null ? null : new VdFicha(h.isCity() == true, Number(h.getCityLevel()), Number(h.getMaxHighwayLevel()), String(h.getRailType()), null)
}
// La primera pregunta por un chunk de ciudad resuelve toda su zona, 100 chunks de una vez: hasta más de un segundo. La resuelve otro hilo (Adelanto, del mod propio) y acá se espera sin frenar el juego.
// Sin ese mod se pide antes, de a uno, el estilo de cada chunk, que es cerca de la mitad de ese trabajo
function vdZona(cx, cz) {
  var s = VD.zona, i, k, u, v; if (!s || vdCelda('ciudad', cx, cz) !== 1) return
  u = Math.floor(cx / s.S); v = Math.floor(cz / s.S); k = u + ',' + v; if (s.ya[k] == s.S * s.S) return
  if (VD_Adelanto && VD.hasta) { if (!VD_Adelanto.zona(s.pv, s.dim, u * s.S, v * s.S, s.S)) vdEspera(); s.ya[k] = s.S * s.S; return }
  for (i = s.ya[k] || 0; i < s.S * s.S; i = s.ya[k]) { try { VD_City.getCityStyle(new VD_CC(s.dim, u * s.S + i % s.S, v * s.S + Math.floor(i / s.S)), s.pv, s.pr) } catch (e) {} s.ya[k] = i + 1; vdRespira() }
}
// pide una zona sin esperarla
function vdAdelanta(cx, cz) { var s = VD.zona; if (s && VD_Adelanto && VD.hasta) VD_Adelanto.zona(s.pv, s.dim, Math.floor(cx / s.S) * s.S, Math.floor(cz / s.S) * s.S, s.S) }
// Los comienzos de estructura de l[i], que en la lista están en la posición p. Los arma otro hilo: se piden también los 23 que siguen, y si este no está, se vuelve en el próximo tick
function vdComienzos(lv, l, i, p) {
  if (!VD_Adelanto || !VD.hasta) return
  var n, ya = true, r; for (n = i; n < l.length && n < i + 24; n++) { r = VD_Adelanto.comienzos(lv, l[n][p], l[n][p + 1]); if (n == i) ya = r } if (!ya) vdEspera()
}
function vdEspera() { VD.espera = true; throw VL_PAUSA }
function vdPregunta(inf, cx, cz) {
  try { return inf.getChunkInfo(cx, cz) } catch (e) { var t = String(e).split('\n')[0]; VD.rotos = VD.rotos || {}; if (!VD.rotos[t]) { VD.rotos[t] = 1; console.error('[Apocalypse] valle: un edificio de la ciudad está roto y Lost Cities no puede usarlo. ' + t) } return null }
}
function vdZonaDe(lv) { try { var pv = vdPerfil(lv), S = Number(pv.getWorldStyle().getMultiSettings().areasize()); return S > 0 && S < 33 ? { S: S, pv: pv, pr: pv.getProfile(), dim: pv.getType(), ya: {} } : null } catch (e) { return null } }
// la grilla mira el agua cada 32 bloques: acá, que de verdad la haya en el punto y a 12 bloques para los cuatro lados: ahí van las barreras y la caja
function vdHayRio(lv, x, z) { var m = VD.mira || vdMira(lv); return [[0, 0], [12, 0], [-12, 0], [0, 12], [0, -12]].every(e => m.agua(Math.round(x + e[0]), Math.round(z + e[1]))) }
// a 32 bloques de un punto no hay ciudad, autopista ni puente de avenida de Lost Cities. Ese puente cruza el agua en línea recta entre dos ciudades, por una avenida (una cada 8 chunks), con hasta 12 chunks de largo (plannedPrimaryBridgeMaxLength del perfil)
function vdDespejado(lv, inf, x, z) {
  if (!inf) return true
  var av = global.ciudadAvenidas ? global.ciudadAvenidas(lv) : null, x1 = Math.floor((x + 32) / 16), z1 = Math.floor((z + 32) / 16), a, b, c, ciu = (cx, cz) => { var q = vdInfo(inf, cx, cz); return q != null && q.isCity() }
  for (a = Math.floor((x - 32) / 16); a <= x1; a++) for (b = Math.floor((z - 32) / 16); b <= z1; b++) { c = vdInfo(inf, a, b); if (c == null || c.isCity() || c.getMaxHighwayLevel() >= 0) return false }
  var punta = (cx, cz, dx, dz) => { for (var i = 1; i <= 12; i++) if (ciu(cx + dx * i, cz + dz * i)) return i; return 99 }, une = (cx, cz, dx, dz) => punta(cx, cz, dx, dz) + punta(cx, cz, -dx, -dz) <= 13
  if (av) { for (a = Math.floor((x - 32) / 16); a <= x1; a++) if ((a - av[0]) % 8 == 0 && une(a, Math.floor(z / 16), 0, 1)) return false; for (b = Math.floor((z - 32) / 16); b <= z1; b++) if ((b - av[1]) % 8 == 0 && une(Math.floor(x / 16), b, 1, 0)) return false }
  return true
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
  var fuera = [], l = global.ciudadManzanas(cr).map(m => () => { if (!pon(m, (x, z) => seco(x, z) && vdLibre(lv, inf, x, z)) && m.unica) fuera.push(m) })
  // las casas sueltas: su posición en el plano es una idea, el terreno manda. Si ahí hay agua, barranco u otra ciudad, se busca alrededor, hasta 'busca' chunks, sin pegarse a otra casa
  if (global.ciudadSueltas) global.ciudadSueltas(cr).forEach(m => {
    var o = null, i = 0
    l.push(() => {
      if (!o) o = vlAnillos(m.busca || 7)
      for (var n = 0; n < 4 && i < o.length; n++, i++) {
        var q = { id: m.id, uso: m.uso, ruina: m.ruina, w: m.w, d: m.d, cx: m.cx + o[i][0], cz: m.cz + o[i][1] }
        if (q.cx - cr[0] < -8 && q.cx + q.w - cr[0] > -10 && Math.abs(q.cz - cr[1]) < 21) continue      // por ahí sale la vía (vdVia)
        if (k.m.some(e => e[3] == 'suelta' && Math.abs(e[1] - q.cx) < 5 && Math.abs(e[2] - q.cz) < 5)) continue
        if (sirveCampo(q.cx * 16 + q.w * 8, q.cz * 16 + q.d * 8, q.w * 8) && pon(q, (x, z) => vdCampo(lv, inf, x, z) && (!m.sotano || vdSinTren(vdInfo(inf, x, z))))) return true
      }
      if (i >= o.length && m.unica) fuera.push(m); return i >= o.length
    })
  })
  l.push(() => { vdUnicas(lv, inf, k, fuera) })
  if (global.ciudadCalles) global.ciudadCalles(cr).forEach(c => { k.s.push([String(c.nombre), c.eje == 'x' ? 1 : 0, Number(c.en), c.ancha ? 1 : 0]) })
  return l
}
// Los edificios que hay una sola vez en Larkin no pueden faltar porque su lote cayó en agua o en una autopista: ocupan el de una casa común, que ya está reservado. Primero las repetidas, de las últimas a las primeras.
// En el campo no se tocan las dos primeras casas sueltas: ahí vive gente de la historia (personas_smoke.js)
function vdUnicas(lv, inf, k, fuera) {
  fuera.forEach(m => { vlUna(() => {
    if (vdMulti(lv, m.id) == null) return
    var n = {}, i, q, mejor = null, campo = m.uso == 'suelta', libres = k.m.filter(e => e[3] == 'suelta').slice(2)
    k.m.forEach(e => { n[e[0]] = (n[e[0]] || 0) + 1 })
    for (i = k.m.length - 1; i >= 0; i--) {
      q = k.m[i]; if (q[0].indexOf('apocalypse:pueblo_') != 0 || q[5] < m.w || q[6] < m.d || (campo ? libres.indexOf(q) < 0 : (q[3] != 'casas' && q[3] != 'ralo') || q[5] != m.w || q[6] != m.d)) continue
      if (m.sotano && ![0, 1, 2, 3].every(j => vdSinTren(vdInfo(inf, q[1] + j % 2, q[2] + (j >> 1))))) continue
      if (!mejor || n[q[0]] > n[mejor[0]]) mejor = q
    }
    if (mejor) { mejor[0] = m.id; mejor[3] = m.uso; mejor[4] = m.ruina; mejor[5] = m.w; mejor[6] = m.d }
  }) })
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
var VD_INICIO_EN_LARKIN = true                                   // el mundo nuevo empieza en la plaza de Larkin. Si no hay plaza, empieza donde elija el juego (inicio_seguro.js corrige el punto en los dos casos)
// Lost Cities lee una sola altura por cada grupo de 3 x 3 chunks (heightSampleSize = 3), la del chunk del medio, y si está fuera de 50 a 150 todo el grupo deja de ser ciudad: la boca de una cueva se lleva dos manzanas.
function vdMuestra(n) { return (n < 0 ? Math.ceil(n / 3) : Math.floor(n / 3)) * 3 + (n < 0 ? -1 : 1) }
function vdHondo(t, cx, cz) { var h = t.fondo(vdMuestra(cx) * 16 + 8, vdMuestra(cz) * 16 + 8); return h < 50 || h > 150 }
// Por dónde pasan las autopistas de Lost Cities, que unen las ciudades naturales: sale de la semilla y no de dónde esté Larkin. Un lote con una autopista encima se pierde, y si era el de la plaza, el pueblo queda sin ella.
function vdAutopista(lv) { var pl; try { pl = vdPerfil(lv).getHighwayPlanningService() } catch (e) { pl = null } return pl ? (cx, cz) => !!pl.getHighwayInfo(cx, cz).hasHighway() : () => false }
// De los mejores sitios, el cruce donde caben más manzanas en seco. Si no entra la mayor parte del plano no se funda: un pueblo sin centro es peor que buscarlo después.
function vdElige(lv, t, lejos, r, cuantos) {
  var av = global.ciudadAvenidas(lv), me = null, mv = 0, can = [], pasa = vdAutopista(lv)
  var cuenta = (c, sirve) => {
    var n = 0, hay = {}, l = global.ciudadManzanas(c); l.forEach(m => {
      var w = Number(m.w || 3), d = Number(m.d || 3), i; for (i = 0; i < w * d; i++) if (!sirve(m.cx + i % w, m.cz + Math.floor(i / w))) return
      if (t.alto(m.cx * 16 + w * 8, m.cz * 16 + d * 8) <= VL_MAR) return
      n++; hay[m.uso] = 1
    })
    n /= l.length; l.forEach(m => { if ((m.uso == 'plaza' || m.uso == 'parada') && !hay[m.uso]) n = 0 })   // la historia empieza en la parada y pasa por la plaza: sin una de las dos, otro cruce
    return n < 0.7 ? 0 : n + (hay.comisaria ? 0.06 : 0) + (hay.tienda ? 0.04 : 0) + (hay.via ? 0.02 : 0)
  }
  vlSitios((x, z) => t.agua(x, z) ? VL_MAR : t.casi(x, z), lejos, r || 288, cuantos || 24).forEach((p, i) => { var c = [0, 1].map(j => Math.round((p[j] / 16 - Number(av[j])) / 8) * 8 + Number(av[j])), n = cuenta(c, t.seco); if (n) can.push([n, i, c]) })
  // con las autopistas y las alturas de Lost Cities la cuenta solo puede bajar: se miran de mayor a menor y se deja de mirar cuando ninguno puede ganar
  can.sort((a, b) => b[0] - a[0] || a[1] - b[1]).forEach(q => { if (q[0] <= mv) return; var n = cuenta(q[2], (cx, cz) => t.seco(cx, cz) && !pasa(cx, cz) && !vdHondo(t, cx, cz)); if (n > mv) { mv = n; me = q[2] } })
  return me
}
// cerca del 0, 0; si ahí es todo mar, más lejos. Un círculo entero de 288 sin agua no existe en 4 de cada 100 mundos: por último se miran muchos sitios con uno más chico, y la cuenta de manzanas decide igual
function vdSitio(lv, t) { return vdElige(lv, t, 640) || vdElige(lv, t, 1536) || vdElige(lv, t, 640, 192, 200) || vdElige(lv, t, 1536, 192, 200) }
// en el registro, separado: cuántas manzanas del centro entraron y cuántas casas sueltas. Sin manzanas, es un error
function vdCuenta(k, cuando) {
  var s = k.m.filter(m => m[3] == 'suelta').length, n = k.m.length - s, t = global.CIUDAD.length; k.n = [n, t, s]
  var a = '[Apocalypse] Larkin ' + cuando + ': ' + n + ' de ' + t + ' manzanas y ' + s + ' casas sueltas'
  var falta = ['plaza', 'parada'].filter(u => global.CIUDAD.some(m => m.uso == u) && !k.m.some(m => m[3] == u)); if (k.f && falta.length) console.error(a + '. La historia necesita: ' + falta.join(', '))
  else if (n >= t / 2) console.info(a); else if (k.f) console.error(a + '. Falta la mayor parte del pueblo'); else console.warn(a)   // en un mundo ya empezado es normal que entren pocas
}
function vdNace(lv) {
  VD.antes = null; VD.g = null; VD.usados = {}; VD.calma = null; VD.nivel = null; VD.vias = null; VD.mundo = lv; VD.naciendo = true          // todavía no hay chunks: preguntar por uno lo crearía
  if (!global.CIUDAD || String(lv.dimension) != 'minecraft:overworld') return null
  VD_Mundo.initializeNewWorld(lv)                                 // Lost Cities lo hace en este mismo evento, pero después: sin esto elegiría el trazado de calles de los mundos viejos
  var t0 = vdNanos(), inf = VD_LC.lostCitiesImp.getLostInfo(lv); if (!inf) return null
  var t = vdMira(lv), k = { c: null, m: [], s: [] }, me = vdSitio(lv, t)
  if (!me) { console.warn('[Apocalypse] Larkin: no hay tierra seca y pareja cerca del centro; el valle la busca después'); return null }
  k.c = me; k.f = 1; try { vdNiveles(lv, k) } catch (e) { console.error('[Apocalypse] Larkin: no se pudieron emparejar los niveles. ' + e) }
  vdAplica(lv, [], k)
  vdPiezas(lv, inf, k.c, k, (a, b, r) => vdLote(t, a, b, r), t.seco).forEach(f => { while (f() === false); })
  vdCuenta(k, 'al nacer el mundo')
  if (!k.m.length) return null
  VD.antes = { haven: [k.c[0] * 16 + 8, k.c[1] * 16 + 8], k: k }; vdAplica(lv, []); vdSinMeteoro(lv, k); vdSinTorres(lv, k); vdSinEvitadas(lv, k); VD.nace = Math.round((vdNanos() - t0) / 1e6)
  console.info('[Apocalypse] Larkin reservada al nacer el mundo: ' + k.m.length + ' piezas, ' + VD.nace + ' ms, cruce en ' + VD.antes.haven.join(','))
  var pl = k.m.filter(m => m[3] == 'plaza')[0]; return VD_INICIO_EN_LARKIN && pl ? [pl[1] * 16 + 8, 90, pl[2] * 16 + 44] : null
}
global.valleNace = lv => vdNace(lv)
// Lost Cities sortea el tamaño de cada ciudad y casi ninguna alcanza para el plano entero. Larkin es fija, del radio que pide el plano (global.CIUDAD_RADIO), con centro en el cruce de este mundo.
// Va por el mismo registro que los archivos de predefinedcities; como el cruce depende de la semilla, no puede ser un archivo. Dura lo que dura el servidor: se repone cada vez que abre.
// La lista de edificios también vive en el registro, y esta función la devuelve para llenarla: cuando el mundo abre, Lost Cities borra sus ciudades y las arma otra vez desde ahí. Lo que no esté en el registro se pierde.
function vdFunda(lv, nombre, cx, cz, radio, estilo, calles) {      // calles: chunks [x, z] desde el centro que quedan sin edificio
  var clave = VD_CR.PREDEFINEDCITIES_REGISTRY_KEY, reg = lv.registryAccess().registryOrThrow(clave), id = new VD_RL(nombre)
  if (!reg.containsKey(id)) {
    try { VD_Reg.CITYSTYLES.getOrThrow(lv, estilo) } catch (e) { estilo = 'lcmt:citystyle_standard' }
    reg.unfreeze(); try { reg.register(VD_RK.create(clave, id), new VD_Ciudad('minecraft:overworld', cx, cz, radio, estilo, VD_Opt.of(new VD_Lista()), calles ? VD_Opt.of(new VD_Lista()) : VD_Opt.empty()), reg.registryLifecycle()) } finally { reg.freeze() }
  }
  if (calles) { var ca = reg.get(id).getPredefinedStreets(); ca.clear(); calles.forEach(q => { ca.add(new VD_Calle(q[0] | 0, q[1] | 0)) }) }
  return reg.get(id).getPredefinedBuildings()
}
function vdFijosLarkin(k) { return k.m.map(m => [m[0], m[1], m[2], true]) }
function vdCampo(lv, inf, cx, cz) {                              // para las casas sueltas: al revés que vdLibre, fuera de la ciudad
  var c = vdInfo(inf, cx, cz); if (c == null || c.isCity() || c.getMaxHighwayLevel() >= 0 || VD.usados[cx + ',' + cz]) return false
  return vdSinGenerar(lv, cx, cz)
}
function vdSinGenerar(lv, cx, cz) {
  if (VD.naciendo) return true; var c = cx + ',' + cz, k, r; if (VL_U && VD.nuevo[c] !== undefined) return VD.nuevo[c]
  k = lv.getChunkSource().getChunk(cx, cz, VD_Est.EMPTY, true); r = k == null || !k.getStatus().isOrAfter(VD_Est.STRUCTURE_STARTS); if (VL_U) { VD.nuevo[c] = r; vdRespira() } return r
}
// ¿la pieza cae en una manzana sin cortar calles? Una de más de 3 chunks une dos manzanas y tapa la calle chica del medio, nunca una avenida
// orilla: el puerto se acomoda al río, que no sigue la grilla; en ese eje puede tapar una calle chica, nunca una avenida
function vdManzana(ca, x, z, w, d, orilla) {
  if (orilla) { var g = orilla == 'e' || orilla == 'o', p, q, li; for (p = 0; p < (g ? d : w); p++) { li = false; for (q = 0; q < (g ? w : d); q++) { var y = String(ca.getRoadType(g ? x + q : x + p, g ? z + p : z + q)); if (y == 'PRIMARY') return false; if (y == 'NONE') li = true } if (!li && p != 3) return false } return true }
  var i, j, t; for (i = 0; i < w; i++) for (j = 0; j < d; j++) { t = String(ca.getRoadType(x + i, z + j)); if (t != 'NONE' && (t == 'PRIMARY' || !((w > 3 && i == 3) || (d > 3 && j == 3)))) return false }
  return true
}
// los chunks que pisa una ruta: se marcan antes de elegir el sitio de los lugares
function vdPasan(C) {
  C.luego([C.partes(VD.r.caminos.length, 1, i => { vrMuestras(VD.r.caminos[i].p, 8).forEach(q => { for (var a = -4; a <= 4; a += 8) for (var b = -4; b <= 4; b += 8) { var k = Math.floor((q[0] + a) / 16) + ',' + Math.floor((q[1] + b) / 16); if (!VD.usados[k]) VD.usados[k] = 2 } }) })])   // 2: solo la ruta; 1: una pieza o una calle
}
// Dentro de una ciudad la ruta va por las calles, pero donde no llegan cruza manzanas, y ahí Lost Cities puede levantar un edificio. Esos chunks se piden como calle (PredefinedStreet), menos donde ya hay una pieza nuestra. VD.r.paso: [[cx, cz]]
function vdPaso(C, lv, inf, g) {
  VD.r.paso = VD.r.paso || []; if (!inf || !g.calle) return
  var ya = {}, l = [], antes = VD.r.paso.length, pieza = vdPiezasPuestas(lv), calle = g.calle, es = {}, um = Number(vdPerfil(lv).getProfile().CITY_THRESHOLD)
  C.luego([C.partes(VD.r.caminos.length, 1, i => { vrMuestras(VD.r.caminos[i].p, 4).forEach(q => { for (var a = -4; a <= 4; a += 4) for (var b = -4; b <= 4; b += 4) { var x = Math.floor((q[0] + a) / 16), z = Math.floor((q[1] + b) / 16), k = x + ',' + z; if (ya[k]) continue; ya[k] = 1; if (!pieza[k] && !calle(x, z)) l.push([x, z]) } }) }),
    () => { C.luego([C.partes(l.length, 1, i => { var c = vdInfo(inf, l[i][0], l[i][1]), k = l[i].join(); if (c == null || !(c.isCity() || vdEnFija(l[i][0], l[i][1], um) || vdJuntoAFina(l[i][0], l[i][1]))) return; VD.r.paso.push(l[i]); es[k] = 1; VD.usados[k] = 1; g.usadas = g.usadas || {}; g.usadas[k] = 1 })]) },
    () => { g.calle = (x, z) => calle(x, z) || (es[x + ',' + z] ? 1 : 0); if (VD.r.paso.length > antes) console.info('[Apocalypse] valley roads: ' + (VD.r.paso.length - antes) + ' town chunks kept as street') }])
}
// Lo que va a ser ciudad y Lost Cities todavía no sabe: una ciudad chica recién elegida (VD.r.fijas), con la misma cuenta que hace él y un poco de margen, porque en el borde se suma con las vecinas; y los chunks al este y al sur de una pieza fija de un solo chunk de ancho (vdTrozos)
function vdEnFija(x, z, um) { return (VD.r.fijas || []).some(q => { var d = vlDist([x, z], [q[1], q[2]]) * 16, b, m; if (d >= q[3]) return false; b = String(VD.mira.bioma(x * 16 + 8, z * 16 + 8)); m = /ocean/.test(b) ? 0.1 : /river/.test(b) ? 0.3 : 1; return m == 1 || (q[3] - d) / q[3] * m > um * 0.5 }) }
function vdJuntoAFina(x, z) {
  var k = VD.antes ? VD.antes.k : VD.r.larkin, n, l = k ? k.m.map(m => [m[1], m[2], m[5], m[6]]) : []; for (n in (VD.r.zonas || {})) if (n != 'campo') VD.r.zonas[n].m.forEach(q => { l.push([q[1], q[2], VZ_PIEZAS[q[0]][2], VZ_PIEZAS[q[0]][3]]) })
  return l.some(m => (m[2] == 1 || m[3] == 1) && x - m[0] >= 0 && x - m[0] < 2 && z - m[1] >= 0 && z - m[1] < 2)
}
function vdPasoCalles(x, z) { return ((VD.r && VD.r.paso) || []).map(q => [q[0] - x, q[1] - z]) }
// los chunks que ocupa cada edificio fijo ya elegido
function vdPiezasPuestas(lv) {
  var o = {}, k = VD.antes ? VD.antes.k : VD.r.larkin, n, pon = (x, z, w, d) => { for (var a = 0; a < w; a++) for (var b = 0; b < d; b++) o[(x + a) + ',' + (z + b)] = 1 }, una = q => { var m = vdMulti(lv, String(q[0])); if (m != null) pon(q[1], q[2], Number(m.getDimX()), Number(m.getDimZ())) }
  if (k) k.m.forEach(m => { pon(m[1], m[2], m[5], m[6]) })
  VD.r.lugares.forEach(l => { if (l.f && !l.p) (l.fs || [l.f]).forEach(una) })
  for (n in (VD.r.zonas || {})) VD.r.zonas[n].m.forEach(q => { una(['apocalypse:' + VZ_PIEZAS[q[0]][0], q[1], q[2]]) })
  return o
}
function vdReserva(lv, inf, l) {
  VD.usados = VD.usados || {}
  var id = VALLE_REF.edificios[l.q], m = id && inf ? vdMulti(lv, id) : null, w, d
  if (m == null || l.real || l.p) return
  w = m.getDimX(); d = m.getDimZ()
  // la mina va en el campo: si cerca es todo ciudad o agua, se busca hasta 720 bloques. La grilla descarta sin costo; solo se le pregunta a Lost Cities por lo que queda
  if (l.q == 'mine') { vdBusca(l, 45, (x, z) => !vdCelda('ciudad', x, z) && !vdCelda('agua', x, z) && vdAfuera(lv, inf, x, z, 2, 2, true) && [[id, x, z]], 2, 2); return }
  if (l.q == 'airfield') { vdAerodromo(lv, inf, l); return }
  // primero dentro de una manzana; si no hay lugar cerca, una pieza chica entra donde haya ciudad libre
  var ca = vdPerfil(lv).getStreetPlanner(), cabe = (x, z, p, q) => { for (var i = 0; i < p; i++) for (var j = 0; j < q; j++) if (!vdLibre(lv, inf, x + i, z + j)) return false; return true }
  if (l.q == 'harbor') { vdPuerto(lv, inf, ca, l, cabe); return }
  // la acería prefiere un sitio donde también entre la estación de tren, cruzando la calle; si no hay, va sola
  if (l.q == 'mill' && ca && vdBusca(l, 8, (x, z) => { if (!vdManzana(ca, x, z, w, d) || !cabe(x, z, w, d)) return false; var e = vdEstacion(lv, ca, x, z, d, cabe); return e && [[id, x, z], e] }, w, d)) { vdOcupa(l.fs[1], 3, 3); vdMuseo(lv, ca, l, w, d, cabe); return }
  if (ca && vdBusca(l, 8, (x, z) => vdManzana(ca, x, z, w, d) && cabe(x, z, w, d) && [[id, x, z]], w, d)) { if (l.q == 'mill') vdMuseo(lv, ca, l, w, d, cabe); return }
  if (w <= 3 && d <= 3 && vdBusca(l, 5, (x, z) => cabe(x, z, w, d) && [[id, x, z]], w, d)) return     // si tampoco entra, sigue como las grandes
  if (ca && vdCiudadChica(lv, ca, l, id, w, d) && l.q == 'mill') {   // en la ciudad recién fundada alcanza con que sea tierra sin generar
    var seco = (x, z, p, q) => { for (var i = 0; i < p; i++) for (var j = 0; j < q; j++) if (VD.usados[(x + i) + ',' + (z + j)] || vdMoja(x + i, z + j) || !vdSinGenerar(lv, x + i, z + j)) return false; return true }
    var e = vlUna(() => vdEstacion(lv, ca, l.f[1], l.f[2], d, seco)); if (e) { l.fs = [l.f, e]; vdOcupa(e, 3, 3) }
    vdMuseo(lv, ca, l, w, d, seco)
  }
  // tampoco hubo sitio para fundar una: una manzana libre un poco más lejos. En la sierra pasaba con la prisión
  if (ca && vlUna(() => !l.f) && vdBusca(l, 16, (x, z) => vdManzana(ca, x, z, w, d) && cabe(x, z, w, d) && [[id, x, z]], w, d, 9) && l.q == 'mill') vdMuseo(lv, ca, l, w, d, cabe)
  if (w <= 3 && d <= 3 && !l.f) vdBusca(l, 24, (x, z) => cabe(x, z, w, d) && [[id, x, z]], w, d, 6)
}
function vdPuerto(lv, inf, ca, l, cabe) {
  if (!vdLados(lv, (n, p, q, k) => vdBusca(l, 10, (x, z) => (!ca || vdManzana(ca, x, z, p, q, k)) && vdOrilla(x, z, p, q, k) && cabe(x, z, p, q) && vdParejo(inf, x, z, p, q, 0, true) && [[n, x, z]], p, q)) && ca) [0, 9, 17, 25].some(r => vdLados(lv, (n, p, q, k) => vdCiudadChica(lv, ca, l, n, p, q, k, r)))   // de a anillos: el lado que tenga la orilla más cerca
}
function vdLados(lv, f) { return ['s', 'e', 'n', 'o'].some(k => { var g = k == 'e' || k == 'o', p = g ? 3 : 7, q = g ? 7 : 3, n = 'apocalypse:puerto_' + k; return vdMulti(lv, n) != null && f(n, p, q, k) }) }
// A 33 chunks el puerto se quedaba sin sitio en 15 de 98 mundos simulados. Entonces sigue hasta 65, y si ni así hay una orilla baja, acepta una más alta. Un anillo por paso: todo junto trabaría el juego
function vdPuertoLejos(lv, l) {
  var ca = vdPerfil(lv).getStreetPlanner(), o = []; if (!ca) return o
  ;[[74, [33, 41, 49, 57]], [86, [0, 9, 17, 25, 33, 41, 49, 57]]].forEach(e => { e[1].forEach(r => { o.push(() => { if (!l.f) vdLados(lv, (n, p, q, k) => vdCiudadChica(lv, ca, l, n, p, q, k, r, e[0])) }) }) })
  return o
}
// El río del puerto. Lost Cities hace dos cosas que lo estropean: cuenta como ciudad el cauce que no baja de 50, y levanta el terreno pegado a cada pieza, que en el agua deja un terraplén de cuatro o cinco bloques.
// Contra lo primero va la altura que lee Lost Cities, chunk por chunk (vdNivelRio); contra lo segundo, el fondo de antes en los chunks de agua vecinos, que vrCauce vuelve a poner al acercarse alguien.
var VD_RIO = 12                                                  // chunks alrededor del puerto: hasta ahí llega su ciudad chica
function vdLado(q) { var m = q[0].split('_'), k = m[m.length - 1]; return /barcaza|cutler_/.test(q[0]) ? [2, 2, k] : k == 'e' || k == 'o' ? [3, 7, k] : [7, 3, k] }
function vdRio(l) {
  var x0 = Math.floor(l.x / 16) - VD_RIO, z0 = Math.floor(l.z / 16) - VD_RIO, n = 2 * VD_RIO + 1, f = [], i, j, b, ya = {}, c = [], ps = l.fs || [l.f]
  for (j = 0; j < n; j++) { b = 0; for (i = 0; i < n; i++) if (vdMoja(x0 + i, z0 + j)) b += Math.pow(2, i); f.push(b) }
  ps.forEach(q => { var m = vdLado(q); for (i = 0; i < m[0]; i++) for (j = 0; j < m[1]; j++) ya[(q[1] + i) + ',' + (q[2] + j)] = 1 })
  ps.forEach(q => { var m = vdLado(q); for (i = -1; i <= m[0]; i++) for (j = -1; j <= m[1]; j++) { var x = q[1] + i, z = q[2] + j, k = x + ',' + z; if (ya[k] || !vdMoja(x, z)) continue; ya[k] = 1; c.push([x, z, []]) } })
  VD.r.rio = { x: x0, z: z0, f: f, c: c, p: ps.map(q => { var m = vdLado(q); return [q[1], q[2], m[0], m[1]] }) }
}
function vdRioHondo(n) { var q = VD.r.rio.c[Math.floor(n / 16)], a = n % 16; q[2].push(VD.mira.fondo(q[0] * 16 + (a % 4) * 4 + 2, q[1] * 16 + Math.floor(a / 4) * 4 + 2) - 1) }   // la capa de arriba del fondo
function vdNivelRio(lv) {
  var o = [], r = VD.r && VD.r.rio, dim, i, j; if (!r) return o; dim = vdPerfil(lv).getType(); VD.nivelP = vdPerfil(lv)
  r.f.forEach((b, j) => { for (i = 0; i < r.f.length; i++) if (Math.floor(b / Math.pow(2, i)) % 2) o.push([new VD_CC(dim, r.x + i, r.z + j), 40]) })
  r.p.forEach(q => { for (i = 0; i < q[2]; i++) for (j = 0; j < q[3]; j++) o.push([new VD_CC(dim, q[0] + i, q[1] + j), 71]) })   // las piezas al final: mandan
  return o
}
// La isla de barcazas (2 x 2, casi todo agua) para el viaje del acto 4. La letra es el lado de los tablones, que quedan a 6 bloques del borde de la pieza y de 8 a 16 de la orilla.
// Se llega en bote desde el puerto, a entre 80 y 250 bloques. Si no hay un sitio así no se pone, y la misión lo sabe porque no está en fs
function vdIslaSitios(lv, l, fin) {                             // devuelve una tarea que se repite hasta terminar, y le da a fin la lista: [distancia, x, z, lado], del más cercano al más lejano. Rápido y grueso: chunk por chunk, con el clima del mundo
  var ids = {}, hay = 0, m = vdLado(l.f), k = m[2], w = m[0], d = m[1], q = [], ya = {}, n = 0, i, o = []
  ;['e', 's', 'o', 'n'].forEach(s => { if (vdMulti(lv, 'apocalypse:barcaza_isla_' + s) != null) { ids[s] = 1; hay++ } }); if (!hay) return () => { fin(o) }
  var pon = (x, z, de) => { var c = x + ',' + z; if (ya[c] === undefined) { ya[c] = vlDist([x * 16 + 8, z * 16 + 8], [l.x, l.z]) < 290 && vdMoja(x, z) ? [x, z, de] : 0; if (ya[c]) q.push(ya[c]) } }
  var va = 0, borde = k == 'e' || k == 'o' ? d : w
  return () => {                                                 // cada mirada nueva puede cortar la tarea: lo andado queda en va, n, q y ya, y no se repite
    var t = vdNanos(), i
    for (; va < borde; va++) pon(k == 'e' ? l.f[1] + w : k == 'o' ? l.f[1] - 1 : l.f[1] + va, k == 's' ? l.f[2] + d : k == 'n' ? l.f[2] - 1 : l.f[2] + va, null)
    while (n < q.length) { i = q[n]; pon(i[0] + 1, i[1], i); pon(i[0] - 1, i[1], i); pon(i[0], i[1] + 1, i); pon(i[0], i[1] - 1, i); n++; if (vdNanos() - t > 4e6) return false }
    vdIslaElige(l, q, ya, ids, o); fin(o); return true
  }
}
function vdIslaElige(l, q, ya, ids, o) {
  var es = (x, z) => !!ya[x + ',' + z]
  q.forEach(c => {
    var x = c[0], z = c[1], di = vlDist([x * 16 + 16, z * 16 + 16], [l.x, l.z]), a, b; if (di < 80 || di > 250 || !es(x + 1, z) || !es(x, z + 1) || !es(x + 1, z + 1)) return
    for (a = 0; a < 2; a++) for (b = 0; b < 2; b++) if (VD.usados[(x + a) + ',' + (z + b)]) return
    var lados = { e: es(x + 2, z) && es(x + 2, z + 1), o: es(x - 1, z) && es(x - 1, z + 1), s: es(x, z + 2) && es(x + 1, z + 2), n: es(x, z - 1) && es(x + 1, z - 1) }
    ;['e', 's', 'o', 'n'].forEach(s => { if (ids[s] && ['e', 's', 'o', 'n'].every(t => t == s || lados[t])) o.push([di, x, z, s, c]) })   // los otros tres lados, agua abierta
  })
  o.sort((a, b) => a[0] - b[0] || a[1] - b[1] || a[2] - b[2])
}
// Un sitio visto con la altura verdadera, que cuesta más de 1 ms por punto: por eso se mira uno por paso y se corta en la primera falla
function vdIslaPrueba(lv, inf, l, q) {
  var x = q[1], z = q[2], s = q[3], F = VD.mira.fondo, a, b, t, i, y, r, o, X = x * 16, Z = z * 16
  for (a = 0; a < 2; a++) for (b = 0; b < 2; b++) { o = vdInfo(inf, x + a, z + b); if (o == null || o.getMaxHighwayLevel() >= 0 || !vdSinGenerar(lv, x + a, z + b)) return false }
  // de la marca a la orilla, en línea recta: la marca puede estar a 11 o a 20 de la esquina según el giro
  for (t = 11; t <= 20; t += 9) { r = 0; for (i = 4; i <= 16 && !r; i += 2) { y = F(s == 'e' ? X + 25 + i : s == 'o' ? X + 6 - i : X + t, s == 's' ? Z + 25 + i : s == 'n' ? Z + 6 - i : Z + t); if (y >= 63) r = i } if (r < 8) return false }
  for (a = 0; a < 4; a++) for (b = 0; b < 4; b++) if (F(X + 2 + a * 9, Z + 2 + b * 9) > 61) return false                       // la isla entera en el agua
  for (o = q[4]; o; o = o[2]) if (F(o[0] * 16 + 8, o[1] * 16 + 8) > 62) return false                                          // y el camino en bote hasta el puerto
  l.fs = (l.fs || [l.f]).concat([['apocalypse:barcaza_isla_' + s, x, z]]); vdOcupa([0, x, z], 2, 2); VD.enBote = {}; for (o = q[4]; o; o = o[2]) VD.enBote[o[0] + ',' + o[1]] = 1; return true
}
function vdAgua(C, lv, inf, l) {
  var q = [], i = 0
  VD.enBote = {}; C.luego([vdIslaSitios(lv, l, o => { q = o }), () => { if (i >= q.length) return true; var r = vdIslaPrueba(lv, inf, l, q[i]); i++; return r }, vdChalet(lv, inf, l), vdFlotante(lv, inf, l), () => { vdRio(l); C.luego([C.partes(VD.r.rio.c.length * 16, 2, vdRioHondo)]) }])
}
// El chalet del lago (2 x 2) va sobre la orilla, cerca del puerto, que es donde el río ya se cuida (vdRio). La letra es el lado del agua: 15 bloques de tierra a la altura de la calle, 9 de barranca y 8 de agua con su muelle
function vdChalet(lv, inf, l) {
  var o = [], bx = Math.floor(l.x / 16), bz = Math.floor(l.z / 16), n = 0, F = VD.mira.fondo, D = { s: [0, 1], n: [0, -1], e: [1, 0], o: [-1, 0] }, listo = false, fila = -14
  return () => {
    if (!listo) {                                                   // primero lo barato, chunk por chunk
      var p = [], a = fila                                          // una fila por vez: si la tarea se corta, repite solo esa
      for (var b = -14; b <= 14; b++) ['s', 'e', 'n', 'o'].forEach(k => {
        var x = bx + a, z = bz + b, v = D[k], i, q, h, t; if (Math.max(Math.abs(a), Math.abs(b)) < 4 || Math.abs(x) > 290 || Math.abs(z) > 190) return
        for (i = 0; i < 2; i++) for (t = -1; t < 3; t++) {          // t: -1 la fila de tierra, 0 la de la orilla, 1 y 2 el agua de enfrente
          q = v[0] ? [x + (v[0] > 0 ? 1 : 0) + v[0] * t, z + i] : [x + i, z + (v[1] > 0 ? 1 : 0) + v[1] * t]
          if (t > 0) { if (!vdMoja(q[0], q[1])) return; continue }
          if (VD.usados[q[0] + ',' + q[1]] || (VD.g.calle && vdCelda('ciudad', q[0], q[1]) && VD.g.calle(q[0], q[1]))) return
          if (t < 0) { h = VD.mira.crudo(q[0] * 16 + 8, q[1] * 16 + 8); if (vdMoja(q[0], q[1]) || h < 62 || h > 80) return }
        }
        p.push([a * a + b * b, x, z, k])
      })
      o = o.concat(p); if (++fila <= 14) return false
      o.sort((a, b) => a[0] - b[0] || a[1] - b[1] || a[2] - b[2]); listo = true; return false
    }
    if (n >= o.length || vdMulti(lv, 'apocalypse:cutler_chalet_s') == null) return true
    var q = o[n], x = q[1], z = q[2], k = q[3], en = (d, w) => k == 's' ? F(x * 16 + w, z * 16 + 31 - d) : k == 'n' ? F(x * 16 + w, z * 16 + d) : k == 'e' ? F(x * 16 + 31 - d, z * 16 + w) : F(x * 16 + d, z * 16 + w), i, c      // d: a cuántos bloques del borde del agua
    if (![7, 24].every(w => en(1, w) <= 62 && en(20, w) >= 62) || !vlLejos(VD.r.caminos, x * 16 + 16, z * 16 + 16, 20)) { n++; return false }      // la línea de agua del mundo cae adentro de la pieza
    for (i = 0; i < 4; i++) { c = vdInfo(inf, x + i % 2, z + (i >> 1)); if (c == null || !vdSinTren(c) || !vdSinGenerar(lv, x + i % 2, z + (i >> 1))) { n++; return false } }
    vdSumaAgua(l, ['apocalypse:cutler_chalet_' + k, x, z]); return true
  }
}
function vdSumaAgua(l, f) { l.fs = (l.fs || [l.f]).concat([f]); vdOcupa(f, 2, 2); var i, n; for (i = 0; i < 4; i++) { n = vlIndice(VD.g, (f[1] + i % 2) * 16 + 8, (f[2] + (i >> 1)) * 16 + 8); if (!VD.g.agua[n]) VD.g.casa[n] = true } }
// La casa flotante (2 x 2, toda en el agua), después de la isla de barcazas: lejos de ella y fuera del camino en bote que lleva hasta ahí. Mira hacia el lado con más agua
function vdFlotante(lv, inf, l) {
  var o = [], listo = false, fila = -16, n = 0, F = VD.mira.fondo, D = { s: [[0, 2], [1, 2], [0, 3]], e: [[2, 0], [2, 1], [3, 0]], n: [[0, -1], [1, -1], [0, -2]], o: [[-1, 0], [-1, 1], [-2, 0]] }
  return () => {
    if (!listo) {
      var a = fila, p = [], bx = Math.floor(l.x / 16), bz = Math.floor(l.z / 16), isla = (l.fs || []).filter(f => /barcaza_isla/.test(String(f[0])))[0]
      for (var b = -16; b <= 16; b++) {
        var x = bx + a, z = bz + b, i, t, w, m = -1, k = 's', bien = Math.max(Math.abs(a), Math.abs(b)) >= 4 && Math.abs(x) < 290 && Math.abs(z) < 190 && !(isla && Math.max(Math.abs(isla[1] - x), Math.abs(isla[2] - z)) < 4)
        for (i = 0; i < 4 && bien; i++) { t = (x + i % 2) + ',' + (z + (i >> 1)); if (VD.usados[t] || VD.enBote[t] || !vdMoja(x + i % 2, z + (i >> 1))) bien = false }
        if (!bien) continue
        for (t in D) { w = 0; for (i = 0; i < 3; i++) if (vdMoja(x + D[t][i][0], z + D[t][i][1])) w++; if (w > m) { m = w; k = t } }
        if (m > 1) p.push([a * a + b * b, x, z, k])
      }
      o = o.concat(p); if (++fila <= 16) return false
      o.sort((a, b) => a[0] - b[0] || a[1] - b[1] || a[2] - b[2]); listo = true; return false
    }
    if (n >= o.length || vdMulti(lv, 'apocalypse:cutler_flotante_s') == null) return true
    var q = o[n], j, c; for (j = 0; j < 9; j++) if (F(q[1] * 16 + 2 + (j % 3) * 14, q[2] * 16 + 2 + Math.floor(j / 3) * 14) > 61) { n++; return false }      // sin tocar tierra
    for (j = 0; j < 4; j++) { c = vdInfo(inf, q[1] + j % 2, q[2] + (j >> 1)); if (c == null || !vdSinTren(c) || !vdSinGenerar(lv, q[1] + j % 2, q[2] + (j >> 1))) { n++; return false } }
    vdSumaAgua(l, ['apocalypse:cutler_flotante_' + q[3], q[1], q[2]]); return true
  }
}
// la estación de tren (3 x 3, el frente al norte) va del otro lado de la calle del portón de la acería, que está al sur. Primero frente al portón; si no, en la otra manzana
var VD_FRENTE = [4, 0]                                          // el portón de camiones está en la mitad este de la pieza (bloques 81 a 85 de 112)
function vdEstacion(lv, ca, x, z, d, cabe) {
  var id = 'apocalypse:estacion_tren', i, a; if (VD.conEstacion === undefined) VD.conEstacion = vdMulti(lv, id) != null; if (!VD.conEstacion) return null
  for (i = 0; i < 2; i++) { a = x + VD_FRENTE[i]; if (vdManzana(ca, a, z + d + 1, 3, 3) && cabe(a, z + d + 1, 3, 3)) return [id, a, z + d + 1] }
  return null
}
// el Museo de la Radio (2 x 2, el frente al sur, sobre la calle): en la manzana que la estación dejó libre; si no entra, en la más cercana a la acería
function vdMuseo(lv, ca, l, w, d, cabe) {
  var id = 'apocalypse:museo', x = l.f[1], z = l.f[2], q = null, r, i, j; if (VD.conMuseo === undefined) VD.conMuseo = vdMulti(lv, id) != null; if (!VD.conMuseo) return
  var va = (a, b) => { if (!q && vdManzana(ca, a, b, 2, 2) && String(ca.getRoadType(a, b + 2)) != 'NONE' && String(ca.getRoadType(a + 1, b + 2)) != 'NONE' && cabe(a, b, 2, 2)) q = [id, a, b] }
  for (i = 0; i < 2; i++) for (j = 1; j >= 0; j--) va(x + VD_FRENTE[i] + j, z + d + 2)
  for (r = 1; r <= 12 && !q; r++) for (i = -r; i < w + r; i++) for (j = -r; j < d + r; j++) if (i == -r || j == -r || i == w + r - 1 || j == d + r - 1) va(x + i, z + j)
  if (q) { l.fs = (l.fs || [l.f]).concat([q]); vdOcupa(q, 2, 2) }
}
function vdOcupa(f, w, d) { for (var i = -1; i <= w; i++) for (var j = -1; j <= d; j++) VD.usados[(f[1] + i) + ',' + (f[2] + j)] = 1 }
// del sitio pedido hacia afuera, en anillos. prueba devuelve las piezas [id, cx, cz] o falso; la primera que sirve queda reservada
function vdBusca(l, R, prueba, w, d, desde) {                    // desde: los anillos de más adentro ya se miraron
  return vlUna(yo => {                                           // yo.p: por dónde iba, si la tarea quedó a medias
    var bx = Math.floor(l.x / 16), bz = Math.floor(l.z / 16), p = yo.p || [desde || 0], r, a, b, f
    for (r = p[0]; r <= R; r++) for (a = p.length > 1 ? p[1] : -r; a <= r; a++) for (b = p.length > 1 ? p[2] : -r; b <= r; b++) {
      p = []; if (Math.max(Math.abs(a), Math.abs(b)) != r) continue
      yo.p = [r, a, b]; f = prueba(bx + a, bz + b); if (!f) continue
      vdToma(l, f, bx + a, bz + b, w, d); return true
    }
    return false
  })
}
function vdToma(l, f, x, z, w, d) {
  for (var i = -1; i <= w; i++) for (var j = -1; j <= d; j++) VD.usados[(x + i) + ',' + (z + j)] = 1
  l.f = f[0]; if (f.length > 1) l.fs = f; l.x = x * 16 + w * 8; l.z = z * 16 + d * 8
}
// lo mismo para buscar lejos, de a 4 ms por paso: son miles de sitios y en uno solo trabaría el juego. Nunca fuera del valle dibujado en el papel
function vdBuscaLejos(l, desde, R, prueba, w, d) {
  var r = desde, a = -r, b = -r, bx = Math.floor(l.x / 16), bz = Math.floor(l.z / 16)
  return () => {
    var t = vdNanos(), f, x, z; if (l.f) return true
    while (r <= R) {
      x = bx + a; z = bz + b; f = Math.max(Math.abs(x), Math.abs(x + w)) <= 292 && Math.max(Math.abs(z), Math.abs(z + d)) <= 192 && prueba(x, z); if (f) { vdToma(l, f, x, z, w, d); return true }
      if (b >= r) { b = -r; a++ } else b = Math.abs(a) == r ? b + 1 : r
      if (a > r) { r++; a = -r; b = -r }
      if (vdNanos() - t > 4e6) return false
    }
    return true
  }
}
function vdCelda(k, cx, cz) { return VD.g ? VD.g[k][vlIndice(VD.g, cx * 16 + 8, cz * 16 + 8)] : 0 }
// un tren o una autopista por debajo recorta los sótanos
function vdSinTren(c) { return String(c.getRailType()) == 'NONE' && c.getMaxHighwayLevel() < 0 }
// fuera de la ciudad, en tierra. Una pieza de 2 x 2 es lo más que Lost Cities acepta ahí
function vdAfuera(lv, inf, x, z, w, d, sotano) {
  var i, j, c; for (i = 0; i < w; i++) for (j = 0; j < d; j++) if (vdMoja(x + i, z + j)) return false
  for (i = 0; i < w; i++) for (j = 0; j < d; j++) { if (!vdCampo(lv, inf, x + i, z + j)) return false; if (sotano && !vdSinTren(vdInfo(inf, x + i, z + j))) return false }
  return true
}
// todos los chunks al mismo nivel de calle (nivel null: el que sea)
function vdParejo(inf, x, z, w, d, nivel, sotano) {
  for (var i = 0; i < w; i++) for (var j = 0; j < d; j++) { var c = vdInfo(inf, x + i, z + j), n; if (c == null || (sotano && !vdSinTren(c))) return false; n = Number(c.getCityLevel()); if (nivel == null) nivel = n; if (n != nivel) return false }
  return true
}
// el puerto: la pieza entera en tierra y, del lado que mira al río, agua en más de la mitad de los chunks vecinos
function vdOrilla(x, z, w, d, k) {
  var i, j, n = 0, L = k == 'n' || k == 's' ? w : d; for (i = 0; i < L; i++) n += vdMoja(k == 'e' ? x + w : k == 'o' ? x - 1 : x + i, k == 's' ? z + d : k == 'n' ? z - 1 : z + i) ? 1 : 0
  if (n * 2 <= L) return false
  for (i = 0; i < w; i++) for (j = 0; j < d; j++) if (vdMoja(x + i, z + j)) return false
  return true
}
// el aeródromo son ocho piezas de 2 x 2 al mismo nivel. La grilla de alturas descarta lo quebrado antes de preguntar chunk por chunk
function vdAerodromo(lv, inf, l) { var f = vdPista(lv, inf, 7); if (f) vdBusca(l, 16, f, 4, 8) }
function vdPista(lv, inf, tope) {                                // tope: cuánto puede variar la grilla. El nivel de los 32 chunks siempre es uno solo, y ningún camino cruza la pista
  var f = [], i, j; for (i = 0; i < 2; i++) for (j = 0; j < 4; j++) { f.push(['apocalypse:aerodromo_' + i + '_' + j, i * 2, j * 2]); if (vdMulti(lv, f[f.length - 1][0]) == null) return null }
  return (x, z) => { var lo = 999, hi = 0, a; for (i = 0; i < 4; i++) for (j = 0; j < 8; j++) { a = vdCelda('alto', x + i, z + j); lo = Math.min(lo, a); hi = Math.max(hi, a); if (hi - lo >= tope) return false } return vdAfuera(lv, inf, x, z, 4, 8, false) && vdParejo(inf, x, z, 4, 8, null, false) && [32, 96].every(q => vlLejos(VD.r.caminos, x * 16 + 32, z * 16 + q, 50)) && f.map(q => [q[0], x + q[1], z + q[2]]) }
}
// Sin sitio a 16 chunks se busca hasta 70 igual de parejo, y después hasta 130 con más desnivel en la grilla
function vdAerodromoLejos(lv, inf, l) { var a = vdPista(lv, inf, 7), b = vdPista(lv, inf, 12); return a ? [vdBuscaLejos(l, 17, 70, a, 4, 8), vdBuscaLejos(l, 0, 130, b, 4, 8)] : [] }
// La prisión necesita una manzana doble de ciudad. Sin ella a 16 chunks: una libre hasta 60, y si no hay, se funda una ciudad chica, también hasta 60
function vdPrisionLejos(lv, inf, l) {
  var ca = vdPerfil(lv).getStreetPlanner(), id = VALLE_REF.edificios[l.q], m = vdMulti(lv, id), o = [], w, d, r; if (!ca || m == null) return o
  w = m.getDimX(); d = m.getDimZ(); o.push(vdBuscaLejos(l, 17, 60, (x, z) => { if (!vdManzana(ca, x, z, w, d)) return false; for (var i = 0; i < w; i++) for (var j = 0; j < d; j++) if (!vdLibre(lv, inf, x + i, z + j)) return false; return [[id, x, z]] }, w, d))
  for (r = 17; r <= 60; r++) (r0 => { o.push(() => { if (!l.f) vdCiudadChica(lv, ca, l, id, w, d, null, r0, null, r0) }) })(r)
  return o
}
// una pieza grande que no entra en la ciudad natural: se funda una ciudad fija chica en el sitio seco más cercano. Va guardada en el valle, porque el registro se arma de nuevo en cada apertura
function vdCiudadChica(lv, ca, l, id, w, d, orilla, desde, tope, hasta) { return vlUna(() => vdFundaChica(lv, ca, l, id, w, d, orilla, desde, tope, hasta)) }
function vdFundaChica(lv, ca, l, id, w, d, orilla, desde, tope, hasta) {  // orilla: el lado del puerto que mira al agua, medida chunk por chunk porque la grilla del papel es más gruesa que la costa; ahí la calle tiene que ser la del nivel 0
  var R = 192, m = orilla ? 0 : 3, seco = (x, z) => { var i, j, a; if ((orilla || hasta) && (Math.max(Math.abs(x), Math.abs(x + w)) > 292 || Math.max(Math.abs(z), Math.abs(z + d)) > 192 || orilla && !vdOrilla(x, z, w, d, orilla))) return false; for (i = -m; i < w + m; i++) for (j = -m; j < d + m; j++) { a = orilla ? VD.mira.crudo((x + i) * 16 + 8, (z + j) * 16 + 8) : vdCelda('alto', x + i, z + j); if ((!orilla && vdCelda('agua', x + i, z + j)) || a < 60 || a > (orilla ? tope || 74 : 130) || VD.usados[(x + i) + ',' + (z + j)]) return false } for (i = 0; i < w; i++) for (j = 0; j < d; j++) if (vdMoja(x + i, z + j) || !vdSinGenerar(lv, x + i, z + j)) return false; return true }
  if (!VD.g || !vdBusca(l, hasta || (orilla ? desde + 8 : 16), (x, z) => vdManzana(ca, x, z, w, d, orilla) && seco(x, z) && [[id, x, z]], w, d, desde)) return false
  var q = [ 'apocalypse:valle_' + l.id, l.f[1] + (w >> 1), l.f[2] + (d >> 1), R, 'apocalypse:larkin_suburb'], g = VD.g, n, x, z; VD.r.fijas = (VD.r.fijas || []).concat([q])
  for (n = 0; n < g.ciudad.length; n++) { x = (n % g.nx) * g.paso + g.x0; z = Math.floor(n / g.nx) * g.paso + g.z0; if (!g.agua[n] && vlDist([x, z], [q[1] * 16 + 8, q[2] * 16 + 8]) < R * 0.92) g.ciudad[n] = 1 }   // el papel también la muestra
  return true
}
// ---------- lo grande que el juego pone al azar ----------
// Prisiones, escuelas, norias y barrios chicos de otros mods salen donde sortea la semilla. No se mueven: se le pregunta al mundo si ese comienzo existe y se imprime ahí.
// Preguntar no genera terreno: solo decide el comienzo de la estructura en ese chunk, igual que haría el juego al llegar. [reparto, estructura, ícono o '' si son casitas]
var VD_SUELTAS = [['nolandoapocalypse:prison', 'nolandoapocalypse:prison', 'prison'], ['nolandoapocalypse:school', 'nolandoapocalypse:school', 'school'], ['nolandoapocalypse:ferris_wheel', 'nolandoapocalypse:ferris_wheel', 'fair'],
  ['nolandoapocalypse:commondistrict', 'nolandoapocalypse:commondistrict', ''], ['nolandoapocalypse:mirazad', 'nolandoapocalypse:mirazad', ''], ['nolandoapocalypse:stonecities', 'nolandoapocalypse:stonebrook', ''], ['nolandoapocalypse:stonecities', 'nolandoapocalypse:westwood', '']]
function vdSueltas(C, lv) {
  var ra = lv.registryAccess(), src = lv.getChunkSource(), sem = src.getGeneratorState().getLevelSeed(), l = [], n = 0, v = 0, falla = 0
  VD_SUELTAS.forEach(e => {
    var ser = ra.registryOrThrow(VD_Regs.STRUCTURE_SET).get(new VD_RL(e[0])), que = ra.registryOrThrow(VD_Regs.STRUCTURE).get(new VD_RL(e[1])), pl, sp, a, b, p; if (ser == null || que == null) return
    pl = ser.placement(); sp = Number(pl.spacing())
    for (a = Math.floor(-VD.X / 16 / sp) * sp; a <= VD.X / 16; a += sp) for (b = Math.floor(-VD.Z / 16 / sp) * sp; b <= VD.Z / 16; b += sp) { p = pl.getPotentialStructureChunk(sem, a, b); if (Math.abs(p.x * 16) < VD.X - 100 && Math.abs(p.z * 16) < VD.Z - 100) l.push([que, e[2], Number(p.x), Number(p.z)]) }
  })
  C.luego([C.partes(l.length, 1, i => {                           // un comienzo por paso: armarlo cuesta unos milisegundos
    var q = l[i], c, s, k, x, z, m; vdComienzos(lv, l, i, 2); try { c = src.getChunk(q[2], q[3], VD_Est.STRUCTURE_STARTS, true); s = c == null ? null : c.getStartForStructure(q[0]) } catch (e) { if (!falla++) console.error('[Apocalypse] valle: no se pudo leer una estructura. ' + e); return }
    if (s == null || !s.isValid()) return
    k = s.getBoundingBox()
    if (q[1]) { x = Math.round((Number(k.minX()) + Number(k.maxX())) / 2); z = Math.round((Number(k.minZ()) + Number(k.maxZ())) / 2); if (VD.r.lugares.some(o => o.q == q[1] && vlHay(o) && Math.abs(o.x - x) < 160 && Math.abs(o.z - z) < 160)) return; VD.r.lugares.push({ q: q[1], x: x, z: z, id: 's' + (n++), n: 1, real: 1, b: Number(k.maxZ()) }); return }
    v++; s.getPieces().forEach(o => { var u = o.getBoundingBox(); for (x = Number(u.minX()) + 4; x < Number(u.maxX()); x += 16) for (z = Number(u.minZ()) + 4; z < Number(u.maxZ()); z += 16) if (Math.abs(x) < VD.X && Math.abs(z) < VD.Z) { m = vlIndice(VD.g, x, z); if (!VD.g.agua[m]) VD.g.casa[m] = true } })
  }, () => { console.info('[Apocalypse] valle: ' + n + ' lugares y ' + v + ' barrios sueltos leídos del mundo, de ' + l.length + ' sorteos') })])
}
// ---------- ciudades por zona (a_valle_zona.js) ----------
var VD_ZONAS = []                                                // qué ciudades se arman pieza por pieza: ['mills'] es Vandermark. Apagado hasta medir lo que cuesta; las pruebas lo encienden
global.valleZonas = l => { VD_ZONAS = l; return 1 }
// Los edificios propios de las cuatro ciudades que no son Larkin (VZ_PROPIAS). Van después de los lugares de la historia, en lo que ellos dejaron libre, y antes de emparejar las calles, para que cada uno quede al nivel de las suyas
function vdPropias(C, lv, inf) {
  VD.r.zonas = {}; if (!inf || !global.ciudadAvenidas) return
  var av = global.ciudadAvenidas(lv), g = VD.g, R = 8, ciu = (x, z) => g.ciudad[vlIndice(g, x * 16 + 8, z * 16 + 8)] > 0, hay = id => vdMulti(lv, 'apocalypse:' + id) != null
  C.luego(Object.keys(VZ_PROPIAS).map(k => () => {
    var p = VD.r.pueblos[k], c, ms = [], li = [], a, b, z = { c: null, m: [] }; if (!p || !p.length) return
    c = [0, 1].map(i => Math.round((p[i] / 16 - Number(av[i])) / 8) * 8 + Number(av[i])); z.c = c
    for (a = -R; a < R; a++) for (b = -R; b < R; b++) if ([[0, 0], [2, 0], [0, 2], [2, 2]].every(e => ciu(c[0] + 4 * a + 1 + e[0], c[1] + 4 * b + 1 + e[1]))) ms.push([a, b])
    var sub = VZ_PROPIAS[k].some(q => q[1] == 'subsuelo' || q[1] == 'agua')
    var cerca = q => { var l = VD.r.lugares.filter(l => l.q == q && l.f && vlDist([l.x, l.z], p) < 1100)[0]; return l ? (m => Math.max(Math.abs((l.x / 16 - c[0] - 2) / 4 - m[0]), Math.abs((l.z / 16 - c[1] - 2) / 4 - m[1]))) : () => null }, fa = cerca('mill'), cu = cerca('army'), pu = cerca('harbor')
    var pon = (i, x, z0, sub) => { var t = VZ_PIEZAS[i], n, e, h; z.m.push([i, x, z0, sub]); for (n = 0; n < t[2]; n++) for (e = 0; e < t[3]; e++) { h = vlIndice(g, (x + n) * 16 + 8, (z0 + e) * 16 + 8); if (!g.agua[h]) g.casa[h] = true } vdOcupa([0, x, z0], t[2], t[3]) }
    ms.forEach(m => { vdAdelanta(c[0] + 4 * m[0] + 1, c[1] + 4 * m[1] + 1); vdAdelanta(c[0] + 4 * m[0] + 3, c[1] + 4 * m[1] + 3) })
    C.luego([C.partes(ms.length, 1, i => {
      var m = ms[i], x0 = c[0] + 4 * m[0] + 1, z0 = c[1] + 4 * m[1] + 1, x, z, n = null, v, pa = 1, ru = 0, ag = 9, tr = 0
      for (x = 0; x < 3; x++) for (z = 0; z < 3; z++) { if (vdMoja(x0 + x, z0 + z) || !vdLibre(lv, inf, x0 + x, z0 + z)) return; v = Number(vdInfo(inf, x0 + x, z0 + z).getCityLevel()); if (n !== null && v != n) pa = 0; n = v }
      if (g.usadas) for (x = -1; x < 4; x++) for (z = -1; z < 4; z++) if (g.usadas[(x0 + x) + ',' + (z0 + z)]) ru = 1
      if (sub) {                                                  // solo donde hace falta: el tren por abajo y el agua a seis chunks o menos, de a dos, que es el paso de la grilla
        for (x = 0; x < 3; x++) for (z = 0; z < 3; z++) if (!vdSinTren(vdInfo(inf, x0 + x, z0 + z))) tr = 1
        for (x = -6; x < 10; x += 2) for (z = -6; z < 10; z += 2) if (vdCelda('agua', x0 + x, z0 + z)) ag = Math.min(ag, Math.max(-x, x - 2, -z, z - 2, 0))
      }
      li.push({ a: m[0], b: m[1], ag: ag, tr: tr, pa: pa, ru: ru, bo: [[-5, 1], [7, 1], [1, -5], [1, 7]].some(e => !ciu(x0 + e[0], z0 + e[1])) ? 1 : 0, fa: fa(m), cu: cu(m), pu: pu(m) })
    }), () => {
      var az = vzAzar((Math.abs(Number(vdPerfil(lv).getSeed())) % 1000003) + c[0] * 31 + c[1] * 7), fuera = []
      vzPropias(li, VZ_PROPIAS[k], hay, az, fuera).forEach(q => { pon(q[0], c[0] + 4 * q[1] + 1 + q[3], c[1] + 4 * q[2] + 1 + q[4], 'p') })
      VD.r.zonas[k] = z; C.luego(VZ_PROPIAS[k].filter(q => q[1] == 'campo' && hay(q[0])).map(q => vdCampoLibre(lv, inf, c, vzIndice(q[0]), z.m, q[2] || {}, (i, x, z0) => { if (i < 0) fuera.push(q[0]); else pon(i, x, z0, 'c') })).concat([() => { console.info('[Apocalypse] valle, ' + k + ': ' + z.m.length + ' edificios propios en ' + li.length + ' manzanas libres de ' + ms.length + (fuera.length ? '. Sin sitio: ' + fuera.join(', ') : '')) }]))
    }])
  }))
}
// Una pieza de 2 x 2 en el campo, lo más cerca posible del pueblo: seco, parejo, lejos de los caminos y a 6 chunks de la anterior. Hasta 40 chunks, de a pocos sitios por paso
function vdCampoLibre(lv, inf, c, i, otras, op, fin) {
  var r = Math.max(7, Math.ceil((op.centro || 0) / 16)), n = 0, l = null, mi = VD.mira, bases = op.base ? VD.r.lugares.filter(q => q.q == 'army' && vlHay(q)).map(q => [q.x, q.z]) : []
  var sola = (x, z) => { for (var a = -op.casa; a <= op.casa + 32; a += 16) for (var b = -op.casa; b <= op.casa + 32; b += 16) if (vdCelda('casa', x + a / 16, z + b / 16)) return false; return true }
  return () => {
    for (var m = 0; m < 24; m++) {
      if (!l || n >= l.length) { r++; if (r > 40) { fin(-1); return true } l = []; n = 0; for (var t = -r; t <= r; t++) { l.push([t, -r], [t, r]); if (Math.abs(t) < r) l.push([-r, t], [r, t]) } l.sort((a, b) => a[0] * a[0] + a[1] * a[1] - b[0] * b[0] - b[1] * b[1] || a[0] - b[0] || a[1] - b[1]) }
      var x = c[0] + l[n][0], z = c[1] + l[n][1], j, k, bien = Math.abs(x) < 285 && Math.abs(z) < 185 && !otras.some(e => Math.max(Math.abs(e[1] - x), Math.abs(e[2] - z)) < 6)
      for (j = 0; j < 4 && bien; j++) { k = [x + j % 2, z + (j >> 1)]; if (vdCelda('ciudad', k[0], k[1]) || vdCelda('agua', k[0], k[1]) || VD.usados[k[0] + ',' + k[1]] || vdMoja(k[0], k[1])) bien = false }
      bien = bien && !bases.some(e => vlDist(e, [x * 16 + 16, z * 16 + 16]) < op.base) && !(op.centro && Object.keys(VD.r.pueblos).some(k => VD.r.pueblos[k] && VD.r.pueblos[k].length == 2 && vlDist(VD.r.pueblos[k], [x * 16 + 16, z * 16 + 16]) < op.centro)) && !(op.casa && !sola(x, z))
      bien = bien && vlLejos(VD.r.caminos, x * 16 + 16, z * 16 + 16, 24) && vdLote(mi, x * 16 + 16, z * 16 + 16, 16) && vdAfuera(lv, inf, x, z, 2, 2, false); n++; if (!bien) continue
      fin(i, x, z); return true
    }
    return false
  }
}
// Los lugares que van una vez por mundo en el campo (VZ_CAMPO), después de todo lo demás. El que va junto a un camino prueba los puntos de esos caminos; los otros, puntos al azar del valle, siempre los mismos para una misma semilla.
// Primero lo que no cuesta nada (la grilla y las distancias) y al final Lost Cities, que se pregunta solo por los que quedan
function vdCampos(C, lv, inf) {
  if (!inf || !VD.g) return
  var g = VD.g, mi = VD.mira, sem = Math.abs(Number(vdPerfil(lv).getSeed())) % 1000003, z = VD.r.zonas.campo = { c: [0, 0], m: [] }, s = VD.r.sobre || {}, pueblos = Object.keys(VD.r.pueblos).map(k => VD.r.pueblos[k]).filter(p => p && p.length).concat(VD.r.menores || []), sin = []
  var otros = VD.r.lugares.filter(vlHay).map(l => [l.x, l.z]).concat((s.controles || []).map(c => [c[0], c[1]])); Object.keys(VD.r.zonas).forEach(k => { VD.r.zonas[k].m.forEach(q => { if (q[3] == 'c') otros.push([q[1] * 16 + 16, q[2] * 16 + 16]) }) })
  var pisa = (x, z0, w, d, m) => { var c = [x * 16 - m, z0 * 16 - m, (x + w) * 16 + m, (z0 + d) * 16 + m], i, j, p; for (i = 0; i < VD.r.caminos.length; i++) { p = VD.r.caminos[i].p; for (j = 1; j < p.length; j++) if (vlCruzaCaja(p[j - 1], p[j], c)) return true } return false }
  C.luego(VZ_CAMPO.map((q, n) => () => {
    var ids = q.ps.map(vzIndice), w = 2 * ids.length, d = q.d || 2, az = vzAzar(sem + 211 * n + 5), l = [], i = 0, vez = 0, piso, junto = q.ruta, libres = () => { for (l = []; l.length < 3000;) l.push([az(), (az() * 2 - 1) * 4480, (az() * 2 - 1) * 2880]) }; if (ids.some((d, k) => d < 0 || vdMulti(lv, 'apocalypse:' + q.ps[k]) == null)) return
    var sirve = (x, z0, ry) => {
      var k = vez ? 0.5 : 1, cx = (x + w / 2) * 16, cz = z0 * 16 + d * 8, a, b, lo = 999, hi = 0, h
      if (Math.abs(cx) > 4500 || Math.abs(cz) > 2900 || pueblos.some(p => vlDist(p, [cx, cz]) < q.pueblo * k) || otros.some(p => vlDist(p, [cx, cz]) < q.lugar * k)) return false
      for (a = -1; a <= w; a++) for (b = -1; b <= d; b++) { if (vdCelda('ciudad', x + a, z0 + b) || vdCelda('agua', x + a, z0 + b) || vdCelda('casa', x + a, z0 + b)) return false; h = vdCelda('alto', x + a, z0 + b); lo = Math.min(lo, h); hi = Math.max(hi, h); if (hi - lo > 9) return false }
      for (a = 0; a < w; a++) for (b = 0; b < d; b++) if (VD.usados[(x + a) + ',' + (z0 + b)]) return false
      if (pisa(x, z0, w, d, q.aire) || (s.cordon && vhCerca([cx, cz], s.cordon, 60)) || (VD.r.via && vhCerca([cx, cz], VD.r.via.p, q.arrima && vez == 2 ? 36 : 60))) return false
      for (a = 0; a < w; a += 2) if (!vdLote(mi, (x + a) * 16 + 16, cz, q.arrima && vez == 2 ? 8 : 16)) return false
      if (!vdAfuera(lv, inf, x, z0, w, d, false) || !vdParejo(inf, x, z0, w, d, null, false)) return false
      piso = vnPiso(Number(vdInfo(inf, x, z0).getCityLevel())); return ry === null || Math.abs(piso - mi.alto(ry[0], ry[1]) + 1) <= (q.nivel ? q.nivel + (vez == 2 ? 4 : 0) : vez ? 4 : 2)       // junto a un camino: a su altura
    }
    if (!junto) libres(); else VD.r.caminos.forEach(c => {
      if (q.ruta.indexOf(c.t) < 0 && !(q.otra && q.otra.indexOf(c.t) >= 0)) return; var m = vrMuestras(c.p, 16), a = q.medio ? Math.floor(m.length * 0.25) : 2, b = q.medio ? Math.ceil(m.length * 0.75) : m.length - 2
      for (; a < b; a++) { if (q.arrima && Math.abs(m[a + 1][1] - m[a - 1][1]) > 0.6 * Math.abs(m[a + 1][0] - m[a - 1][0])) continue; l.push([az(), m[a][0], m[a][1], c.t, c]) }
    })
    l.sort((a, b) => a[0] - b[0])
    C.luego([() => {
      for (var t = 0; t < 16; t++, i++) {
        if (i >= l.length) { i = 0; if (vez == (junto ? 2 : 1)) { if (!junto || !q.suelto) { sin.push(q.ps[0]); return true } junto = null; vez = 0; libres(); return false } vez++; return false }
        var e = l[i], x = Math.floor(e[1] / 16 - w / 2 + 0.5), z0 = junto ? Math.floor((e[2] - q.de) / 16) - d : Math.floor(e[2] / 16)
        if (vez == 2 && !q.arrima) { var lado = i % 3; if (lado == 0) z0 = Math.ceil((e[2] + q.de) / 16); else { z0 = Math.floor(e[2] / 16) - 1; x = lado == 1 ? Math.floor((e[1] - q.de) / 16) - w : Math.ceil((e[1] + q.de) / 16) } }
        else if (junto && (e[2] - (z0 + d) * 16 > (q.a || 24) * (vez + 1) || (!vez && q.ruta.indexOf(e[3]) < 0))) continue
        if (q.arrima) {                                           // el tramo nuevo entero en el campo, sin casas, sin tocar la vía ni dejar suelto un cartel. Las rutas que van por la misma línea se corren juntas; si otra pasa cerca por su lado, no sirve. Se prueba con las rutas ya corridas
          z0 = Math.round((e[2] - q.arrima) / 16) - d; var zn = (z0 + d) * 16 + q.arrima, curva = vlArrima(e[4].p, e[1], e[2], x * 16, (x + w) * 16, zn); if (!curva) continue
          if (vrMuestras(curva[1], 8).some(c => ['ciudad', 'agua', 'casa'].some(k => vdCelda(k, Math.floor(c[0] / 16), Math.floor(c[1] / 16))) || (s.senales || []).some(o => vlDist(o, c) < 40) || (VD.r.via && vhCerca(c, VD.r.via.p, 14)))) continue
          t += 3; var zs = curva[1].map(c => c[1]), caja = [x * 16 - 48, Math.min.apply(null, zs) - 24, (x + w) * 16 + 48, Math.max.apply(null, zs) + 24], van = [], solo = true
          VD.r.caminos.forEach(o => { for (var u = 1; u < o.p.length && solo; u++) if (vlCruzaCaja(o.p[u - 1], o.p[u], caja)) { var n = vlArrima(o.p, e[1], e[2], x * 16, (x + w) * 16, zn), pu = n ? n[1].map(c => c[1]).sort() : null; if (!n || String(pu) != String(zs.slice().sort())) solo = false; else van.push([o, o.p, n[0]]); return } })
          if (!solo) continue
          van.forEach(o => { o[0].p = o[2] }); var suelta = [[x, z0], [x + 1, z0]].map(c => c.join()).filter(c => VD.usados[c] == 2); suelta.forEach(c => { VD.usados[c] = 0 })   // el chunk por donde iba la ruta queda libre
          var va = false, vuelve = () => { van.forEach(o => { o[0].p = o[1] }); suelta.forEach(c => { VD.usados[c] = 2 }) }
          try { va = sirve(x, z0, [Math.round(e[1]), zn]) } catch (pausa) { vuelve(); throw pausa }      // si se acaba el tiempo del tick, la repetición encuentra las rutas como estaban
          if (!va) { vuelve(); continue }
          van.forEach(o => { o[0].f = [x * 16 - 16, (x + w) * 16 + 16, zn, piso + 1] })
        } else if (!sirve(x, z0, junto ? [Math.round(e[1]), Math.round(e[2])] : null)) continue
        ids.forEach((d, k) => { z.m.push([d, x + 2 * k, z0, 'c']) }); vdOcupa([0, x, z0], w, d); otros.push([(x + w / 2) * 16, z0 * 16 + d * 8]); return true
      }
      return false
    }])
  }).concat([() => { console.info('[Apocalypse] valle, campo: ' + z.m.length + ' piezas' + (sin.length ? '. Sin sitio: ' + sin.join(', ') : '')) }]))
}
// La represa (cutler_represa_0 y _1, dos plantillas de 48 x 48 x 32) cruza un río de 44 a 72 bloques de ancho, lo más cerca posible de Cutler's Landing. No es una pieza de Lost Cities: la pone valle_ruta.js cuando alguien se acerca.
// VD.r.represa = [x, z, giro]: la esquina y el giro de 'place template'. También la lee la nota de la represa (notas_lugares.js), que si cambia la forma o la altura deja de salir sin dar error. 0: de oeste a este; 1: de norte a sur. a: a lo largo de la represa, de 0 a 95; b: a lo ancho, de 0 a 31
var VD_REPRESA = { LARGO: 96, ANCHO: 32, Y: 47, MIN: 44, MAX: 72, PIEZAS: ['cutler_represa_0', 'cutler_represa_1'] }
function vdRepresa(C, lv) {
  var g = VD.g, mi = VD.mira, F = VD_REPRESA, p = VD.r.pueblos.landing, l = [], i = 0, vez = 0, s = VD.r.sobre || {}, az = vzAzar(Math.abs(Number(vdPerfil(lv).getSeed())) % 1000003 + 1933); if (!g || !p || !p.length) return
  if (!F.PIEZAS.every(n => vdPlantilla(lv, 'apocalypse:' + n))) return
  for (var n = 0; n < g.agua.length; n++) if (g.agua[n]) { var x = (n % g.nx) * g.paso + g.x0, z = Math.floor(n / g.nx) * g.paso + g.z0; if (Math.abs(x) < 4450 && Math.abs(z) < 2850) l.push([vlDist(p, [x, z]) + az() * 300, x, z]) }
  l.sort((a, b) => a[0] - b[0])
  var otros = VD.r.lugares.filter(vlHay).map(q => [q.x, q.z]).concat((VD.r.zonas && VD.r.zonas.campo ? VD.r.zonas.campo.m : []).map(q => [q[1] * 16 + 16, q[2] * 16 + 16])), pueblos = Object.keys(VD.r.pueblos).map(k => VD.r.pueblos[k]).filter(q => q && q.length).concat(VD.r.menores || [])
  // el agua a lo largo de una línea que cruza el río: [desde, hasta], medidos desde el punto dado, o null
  var cruza = (x, z, e) => { var a = 0, b = 0, w = t => mi.agua(e ? x : x + t, e ? z + t : z); if (!w(0)) return null; while (a > -80 && w(a - 4)) a -= 4; while (b < 80 && w(b + 4)) b += 4; return [a, b + 4] }
  var prueba = (x, z, e) => {
    var r = cruza(x, z, e), a0, b0, o, q, caja, v, k, c, d; if (!r || r[1] - r[0] < F.MIN || r[1] - r[0] > F.MAX) return null
    a0 = Math.round(((e ? z : x) + (r[0] + r[1]) / 2 - F.LARGO / 2) / 16) * 16; b0 = Math.floor(((e ? x : z) - 8) / 16) * 16
    var en = (a, b) => e ? [b0 + 31 - b, a0 + a] : [a0 + a, b0 + b]
    for (k = 0; k < 3; k++) { q = en(48, [2, 16, 30][k]); v = cruza(q[0], q[1], e); if (!v || 48 + v[0] < 8 || 48 + v[1] > 88) return null }       // las dos puntas en tierra
    if (![-36, 68].every(b => [48, 24, 72, 0, 96].some(a => { q = en(a, b); return mi.agua(q[0], q[1]) }))) return null                                  // el río sigue para los dos lados
    o = en(0, 0); caja = e ? [b0, a0, b0 + 32, a0 + 96] : [a0, b0, a0 + 96, b0 + 32]; c = [(caja[0] + caja[2]) / 2, (caja[1] + caja[3]) / 2]; d = [caja[0] - 24, caja[1] - 24, caja[2] + 24, caja[3] + 24]
    if (pueblos.some(w => vlDist(w, c) < (vez ? 250 : 350)) || otros.some(w => vlDist(w, c) < (vez ? 150 : 250))) return null
    for (k = Math.floor(caja[0] / 16) - 1; k <= caja[2] / 16; k++) for (v = Math.floor(caja[1] / 16) - 1; v <= caja[3] / 16; v++) if (vdCelda('ciudad', k, v) || vdCelda('casa', k, v) || VD.usados[k + ',' + v]) return null
    if (VD.r.caminos.concat(VD.r.via ? [VD.r.via] : []).concat(s.cordon ? [{ p: s.cordon }] : []).some(w => { for (var j = 1; j < w.p.length; j++) if (vlCruzaCaja(w.p[j - 1], w.p[j], d)) return true; return false })) return null
    return { q: [o[0], o[1], e], en: en, caja: caja }
  }
  // lo que cuesta: la altura verdadera de las dos orillas y del fondo
  var firme = f => [[-4, 16], [8, 12], [88, 12], [99, 16]].every(q => { var w = f.en(q[0], q[1]), h = mi.alto(w[0], w[1]); return h >= 64 && h <= (vez ? 84 : 76) }) && [[48, 16], [40, 4], [56, 28]].every(q => { var w = f.en(q[0], q[1]); return mi.fondo(w[0], w[1]) <= 61 })
  C.luego([() => {
    for (var t = 0; t < 8; t++, i++) {
      if (i >= l.length) { if (vez) { console.info('[Apocalypse] valle: sin sitio para la represa'); return true } vez = 1; i = 0; return false }
      for (var e = 0; e < 2; e++) { var f = prueba(l[i][1], l[i][2], e); if (!f || !firme(f)) continue; VD.r.represa = f.q; vdOcupa([0, Math.floor(f.caja[0] / 16), Math.floor(f.caja[1] / 16)], (f.caja[2] - f.caja[0]) / 16, (f.caja[3] - f.caja[1]) / 16); console.info('[Apocalypse] valle: represa en ' + f.q.join(', ')); return true }
    }
    return false
  }])
}
function vdPlantilla(lv, id) { try { return lv.getServer().getStructureManager().get(new VD_RL(id)).isPresent() } catch (e) { console.warn('[Apocalypse] valle: no se pudo buscar ' + id + '. ' + e); return false } }
function vdZonas(C, lv, inf) {
  VD.r.zonas = VD.r.zonas || {}; if (!inf || !VD_ZONAS.length || !global.ciudadAvenidas) return
  var av = global.ciudadAvenidas(lv), g = VD.g
  C.luego(VD_ZONAS.map(k => () => {
    var p = VD.r.pueblos[k], c, ms = [], ya = {}, hay = {}, a, b, R = 6; if (!p || !p.length) return
    c = [0, 1].map(i => Math.round((p[i] / 16 - Number(av[i])) / 8) * 8 + Number(av[i]))
    for (a = -R; a < R; a++) for (b = -R; b < R; b++) if ([[0, 0], [2, 0], [0, 2], [2, 2]].every(e => g.ciudad[vlIndice(g, (c[0] + 4 * a + 1 + e[0]) * 16 + 8, (c[1] + 4 * b + 1 + e[1]) * 16 + 8)] > 0)) ms.push([a, b])
    C.luego([C.partes(ms.length, 1, i => {                       // chunk por chunk: ciudad, sin autopista encima, sin otra pieza y sin generar
      var m = ms[i], x, z; for (x = 0; x < 3; x++) for (z = 0; z < 3; z++) if (!vdLibre(lv, inf, c[0] + 4 * m[0] + 1 + x, c[1] + 4 * m[1] + 1 + z)) return; hay[m[0] + ',' + m[1]] = 1
    }), () => {
      var en = q => [(q[0] / 16 - c[0] - 2) / 4, (q[1] / 16 - c[1] - 2) / 4], l = VD.r.lugares.filter(l => l.q == 'mill' && l.f)[0], v = VD.r.via, az = vzAzar((Math.abs(Number(vdPerfil(lv).getSeed())) % 1000003) + c[0] * 31 + c[1] * 7)
      var li = ms.filter(m => hay[m[0] + ',' + m[1]]), piezas = VZ_PIEZAS.map(q => vdMulti(lv, 'apocalypse:' + q[0]) == null ? [q[0], q[1], q[2], q[3], 0, {}] : q)
      var sub = vzSubzonas(li, l && k == 'mills' ? en([l.x, l.z]) : null, v && k == 'mills' ? en(v.p[v.p.length - 1]) : null, az), o = vzElige(li, sub, piezas, az)
      VD.r.zonas[k] = { c: c, m: (VD.r.zonas[k] ? VD.r.zonas[k].m : []).concat(o.map(q => [q[0], c[0] + 4 * q[1] + 1, c[1] + 4 * q[2] + 1, sub[q[1] + ',' + q[2]].charAt(0)])) }
      VD.r.zonas[k].m.forEach(q => {
        var t = VZ_PIEZAS[q[0]], x, z, n; for (x = 0; x < t[2]; x++) for (z = 0; z < t[3]; z++) { VD.usados[(q[1] + x) + ',' + (q[2] + z)] = 1; n = vlIndice(g, (q[1] + x) * 16 + 8, (q[2] + z) * 16 + 8); g.casa[n] = !VZ_VACIO[t[1]] }
      })
      console.info('[Apocalypse] valle, ' + k + ' por zonas: ' + o.length + ' piezas en ' + li.length + ' manzanas libres de ' + ms.length)
    }])
  }))
}
// ---------- Larkin sin escalones y con la vía entera (a_valle_nivel.js) ----------
// Lost Cities saca el nivel de cada chunk de una altura que guarda en memoria. Se escribe ahí la que corresponde antes de que construya, y después adapta el terreno solo.
function vdNiveles(lv, k) {
  var pv = vdPerfil(lv), dim = pv.getType(), n = Math.ceil((global.CIUDAD_RADIO || 289) / 64), r
  r = vnReparte(global.ciudadManzanas(k.c).map(m => [Number(m.a), Number(m.b), Number(m.w || 3), Number(m.d || 3), String(m.uso)]), -n, n - 1, (a, b) => { var s = 0, i, j; for (i = 0; i < 4; i++) for (j = 0; j < 4; j++) s += Number(pv.getHeightmap(new VD_CC(dim, k.c[0] + 4 * a + i, k.c[1] + 4 * b + j)).getHeight()); return s / 16 })
  k.v = r.m; k.via = r.via; k.rampas = 1
}
function vdNivelLista(lv, k) {                                   // [chunk, altura] de todo el círculo de la ciudad
  var dim = vdPerfil(lv).getType(), R = Math.ceil((global.CIUDAD_RADIO || 289) / 16), o = [], x, z, n, entra = (a, b) => a * a + b * b <= R * R + 40
  var ca = k.rampas ? vnLarkin(k.v, k.m.map(m => [m[1] - k.c[0], m[2] - k.c[1], m[5], m[6], String(m[3])]), R, entra, k.via !== null && k.via !== undefined) : {}   // un mundo de antes sigue como nació
  for (x = -R; x <= R; x++) for (z = -R; z <= R; z++) { n = ca[x + ',' + z]; if (n === undefined) n = k.v[Math.floor(x / 4) + ',' + Math.floor(z / 4)]; if (n !== undefined && entra(x, z)) o.push([new VD_CC(dim, k.c[0] + x, k.c[1] + z), vnAlto(n)]) }
  VD.nivelP = vdPerfil(lv); return o
}
// Lost Cities olvida a los 5 minutos lo que nadie usa: se repasa cada 100 segundos, de a 80 chunks por tick
function vdNivela(todo) { var i, l = VD.nivel; if (!l) return; for (i = 0; VD.nivelI < l.length && (todo || i < 80); i++, VD.nivelI++) { var h = VD.nivelP.getHeightmap(l[VD.nivelI][0]); if (l[VD.nivelI][1] !== null) h.setHeight(l[VD.nivelI][1] | 0) } if (VD.nivelI >= l.length) { VD.nivelI = 0; VD.nivelT = Date.now() } }
// Las calles por donde pasa una ruta, en las demás ciudades: sin cortes y con rampa en cada cambio de nivel (vnRuta). Se guarda solo lo que cambia: [x, z, nivel]
function vdCallesParejas(C, lv, usadas) {
  if (!usadas || !VD.g.calle) return
  var pv = vdPerfil(lv), dim = pv.getType(), as = vdAsientos(lv), n = {}, f = {}, k = VD.antes ? VD.antes.k : VD.r.larkin, R = Math.ceil((global.CIUDAD_RADIO || 289) / 16), ya = {}, l, o = [], de = (t, x, z) => { var v = t[x + ',' + z]; return v === undefined ? null : v }
  Object.keys(usadas).forEach(q => { ya[q] = 1 }); as.forEach(a => { a.lote.concat(a.borde).forEach(q => { ya[q[0] + ',' + q[1]] = 1 }) }); l = Object.keys(ya)
  C.luego([C.partes(l.length, 2, i => {                           // la altura de un grupo de 3 x 3 cuesta cerca de 1 ms la primera vez
    var q = l[i].split(','), x = Number(q[0]), z = Number(q[1]), h = Number(pv.getHeightmap(new VD_CC(dim, x, z)).getHeight()), a = k && k.c ? [x - k.c[0], z - k.c[1]] : null
    n[l[i]] = h < 50 || h > 150 ? null : Math.max(0, Math.floor((h - 67) / 8)); f[l[i]] = (a && k.v && a[0] * a[0] + a[1] * a[1] <= R * R + 40) || vdHecho(lv, x, z) ? n[l[i]] : null   // Larkin ya está pareja, y lo construido no se mueve
  }), () => {
    as.forEach(a => {                                              // primero los edificios: el lote y sus calles van todos al mismo nivel
      var N = a.n, s = 0, c = 0, todo = a.lote.concat(a.borde); if (a.lote.some(q => de(f, q[0], q[1]) !== null)) return
      if (N === null) a.borde.forEach(q => { var v = de(f, q[0], q[1]); if (N === null && v !== null) N = v })     // comparte la calle con algo que ya tiene nivel
      if (N === null) { todo.forEach(q => { var v = de(n, q[0], q[1]); if (v !== null) { s += v; c++ } }); if (!c) return; N = Math.min(8, Math.round(s / c)) }
      todo.forEach(q => { var c = q[0] + ',' + q[1]; if (de(f, q[0], q[1]) !== null) return; if (n[c] !== N) o.push([q[0], q[1], N]); n[c] = N; f[c] = N })
    })
    VD.r.niv = o.concat(vnRuta(usadas, VD.g.calle, (x, z) => de(n, x, z), (x, z) => de(f, x, z)))
  }])
}
// Los edificios impresos en las demás ciudades y las calles que los rodean. Lost Cities pone un edificio de varios chunks al nivel promedio de su terreno, y cada calle de al lado al suyo: la entrada podía quedar 6 o 12 bloques arriba o abajo de la vereda.
// El puerto ya tiene su nivel, el del río (vdNivelRio): acá van solo sus calles. La mina y el aeródromo están en el campo
function vdAsientos(lv) {
  var o = [], l = VD.r.lugares.filter(l => l.f && l.q != 'mine' && l.q != 'airfield').map(l => [l.q == 'harbor' ? 0 : null, (l.fs || [l.f]).filter(q => !/barcaza_isla|cutler_/.test(String(q[0])))]), k
  for (k in (VD.r.zonas || {})) VD.r.zonas[k].m.forEach(q => { if (q[3] == 'p') l.push([null, [['apocalypse:' + VZ_PIEZAS[q[0]][0], q[1], q[2]]]]) })      // los edificios propios de cada ciudad, después de los de la historia
  l.forEach(e => {
    var a = { n: e[0], lote: [], borde: [] }, ya = {}, ps = e[1].map(q => { var m = vdMulti(lv, String(q[0])); return m == null ? null : [q[1], q[2], Number(m.getDimX()), Number(m.getDimZ())] }).filter(q => q)
    ps.forEach(q => { var i, j; for (i = 0; i < q[2]; i++) for (j = 0; j < q[3]; j++) { ya[(q[0] + i) + ',' + (q[1] + j)] = 1; if (a.n === null) a.lote.push([q[0] + i, q[1] + j]) } })
    ps.forEach(q => { var i, j, c; for (i = -1; i <= q[2]; i++) for (j = -1; j <= q[3]; j++) { c = (q[0] + i) + ',' + (q[1] + j); if (ya[c]) continue; ya[c] = 1; if (VD.g.calle(q[0] + i, q[1] + j) && !vdMoja(q[0] + i, q[1] + j)) a.borde.push([q[0] + i, q[1] + j]) } })
    if (a.borde.length) o.push(a)
  }); return o
}
// Todo lo que se empareja: Larkin, el río del puerto y los edificios y calles con ruta. Cuando a Lost Cities le falta la altura de un solo chunk, la lee otra vez y reescribe los nueve de su grupo de 3 x 3, también los que ya tenían la nuestra.
// Por eso van primero los grupos enteros, sin altura (null): solo leerlos ya evita que venzan
function vdNivelTodo(lv, k) {
  var l = (k && k.v ? vdNivelLista(lv, k) : []).concat(vdNivelRio(lv)), dim = vdPerfil(lv).getType(), ya = {}, o = [], g = n => { var s = n < 0 ? -1 : 1, b = Math.floor(Math.abs(n) / 3) * 3; return [0, 1, 2].map(i => (b + i) * s) }
  if (VD.r && VD.r.niv) { VD.nivelP = vdPerfil(lv); VD.r.niv.forEach(q => { l.push([new VD_CC(dim, q[0], q[1]), vnAlto(q[2])]) }) }
  l.forEach(q => { var x = g(Number(q[0].chunkX())), z = g(Number(q[0].chunkZ())), c = x[1] + ',' + z[1]; if (ya[c]) return; ya[c] = 1; x.forEach(a => { z.forEach(b => { o.push([new VD_CC(dim, a, b), null]) }) }) })
  return o.concat(l)
}
// Lost Cities tira toda su memoria, con las alturas que se le pusieron, al elegir el punto de inicio de un mundo nuevo y cuando alguien sale de una partida en red local. Lo que construya después sale con la altura natural:
// las manzanas del borde quedan partidas en dos niveles. Si los datos ya no son los que se llenaron, se llenan los nuevos. Las cuentas hechas en el medio se borran aparte, con 'limpia'.
function vdRenivela(lv) { var otra = VD.vias && VD.viasP != vdPerfil(lv); if (otra) vdQuitaVias(lv); return vdRenivelaYa(lv) || !!otra }   // las vías quitadas se pierden igual que las alturas, en el mismo momento
function vdRenivelaYa(lv) { if (!VD.nivel || VD.nivelP == vdPerfil(lv)) return false; var k = VD.antes ? VD.antes.k : VD.r && VD.r.larkin; VD.nivel = vdNivelTodo(lv, k); if (!VD.nivel.length) return false; VD.nivelI = 0; vdNivela(true); return true }
// ---------- sin las vías de Lost Cities ----------
// Lost Cities reparte sus estaciones en una grilla fija de todo el mundo y las dibuja después de los edificios, aunque el lote esté reservado: la de superficie vacía todo lo que tiene encima y la subterránea sube una escalera hasta la calle.
// Se le dice, chunk por chunk y antes de que construya, que ahí no hay vía: en todo el círculo de Larkin, en las casas sueltas y en los demás edificios fijos. Una estación de afuera cuyo andén o bajada entraría se quita entera; el túnel que llega termina en el borde.
// La vía de Larkin (a_valle_via.js) no es de Lost Cities y no cambia. lotes: [cx, cz, ancho, fondo]
function vdViasFuera(c, radio, lotes, sx, sz) {
  var si = {}, o = [], R = Math.ceil(radio / 16) + 1, p = (x, z) => { if (!si[x + ',' + z]) { si[x + ',' + z] = 1; o.push([x, z]) } }, x, z, i, n, h = Math.floor(sx / 2) - 1
  if (c) for (x = -R; x <= R; x++) for (z = -R; z <= R; z++) if (x * x + z * z <= R * R) p(Number(c[0]) + x, Number(c[1]) + z)
  lotes.forEach(l => { var a, b; for (a = -1; a <= l[2]; a++) for (b = -1; b <= l[3]; b++) p(l[0] + a, l[1] + b) })
  // cada estación ocupa su chunk y hasta `h` a cada lado, de este a oeste
  for (i = 0, n = o.length; i < n; i++) { z = o[i][1]; if (vlResto(z + 1, sz) != 0) continue; for (x = o[i][0] - h; x <= o[i][0] + h; x++) if (vlResto(x + 1, sx) == 0) vdFila(p, x, z, h) }
  return o
}
function vdFila(p, x, z, h) { for (var i = -h; i <= h; i++) p(x + i, z) }
function vlResto(a, b) { return ((a % b) + b) % b }
function vdSinVias(lv, k, lista) {
  try {
    var pv = vdPerfil(lv), pr = pv.getProfile(), dim = pv.getType(), l = k ? k.m.map(m => [m[1], m[2], m[5], m[6]]) : []
    ;(lista || []).forEach(q => { var m = vdMulti(lv, q[0]); l.push([Number(q[1]), Number(q[2]), m ? Number(m.getDimX()) : 1, m ? Number(m.getDimZ()) : 1]) }); vdViaCalles().forEach(q => { l.push([q[0], q[1], 1, 1]) })
    VD.vias = vdViasFuera(k && k.f ? k.c : null, Number(global.CIUDAD_RADIO || 289), l, Number(pr.RAILWAY_SPACING_EAST_WEST) || 10, Number(pr.RAILWAY_SPACING_NORTH_SOUTH) || 10).map(q => new VD_CC(dim, q[0], q[1]))
    vdQuitaVias(lv)
  } catch (e) { console.error('[Apocalypse] Larkin: could not clear the Lost Cities railways. ' + e) }
}
function vdQuitaVias(lv) { VD.viasP = vdPerfil(lv); (VD.vias || []).forEach(c => { VD_Vias.removeRailChunkType(c) }) }
// Lost Cities olvida lo calculado, y las ciudades, los edificios y las calles fijas pasan a ser las de ahora.
// Nunca con City.cleanCache(): toma la clase City, deja esas listas en null y espera la memoria de estilos. El hilo que genera terreno y tiene una parte de esa memoria pide la clase para volver a llenar las listas, y se esperan para siempre: el mundo se congela.
// Acá las listas nuevas se arman enteras y se cambian de una vez, sin pasar por null y sin tomar la clase. Así ningún hilo tiene que volver a llenarlas, y lo que queda es vaciar memorias sin retener nada que otro espere.
var VD_Campos = Java.loadClass('org.apache.commons.lang3.reflect.FieldUtils'), VD_Mapa = Java.loadClass('java.util.HashMap'), VD_Gson = Java.loadClass('com.google.gson.Gson'), VD_Parte = Java.loadClass('mcjty.lostcities.worldgen.lost.City$PreDefBuildingOffset')
function vdOlvida(lv) { vdPonFijas(lv); VD_Campos.readStaticField(VD_City, 'CITY_STYLE_CACHE', true).clear(); VD_Bloques.cleanCache(); VD_Info.cleanCache() }
// las mismas cuentas que City.getPredefinedCity, calculateMap y calculateOccupied
function vdFijas(lv) {
  var f = { predefinedCityMap: new VD_Mapa(), predefinedBuildingMap: new VD_Mapa(), predefinedStreetMap: new VD_Mapa(), OCCUPIED_CHUNKS_BUILDING: new VD_Mapa() }, parte = new VD_Gson().getAdapter(VD_Parte), it = VD_Reg.PREDEFINED_CITIES.getIterable().iterator(), c, k
  var chunk = (d, x, z) => new VD_CC(d, x | 0, z | 0)
  while (it.hasNext()) {
    c = it.next(); k = { d: c.getDimension(), x: Number(c.getChunkX()), z: Number(c.getChunkZ()) }; f.predefinedCityMap.put(chunk(k.d, k.x, k.z), c)
    c.getPredefinedStreets().forEach(q => { f.predefinedStreetMap.put(chunk(k.d, k.x + Number(q.relChunkX()), k.z + Number(q.relChunkZ())), q) })
    c.getPredefinedBuildings().forEach(q => { f.predefinedBuildingMap.put(chunk(k.d, k.x + Number(q.relChunkX()), k.z + Number(q.relChunkZ())), q) })
  }
  f.predefinedBuildingMap.forEach((donde, q) => {
    var m = q.multi() ? vdMulti(lv, String(q.building())) : null, w = m ? Number(m.getDimX()) : 1, d = m ? Number(m.getDimZ()) : 1, a, b, e = { building: String(q.building()), relChunkX: Number(q.relChunkX()), relChunkZ: Number(q.relChunkZ()), multi: q.multi() == true, preventRuins: q.preventRuins() == true }
    for (a = 0; a < w; a++) for (b = 0; b < d; b++) f.OCCUPIED_CHUNKS_BUILDING.put(donde.offset(a, b), parte.fromJson(JSON.stringify({ building: e, offsetX: a, offsetZ: b })))      // el registro PreDefBuildingOffset es privado: se arma desde su texto
  })
  f.OCCUPIED_CHUNKS_STREET = f.predefinedStreetMap; return f
}
function vdPonFijas(lv) {
  var pv = vdPerfil(lv), c = new VD_CC(pv.getType(), 0, 0), f, k
  // si otro hilo está llenando una lista por primera vez, que termine antes: si no, escribiría la suya, vieja, encima de la nueva. Con todas llenas ya no escribe nadie
  VD_Reg.loadPredefinedStuff(lv); VD_City.getPredefinedCity(lv, c); VD_City.getPredefinedBuildingAtTopLeft(lv, c); VD_City.getPredefinedStreet(lv, c); VD_City.isChunkOccupied(pv, c)
  f = vdFijas(lv); for (k in f) VD_Campos.writeStaticField(VD_City, k, f[k], true)
}
// por dónde sale la vía del pueblo, al norte y al sur: sin edificios al azar en el camino
function vdCorredor() { var o = [], x, z; for (x = -11; x <= -9; x++) for (z = 13; z <= 16; z++) { o.push([x, z]); o.push([x, -z]) } return o }
// el trazado hasta Vandermark: por la punta que mira hacia allá y, si de ese lado no hay paso, por la otra
function vdVia(C, inf) {
  var k = VD.r.larkin, m, x, va, s0; if (!k || !k.v || k.via === null || k.via === undefined) return
  m = VD.r.lugares.filter(l => l.q == 'mill' && l.f)[0]; m = m ? [m.x, m.z] : VD.r.pueblos.mills; if (!m || !m.length) return; x = (k.c[0] - 9) * 16; s0 = m[1] >= k.c[1] * 16 ? 1 : -1
  // un edificio fijo a menos de 5 bloques del eje, también en el campo: ahí están las casas sueltas de Larkin. Las calles y el campo por donde pasa una ruta (2) también están en VD.usados, y esos se pueden cruzar
  var ruta = (VD.g && VD.g.usadas) || {}, lote = (VD.g && VD.g.lote) || {}, tapado = (x0, z0, x1, z1) => {
    for (var a = Math.floor((Math.min(x0, x1) - 5) / 16); a <= Math.floor((Math.max(x0, x1) + 5) / 16); a++) for (var b = Math.floor((Math.min(z0, z1) - 5) / 16); b <= Math.floor((Math.max(z0, z1) + 5) / 16); b++) if (lote[a + ',' + b] || (VD.usados && VD.usados[a + ',' + b] && VD.usados[a + ',' + b] != 2 && !ruta[a + ',' + b])) return true
    return false
  }
  // primero sin tocar ninguna ciudad, por las dos puntas; si no se puede, cruzando la que está pegada a Larkin; y si los edificios fijos cierran todo, por el campo sin mirarlos, antes que un mundo sin vía
  va = n => {
    if (n > 5) { console.warn('[Apocalypse] valle: la vía no encontró paso hasta Vandermark'); return }
    var s = n % 2 ? -s0 : s0
    if (!k.m.some(q => q[3] == 'via' && q[2] == k.c[1] + (s > 0 ? 9 : -11))) { va(n + 1); return }
    vlViaP(C, VD.g, [x, s > 0 ? (k.c[1] + 12) * 16 - 10 : (k.c[1] - 11) * 16 + 9], [x, s > 0 ? (k.c[1] + 17) * 16 : (k.c[1] - 16) * 16 - 1], s, m, VD.r.caminos, p => { if (!p) { va(n + 1); return } VD.r.via = { via: 1, s: s, p: p }; vdViaCiudad(C, inf) }, n > 3 ? null : tapado, n == 2 || n == 3)
  }
  va(0)
}
// los chunks de ciudad que pisa la vía fuera del corredor de Larkin, [cx, cz, nivel, calle]: quedan sin edificio (vdAplica), y la vía va ahí a la altura de la calle
function vdViaCiudad(C, inf) {
  var v = VD.r.via, c = VD.r.larkin.c, ya = {}, l = [], niv = {}, calle = (VD.g && VD.g.calle) || (() => 0); (VD.r.niv || []).forEach(q => { niv[q[0] + ',' + q[1]] = q[2] })
  vvCeldas(v.p).forEach(q => { for (var a = -5; a <= 5; a += 5) for (var b = -5; b <= 5; b += 5) { var x = Math.floor((q[0] + a) / 16), z = Math.floor((q[1] + b) / 16), e = x + ',' + z; if (ya[e]) continue; ya[e] = 1; if (Math.abs(z - c[1]) > 16 || x - c[0] < -11 || x - c[0] > -9) l.push([x, z]) } })
  v.calles = []; if (!inf) return
  C.luego([C.partes(l.length, 4, i => {
    var x = l[i][0], z = l[i][1], e = x + ',' + z, ci = vdInfo(inf, x, z), n; if (ci == null || !ci.isCity()) return
    n = niv[e]; v.calles.push([x, z, n === undefined ? Number(ci.getCityLevel()) : n, calle(x, z) ? 1 : 0]); VD.usados[e] = 1      // ninguna pieza de las zonas se apoya ahí
  }), () => { if (v.calles.length) console.info('[Apocalypse] valley railway: ' + v.calles.length + ' town chunks kept clear for the track') }])
}
function vdViaCalles() { return (VD.r && VD.r.via && VD.r.via.calles) || [] }
// las alturas: adentro del pueblo, la del pueblo; donde cruza un camino, la del camino, para que el auto pase
function vdViaAlto() {
  var v = VD.r.via, k = VD.r.larkin, l, ix, ti, fijo = {}, i, c; if (!v) return
  l = vvCeldas(v.p); ix = vrIndice(VD.r.caminos); ti = VD.r.caminos.map(q => q.t); for (i = 0; i <= 5; i++) fijo[i] = vnPiso(k.via) + 1
  var ciu = {}; vdViaCalles().forEach(q => { ciu[q[0] + ',' + q[1]] = vnPiso(q[2]) + 1 }); l.forEach((q, n) => { var y = ciu[Math.floor(q[0] / 16) + ',' + Math.floor(q[1] / 16)]; if (y !== undefined) fijo[Math.round(n / 16)] = y })
  l.forEach((q, n) => { if (n < 96 || ciu[Math.floor(q[0] / 16) + ',' + Math.floor(q[1] / 16)] !== undefined) return; c = ix[Math.floor(q[0] / 16) + ',' + Math.floor(q[1] / 16)]; c = c && vrColumna(c, ti, q[0], q[1]); if (c && c[1] < 1) fijo[Math.round(n / 16)] = c[2] })
  // el tren: el primer lugar donde el piso queda parejo de punta a punta, que un vagón no puede ir en una cuesta
  var cruda = v.h, cruces = vrCruces(l), ys; v.h = vvPerfil(cruda, fijo); c = vdTren(l, v.h, ix, ti, cruda); if (!c) return
  for (var n = 0; n < c.length; n++) {
    var f = Object.assign({}, fijo), q = c[n], h; for (i = Math.floor((q[0] - q[2] - q[3]) / 16); i <= Math.ceil((q[0] + q[3]) / 16); i++) f[i] = q[1] + 1
    h = vvPerfil(cruda, f); ys = vvAlturas(l, h, cruces); for (i = q[0] - q[2]; i <= q[0] && ys[i] == ys[q[0]]; i++); if (i <= q[0]) continue
    v.h = h; l = l[q[0]]; VD.r.tren = { x: l[0], z: l[1], g: l[3] < 0 ? 0 : l[2] > 0 ? 1 : l[3] > 0 ? 2 : 3, y: ys[q[0]] + 1 }; console.info('[Apocalypse] freight train at ' + l[0] + ', ' + VD.r.tren.y + ', ' + l[1]); return
  }
  console.warn('[Apocalypse] freight train: none of the ' + c.length + ' stretches of this line stays level, left out')
}
// dónde va el tren de carga (a_carguero_datos.js), si está instalado: una lista de [bloque del eje, altura, largo, margen], del mejor lugar al peor
function vdTren(l, h, ix, ti, cruda) {
  if (!global.TREM_DE_CARGA) return null; var L = 0, r; global.TREM_DE_CARGA.forEach(e => { L += e.length })
  var malo = i => {
    var c = l[i], a, x, z, q; if (i % 4) return false
    for (a = -8; a <= 8; a += 8) { x = c[0] + a * c[3]; z = c[1] + a * c[2]; q = vlIndice(VD.g, x, z); if (VD.g.agua[q] || VD.g.ciudad[q] || (VD.r.sobre && VD.r.sobre.cordon && a == 0 && i % 16 == 0 && vhCerca([x, z], VD.r.sobre.cordon, 14))) return true; q = ix[Math.floor(x / 16) + ',' + Math.floor(z / 16)]; if (q && vrColumna(q, ti, x, z)) return true }
    return false
  }
  r = vvTren(l, h, malo, L, cruda); if (!r.length) { console.warn('[Apocalypse] freight train: no straight level stretch of ' + L + ' blocks on this line'); return null } return r.map(q => [q[0], q[1], L, q[2]])
}
var VD_LEJOS = 1800000                                           // la ciudad que solo lleva la lista de los demás edificios fijos: fuera de todo, radio 1
// Para Lost Cities, los chunks al este, al sur y al sudeste de un edificio fijo de varios chunks siempre son ciudad (City.getCityFactor), aunque la pieza mida uno de fondo: en el campo aparecía ahí otro edificio, encima de la ruta.
// Una pieza así (q[4]) entra chunk por chunk, como edificios sueltos. Devuelve [[id, cx, cz, de varios chunks]]
function vdTrozos(lv, q) {
  var m = q[4] ? vdMulti(lv, q[0]) : null, w = m ? Number(m.getDimX()) : 2, d = m ? Number(m.getDimZ()) : 2, o = [], a, b; if (w > 1 && d > 1) return [[q[0], q[1], q[2], true]]
  for (a = 0; a < w; a++) for (b = 0; b < d; b++) o.push([String(m.getBuilding(a, b)), q[1] + a, q[2] + b, false]); return o
}
function vdAplica(lv, lista, larkin) {                           // lista: [id, cx, cz, no arruinar, en el campo], sin Larkin, que entra sola
  VD_LC.lostCitiesImp.getLostInfo(lv)                            // si Lost Cities tiene pendiente su limpieza de apertura, que sea ahora y no después de llenar las listas
  var k = larkin || (VD.antes ? VD.antes.k : VD.r ? VD.r.larkin : null), li, todo = lista; VD.nivel = vdNivelTodo(lv, k); if (VD.nivel.length) { VD.nivelI = 0; vdNivela(true) } else VD.nivel = null
  vdSinVias(lv, k, lista)
  var pon = (c, x, z, l) => { c.clear(); l.forEach(q => { vdTrozos(lv, q).forEach(t => { c.add(new VD_Fijo(t[0], t[1] - x, t[2] - z, t[3], q[3])) }) }) }
  if (k && k.f) pon(vdFunda(lv, 'apocalypse:larkin', k.c[0], k.c[1], global.CIUDAD_RADIO || 289, 'apocalypse:larkin_center', k.v ? vdCorredor().concat(vdViaCalles().map(q => [q[0] - k.c[0], q[1] - k.c[1]])) : null), k.c[0], k.c[1], vdFijosLarkin(k)); else if (k) todo = vdFijosLarkin(k).concat(lista)
  ;(VD.r && VD.r.fijas || []).forEach(q => { vdFunda(lv, q[0], q[1], q[2], q[3], q[4]) })
  pon(vdFunda(lv, 'apocalypse:valle_fijos', VD_LEJOS, VD_LEJOS, 1, 'lcmt:citystyle_standard', vdPasoCalles(VD_LEJOS, VD_LEJOS)), VD_LEJOS, VD_LEJOS, todo)
  VD_Reg.loadPredefinedStuff(lv); VD_Reg.PREDEFINED_CITIES.reset(); VD_Reg.PREDEFINED_CITIES.loadAll(lv); vdOlvida(lv)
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
function vdSinMeteoros(lv, k) { var n = vdAnula(lv, k, 'ae2:meteorite', ['ae2:meteorite'], 5); if (n) console.info('[Apocalypse] Larkin: ' + n + ' meteorito(s) anulado(s)'); return n }
// Una torre de radio natural caería atravesando los edificios de Larkin. La del pueblo va en un baldío, siempre (inicio_seguro.js)
function vdSinTorres(lv, k) { try { var n = vdAnula(lv, k, 'radiotowers:radiotower', ['radiotowers:radiotower', 'radiotowers:radiotower_2'], 0); if (n) console.info('[Apocalypse] Larkin: ' + n + ' natural radio tower spot(s) cleared'); return n } catch (e) { console.error('[Apocalypse] Larkin, radio towers: ' + e); return 0 } }
// Las estructuras de Minecraft y de otros mods (rascacielos, torres, ruinas, casas, autos) se construyen después que la ciudad, encima de los edificios. Y donde cae una aldea o una de avoidStructures (defaultconfigs/lostcities-server.toml),
// Lost Cities deja el terreno natural y borra la manzana, aunque esté reservada. Se anulan todas las que salen a la superficie y tocan Larkin; las de bajo tierra (minas, ruinas enterradas) quedan
function vdDeArriba(e) { var p = String(e.step()).toUpperCase(); return p.indexOf('UNDERGROUND') < 0 && p.indexOf('STRONGHOLDS') < 0 }
function vdConjuntos(lv) {                                        // { conjunto: [estructuras de superficie] }
  var ra = lv.registryAccess(), cs = ra.registryOrThrow(VD_Regs.STRUCTURE_SET), es = ra.registryOrThrow(VD_Regs.STRUCTURE), o = {}
  cs.keySet().forEach(id => { var l = []; cs.get(id).structures().forEach(q => { var e = q.structure().value(); if (vdDeArriba(e)) l.push(String(es.getKey(e))) }); if (l.length) o[String(id)] = l })
  return o
}
// ¿la caja de la estructura pisa el círculo del pueblo o una casa suelta? Con un chunk de margen: ahí Lost Cities tampoco empareja el terreno
function vdPisa(k, s) {
  if (s == null || !s.isValid()) return false
  var q = s.getBoundingBox(), x0 = Number(q.minX()) - 16, x1 = Number(q.maxX()) + 16, z0 = Number(q.minZ()) - 16, z1 = Number(q.maxZ()) + 16, cx = k.c[0] * 16 + 8, cz = k.c[1] * 16 + 8, R = Number(global.CIUDAD_RADIO || 289), dx = Math.max(x0 - cx, 0, cx - x1), dz = Math.max(z0 - cz, 0, cz - z1)
  return dx * dx + dz * dz <= R * R || k.m.some(m => x0 < (m[1] + m[5]) * 16 && x1 >= m[1] * 16 && z0 < (m[2] + m[6]) * 16 && z1 >= m[2] * 16)
}
function vdSinEvitadas(lv, k) {
  var o = [], conj, todas = vdConjuntos(lv); for (conj in todas) { try { var n = vdAnula(lv, k, conj, todas[conj], 8, s => vdPisa(k, s)); if (n) o.push(conj + ' ' + n) } catch (e) { console.error('[Apocalypse] Larkin, ' + conj + ': ' + e) } }   // una estructura mide hasta 8 chunks desde donde empieza
  if (o.length) console.info('[Apocalypse] Larkin: structures cleared: ' + o.join(', ')); return o.length
}
// Lo mismo para los edificios fijos de las demás ciudades y del campo, pieza por pieza: ninguna estructura de superficie encima. Y ningún portal en ruinas dentro de una ciudad, que caía en la calle con su lava.
// Va antes de leer las estructuras que el papel usa como lugares (vdSueltas), para que no cuente una que ya no está. Un conjunto por paso y después un chunk por paso. Donde ya nació el terreno no se toca nada
// solo: nada más que los edificios de esa zona
function vdDespeja(C, lv, solo) {
  var P = [], R = Number(global.CIUDAD_RADIO || 289), k = VD.antes && VD.antes.k, z, todas = vdConjuntos(lv), n = {}, gs = lv.getChunkSource().getGeneratorState(), sem = gs.getLevelSeed(), ra = lv.registryAccess()
  var pieza = (x, z0, w, d) => { if (!k || Math.max(Math.abs(x - k.c[0]), Math.abs(z0 - k.c[1])) * 16 > R - 48) P.push([x, z0, w, d]) }      // Larkin ya se despejó al nacer el mundo
  if (!solo) VD.r.lugares.forEach(l => { if (l.f && !l.p) (l.fs || [l.f]).forEach(f => { var m = vdMulti(lv, String(f[0])); if (m != null) pieza(f[1], f[2], Number(m.getDimX()), Number(m.getDimZ())) }) })
  for (z in (VD.r.zonas || {})) if (!solo || z == solo) VD.r.zonas[z].m.forEach(q => { pieza(q[1], q[2], VZ_PIEZAS[q[0]][2], VZ_PIEZAS[q[0]][3]) })
  if (solo && VD.r.represa) { var re = VD.r.represa; if (re[2]) pieza((re[0] - 31) / 16, re[1] / 16, 2, 6); else pieza(re[0] / 16, re[1] / 16, 6, 2) }
  var pisa = b => { var x0 = Number(b.minX()) - 16, x1 = Number(b.maxX()) + 16, z0 = Number(b.minZ()) - 16, z1 = Number(b.maxZ()) + 16; return P.some(q => x0 < (q[0] + q[2]) * 16 && x1 >= q[0] * 16 && z0 < (q[1] + q[3]) * 16 && z1 >= q[1] * 16) }
  C.luego(Object.keys(todas).map(conj => () => {
    var pl = ra.registryOrThrow(VD_Regs.STRUCTURE_SET).get(new VD_RL(conj)).placement(), portal = conj == 'minecraft:ruined_portals', l = [], ya = {}, S, a, b; if (!pl.getPotentialStructureChunk || (solo && portal)) return
    var mira = (x, z0) => { var p = pl.getPotentialStructureChunk(sem, x, z0), c = Number(p.x) + ',' + Number(p.z); if (ya[c]) return; ya[c] = 1; if (!pl.isStructureChunk || pl.isStructureChunk(gs, Number(p.x), Number(p.z))) l.push([Number(p.x), Number(p.z)]) }
    S = Math.max(1, Math.min(16, Number(pl.spacing())))
    if (portal) { S = Math.max(4, Number(pl.spacing())); for (a = -300; a < 300 + S; a += S) for (b = -200; b < 200 + S; b += S) mira(a, b); l = l.filter(q => [[0, 0], [1, 0], [0, 1], [-1, 0], [0, -1]].some(e => vdCelda('ciudad', q[0] + e[0], q[1] + e[1]))) }
    else { P.forEach(q => { for (a = q[0] - 8; a < q[0] + q[2] + 8 + S; a += S) for (b = q[1] - 8; b < q[1] + q[3] + 8 + S; b += S) mira(a, b) }); l = l.filter(c => P.some(q => c[0] >= q[0] - 8 && c[0] < q[0] + q[2] + 8 && c[1] >= q[1] - 8 && c[1] < q[1] + q[3] + 8)) }
    var que = todas[conj].map(e => ra.registryOrThrow(VD_Regs.STRUCTURE).get(new VD_RL(e))).filter(e => e != null)
    C.luego([C.partes(l.length, 1, i => {
      if (vdHecho(lv, l[i][0], l[i][1])) return
      vdComienzos(lv, l, i, 0)
      var c = lv.getChunkSource().getChunk(l[i][0], l[i][1], VD_Est.STRUCTURE_STARTS, true); if (c == null || c.getStatus().isOrAfter(VD_Est.FEATURES)) return
      que.forEach(e => { var s = c.getStartForStructure(e); if (s != null && s.isValid() && (portal || pisa(s.getBoundingBox()))) { c.setStartForStructure(e, VD_Inicio.INVALID_START); n[conj] = (n[conj] || 0) + 1 } })
    })])
  }).concat([() => { var o = Object.keys(n).map(c => c + ' ' + n[c]); if (o.length) console.info('[Apocalypse] valley: structures cleared from towns: ' + o.join(', ')) }]))
}
// anula los comienzos de una estructura en Larkin y hasta `mas` chunks afuera, antes de que nadie los construya. toca(comienzo): cuáles; sin eso, todos
function vdAnula(lv, k, conj, ests, mas, toca) {
  var ra = lv.registryAccess(), ser = ra.registryOrThrow(VD_Regs.STRUCTURE_SET).get(new VD_RL(conj)), que = ests.map(e => ra.registryOrThrow(VD_Regs.STRUCTURE).get(new VD_RL(e))).filter(e => e != null), src = lv.getChunkSource(), R = Math.ceil((global.CIUDAD_RADIO || 289) / 16) + mas, ya = {}
  if (ser == null || !que.length) return 0
  var gs = src.getGeneratorState(), pl = ser.placement(), a, b, p, c, n = 0, S; if (!pl.getPotentialStructureChunk) return 0   // las fortalezas van en anillos, bajo tierra
  S = Math.max(4, Math.min(16, Number(pl.spacing())))              // de a un cuadro, sin saltarse ninguno, y también el borde
  for (a = -R; a < R + S; a += S) for (b = -R; b < R + S; b += S) {
    p = pl.getPotentialStructureChunk(gs.getLevelSeed(), k.c[0] + a, k.c[1] + b); if (ya[p.x + ',' + p.z]) continue; ya[p.x + ',' + p.z] = 1
    if (Math.max(Math.abs(p.x - k.c[0]), Math.abs(p.z - k.c[1])) > R) continue
    if (vdHecho(lv, p.x, p.z)) continue
    c = src.getChunk(p.x, p.z, VD_Est.STRUCTURE_STARTS, true); if (c == null || c.getStatus().isOrAfter(VD_Est.FEATURES)) continue
    var van = que.filter(e => !toca || toca(c.getStartForStructure(e))); van.forEach(e => { c.setStartForStructure(e, VD_Inicio.INVALID_START) }); if (van.length) n++
  }
  return n
}
function vdAplicaTodo(server) { var o = []; VD.r.lugares.forEach(l => { if (l.f && !l.p) (l.fs || [l.f]).forEach(f => { o.push([f[0], f[1], f[2], true]) }) }); var z = VD.r.zonas, k; for (k in z) z[k].m.forEach(q => { o.push(['apocalypse:' + paredeDaRegiao(VZ_PIEZAS[q[0]][0], k), q[1], q[2], true, q[3] == 'c']) }); vdAplica(server.overworld(), o) }
// ---------- guardar, leer, mandar ----------
// los hallazgos de ruta (a_valle_hallazgos.js), si están instalados: su lista la define a_achados_datos.js
function vdHallazgos(C, lv) {
  if (!global.ACHADOS_DE_ESTRADA) return
  vhPlanP(C, VD.r, VD.g, (Math.abs(Number(vdPerfil(lv).getSeed())) % 1000003) + 977, global.ACHADOS_DE_ESTRADA, (x, z) => VD.mira.alto(x, z), l => { VD.r.hallazgos = l; console.info('[Apocalypse] valle: ' + l.length + ' hallazgos de ruta') })
}
function vdGuarda(C, server, h) {
  var pd = server.persistentData, g = VD.g, s = '', a = '', t
  C.luego([C.partes(g.nz, 4, j => { s += vcFila(g, j) }), C.partes(h.length, 200, i => { a += vcAlto(h[i]) }), C.partes(VD.r.caminos.length, 2, i => { var c = VD.r.caminos[i]; c.h = vrPerfil(c.h); if (c.f) { c.h = vrFija(c.h, vrMuestras(c.p, 16), c.f); delete c.f } }), () => { vdViaAlto() }, C.cuida('road finds', () => { vdHallazgos(C, server.overworld()) }), () => {
  t = vcParte(s, 30000).map(q => ['c', q]).concat(vcParte(a, 30000).map(q => ['a', q]), vcParte(JSON.stringify(VD.r), 30000).map(q => ['j', q]))
  pd.putInt('apoc_valle_v', VD.V); pd.putInt('apoc_valle_n', t.length); t.forEach((q, i) => { pd.putString('apoc_valle_' + i, q[0] + q[1]) }); VD.textos = t.map(q => q[0] + q[1])
  }])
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

ServerEvents.loaded(event => { VD.C = null; VD.falta = 0; VD.calma = null; VD.nivel = null; VD.vias = null; VD.limpia = 0; VD.mundo = null; VD.otra = false; VD.viejo = false; VD.rotos = null; VD.r = null; VD.usados = {}; try { VD.naciendo = false; vdRecuerda(event.server); if (vdLee(event.server)) vdAplicaTodo(event.server); else { if (VD.antes) vdAplica(event.server.overworld(), []); vdEmpieza(event.server) }; vrPrepara() } catch (e) { console.error('valle: ' + e + ' ' + (e.stack || '')); VD.C = null } })
PlayerEvents.loggedIn(event => { vdManda(event.player) })
// Al terminar el valle entran los demás edificios fijos, y Lost Cities tiene que olvidar lo que ya había calculado. Se espera un momento sin chunks de Larkin a medio generar; a los 30 segundos alcanza con los que están a la vista
function vdVigila(server) {
  var n = server.getTickCount(), lv = server.overworld()
  if (VD.falta && (VD.falta == 1 || n % 20 == 0) && VD.r) { if (!vdPorNacer(server, VD.falta < 30 ? 2 : 1) || VD.falta > 300) { VD.falta = 0; vdAplicaTodo(server) } else VD.falta++ }
  if (n % 20 == 0 && vdRenivela(lv)) VD.limpia = 1
  if (VD.limpia && n % 20 == 0) { if (!vdPorNacer(server, 2) || VD.limpia > 30) { VD.limpia = 0; vdOlvida(lv); vdCalla(lv, true) } else VD.limpia++ }
  if (VD.nivel && (VD.nivelI > 0 || Date.now() - VD.nivelT > VD_CADA)) vdNivela(Date.now() - VD.nivelT > 2.5 * VD_CADA)
  if (!VD.calma || !VD.calma.length) return
  if (Date.now() - VD.calmaT > 2.5 * VD_CADA) vdCalla(lv, true)       // el juego estuvo en pausa: lo calculado ya venció
  else if (VD.calmaI > 0 || Date.now() - VD.calmaT > VD_CADA) vdCalla(lv, false)
}
// Al nacer, Lost Cities puede limpiar su memoria después de nuestro turno. Las otras dimensiones se cargan enseguida, antes del primer chunk: es el momento de emparejar las alturas y vaciar las explosiones otra vez. Lo llama startup_scripts/valle_nace.js
global.valleOtra = () => { if (VD.naciendo && VD.antes && VD.mundo) { if (vdRenivela(VD.mundo)) vdOlvida(VD.mundo); vdCalla(VD.mundo, true); vdRevisa(VD.mundo) } }
ServerEvents.tick(event => {
  try { vdVigila(event.server) } catch (e) { if (!VD.queja) { VD.queja = 1; console.error('valle, Larkin en calma: ' + e + ' ' + (e.stack || '')) } }
  if (!VD.C) return
  // deja aire: usa lo que sobra del tick, entre 2 y 18 ms; con alguien esperando frente al mapa, hasta 25; mientras todos miran la escena del comienzo, que tapa la pantalla, hasta 40
  var t = vdNanos(), resto = Number(event.server.getAverageTickTime()) - VD.uso, libre = VD.rapido ? 45 : vdEnEscena(event.server) ? Math.max(8, Math.min(40, 48 - resto)) : VD.apuro > event.server.getTickCount() ? 25 : Math.max(2, Math.min(18, 38 - resto))
  var a = t, b, f, sigue = true; VD.espera = false; VD.hasta = t + libre * 1e6; try { while (sigue && VD.C && (a - t) / 1e6 < libre) { f = VD.fase; VD.nueva = 0; sigue = VD.C.paso() && !VD.espera; if (VD.C && !VD.C.medio()) VD.nuevo = {}; b = vdNanos(); VD.tiempos[f] = (VD.tiempos[f] || 0) + (b - a) / 1e6; a = b } } catch (e) { console.error('valle, ' + VD.fase + ': ' + e + ' ' + (e.stack || '')); VD.C = null; VD.fase = 'error'; if (!VD.otra) { VD.otra = true; VD.viejo = true; console.warn('[Apocalypse] valle: se intenta una vez más, preguntando chunk por chunk'); vdEmpieza(event.server) } }   // sin esto, quien espera frente al mapa esperaría para siempre
  VD.hasta = 0; t = (vdNanos() - t) / 1e6; VD.uso = VD.uso * 0.95 + t * 0.05; VD.usoTotal += t; VD.ticks++; VD.peor = Math.max(VD.peor || 0, t)
  if (!VD.C) vrPrepara()
})
function vdEnEscena(server) { var n = 0, si = 0; server.players.forEach(p => { n++; if (global.cineOcupado && global.cineOcupado(p)) si++ }); return n > 0 && n == si }
function vdOtra(server, viejo) { VD.C = null; VD.r = null; VD.usados = {}; VD.viejo = viejo; vdRecuerda(server); vdOlvida(server.overworld()); VD.calmaT = 0; vdEmpieza(server); return 1 }
ServerEvents.commandRegistry(event => {
  var C = event.commands, A = event.arguments
  event.register(C.literal('valle').requires(s => s.hasPermission(2))
    .then(C.literal('estado').executes(ctx => { ctx.source.sendSystemMessage(Text.of('valle: ' + vdEstado())); return 1 }))
    .then(C.literal('nuevo').executes(ctx => vdOtra(ctx.source.server, false))).then(C.literal('viejo').executes(ctx => vdOtra(ctx.source.server, true)))   // vuelve a leer el mundo
    .then(C.literal('zonas').then(C.literal('si').executes(ctx => global.valleZonas(['mills']))).then(C.literal('no').executes(ctx => global.valleZonas([]))))   // antes de 'valle nuevo'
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
