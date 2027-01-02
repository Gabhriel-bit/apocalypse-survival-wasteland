// Quebrar e desmontar móveis. Tabelas em desarme_datos.js; a explicação está em docs/DESMONTAR.md.
// Precisa de registro.js e registro_datos.js (saque por lugar) e de ruina_moveis.js (global.ROTO: móvel -> resto -> material). Sem eles não liga.
//
// - Desmontar: clique direito com a ferramenta, depois de revistar. Demora, faz pouco barulho e dá mais.
// - Quebrar: como qualquer bloco. Rápido, faz muito barulho e dá pouco. O que há dentro sempre cai.
// - Agachado + ferramenta: levar o móvel inteiro (só os do mod, que não têm receita).
// - O resto fica à vista e não dá nada: cada móvel rende material uma única vez.
// - Só trabalha quando alguém toca num móvel. Não guarda nada por móvel quebrado: o bloco é a marca.
// Dentro de função chamada várias vezes é var, não const/let (Rhino).
(() => {
  const D = global.DESARME, RO = global.ROTO, ABRE = global.REGISTRO && global.REGISTRO.ABRE
  if (!RO || !ABRE) { console.warn('[desarme] falta ' + (RO ? 'registro_datos.js' : 'ruina_moveis.js') + ': móveis quebram como antes'); return }
  // o que não está na lista dos restos usa o do seu tipo (carros, máquinas) ou o da tabela RUA. SEM: os que não deixam resto
  const SEM = {}
  function liga(i, r) { if (RO.DE[i] || SEM[i]) return; if (D.DA[r].mat) SEM[i] = r; else RO.DE[i] = r }
  for (var idRua in D.RUA) liga(idRua, D.RUA[idRua])
  for (var idRev in global.REGISTRO.TIPO) if (D.TIPO[global.REGISTRO.TIPO[idRev]]) liga(idRev, D.TIPO[global.REGISTRO.TIPO[idRev]])
  // o móvel revistado deixa o mesmo resto que o fechado
  ;[RO.DE, SEM].forEach(m => Object.keys(m).forEach(i => { if (ABRE[i] && !m[ABRE[i]]) m[ABRE[i]] = m[i] }))
  const TFTB = (() => { try { return Java.loadClass('dev.ftb.mods.ftbteams.api.FTBTeamsAPI') } catch (e) { return null } })()
  const UUIDJ = Java.loadClass('java.util.UUID'), POS = Java.loadClass('net.minecraft.core.BlockPos'), REGS = Java.loadClass('net.minecraft.core.registries.Registries')
  const DES = global.DES = { obras: {}, rotos: 0 }, PASO = 5

  DES.resto = id => RO.DE[id] || SEM[id] || null
  // revistado (searched_) ou na altura dos prédios (low_) -> o bloco do mod
  DES.original = id => id.startsWith('apocalypse:') ? 'doomsday_decoration:' + id.slice(11).replace(/^searched_/, '').replace(/^low_/, '') : id
  DES.herramienta = id => id == 'minecraft:air' ? 'mano' : D.HERR[id] || null
  // lista de [item, quantidade]
  DES.tira = (l, azar, mas) => {
    var r = []
    l.forEach(q => { if (azar() < q[3]) r.push([q[0], q[1] + Math.floor(azar() * (q[2] - q[1] + 1))]) })
    if (mas && r.length && azar() < mas) { var c = l.filter(q => q[3] == 1); if (c.length) r.push([c[Math.floor(azar() * c.length)][0], 1]) }
    return r
  }
  DES.da = (id, resto) => D.PROPIO[DES.original(id)] || D.DA[resto].da
  // [ticks, barulho] conforme a ferramenta (a segunda e a terceira da lista são mais lentas) e o nível do ofício
  DES.plan = (resto, h, nivel) => {
    var d = D.DA[resto], i = d.h.indexOf(h), n = D.NIVEL[nivel], q = D.SUAVE.indexOf(h) >= 0 ? 1 : 2
    if (i < 0) return null
    return [Math.max(10, Math.round(d.t * (1 + i * 0.25) * n.t)), ['', 'bajo', 'medio'][Math.max(1, q - n.callado)]]
  }
  DES.nivel = (player, of) => of ? Math.min(4, player.persistentData.getCompound('oficios').getInt(of)) : 0

  function mesmoTime(player, dono) {
    if (!dono || dono == 'true' || String(player.uuid) == dono) return true
    try { if (TFTB && TFTB.api().isManagerLoaded()) return TFTB.api().getManager().arePlayersInSameTeam(player.uuid, UUIDJ.fromString(dono)) } catch (e) { console.warn('[desarme] FTB Teams: ' + e) }
    return false
  }
  // lugares da história: só se olha quando alguém toca num móvel
  function naHistoria(level, x, y, z) {
    var r = false
    try {
      var reg = level.registryAccess().registryOrThrow(REGS.STRUCTURE)
      level.structureManager().getAllStructuresAt(new POS(x, y, z)).keySet().forEach(s => { var k = String(reg.getKey(s)); D.ZONAS.forEach(p => { if (k.startsWith(p)) r = true }) })
    } catch (e) { console.warn('[desarme] zonas: ' + e) }
    return r
  }
  function tx(k) { return Text.translate('apocalypse.salvage.' + k) }
  DES.impede = (player, b) => {
    if (player.isCreative() && player.hasPermissions(2)) return null
    var d = regGuarda(player.server), k = 'p' + regChave(b.level, b.x, b.y, b.z)
    if (d.contains(k)) return mesmoTime(player, String(d.getString(k))) ? null : 'owned'
    return naHistoria(b.level, b.x, b.y, b.z) ? 'story' : null
  }
  // animação, partículas, som e troca pelo resto: global.rotura (ruina_quebra.js). Sem ela só troca o bloco
  // o último dado é a quantos blocos os zumbis ouvem: o som chega à mesma distância
  function paso(b, n, resto, ruido) {
    if (D.DA[resto].mat) { if (global.roturaSonido) global.roturaSonido(b.level, b.x, b.y, b.z, n, D.DA[resto].mat, D.RUIDO[ruido].r); return false }
    return !!(global.rotura && global.rotura.paso(b.level, b.x, b.y, b.z, n, RO.MATERIAL[resto], D.RUIDO[ruido].r))
  }
  DES.deja = (b, resto, ruido) => {
    var p = b.properties, f = p && p.containsKey('facing') ? String(p.get('facing')) : 'north'
    if (!paso(b, 3, resto, ruido)) D.DA[resto].mat ? b.set('minecraft:air') : b.set('apocalypse:' + resto, { facing: f }, 18)
    DES.rotos++
  }
  // a ferramenta gasta conforme o tempo: um ponto a cada dois segundos
  function gasta(p, ticks) { if (p.mainHandItem.isDamageableItem()) p.damageHeldItem('main_hand', Math.max(1, Math.round(ticks / 40))) }
  // Carpenter e Electrician (classes.js). Antes de regVacia, que apaga a marca de quem pôs
  function posto(b) { return regEhDeJogador(b.level, b.x, b.y, b.z, String(b.id)) }
  function rende(p, deJogador, l) { return global.clsMovel ? global.clsMovel(p, deJogador, l, () => Math.random()) : l }
  function solta(b, l) { l.forEach(q => b.popItem(Item.of(q[0], q[1]))) }

  // som da ferramenta: vem em outra PR
  function mano(o) { if (global.herramientaSonido) global.herramientaSonido(o.level, o.x, o.y, o.z, o.h, D.RUIDO[o.ruido].r) }
  // gesto da mão em primeira pessoa, também de outra PR: 0 ticks = parou no meio
  function gesto(p, h, ticks) { if (global.herramientaMano) global.herramientaMano(p, h, ticks) }
  // um erro no meio não trava ninguém: a obra é apagada e dá para começar outra
  function sigue(server, u) { try { anda(server, u) } catch (e) { delete DES.obras[u]; console.error('[desarme] ' + e) } }
  function anda(server, u) {
    var o = DES.obras[u]; if (!o) return
    var p = o.player, b = o.level.getBlock(o.x, o.y, o.z), dx = p.x - o.mede[0] - 0.5, dy = p.y + 1 - o.mede[1], dz = p.z - o.mede[2] - 0.5
    if (!p.isAlive() || p.getLevel() != o.level || dx * dx + dy * dy + dz * dz > 16 || p.hurtTime > 0 || String(b.id) != o.id || String(p.mainHandItem.id) != o.item) {
      delete DES.obras[u]; if (global.rotura && global.rotura.cancela) global.rotura.cancela(o.level, o.x, o.y, o.z)
      gesto(p, o.h, 0); if (p.isAlive()) p.displayClientMessage(tx('stopped').gray(), true); return
    }
    o.t += PASO
    var n = Math.floor(3 * o.t / o.total)
    if (n > o.n && n < 3) { o.n = n; paso(b, n, o.resto, o.ruido); regRuido(p, o.x, o.y, o.z, o.ruido); mano(o); p.swing('main_hand', false) }   // false: o braço se mexe para os outros, não para quem trabalha
    if (o.t < o.total) { p.displayClientMessage(tx(o.leva ? 'moving' : 'doing').gray().append(Text.of(' ')).append(Text.yellow('|'.repeat(Math.round(10 * o.t / o.total)))).append(Text.darkGray('|'.repeat(10 - Math.round(10 * o.t / o.total)))), true); return server.scheduleInTicks(PASO, () => sigue(server, u)) }
    delete DES.obras[u]
    DES.termina(p, b, o)
  }
  DES.termina = (p, b, o) => {
    var d = D.DA[o.resto], dono = regGuarda(p.server).contains('p' + regChave(b.level, b.x, b.y, b.z)), id = String(b.id), deJogador = posto(b)
    regRuido(p, b.x, b.y, b.z, o.ruido); mano(o); regVacia(b, p.server, p)
    gasta(p, o.total)
    p.displayClientMessage(Text.of(''), true)
    if (o.leva) { b.set('minecraft:air'); return b.popItem(Item.of(DES.original(id))) }
    solta(b, rende(p, deJogador, DES.tira(DES.da(id, o.resto), () => Math.random(), D.NIVEL[DES.nivel(p, d.of)].mas)))
    DES.deja(b, o.resto, o.ruido)
    // cada tipo de coisa conta uma vez: repetir não ensina nada
    var v = p.persistentData.getCompound('desarmado')
    if (!dono && !v.contains(o.resto)) { v.putBoolean(o.resto, true); p.persistentData.put('desarmado', v); if (global.oficioLeccion) global.oficioLeccion(p, d.of, o.resto) }
  }
  function toca(e) {
    if (String(e.hand) != 'MAIN_HAND' || e.player.isFake()) return
    var b = regPe(e.block, e.player), id = String(b.id), resto = DES.resto(id), item = String(e.player.mainHandItem.id), h = DES.herramienta(item), u = String(e.player.uuid), g = regGuarda(e.server), k = regChave(b.level, b.x, b.y, b.z)
    if (!resto || !h || h == 'mano' && D.DA[resto].h.indexOf('mano') < 0) return
    if (global.REGISTRO.TIPO[id] && !g.contains('p' + k) && !g.contains('v' + k)) return   // primeiro se revista: quem atende é registro.js
    // cama, estante e vidro de um jogador, e qualquer cama de noite: o clique é o do Minecraft
    if (id.startsWith('minecraft:') && (regEhDeJogador(b.level, b.x, b.y, b.z, id) || REG_CAMA.test(id) && regHoraDeDormir(b.level))) return
    if (regCaja(b.level, b.x, b.y, b.z, null)) return                                  // ainda tem coisa dentro
    var leva = e.player.shiftKeyDown && DES.original(id).startsWith('doomsday_decoration:') && D.PESADO.indexOf(resto) < 0, pl = DES.plan(resto, h, DES.nivel(e.player, D.DA[resto].of))
    if (!pl) { e.player.displayClientMessage(tx('need.' + D.DA[resto].h[0]).gray(), true); return }
    if (DES.obras[u]) return e.cancel()
    var no = DES.impede(e.player, b)
    if (no) { e.player.displayClientMessage(tx(no).red(), true); return e.cancel() }
    DES.empieza(e.server, e.player, b, resto, h, pl, leva, e.block)
    e.cancel()
  }
  // tocado: um carro ocupa vários blocos, e a distância até quem trabalha se mede do lado em que ele tocou
  DES.empieza = (server, p, b, resto, h, pl, leva, tocado) => {
    var u = String(p.uuid), q = tocado || b
    DES.obras[u] = { player: p, level: b.level, x: b.x, y: b.y, z: b.z, mede: [q.x, q.y, q.z], id: String(b.id), item: String(p.mainHandItem.id), resto: resto, h: h, total: pl[0], ruido: pl[1], leva: leva, t: 0, n: 0 }
    gesto(p, h, pl[0])
    server.scheduleInTicks(PASO, () => sigue(server, u))
  }
  // A quebra do jogo é cancelada: assim o móvel do mod não cai inteiro, serve qualquer ferramenta e fica o resto
  DES.golpe = (p, b, resto) => {
    var id = String(b.id), deJogador = posto(b)
    regVacia(b, p.server, p); solta(b, rende(p, deJogador, DES.tira(D.DA[resto].golpe, () => Math.random(), 0)))
    DES.deja(b, resto, 'alto'); regRuido(p, b.x, b.y, b.z, 'alto')
    if (RO.MATERIAL[resto] == 'vidrio' && p.mainHandItem.isEmpty() && Math.random() < 0.35) { p.attack(2); p.displayClientMessage(tx('cut').red(), true) }
    else gasta(p, 40)
  }
  function rompe(e) {
    var p = e.player, b = regPe(e.block, p), id = String(b.id), resto = DES.resto(id)
    if (!resto || !p || p.isFake() || p.isCreative()) return
    var no = DES.impede(p, b)
    if (no) { p.displayClientMessage(tx(no).red(), true); return e.cancel() }
    // cama, estante ou vidro de um jogador, agachado ou com Toque Suave: como sempre no Minecraft
    if (id.startsWith('minecraft:') && (p.shiftKeyDown || regEhDeJogador(b.level, b.x, b.y, b.z, id) || p.mainHandItem.enchantments.containsKey('minecraft:silk_touch'))) return
    DES.golpe(p, b, resto); e.cancel()
  }
  global.DES_MUEBLE = {}
  var ids = DES.ids = Object.keys(RO.DE).concat(Object.keys(SEM))
  ids.forEach(i => { global.DES_MUEBLE[i] = 1; BlockEvents.rightClicked(i, toca); BlockEvents.broken(i, rompe) })
  // carros e móveis grandes: de lado, o que se toca é a celda invisível; sem isto o mod quebra o dono e não cai nada
  BlockEvents.rightClicked('doomsday_decoration:vehicle_collision', toca); BlockEvents.broken('doomsday_decoration:vehicle_collision', rompe)
  PlayerEvents.loggedOut(e => { delete DES.obras[String(e.player.uuid)] })
})()
