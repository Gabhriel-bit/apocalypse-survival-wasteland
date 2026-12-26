// SÓ NO SERVIDOR DE TESTE (ver zz_selftest.js). Autoteste das receitas da carne podre (26.12.7.0, carne_podre.js).
//   /kubejs custom_command apoc_selftest_carne     (o driver carrega antes os chunks em volta de 0,0)
// Monta as máquinas de verdade em y=221 (x 16..63, z 16..47), põe carne pela entrada de cada uma e confere a saída
// depois de ~55 s (o Coke Oven leva 45 s por operação). As máquinas ficam montadas; o cliente de teste usa a mesma
// montagem para os prints. Saída: "SELFTEST OK n/n (carne)".

const SC_RL = Java.loadClass('net.minecraft.resources.ResourceLocation')
const SC_Pos = Java.loadClass('net.minecraft.core.BlockPos')
const SC_Hit = Java.loadClass('net.minecraft.world.phys.BlockHitResult')
const SC_Dir = Java.loadClass('net.minecraft.core.Direction')
const SC_Mao = Java.loadClass('net.minecraft.world.InteractionHand')
const SC_Vec = Java.loadClass('net.minecraft.world.phys.Vec3')
const SC_Multi = Java.loadClass('blusunrize.immersiveengineering.api.multiblocks.MultiblockHandler')
const SC_Y = 221
const SC_CARNE = 'minecraft:rotten_flesh'
const SC_FORNOS = ['minecraft:furnace', 'ironfurnaces:copper_furnace', 'ironfurnaces:iron_furnace', 'ironfurnaces:silver_furnace',
  'ironfurnaces:gold_furnace', 'ironfurnaces:diamond_furnace', 'ironfurnaces:emerald_furnace', 'ironfurnaces:crystal_furnace',
  'ironfurnaces:obsidian_furnace', 'ironfurnaces:netherite_furnace']
const SC_IDS = ['leather_smelting', 'bone_meal_manual_only', 'candle', 'torch', 'string_milling', 'bone_meal_crushing', 'slime_ball_mixing',
  'gunpowder_mixing', 'charcoal_coke_oven', 'plantoil_squeezer', 'ethanol_fermenter', 'bio_fuel_crushing', 'leather_injecting']

function scCmd(server, c) { return server.runCommandSilent(c) }
function scBloco(level, x, y, z) { return level.getBlock(x, y, z) }
// põe itens pela entrada (capability) do bloco; devolve quantos não couberam
function scPoe(level, x, y, z, item, n) {
  var inv = scBloco(level, x, y, z).getInventory()
  if (inv == null) return -1
  var resto = Item.of(item, n)
  for (var i = 0; i < inv.getSlots() && !resto.isEmpty(); i++) resto = inv.insertItem(i, resto, false)
  return resto.isEmpty() ? 0 : Number(resto.getCount())
}
// quantos itens deste ID há no inventário do bloco
function scConta(level, x, y, z, item) {
  var inv = scBloco(level, x, y, z).getInventory()
  if (inv == null) return -1
  var n = 0
  for (var i = 0; i < inv.getSlots(); i++) { var s = inv.getStackInSlot(i); if (String(s.id) == item) n += Number(s.getCount()) }
  return n
}
function scNbt(level, x, y, z) { var d = scBloco(level, x, y, z).getEntityData(); return d == null ? '' : String(d.toString()) }
// fornos e Mekanism: o getInventory() do KubeJS olha a face de cima, que é só entrada; a saída vem do NBT
function scContaNbt(level, x, y, z, item) {
  var n = 0
  ;(scNbt(level, x, y, z).match(/\{[^{}]*\}/g) || []).forEach(o => {
    var c = o.match(/Count:(\d+)b/)
    if (c && o.indexOf('id:"' + item + '"') >= 0) n += Number(c[1])
  })
  return n
}
// itens soltos na área das rodas trituradoras
function scSolto(level, item) {
  var n = 0
  level.getAllEntities().forEach(e => {
    if (String(e.type) == 'minecraft:item' && e.isAlive() && e.getX() > 16 && e.getX() < 27 && e.getZ() > 18 && e.getZ() < 30 && e.getY() > 215 && String(e.item.id) == item) n += Number(e.item.getCount())
  })
  return n
}
// multibloco do IE: coloca o modelo do mod e bate com o martelo, como o jogador
function scMultibloco(server, level, fake, nome, x, z) {
  scCmd(server, 'place template immersiveengineering:multiblocks/' + nome + ' ' + x + ' ' + SC_Y + ' ' + z)
  var g = SC_Multi.getByUniqueName(new SC_RL('immersiveengineering:multiblocks/' + nome)).getTriggerOffset()
  var p = new SC_Pos(x + g.getX(), SC_Y + g.getY(), z + g.getZ())
  var martelo = Item.of('immersiveengineering:hammer')
  fake.setPos(p.getX() + 0.5, SC_Y, p.getZ() + 2.5)
  fake.setItemInHand(SC_Mao.MAIN_HAND, martelo)
  var antes = String(level.getBlock(p).id)
  fake.gameMode.useItemOn(fake, level, martelo, SC_Mao.MAIN_HAND, new SC_Hit(new SC_Vec(p.getX() + 0.5, p.getY() + 0.5, p.getZ() + 1), SC_Dir.SOUTH, p, false))
  stCheck('carne: ' + nome + ' forma com o martelo', String(level.getBlock(p).id) == 'immersiveengineering:' + nome, antes + ' -> ' + level.getBlock(p).id)
}
// mixer: [queimador] + bacia + mixer com motor ao lado
function scMixer(server, x, z, quente) {
  var y = SC_Y
  if (quente) scCmd(server, 'setblock ' + x + ' ' + y + ' ' + z + ' create:blaze_burner[facing=south,blaze=kindled]{fuelLevel:1,burnTimeRemaining:6000}')
  else scCmd(server, 'setblock ' + x + ' ' + y + ' ' + z + ' create:andesite_casing')
  scCmd(server, 'setblock ' + x + ' ' + (y + 1) + ' ' + z + ' create:basin')
  scCmd(server, 'setblock ' + x + ' ' + (y + 3) + ' ' + z + ' create:mechanical_mixer')
  scCmd(server, 'setblock ' + (x + 1) + ' ' + (y + 2) + ' ' + z + ' create:creative_motor[facing=up]{ScrollValue:128}')
  scCmd(server, 'setblock ' + (x + 1) + ' ' + (y + 3) + ' ' + z + ' create:cogwheel[axis=y]')
}
function scAgua(server, x, z, mb) {
  scCmd(server, 'data merge block ' + x + ' ' + (SC_Y + 1) + ' ' + z + ' {InputTanks:[{Level:{Speed:0.25f,Target:1.0f,Value:1.0f},TankContent:{FluidName:"minecraft:water",Amount:' + mb + '}},{Level:{Speed:0.25f,Target:0.0f,Value:0.0f},TankContent:{FluidName:"minecraft:empty",Amount:0}}]}')
}

// ---------------------------------------------------------------- bancada: qual receita sai de cada grade
function scBancada(server, level, fake, nome, itens, saida, qtd) {
  var craft = new ST_CraftingMenu(0, fake.getInventory()).getSlot(1).container
  for (var i = 0; i < 9; i++) craft.setItem(i, i < itens.length ? Item.of(itens[i]) : ST_ItemStack.EMPTY)
  var achadas = []
  server.getRecipeManager().getAllRecipesFor(ST_RecipeType.CRAFTING).forEach(r => {
    var casa = false
    try { casa = r.matches(craft, level) } catch (e) { }
    if (casa) { var s = r.assemble(craft, level.registryAccess()); achadas.push(s.getCount() + 'x ' + s.id) }
  })
  stCheck('carne: bancada ' + nome, achadas.length == 1 && achadas[0] == qtd + 'x ' + saida, achadas.join(', '))
}

function scMonta(server, level, fake) {
  var y = SC_Y
  scCmd(server, 'forceload add 16 16 63 47')
  scCmd(server, 'fill 16 220 16 63 228 47 minecraft:air')
  scCmd(server, 'kill @e[type=item,x=16,y=215,z=16,dx=47,dy=20,dz=31]')
  scCmd(server, 'fill 16 220 16 63 220 47 minecraft:smooth_stone')

  // 1. fornos
  SC_FORNOS.forEach((f, i) => {
    var x = 17 + i * 2
    scCmd(server, 'setblock ' + x + ' ' + y + ' 32 ' + f + '[facing=south]')
    scCmd(server, 'item replace block ' + x + ' ' + y + ' 32 container.0 with ' + SC_CARNE + ' 3')
    scCmd(server, 'item replace block ' + x + ' ' + y + ' 32 container.1 with minecraft:coal 2')
  })
  // 5. 8 Millstones, 64 carnes em cada
  for (var i = 0; i < 8; i++) {
    scCmd(server, 'setblock ' + (17 + i * 2) + ' ' + y + ' 36 create:creative_motor[facing=up]{ScrollValue:256}')
    scCmd(server, 'setblock ' + (17 + i * 2) + ' ' + (y + 1) + ' 36 create:millstone')
  }
  // 6. Crushing Wheels
  scRodas(server, 1)
  // 7, 8 e conflitos no Mixer
  scMixer(server, 31, 24, true)
  scMixer(server, 36, 24, false)
  scMixer(server, 41, 24, false)
  scMixer(server, 46, 24, false)
  scMixer(server, 51, 24, true)
  // 9, 10 e 11. multiblocos
  scMultibloco(server, level, fake, 'coke_oven', 17, 41)
  scMultibloco(server, level, fake, 'squeezer', 23, 41)
  scMultibloco(server, level, fake, 'fermenter', 29, 41)
  scCmd(server, 'setblock 23 ' + (y + 2) + ' 43 immersiveengineering:capacitor_creative')
  scCmd(server, 'setblock 29 ' + (y + 2) + ' 43 immersiveengineering:capacitor_creative')
  // 12 e 13. Mekanism, com capacitor criativo embaixo (entra energia por qualquer lado)
  scCmd(server, 'setblock 36 220 43 immersiveengineering:capacitor_creative')
  scCmd(server, 'setblock 39 220 43 immersiveengineering:capacitor_creative')
  scCmd(server, 'setblock 36 ' + y + ' 43 mekanism:crusher[facing=south]')
  scCmd(server, 'setblock 39 ' + y + ' 43 mekanism:chemical_injection_chamber[facing=south]')
}
function scRodas(server, sinal) {
  ;[[20, 1], [22, -1]].forEach(w => {
    scCmd(server, 'setblock ' + w[0] + ' ' + (SC_Y + 2) + ' 23 minecraft:air')
    scCmd(server, 'setblock ' + w[0] + ' ' + (SC_Y + 2) + ' 24 create:crushing_wheel[axis=z]')
    scCmd(server, 'setblock ' + w[0] + ' ' + (SC_Y + 2) + ' 23 create:creative_motor[facing=south]{ScrollValue:' + (128 * w[1] * sinal) + '}')
  })
}
function scAlimenta(server, level) {
  var y = SC_Y
  var r = []
  for (var i = 0; i < 8; i++) r.push(scPoe(level, 17 + i * 2, y + 1, 36, SC_CARNE, 64))
  stCheck('carne: Millstone aceita a entrada', r.every(v => v == 0), r.join(','))
  for (var j = 0; j < 8; j++) scCmd(server, 'summon item 21.5 ' + (y + 4 + j * 0.3) + ' 24.5 {Item:{id:"' + SC_CARNE + '",Count:64b},Motion:[0.0,0.0,0.0],PickupDelay:32767}')
  r = [scPoe(level, 31, y + 1, 24, SC_CARNE, 16)]; scAgua(server, 31, 24, 1000)
  r.push(scPoe(level, 36, y + 1, 24, SC_CARNE, 16)); r.push(scPoe(level, 36, y + 1, 24, 'minecraft:charcoal', 2)); r.push(scPoe(level, 36, y + 1, 24, 'tfmg:sulfur_dust', 2))
  // só carne: a farinha de osso da bancada não pode sair no Mixer
  r.push(scPoe(level, 41, y + 1, 24, SC_CARNE, 16))
  // Spider Eye com carne sobrando na bacia
  r.push(scPoe(level, 46, y + 1, 24, SC_CARNE, 16)); r.push(scPoe(level, 46, y + 1, 24, 'minecraft:red_mushroom', 2)); r.push(scPoe(level, 46, y + 1, 24, 'minecraft:sugar', 2))
  // aquecido, sem água: nada acontece
  r.push(scPoe(level, 51, y + 1, 24, SC_CARNE, 16))
  stCheck('carne: bacias aceitam a entrada', r.every(v => v == 0), r.join(','))
  r = [scPoe(level, 17, y + 1, 41, SC_CARNE, 5), scPoe(level, 23, y + 1, 41, SC_CARNE, 5), scPoe(level, 29, y + 1, 41, SC_CARNE, 5)]
  stCheck('carne: Coke Oven, Squeezer e Fermenter aceitam a entrada', r.every(v => v == 0), r.join(','))
  // o tanque da câmara guarda só 210 mB e cada carne usa 200: o gás vem de um tanque no slot dela, como no jogo
  var gas = ST_ItemStack.of(Java.loadClass('net.minecraft.nbt.TagParser').parseTag('{id:"mekanism:basic_chemical_tank",Count:1b,tag:{mekData:{GasTanks:[{Tank:0b,stored:{amount:10000L,gasName:"mekanism:hydrogen_chloride"}}]}}}'))
  // o slot de gás só abre por uma das faces da máquina
  ;['up', 'down', 'north', 'south', 'east', 'west'].forEach(lado => {
    var inv = scBloco(level, 39, y, 43).getInventory(lado)
    for (var k = 0; inv != null && k < inv.getSlots() && !gas.isEmpty(); k++) gas = inv.insertItem(k, gas, false)
  })
  stCheck('carne: Chemical Injection Chamber aceita o tanque de cloreto de hidrogênio', gas.isEmpty())
  r = [scPoe(level, 36, y, 43, SC_CARNE, 4), scPoe(level, 39, y, 43, SC_CARNE, 4)]
  stCheck('carne: Crusher e Chemical Injection Chamber aceitam a entrada', r.every(v => v == 0), r.join(','))
}

function scConfere(server, level) {
  var y = SC_Y
  var c = (x, dy, z, id) => scConta(level, x, y + dy, z, id)
  var n = (x, z, id) => scContaNbt(level, x, y, z, id)
  SC_FORNOS.forEach((f, i) => stCheck('carne: ' + f + ', 3 carnes: 3 couros', n(17 + i * 2, 32, 'minecraft:leather') == 3 && n(17 + i * 2, 32, SC_CARNE) == 0, n(17 + i * 2, 32, 'minecraft:leather') + ', sobrou ' + n(17 + i * 2, 32, SC_CARNE)))
  var linha = 0
  var sobra = 0
  for (var i = 0; i < 8; i++) { linha += c(17 + i * 2, 1, 36, 'minecraft:string'); sobra += c(17 + i * 2, 1, 36, SC_CARNE) }
  // 512 sorteios a 50%: média 256, desvio 11,3 -> 4 desvios
  stCheck('carne: Millstone, 512 carnes: ~50% de linha', sobra == 0 && linha > 211 && linha < 301, linha + ' linhas (' + (linha / 5.12).toFixed(1) + '%), sobrou ' + sobra)
  var osso = scSolto(level, 'minecraft:bone')
  var farinha = scSolto(level, 'minecraft:bone_meal')
  var carne = scSolto(level, SC_CARNE)
  // 512 sorteios a 25%: média 128, desvio 9,8
  stCheck('carne: Crushing Wheels, 512 carnes: 512 farinhas', farinha == 512 && carne == 0, farinha + ' farinhas, sobrou ' + carne)
  stCheck('carne: Crushing Wheels: ~25% de osso', osso > 89 && osso < 167, osso + ' ossos (' + (osso / 5.12).toFixed(1) + '%)')
  stCheck('carne: Mixer aquecido, 16 carnes + 1000 mB: 8 slimeballs', c(31, 1, 24, 'minecraft:slime_ball') == 8 && c(31, 1, 24, SC_CARNE) == 0, c(31, 1, 24, 'minecraft:slime_ball') + ', sobrou ' + c(31, 1, 24, SC_CARNE))
  stCheck('carne: Mixer, 16 carnes + 2 carvões + 2 enxofres: 4 pólvoras', c(36, 1, 24, 'minecraft:gunpowder') == 4 && c(36, 1, 24, SC_CARNE) == 0, c(36, 1, 24, 'minecraft:gunpowder') + ', sobrou ' + c(36, 1, 24, SC_CARNE))
  stCheck('carne: Mixer só com carne não faz nada', c(41, 1, 24, SC_CARNE) == 16, c(41, 1, 24, SC_CARNE) + ' carnes, farinha ' + c(41, 1, 24, 'minecraft:bone_meal'))
  stCheck('carne: Spider Eye continua no Mixer', c(46, 1, 24, 'minecraft:spider_eye') == 2 && c(46, 1, 24, SC_CARNE) == 14, c(46, 1, 24, 'minecraft:spider_eye') + ' olhos, ' + c(46, 1, 24, SC_CARNE) + ' carnes')
  stCheck('carne: Mixer aquecido sem água não faz nada', c(51, 1, 24, SC_CARNE) == 16, String(c(51, 1, 24, SC_CARNE)))
  var coque = scNbt(level, 18, y + 1, 42)
  stCheck('carne: Coke Oven, 5 carnes: 1 carvão vegetal + 250 mB, sobra 1', c(17, 1, 41, 'minecraft:charcoal') == 1 && c(17, 1, 41, SC_CARNE) == 1 && /creosote"?,?/.test(coque) && /Amount:250[,}]/.test(coque),
    c(17, 1, 41, 'minecraft:charcoal') + ' carvão, ' + c(17, 1, 41, SC_CARNE) + ' carne, ' + (coque.match(/\{[^{}]*FluidName[^{}]*\}/) || ['sem fluido'])[0])
  ;[[23, 'squeezer', 'plantoil'], [29, 'fermenter', 'ethanol']].forEach(m => {
    var nbt = scNbt(level, m[0] + 1, y + 1, 42)
    var fl = (nbt.match(/\{[^{}]*FluidName[^{}]*\}/) || ['sem fluido'])[0]
    stCheck('carne: ' + m[1] + ', 5 carnes: 300 mB de ' + m[2], fl.indexOf(m[2]) > 0 && /Amount:300[,}]/.test(fl), fl)
  })
  stCheck('carne: Crusher, 4 carnes: 8 Bio Fuel', n(36, 43, 'mekanism:bio_fuel') == 8 && n(36, 43, SC_CARNE) == 0, n(36, 43, 'mekanism:bio_fuel') + ', sobrou ' + n(36, 43, SC_CARNE))
  stCheck('carne: Chemical Injection Chamber, 4 carnes: 8 couros', n(39, 43, 'minecraft:leather') == 8 && n(39, 43, SC_CARNE) == 0, n(39, 43, 'minecraft:leather') + ', sobrou ' + n(39, 43, SC_CARNE))
}

ServerEvents.customCommand('apoc_selftest_carne', event => {
  var server = event.server
  var level = server.overworld()
  stOk = 0; stFalha = 0; stLinhas = []
  var fake = stFake(server)
  stTenta('carne: receitas carregadas', () => {
    var ids = []
    server.getRecipeManager().getRecipes().forEach(r => { var id = String(r.getId()); if (id.indexOf('apocalypse:carne_podre/') == 0) ids.push(id.split('/')[1]) })
    stCheck('carne: as 13 receitas carregaram', ids.length == 13 && SC_IDS.every(i => ids.indexOf(i) >= 0), ids.length + ': ' + SC_IDS.filter(i => ids.indexOf(i) < 0).join(', '))
    ;['tfmg:sulfur_dust', 'mekanism:dust_sulfur', 'immersiveengineering:dust_sulfur'].forEach(i => stCheck('carne: ' + i + ' serve de enxofre', Item.of(i).hasTag('forge:dusts/sulfur')))
  })
  stTenta('carne: bancada', () => {
    var C = SC_CARNE
    scBancada(server, level, fake, '3 carnes', [C, C, C], 'minecraft:bone_meal', 2)
    scBancada(server, level, fake, '2 carnes + linha', [C, C, 'minecraft:string'], 'minecraft:candle', 2)
    scBancada(server, level, fake, 'carne + graveto', [C, 'minecraft:stick'], 'minecraft:torch', 2)
    scBancada(server, level, fake, 'Cultura Viral', [C, C, C, C, 'kubejs:amostra_mae', C, C, 'kubejs:nucleo_mutante', C], 'kubejs:cultura_viral', 4)
  })
  stTenta('carne: montar', () => scMonta(server, level, fake))
  // num mundo que já existia, o 1º agendamento do KubeJS vence na hora (ele conta a partir do tick 0): os de verdade vão dentro
  server.scheduleInTicks(1, () => {
    server.scheduleInTicks(20, () => {
      // o sentido das rodas decide se elas puxam para baixo
      var ctl = level.getBlock(21, SC_Y + 2, 24)
      if (String(ctl.id) != 'create:crushing_wheel_controller' || String(ctl.getProperties().get('facing')) != 'down') scRodas(server, -1)
    })
    server.scheduleInTicks(50, () => {
      var ctl = level.getBlock(21, SC_Y + 2, 24)
      stCheck('carne: rodas trituradoras girando para dentro', String(ctl.getProperties().get('facing')) == 'down', ctl.id + ' ' + ctl.getProperties())
      stTenta('carne: alimentar', () => scAlimenta(server, level))
      console.info('[carne] máquinas alimentadas')
    })
    server.scheduleInTicks(1150, () => {
      stTenta('carne: conferir', () => scConfere(server, level))
      stResumo('carne')
    })
  })
})
