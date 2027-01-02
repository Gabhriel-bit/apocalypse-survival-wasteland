// priority: 10
// Apocalypse Survival - Cinemáticas: o servidor decide quando começa, para quem, e leva o relógio.
// A animação corre em cada cliente. O servidor só manda "começa no segundo t" e um pulso a cada 2 segundos.
//
// Regras de The Last Watch:
//   - Todos os que esperam veem ao mesmo tempo. Quem chega, sai de uma luta ou pousa antes do segundo 21
//     entra no segundo em que está; depois disso espera a próxima sessão.
//   - Espera quem luta, cai, pega fogo, viaja num veículo ou está morto. O controle não é tirado dele.
//   - Pular é de cada um: os outros seguem.
//   - Quem já viu continua jogando. Uma vez por jogador; se for cortada no meio volta a ver, até 2 vezes.
//   - Quem já tinha jogado mais de um minuto antes de instalar isto não vê.
// Cenas de um só jogador: global.cineSolo(player, 'nome') pede e devolve false se ele já olha ou espera outra. Mesmas
// regras de espera e proteção, sem relógio comum. Quem pede entrega o objeto por sua conta: pular dá no mesmo.
// Cada cena se registra no seu arquivo: CINES.SOLO.nome = segundos (com tela), CINES.LIBRE.nome = player => true/false (sem tirar o controle).
// CINES.JA.nome = player => true começa sem esperar que ele pouse ou saia do carro; CINES.FICA.nome = player => true enquanto não há limite de tempo.
// The Last Watch espera a primeira meia-noite. Uma cena pode ir antes de todas (CINES.ANTES).
// player.persistentData.apoc_cine: { personaje: id escolhido, opening: 1 = vista ou pulada, tentativas: vezes que começou e não terminou }

const CINES = { PD: 'apoc_cine', DUR: 36, ENTRA: 21, SALA: 60, ESPERA: 200, PELEA: 100, GRACA: 100, CERCA: 16, NOVO: 1200, MAX: 2, PULSO: 40, FIRME: 240, SOLO: {}, LIBRE: {}, ORDEN: {}, ABRE: {}, RECIBE: {}, JA: {}, FICA: {}, ANTES: null, NOCHE: 18000, s: {}, pend: {}, ini: 0, tick: 0 }

function cineDados(player) {
  var pd = player.persistentData
  if (!pd.contains(CINES.PD)) pd.put(CINES.PD, NBT.compoundTag())
  return pd.getCompound(CINES.PD)
}
global.cineProtegido = player => CINES.s[String(player.getUuid())] !== undefined
// Para outros scripts: true enquanto olha uma cena ou ela está para começar. Esperar a meia-noite não conta: joga normal
global.cineOcupado = player => { var u = String(player.getUuid()), m = CINES.s[u], e = CINES.pend[u]; return (e !== undefined && !e.noche) || (m !== undefined && !m.fin) }

function cineConta() { global.CINE.n = Object.keys(CINES.s).length }
function cineSegundo() { return CINES.ini == 0 ? -1 : (Date.now() - CINES.ini) / 1000 }
global.cineSolo = (p, nome) => {
  if (CINES.LIBRE[nome]) return CINES.LIBRE[nome](p)         // as que não tiram o controle não ocupam a espera das outras: CINES.LIBRE.nome = player => true/false
  var u = String(p.getUuid())
  var e = CINES.pend[u], noche = e !== undefined && e.noche === true      // The Last Watch espera a meia-noite: enquanto isso pode ver outra, e depois continua esperando
  if (!CINES.SOLO[nome] || (CINES.s[u] !== undefined && !CINES.s[u].fin) || (e !== undefined && !noche)) return false
  CINES.pend[u] = { cena: nome, repete: true, desde: CINES.tick, firme: true, vuelve: noche }
  return true
}
function cineTempo(player) { return cineSegundo() + Math.min(500, Number(player.latency)) / 2000 }

// dá para tirar a visão dele sem colocá-lo em perigo?
function cinePronto(p) {
  if (!p.isAlive() || p.isSpectator() || p.isPassenger() || p.isSleeping() || p.isOnFire() || p.isInLava()) return false
  if (Number(p.hurtTime) > 0 || (p.getLastHurtByMob() != null && Number(p.age) - Number(p.getLastHurtByMobTimestamp()) < CINES.PELEA)) return false
  return p.onGround() || p.isInWater() || p.getAbilities().flying
}
// entra num mundo que já passou da primeira noite: não tem The Last Watch
function cineTarde(p) { return Number(p.level.getDayTime()) >= 24000 }
function cineAbre(p, cena) { p.sendData(global.CINE.CANAL, { a: 'abre', c: cena, t: 0, max: 10, v: cineTarde(p) ? 'tarde' : '' }) }
function cineEntra(p) {
  var u = String(p.getUuid()), e = CINES.pend[u]
  delete CINES.pend[u]
  var nuevo = global.cineFalta ? global.cineFalta(p) : String(cineDados(p).getString('personaje')) == ''
  if (!e.repete) { var d = cineDados(p); d.putInt('tentativas', Number(d.getInt('tentativas')) + 1) }
  CINES.s[u] = { fin: false, desde: CINES.tick, abriu: false, cena: e.cena, lim: CINES.tick + ((e.cena ? CINES.SOLO[e.cena] : CINES.DUR) + 12) * 20, repete: e.repete, vuelve: e.vuelve === true, nuevo: nuevo, dim: String(p.level.dimension), p: [Number(p.getX()), Number(p.getY()), Number(p.getZ())] }
  cineConta()
  if (CINES.ABRE[e.cena]) CINES.ABRE[e.cena](p)
  if (e.cena) { cineAbre(p, e.cena); console.info('[Cine] ' + p.getUsername() + ' ve ' + e.cena); return }
  p.sendData(global.CINE.CANAL, { a: 'abre', c: '', t: cineTempo(p), max: CINES.ENTRA + 1 })
  console.info('[Cine] ' + p.getUsername() + ' entra en t=' + cineSegundo().toFixed(2) + (e.repete ? ' (a pedido)' : ''))
}
function cineTermina(p, modo) {
  var m = CINES.s[String(p.getUuid())]
  if (m === undefined || m.fin) return
  var sin = m.cena == 'bus' && global.cineFalta(p)        // fechou sem escolher: mostra de novo
  if (modo == 'tarde' || sin) { CINES.pend[String(p.getUuid())] = { cena: m.cena, repete: m.repete, desde: CINES.tick, firme: true, vuelve: m.vuelve } }     // tinha outra tela aberta: volta para a espera
  else cineDados(p).putInt(m.cena || 'opening', 1)
  if (m.cena == 'bus' && !sin && modo != 'tarde' && cineTarde(p)) cineDados(p).putInt('opening', 1)
  if (m.cena == 'bus' && !sin && modo != 'tarde' && Number(cineDados(p).getInt('opening')) == 0) { cinePede(p, false); CINES.pend[String(p.getUuid())].noche = true; p.sendData(global.CINE.CANAL, { a: 'espera' }) }
  else if (m.vuelve && !sin && modo != 'tarde') { cinePede(p, false); CINES.pend[String(p.getUuid())].noche = true; p.sendData(global.CINE.CANAL, { a: 'espera' }) }
  m.fin = true
  // num mundo sem a parada de Larkin ele acorda onde estava: a proteção dos primeiros minutos (parada_segura.js) vai ali
  if (m.cena == 'bus' && m.nuevo && !sin && modo != 'tarde' && !cineViejo(p) && global.paradaAbre) global.paradaAbre(p, m.p)
  if (global.cineVuelve) global.cineVuelve(p, m)
  m.lim = CINES.tick + CINES.GRACA        // mais 5 segundos de proteção: volta aos olhos, olha em volta e só então podem bater nele
  console.info('[Cine] ' + p.getUsername() + ' termina: ' + modo)
}
function cinePede(p, repete) { CINES.pend[String(p.getUuid())] = { repete: repete, desde: CINES.tick, firme: repete } }

// o que o cliente manda. a: listo (entrou e carregou), firme (corre parelho), abriu (a cena está na tela dele), fim (modo), e o que cada cena acrescentar em CINES.RECIBE
// quem chegou novo fica anotado: o tempo parado no ônibus também conta como jogado, e ele voltaria como se fosse de um mundo antigo
function cineMarca(p) {
  var d = cineDados(p), n = Number(d.getInt('tentativas'))
  if (Number(d.getInt('novo')) == 0 && Number(p.stats.getPlayTime()) <= CINES.NOVO) d.putInt('novo', 1)
  if (Number(d.getInt('opening')) == 0 && (n >= CINES.MAX || (n == 0 && Number(d.getInt('novo')) == 0))) d.putInt('opening', 1)
  return d
}
function cineRecibe(p, dados) {
  var a = String(dados.getString('a'))
  if (a == 'listo') {
    var d = cineMarca(p), m = CINES.s[String(p.getUuid())]
    // o servidor começou antes de ele avisar que carregou: o pedido pode ter se perdido na carga, manda de novo
    if (m !== undefined && !m.fin) { if (m.cena && !m.abriu) { if (CINES.ABRE[m.cena]) CINES.ABRE[m.cena](p); cineAbre(p, m.cena) } return }
    if (!CINES.SOLO.bus && cineTarde(p)) d.putInt('opening', 1)          // quem chega outro dia não vê a primeira noite
    // CINES.ANTES diz que cena vai antes de todas, ou null
    var antes = CINES.ANTES ? CINES.ANTES(p, d) : null
    if (antes != null) { CINES.pend[String(p.getUuid())] = { cena: antes, repete: true, desde: CINES.tick, firme: true }; return }
    if (Number(d.getInt('opening')) == 0) { cinePede(p, false); CINES.pend[String(p.getUuid())].noche = true; p.sendData(global.CINE.CANAL, { a: 'espera' }) } else p.sendData(global.CINE.CANAL, { a: 'nada' })
  } else if (a == 'firme') { var e = CINES.pend[String(p.getUuid())]; if (e !== undefined) e.firme = true }     // o jogo dele já corre parelho e tem tudo carregado
  else if (a == 'abriu') { var s = CINES.s[String(p.getUuid())]; if (s !== undefined) s.abriu = true }
  else if (a == 'fim') cineTermina(p, String(dados.getString('modo')))
  else if (CINES.RECIBE[a]) CINES.RECIBE[a](p, dados)
}
NetworkEvents.dataReceived(global.CINE.CANAL, event => cineRecibe(event.player, event.data))

function cineSala(server) {
  var us = Object.keys(CINES.pend), t = cineSegundo()
  if (CINES.ini > 0 && t > CINES.DUR) { CINES.ini = 0; t = -1 }
  if (us.length == 0) return
  var prontos = [], todos = 0
  us.forEach(u => {
    var p = server.getPlayerList().getPlayer($CineUUID.fromString(u))
    if (p == null) { delete CINES.pend[u]; return }
    var e = CINES.pend[u], hace = CINES.tick - e.desde
    if (e.cena) { if (cinePronto(p) || (CINES.JA[e.cena] && CINES.JA[e.cena](p))) cineEntra(p); return }
    // a primeira meia-noite: antes dessa hora continua jogando e não conta para a espera dos outros
    if (e.noche && Number(p.level.getDayTime()) % 24000 < CINES.NOCHE) { e.desde = CINES.tick; return }
    todos++
    if (cinePronto(p) && hace >= (e.firme ? CINES.SALA : CINES.FIRME)) prontos.push(p)
  })
  if (prontos.length == 0) return
  if (CINES.ini == 0) {
    // espera um pouco os que ainda não podem; passado esse tempo começa e eles entram no caminho
    var antes = CINES.tick
    prontos.forEach(p => { antes = Math.min(antes, CINES.pend[String(p.getUuid())].desde) })
    if (prontos.length < todos && CINES.tick - antes < CINES.ESPERA) return
    CINES.ini = Date.now(); t = 0
    console.info('[Cine] empieza The Last Watch para ' + prontos.length + ' de ' + todos)
  } else if (t > CINES.ENTRA) return
  prontos.forEach(p => cineEntra(p))
}
// Os hostis que chegam enquanto ele não pode se defender largam o alvo, e os que nasceram sozinhos somem como se tivessem se afastado.
// Ficam os que têm nome, os que nunca somem (chefes, os postos pelo mapa) e todos se há outro jogador lutando perto.
function cineAparta(p) {
  var otro = false
  p.server.getPlayerList().getPlayers().forEach(o => { if (!o.isSpectator() && CINES.s[String(o.getUuid())] === undefined && o.level == p.level && Math.pow(Number(o.getX()) - Number(p.getX()), 2) + Math.pow(Number(o.getZ()) - Number(p.getZ()), 2) < 1024) otro = true })
  p.level.getEntitiesWithin(p.getBoundingBox().inflate(CINES.CERCA, 8, CINES.CERCA)).forEach(e => {
    if (!e.isLiving() || !e.isMonster() || !e.getTarget) return
    if (e.getTarget() == p) e.setTarget(null)
    if (!otro && !e.hasCustomName() && !e.isPersistenceRequired() && e.removeWhenFarAway(16384)) e.discard()
  })
}
function cineCuida(server) {
  Object.keys(CINES.s).forEach(u => {
    var m = CINES.s[u], p = server.getPlayerList().getPlayer($CineUUID.fromString(u))
    if (p == null) { delete CINES.s[u]; cineConta(); return }
    // sem limite: o relógio só anda quando deixa de valer. Se o cliente ainda não a abriu, o pedido se repete a cada 10 segundos
    if (!m.fin && CINES.FICA[m.cena] && CINES.FICA[m.cena](p)) {
      m.lim = CINES.tick + CINES.ESPERA * 20
      if (!m.abriu && (CINES.tick - m.desde) % 200 == 199) cineAbre(p, m.cena)
    }
    if (CINES.tick > m.lim) {
      if (!m.fin) cineTermina(p, 'sin respuesta')
      else { delete CINES.s[u]; cineConta() }
      return
    }
    // foi levado a outra dimensão ou morreu (/kill, o vazio): o lugar guardado já não serve, devolvê-lo ali poderia enterrá-lo
    if (!m.fin && (!p.isAlive() || String(p.level.dimension) != m.dim)) { m.vuelta = null; cineTermina(p, 'dimension'); return }
    // o dano é cortado em LivingAttackEvent, mas há mods que põem fogo sem passar por ali
    if (p.isOnFire()) p.extinguish()
    if (CINES.tick % 10 == 0) cineAparta(p)
    if (m.fin) return
    // ninguém o empurra nem a água o leva; se quebram o chão ele cai, e a queda não machuca
    if (Number(p.getY()) < m.p[1]) m.p[1] = Number(p.getY())
    var dx = Number(p.getX()) - m.p[0], dz = Number(p.getZ()) - m.p[2]
    if (dx * dx + dz * dz > 0.04) p.teleportTo(m.p[0], m.p[1], m.p[2])
    p.setAirSupply(p.getMaxAirSupply())
    if (!m.cena && CINES.tick % CINES.PULSO == 0) p.sendData(global.CINE.CANAL, { a: 'pulso', t: cineTempo(p) })
  })
}
const $CineUUID = Java.loadClass('java.util.UUID')
ServerEvents.tick(event => {
  CINES.tick++
  if (global.CINE.n > 0) cineCuida(event.server)
  if (CINES.tick % 10 == 0) cineSala(event.server)
})
PlayerEvents.loggedOut(event => { var u = String(event.player.getUuid()); delete CINES.s[u]; delete CINES.pend[u]; cineConta() })
ServerEvents.unloaded(event => { CINES.s = {}; CINES.pend = {}; CINES.ini = 0; cineConta() })

// Só operadores (quem olha uma cena não recebe dano, então não pode ser pedida por qualquer um).
// /cine opening e /cine <cena>: quem escreve vê de novo. /cine everyone: todo o servidor. As que cada arquivo acrescenta: CINES.ORDEN.nome = origem => true/false
ServerEvents.commandRegistry(event => {
  var C = event.commands, r = C.literal('cine').requires(s => s.hasPermission(2))
    .then(C.literal('opening').executes(c => { cinePede(c.source.getPlayerOrException(), true); return 1 }))
    .then(C.literal('everyone').executes(c => { c.source.server.players.forEach(p => cinePede(p, true)); return 1 }))
  Object.keys(CINES.SOLO).concat(Object.keys(CINES.ORDEN)).forEach(n => { r = r.then(C.literal(n).executes(c => (CINES.ORDEN[n] ? CINES.ORDEN[n](c.source) : global.cineSolo(c.source.getPlayerOrException(), n)) ? 1 : 0)) })
  event.register(r)
})
