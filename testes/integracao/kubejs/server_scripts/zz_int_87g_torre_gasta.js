// Integração: a arma gasta na Torre de Monitoramento, os estados vizinhos (emperrada, sem munição, recarregando) e um aviso de tiro
// por bala que sai. Uma torre por caso, no ar e a 36 blocos uma da outra (o alcance é 16), todas ao mesmo tempo.
//   roda.py --suites torre_gasta        (1 min com o servidor no ar; mundo novo ou usado)
// Linhas "[GASTA]" no registro: balas que nasceram, avisos ao cliente, dano, munição, energia e por quais estados cada face passou.

const TG = { casos: [], tick: 0, liga: false, quem: {} }
const TG_PASSO = 36, TG_LADO = 5, TG_VIDA = 1000
const TG_Maquina = Java.loadClass('com.lowdragmc.mbd2.api.machine.IMachine')
const TG_IGun = Java.loadClass('com.tacz.guns.api.item.IGun')

// o: { armas: {face: {id, modo, pente, dano, antes (desgaste já ganho em torre), emperrada}}, reparo, balas: [[tipo, quantas]] }
function tgCaso(nome, o) {
  var n = TG.casos.length
  TG.casos.push({ nome: nome, o: o, x: TG.x + (n % TG_LADO) * TG_PASSO, y: 240, z: TG.z + Math.floor(n / TG_LADO) * TG_PASSO, faces: {}, mobs: [] })
}
function tgBloco(c, q, id) { c.level.getBlock(q.x, q.y, q.z).set(id) }
function tgMaq(c, q) { return TG_Maquina.ofMachine(c.level, new INT_BlockPos(q.x, q.y, q.z)).get() }
function tgArma(c, q, f) { return tgMaq(c, q).getTraitByName('arma').storage.getStackInSlot(f) }
function tgFE(c, q) { return Number(tgMaq(c, q).getTraitByName('energy').storage.getEnergyStored()) }
function tgPente(g) { var ig = TG_IGun.getIGunOrNull(g); return Number(ig.getCurrentAmmoCount(g)) + (ig.hasBulletInBarrel(g) ? 1 : 0) }
function tgBalas(c, q) {
  var m = tgMaq(c, q), n = 0
  ;['municao', 'municao_extra'].forEach(t => { var s = m.getTraitByName(t).storage; for (var i = 0; i < s.getSlots(); i++) n += Number(s.getStackInSlot(i).getCount()) })
  Object.keys(q.o.armas).forEach(f => { n += tgPente(tgArma(c, q, Number(f))) })
  return n
}
function tgFoto(c, q, f) {
  var g = tgArma(c, q, f), x = q.faces[f]
  return { balas: x.balas, avisos: x.avisos, dano: Number(g.getDamageValue()), municao: tgBalas(c, q), fe: tgFE(c, q), feridas: x.feridas, t: TG.tick, caiu: x.desde }
}
function tgAcha(nome) { return TG.casos.filter(q => q.nome == nome)[0] }

function tgMonta(c, q) {
  tgBloco(c, q, 'minecraft:air'); tgBloco(c, q, 'kubejs:torre_monitoramento')
  var m = tgMaq(c, q)
  Object.keys(q.o.armas).forEach(f => {
    var a = q.o.armas[f]
    var nbt = '{GunId:"' + a.id + '",GunFireMode:"' + (a.modo || 'AUTO') + '",GunCurrentAmmoCount:' + (a.pente === undefined ? 20 : a.pente) + (a.pente === 0 ? '' : ',HasBulletInBarrel:1b') +
      (a.dano ? ',Damage:' + a.dano : '') + (a.antes ? ',TorreDesgaste:' + a.antes : '') + (a.emperrada ? ',Jammed:1b' : '') + '}'
    m.getTraitByName('arma').storage.setStackInSlot(Number(f), Item.of('tacz:modern_kinetic_gun', nbt))
    q.faces[f] = { balas: 0, avisos: 0, feridas: 0, estados: [], conta: {}, antigo: 0, prox: 0, nasceu: [], desde: null, alvoFora: 0 }
  })
  if (q.o.reparo) m.getTraitByName('upgrade_reparo').storage.setStackInSlot(0, Item.of('kubejs:upgrade_torre_reparo'))
  ;(q.o.balas || []).forEach((b, i) => m.getTraitByName('municao').storage.setStackInSlot(i, Item.of('tacz:ammo', b[1], '{AmmoId:"tacz:' + b[0] + '"}')))
  m.getTraitByName('energy').storage.receiveEnergy(1000000, false)
}
function tgZumbis(c, q) {
  Object.keys(q.o.armas).forEach(f => {
    var fc = TMS.FACES[Number(f)]
    var e = intMob(c.level, 'minecraft:zombie', q.x, q.y, q.z, { NoAI: true, NoGravity: true, PersistenceRequired: true, Silent: true })
    e.setPos(q.x + 0.5 + fc.dx * 8, q.y - 0.6, q.z + 0.5 + fc.dz * 8); e.setMaxHealth(TG_VIDA); e.setHealth(TG_VIDA)
    q.mobs.push(e)
  })
}

// a bala que nasce no mundo é a prova do tiro, sem passar pela conta da torre
EntityEvents.spawned(event => {
  if (!TG.liga || String(event.entity.type) != 'tacz:bullet') return
  var d = event.entity.getOwner(), x = d == null ? null : TG.quem[String(d.getUuid())]
  if (x) { x.balas++; x.nasceu.push(Number(Date.now())) }
})
EntityEvents.hurt(event => {
  if (!TG.liga) return
  var a = event.source.getActual(), x = a == null ? null : TG.quem[String(a.getUuid())]
  if (x) x.feridas++
})

ServerEvents.tick(event => {
  if (!TG.liga) return
  TG.tick++
  TG.casos.forEach(q => {
    var rt = TMS_RT[q.chave]
    if (!rt) return
    q.mobs.forEach(e => { if (e.isAlive()) e.setHealth(TG_VIDA) })
    Object.keys(q.faces).forEach(k => {
      var x = q.faces[k], f = rt.faces[Number(k)], e = TMS.ESTADOS[f.estado][0], fora = e == 'Broken' || e == 'Repairing'
      if (f.fp && !x.uuid) { x.uuid = String(f.fp.getUuid()); TG.quem[x.uuid] = x }
      if (x.estados[x.estados.length - 1] != e) x.estados.push(e)
      x.conta[e] = (x.conta[e] || 0) + 1
      if (fora && f.alvo) x.alvoFora++
      if (fora && x.desde == null) x.desde = { balas: x.balas, avisos: x.avisos, t: TG.tick, resto: tgFoto({ level: TG.level }, q, Number(k)) }
      // o que o cliente tocava antes: a cadência de fábrica enquanto a face diz "Firing" com alvo
      if (e == 'Firing' && f.alvo && x.rpm && TG.tick >= x.prox) { x.prox = TG.tick + Math.max(1, Math.round(1200 / x.rpm)); x.antigo++ }
    })
  })
})

// conta os avisos sem mudar o que eles fazem; aceita a forma de antes (máquina, face) e a de agora (mundo, x, y, z, face)
const TG_AVISA = tmsAvisaTiro
tmsAvisaTiro = function (a, b, c, d, e) {
  var velho = c === undefined, p = velho ? a.getPos() : null
  if (TG.liga) TG.casos.forEach(q => { var k = String(Number(velho ? b : e)); if (q.faces[k] && q.x == (velho ? p.getX() : b) && q.z == (velho ? p.getZ() : d)) q.faces[k].avisos++ })
  if (velho) TG_AVISA(a, b); else TG_AVISA(a, b, c, d, e)
}

intSuite('torre_gasta', c => {
  var AK = o => Object.assign({ id: 'tacz:ak47' }, o || {}), b = [['762x39', 60], ['762x39', 60]]
  var som = { 'som Glock': 'tacz:glock_17', 'som AKM': 'tacz:ak47', 'som MG338': 'daffas_arsenal:mg338', 'som AWP': 'tacz:ai_awp' }
  var linha = (q, f) => {
    var x = q.faces[f], p = tgFoto(c, q, f), r = [], i
    for (i = 1; i < x.nasceu.length; i++) r.push(x.nasceu[i] - x.nasceu[i - 1])
    r.sort((m, n) => m - n)
    console.info('[GASTA] ' + q.nome + ' ' + 'NESW'[f] + ': balas ' + x.balas + ', avisos ' + x.avisos + ', som de antes ' + x.antigo + ', feridas ' + x.feridas + ', dano ' + p.dano + ', municao ' + q.tinha + ' -> ' + p.municao +
      ', FE ' + p.fe + ', intervalo mediano ' + (r.length ? r[Math.floor(r.length / 2)] : '-') + ' ms, de fabrica ' + (x.rpm ? Math.round(60000 / x.rpm) : '-') + ' ms, ticks ' + JSON.stringify(x.conta) + ', passou por ' + x.estados.slice(0, 14).join(' > '))
  }
  var acabou = (n, f, balas) => {      // parou de vez: nada mais saiu depois de ficar fora, e só gasta a energia de espera
    var q = tgAcha(n), x = q.faces[f], p = tgFoto(c, q, f), d = x.desde
    c.ok(n + ': fica fora e mostra Broken', d != null && x.estados[x.estados.length - 1] == 'Broken', x.estados.slice(0, 20).join(' > '))
    if (d == null) return
    c.igual(n + ': balas até quebrar', d.balas, balas)
    c.igual(n + ': nenhuma bala depois', x.balas - d.balas, 0)
    c.igual(n + ': nenhum som depois', x.avisos - d.avisos, 0)
    c.igual(n + ': munição parada', p.municao, d.resto.municao)
    c.ok(n + ': só a energia de espera', Math.abs((d.resto.fe - p.fe) - (p.t - d.t) * TMS.FE.espera) <= 100, (d.resto.fe - p.fe) + ' FE em ' + (p.t - d.t) + ' ticks')
    c.igual(n + ': sem alvo enquanto está fora', x.alvoFora, 0)
  }
  return [
    [0, () => {
      var s = c.level.getSharedSpawnPos()
      TG.casos = []; TG.tick = 0; TG.liga = false; TG.quem = {}; TG.level = c.level
      TG.x = s.getX() - 72; TG.z = s.getZ() - 54
      c.server.runCommandSilent('forceload add ' + (TG.x - 16) + ' ' + (TG.z - 16) + ' ' + (TG.x + TG_PASSO * 4 + 16) + ' ' + (TG.z + TG_PASSO * 3 + 16))
      c.server.runCommandSilent('gamerule doMobSpawning false'); c.server.runCommandSilent('gamerule doDaylightCycle false'); c.server.runCommandSilent('time set 18000')
      tgCaso('chega ao fim atirando', { armas: { 1: AK({ dano: 990 }) }, balas: b })
      tgCaso('posta ja gasta', { armas: { 1: AK({ dano: 1000 }) }, balas: b })
      tgCaso('posta gasta e vazia', { armas: { 1: AK({ dano: 1000, pente: 0 }) }, balas: b })
      tgCaso('pistola no limite dela', { armas: { 1: { id: 'tacz:glock_17', modo: 'SEMI', dano: 797, pente: 17 } }, balas: [['9mm', 60]] })
      tgCaso('reparo, gasta na torre', { armas: { 1: AK({ dano: 1000, antes: 300 }) }, balas: b, reparo: true })
      tgCaso('reparo, desgaste de fora', { armas: { 1: AK({ dano: 1000 }) }, balas: b, reparo: true })
      tgCaso('quatro faces, a leste gasta', { armas: { 0: AK(), 1: AK({ dano: 1000 }), 2: AK(), 3: AK() }, balas: b.concat(b) })
      tgCaso('emperrada', { armas: { 1: AK({ emperrada: true }) }, balas: b })
      tgCaso('emperrada e gasta', { armas: { 1: AK({ emperrada: true, dano: 1000 }) }, balas: b })
      tgCaso('sem municao', { armas: { 1: AK({ pente: 0 }) } })
      tgCaso('recarregando', { armas: { 1: AK({ pente: 0 }) }, balas: b })
      tgCaso('som Glock', { armas: { 1: { id: som['som Glock'], modo: 'SEMI', pente: 17 } }, balas: [['9mm', 64], ['9mm', 64], ['9mm', 64]] })
      tgCaso('som AKM', { armas: { 1: AK({ pente: 30 }) }, balas: b.concat(b) })
      tgCaso('som MG338', { armas: { 1: { id: som['som MG338'], pente: 75 } }, balas: [['338', 30], ['338', 30], ['338', 30], ['338', 30]] })
      tgCaso('som AWP', { armas: { 1: { id: som['som AWP'], modo: 'SEMI', pente: 5 } }, balas: [['338', 30], ['338', 30]] })
      tgCaso('rajada', { armas: { 1: { id: 'tacz:m16a4', modo: 'BURST', pente: 30 } }, balas: [['556x45', 60], ['556x45', 60]] })
      TG.casos.forEach(q => { tgMonta(c, q); q.chave = tmsChave(tgMaq(c, q)) })
      // num mundo recém-criado os chunks do forceload demoram, e a torre só tem tick quando eles têm
      INT.chao = { x: TG.x + TG_PASSO * 2, z: TG.z + TG_PASSO * 1.5, raio: TG_PASSO * 2 + 8, t: 0 }
    }],
    [40, () => {
      TG.casos.forEach(q => {
        intPerto(c.level, q.x, q.y, q.z, 16).forEach(e => { if (!e.isPlayer()) e.discard() })
        q.tinha = tgBalas(c, q); tgZumbis(c, q)
        // enquanto os chunks ficavam prontos a torre já destravou e reparou: a cena recomeça aqui
        Object.keys(q.faces).forEach(f => { var g = tgArma(c, q, Number(f)), a = q.o.armas[f]; if (a.emperrada) g.getNbt().putBoolean('Jammed', true); if (a.antes) g.setDamageValue(a.dano); q.faces[f].rpm = Number(TG_IGun.getIGunOrNull(g).getRPM(g)) })
      })
      TG.liga = true
    }],
    [1000, () => {
      TG.liga = false
      TG.casos.forEach(q => Object.keys(q.faces).forEach(f => linha(q, Number(f))))
      acabou('chega ao fim atirando', 1, 10)
      acabou('posta ja gasta', 1, 0)
      acabou('posta gasta e vazia', 1, 0)
      acabou('pistola no limite dela', 1, 3)
      acabou('reparo, desgaste de fora', 1, 0)
      acabou('emperrada e gasta', 1, 0)
      var q = tgAcha('reparo, gasta na torre'), x = q.faces[1], p
      c.ok(q.nome + ': para, conserta e volta a atirar', x.estados.indexOf('Repairing') >= 0 && x.estados.lastIndexOf('Firing') > x.estados.indexOf('Repairing') && x.balas > x.desde.balas, x.balas + ' balas, ' + x.desde.balas + ' antes de parar; ' + x.estados.slice(0, 20).join(' > '))
      c.ok(q.nome + ': não pisca entre um estado e outro', x.estados.filter(e => e == 'Repairing').length <= 10, x.estados.filter(e => e == 'Repairing').length + ' paradas em 50 s')
      c.igual(q.nome + ': sem alvo enquanto conserta', x.alvoFora, 0)
      q = tgAcha('quatro faces, a leste gasta')
      c.ok(q.nome + ': ela parada', q.faces[1].balas == 0 && q.faces[1].avisos == 0 && q.faces[1].estados[q.faces[1].estados.length - 1] == 'Broken', q.faces[1].balas + ' balas, ' + q.faces[1].estados.join(' > '))
      ;[0, 2, 3].forEach(f => c.ok(q.nome + ': a ' + 'NESW'[f] + ' atira', q.faces[f].balas >= 20, q.faces[f].balas + ' balas'))
      q = tgAcha('emperrada'); x = q.faces[1]
      c.ok('emperrada: destrava e atira', x.estados.indexOf('Clearing jam') >= 0 && x.estados.indexOf('Clearing jam') < 2 && x.balas > 10, x.balas + ' balas, ' + x.estados.slice(0, 8).join(' > '))
      q = tgAcha('sem municao'); x = q.faces[1]
      c.ok('sem munição: No ammo, sem tiro nem som', x.estados[x.estados.length - 1] == 'No ammo' && x.balas + x.avisos == 0, x.estados.join(' > '))
      q = tgAcha('recarregando'); x = q.faces[1]
      c.ok('recarregando: recarrega e atira', x.estados.indexOf('Reloading') >= 0 && x.estados.indexOf('Reloading') < 2 && x.balas > 10, x.balas + ' balas, ' + x.estados.slice(0, 8).join(' > '))
      TG.casos.forEach(q => Object.keys(q.faces).forEach(f => {
        var x = q.faces[f]
        c.ok(q.nome + ' ' + 'NESW'[f] + ': um aviso por bala', x.avisos == x.balas, x.avisos + ' avisos, ' + x.balas + ' balas (som de antes: ' + x.antigo + ')')
      }))
      Object.keys(som).concat(['rajada']).forEach(n => { q = tgAcha(n); c.ok(n + ': atirou', q.faces[1].balas > 5, q.faces[1].balas); c.igual(n + ': uma bala da munição por tiro', q.tinha - tgBalas(c, q), q.faces[1].balas) })
    }],
    // passo próprio: uma exceção no de cima não deixa zumbis para a suíte seguinte, que usa o mesmo lugar
    [0, () => {
      TG.casos.forEach(q => { q.mobs.forEach(e => e.discard()); tgBloco(c, q, 'minecraft:air') })
      c.server.runCommandSilent('forceload remove all')
    }]
  ]
})
