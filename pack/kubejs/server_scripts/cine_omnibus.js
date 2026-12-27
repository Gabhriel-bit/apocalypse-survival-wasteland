// Apocalypse Survival - Escolha de personagem no ônibus: o que o servidor grava.
// É a primeira coisa que vê quem entra num mundo pela primeira vez. Cada um no seu ritmo, vários ao mesmo tempo.
// O servidor grava a escolha assim que chega: fechar o jogo depois não perde nada; fechar antes mostra de novo.
// O personagem é a classe: assim que escolhe, classes.js abre os pontos de extras (quando a cena termina).
// Repetir personagem é permitido: os outros só são avisados de quem já o tem.
// global.cinePersonaje(player) devolve o id escolhido ou ''. server.persistentData.apoc_cine_elegidos: { uuid: 'id|nome' }

// as cinco classes de classes.js. Ex-con, carpenter, electrician e diner cook ainda não têm: aparecem, mas não podem ser escolhidos
const CELIGE = ['marksman', 'medic', 'miner', 'scavenger', 'athlete']
CINES.SOLO.bus = 900
// quem já tem classe (um mundo de antes desta versão) não escolhe de novo, nem quem já vinha jogando
CINES.ANTES = (p, d) => {
  if (String(d.getString('personaje')) == '' && celigeTiene(p)) d.putInt('opening', 1)
  return String(d.getString('personaje')) == '' && Number(d.getInt('opening')) == 0 ? 'bus' : null
}
function celigeTiene(p) { return typeof clsClasse == 'function' && clsClasse(p) != '' }
// A classe se escolhe só aqui (classes.js espera): true enquanto falta escolher. Se em 20 segundos o ônibus não
// apareceu, false, e a tela de classes pergunta como sempre: ninguém fica parado para sempre.
global.cineFalta = p => {
  var u = String(p.getUuid()), d = cineDados(p), m = CINES.s[u], e = CINES.pend[u]
  if (String(d.getString('personaje')) != '' || Number(d.getInt('opening')) != 0) return false
  return (m !== undefined && m.cena == 'bus') || (e !== undefined && e.cena == 'bus') || Number(p.age) < 400
}
CINES.ABRE.bus = p => { if (global.cinePrepara) global.cinePrepara(p.server); p.sendData(global.CINE.CANAL, { a: 'tomados', l: cineTomados(p.server, String(p.getUuid())) }) }
CINES.RECIBE.elige = (p, dados) => cineElige(p, String(dados.getString('i')))
CINES.RECIBE.baja = p => { var m = CINES.s[String(p.getUuid())]; if (m !== undefined && m.cena == 'bus' && !m.fin && global.cineBaja) global.cineBaja(p, m) }

function cineElegidos(server) {
  var pd = server.persistentData
  if (!pd.contains('apoc_cine_elegidos')) pd.put('apoc_cine_elegidos', NBT.compoundTag())
  return pd.getCompound('apoc_cine_elegidos')
}
global.cinePersonaje = p => String(cineDados(p).getString('personaje'))
// quem já escolheu o quê: { id: nome }; se são vários com o mesmo, o último
function cineTomados(server, menos) {
  var e = cineElegidos(server), r = {}
  e.getAllKeys().forEach(k => { if (String(k) == menos) return; var v = String(e.getString(k)), i = v.indexOf('|'); r[v.substring(0, i)] = v.substring(i + 1) })
  return JSON.stringify(r)
}
function cineAvisaTomados(server) {
  Object.keys(CINES.s).forEach(u => { if (CINES.s[u].cena != 'bus' || CINES.s[u].fin) return; var o = server.getPlayerList().getPlayer($CineUUID.fromString(u)); if (o != null) o.sendData(global.CINE.CANAL, { a: 'tomados', l: cineTomados(server, u) }) })
}
function cineElige(p, id) {
  var u = String(p.getUuid()), m = CINES.s[u], d = cineDados(p)
  // o cliente só pede: vale uma vez por mundo, com o ônibus aberto e com um personagem que possa ser escolhido.
  // Vista de novo com o comando, não muda nada
  if (m === undefined || m.cena != 'bus' || m.fin || CELIGE.indexOf(id) < 0 || String(d.getString('personaje')) != '') return false
  if (celigeTiene(p)) return false
  d.putString('personaje', id)
  cineElegidos(p.server).putString(u, id + '|' + p.getUsername())
  cineAvisaTomados(p.server)
  if (global.clsPergunta) global.clsPergunta(p)
  if (global.cinePrepara) global.cinePrepara(p.server)
  console.info('[Cine] ' + p.getUsername() + ' eligio ' + id)
  return true
}
