// A rota impressa dentro das cidades: sem degraus de 12 blocos ou mais, num vale de mentira (apoio_mapa.js)
const { test } = require('node:test'), as = require('node:assert/strict'), { servidor } = require('./apoio_mapa.js')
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
