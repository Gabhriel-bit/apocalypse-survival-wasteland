// priority: 40
// La parada y la plaza de Larkin sin árboles ni rocas. El terreno pone los del bioma en la tierra del lote cuando el edificio ya está: en la parada ocupan el lugar
// de la gente que hace fila y tapan la vista de quien despierta ahí; en la plaza tapan el punto donde se aparece y donde se vuelve de la muerte sin cama.
// Se sacan una sola vez, en cuanto el lote existe y antes de que alguien haya estado cerca.
// Los dos diseños no usan ninguno de estos bloques: sus árboles secos son de otra madera. Los demás lotes con tierra (jardines, baldíos) conservan los suyos.
var VP = { POR_TICK: 256, BORDE: 6, VIVIDO: 2400, INICIO: 5, hojas: null, troncos: null, nieve: null, lote: { parada: { pd: 'apoc_parada_limpia', t: null, listo: false }, plaza: { pd: 'apoc_plaza_limpia', t: null, listo: false } } }
var VP_AR = ['oak', 'spruce', 'birch', 'jungle', 'acacia', 'cherry', 'mangrove', 'dark_oak'], VP_LADOS = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]], VP_T = Java.loadClass('net.minecraft.world.level.levelgen.Heightmap$Types').WORLD_SURFACE
function vpHash(l) { var o = {}; l.forEach(n => { var b = Block.getBlock('minecraft:' + n); if (b != null) o[b.hashCode()] = 1 }); return o }
// el lote: [x, z, ancho, largo, altura de la primera capa libre], o null si no hay Larkin o es de un mundo sin niveles
function vpLote(uso) {
  var k = typeof VD != 'undefined' ? VD.antes ? VD.antes.k : VD.r ? VD.r.larkin : null : null, m = k && k.m ? k.m.filter(q => q[3] == uso)[0] : null, n
  if (!m || !k.v) return null
  n = k.v[Math.floor((m[1] - k.c[0]) / 4) + ',' + Math.floor((m[2] - k.c[1]) / 4)]
  return n === undefined ? null : [m[1] * 16, m[2] * 16, m[5] * 16, m[6] * 16, vnPiso(Number(n)) + 1]
}
function vpEmpieza(lv, l, uso) {
  VP.troncos = vpHash(VP_AR.map(a => a + '_log').concat(['mushroom_stem', 'red_mushroom_block', 'brown_mushroom_block', 'bee_nest', 'melon', 'pumpkin', 'bamboo', 'cactus', 'cocoa', 'mossy_cobblestone']))       // la última es la roca suelta de la taiga
  VP.hojas = vpHash(VP_AR.map(a => a + '_leaves').concat(['azalea_leaves', 'flowering_azalea_leaves', 'vine', 'mangrove_propagule'])); VP.nieve = vpHash(['snow', 'moss_carpet'])
  return { lv: lv, l: l, i: 0, troncos: VP.troncos, n: l[2] * l[3], cola: [], sacados: 0, aire: vrBloque('minecraft:air'), sigue: vpHash(VP_AR.map(a => a + '_log').concat(['mushroom_stem', 'red_mushroom_block', 'brown_mushroom_block'])), tierra: vrBloque('minecraft:' + (uso == 'parada' ? 'coarse_dirt' : 'grass_block')), mangle: Block.getBlock('minecraft:mangrove_log').hashCode(), raiz: Block.getBlock('minecraft:mangrove_roots').hashCode(), dirt: Block.getBlock('minecraft:dirt').hashCode(), roca: Block.getBlock('minecraft:mossy_cobblestone').hashCode() }
}
function vpHoja(st) { return VP.hojas[st.getBlock().hashCode()] === 1 && String(st).indexOf('persistent=true') < 0 }
// 18: avisa al cliente y no a los vecinos. Lo que quedaba apoyado encima (nieve) se va con el bloque
// raiz: lo sacado es un mangle, y sus vecinos pueden ser raíces suyas. tronco: qué madera era, para seguirla afuera del lote; las ramas también se tocan en diagonal
function vpSaca(t, x, y, z, raiz, tronco) {
  var p = new VR_Pos(x, y, z), a = new VR_Pos(x, y + 1, z), s = t.lv.getBlockState(a)
  t.lv.setBlock(p, t.aire, 18); t.sacados++
  if (VP.nieve[s.getBlock().hashCode()] === 1) t.lv.setBlock(a, t.aire, 18)
  VP_LADOS.forEach(d => { t.cola.push([x + d[0], y + d[1], z + d[2], raiz, tronco]) })
  if (tronco) for (var i = -1; i <= 1; i++) for (var j = -1; j <= 1; j++) for (var k = -1; k <= 1; k++) if (Math.abs(i) + Math.abs(j) + Math.abs(k) > 1) t.cola.push([x + i, y + j, z + k, false, tronco, true])
}
// una columna del lote, o un vecino de algo sacado. Fuera del lote se siguen las hojas de esas mismas copas y el resto del mismo tronco, para que no queden en el aire:
// un árbol nace entre dos chunks, la calle de al lado le borra la parte de abajo al armarse y acá se saca solo la mitad de adentro.
// Adentro, solo las raíces de mangle: la plaza tiene raíces propias, y se distinguen porque no tocan un mangle sacado
function vpPaso(t) {
  var l = t.l, q, x, y, z, st, h, b
  if (t.cola.length) {
    q = t.cola.pop(); x = q[0]; y = q[1]; z = q[2]
    if (y < l[4]) return true
    if (x >= l[0] && x < l[0] + l[2] && z >= l[1] && z < l[1] + l[3]) { if (q[3] && t.lv.getBlockState(new VR_Pos(x, y, z)).getBlock().hashCode() == t.raiz) vpSaca(t, x, y, z, true); return true }       // lo demás ya lo mira su columna
    if (x < l[0] - VP.BORDE || z < l[1] - VP.BORDE || x >= l[0] + l[2] + VP.BORDE || z >= l[1] + l[3] + VP.BORDE) return true
    st = t.lv.getBlockState(new VR_Pos(x, y, z)); h = st.getBlock().hashCode()
    if (q[4] && h == q[4]) vpSaca(t, x, y, z, false, h); else if (!q[5] && vpHoja(st)) vpSaca(t, x, y, z)
    return true
  }
  if (t.i >= t.n) return false
  x = l[0] + t.i % l[2]; z = l[1] + Math.floor(t.i / l[2]); t.i++
  for (y = Number(t.lv.getHeight(VP_T, x, z)); y >= l[4]; y--) {
    st = t.lv.getBlockState(new VR_Pos(x, y, z)); if (st.isAir()) continue
    h = st.getBlock().hashCode(); b = t.troncos[h] === 1
    if (!b && !vpHoja(st)) continue
    vpSaca(t, x, y, z, h == t.mangle, t.sigue[h] === 1 ? h : 0)
    // el árbol cambia la tierra que pisa por la común, y la roca por más roca: vuelve la gruesa, que es la de las marcas de la fila; en la plaza, el pasto
    if (b && y == l[4]) { q = new VR_Pos(x, y - 1, z); h = t.lv.getBlockState(q).getBlock().hashCode(); if (h == t.dirt || h == t.roca) t.lv.setBlock(q, t.tierra, 18) }
  }
  return true
}
// Los pinos gigantes de la taiga cambian por podzol el suelo a su alrededor, también las marcas de la fila: y una roca puede quedar hundida justo en una marca: sin ellas nadie reconoce la parada, y quien despierta y la gente quedan en otro lado.
// Vuelve la tierra gruesa en las 48 marcas (CLAR, de cine_larkin.js). Para qué lado mira el lote lo dicen el bloque de camino junto al lugar del jugador y las marcas que quedan.
// El camino también se pierde (algo sólido encima lo vuelve tierra, y después pasto): entonces deciden las marcas solas, con más exigencia, y el camino vuelve. Devuelve cuántos bloques repuso
function vpMarcas(t) {
  var l = t.l, h = n => Block.getBlock('minecraft:' + n).hashCode(), camino = h('dirt_path'), gruesa = h('coarse_dirt'), otro = [h('podzol'), t.roca], suelo = otro.concat([gruesa, t.dirt, h('grass_block')]), me = null, v, a, c, n, y, hay, r
  var en = p => new VR_Pos(l[0] + p[0], l[4] - 1, l[1] + p[1]), id = p => t.lv.getBlockState(en(p)).getBlock().hashCode()
  for (v = 0; v < 8; v++) {
    y = clarGira(v, CLAR.YO[0], CLAR.YO[1] + 1); hay = id(y) == camino; if (!hay && suelo.indexOf(id(y)) < 0) continue
    a = []; CLAR.X.forEach(x => { CLAR.Z.forEach(z => { a.push(clarGira(v, x, z)) }) })
    c = a.filter(p => otro.indexOf(id(p)) >= 0); n = a.filter(p => id(p) == gruesa).length + c.length * 0.9; r = hay ? n + 100 : a.filter(p => id(p) == gruesa).length - clarEntre(v).filter(p => id(p) == gruesa).length < 6 ? 0 : n; if (n > (hay ? 24 : 36) && r > 0 && (me == null || r > me.n)) me = { n: r, c: c, y: hay ? null : y }      // entre dos lados posibles gana el que conserva más tierra gruesa
  }
  if (!me) return 0
  me.c.forEach(p => { t.lv.setBlock(en(p), t.tierra, 18) }); if (me.y) t.lv.setBlock(en(me.y), vrBloque('minecraft:dirt_path'), 18)
  return me.c.length + (me.y ? 1 : 0)
}
// En un mundo ya jugado no se vacía la plaza: solo se sacan las hojas del bioma justo alrededor de donde se vuelve de la muerte. Las que pone un jugador llevan persistent=true y quedan, y los troncos también
function vpInicio(lv, l) {
  var p = lv.getSharedSpawnPos(), x = Number(p.getX()), z = Number(p.getZ()), R = VP.INICIO, x0 = Math.max(l[0], x - R), z0 = Math.max(l[1], z - R), x1 = Math.min(l[0] + l[2], x + R + 1), z1 = Math.min(l[1] + l[3], z + R + 1), t
  if (x1 <= x0 || z1 <= z0) return null
  t = vpEmpieza(lv, [x0, z0, x1 - x0, z1 - z0, l[4]], 'plaza'); t.troncos = {}; t.cerca = true; return t
}
// Devuelve true si ya no hay nada que hacer. todo: termina ahora mismo, sin repartir en ticks
function vpLimpia(server, uso, todo) {
  var L = VP.lote[uso]; if (L.listo) return true
  var pd = server.persistentData, lv = server.overworld(), l, i, j, n = 0, fin = () => { L.t = null; pd.putBoolean(L.pd, true); return L.listo = true }
  if (!L.t) {
    if (pd.getBoolean(L.pd)) return L.listo = true
    l = vpLote(uso); if (l == null) return false
    for (i = -1; i <= l[2] / 16; i++) for (j = -1; j <= l[3] / 16; j++) if (!lv.hasChunk(l[0] / 16 + i, l[1] / 16 + j)) return false
    for (i = 0; i < l[2] / 16; i++) for (j = 0; j < l[3] / 16; j++) n = Math.max(n, Number(lv.getChunk(l[0] / 16 + i, l[1] / 16 + j).getInhabitedTime()))
    if (n <= VP.VIVIDO) L.t = vpEmpieza(lv, l, uso)
    else if (uso != 'plaza' || !(L.t = vpInicio(lv, l))) return fin()                                        // alguien ya vivió ahí: lo que hay puede ser suyo
  }
  for (n = 0; todo || n < VP.POR_TICK; n++) if (!vpPaso(L.t)) {
    i = 0; if (uso == 'parada') try { i = vpMarcas(L.t) } catch (e) { console.error('[Apocalypse] bus stop marks: ' + e) }
    console.info('[Apocalypse] ' + (uso == 'parada' ? 'bus stop lot cleared: ' + L.t.sacados + ' tree and rock blocks, ' + i + ' queue marks restored' : L.t.cerca ? 'plaza: ' + L.t.sacados + ' leaves cleared around the start' : 'plaza cleared: ' + L.t.sacados + ' tree and rock blocks')); return fin()
  }
  return false
}
global.valleParadaLimpia = (server, todo) => vpLimpia(server, 'parada', todo)
global.vallePlazaLimpia = (server, todo) => vpLimpia(server, 'plaza', todo)
ServerEvents.loaded(event => { for (var u in VP.lote) { VP.lote[u].t = null; VP.lote[u].listo = false } })
ServerEvents.tick(event => { for (var u in VP.lote) { var L = VP.lote[u]; if (!L.listo && (L.t || event.server.getTickCount() % 10 == 3)) vpLimpia(event.server, u, false) } })
