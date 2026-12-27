// SÓ NO SERVIDOR DE TESTE (ver zz_selftest.js). Autoteste da água na fogueira (26.12.7.0, projetos.js).
//   /kubejs custom_command apoc_selftest_agua     (o driver carrega antes os chunks em volta de 0,0)
// Um jogador de teste clica com a garrafa na fogueira, como no jogo. Os 30 s de cada garrafa são de verdade.
// Saída: "SELFTEST OK n/n (agua)".

const SA_Pos = Java.loadClass('net.minecraft.core.BlockPos')
const SA_Hit = Java.loadClass('net.minecraft.world.phys.BlockHitResult')
const SA_Dir = Java.loadClass('net.minecraft.core.Direction')
const SA_Mao = Java.loadClass('net.minecraft.world.InteractionHand')
const SA_Y = 231
const SA_PURA = 'legendarysurvivaloverhaul:purified_water_bottle'
const SA_FOGOS = [['minecraft:campfire', 8], ['minecraft:soul_campfire', 16]]

// garrafa não empilha: cada clique leva uma na mão. Devolve quantas a fogueira não quis.
// copy(): o KubeJS monta o NBT com uma classe própria e o Minecraft só compara NBT da mesma classe; a cópia fica como a do jogo.
function saClica(level, fake, x, nbt, n) {
  var sobra = 0
  fake.setPos(x + 0.5, SA_Y, 10.5)
  for (var i = 0; i < n; i++) {
    fake.setItemInHand(SA_Mao.MAIN_HAND, Item.of('minecraft:potion').withNBT({ Potion: nbt }).copy())
    fake.gameMode.useItemOn(fake, level, fake.getMainHandItem(), SA_Mao.MAIN_HAND, new SA_Hit(new ST_Vec3(x + 0.5, SA_Y + 0.4, 8.5), SA_Dir.UP, new SA_Pos(x, SA_Y, 8), false))
    sobra += Number(fake.getMainHandItem().getCount())
  }
  return sobra
}
function saNbt(level, x) { return String(level.getBlock(x, SA_Y, 8).getEntityData()) }
function saSolto(level, x, item) {
  var n = 0
  level.getAllEntities().forEach(e => {
    if (String(e.type) == 'minecraft:item' && e.isAlive() && Math.abs(e.getX() - x) < 4 && Math.abs(e.getZ() - 8) < 4 && Math.abs(e.getY() - SA_Y) < 4 && String(e.item.id) == item) n += Number(e.item.getCount())
  })
  return n
}

ServerEvents.customCommand('apoc_selftest_agua', event => {
  var server = event.server, level = server.overworld(), fake = null
  stOk = 0; stFalha = 0; stLinhas = []
  stTenta('agua: montar', () => {
    fake = stFake(server)
    var rm = server.getRecipeManager()
    stCheck('agua: receita da fogueira carregou', rm.byKey(new ST_RL('apocalypse:sobrevivencia/agua_purificada_fogueira')).isPresent())
    stCheck('agua: receita da fornalha do LSO continua', rm.byKey(new ST_RL('legendarysurvivaloverhaul:purified_water_bottle_from_smelting_potion')).isPresent())
    SA_FOGOS.forEach(f => {
      var x = f[1]
      server.runCommandSilent('fill ' + (x - 3) + ' ' + (SA_Y - 1) + ' 5 ' + (x + 3) + ' ' + (SA_Y - 1) + ' 11 minecraft:stone')
      server.runCommandSilent('fill ' + (x - 3) + ' ' + SA_Y + ' 5 ' + (x + 3) + ' ' + (SA_Y + 2) + ' 11 minecraft:air')
      server.runCommandSilent('setblock ' + x + ' ' + SA_Y + ' 8 ' + f[0] + '[lit=true]')
      stCheck('agua: ' + f[0] + ' montada', String(level.getBlock(x, SA_Y, 8).id) == f[0])
      stCheck('agua: ' + f[0] + ' não aceita outra poção', saClica(level, fake, x, 'minecraft:healing', 1) == 1 && saNbt(level, x).indexOf('minecraft:potion') < 0, saNbt(level, x))
      var sobra = saClica(level, fake, x, 'minecraft:water', 4)
      stCheck('agua: ' + f[0] + ' aceita 4 garrafas', sobra == 0 && saNbt(level, x).split('minecraft:potion').length == 5, 'sobraram ' + sobra + ' ' + saNbt(level, x))
    })
  })
  // num mundo que já existia, o 1º agendamento do KubeJS vence na hora: os de verdade vão dentro
  server.scheduleInTicks(1, () => {
    server.scheduleInTicks(560, () => stTenta('agua: antes', () => SA_FOGOS.forEach(f => stCheck('agua: ' + f[0] + ' ainda não terminou aos 28 s', saSolto(level, f[1], SA_PURA) == 0))))
    server.scheduleInTicks(640, () => {
      stTenta('agua: conferir', () => SA_FOGOS.forEach(f => {
        var n = saSolto(level, f[1], SA_PURA)
        stCheck('agua: ' + f[0] + ' devolve 4 garrafas purificadas', n == 4, String(n))
        stCheck('agua: ' + f[0] + ' ficou vazia', saNbt(level, f[1]).indexOf('minecraft:potion') < 0)
      }))
      stResumo('agua')
    })
  })
})
