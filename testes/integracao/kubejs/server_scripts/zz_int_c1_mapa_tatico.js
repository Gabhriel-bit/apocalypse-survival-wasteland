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
