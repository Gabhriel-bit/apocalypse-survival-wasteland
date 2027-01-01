// A Terminal tática num servidor dedicado, com dois jogadores: clique de verdade, gasto, Curios, entrega, morte, reconexão e Nether. mapa_tatico.js
intSuite('mapa_tatico', c => {
  var s = c.server, v = c.v, L = c.level, Mao = Java.loadClass('net.minecraft.world.InteractionHand').MAIN_HAND, T = MT.ID, J = n => INT.bots[n]
  var poe = (p, id, slot, dano) => { var q = Item.of(id); if (dano) q.setDamageValue(dano); p.inventory.setItem(slot, q) }, da = (p, slot) => p.inventory.getItem(slot), dano = q => Number(q.getDamageValue())
  var usa = (p, slot) => { p.inventory.selected = slot; p.gameMode.useItem(p, p.level, p.getMainHandItem(), Mao) }, vazio = p => p.inventory.clearContent()
  return [
    [0, () => { intPlataforma(s, 900, 200, 900, 12); intBot(s, 'TacUm', 900, 200, 900); intBot(s, 'TacDois', 904, 200, 900) }],
    [40, () => { vazio(J('TacUm')); vazio(J('TacDois')); poe(J('TacUm'), T, 0); poe(J('TacUm'), MJ_NAV, 1); poe(J('TacUm'), MJS.GPS, 2, 300); c.ok('nova vem desligada', !mtEnc(da(J('TacUm'), 0))); usa(J('TacUm'), 0) }],
    [10, () => { c.ok('o clique liga', mtEnc(da(J('TacUm'), 0)) && mtActiva(J('TacUm'))); c.ok('o outro jogador não vê nada', !mtActiva(J('TacDois'))); v.d = dano(da(J('TacUm'), 0)); v.t = s.getTickCount() }],
    [800, () => {
      c.igual('um ponto a cada 4 s', dano(da(J('TacUm'), 0)) - v.d, 10); c.igual('o navegador e o GPS não gastam', dano(da(J('TacUm'), 1)) + '/' + dano(da(J('TacUm'), 2)), '0/300')
      var d = mtLee(J('TacUm')); mtCambia(d, { op: 'pon', s: 3, c: 2, x: -40, z: 77, t: 'Água' }); J('TacUm').persistentData.putString(MT.DATO, JSON.stringify(d)); usa(J('TacUm'), 1)
    }],
    [30, () => { c.ok('o navegador ligado desliga a terminal', mtEnc(da(J('TacUm'), 1)) && !mtEnc(da(J('TacUm'), 0)) && !mtActiva(J('TacUm'))); usa(J('TacUm'), 0) }],
    [30, () => {
      c.ok('e a terminal desliga o navegador', !mtEnc(da(J('TacUm'), 1)) && mtActiva(J('TacUm'))); J('TacDois').inventory.setItem(0, da(J('TacUm'), 0).copy()); da(J('TacUm'), 0).setCount(0)
    }],
    [30, () => {
      c.ok('entregue ligada: passa a ser do outro', !mtActiva(J('TacUm')) && mtActiva(J('TacDois'))); c.igual('cada um com as suas marcas', mtLee(J('TacUm')).m.length + '/' + mtLee(J('TacDois')).m.length, '1/0')
      var q = da(J('TacDois'), 0).copy(); da(J('TacDois'), 0).setCount(0); v.cinto = MJ_Curios.getCuriosInventory(J('TacDois')).resolve().get().getStacksHandler('tool_belt'); c.ok('há lugar no cinto', v.cinto.isPresent()); if (v.cinto.isPresent()) v.cinto.get().getStacks().setStackInSlot(0, q)
    }],
    [100, () => { var q = v.cinto.get().getStacks().getStackInSlot(0); c.ok('vale no Curios', mtActiva(J('TacDois'))); v.d = dano(q); c.ok('e gasta', v.d > 10, v.d); v.cinto.get().getStacks().setStackInSlot(0, Item.of('minecraft:air')) }],
    [30, () => { c.ok('fora do Curios desliga', !mtActiva(J('TacDois'))); poe(J('TacUm'), T, 0, 1797); usa(J('TacUm'), 0) }],
    [200, () => { c.igual('sem pilha: para no fim e desliga', dano(da(J('TacUm'), 0)) + '/' + mtEnc(da(J('TacUm'), 0)) + '/' + mtActiva(J('TacUm')), '1799/false/false'); usa(J('TacUm'), 0) }],
    [10, () => { c.ok('e não liga mais', !mtEnc(da(J('TacUm'), 0))); vazio(J('TacUm')); poe(J('TacUm'), T, 0); poe(J('TacUm'), T, 1); usa(J('TacUm'), 0); da(J('TacUm'), 1).getOrCreateTag().putBoolean('on', true) }],
    [30, () => { c.igual('duas ligadas: fica uma', mtEnc(da(J('TacUm'), 0)) + '/' + mtEnc(da(J('TacUm'), 1)), 'true/false'); intSai(s, 'TacUm') }],
    [20, () => { intBot(s, 'TacUm', 900, 200, 900) }],
    [40, () => {
      c.ok('ao voltar continua ligada, com a marca', mtActiva(J('TacUm')) && mtLee(J('TacUm')).m[0].t == 'Água'); c.igual('o mundo tem um número só', mtMundo(s), mtMundo(s)); c.ok('de 16 letras', /^[a-z0-9]{16}$/.test(mtMundo(s)))
      s.runCommandSilent('execute in minecraft:the_nether run tp TacUm 0 200 0')
    }],
    [60, () => { c.igual('no Nether', String(J('TacUm').level.dimension), 'minecraft:the_nether'); v.d = dano(da(J('TacUm'), 0)) }],
    [200, () => { c.igual('lá não gasta', dano(da(J('TacUm'), 0)), v.d); c.ok('e continua ligada', mtActiva(J('TacUm'))); s.runCommandSilent('execute in minecraft:overworld run tp TacUm 900.5 200 900.5') }],
    [60, () => { intRenasce(s, 'TacUm') }],
    [40, () => {
      c.ok('ao morrer perde o mapa e fica com as marcas', !mtActiva(J('TacUm')) && mtLee(J('TacUm')).m.length == 1, intConta(J('TacUm'), T))
      var r = s.getRecipeManager().byKey(new (Java.loadClass('net.minecraft.resources.ResourceLocation'))('apocalypse:tactical_terminal')); c.ok('a receita existe', r.isPresent()); c.igual('dá uma terminal', String(r.get().getResultItem(L.registryAccess()).id), T); c.igual('três por três, com nove peças', r.get().getIngredients().size(), 9)
      // a mesa de verdade: nove peças na grade, sem passar pela receita guardada em `r`
      var P = 'immersiveengineering:plate_steel', E = 'immersiveengineering:component_electronic', PILHA = 'apocalypse:radio_battery', MESA = Java.loadClass('net.minecraft.world.item.crafting.RecipeType').CRAFTING, Grade = Java.loadClass('net.minecraft.world.inventory.TransientCraftingContainer')
      var poeNaMesa = l => { var g = new Grade(J('TacUm').inventoryMenu, 3, 3), i; for (i = 0; i < l.length; i++) g.setItem(i, Item.of(l[i])); var o = s.getRecipeManager().getRecipeFor(MESA, g, L); return { g: g, r: o.isPresent() ? o.get() : null } }
      var pecas = centro => [P, 'securitycraft:camera_monitor', P, E, centro, E, P, PILHA, P], m = poeNaMesa(pecas('minecraft:compass')), q = m.r == null ? null : m.r.assemble(m.g, L.registryAccess()), volta = 0, i
      c.ok('sai com uma bússola comum', q != null && String(q.id) == T, q); if (m.r != null) { var resto = m.r.getRemainingItems(m.g); for (i = 0; i < resto.size(); i++) if (!resto.get(i).isEmpty()) volta++ }
      c.igual('com a carga de uma pilha inteira, desligada, e sem devolver nada', q == null ? '' : mtPila(q) + '/' + mtEnc(q) + '/' + volta, '1799/false/0')
      c.ok('o GPS e o navegador já não entram, nem a bússola do Laboratório Zero', [MJS.GPS, MJ_NAV, lzBussola(s)].every(x => { var o = poeNaMesa(pecas(x)); return o.r == null || String(o.r.getId()) != 'apocalypse:tactical_terminal' }))
      var usada = Item.of(T); usada.setDamageValue(1700); m = poeNaMesa([usada, PILHA]); q = m.r == null ? null : m.r.assemble(m.g, L.registryAccess()); c.igual('a recarga com uma pilha enche', q == null ? '' : String(q.id) + '/' + mtPila(q), T + '/1799')
      var usam = []; s.getRecipeManager().getRecipes().forEach(x => { var l = x.getIngredients(), k; for (k = 0; k < l.size(); k++) if (!l.get(k).isEmpty() && l.get(k).test(usada)) { usam.push(String(x.getId())); break } }); c.igual('nenhuma outra receita a consome', usam.join(' '), 'apocalypse:terminal_nueva_pila')
      intSai(s, 'TacUm'); intSai(s, 'TacDois')
    }]
  ]
})

// Mending encheria a pilha de graça: nem a bigorna, nem a mesa, nem um encanto posto por comando
// os quatro objetos a pilha: a carga é o desgaste, e o Remendo a encheria de graça. Quem já tinha um encantado recebe o livro de volta, uma vez só
const TEN = { T: ['apocalypse:tactical_terminal', 'apocalypse:army_gps', 'apocalypse:drone_navigator', 'apocalypse:recon_drone'], x: 960, y: 200, z: 960, NBT: d => '{Damage:' + d + ',Enchantments:[{id:"minecraft:mending",lvl:1s},{id:"minecraft:unbreaking",lvl:3s}]}', D: [1000, 1001, 1002, 150] }
function tenLivros(p, chao) {          // os encantos de cada livro: no inventário e, se pedido, caídos ao lado
  var l = [], i, s, olha = q => { if (String(q.id) == 'minecraft:enchanted_book') l.push(tenLe(q.nbt.get('StoredEnchantments'))) }
  for (i = 0; i < p.inventory.getContainerSize(); i++) olha(p.inventory.getItem(i))
  if (chao) p.level.getEntitiesWithin(p.getBoundingBox().inflate(8)).forEach(e => { if (String(e.type) == 'minecraft:item') olha(e.item) })
  return l
}
function tenLe(l) { var o = [], i; for (i = 0; i < l.size(); i++) o.push(String(l.getCompound(i).getString('id')) + ' ' + Number(l.getCompound(i).getInt('lvl'))); return o.join('+') }
function tenLimpaChao(p) { p.level.getEntitiesWithin(p.getBoundingBox().inflate(12)).forEach(e => { if (String(e.type) == 'minecraft:item') e.discard() }) }
const TEN_L = 'minecraft:mending 1+minecraft:unbreaking 3'
intSuite('terminal_encantos', c => {
  var s = c.server, v = c.v, L = c.level, J = n => Java.loadClass(n), P = () => INT.bots['TacEnc'], RL = J('net.minecraft.resources.ResourceLocation')
  var enc = id => J('net.minecraftforge.registries.ForgeRegistries').ENCHANTMENTS.getValue(new RL(id)), usada = (id, d) => { var q = Item.of(id); q.setDamageValue(d); return q }
  var livro = id => { var b = Item.of('minecraft:enchanted_book'); J('net.minecraft.world.item.EnchantedBookItem').addEnchantment(b, new (J('net.minecraft.world.item.enchantment.EnchantmentInstance'))(enc(id), 1)); return b }
  var bigorna = (a, b) => { var m = new (J('net.minecraft.world.inventory.AnvilMenu'))(1, P().inventory, J('net.minecraft.world.inventory.ContainerLevelAccess').create(L, P().blockPosition())); m.getSlot(0).set(a); m.getSlot(1).set(b); m.createResult(); return m.getSlot(2).getItem() }
  var mesa = q => { var pos = new INT_BlockPos(963, 200, 960), m; P().openMenu(L.getBlockState(pos).getMenuProvider(L, pos)); m = P().containerMenu; m.getSlot(0).set(q); m.getSlot(1).set(Item.of('minecraft:lapis_lazuli', 64)); m.slotsChanged(m.getSlot(0).container); var r = [m.costs[0], m.costs[1], m.costs[2]].join('/'); m.getSlot(0).set(Item.of('minecraft:air')); P().doCloseContainer(); return r }
  var orbe = () => { L.addFreshEntity(new (J('net.minecraft.world.entity.ExperienceOrb'))(L, P().getX(), P().getY(), P().getZ(), 200)) }
  var cargas = () => TEN.T.map((t, k) => { var q = P().inventory.getItem(k); return String(q.id) == t ? Number(q.getDamageValue()) + (q.isEnchanted() ? ' encantado' : '') : 'falta ' + t }).join()
  return [
    [0, () => { intPlataforma(s, 960, 200, 960, 12); intBot(s, 'TacEnc', 960, 200, 960); s.runCommandSilent('setblock 963 200 960 minecraft:enchanting_table') }],
    [40, () => {
      P().inventory.clearContent(); P().giveExperienceLevels(200)
      TEN.T.forEach((T, k) => {
        ;['minecraft:mending', 'minecraft:unbreaking', 'apotheosis:life_mending'].forEach(id => { c.ok(T + ': a bigorna não põe ' + id, bigorna(usada(T, TEN.D[k]), livro(id)).isEmpty()) })
        var g = Math.floor(Item.of(T).getMaxDamage() * 0.9), r = bigorna(usada(T, g), usada(T, g)); c.igual(T + ': duas gastas ainda viram uma', r.isEmpty() ? 'nada' : String(r.id), T)
        c.igual(T + ': a mesa não oferece nada', mesa(Item.of(T)), '0/0/0'); c.igual(T + ': os afixos do Apotheosis não a aceitam', String(J('dev.shadowsoffire.apotheosis.adventure.loot.LootCategory').forItem(Item.of(T)).getName()), 'none')
      })
      c.ok('numa espada continua a pôr', !bigorna(Item.of('minecraft:iron_sword'), livro('minecraft:mending')).isEmpty()); var e = mesa(Item.of('minecraft:iron_sword')); c.ok('à espada, sim', e != '0/0/0', e)
      P().inventory.clearContent(); tenLimpaChao(P()); TEN.T.forEach((T, k) => { P().inventory.setItem(k, Item.of(T, TEN.NBT(TEN.D[k]))) }); P().inventory.setItem(8, Item.of('minecraft:iron_sword', '{Enchantments:[{id:"minecraft:mending",lvl:1s}]}'))
      c.ok('com o encanto posto à força', P().inventory.getItem(0).isEnchanted())
    }],
    [30, () => {
      c.igual('ele sai sozinho, e a carga fica', cargas(), TEN.D.join()); c.igual('um livro para cada um, com os mesmos encantos', tenLivros(P(), true).join(' | '), [TEN_L, TEN_L, TEN_L, TEN_L].join(' | '))
      c.ok('o livro serve: a bigorna o põe numa espada', !bigorna(Item.of('minecraft:iron_sword'), livroDe(P())).isEmpty()); c.ok('a espada do inventário não perde nada', P().inventory.getItem(8).isEnchanted()); orbe()
    }],
    [60, () => { c.igual('a experiência não dá carga', cargas(), TEN.D.join()); c.igual('e não sai outro livro', tenLivros(P(), true).length, 4); intSai(s, 'TacEnc') }],
    [20, () => { intBot(s, 'TacEnc', 960, 200, 960) }],
    [45, () => {
      c.igual('sair e voltar: ainda quatro livros', tenLivros(P(), true).length, 4); c.igual('e a mesma carga', cargas(), TEN.D.join())
      // inventário cheio: o livro cai ao lado
      P().inventory.clearContent(); tenLimpaChao(P()); for (var i = 0; i < 36; i++) P().inventory.setItem(i, Item.of('minecraft:iron_sword')); P().inventory.setItem(1, Item.of(TEN.T[1], TEN.NBT(1001))); v.chao = 0
    }],
    [25, () => { c.ok('cheio: o GPS perde o encanto', !P().inventory.getItem(1).isEnchanted()); c.igual('cheio: um livro ao lado', tenLivros(P(), true).join(' | '), TEN_L); c.igual('cheio: nenhum no inventário', tenLivros(P(), false).length, 0) }],
    [60, () => {
      c.igual('cheio: continua um só', tenLivros(P(), true).length, 1)
      // sair no mesmo tique em que chega o encantado: o livro sai na volta, e um só
      P().inventory.clearContent(); tenLimpaChao(P()); P().inventory.setItem(0, Item.of(TEN.T[3], TEN.NBT(150))); intSai(s, 'TacEnc')
    }],
    [20, () => { intBot(s, 'TacEnc', 960, 200, 960) }],
    [45, () => {
      c.igual('sair antes da troca: um livro na volta', tenLivros(P(), true).join(' | '), TEN_L); c.ok('e o drone sem encanto', !P().inventory.getItem(0).isEnchanted()); c.igual('com a bateria que tinha', Number(P().inventory.getItem(0).getDamageValue()), 150)
      // no cinto do Curios
      P().inventory.clearContent(); tenLimpaChao(P()); v.cinto = tenCinto(P(), Item.of(TEN.T[0], TEN.NBT(1000))); c.ok('há lugar no cinto', v.cinto != null)
    }],
    [30, () => { var q = v.cinto.getStackInSlot(0); c.igual('no cinto também', String(q.id) + ' ' + q.isEnchanted() + ' ' + Number(q.getDamageValue()), TEN.T[0] + ' false 1000'); c.igual('no cinto: um livro', tenLivros(P(), true).join(' | '), TEN_L); v.cinto.setStackInSlot(0, Item.of('minecraft:air')); P().inventory.clearContent(); intSai(s, 'TacEnc') }]
  ]
  function livroDe(p) { for (var i = 0; i < 36; i++) if (String(p.inventory.getItem(i).id) == 'minecraft:enchanted_book') return p.inventory.getItem(i).copy(); return Item.of('minecraft:air') }
})
function tenCinto(p, item) { var m = MJ_Curios.getCuriosInventory(p).resolve().get().getCurios(), r = null; m.forEach((k, h) => { var l = h.getStacks(); if (r == null && String(k) == 'tool_belt' && l.getSlots() > 0) { l.setStackInSlot(0, item); r = l } }); return r }

// mundo da versão anterior: roda.py --antes-com WORKTREE_VELHA --suites terminal_encantos_antes
intSuite('terminal_encantos_antes', c => [[0, () => {
  intPlataforma(c.server, TEN.x, TEN.y, TEN.z, 8); var p = c.v.p = intBot(c.server, 'TacVelho', TEN.x, TEN.y, TEN.z), b = c.level.getBlock(TEN.x + 2, TEN.y, TEN.z); p.inventory.clearContent()
  ;[1, 2, 3].forEach(k => { p.inventory.setItem(k, Item.of(TEN.T[k], TEN.NBT(TEN.D[k]))) }); b.set('minecraft:chest'); TEN.T.forEach((t, k) => { b.inventory.setStackInSlot(k, Item.of(t, TEN.NBT(TEN.D[k]))) }); b.entity.setChanged()
}], [60, () => { c.igual('na versão anterior os três seguem encantados', [1, 2, 3].filter(k => c.v.p.inventory.getItem(k).isEnchanted()).length, 3); intSai(c.server, 'TacVelho'); c.server.runCommandSilent('save-all flush') }]])
intSuite('terminal_encantos_depois', c => [[20, () => { c.v.p = intBot(c.server, 'TacVelho', TEN.x, TEN.y, TEN.z) }], [45, () => {
  var p = c.v.p; c.igual('quem volta tem os três, sem encanto e com a mesma carga', [1, 2, 3].map(k => { var q = p.inventory.getItem(k); return String(q.id) + (q.isEnchanted() ? ' encantado ' : ' ') + Number(q.getDamageValue()) }).join(), [1, 2, 3].map(k => TEN.T[k] + ' ' + TEN.D[k]).join())
  c.igual('e três livros', tenLivros(p, true).join(' | '), [TEN_L, TEN_L, TEN_L].join(' | ')); var i = c.v.i = c.level.getBlock(TEN.x + 2, TEN.y, TEN.z).inventory; c.igual('os do baú esperam quem os pegue', TEN.T.filter((t, k) => i.getStackInSlot(k).isEnchanted()).length, 4)
  p.inventory.clearContent(); tenLimpaChao(p); TEN.T.forEach((t, k) => { p.inventory.setItem(k, i.getStackInSlot(k).copy()); i.setStackInSlot(k, Item.of('minecraft:air')) })
}], [45, () => { var p = c.v.p; c.igual('ao pegar os quatro do baú, quatro livros', tenLivros(p, true).length, 4); c.igual('e os quatro limpos', TEN.T.filter((t, k) => p.inventory.getItem(k).isEnchanted()).length, 0); p.inventory.clearContent(); intSai(c.server, 'TacVelho') }]])
