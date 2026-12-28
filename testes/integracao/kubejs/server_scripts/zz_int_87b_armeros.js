// Integração: suportes de armas. Nos prédios de verdade, só nasce com armas à mostra o que vai dar uma: um dos três da loja de armas, às vezes o do
// posto militar e o do acampamento. Os outros nascem saqueados. O que mostra armas dá sempre uma, também antes de qualquer capítulo.
// As contas ficam em local/armeros.json. Procura os prédios como a suíte das notas (zz_int_88_notas.js), sem gerar o que não precisa.   Dentro de funções é var (Rhino).
const INT_AR = { cinder_armeria: [1, 1], cinder_cabana: [2, 2], cinder_campamento: [3, 3], estacion_tren: [3, 3], mina: [2, 2], prision: [7, 3], pueblo_bomberos_0_2: [3, 3], pueblo_puesto: [3, 3], puesto: [3, 3] }
const INT_AR_LUGAR = ['armeria', 'campamento_militar', 'cantera', 'correo', 'planta_agua', 'antena', 'aserradero', 'ferreteria', 'radio', 'vivero']

function intArAcha(level, o, r) {
  var info = Java.loadClass('mcjty.lostcities.LostCities').lostCitiesImp.getLostInfo(level), sx = Math.floor(o[0] / 16), sz = Math.floor(o[1] / 16), a, b, ci, m, id, k
  for (a = -o[2]; a <= o[2]; a++) for (b = -o[2]; b <= o[2]; b++) {
    ci = info.getChunkInfo(sx + a, sz + b); if (!ci.isCity()) continue
    m = ci.getMultiBuildingInfo(); id = m == null ? String(ci.getBuildingType()).replace(/_0_0$/, '') : Number(m.offsetX()) == 0 && Number(m.offsetZ()) == 0 ? String(m.buildingType()) : ''
    id = id.replace('apocalypse:', ''); k = (sx + a) + ',' + (sz + b)
    if (INT_AR[id] && !r[k] && Object.keys(r).filter(q => r[q].id == id).length < 3) r[k] = { id: id, x: sx + a, z: sz + b, cheios: [], vazios: [] }
  }
}
function intArOlha(level, p) {
  var d = INT_AR[p.id], bx = level.getMinBuildHeight()
  for (var i = 0; i < d[0]; i++) for (var j = 0; j < d[1]; j++) {
    var ss = level.getChunk(p.x + i, p.z + j).getSections()
    for (var s = 0; s < ss.length; s++) {
      if (ss[s].hasOnlyAir() || !ss[s].maybeHas(e => String(e.getBlock().getId()).indexOf(':weapon_rack') > 0)) continue
      for (var y = 0; y < 16; y++) for (var x = 0; x < 16; x++) for (var z = 0; z < 16; z++) {
        var id = String(ss[s].getBlockState(x, y, z).getBlock().getId()); if (id.indexOf(':weapon_rack') < 0) continue
        ;(id.endsWith('_4') ? p.vazios : p.cheios).push([(p.x + i) * 16 + x, bx + s * 16 + y, (p.z + j) * 16 + z])
      }
    }
  }
}
function intArArmas(l) { var r = []; l.forEach(s => { var t = s.nbt; if (String(s.id) == 'tacz:modern_kinetic_gun' && t != null) r.push(String(t.getString('GunId'))) }); return r }

intSuite('armeros', c => {
  var L = c.level, passos = [], pronto = () => typeof VD != 'undefined' && !!VD.r && VD.fase == 'listo'
  function espera() {
    if (!pronto() && ++c.v.t < 240) { passos.push([60, espera]); return }
    c.ok('o vale está pronto', pronto(), c.v.t + ' esperas'); if (!pronto()) { passos.push([1, () => intSai(c.server, 'BotArmero')]); return }
    intNotasOnde(L).forEach(o => passos.push([1, () => intArAcha(L, o, c.v.acha)]))
    passos.push([1, () => { Object.keys(c.v.acha).forEach(k => passos.push([1, () => intArOlha(L, c.v.acha[k])])); passos.push([1, confere]) }])
  }
  function confere() {
    var P = Object.keys(c.v.acha).map(k => c.v.acha[k]), por = {}; P.forEach(p => { por[p.id] = (por[p.id] || 0) + 1 })
    c.v.out = { achados: por, predios: P }; JsonIO.write('local/armeros.json', c.v.out)
    c.ok('há prédios com suporte', P.length > 3, JSON.stringify(por))
    c.igual('todo prédio tem os seus suportes', P.filter(p => p.cheios.length + p.vazios.length != ({ cinder_armeria: 3, prision: 3 }[p.id] || 1)).map(p => p.id + ' ' + p.x + ',' + p.z).join(' '), '')
    c.igual('fora da loja de armas, do posto e do acampamento, todos nascem saqueados', P.filter(p => !/armeria|puesto|campamento/.test(p.id) && p.cheios.length).map(p => p.id).join(' '), '')
    var loja = P.filter(p => p.id == 'cinder_armeria')[0]; c.ok('a loja de armas existe neste mundo', loja != null); if (loja == null) { passos.push([1, () => intSai(c.server, 'BotArmero')]); return }
    c.igual('um dos três suportes da loja mostra armas', loja.cheios.length + ' de ' + (loja.cheios.length + loja.vazios.length), '1 de 3')
    var a = loja.cheios[0], v = loja.vazios[0], p = c.v.p, toca = q => { p.closeMenu(); p.setNoGravity(true); p.teleportTo(q[0] + 0.5, q[1], q[2] + 0.5); p.gameMode.useItemOn(p, L, p.getMainHandItem(), INT_Mao.MAIN_HAND, new INT_Toque(new INT_Vec3(q[0] + 0.5, q[1] + 0.5, q[2] + 0.5), INT_Dir.UP, new INT_BlockPos(q[0], q[1], q[2]), false)) }
    c.igual('a loja é reconhecida', String(global.cuartoDe(L, a[0], a[1], a[2]).lugar), 'armeria')
    var i, g, n = 0; for (i = 0; i < 200; i++) { g = intArArmas(regSaca(L, a[0], a[1], a[2], 'armero', p)); if (g.length == 1) n++ }
    c.igual('duzentas buscas, duzentas armas', n, 200)
    var velho = global.cuartoDe, mil = 0; n = 0
    global.cuartoDe = () => ({ lugar: 'puesto', cuarto: 'armeria' })
    try { for (i = 0; i < 200; i++) { g = intArArmas(regSaca(L, a[0], a[1], a[2], 'armero', p)); if (g.length == 1) n++; if (g.some(q => !/glock_17|m9a4|p320|m870/.test(q))) mil++ } } finally { global.cuartoDe = velho }
    c.igual('no posto também, sem nenhum capítulo', n, 200); c.igual('e sem arma militar antes do capítulo 3', mil, 0)
    passos.push([1, () => toca(a)])
    passos.push([60, () => {
      var m = p.containerMenu, l = [], j; if (m != p.inventoryMenu) for (j = 0; j < 9; j++) l.push(m.getSlot(j).getItem())
      c.igual('revistado à mão: uma arma dentro', intArArmas(l).length, 1); c.igual('e o suporte fica vazio', String(L.getBlock(a[0], a[1], a[2]).id), 'doomsday_decoration:weapon_rack_4')
      toca(v)
    }])
    passos.push([60, () => { c.ok('o saqueado não dá nada', p.containerMenu == p.inventoryMenu); p.closeMenu(); intSai(c.server, 'BotArmero') }])
  }
  passos.push([0, () => {
    c.v.p = intBot(c.server, 'BotArmero', 0, 200, 0); botLimpaTags(c.v.p); intDia(c.server, 1, 1000); c.v.acha = {}; c.v.t = 0; c.v.p.setNoGravity(true); c.v.p.abilities.invulnerable = true
    // os dez lugares novos têm linhas próprias, e não as de uma casa
    var R = global.REGISTRO; c.igual('os dez lugares têm linhas', INT_AR_LUGAR.filter(l => !Object.keys(R.TABLA).some(k => k.split('|')[1] && k.split('|')[1].split('.')[0] == l)).join(' '), '')
  }], [20, espera])
  c.folga = 1500000
  return passos
})
