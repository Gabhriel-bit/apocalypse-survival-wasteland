// Integração: num hotel infestado de Larkin os baús abrem sempre, e a primeira vez acordam 2 infectados do prédio, ou 4 se o baú guarda armas (predio_trancado.js).
// Depois, duas mortes de verdade: a última anota o prédio limpo no mapa de papel de quem está perto (mapa_cambios.js).
// As contas de cada baú ficam em local/predio.json.   Dentro de funções é var (Rhino).
// Rodar: roda.py --raiz <worktree> --sementes -3590386801903754608 --suites predio
var IP_Mao = Java.loadClass('net.minecraft.world.InteractionHand'), IP_Toque = Java.loadClass('net.minecraft.world.phys.BlockHitResult'), IP_Vec3 = Java.loadClass('net.minecraft.world.phys.Vec3'), IP_Dir = Java.loadClass('net.minecraft.core.Direction')
var IP = { baus: [], quer: 16 }

intSuite('predio', c => {
  var L = c.level, S = c.server, k = VD.antes && VD.antes.k, D = Java.loadClass('mcjty.lostsouls.data.LostSoulData'), Cfg = Java.loadClass('mcjty.lostsouls.setup.Config'), info = Java.loadClass('mcjty.lostsouls.setup.ModSetup').lostCities.getLostInfo(L), m = null, d = null, sitios = []
  var toca = a => { var p = c.v.p; p.closeMenu(); p.gameMode.useItemOn(p, L, p.getMainHandItem(), IP_Mao.MAIN_HAND, new IP_Toque(new IP_Vec3(a[0] + 0.5, a[1] + 0.5, a[2] + 0.5), IP_Dir.UP, new INT_BlockPos(a[0], a[1], a[2]), false)); return p.containerMenu != p.inventoryMenu }
  // os do Lost Souls que perseguem o robô
  var vem = () => { var r = []; L.getEntities().forEach(e => { var t = false; e.getTags().forEach(q => { if (String(q).indexOf('_ls_/') == 0) t = true }); if (t && e.isAlive() && e.getTarget && e.getTarget() == c.v.p) r.push(e) }); return r }
  var limpa = () => { var l = []; L.getEntities().forEach(e => { var t = false; e.getTags().forEach(q => { if (String(q).indexOf('_ls_/') == 0) t = true }); if (t) l.push(e) }); l.forEach(e => e.discard()) }
  // os que o nosso script acordou com o último baú, e por que faltou algum
  var nossos = () => PTA.nota ? PTA.nota.quem.filter(e => e.isAlive()) : []
  var luz = () => { try { return Number(L.getMaxLocalRawBrightness(c.v.p.blockPosition())) } catch (e) { return '?' } }
  var porque = () => {
    var q = PTA.nota; if (!q) return 'o clique não chegou a acordar ninguém'
    return 'pedidos ' + q.quer + ', já por perto ' + q.perto + ', acordados ' + q.quem.length + '; lugares recusados: fora do prédio ' + q.fora + ', sem chão ' + q.semChao + ', à vista ' + q.visto + '; sumiram ' + q.quem.filter(e => !e.isAlive()).length +
      '; sem alvo: ' + (q.quem.filter(e => e.isAlive() && e.getTarget() != c.v.p).map(e => String(e.type) + ' a ' + Math.round(longe(e, [c.v.p.x, 0, c.v.p.z]))).join(', ') || 'nenhum') + '; luz ' + luz()
  }
  var longe = (e, a) => Math.sqrt(Math.pow(e.x - a[0] - 0.5, 2) + Math.pow(e.z - a[2] - 0.5, 2)), forte = i => i % 2 == 1
  // o primeiro chunk do prédio, que é o que o Lost Souls escreve na etiqueta dos seus
  var multi = () => info.getChunkInfo(sitios[0][0] >> 4, sitios[0][2] >> 4).getMultiBuildingInfo(), raiz = () => { var x = sitios[0][0] >> 4, z = sitios[0][2] >> 4, q = multi(); return q ? [x - q.offsetX(), z - q.offsetZ()] : [x, z] }
  var marca = () => '_ls_/minecraft:overworld/' + raiz().join('/'), marcado = e => { var r = false; e.getTags().forEach(q => { if (String(q) == marca()) r = true }); return r }
  var notas = () => (mjsLee(c.v.p).cambios || []).filter(q => q[0] == 'safe')
  var mata = () => { var a = sitios[0], e = L.createEntity('minecraft:zombie'); e.setPosition(a[0] + 0.5, a[1], a[2] + 0.5); e.setNoAi(true); e.getTags().add(marca()); e.spawn(); e.attack(L.damageSources().playerAttack(c.v.p), 5000) }
  var espera = 0
  c.folga = 700000
  var passos = [
    // o mapa só anota depois que o vale está pronto (mapa_cambios.js): num mundo novo leva uns quatro minutos
    [20, () => { if ((!VD.r || VD.C || VD.falta) && ++espera < 400) c.i-- }],
    [0, () => {
      intDia(S, 0, 1000); k = VD.antes && VD.antes.k
      m = (k ? k.m : []).filter(q => q[3] == 'hotel')[0]; c.ok('há um hotel', m != null); if (m == null) return
      for (var i = 0; i < 3; i++) for (var j = 0; j < 3; j++) L.getChunk(Number(m[1]) + i, Number(m[2]) + j)
      d = D.getSoulData(L, Number(m[1]), Number(m[2]), info); c.ok('está infestado', d.isHaunted() && Number(d.getTotalMobs()) >= 34, d.getTotalMobs()); d.setNumberKilled(0)
      c.v.p = intBot(S, 'BotPredio', Number(m[1]) * 16 + 24, 120, Number(m[2]) * 16 + 24)
    }],
    [40, () => {
      if (!m) return
      // lugares de verdade: chão, dois blocos livres, teto e paredes em volta
      for (var y = 58; y < 110; y++) for (var i = 1; i < 47; i += 2) for (var j = 1; j < 46; j += 2) {
        var x = Number(m[1]) * 16 + i, z = Number(m[2]) * 16 + j
        if (ptLivre(L, x, y, z) && ptLivre(L, x, y, z + 1) && ptLote(L, x, z) && ptDentro(L, x, y, z) && !sitios.some(q => Math.abs(q[0] - x) + Math.abs(q[2] - z) + Math.abs(q[1] - y) * 2 < 14)) sitios.push([x, y, z])
      }
      c.ok('há onde pôr baús', sitios.length >= IP.quer, sitios.length)
      sitios = sitios.filter((q, i) => i % Math.max(1, Math.floor(sitios.length / IP.quer)) == 0).slice(0, IP.quer)
      c.igual('a tranca do mod está desligada', String(Cfg.LOCK_CHESTS_UNTIL_CLEARED.get()), 'false')
    }]
  ]
  for (var n = 0; n < IP.quer; n++) (n => {
    passos.push([2, () => { var a = sitios[n]; if (!a) return; limpa(); c.v.p.setHealth(20); c.v.p.setNoGravity(false); intLeva(c.v.p, a[0], a[1], a[2] + 1); S.runCommandSilent('setblock ' + a.join(' ') + ' lootr:lootr_chest[facing=south]{LootTable:"apocalypse:chests/' + (forte(n) ? 'militar' : 'casa') + '"}') }])
    passos.push([5, () => {
      var a = sitios[n]; if (!a) return
      PTA.nota = null; var abriu = toca(a), l = PTA.nota ? PTA.nota.quem.slice(PTA.nota.perto) : []
      // onde nasceram os novos, antes de andarem
      IP.baus.push({ onde: a, forte: forte(n), abriu: abriu, acordou: PTA.nota ? PTA.nota.quem.length : 0, longe: l.map(e => Math.round(longe(e, a) * 10) / 10), alto: l.map(e => Math.round(e.y - a[1])), lote: l.every(e => ptLote(L, Math.floor(e.x), Math.floor(e.z)) == ptLote(L, a[0], a[2])), marca: l.every(marcado) })
    }])
    passos.push([4, () => {                                            // o recém-nascido aceita o alvo nos ticks seguintes: aqui muitos ainda não. Fica só no registro
      var a = sitios[n], o = IP.baus[IP.baus.length - 1]; if (!a || !o) return
      o.vem = nossos().filter(e => e.getTarget() == c.v.p).length; o.porque = porque()
      c.v.meus = PTA.nota ? PTA.nota.quem : []; PTA.nota = null; o.denovo = toca(a); o.depois = nossos().length; c.v.p.closeMenu()
    }])
    passos.push([96, () => {                                          // cinco segundos depois, a que distância estão os que este baú acordou e perseguem quem o abriu. Os que o mod criou por conta própria vão à parte
      var a = sitios[n], o = IP.baus[IP.baus.length - 1]; if (!a || !o) return
      var meus = c.v.meus || [], v = vem(), meu = e => meus.some(q => String(q.uuid) == String(e.uuid)) === true
      o.em5s = v.filter(meu).map(e => Math.round(longe(e, a) * 10) / 10); o.alheios = v.length - o.em5s.length; o.vida = Number(c.v.p.getHealth())
    }])
  })(n)
  return passos.concat([
    [2, () => {
      if (!m) return
      var B = IP.baus, com = B.filter(o => o.em5s.length > 0)
      JsonIO.write('local/predio.json', { baus: B, total: Number(d.getTotalMobs()) })
      c.igual('todos os baús abriram, também da segunda vez', B.filter(o => o.abriu && o.denovo).length, IP.quer)
      c.ok('em cinco segundos, quase todos têm alguém vindo', com.length >= B.length * 0.7, com.length + ' de ' + B.length + '; aos quatro ticks, ' + B.filter(o => o.vem > 0).length)
      c.igual('nunca mais do que 2, ou 4 com armas', B.filter(o => o.acordou > (o.forte ? 4 : 2)).length, 0)
      c.igual('a segunda vez não acorda mais', B.filter(o => o.depois > 0).length, 0)
      B.forEach(o => { if (o.em5s.length < (o.forte ? 4 : 2)) console.info('[PREDIO] ' + o.onde.join(' ') + ': aos 5 s vêm ' + o.em5s.length + ' de ' + o.acordou + ' (e ' + o.alheios + ' do mod); aos 4 ticks: ' + o.porque) })
      c.igual('a 7 blocos ou mais, no mesmo prédio', B.filter(o => !o.lote || o.longe.some(q => q < 7 || q > 17.5)).length, 0)
      c.igual('todos levam a etiqueta do prédio inteiro', B.filter(o => !o.marca).length, 0)
      // cada um que morre conta para limpar o prédio
      limpa(); d.setNumberKilled(0); var a = (com[0] || { onde: sitios[0] }).onde; PTA.nota = null; S.persistentData.getCompound('infest_baus').remove(String(L.getDimension()) + '|' + a.join(',')); intLeva(c.v.p, a[0], a[1], a[2] + 1); toca(a)
      var l = nossos(); c.ok('o baú de novo fechado acorda outra vez', l.length > 0, l.length); l.forEach(e => e.attack(L.damageSources().playerAttack(c.v.p), 10000)); c.igual('os que morrem contam para limpar', Number(d.getNumberKilled()), l.length)
      // prédio limpo: abre e ninguém vem
      limpa(); d.setNumberKilled(Number(d.getTotalMobs())); S.persistentData.getCompound('infest_baus').remove(String(L.getDimension()) + '|' + a.join(',')); PTA.nota = null; c.ok('limpo: o baú abre', toca(a)); c.igual('limpo: ninguém acorda', nossos().length, 0); c.v.p.closeMenu()
      ;[['MESSAGE_UNSAFE_BUILDING', 'trancado'], ['MESSAGE_BUILDING_HAUNTED', 'infestado'], ['MESSAGE_BUILDING_CLEARED', 'limpo'], ['MESSAGE_BUILDING_HALFWAY', 'metade']].forEach(q => c.igual(q[0], String(Cfg[q[0]].get()), 'apocalypse.predio.' + q[1]))
      sitios.forEach(q => S.runCommandSilent('setblock ' + q.join(' ') + ' air'))
      limpa(); c.v.p.persistentData.putString('apoc_mapa', JSON.stringify({ v: 2, hojas: ['ruta'], marcas: [], vistos: [], n: 0 })); d.setNumberKilled(Math.round(Number(d.getTotalMobs())) - 2); mata()
    }],
    [5, () => { if (!m) return; c.igual('o mod contou a morte', Math.round(Number(d.getNumberKilled())), Math.round(Number(d.getTotalMobs())) - 1); c.igual('falta um: o mapa não diz nada', notas().length, 0); mata() }],
    [5, () => {
      if (!m) return
      var n = notas(), q = multi(); c.igual('limpo: uma nota', n.length, 1)
      if (n.length) { c.igual('é a de prédio limpo', n[0][0], 'safe'); c.igual('no centro do prédio', n[0][1] + ',' + n[0][2], (raiz()[0] * 16 + (q ? q.w() : 1) * 8) + ',' + (raiz()[1] * 16 + (q ? q.h() : 1) * 8)) }
      d.setNumberKilled(0); intSai(S, 'BotPredio')
    }]
  ])
})
