// Apocalypse Survival - Escolha de personagem no ônibus: o que o servidor grava.
// É a primeira coisa que vê quem entra num mundo pela primeira vez. Cada um no seu ritmo, vários ao mesmo tempo.
// O servidor grava a escolha assim que chega: fechar o jogo depois não perde nada; fechar antes mostra de novo.
// O personagem é a classe, e os 3 pontos de extras se gastam ali mesmo: classes.js confere e grava tudo de uma vez.
// Repetir personagem é permitido: os outros só são avisados de quem já o tem.
// global.cinePersonaje(player) devolve o id escolhido ou ''. server.persistentData.apoc_cine_elegidos: { uuid: 'id|nome' }

// as cinco classes de classes.js. Ex-con, carpenter, electrician e diner cook ainda não têm: aparecem, mas não podem ser escolhidos
const CELIGE = ['marksman', 'medic', 'miner', 'scavenger', 'athlete']
CINES.SOLO.bus = 900
// Quem não tem classe vê o ônibus, sempre: mundo novo, mundo antigo, volta depois de fechar o jogo ou de morrer.
// Quem já tem (um mundo de antes desta versão) não escolhe de novo. Nenhuma outra tela pergunta a classe.
CINES.ANTES = (p, d) => {
  if (String(d.getString('personaje')) == '' && !celigeFalta(p)) d.putInt('opening', 1)
  return celigeFalta(p) ? 'bus' : null
}
function celigeFalta(p) { return typeof clsClasse == 'function' ? clsClasse(p) == '' : String(cineDados(p).getString('personaje')) == '' }
global.cineFalta = p => celigeFalta(p)
// classes.js chama de tempo em tempo por quem está sem classe: se o aviso do cliente se perdeu, o ônibus começa igual
global.cineOnibus = p => {
  var u = String(p.getUuid()), m = CINES.s[u], e = CINES.pend[u]
  if ((m !== undefined && !m.fin) || (e !== undefined && e.cena == 'bus')) return
  cineMarca(p)
  CINES.pend[u] = { cena: 'bus', repete: true, desde: CINES.tick, firme: true }
}
// ele está protegido e parado desde que entrou: não precisa pousar, apagar o fogo nem descer do carro
CINES.JA.bus = p => { if (!celigeFalta(p) || !p.isAlive()) return false; if (p.isPassenger()) p.stopRiding(); return true }
CINES.FICA.bus = p => celigeFalta(p)
// m: 'novo', 'viejo' (já jogava: escolhe e volta para onde estava, sem prólogo nem Larkin) ou 'ver' (já tem classe, só olha)
CINES.ABRE.bus = p => {
  var modo = !celigeFalta(p) ? 'ver' : cineViejo(p) ? 'viejo' : 'novo'
  if (modo == 'novo' && global.cinePrepara) global.cinePrepara(p.server)       // só ele desce em Larkin sem poder esperar
  p.sendData(global.CINE.CANAL, { a: 'tomados', l: cineTomados(p.server, String(p.getUuid())), m: modo })
}
function cineViejo(p) { var d = cineDados(p); return Number(d.getInt('opening')) == 1 && Number(d.getInt('novo')) == 0 }
CINES.RECIBE.elige = (p, dados) => cineElige(p, String(dados.getString('i')), String(dados.getString('x')).split(',').filter(x => x != ''))
CINES.RECIBE.baja = p => { var m = CINES.s[String(p.getUuid())]; if (m !== undefined && m.cena == 'bus' && !m.fin && global.cineBaja && !(m.nuevo && cineViejo(p))) global.cineBaja(p, m) }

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
// a classe e os pontos entram juntos: ou fica tudo gravado, ou nada. Sempre responde, e o cliente só desce quando a resposta chega
function cineElige(p, id, extras) {
  var u = String(p.getUuid()), m = CINES.s[u], d = cineDados(p)
  if (m === undefined || m.cena != 'bus' || m.fin) return false
  if (m.elegido == id) { p.sendData(global.CINE.CANAL, { a: 'elegido', i: id }); return false }       // a resposta se perdeu e ele pediu de novo
  // o cliente só pede: vale uma vez por mundo, com o ônibus aberto e com um personagem que possa ser escolhido.
  // Vista de novo com o comando, não muda nada
  if (CELIGE.indexOf(id) < 0 || !celigeFalta(p)) return false
  var erro = typeof clsEscolhe == 'function' ? clsEscolhe(p, id, extras) : null
  if (erro != null) { p.sendData(global.CINE.CANAL, { a: 'elegido', no: String(erro) }); return false }
  if (typeof clsEnvia == 'function') clsEnvia(p, 'estado')
  m.elegido = id
  m.lim = CINES.tick + CINES.ESPERA * 20           // o que falta: descer, o prólogo e o despertar
  d.putString('personaje', id)
  cineElegidos(p.server).putString(u, id + '|' + p.getUsername())
  cineAvisaTomados(p.server)
  if (!cineViejo(p) && global.cinePrepara) global.cinePrepara(p.server)
  p.sendData(global.CINE.CANAL, { a: 'elegido', i: id })
  console.info('[Cine] ' + p.getUsername() + ' eligio ' + id)
  return true
}
