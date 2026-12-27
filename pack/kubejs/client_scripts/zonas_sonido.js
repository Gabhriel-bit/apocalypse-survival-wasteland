// Prototipo: cada lugar del valle suena como lo que es. El sonido sale del edificio y baja con la distancia, así que también sirve para ubicarse.
// Usa los lugares que el servidor ya mandó para el mapa (MJ.valle, en mapa_jugador.js). Todo en la categoría Ambiente: se baja desde las opciones del juego.
var ZS_QUE = { mill: { b: 'aceria', dn: 1, r: 150, s: ['quejido', 'cadena'] }, harbor: { b: 'puerto', r: 140, s: ['boya', 'cuerda'] }, army: { b: 'puesto', r: 110, s: ['driza', 'radio'] }, hospital: { b: 'hospital', r: 64, s: ['tubo', 'camilla'] }, lab: { b: 'laboratorio', r: 90, s: ['gota'] } }
var ZS_PUEBLO = { b: 'barrio', dn: 1, r: 190, s: ['chapa', 'puerta'] }
var ZS = { n: 0, cama: null, id: '', prox: 0, ult: '', erro: false }
// de quién se oye la cama: el lugar en el que uno está más adentro, en proporción a su alcance. Al salir se guarda un margen, para que no prenda y apague en el borde. Puro.
function zsZona(v, x, z, noche, actual) {
  var m = 1.0, r = null, mira = (q, px, pz, id) => { if (!q) return; var d = Math.sqrt((px - x) * (px - x) + (pz - z) * (pz - z)) / (q.r * (id == actual ? 1.15 : 1)); if (q === ZS_PUEBLO) d = d * 0.5 + 0.5; if (d < m) { m = d; r = { id: id, q: q, x: px, z: pz, cama: q.dn ? q.b + '.' + (noche ? 'noche' : 'dia') : q.b } } }
  v.lugares.forEach(l => { mira(ZS_QUE[l.q], l.x, l.z, l.id) })
  if (v.lab) mira(ZS_QUE.lab, v.lab[0], v.lab[1], 'laboratorio')
  for (var k in v.pueblos) mira(ZS_PUEBLO, v.pueblos[k][0], v.pueblos[k][1], k)
  return r
}
// el próximo sonido suelto: nunca el mismo dos veces seguidas (salvo la gota del laboratorio, que tiene tres grabaciones), entre 25 y 80 segundos. Puro.
function zsSuelto(q, ult, a, b) { var l = q.s.filter(s => q.s.length == 1 || q.b + '.' + s != ult); return { id: q.b + '.' + l[Math.floor(a * l.length) % l.length], espera: Math.round(500 + b * 1100) } }
function zsEs(noche) { return noche > 12800 && noche < 23200 }

if (typeof module === 'undefined') {
  var ZS_Son = Java.loadClass('net.minecraft.client.resources.sounds.SimpleSoundInstance'), ZS_At = Java.loadClass('net.minecraft.client.resources.sounds.SoundInstance$Attenuation'), ZS_Cat = Java.loadClass('net.minecraft.sounds.SoundSource'), ZS_Az = Java.loadClass('net.minecraft.util.RandomSource'), ZS_RL = Java.loadClass('net.minecraft.resources.ResourceLocation')
  var zsSon = (id, x, y, z, vuelve) => new ZS_Son(new ZS_RL('apocalypse', 'zona.' + id), ZS_Cat.AMBIENT, 1, 1, ZS_Az.create(), vuelve, 0, ZS_At.LINEAR, x, y, z, false)
  var zsCorta = () => { if (ZS.cama) Client.soundManager.stop(ZS.cama); ZS.cama = null; ZS.id = ''; ZS.que = '' }
  NetworkEvents.dataReceived('apoc_labo', event => { if (MJ.valle) MJ.valle.lab = event.data.contains('x') ? [event.data.getInt('x'), event.data.getInt('z')] : null })   // el servidor solo lo dice estando cerca: el mapa no lo revela
  ClientEvents.tick(event => {
    try {
      var p = Client.player, r, s, a; if (++ZS.n % 10 || ZS.erro) return
      if (!p || !Client.level || !MJ.valle || String(Client.level.dimension) != 'minecraft:overworld') { if (ZS.cama) zsCorta(); return }
      r = zsZona(MJ.valle, Number(p.x), Number(p.z), zsEs(Number(Client.level.getDayTime()) % 24000), ZS.id)
      if (!r) { if (ZS.cama) zsCorta(); return }
      if (r.id != ZS.id || r.cama != ZS.que) { zsCorta(); ZS.cama = zsSon(r.cama, r.x, Number(p.y), r.z, true); Client.soundManager.play(ZS.cama); if (ZS.prox < ZS.n) ZS.prox = ZS.n + 300; ZS.id = r.id; ZS.que = r.cama }
      if (ZS.n < ZS.prox) return
      s = zsSuelto(r.q, ZS.ult, Math.random(), Math.random()); a = Math.atan2(r.z - Number(p.z), r.x - Number(p.x)) + (Math.random() - 0.5) * 1.6; ZS.ult = s.id; ZS.prox = ZS.n + s.espera
      Client.soundManager.play(zsSon(s.id, Number(p.x) + 16 * Math.cos(a), Number(p.y) + 2, Number(p.z) + 16 * Math.sin(a), false))   // viene del lado del lugar
    } catch (e) { ZS.erro = true; console.error('sonido por zona: ' + e) }
  })
  global.zonaSonido = () => ZS.id + ' ' + ZS.que + ' ' + ZS.ult + ' ' + (ZS.cama ? Client.soundManager.isActive(ZS.cama) : false) + ' ' + ZS.erro
} else module.exports = { zsZona: zsZona, zsSuelto: zsSuelto, zsEs: zsEs, ZS_QUE: ZS_QUE, ZS_PUEBLO: ZS_PUEBLO }
