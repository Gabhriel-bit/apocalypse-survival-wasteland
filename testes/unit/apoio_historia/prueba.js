// lo último que se evalúa es la respuesta
var S = SERVIDOR, R = {}, vueltas = n => { for (var k = 0; k < n; k++) EV['server.tick']({ server: S }) }, hizo = p => Object.keys(global.HIST.avance(hwCtx(p)).h)
S.persistentData.put('apoc_historia', NBT.compoundTag())
S.persistentData.getCompound('apoc_historia').putString('l:escuela', '500,500,1,506')
EV['server.loaded']({ server: S })
var ana = S.entra('ana'), beto = S.entra('beto'), caro = S.entra('caro')
// el espectador no avanza
caro.mira = true
vueltas(40); R.nada = hizo(ana)
// una escena vista y el paso de los días
ana.persistentData.put('apoc_cine', NBT.compoundTag()); ana.persistentData.getCompound('apoc_cine').putInt('bus', 1)
vueltas(20); R.escena = hizo(ana); R.beto = hizo(beto)
S.overworld().hora = 24000 * 2 + 1000; vueltas(400); R.dia = hizo(ana)
// llegar a un lugar, y un evento de otro script
beto.x = 510; beto.z = 505; vueltas(40); R.llega = hizo(beto)
global.histEvento(beto, 'smoke_visto', 1); vueltas(100); R.evento = hizo(beto)
R.caro = hizo(caro); R.turnos = HW.n; R.err = ERR.slice(); R.recibe = ana.recibe.size()
// una búsqueda que falla justo al repartir, porque su lugar dejó de estar. Cae en el tic en que le toca a ana: el aviso sale una vez, con el nombre, y ese tic no se pierde
var DONDE = global.histLugar, antes
global.histLugar = (s, id) => id == 'smoke_casa' ? null : DONDE(s, id)
R.cae = []; R.toca = []
for (var v = 0; v < 2; v++) {
  while ((HW.tick + 1) % 20 != 0) vueltas(1)
  HW.mide = { id: 'smoke_casa', i: 0, n: 53, x0: 0, z0: 0, y0: 0, ny: 0, suelo: 0, busca: {}, vi: {}, tapa: {} }; antes = HW.n
  try { vueltas(1) } catch (e) { R.cae.push(String(e)) }
  R.toca.push(HW.n - antes); R.busca = HW.mide != null
}
global.histLugar = DONDE; R.aviso = ERR.slice(R.err.length)
JSON.stringify(R)
