// Integração: nenhum aldeão negocia (startup_scripts/aldeanos_sin_tratos.js).
//   roda.py --raiz NOVO --suites aldeanos_sin_tratos,aldeano_toma_oficio
//   roda.py --raiz NOVO --antes-com ANTERIOR --suites aldeanos_antes,aldeanos_depois      mundo antigo: o que os aldeões já criados guardam
const AL_T = Java.loadClass('net.minecraft.world.entity.npc.VillagerTrades'), AL_M = Java.loadClass('java.util.HashMap'), AL_O = Java.loadClass('net.minecraft.world.item.trading.MerchantOffers')
const AL_R = Java.loadClass('net.minecraftforge.registries.ForgeRegistries'), AL_TAG = Java.loadClass('net.minecraft.nbt.CompoundTag')
const AL = { x: 5200, y: 200, z: 0, nome: 'BotAldea' }
function alDiz(t) { console.info('[ALDEANOS] ' + t) }
// quantas trocas há: { oficio: n }
function alOficios() {
  var r = {}
  AL_R.VILLAGER_PROFESSIONS.getKeys().forEach(k => { r[String(k)] = 0 })
  new AL_M(AL_T.TRADES).entrySet().forEach(e => { var n = 0; new AL_M(e.getValue()).values().forEach(a => { n += Number(a.length) }); r[String(AL_R.VILLAGER_PROFESSIONS.getKey(e.getKey()))] = n })
  return r
}
function alSoma(r) { var n = 0, k; for (k in r) n += r[k]; return n }
function alAmbulante() { var n = 0; new AL_M(AL_T.WANDERING_TRADER_TRADES).values().forEach(a => { n += Number(a.length) }); return n }
function alCria(L, i, of, nivel, xp, extra) {
  var d = { VillagerData: { profession: of, level: nivel, type: 'minecraft:plains' }, Xp: NBT.i(xp), PersistenceRequired: true }, k
  for (k in extra || {}) d[k] = extra[k]
  return intMob(L, 'minecraft:villager', AL.x - 12 + (i % 9) * 3, AL.y, AL.z - 12 + Math.floor(i / 9) * 3, d)
}
function alAbre(p, a) { p.containerMenu = p.inventoryMenu; p.interactOn(a, 'MAIN_HAND'); return p.containerMenu != p.inventoryMenu }
function alPalco(c) {
  intDia(c.server, 3, 2000); c.server.runCommandSilent('gamerule doMobSpawning false')
  c.server.runCommandSilent('forceload add ' + (AL.x - 24) + ' -24 ' + (AL.x + 24) + ' 24'); intPlataforma(c.server, AL.x, AL.y, AL.z, 20)
}
function alBot(c) { var p = intBot(c.server, AL.nome, AL.x, AL.y, AL.z + 16); intLeva(p, AL.x, AL.y, AL.z + 16); c.level.getChunkSource().move(p); return p }

intSuite('aldeanos_sin_tratos', c => {
  var L = c.level, confere = q => {
    var r = alOficios(), k, com = []; for (k in r) if (r[k]) com.push(k + ' ' + r[k])
    alDiz(q + ': ' + alSoma(r) + ' trocas em ' + Object.keys(r).length + ' ofícios; ambulante ' + alAmbulante())
    c.ok(q + ': nenhum ofício tem trocas', Object.keys(r).length >= 15 && com.length == 0, com.join(', ')); c.ok(q + ': o vendedor ambulante não entra nesta conta', alAmbulante() > 50, alAmbulante())
  }
  return [
    [0, () => { alPalco(c); confere('ao abrir o mundo'); c.igual('o vendedor ambulante não aparece mais', String(c.level.getGameRules().getBoolean(Java.loadClass('net.minecraft.world.level.GameRules').RULE_DO_TRADER_SPAWNING)), 'false') }],
    [1, () => {      // o aviso que o /reload dá: o Forge monta tudo de novo a partir do original
      var E = Java.loadClass('net.minecraftforge.event.TagsUpdatedEvent'); Java.loadClass('net.minecraftforge.common.MinecraftForge').EVENT_BUS.post(new E(c.server.registryAccess(), false, false)); confere('depois de recarregar')
    }],
    [20, () => { c.v.p = alBot(c); intLimpa(L, AL.x, AL.y, AL.z, 30) }],
    [20, () => { c.v.a = []; Object.keys(alOficios()).forEach((k, i) => { c.v.a.push(alCria(L, i, k, 1, 0)); c.v.a.push(alCria(L, i + 27, k, 5, 250)) }) }],
    [2, () => {
      var abriu = [], semGesto = [], ofertas = 0
      c.v.p.getInventory().clearContent()
      c.v.a.forEach(a => { var n = String(a.getVillagerData().getProfession()); if (alAbre(c.v.p, a)) abriu.push(n); c.v.p.interactOn(a, 'OFF_HAND'); if (Number(a.getUnhappyCounter()) <= 0) semGesto.push(n); ofertas += Number(a.getOffers().size()) })
      c.ok('o clique não abre tela em nenhum ofício, nível 1 nem 5', c.v.a.length >= 30 && !abriu.length, c.v.a.length + ' aldeões; abriram ' + abriu.join(', '))
      c.ok('todos balançam a cabeça', !semGesto.length, semGesto.join(', ')); c.igual('ofertas somadas', ofertas, 0)
      c.ok('ninguém fica preso numa venda', c.v.a.every(a => !a.isTrading() && a.getTradingPlayer() == null))
      c.v.a.forEach(a => { a.restock(); a.shouldRestock() }); c.v.pos = c.v.a.map(a => [Number(a.getX()), Number(a.getZ())])
    }],
    [400, () => {
      var vivos = c.v.a.filter(a => a.isAlive()), mexeu = c.v.a.filter((a, i) => Math.abs(a.getX() - c.v.pos[i][0]) + Math.abs(a.getZ() - c.v.pos[i][1]) > 1).length
      c.igual('20 s depois seguem todos vivos', vivos.length, c.v.a.length); c.ok('e andando', mexeu > c.v.a.length / 2, mexeu + ' de ' + c.v.a.length)
      c.ok('nenhum sobe de nível nem ganha experiência', c.v.a.every(a => { var n = Number(a.getVillagerData().getLevel()), x = Number(a.getVillagerXp()); return n == 1 && x == 0 || n == 5 && x == 250 }), c.v.a.map(a => a.getVillagerData().getLevel() + '/' + a.getVillagerXp()).join(' '))
      var t = new AL_TAG(), a = c.v.a[0], b; a.saveWithoutId(t); b = L.createEntity('minecraft:villager'); b.load(t); c.igual('salvar e abrir: segue sem ofertas', Number(b.getOffers().size()), 0)
      c.v.a.forEach(q => q.discard()); intSai(c.server, AL.nome)
    }]
  ]
})

intSuite('aldeano_toma_oficio', c => {
  var L = c.level, of = { 'minecraft:lectern': 'librarian', 'ae2:charger': 'fluix_researcher' }, ids = Object.keys(of)
  return [
    [0, () => { alPalco(c); c.v.p = alBot(c); intLimpa(L, AL.x, AL.y, AL.z, 30); c.v.n = 0 }],
    [40, () => ids.forEach((id, i) => { L.getBlock(AL.x - 8 + i * 16, AL.y, AL.z).set(id) })],
    [20, () => { c.v.a = ids.map((id, i) => intMob(L, 'minecraft:villager', AL.x - 6 + i * 12, AL.y, AL.z + 1, { PersistenceRequired: true })) }],
    [20, () => { if (c.v.a.some(a => String(a.getVillagerData().getProfession()) == 'none') && ++c.v.n < 90) { c.i--; return } }],
    [5, () => {
      var n = c.v.a.map(a => String(a.getVillagerData().getProfession()))
      c.ok('os dois pegam o ofício do bloco', ids.every(id => n.some(k => k.indexOf(of[id]) >= 0)), n.join(', ') + ' em ' + c.v.n + ' s')
      c.v.a.forEach((a, i) => { c.igual(n[i] + ': ofertas', Number(a.getOffers().size()), 0); c.ok(n[i] + ': o clique não abre tela e ele balança a cabeça', !alAbre(c.v.p, a) && Number(a.getUnhappyCounter()) > 0) })
    }],
    [600, () => {
      c.v.a.forEach(a => { c.ok(a.getVillagerData().getProfession() + ': meio minuto depois segue nível 1, sem vender', Number(a.getVillagerData().getLevel()) == 1 && Number(a.getVillagerXp()) == 0 && !a.isTrading() && Number(a.getOffers().size()) == 0) ; a.discard() })
      ids.forEach((id, i) => L.getBlock(AL.x - 8 + i * 16, AL.y, AL.z).set('minecraft:air')); intSai(c.server, AL.nome)
    }]
  ]
})

// ---------- mundo antigo ----------
intSuite('aldeanos_antes', c => {
  var L = c.level
  return [
    [0, () => alPalco(c)],
    [20, () => { c.v.p = alBot(c); intLimpa(L, AL.x, AL.y, AL.z, 30); var r = alOficios(); c.v.r = r; alDiz('antes: ' + alSoma(r) + ' trocas ' + JSON.stringify(r) + '; ambulante ' + alAmbulante()); c.ok('o pack anterior tem trocas', alSoma(r) > 300, alSoma(r)) }],
    [20, () => {
      var i = 0, o = 0, abriu = 0, k
      c.v.a = []; for (k in c.v.r) if (c.v.r[k]) for (var n = 1; n <= 2; n++) c.v.a.push(alCria(L, i++, k, n, n * 10 - 9, { Tags: ['al_velho'] }))
      c.v.a.forEach(a => { o += Number(a.getOffers().size()); if (alAbre(c.v.p, a)) abriu++; a.setTradingPlayer(null) })
      alCria(L, i++, 'minecraft:farmer', 1, 0, { Tags: ['al_novo'] }).getOffers()      // ninguém comprou dele e não tem bloco de ofício
      // um aldeão que virou infectado guarda a lista e a devolve ao ser curado
      var z = intMob(L, 'minecraft:zombie_villager', AL.x, AL.y, AL.z + 10, { NoAI: true, PersistenceRequired: true, Tags: ['al_zumbi'], VillagerData: { profession: 'minecraft:farmer', level: 2, type: 'minecraft:plains' }, Xp: NBT.i(15) }); z.setTradeOffers(c.v.a.filter(a => String(a.getVillagerData().getProfession()) == 'farmer')[0].getOffers().createTag())
      alDiz('antes: ' + c.v.a.length + ' aldeões com ' + o + ' ofertas; ' + abriu + ' abrem a tela'); c.igual('todos abrem a tela', abriu, c.v.a.length)
      intMob(L, 'minecraft:wandering_trader', AL.x + 12, AL.y, AL.z + 12, { NoAI: true, DespawnDelay: 40000, Tags: ['al_ambulante'] }).getOffers()
      c.server.persistentData.putString('int_aldea', JSON.stringify({ a: c.v.a.length, o: o }))
    }],
    [20, () => intSai(c.server, AL.nome)]
  ]
})
intSuite('aldeanos_depois', c => {
  var L = c.level, acha = t => intPerto(L, AL.x, AL.y, AL.z, 40).filter(e => e.getTags().contains(t))
  return [
    [60, () => { c.v.p = alBot(c); c.v.g = JSON.parse(String(c.server.persistentData.getString('int_aldea'))) }],
    [60, () => {
      var o = 0, abriu = 0; c.v.a = acha('al_velho'); c.igual('o pack novo não tem trocas', alSoma(alOficios()), 0)
      c.v.a.forEach(a => { o += Number(a.getOffers().size()); if (alAbre(c.v.p, a)) abriu++; a.setTradingPlayer(null) })
      alDiz('depois: ' + c.v.a.length + ' aldeões de antes com ' + o + ' ofertas; ' + abriu + ' ainda abrem a tela (antes ' + JSON.stringify(c.v.g) + ')')
      c.igual('e com o nível e a experiência', c.v.a.filter(a => Number(a.getVillagerXp()) == Number(a.getVillagerData().getLevel()) * 10 - 9).length, c.v.g.a); acha('al_novo').forEach(a => alDiz('nunca vendeu e não tem bloco de ofício: ' + a.getVillagerData().getProfession() + ' com ' + a.getOffers().size() + ' ofertas')); c.igual('os de antes seguem aqui', c.v.a.length, c.v.g.a); c.igual('e guardam as ofertas: a regra nova não os alcança', o, c.v.g.o)
      var w = acha('al_ambulante')[0]; c.ok('o vendedor ambulante que já estava segue com as trocas', !!w && Number(w.getOffers().size()) > 0); if (w) w.discard()
      // um deles vende e chega à experiência do nível 2
      var v = c.v.v = c.v.a.filter(a => Number(a.getVillagerData().getLevel()) == 1)[0]; v.setVillagerXp(9); v.notifyTrade(v.getOffers().get(0))
    }],
    [100, () => {
      var v = c.v.v; c.igual('quem ainda vende sobe de nível sem travar', Number(v.getVillagerData().getLevel()), 2); c.igual('e fica com as ofertas que tinha, sem ganhar outras', Number(v.getOffers().size()), 2)
      c.ok('e ainda abre a tela', alAbre(c.v.p, v)); v.setTradingPlayer(null)
      c.v.nivel = c.v.a.map(a => a.getVillagerData().getLevel() + '/' + a.getVillagerXp()).join(' ')
    }],
    [5, () => {      // SÓ MEDE: o pack não faz isto. Esvaziar custa quanto, e deixa o aldeão bem?
      var t, i, lim = AL_O, abriu = 0, a = c.v.a, copia = a.map(q => q.getOffers())
      var gira = n => { for (i = 0; i < n; i++) a.forEach((q, j) => { q.setOffers(copia[j]); if (!q.getOffers().isEmpty()) q.setOffers(new lim()) }) }
      gira(200); t = Date.now(); gira(2000); t = Date.now() - t      // 200 voltas de aquecimento; cada volta devolve as ofertas e esvazia
      alDiz('esvaziar: ' + (t / 2 / a.length).toFixed(2) + ' µs por aldeão, com o devolver incluído (' + a.length + ' aldeões, 2000 voltas em ' + t + ' ms)')
      t = Date.now(); for (i = 0; i < 2000; i++) a.forEach(q => { if (!q.getOffers().isEmpty()) q.setOffers(new lim()) }); t = Date.now() - t
      alDiz('olhar um aldeão já vazio: ' + (t / 2 / a.length).toFixed(2) + ' µs')
      a.forEach(q => { if (alAbre(c.v.p, q)) abriu++ }); c.igual('esvaziados, nenhum abre a tela', abriu, 0); c.ok('e balançam a cabeça', a.every(q => Number(q.getUnhappyCounter()) > 0 && !q.isTrading()))
      var z = acha('al_zumbi')[0]; c.ok('o infectado segue aqui', !!z); var d = new AL_TAG(); z.saveWithoutId(d); alDiz('o infectado guarda ofertas: ' + d.contains('Offers')); d.putInt('ConversionTime', 20); z.load(d)
    }],
    [200, () => {
      var a = c.v.a, cur = intPerto(L, AL.x, AL.y, AL.z, 40).filter(e => String(e.type) == 'minecraft:villager' && !e.getTags().contains('al_novo') && !a.some(q => q.getUuid().equals(e.getUuid())))
      c.igual('o infectado curado volta aldeão', cur.length, 1); if (cur[0]) alDiz('curado: ' + cur[0].getVillagerData().getProfession() + ' com ' + cur[0].getOffers().size() + ' ofertas')
      c.ok('10 s depois: vivos, com o ofício, o nível e a experiência de antes', a.every(q => q.isAlive()) && a.map(q => q.getVillagerData().getLevel() + '/' + q.getVillagerXp()).join(' ') == c.v.nivel)
      var t = new AL_TAG(), b = L.createEntity('minecraft:villager'); a[0].saveWithoutId(t); b.load(t); c.igual('esvaziado, salvar e abrir não devolve nada', Number(b.getOffers().size()), 0); intSai(c.server, AL.nome)
    }]
  ]
})
