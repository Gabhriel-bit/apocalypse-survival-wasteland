// priority: -12
// SÓ NO SERVIDOR DE TESTE. La historia avanza sola para jugadores de verdad: por una escena vista, por día, por llegar y por evento.
// No llama nunca a HWM.ciclo: si el reloj de historia_mundo.js no corre, falla.
function ihHizo(p, k) { return HWM.hecho(hwCtx(p), k) }
intSuite('historia_ciclo', c => [
  [0, () => {
    intPlataforma(c.server, IPX, IPY, IPZ, 34); intDia(c.server, 0, 2000)
    c.v.hl = global.histLugar; global.histLugar = (s, id) => id == 'escuela' ? { x: IPX + 1000, z: IPZ, hay: true, zf: IPZ + 6 } : { x: IPX + 9000, z: IPZ + 9000, hay: false, zf: IPZ + 9006 }
    c.v.oc = global.cineOcupado; global.cineOcupado = p => false
    c.v.a = intBot(c.server, 'ihana', IPX, IPY, IPZ); c.v.b = intBot(c.server, 'ihbeto', IPX + 3, IPY, IPZ)
    ;[c.v.a, c.v.b].forEach(p => { global.histOlvida(c.server, p) }); c.v.n = HW.n
  }],
  [45, () => {
    c.ok('el reloj de la historia corre para los dos', HW.n - c.v.n >= 4, HW.n - c.v.n); c.ok('sin hacer nada no avanza', !ihHizo(c.v.a, 'a1_turno'))
    var pd = c.v.a.persistentData; if (!pd.contains('apoc_cine')) pd.put('apoc_cine', NBT.compoundTag()); pd.getCompound('apoc_cine').putInt('bus', 1)
  }],
  [30, () => { c.ok('la escena vista cuenta', ihHizo(c.v.a, 'a1_turno')); c.ok('y solo para quien la vio', !ihHizo(c.v.b, 'a1_turno')); intDia(c.server, 1, 2000) }],
  [60, () => { c.ok('al otro día sigue sola', ihHizo(c.v.a, 'a1_june')); c.ok('y entrega el pan', intConta(c.v.a, 'minecraft:bread') >= 2, intConta(c.v.a, 'minecraft:bread')); global.histEvento(c.v.b, 'smoke_visto', 1) }],
  [40, () => { c.ok('un evento de otro script cuenta', ihHizo(c.v.b, 'smoke_see')); global.histLugar = (s, id) => id == 'escuela' ? { x: IPX, z: IPZ, hay: true, zf: IPZ + 6 } : { x: IPX + 9000, z: IPZ + 9000, hay: false, zf: IPZ + 9006 } }],
  [60, () => { c.ok('llegar a la escuela cuenta', ihHizo(c.v.a, 'a2_llega')); c.igual('sin errores de la historia', JSON.stringify(HW.err), '{}') }],
  [0, () => { global.histLugar = c.v.hl; global.cineOcupado = c.v.oc; [c.v.a, c.v.b].forEach(p => { global.histOlvida(c.server, p) }); ['ihana', 'ihbeto'].forEach(n => intSai(c.server, n)) }]
])
// Cada lugar de la historia está sobre su edificio. En un mundo recién creado el valle tarda un par de minutos: mientras tanto se espera, y no se guarda nada provisorio
intSuite('historia_lugares', c => [
  [0, () => {
    var calcula = !!VD.C, id, l, v
    for (id in HWM.lugares) {
      if (!HWM.lugares[id].valle) continue
      l = global.histLugar(c.server, id)
      if (calcula) { c.ok(id + ': con el valle a medias, su edificio o nada', l == null || l.hay); continue }
      v = VD.r.lugares.filter(q => q.id == HWM.lugares[id].valle)[0]
      if (!v || !v.f) { console.info('[LUGARES] ' + id + ': el valle no le encontró sitio; la historia usa marcadores simples') ; continue }   // no es una falla, pero tiene que verse
      if (v && v.f && !hwAvanzo(c.server, id)) c.ok(id + ': sobre su edificio', l != null && l.hay && Math.abs(l.x - v.x) < 1 && Math.abs(l.z - v.z) < 1, JSON.stringify(l))
    }
  }]
])
