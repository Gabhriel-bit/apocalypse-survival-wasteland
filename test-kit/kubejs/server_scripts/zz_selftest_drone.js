// SÓ NO SERVIDOR DE TESTE (ver zz_selftest.js). Autoteste do W.I.T.H.E.R. War Drone:
//   /kubejs custom_command apoc_selftest_drone     (o driver carrega antes o chunk 0,0 do Overworld e o do Nether)
// Leva ~12 s, porque espera a partida do drone. Saída: "SELFTEST OK n/n (drone)".

const SD_Pos = Java.loadClass('net.minecraft.core.BlockPos')
const SD_Hit = Java.loadClass('net.minecraft.world.phys.BlockHitResult')
const SD_Dir = Java.loadClass('net.minecraft.core.Direction')
const SD_Ctx = Java.loadClass('net.minecraft.world.item.context.UseOnContext')
const SD_Mao = Java.loadClass('net.minecraft.world.InteractionHand')
const SD_Cranio = Java.loadClass('net.minecraft.world.level.block.WitherSkullBlock')
const SD_Tipos = Java.loadClass('net.minecraft.world.entity.EntityType')
const SD_Spawn = Java.loadClass('net.minecraft.world.entity.MobSpawnType')
const SD_Tags = Java.loadClass('net.minecraft.tags.BlockTags')
const SD_Reg = Java.loadClass('net.minecraftforge.registries.ForgeRegistries')
const SD_X = 8
const SD_Y = 201
const SD_Z = 8

function sdConta(level, id) {
  var l = []
  level.getAllEntities().forEach(e => { if (String(e.type) == id && e.isAlive()) l.push(e) })
  return l
}

function sdPlataforma(server) {
  server.runCommandSilent('fill 2 200 2 14 206 14 minecraft:air')
  server.runCommandSilent('fill 2 200 2 14 200 14 minecraft:obsidian')
}

function sdCelula(server, fans) {
  sdPlataforma(server)
  server.runCommandSilent('setblock 8 201 8 mekanism:steel_casing')
  // um bloco de aço de cada mod: a receita aceita qualquer um da tag
  ;['7 201 8 mekanism:block_steel', '9 201 8 tfmg:steel_block', '8 201 7 immersiveengineering:storage_steel', '8 201 9 mekanism:block_steel']
    .forEach(c => server.runCommandSilent('setblock ' + c))
  ;['7 201 7', '9 201 7', '7 201 9', '9 201 9'].slice(0, fans).forEach(c => server.runCommandSilent('setblock ' + c + ' create:encased_fan[facing=up]'))
}

// põe o núcleo como um jogador: usa o item em cima da carcaça (passa pelo evento de colocar bloco do Forge)
function sdPoeNucleo(level, fake) {
  var pilha = Item.of('kubejs:war_drone_core')
  fake.setItemInHand(SD_Mao.MAIN_HAND, pilha)
  var hit = new SD_Hit(new ST_Vec3(SD_X + 0.5, SD_Y + 1, SD_Z + 0.5), SD_Dir.UP, new SD_Pos(SD_X, SD_Y, SD_Z), false)
  return pilha.useOn(new SD_Ctx(fake, SD_Mao.MAIN_HAND, hit))
}

function sdReceitas(server) {
  var rec = stReceitas(server).filter(x => x[1] == 'kubejs:war_drone_core')
  stCheck('drone: 2 receitas do núcleo', rec.length == 2, rec.map(x => x[0]).join(', '))
  var comuns = ['kubejs:kit_armeiro_t4', 'kubejs:nucleo_mutante', 'tfmg:turbine_engine', 'mekanism:elite_control_circuit']
  stCheck('drone: receitas pedem kit T4, Núcleo Mutante, turbina e circuito elite', rec.every(x => comuns.every(i => stPede(x[2], i))))
  stCheck('drone: uma rota pede o crânio e a outra o circuito ultimate',
    rec.filter(x => stPede(x[2], 'minecraft:wither_skeleton_skull')).length == 1 && rec.filter(x => stPede(x[2], 'mekanism:ultimate_control_circuit')).length == 1)
}

function sdVanilla(server, level) {
  // controle: a posição do crânio e o corpo de areia estão certos, então só a tag vazia impede o Wither
  sdPlataforma(server)
  ;['8 201 8', '7 202 8', '8 202 8', '9 202 8'].forEach(c => server.runCommandSilent('setblock ' + c + ' minecraft:soul_sand'))
  var ejetor = SD_Cranio.canSpawnMob(level, new SD_Pos(8, 203, 8), Item.of('minecraft:wither_skeleton_skull'))
  stCheck('drone: ejetor não completa o Wither vanilla', !ejetor)
  ;['7 203 8', '8 203 8', '9 203 8'].forEach(c => server.runCommandSilent('setblock ' + c + ' minecraft:wither_skeleton_skull'))
  var pos = new SD_Pos(8, 203, 8)
  SD_Cranio.checkSpawn(level, pos, level.getBlockEntity(pos))
  stCheck('drone: 3 crânios + 4 areias das almas não invocam o Wither', sdConta(level, 'minecraft:wither').length == 0 && String(level.getBlock(8, 203, 8).id) == 'minecraft:wither_skeleton_skull')
  var tag = SD_Reg.BLOCKS.tags().getTag(SD_Tags.WITHER_SUMMON_BASE_BLOCKS)
  stCheck('drone: tag wither_summon_base_blocks vazia', tag.isEmpty(), tag.size() + ' blocos')
}

function sdRola(server, level, drone, fake) {
  var out = {}
  var params = new ST_LootParams(level)
    .withParameter(ST_Params.THIS_ENTITY, drone)
    .withParameter(ST_Params.ORIGIN, new ST_Vec3(8, 201, 8))
    .withParameter(ST_Params.DAMAGE_SOURCE, level.damageSources().playerAttack(fake))
    .create(ST_ParamSets.ENTITY)
  var total = 0
  for (var i = 0; i < 100; i++) {
    stTabela(server, 'minecraft:entities/wither').getRandomItems(params).forEach(s => {
      var id = String(s.getItem().id)
      out[id] = (out[id] || 0) + s.getCount()
      total += s.getCount()
    })
  }
  return { itens: out, total: total / 100 }
}

function sdDrops(server, level, drone, fake) {
  var dt = level.getDayTime()
  level.setDayTime(1000)
  var d0 = sdRola(server, level, drone, fake)
  level.setDayTime(300 * 24000 + 1000)
  var d300 = sdRola(server, level, drone, fake)
  level.setDayTime(dt)
  var sempre = ['mekanism:elite_control_circuit', 'mekanism:ultimate_control_circuit', 'mekanism:alloy_reinforced', 'mekanism:alloy_atomic',
    'kubejs:kit_armeiro_t3', 'kubejs:kit_armeiro_t4', 'createtaczauto:large_gunpowder_pile']
  var faltam = sempre.filter(i => (d0.itens[i] || 0) < 100)
  stCheck('drone: drops garantidos em toda morte (dia 0)', faltam.length == 0, faltam.join(', '))
  var sorteio = ['mekanism:upgrade_speed', 'mekanism:upgrade_energy', 'mekanism:elite_tier_installer', 'mekanism:ultimate_tier_installer', 'immersiveengineering:gunpart_barrel',
    'kubejs:ammo_matrix_recipe_tacz_50bmg', 'kubejs:ammo_matrix_recipe_tacz_338', 'kubejs:ammo_matrix_recipe_tacz_rpg_rocket', 'kubejs:ammo_matrix_recipe_daffas_500', 'createtaczauto:casing_50_bmg']
  var f2 = sorteio.filter(i => !d0.itens[i])
  stCheck('drone: drops sorteados saem em 100 mortes', f2.length == 0, f2.join(', '))
  stCheck('drone: o dia 300 dá mais que o dia 0', d300.total > d0.total + 5, d0.total.toFixed(1) + ' -> ' + d300.total.toFixed(1) + ' itens por morte')
  var falta = Object.keys(d300.itens).filter(i => !stItemExiste(i))
  stCheck('drone: todos os itens do loot existem', falta.length == 0, falta.join(', '))
}

function sdNether(server) {
  var nether = server.getLevel('minecraft:the_nether')
  if (!nether.hasChunk(0, 0)) { stCheck('drone: chunk do Nether carregado pelo driver', false); return }
  // nasce com o motivo NATURAL: passa pelos eventos de spawn do Forge, onde o In Control decide. 20 vezes, para pegar
  // também uma regra com sorteio
  var pos = new SD_Pos(8, 200, 8)
  var nasceu = 0
  var cancelado = 0
  for (var i = 0; i < 20; i++) {
    var ws = SD_Tipos.WITHER_SKELETON.spawn(nether, pos, SD_Spawn.NATURAL)
    if (ws == null) { cancelado++; continue }
    if (ws.isAlive() && sdConta(nether, 'minecraft:wither_skeleton').length > 0) nasceu++
    ws.discard()
  }
  stCheck('drone: Wither Skeleton nasce no Nether', nasceu == 20,
    nasceu + ' de 20, cancelados ' + cancelado + ', chunk ativo ' + nether.isPositionEntityTicking(pos))
  var fort = server.registryAccess().registryOrThrow(Java.loadClass('net.minecraft.core.registries.Registries').STRUCTURE).get(new ST_RL('minecraft:fortress'))
  var ids = []
  fort.spawnOverrides().forEach((cat, ov) => ov.spawns().unwrap().forEach(s => ids.push(String(ST_Items.ENTITY_TYPES.getKey(s.type)))))
  stCheck('drone: Wither Skeleton na lista de spawn da fortaleza', ids.indexOf('minecraft:wither_skeleton') >= 0, ids.join(', '))
}

function sdOverworld(server, level) {
  // a exceção é só para o Wither: os outros hostis continuam barrados no Overworld
  var passou = ['minecraft:wither_skeleton', 'minecraft:skeleton', 'minecraft:spider', 'minecraft:creeper', 'minecraft:blaze', 'minecraft:enderman'].filter(id => {
    server.runCommandSilent('summon ' + id + ' 8 210 8')
    var l = sdConta(level, id)
    l.forEach(e => e.discard())
    return l.length > 0
  })
  stCheck('drone: os outros hostis continuam barrados no Overworld', passou.length == 0, passou.join(', '))
}

ServerEvents.customCommand('apoc_selftest_drone', event => {
  var server = event.server
  var level = server.overworld()
  stOk = 0; stFalha = 0; stLinhas = []
  var fake = stFake(server)
  fake.setPos(8, 215, 8)
  var drone = null
  sdConta(level, 'minecraft:wither').forEach(e => e.discard())
  stTenta('drone receitas', () => sdReceitas(server))
  stTenta('drone vanilla', () => sdVanilla(server, level))
  stTenta('drone overworld', () => sdOverworld(server, level))
  stTenta('drone incompleto', () => {
    sdCelula(server, 3)
    sdPoeNucleo(level, fake)
    stCheck('drone: célula com 3 fans não liga e o núcleo fica no lugar', sdConta(level, 'minecraft:wither').length == 0 && String(level.getBlock(8, 202, 8).id) == 'kubejs:war_drone_core',
      'falta: ' + wdFalta(level, 8, 202, 8).join(', '))
  })
  stTenta('drone completo', () => {
    sdCelula(server, 4)
    sdPoeNucleo(level, fake)
    var l = sdConta(level, 'minecraft:wither')
    stCheck('drone: célula completa + núcleo liga um Wither no Overworld', l.length == 1, l.length + ' withers')
    if (l.length == 0) return
    drone = l[0]
    fake.setPos(8, 205, 8)
    var perto = wdAvisaPerto(fake, level, 8, 202, 8, drone)
    fake.setPos(8, 300, 8)
    stCheck('drone: avisa quem está perto e não quem está longe', perto && !wdAvisaPerto(fake, level, 8, 202, 8, drone))
    fake.setPos(8, 215, 8)
    stCheck('drone: a estrutura é gasta', ['8 201 8', '7 201 7', '8 201 7', '8 202 8'].every(c => { var p = c.split(' '); return String(level.getBlock(Number(p[0]), Number(p[1]), Number(p[2])).id) == 'minecraft:air' }))
    stCheck('drone: começa invulnerável (partida)', drone.getInvulnerableTicks() > 200, String(drone.getInvulnerableTicks()))
    var esperado = Math.min(1024, 300 * (1 + difBonusAtual(server)[0]))
    stCheck('drone: vida segue a curva por dia', Math.abs(drone.getMaxHealth() - esperado) < 1, drone.getMaxHealth() + ' de ' + esperado)
  })
  if (drone == null) { stResumo('drone'); return }
  // o autoteste geral pode rodar durante a espera e zerar a contagem: guarda e devolve
  var conta = [stOk, stFalha, stLinhas]
  server.scheduleInTicks(240, () => {
    stOk = conta[0]; stFalha = conta[1]; stLinhas = conta[2]
    // só agora: num mundo novo, o chunk do Nether pode ainda não aceitar entidades no começo do teste
    stTenta('drone nether', () => sdNether(server))
    stTenta('drone vivo', () => {
      stCheck('drone: vida cheia depois da partida', drone.isAlive() && drone.getInvulnerableTicks() == 0 && drone.getHealth() > drone.getMaxHealth() - 2, drone.getHealth() + '/' + drone.getMaxHealth())
      var antes = drone.getHealth()
      for (var i = 0; i < 5; i++) { drone.invulnerableTime = 0; drone.attack(level.damageSources().playerAttack(fake), 200) }
      var perdeu = antes - drone.getHealth()
      stCheck('drone: blindagem reativa (1.000 de dano num instante tira no máximo 15)', perdeu > 0 && perdeu <= 15.01, 'perdeu ' + perdeu)
      sdDrops(server, level, drone, fake)
      drone.setPos(8.5, 202, 8.5)
      drone.kill()
    })
    conta = [stOk, stFalha, stLinhas]
    server.scheduleInTicks(5, () => {
      stOk = conta[0]; stFalha = conta[1]; stLinhas = conta[2]
      stTenta('drone morto', () => {
        var ids = {}
        level.getAllEntities().forEach(e => { if (String(e.type) == 'minecraft:item' && Math.abs(e.getX() - 8) < 12 && Math.abs(e.getZ() - 8) < 12) ids[String(e.getItem().getItem().id)] = true })
        stCheck('drone: a morte solta a Nether Star e os itens novos', ids['minecraft:nether_star'] && ids['mekanism:ultimate_control_circuit'] && ids['kubejs:kit_armeiro_t4'], Object.keys(ids).join(', '))
      })
      stResumo('drone')
    })
  })
})
