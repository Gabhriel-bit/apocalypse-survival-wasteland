// Quando a siderúrgica só acha lugar na busca mais longe, sem fundar cidade, o Museu do Rádio também entra
const { test } = require('node:test'), as = require('node:assert/strict'), { servidor } = require('./apoio_mapa')
const TAM = { 'apocalypse:aceria': [7, 3], 'apocalypse:estacion_tren': [3, 3], 'apocalypse:museo': [2, 2] }
const procura = pecas => {
  const s = servidor({ edificios: pecas }); Object.assign(s.ctx, { livre: (x, z) => Math.max(Math.abs(x), Math.abs(z)) >= 11 })
  const r = JSON.parse(s.v(`(function () { var l = { q: 'mill', id: 'aceria', x: 8, z: 8 }, antes = [vdLibre, vdCiudadChica]
    VD.usados = {}; vdLibre = (lv, inf, x, z) => livre(x, z) && !VD.usados[x + ',' + z]; vdCiudadChica = () => false
    vdReserva(Utils.server.overworld(), {}, l); vdLibre = antes[0]; vdCiudadChica = antes[1]; return JSON.stringify({ f: l.f || null, fs: l.fs || [] }) })()`)); as.deepEqual(s.errores, []); return r
}
test('siderúrgica longe: o museu vai junto, na cidade livre e sem pisar nela', () => {
  const r = procura(TAM); as.ok(r.f, 'sem siderúrgica'); const d = Math.max(Math.abs(r.f[1]), Math.abs(r.f[2])); as.ok(d > 8 && d <= 16, 'não usou a busca longe: ' + d)
  const m = r.fs.find(q => q[0] == 'apocalypse:museo'); as.ok(m, 'sem museu'); as.ok(m[1] + 2 <= r.f[1] || m[1] >= r.f[1] + 7 || m[2] + 2 <= r.f[2] || m[2] >= r.f[2] + 3, 'pisa a siderúrgica')
})
test('sem a peça do museu, a siderúrgica longe fica igual', () => { const { 'apocalypse:museo': _, ...sem } = TAM; const r = procura(sem); as.deepEqual(r.f, procura(TAM).f); as.ok(!r.fs.some(q => /museo/.test(q[0]))) })
