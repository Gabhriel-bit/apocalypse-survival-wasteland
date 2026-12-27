// Onde o porto de Cutler's Landing encontra margem, num vale de mentira (apoio_mapa.js)
const { test } = require('node:test'), as = require('node:assert/strict'), { servidor, cliente, lee } = require('./apoio_mapa.js')
test('o porto procura a margem mais próxima dos quatro lados, até 32 chunks', () => {
  const T = {}; for (const k of 'neso') T['apocalypse:puerto_' + k] = k == 'e' || k == 'o' ? [3, 7] : [7, 3]
  for (const [k, agua, tope] of [['s', (x, z) => z > -180, 640], ['e', (x, z) => z > -250 || x > 1080, 320], ['e', (x, z) => z > -250 || x > 1144, 320], ['e', x => x > 5000, 0]]) {
    const q = servidor({ edificios: T, terreno: (x, z) => ({ agua: agua(x, z), ciudad: false, bosque: false, alto: agua(x, z) ? 50 : 70 }) }); q.v('vdEmpieza(Utils.server)'); q.ctx.ag = agua
    q.v('VD.r = { lugares: [] }; VD.usados = {}; VD.g.ciudad.fill(0); for (var n = 0; n < VD.g.agua.length; n++) { VD.g.agua[n] = ag((n % 301) * 32 - 4800, Math.floor(n / 301) * 32 - 3200) ? 1 : 0; VD.g.alto[n] = 70 } L1 = { q: "harbor", id: "puerto", x: 900, z: -650 }; vdReserva(Utils.server.overworld(), VD_LC.lostCitiesImp.getLostInfo(Utils.server.overworld()), L1)')
    const l = q.v('L1'); if (!tope) { as.ok(!l.f, 'porto sem rio'); continue } as.ok(l.f, 'sem porto do lado ' + k); as.equal(l.f[0], 'apocalypse:puerto_' + k); as.ok(Math.hypot(l.x - 900, l.z + 650) < tope, 'a ' + Math.hypot(l.x - 900, l.z + 650))
  }
})
