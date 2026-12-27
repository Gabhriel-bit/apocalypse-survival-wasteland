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
R.caro = hizo(caro); R.turnos = HW.n; R.err = ERR; R.recibe = ana.recibe.size()
JSON.stringify(R)
