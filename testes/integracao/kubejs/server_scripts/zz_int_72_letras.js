// Integração: torre já posta e amuleto já equipado antes de sair o charCodeAt dos scripts. Com --antes-com, letras_antes monta tudo com o pack
// anterior e letras_depois abre o mesmo mundo com o novo:
//   python testes/integracao/roda.py --raiz NOVO --antes-com ANTERIOR --suites letras_antes,letras_depois
const INT_L = { x: 1100, y: 200, z: 0, nome: 'BotLetras', dims: ['minecraft:overworld', 'minecraft:the_nether'] }

function intLetrasNivel(server, d) { return server.getLevel(d) }
function intLetrasTorre(server, d) { return INT_IMachine.ofMachine(intLetrasNivel(server, d), new INT_BlockPos(INT_L.x, INT_L.y, INT_L.z)).get() }
function intLetrasFalso(m) { return String(tmsFake(m, global.torreDebug()[tmsChave(m)], 1).getUuid()) }
function intLetrasZumbi(server, d) {
  var L = intLetrasNivel(server, d)
  L.getBlock(INT_L.x + 8, INT_L.y + 4, INT_L.z).set('minecraft:stone')      // sombra: o zumbi não queima
  return intMob(L, 'minecraft:zombie', INT_L.x + 8, INT_L.y, INT_L.z, { NoAI: true, PersistenceRequired: true })
}
function intLetrasLiga(server, on) { INT_L.dims.forEach(d => global.torreMudaCfg(intLetrasTorre(server, d), k => { k.putInt('on', on); k.putInt('filtro', 15) })) }
// três gemas de vida no mesmo amuleto: hoje vale uma, +10
function intLetrasAmuleto() {
  var g = '{id:"apotheosis:gem",Count:1b,tag:{gem:"apotheosis:core/brawlers",affix_data:{rarity:"apotheosis:ancient"}}}'
  return Item.of('kubejs:amuleto_alerta', '{affix_data:{rarity:"apotheosis:ancient",sockets:3,gems:[' + g + ',' + g + ',' + g + ']}}')
}

intSuite('letras_antes', c => [
  [0, () => {
    var P = INT_L, p = c.v.p = intBot(c.server, P.nome, P.x - 5, P.y, P.z)
    INT_L.dims.forEach(d => {
      var em = 'execute in ' + d + ' run ', a = (P.x - 14) + ' ', b = (P.x + 14) + ' '
      c.server.runCommandSilent(em + 'forceload add ' + a + '-14 ' + b + '14')
      c.server.runCommandSilent(em + 'fill ' + a + P.y + ' -14 ' + b + (P.y + 12) + ' 14 air')
      c.server.runCommandSilent(em + 'fill ' + a + (P.y - 1) + ' -14 ' + b + (P.y - 1) + ' 14 stone')
      intLimpa(intLetrasNivel(c.server, d), P.x, P.y, P.z, 20)
    })
    c.v.vida = Number(p.getMaxHealth())
    intSlotsAmuleto(p).setStackInSlot(0, intLetrasAmuleto())
  }],
  [40, () => INT_L.dims.forEach(d => intLetrasNivel(c.server, d).getBlock(INT_L.x, INT_L.y, INT_L.z).set('kubejs:torre_monitoramento'))],
  [10, () => {
    INT_L.dims.forEach(d => {
      var m = intLetrasTorre(c.server, d), cd = m.getCustomData().copy()
      cd.putString('dono', String(c.v.p.getUuid())); cd.putString('donoNome', INT_L.nome)
      m.setCustomData(cd)
      m.getTraitByName('arma').storage.setStackInSlot(1, intArma('tacz:glock_17', 17))
      m.getTraitByName('municao').storage.setStackInSlot(0, Item.of('tacz:ammo', 60, '{AmmoId:"tacz:9mm"}'))
      m.getTraitByName('energy').storage.receiveEnergy(1000000, false)
    })
    intLetrasLiga(c.server, 1)
    c.v.z = INT_L.dims.map(d => intLetrasZumbi(c.server, d))
  }],
  [200, () => {
    var r = { vida: c.v.vida, com: Number(c.v.p.getMaxHealth()), dono: String(c.v.p.getUuid()), falso: INT_L.dims.map(d => intLetrasFalso(intLetrasTorre(c.server, d))) }
    INT_L.dims.forEach((d, i) => c.ok('antes, a torre mata o zumbi em ' + d, !c.v.z[i].isAlive(), 'vida ' + c.v.z[i].getHealth()))
    c.igual('três gemas de vida iguais valem uma', r.com - r.vida, 10)
    intLetrasLiga(c.server, 0)
    c.server.persistentData.putString('int_letras', JSON.stringify(r))
    intSai(c.server, INT_L.nome)
  }]
])

intSuite('letras_depois', c => [
  [100, () => { c.v.p = intBot(c.server, INT_L.nome); c.v.r = JSON.parse(String(c.server.persistentData.getString('int_letras'))) }],
  [40, () => {
    var p = c.v.p, r = c.v.r
    c.igual('o amuleto já equipado não dobra', p.getMaxHealth(), r.com)
    intSlotsAmuleto(p).setStackInSlot(0, Item.of('minecraft:air'))
  }],
  [40, () => {
    c.igual('ao tirar o amuleto não fica bônus preso', c.v.p.getMaxHealth(), c.v.r.vida)
    intSlotsAmuleto(c.v.p).setStackInSlot(0, intLetrasAmuleto()); intSlotsAmuleto(c.v.p).setStackInSlot(1, intLetrasAmuleto())
    INT_L.dims.forEach(d => c.igual('o dono continua o mesmo em ' + d, intLetrasTorre(c.server, d).getCustomData().getString('dono'), c.v.r.dono))
    INT_L.dims.forEach(d => c.ok('o dono ainda abre a torre em ' + d, tmsPode(intLetrasTorre(c.server, d), c.v.p)))
    intLetrasLiga(c.server, 1)
    c.v.z = INT_L.dims.map(d => intLetrasZumbi(c.server, d))
  }],
  [200, () => {
    var f = INT_L.dims.map(d => intLetrasFalso(intLetrasTorre(c.server, d)))
    c.igual('dois amuletos com as mesmas gemas valem um', c.v.p.getMaxHealth(), c.v.r.com)
    INT_L.dims.forEach((d, i) => c.ok('depois, a torre ainda mata em ' + d, !c.v.z[i].isAlive(), 'vida ' + c.v.z[i].getHealth()))
    c.igual('na superfície o atirador falso é o mesmo', f[0], c.v.r.falso[0])
    c.ok('no Nether o atirador falso tem identidade própria', f[1] != f[0], f[1])
    INT_L.dims.forEach(d => { var L = intLetrasNivel(c.server, d); L.getBlock(INT_L.x, INT_L.y, INT_L.z).set('minecraft:air'); intLimpa(L, INT_L.x, INT_L.y, INT_L.z, 20) })
    intSai(c.server, INT_L.nome)
  }]
])
