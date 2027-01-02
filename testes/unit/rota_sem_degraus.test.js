// A rota impressa dentro das cidades: sem degraus de 12 blocos ou mais, num vale de mentira (apoio_mapa.js)
const { test } = require('node:test'), as = require('node:assert/strict'), { servidor, lee } = require('./apoio_mapa.js')
test('a rua por onde passa a rota não tem degraus, e cada mudança de nível cai onde o Lost Cities põe uma rampa', () => {
  const { vnRuta } = require('../../pack/kubejs/server_scripts/a_valle_nivel.js'), calle = (x, z) => !(x & 3) || !(z & 3)
  // regras do Lost Cities: um nível, em linha reta, sem cruzamento em nenhum dos dois chunks e com outro igual de cada lado
  const mira = (usa, n) => { let malos = 0, cambios = 0; for (const k in usa) { const [x, z] = k.split(',').map(Number); for (const [a, b] of [[1, 0], [0, 1]]) { if (!usa[(x + a) + ',' + (z + b)]) continue; const p = n(x, z), q = n(x + a, z + b), cr = (u, w) => !(u & 3) && !(w & 3); if (p == q) continue; cambios++; if (Math.abs(p - q) > 1 || cr(x, z) || cr(x + a, z + b) || n(x - a, z - b) != p || n(x + 2 * a, z + 2 * b) != q) malos++ } } return [malos, cambios] }
  let r = 7; const az = () => (r = r * 48271 % 2147483647) / 2147483647
  for (let v = 0; v < 40; v++) {
    const usa = {}, alto = {}; let x = 4 * Math.floor(az() * 20 - 10), z = 4 * Math.floor(az() * 20 - 10); usa[x + ',' + z] = 1
    for (let t = 0; t < 30; t++) { const h = az() < 0.5, s = az() < 0.5 ? 1 : -1; for (let i = 0; i < 4; i++) { if (h) x += s; else z += s; usa[x + ',' + z] = 1 } }
    const nat = (a, b) => { const c = Math.floor(a / 3) + ',' + Math.floor(b / 3); return alto[c] === undefined ? (alto[c] = Math.floor(az() * 6)) : alto[c] }, antes = mira(usa, nat)[0], S = vnRuta(usa, calle, nat, () => null), D = Object.fromEntries(S.map(q => [q[0] + ',' + q[1], q[2]]))
    const [malos] = mira(usa, (a, b) => D[a + ',' + b] !== undefined ? D[a + ',' + b] : nat(a, b)); as.ok(antes > 5); as.equal(malos, 0, 'sobram ' + malos); as.ok(S.every(q => q[2] >= 0 && q[2] <= 7 && Number.isInteger(q[2])))
  }
  // o que é fixo não muda e o resto chega de um em um; sem desnível nada muda
  const recta = {}; for (let i = 0; i <= 32; i++) recta[i + ',0'] = 1
  const S = vnRuta(recta, calle, x => x < 6 ? 5 : 0, x => x < 6 ? 5 : null); as.ok(S.every(q => q[0] >= 6)); as.equal(mira(recta, x => { const q = S.find(e => e[0] == x); return q ? q[2] : x < 6 ? 5 : 0 })[1], 5)
  as.equal(vnRuta(recta, calle, () => 3, () => null).length, 0); as.equal(vnRuta(recta, calle, x => x == 9 ? null : 2, () => null).length, 0)
})
test('um vale inteiro com morros: a rota impressa não tem degraus em nenhuma cidade, e ao reabrir o mundo continua igual', () => {
  const lomas = (x, z) => 26 + 20 * Math.sin(x / 45) + 14 * Math.cos(z / 40), corre = s => { for (let i = 0; i < 60000 && s.v('VD.C != null || VD.falta > 0'); i++) s.tick(1); as.deepEqual(s.errores, []) }
  const cortes = s => { const u = Object.keys(usa), inf = s.getLostInfo(), n = {}; u.forEach(k => { const [x, z] = k.split(',').map(Number); n[k] = inf.getChunkInfo(x, z).getCityLevel() }); let m = 0; u.forEach(k => { const [x, z] = k.split(',').map(Number); [(x + 1) + ',' + z, x + ',' + (z + 1)].forEach(p => { if (n[p] !== undefined && Math.abs(n[p] - n[k]) > 1) m++ }) }); return m }
  const s = servidor({ relieve: lomas }); let usa = {}; s.v('vdEmpieza(Utils.server)'); s.v('VG = VD.g'); corre(s); usa = s.v('VG.usadas'); as.ok(usa && Object.keys(usa).length > 200, 'ruas ' + (usa && Object.keys(usa).length))
  const sin = servidor({ relieve: lomas }); as.ok(cortes(sin) > 20, 'o terreno do teste não tem degraus'); as.equal(cortes(s), 0); const niv = s.v('VD.r.niv'); as.ok(niv.length > 20); console.log('# ruas de rota ' + Object.keys(usa).length + ', chunks nivelados ' + niv.length + ', ' + JSON.stringify(niv).length + ' letras')
  const o = servidor({ relieve: lomas, pd: s.pd }); o.da('carga', {}); o.tick(5); as.deepEqual(o.errores, []); as.equal(cortes(o), 0)
})
test('cada prédio impresso das outras cidades fica no nível das ruas em volta, incluindo a prisão de 7 x 3, e a rota continua sem degraus', () => {
  const D = { comisaria: [2, 2], hospital: [3, 3], tienda: [1, 2], puesto: [2, 2], pueblo_estacion_0_2n: [1, 1], escuela: [3, 3], aceria: [7, 3], estacion_tren: [3, 3], museo: [2, 2], prision: [7, 3], puerto_s: [7, 3], puerto_n: [7, 3], puerto_e: [3, 7], puerto_o: [3, 7] }, edificios = Object.fromEntries(Object.entries(D).map(([k, v]) => ['apocalypse:' + k, v]))
  const lomas = (x, z) => 26 + 20 * Math.sin(x / 45) + 14 * Math.cos(z / 40), s = servidor({ relieve: lomas, edificios }); s.v('vdEmpieza(Utils.server)'); s.v('VG = VD.g'); for (let i = 0; i < 90000 && s.v('VD.C != null || VD.falta > 0'); i++) s.tick(1); as.deepEqual(s.errores, [])
  const r = s.v('VD.r'), calle = s.v('VG.calle'), usa = s.v('VG.usadas'), moja = (x, z) => s.v(`Boolean(vdMoja(${x}, ${z}))`), c0 = r.larkin && r.larkin.c
  const desnivel = q => { const inf = q.getLostInfo(), o = []; for (const l of r.lugares) { if (!l.f || l.q == 'mine' || l.q == 'airfield') continue; const v = new Set(); for (const [id, x, z] of l.fs || [l.f]) { const m = edificios[id]; if (!m) continue; for (let i = -1; i <= m[0]; i++) for (let j = -1; j <= m[1]; j++) { const den = i >= 0 && j >= 0 && i < m[0] && j < m[1]; if (den ? l.q == 'harbor' : !calle(x + i, z + j) || moja(x + i, z + j)) continue; v.add(inf.getChunkInfo(x + i, z + j).getCityLevel()) } } o.push([l.id, [...v]]) } return o }
  const p = r.lugares.find(l => l.id == 'prision'); as.ok(p && p.f && p.f[0] == 'apocalypse:prision', 'sem prisão'); as.deepEqual([p.x, p.z], [p.f[1] * 16 + 56, p.f[2] * 16 + 24]); as.ok(calle(p.f[1], p.f[2] + 3), 'a frente sul não dá para a rua')
  const antes = desnivel(servidor({ relieve: lomas, edificios })), hoy = desnivel(s); as.ok(antes.filter(q => q[1].length > 1).length > 3, 'o terreno do teste é plano'); as.deepEqual(hoy.filter(q => q[1].length != 1), []); console.log('# prédios no nível ' + hoy.length + ', antes em outro nível ' + antes.filter(q => q[1].length > 1).length + ', chunks ' + r.niv.length + ', ' + JSON.stringify(r.niv).length + ' letras')
  const cortes = q => { const inf = q.getLostInfo(), n = k => inf.getChunkInfo(...k).getCityLevel(); let m = 0; for (const k in usa) { const [x, z] = k.split(',').map(Number); for (const b of [[x + 1, z], [x, z + 1]]) if (usa[b.join()] && Math.abs(n([x, z]) - n(b)) > 1) m++ } return m }
  as.equal(cortes(s), 0); as.equal(new Set(r.niv.map(q => q[0] + ',' + q[1])).size, r.niv.length, 'um chunk com dois níveis'); const o = servidor({ relieve: lomas, edificios, pd: s.pd }); o.da('carga', {}); o.tick(5); as.deepEqual(o.errores, []); as.deepEqual(desnivel(o), hoy); as.equal(cortes(o), 0)
})
test('as ruas de Larkin sobem e descem por rampas no meio do quarteirão, as que cruzam a via não mudam, e um mundo antigo continua como nasceu', () => {
  const o = { ciudad: ['ciudad_datos', 'ciudad'].map(n => lee(`server_scripts/${n}.js`)).concat('global.ciudadAvenidas = () => [3, 5]'), edificios: new Proxy({}, { get: () => [3, 3] }), solaEnElCampo: true, avenidas: [3, 5], relieve: (x, z) => 10 + 20 * Math.sin(x / 90) + 14 * Math.cos(z / 70) }, s = servidor(o); s.v('vdNace(Utils.server.overworld())'); const k = s.v('VD.antes.k'); as.ok(k.v && k.rampas == 1)
  const [cx, cz] = k.c, lote = {}, usa = {}; k.m.forEach(m => { for (let i = 0; i < m[5]; i++) for (let j = 0; j < m[6]; j++) lote[(m[1] + i) + ',' + (m[2] + j)] = 1 })
  for (let x = cx - 19; x <= cx + 19; x++) for (let z = cz - 19; z <= cz + 19; z++) if ((x - cx) ** 2 + (z - cz) ** 2 <= 19 * 19 + 40 && (!((x - cx) & 3) || !((z - cz) & 3)) && !lote[x + ',' + z]) usa[x + ',' + z] = 1
  const inf = s.getLostInfo(), n = (x, z) => inf.getChunkInfo(x, z).getCityLevel(), viejo = (x, z) => k.v[Math.floor((x - cx) / 4) + ',' + Math.floor((z - cz) / 4)], cr = (x, z) => !((x - cx) & 3) && !((z - cz) & 3)
  const mira = f => { let c = 0, sin = 0; for (const q in usa) { const [x, z] = q.split(',').map(Number); for (const [a, b] of [[1, 0], [0, 1]]) { if (!usa[(x + a) + ',' + (z + b)]) continue; const p = f(x, z), h = f(x + a, z + b); if (p == h) continue; c++; as.ok(Math.abs(p - h) < 2, 'degrau em ' + q); if (cr(x, z) || cr(x + a, z + b) || !usa[(x - a) + ',' + (z - b)] || !usa[(x + 2 * a) + ',' + (z + 2 * b)] || f(x - a, z - b) != p || f(x + 2 * a, z + 2 * b) != h) sin++ } } return [c, sin] }
  const a = mira(viejo), h = mira(n); console.log('# Larkin, mudanças de nível e quantas sem rampa: antes ' + a + ', agora ' + h); as.ok(a[1] > 30 && h[1] < a[1] / 5)
  for (let b = -4; b <= 4; b++) as.equal(n(cx - 9, cz + 4 * b), k.v['-3,' + b], 'cruzamento da via ' + b); for (const m of k.m) if (m[3] != 'suelta') as.equal(n(m[1] + 1, m[2] + 1), viejo(m[1] + 1, m[2] + 1), m[0])
  s.v('VD.antes.k.rampas = 0'); const l = s.v('vdNivelLista(Utils.server.overworld(), VD.antes.k)'); l.forEach(q => as.equal(q[1], 71 + 8 * viejo(q[0].x, q[0].z)))
})
