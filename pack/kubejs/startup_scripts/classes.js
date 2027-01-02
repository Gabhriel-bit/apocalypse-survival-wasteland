// Apocalypse Survival - Classes do jogador (26.12.7.0): definições, itens e eventos do Forge. Guia: docs/CLASSES.md.
//
// Nove classes (bônus fixos e itens iniciais), 15 extras comprados com pontos de atributo e o preço dos pontos.
// Partes:
//   - este arquivo: as listas (global.CLASSES, usadas pelo servidor e pela tela), o pé de cabra, o Retraining Manual e
//     os eventos que só existem no startup (queda, XP, drops, alvo dos mobs, tiro);
//   - server_scripts/classes.js: dados do jogador, atributos, bônus com lógica própria, itens iniciais e validação;
//   - server_scripts/classes_atributos.js + startup_scripts/classes_tela.js: tela de atributos com depósito;
//   - client_scripts/classes.js: telas de escolha e de atributos.
//
// Os dados ficam em player.persistentData.apoc_classes (o KubeJS copia para o jogador novo na morte):
//   classe (id), extras (ids separados por vírgula), comprados (pontos comprados), troca (tempo do mundo da última
//   troca), kit (já recebeu os itens iniciais), dep_xp e dep_itens (depósito da tela de atributos).
//
// Atributo: [número do UUID, atributo, operação, valor]. O UUID é fixo por linha (CLS_UUID + número), então aplicar de
// novo troca o modificador em vez de somar. Nunca reaproveite um número: mundos salvos guardam o do +2 corações.
// Operações: 'soma' (ADDITION), 'vezes' (MULTIPLY_TOTAL). Um quinto valor é a condição: 'machado' = só com um machado na mão.
// Dentro de funções chamadas várias vezes é var, não const/let (Rhino).

global.CLASSES = {
  CANAL: 'apoc_classes',
  PONTOS: 3,                 // pontos de extras na criação
  ESPERA: 72000,             // ticks entre duas trocas de classe: 3 dias do jogo
  MANUAL: 'kubejs:retraining_manual',
  // textos curtos: a coluna da tela tem ~20 letras na fonte do pack
  CLASSES: [
    { id: 'athlete', nome: 'Athlete', papel: 'Outruns the horde',
      bonus: ['+15% speed', '+20% swim speed', '-50% fall damage'],
      attrs: [[1, 'minecraft:generic.movement_speed', 'vezes', 0.15], [2, 'forge:swim_speed', 'vezes', 0.20]],
      kit: [['minecraft:stone_sword', 1], ['minecraft:leather_boots', 1],
        ['legendarysurvivaloverhaul:canteen', 1, '{"legendarysurvivaloverhaul:HydrationPurity":"purified","legendarysurvivaloverhaul:HydrationCapacity":10}'],
        ['minecraft:torch', 8], ['minecraft:bread', 8]] },
    { id: 'marksman', nome: 'Marksman', papel: 'Makes every round count',
      bonus: ['-20% gun recoil', '+15% reload speed', '+20% headshot damage'],
      attrs: [[3, 'gunsmithlib:vert_recoil', 'vezes', -0.20], [4, 'gunsmithlib:horz_recoil', 'vezes', -0.20],
        [5, 'gunsmithlib:reload_speed', 'soma', 0.15], [6, 'gunsmithlib:headshot_multiplier', 'vezes', 0.20]],
      kit: [['tacz:modern_kinetic_gun', 1, '{GunId:"tacz:glock_17",GunFireMode:"SEMI",GunCurrentAmmoCount:17}'],
        ['tacz:ammo', 60, '{AmmoId:"tacz:9mm"}'], ['minecraft:stone_sword', 1], ['minecraft:torch', 8], ['minecraft:bread', 4]] },
    { id: 'miner', nome: 'Miner', papel: 'Digs in and digs deep',
      bonus: ['+25% mining speed', '+1 block reach', '10% extra ore chance'],
      attrs: [[7, 'attributeslib:mining_speed', 'soma', 0.25], [8, 'forge:block_reach', 'soma', 1]],
      kit: [['minecraft:iron_pickaxe', 1], ['minecraft:leather_helmet', 1], ['minecraft:torch', 32], ['minecraft:bread', 4]] },
    { id: 'medic', nome: 'Medic', papel: 'Hard to put down',
      bonus: ['+2 hearts', '+20% healing taken', '50% infection resist'],
      attrs: [[9, 'minecraft:generic.max_health', 'soma', 4], [10, 'attributeslib:healing_received', 'soma', 0.20],
        [11, 'hordes:infection_resistance', 'soma', 0.25]],
      kit: [['minecraft:stone_sword', 1], ['legendarysurvivaloverhaul:bandage', 4], ['legendarysurvivaloverhaul:medkit', 1],
        ['legendarysurvivaloverhaul:purified_water_bottle', 4], ['minecraft:torch', 8], ['minecraft:bread', 4]] },
    { id: 'scavenger', nome: 'Scavenger', papel: 'Leaves nothing behind',
      bonus: ['20% extra chest item', '10% double drops', '+10% experience'],
      attrs: [[12, 'attributeslib:experience_gained', 'soma', 0.10]],
      kit: [['sophisticatedbackpacks:backpack', 1], ['minecraft:stone_axe', 1], ['kubejs:crowbar', 1], ['minecraft:torch', 8],
        ['minecraft:bread', 4]] },
    { id: 'ex_con', nome: 'Ex-Con', papel: 'Settles it up close',
      bonus: ['+20% melee damage', '25% less melee wear', '+15% knockback resist'],
      attrs: [[13, 'minecraft:generic.attack_damage', 'vezes', 0.20], [14, 'minecraft:generic.knockback_resistance', 'soma', 0.15]],
      kit: [['kubejs:crowbar', 1], ['minecraft:leather_chestplate', 1], ['legendarysurvivaloverhaul:bandage', 2], ['minecraft:torch', 8],
        ['minecraft:bread', 4]] },
    { id: 'carpenter', nome: 'Carpenter', papel: 'Knows what holds',
      bonus: ['+30% wood chopping', '2x wood from furniture', '+10% axe attack speed'],
      attrs: [[15, 'minecraft:generic.attack_speed', 'vezes', 0.10, 'machado']],
      kit: [['minecraft:iron_axe', 1], ['just_barricades:oak_barricade', 8], ['minecraft:torch', 8], ['minecraft:bread', 4]] },
    { id: 'electrician', nome: 'Electrician', papel: 'Keeps the lights on',
      bonus: ['-50% shock, fire damage', '20% extra parts', '+1 block reach'],
      attrs: [[16, 'forge:block_reach', 'soma', 1]],
      kit: [['minecraft:stone_sword', 1], ['tfmg:screwdriver', 1], ['createaddition:copper_spool', 1], ['minecraft:lantern', 2],
        ['minecraft:bread', 4]] },
    { id: 'diner_cook', nome: 'Diner Cook', papel: 'Makes every meal count',
      bonus: ['+20% food value', '20% less thirst', '+1 heart'],
      attrs: [[17, 'minecraft:generic.max_health', 'soma', 2]],
      kit: [['minecraft:stone_sword', 1], ['minecraft:smoker', 1],
        ['legendarysurvivaloverhaul:canteen', 1, '{"legendarysurvivaloverhaul:HydrationPurity":"purified","legendarysurvivaloverhaul:HydrationCapacity":10}'],
        ['minecraft:torch', 8], ['minecraft:bread', 8]] }
  ],
  EXTRAS: [
    { id: 'critical_eye', nome: 'Critical Eye', custo: 2, texto: '+15% critical hit chance, with bullets and melee weapons.',
      attrs: [[21, 'attributeslib:crit_chance', 'soma', 0.15]] },
    { id: 'armor_breaker', nome: 'Armor Breaker', custo: 2, texto: 'Your hits ignore 15% of the target\'s armor.',
      attrs: [[22, 'attributeslib:armor_shred', 'soma', 0.15]] },
    { id: 'evasive', nome: 'Evasive', custo: 2, texto: '+8% chance to dodge an attack and take no damage.',
      attrs: [[23, 'attributeslib:dodge_chance', 'soma', 0.08]] },
    { id: 'bloodthirst', nome: 'Bloodthirst', custo: 2, texto: '2% of the physical damage you deal comes back as health.',
      attrs: [[24, 'attributeslib:life_steal', 'soma', 0.02]] },
    { id: 'lucky', nome: 'Lucky', custo: 1, texto: '+1 luck, on top of the luck of the world tier.',
      attrs: [[25, 'minecraft:generic.luck', 'soma', 1]] },
    { id: 'brawler', nome: 'Brawler', custo: 1, texto: '+15% melee damage.',
      attrs: [[26, 'minecraft:generic.attack_damage', 'vezes', 0.15]] },
    { id: 'quick_hands', nome: 'Quick Hands', custo: 1, texto: '+10% melee attack speed.',
      attrs: [[27, 'minecraft:generic.attack_speed', 'vezes', 0.10]] },
    { id: 'thick_skin', nome: 'Thick Skin', custo: 1, texto: '+2 armor.',
      attrs: [[28, 'minecraft:generic.armor', 'soma', 2]] },
    { id: 'heavy_footed', nome: 'Heavy Footed', custo: 1, texto: '+25% knockback resistance.',
      attrs: [[29, 'minecraft:generic.knockback_resistance', 'soma', 0.25]] },
    { id: 'weatherproof', nome: 'Weatherproof', custo: 1, texto: '+3 degrees of heat and cold resistance.',
      attrs: [[30, 'legendarysurvivaloverhaul:heat_resistance', 'soma', 3], [31, 'legendarysurvivaloverhaul:cold_resistance', 'soma', 3]] },
    { id: 'light_eater', nome: 'Light Eater', custo: 1, texto: 'You get hungry 20% slower.', attrs: [] },
    { id: 'camel', nome: 'Camel', custo: 1, texto: 'You get thirsty 20% slower.', attrs: [] },
    { id: 'quiet_steps', nome: 'Quiet Steps', custo: 1, texto: 'Zombies hear your noise, gunshots included, from 20% less distance.', attrs: [] },
    // o Apothic Attributes já dá 0,6 a todo jogador; +0,4 fecha 1 bloco
    { id: 'surefooted', nome: 'Surefooted', custo: 1, texto: 'Step up full blocks without jumping.',
      attrs: [[32, 'forge:step_height_addition', 'soma', 0.4]] },
    { id: 'caretaker', nome: 'Caretaker', custo: 1, texto: 'Your tools, weapons and armor wear out 25% slower.', attrs: [] }
  ],
  // valores dos bônus com lógica própria (server_scripts/classes.js e eventos abaixo)
  QUEDA: 0.5, MINERIO: 0.10, BAU: 0.20, DOBRO: 0.10, FOME: 0.20, SEDE: 0.20, RUIDO: 0.20, DESGASTE: 0.25,
  CORTE: 0.30, MADEIRA: 2, PECA: 0.20, COMIDA: 0.20, CHOQUE_FOGO: 0.5,
  // o que conta como madeira e como peça no que um móvel larga (tabelas em server_scripts/desarme_datos.js)
  MADEIRAS: ['minecraft:oak_planks', 'minecraft:stick'],
  PECAS: ['create:iron_sheet', 'create:electron_tube', 'createaddition:copper_wire', 'immersiveengineering:component_iron', 'voidlessframework:spring',
    'tfmg:rubber_sheet', 'kubejs:pneu_usado', 'minecraft:iron_nugget'],
  // itens do preço de um ponto, na ordem dos espaços da tela de atributos
  PRECO_ITENS: [['minecraft:diamond', 'Diamond'], ['kubejs:nucleo_mutante', 'Mutant Core'],
    ['mekanism:advanced_control_circuit', 'Advanced Control Circuit']]
}

// preço da compra número n (a primeira é 1): XP em pontos e a quantidade de cada item de PRECO_ITENS
global.CLASSES.preco = n => ({
  xp: Math.round(300 * Math.pow(n, 1.5)),
  itens: [2 * n, Math.max(0, n - 3), Math.max(0, 2 * (n - 7))]
})
global.CLASSES.custoTotal = global.CLASSES.EXTRAS.reduce((s, e) => s + e.custo, 0)
global.CLASSES.maxCompras = global.CLASSES.custoTotal - global.CLASSES.PONTOS

global.CLASSES.classe = id => {
  var r = global.CLASSES.CLASSES.filter(c => c.id == id)
  return r.length ? r[0] : null
}
global.CLASSES.extra = id => {
  var r = global.CLASSES.EXTRAS.filter(c => c.id == id)
  return r.length ? r[0] : null
}
global.CLASSES.custo = ids => ids.reduce((s, id) => s + global.CLASSES.extra(id).custo, 0)

// ---------- itens ----------
StartupEvents.registry('item', event => {
  // mesmo dano, velocidade e durabilidade da espada de pedra
  event.create('crowbar', 'sword')
    .tier('stone')
    .displayName('Crowbar')
    .texture('kubejs:item/crowbar')
    .tooltip(Text.translate('apocalypse.clases.opens_crates_doors_and_skulls'))
  event.create('retraining_manual')
    .displayName('Retraining Manual')
    .texture('kubejs:item/retraining_manual')
    .rarity('rare')
    .maxStackSize(1)
    .tooltip(Text.translate('apocalypse.clases.field_manual_for_survivors_starting_over'))
    .tooltip(Text.translate('apocalypse.clases.use_pick_your_class_and_extras'))
    .tooltip(Text.translate('apocalypse.clases.no_starter_items_used_up_when'))
})

// ---------- estado em memória ----------
// Preenchido por server_scripts/classes.js: uuid -> { classe, extras: {id: true}, pendente } do jogador conectado.
global.CLS_MEM = {}
global.CLS_DOBRO = false   // nunca null: ler uma chave nula de global derruba o evento (Rhino)
global.clsMem = player => global.CLS_MEM[String(player.getUuid())] || null
global.clsTem = (player, extra) => {
  var m = global.clsMem(player)
  return m != null && m.extras[extra] === true
}
global.clsEh = (player, classe) => {
  var m = global.clsMem(player)
  return m != null && m.classe == classe
}

const CLS_ST = {
  erros: {},
  tags: {},
  xp: null,
  attr: () => {
    if (CLS_ST.xp == null) CLS_ST.xp = Java.loadClass('net.minecraftforge.registries.ForgeRegistries').ATTRIBUTES.getValue(CLS_RL('attributeslib:experience_gained'))
    return CLS_ST.xp
  }
}
// etiqueta de bloco ou de tipo de dano, guardada
function clsTag(registro, id) {
  if (!CLS_ST.tags[id]) CLS_ST.tags[id] = Java.loadClass('net.minecraft.tags.TagKey').create(Java.loadClass('net.minecraft.core.registries.Registries')[registro], CLS_RL(id))
  return CLS_ST.tags[id]
}
function CLS_RL(id) { return new (Java.loadClass('net.minecraft.resources.ResourceLocation'))(id) }
function clsStErro(onde, e) {
  if (CLS_ST.erros[onde]) return
  CLS_ST.erros[onde] = true
  console.error('Classes: ' + onde + ': ' + e)
}

function clsEhJogador(entity) { return entity != null && entity.isPlayer() && !entity.level.isClientSide() }

// Athlete: metade do dano de queda
ForgeEvents.onEvent('net.minecraftforge.event.entity.living.LivingFallEvent', event => {
  try {
    var p = event.getEntity()
    if (clsEhJogador(p) && global.clsEh(p, 'athlete')) event.setDamageMultiplier(event.getDamageMultiplier() * global.CLASSES.QUEDA)
  } catch (e) { clsStErro('queda', e) }
})

// Electrician: metade do dano de choque e de fogo. Quais são: data/apocalypse/tags/damage_type/shock_and_fire.json
ForgeEvents.onEvent('net.minecraftforge.event.entity.living.LivingHurtEvent', event => {
  try {
    var p = event.getEntity()
    if (clsEhJogador(p) && global.clsEh(p, 'electrician') && event.getSource().is(clsTag('DAMAGE_TYPE', 'apocalypse:shock_and_fire'))) event.setAmount(event.getAmount() * global.CLASSES.CHOQUE_FOGO)
  } catch (e) { clsStErro('choque e fogo', e) }
})

// Carpenter: corta mais rápido tudo que é de machado, com ou sem machado. Roda nos dois lados: quem quebra é o cliente e o servidor
// confere. Por último (LOWEST): o Tree Harvester refaz a velocidade a partir da original e apagaria o bônus justo ao derrubar árvore.
// getTags e não is(etiqueta): no KubeJS o is de um BlockState é ambíguo (etiqueta ou bloco) e dá erro. O is do tipo de dano não é.
global.clsCorte = event => {
  try {
    var p = event.getEntity()
    if (p.level.isClientSide() ? global.CLS_CLI.classe != 'carpenter' : !global.clsEh(p, 'carpenter')) return
    var t = clsTag('BLOCK', 'minecraft:mineable/axe')
    if (event.getState().getTags().anyMatch(x => x.equals(t))) event.setNewSpeed(event.getNewSpeed() * (1 + global.CLASSES.CORTE))
  } catch (e) { clsStErro('corte de madeira', e) }
}
Java.loadClass('net.minecraftforge.common.MinecraftForge').EVENT_BUS.addListener(Java.loadClass('net.minecraftforge.eventbus.api.EventPriority').LOWEST, false,
  Java.loadClass('net.minecraftforge.event.entity.player.PlayerEvent$BreakSpeed'), event => global.clsCorte(event))

// Scavenger: o Apothic Attributes corta a fração (5 XP x 1,1 = 5), então o bônus nunca apareceria num zumbi comum.
// A fração cortada fica guardada e vira 1 ponto quando completa.
ForgeEvents.onEvent('net.minecraftforge.event.entity.living.LivingExperienceDropEvent', event => {
  try {
    var p = event.getAttackingPlayer()
    if (p == null || !clsEhJogador(p) || !global.clsEh(p, 'scavenger')) return
    var caiu = Number(event.getDroppedExperience())
    var falta = Number(event.getOriginalExperience()) * Number(p.getAttributeValue(CLS_ST.attr())) - caiu
    if (falta <= 0 || falta >= 1) return
    var m = global.clsMem(p)
    m.xp = (m.xp || 0) + falta
    if (m.xp >= 1 - 1e-6) {
      m.xp -= 1
      event.setDroppedExperience(caiu + 1)
    }
  } catch (e) { clsStErro('experiência', e) }
})

// Scavenger: dobra os drops da tabela do zumbi. O sorteio (e o que o zumbi estava segurando, que não dobra para não
// duplicar item apanhado do chão) é feito na morte por server_scripts/classes.js.
ForgeEvents.onEvent('net.minecraftforge.event.entity.living.LivingDropsEvent', event => {
  try {
    var mob = event.getEntity()
    var d = global.CLS_DOBRO
    if (!d || mob.level.isClientSide() || d.id != mob.getId()) return
    global.CLS_DOBRO = false
    var drops = event.getDrops()
    var lista = []
    drops.forEach(x => lista.push(x))
    lista.forEach(x => {
      var s = x.getItem()
      if (s.getMaxStackSize() == 1 || d.fora[String(s.getId())]) return
      mob.block.popItem(s.copy())
    })
  } catch (e) { clsStErro('drops', e) }
})

// Quem ainda está escolhendo a classe não é alvo de mob
ForgeEvents.onEvent('net.minecraftforge.event.entity.living.LivingChangeTargetEvent', event => {
  try {
    var alvo = event.getNewTarget()
    if (alvo == null || !alvo.isPlayer()) return
    var m = global.clsMem(alvo)
    if (m != null && m.pendente) event.setCanceled(true)
  } catch (e) { clsStErro('alvo', e) }
})

// Ex-Con e Brawler: o bônus é só do corpo a corpo. O gunsmithlib passa o dano de ataque inteiro para as balas, e assim
// os afixos, as gemas e a poção de força valem nelas; daqui sai só a parte da classe. O que as gemas somam ao dano de bala
// entra depois da multiplicação, por isso é posto de lado antes de dividir. Quem chama é armas_eventos.js.
global.clsParteNoTiro = m => {
  var f = 1, soma = l => { if (l[1] == 'minecraft:generic.attack_damage' && l[2] == 'vezes') f *= 1 + l[3] }
  if (m == null) return f
  global.CLASSES.CLASSES.forEach(c => { if (m.classe == c.id) c.attrs.forEach(soma) })
  global.CLASSES.EXTRAS.forEach(x => { if (m.extras[x.id] === true) x.attrs.forEach(soma) })
  return f
}
global.clsBala = (event, p) => {
  try {
    // golpe dado com a própria arma também passa por aqui, sem bala: esse é corpo a corpo
    if (!clsEhJogador(p) || event.getBullet() == null || event.getBullet().isLiving()) return
    var f = global.clsParteNoTiro(global.clsMem(p))
    if (f == 1) return
    if (!CLS_ST.gs) CLS_ST.gs = [Java.loadClass('mod.chloeprime.gunsmithlib.common.util.GsHelper'), Java.loadClass('net.minecraftforge.registries.ForgeRegistries').ATTRIBUTES.getValue(CLS_RL('gunsmithlib:bullet_damage'))]
    var fixo = Number(CLS_ST.gs[0].getAttributeValueWithBase(p, CLS_ST.gs[1], 0)) * Number(CLS_ST.gs[0].getBuffCoefficient(event.getGunId(), false))
    event.setBaseAmount(fixo + (Number(event.getBaseAmount()) - fixo) / f)
  } catch (e) { clsStErro('bala', e) }
}

// Quiet Steps: marca quem atirou (o Mob Senses só percebe o tiro no fim do tick)
ForgeEvents.onEvent('com.tacz.guns.api.event.common.GunFireEvent', event => {
  try {
    var p = event.getShooter()
    if (!clsEhJogador(p) || !global.clsTem(p, 'quiet_steps')) return
    global.clsMem(p).tiro = 3
  } catch (e) { clsStErro('tiro', e) }
})
