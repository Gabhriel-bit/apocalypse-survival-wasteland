// SÓ NO SERVIDOR DE TESTE. A quest "A infecção" (capítulo 0) no livro carregado, e cada coisa que o texto dela promete, com um jogador que come,
// bebe e apanha de verdade. Os números do texto contra os arquivos: testes/py/test_missao_infeccao.py.
intSuite('missao_infeccao', c => {
  var S = c.server, X = 4400, Y = 200, Z = 4400, QUEST = '031B7001D6FAB336', MACA = 'minecraft:golden_apple'
  var livro = Java.loadClass('dev.ftb.mods.ftbquests.quest.ServerQuestFile').INSTANCE, RL = Java.loadClass('net.minecraft.resources.ResourceLocation')
  var FR = Java.loadClass('net.minecraftforge.registries.ForgeRegistries'), EF = FR.MOB_EFFECTS, INF = Java.loadClass('net.smileycorp.hordes.infection.InfectedEffect')
  var MAO = Java.loadClass('net.minecraft.world.InteractionHand'), ME = Java.loadClass('net.minecraft.world.effect.MobEffectInstance'), AT = Java.loadClass('net.minecraft.world.entity.ai.attributes.Attributes')
  var infectado = EF.getValue(new RL('hordes', 'infected')), imune = EF.getValue(new RL('hordes', 'immunity'))
  var a = () => c.v.a, dados = p => livro['getOrCreateTeamData(net.minecraft.world.entity.Entity)'](p), fase = () => { var e = a().getEffect(infectado); return e == null ? 0 : Number(e.getAmplifier()) + 1 }
  var tempo = () => Number(INF.getInfectionTime(a())), dura = e => { var x = a().getEffect(e); return x == null ? 0 : Number(x.getDuration()) }, resta = () => dura(infectado)
  var conta = (p, id) => { var n = 0, inv = p.getInventory(); for (var i = 0; i < inv.getContainerSize(); i++) { var s = inv.getItem(i); if (String(s.getId()) == id) n += Number(s.getCount()) } return n }
  var poe = (f, t) => { a().removeAllEffects(); a().addEffect(new ME(infectado, t || 6000, f - 1)) }
  var usa = id => { a().getInventory().clearContent(); a().setItemInHand(MAO.MAIN_HAND, Item.of(id)); a().getFoodData().setFoodLevel(10); a().startUsingItem(MAO.MAIN_HAND) }
  var limpa = () => { a().removeAllEffects(); a().setHealth(a().getMaxHealth()); a().getFoodData().setFoodLevel(20) }
  var marca = p => { var d = dados(p), q = c.v.q, t = q.getTasks().get(0); if (d.canStartTasks(q)) livro.withPlayerContext(p, () => { t['submitTask(dev.ftb.mods.ftbquests.quest.TeamData,net.minecraft.server.level.ServerPlayer)'](d, p) }) }
  var pega = p => { var d = dados(p), r = c.v.q.getRewards().get(0); if (d.isCompleted(c.v.q)) d['claimReward(net.minecraft.server.level.ServerPlayer,dev.ftb.mods.ftbquests.quest.reward.Reward,boolean)'](p, r, true) }
  var passos = [
    [0, () => {
      intPlataforma(S, X, Y, Z, 6); livro.forAllQuests(q => { if (String(q.getCodeString()) == QUEST) c.v.q = q })
      var q = c.v.q; c.ok('a quest está no livro', q != null); if (q == null) return
      c.igual('no capítulo 0', q.getChapter().getFilename(), 'dia_zero'); c.ok('opcional e aberta desde o começo', q.isOptional() && !q.hasDependencies())
      c.ok('uma tarefa só, de marcar', q.getTasks().size() == 1 && String(q.getTasks().get(0).getType().getTypeId()) == 'ftbquests:checkmark')
      c.ok('um prêmio só, e de cada jogador, não da equipe', q.getRewards().size() == 1 && !q.getRewards().get(0).isTeamReward())
      var n = 0; livro.forAllQuests(o => { if (o.hasDependency(q)) n++ }); c.igual('nenhuma outra quest depende dela', n, 0)
      c.v.a = intBot(S, 'BotInfec', X, Y, Z); c.v.b = intBot(S, 'BotInfec2', X + 2, Y, Z); [c.v.a, c.v.b].forEach(p => {      // num mundo já usado eles a teriam feita
        p.getInventory().clearContent(); q.forceProgress(dados(p), new (Java.loadClass('dev.ftb.mods.ftbquests.util.ProgressChange'))(livro, q, p.getUuid()).setReset(true))
      })
    }],
    [10, () => {
      var A = c.v.a, B = c.v.b; pega(A); c.igual('sem marcar não há prêmio', conta(A, MACA), 0)
      marca(A); c.ok('marcar completa a quest', dados(A).isCompleted(c.v.q)); c.igual('o prêmio espera ser pego', conta(A, MACA), 0)
      pega(A); c.igual('o prêmio é uma maçã dourada', conta(A, MACA), 1); pega(A); marca(A); pega(A); c.igual('e só uma vez', conta(A, MACA), 1)
      c.ok('outro jogador ainda não a tem', !dados(B).isCompleted(c.v.q)); marca(B); pega(B); c.igual('e ganha a dele', conta(B, MACA), 1)
      c.ok('não dá etapa nenhuma da vacina', !A.stages.has('vacina_usada')); intSai(S, 'BotInfec2')
    }],
    [5, () => {      // a receita que o texto conta
      var r = S.getRecipeManager().byKey(new RL(MACA)), l = []
      if (r.isPresent()) r.get().getIngredients().forEach(i => { var o = []; i.getItemIds().forEach(s => o.push(String(s))); l.push(o.sort().join('/')) })
      c.igual('receita: uma maçã e 8 lingotes de ouro', l.sort().join(), 'minecraft:apple,' + [1, 2, 3, 4, 5, 6, 7, 8].map(() => 'minecraft:gold_ingot').join())
      var ids = []; S.getRecipeManager().getRecipes().forEach(x => { try { if (String(x.getResultItem(S.registryAccess()).getId()) == MACA) ids.push(String(x.getId())) } catch (e) {} }); console.info('[INFEC] receitas da maçã dourada: ' + ids.join())
      limpa(); INF.apply(a()); c.igual('a infecção começa na fase 1', fase(), 1); c.igual('e dura 5 minutos por fase', resta(), 6000)
    }]
  ]
  // cada fase dá lugar à seguinte, mais devagar e com mais fome; depois da quarta, a morte
  ;[1, 2, 3, 4].forEach(f => {
    passos.push([2, () => { limpa(); poe(f); c.v.g = []; c.v.ant = null }])
    for (var n = 0; n < 21; n++) passos.push([1, () => {      // o passo do meio: o LSO soma cansaço por conta própria de vez em quando
      var v = Number(a().getFoodData().getExhaustionLevel()); if (c.v.ant != null && v >= c.v.ant) c.v.g.push(v - c.v.ant); c.v.ant = v
    }])
    passos.push([1, () => {
      var g = c.v.g.sort((x, y) => x - y), meio = g[Math.floor(g.length / 2)], m = null; a().getAttribute(AT.MOVEMENT_SPEED).getModifiers().forEach(x => { if (String(x.getName()).indexOf('nfected') >= 0) m = Number(x.getAmount()) })
      console.info('[INFEC] fase ' + f + ' cansaço por tick ' + meio + ' velocidade ' + m)
      c.v.fome = c.v.fome || {}; c.v.fome[f] = meio
      c.ok('fase ' + f + ': gasta fome mais rápido', Math.abs(meio / (f1(c, 1)) - f) < 0.3 && meio > 0.02, meio); c.ok('fase ' + f + (f == 1 ? ': ainda não anda mais devagar' : ': anda mais devagar'), Math.abs((m || 0) + 0.1 * (f - 1)) < 1e-6, m)
      if (f < 4) poe(f, 2)
    }])
    if (f < 4) passos.push([5, () => { c.igual('a fase ' + f + ' vira a ' + (f + 1), fase(), f + 1); c.ok('com outros 5 minutos', resta() > 5980 && resta() <= 6000, resta()) }])
  })
  function f1(c, k) { return c.v.fome[k] }
  // a maçã, comida de verdade, em cada fase; e quanto ela encurta a próxima
  ;[1, 2, 3, 4].forEach(f => {
    passos.push([2, () => { limpa(); poe(f); c.v.t = tempo(); usa(MACA) }])
    passos.push([45, () => {
      c.igual('fase ' + f + ': comeu a maçã', conta(a(), MACA), 0); c.igual('fase ' + f + ': a maçã dourada cura', fase(), 0)
      c.ok('fase ' + f + ': a próxima infecção é 5% mais curta', Math.abs(tempo() / c.v.t - 0.95) < 0.001, c.v.t + ' -> ' + tempo())
    }])
  })
  passos.push([2, () => { limpa(); poe(4); c.v.t = tempo(); usa('minecraft:enchanted_golden_apple') }])
  passos.push([45, () => {
    c.igual('a encantada cura', fase(), 0); c.ok('e deixa imune por 2,5 minutos', dura(imune) > 2950 && dura(imune) <= 3000, dura(imune)); c.igual('sem encurtar a próxima', tempo(), c.v.t)
    INF.apply(a()); c.igual('imune não se infecta', fase(), 0)
  }])
  ;[['vacina_prototipo', 24000], ['cura_definitiva', 48000]].forEach(q => passos.push([2, () => {
    limpa(); poe(4); c.v.t = tempo(); a().setItemInHand(MAO.MAIN_HAND, Item.of('kubejs:' + q[0])); lzUsaVacina(a(), a().getMainHandItem(), q[1], 'prova_infeccao')
    c.igual(q[0] + ' cura', fase(), 0); c.ok(q[0] + ' deixa imune', dura(imune) > q[1] - 5, dura(imune)); c.igual(q[0] + ' não encurta a próxima', tempo(), c.v.t)
  }]))
  // o que o texto diz que não cura
  ;['minecraft:milk_bucket', 'legendarysurvivaloverhaul:bandage', 'legendarysurvivaloverhaul:medkit'].forEach(i => passos.push([2, () => {
    limpa(); poe(2); a().addEffect(new ME(EF.getValue(new RL('minecraft', 'weakness')), 6000, 0)); a().setHealth(6)
    var s = Item.of(i); a().setItemInHand(MAO.MAIN_HAND, s); s.finishUsingItem(a().level, a())
    if (i == 'minecraft:milk_bucket') c.ok('o leite tira a fraqueza', !a().hasEffect(EF.getValue(new RL('minecraft', 'weakness'))))
    c.igual(i + ' não cura', fase(), 2)
  }]))
  // contágio: 600 golpes de zumbi sem nada, com ferro completo e com o escudo levantado. AGA.morde é como o pack marca a mordida que fere: sem isso o
  // golpe vira agarrão. E o primeiro encontro, que protege o jogador por uns segundos, já passou
  var bate = () => {
    var p = a(), n = 0, fere = 0, i, z = c.v.z, u = String(p.uuid)
    PEN.feito[u] = true; delete PEN.ate[u]; AGA.morde = true
    try { for (i = 0; i < 600; i++) { p.removeEffect(infectado); p.setHealth(p.getMaxHealth()); p.invulnerableTime = 0; p.attack(p.damageSources().mobAttack(z), 3); if (p.getHealth() < p.getMaxHealth()) fere++; if (p.hasEffect(infectado)) n++ } } finally { AGA.morde = false }
    c.v.fere = fere
    p.removeEffect(infectado); p.setHealth(p.getMaxHealth()); return n / 600
  }
  passos.push([2, () => {
    limpa(); a().getInventory().clearContent(); c.v.z = c.level.createEntity('minecraft:zombie'); c.v.z.setNoAi(true); c.v.z.setPosition(X + 0.5, Y, Z + 2.5); c.v.z.spawn(); a().setYaw(0); a().setYHeadRot(0); a().setPitch(0)
  }])
  passos.push([5, () => { c.v.nu = bate(); c.igual('todo golpe fere', c.v.fere, 600); c.ok('sem armadura: 75% do zumbi menos 25% do jogador', Math.abs(c.v.nu - 0.5625) < 0.08, c.v.nu) }])
  passos.push([1, () => { [['HEAD', 'helmet'], ['CHEST', 'chestplate'], ['LEGS', 'leggings'], ['FEET', 'boots']].forEach(q => a().setItemSlot(Java.loadClass('net.minecraft.world.entity.EquipmentSlot')[q[0]], Item.of('minecraft:iron_' + q[1]))) }])
  passos.push([5, () => {
    var r = Number(a().getAttributeValue(FR.ATTRIBUTES.getValue(new RL('hordes', 'infection_resistance')))); c.v.fe = bate()
    c.ok('com ferro completo a resistência sobe um pouco', r > 0.3 && r < 0.45, r); c.ok('e os contágios acompanham', Math.abs(c.v.fe - 0.75 * (1 - r)) < 0.08, c.v.fe)
    a().getInventory().clearContent(); a().setItemInHand(MAO.OFF_HAND, Item.of('minecraft:shield')); a().startUsingItem(MAO.OFF_HAND)
  }])
  passos.push([10, () => { c.ok('escudo levantado', a().isBlocking()); c.igual('o golpe no escudo não infecta', bate(), 0); c.igual('nem fere', c.v.fere, 0); a().stopUsingItem(); c.v.z.discard() }])
  // fim da quarta fase, e a conta das curas zera na morte
  passos.push([2, () => { limpa(); c.ok('antes de morrer a infecção está mais curta', tempo() < 6000, tempo()); poe(4, 2) }])
  passos.push([5, () => { c.ok('o fim da quarta fase mata', !a().isAlive()); c.v.a = intRenasce(S, 'BotInfec') }])
  passos.push([5, () => { c.igual('depois da morte volta aos 5 minutos por fase', tempo(), 6000); c.ok('e a quest continua feita', dados(a()).isCompleted(c.v.q)); intSai(S, 'BotInfec') }])
  return passos
})
