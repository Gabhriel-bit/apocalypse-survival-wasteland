// SÓ NO SERVIDOR DE TESTE (ver zz_selftest.js). Autoteste do Iron Furnaces (26.12.6.1): augments e troca pelo Upgrade.
//   /kubejs custom_command apoc_selftest_fornos     (o driver carrega antes o chunk 0,0)
// Um jogador falso clica com o item de verdade (passa pelo RightClickBlock do Forge e pelo código do mod). Leva ~22 s.
// Saída: "SELFTEST OK n/n (fornos)".

const SF_Pos = Java.loadClass('net.minecraft.core.BlockPos')
const SF_Hit = Java.loadClass('net.minecraft.world.phys.BlockHitResult')
const SF_Dir = Java.loadClass('net.minecraft.core.Direction')
const SF_Mao = Java.loadClass('net.minecraft.world.InteractionHand')
const SF_Vec = Java.loadClass('net.minecraft.world.phys.Vec3')
const SF_Y = 221
const SF_TROCAS = [
  ['minecraft:furnace', 'upgrade_copper', 'copper_furnace'], ['minecraft:furnace', 'upgrade_iron', 'iron_furnace'],
  ['ironfurnaces:copper_furnace', 'upgrade_iron2', 'iron_furnace'], ['ironfurnaces:copper_furnace', 'upgrade_silver', 'silver_furnace'],
  ['ironfurnaces:iron_furnace', 'upgrade_silver2', 'silver_furnace'], ['ironfurnaces:iron_furnace', 'upgrade_gold', 'gold_furnace'],
  ['ironfurnaces:silver_furnace', 'upgrade_gold2', 'gold_furnace'], ['ironfurnaces:gold_furnace', 'upgrade_diamond', 'diamond_furnace'],
  ['ironfurnaces:diamond_furnace', 'upgrade_emerald', 'emerald_furnace'], ['ironfurnaces:diamond_furnace', 'upgrade_crystal', 'crystal_furnace'],
  ['ironfurnaces:emerald_furnace', 'upgrade_obsidian', 'obsidian_furnace'], ['ironfurnaces:crystal_furnace', 'upgrade_obsidian2', 'obsidian_furnace'],
  ['ironfurnaces:obsidian_furnace', 'upgrade_netherite', 'netherite_furnace']
]

function sfNbt(level, x, z) { var be = level.getBlockEntity(new SF_Pos(x, SF_Y, z)); return be == null ? null : be.saveWithoutMetadata() }
// o que está no slot: "3 minecraft:iron_ingot" ou "vazio"
function sfSlot(level, x, z, slot) {
  var nbt = sfNbt(level, x, z)
  if (nbt == null) return 'sem entidade'
  var l = nbt.getList('Items', 10)
  for (var i = 0; i < l.size(); i++) {
    var t = l.getCompound(i)
    if (Number(t.getByte('Slot')) == slot) return Number(t.getByte('Count')) + ' ' + String(t.getString('id'))
  }
  return 'vazio'
}
function sfPoe(server, x, z, slot, item) { server.runCommandSilent('item replace block ' + x + ' ' + SF_Y + ' ' + z + ' container.' + slot + ' with ' + item) }
function sfChao(level) {
  var n = 0
  level.getAllEntities().forEach(e => { if (String(e.type) == 'minecraft:item' && e.isAlive() && e.getY() > 215 && e.getY() < 230) n++ })
  return n
}
function sfBloco(level, x, z) { return String(level.getBlock(x, SF_Y, z).id) }

// clique direito na frente (norte) do bloco, como o cliente manda; devolve o que sobrou na mão
function sfClica(level, fake, x, z, item, agachado) {
  var pilha = Item.of(item, 2)
  fake.setPos(x + 0.5, SF_Y, z - 1.5)
  fake.setShiftKeyDown(agachado)
  fake.setItemInHand(SF_Mao.MAIN_HAND, pilha)
  var hit = new SF_Hit(new SF_Vec(x + 0.5, SF_Y + 0.5, z), SF_Dir.NORTH, new SF_Pos(x, SF_Y, z), false)
  fake.gameMode.useItemOn(fake, level, pilha, SF_Mao.MAIN_HAND, hit)
  return Number(pilha.getCount())
}

ServerEvents.customCommand('apoc_selftest_fornos', event => {
  var server = event.server
  var level = server.overworld()
  stOk = 0; stFalha = 0; stLinhas = []
  var fake = stFake(server)
  server.runCommandSilent('fill 0 220 0 15 224 15 minecraft:air')
  server.runCommandSilent('fill 0 220 0 15 220 15 minecraft:stone')
  server.runCommandSilent('kill @e[type=item,x=0,y=215,z=0,dx=16,dy=15,dz=16]')

  // ---- augments: colocados com o clique, como no jogo
  // z=2: 1 sem augment, 3 velocidade, 5 economia, 7 fundição (blasting), 9 defumação (smoking), 11 fábrica, 13 gerador
  var AUG = { 3: 'speed', 5: 'fuel', 7: 'blasting', 9: 'smoking', 11: 'factory', 13: 'generator' }
  ;[1, 3, 5, 7, 9, 11, 13].forEach(x => server.runCommandSilent('setblock ' + x + ' ' + SF_Y + ' 2 ironfurnaces:iron_furnace[facing=north]'))
  stTenta('fornos: colocar os augments', () => {
    Object.keys(AUG).forEach(x => {
      var sobrou = sfClica(level, fake, Number(x), 2, 'ironfurnaces:augment_' + AUG[x], false)
      var slot = AUG[x] == 'blasting' || AUG[x] == 'smoking' ? 3 : AUG[x] == 'factory' || AUG[x] == 'generator' ? 5 : 4
      stCheck('fornos: augment ' + AUG[x] + ' entra com o clique e gasta 1', sobrou == 1 && sfSlot(level, Number(x), 2, slot) == '1 ironfurnaces:augment_' + AUG[x],
        sobrou + ' / ' + sfSlot(level, Number(x), 2, slot))
    })
  })

  server.scheduleInTicks(5, () => {
    ;[1, 3, 5].forEach(x => { sfPoe(server, x, 2, 0, 'minecraft:raw_iron 16'); sfPoe(server, x, 2, 1, 'minecraft:coal 1') })
    sfPoe(server, 7, 2, 0, 'minecraft:beef 4'); sfPoe(server, 7, 2, 1, 'minecraft:coal 1')      // fundição recusa comida
    sfPoe(server, 9, 2, 0, 'minecraft:beef 4'); sfPoe(server, 9, 2, 1, 'minecraft:coal 1')      // defumação aceita
    server.runCommandSilent('data merge block 11 ' + SF_Y + ' 2 {Energy:9000}')
    ;[9, 10].forEach(s => sfPoe(server, 11, 2, s, 'minecraft:raw_iron 4'))                       // nível 0: 2 slots
    sfPoe(server, 13, 2, 6, 'minecraft:coal 1')
  })

  server.scheduleInTicks(335, () => {
    var n = x => parseInt(sfSlot(level, x, 2, 2)) || 0
    stCheck('fornos: velocidade funde mais rápido que sem augment, e economia mais devagar', n(3) > n(1) && n(1) >= n(5) && n(5) > 0, n(3) + ' / ' + n(1) + ' / ' + n(5))
    stCheck('fornos: fundição não assa carne', sfSlot(level, 7, 2, 0) == '4 minecraft:beef' && n(7) == 0, sfSlot(level, 7, 2, 0))
    stCheck('fornos: defumação assa carne', sfSlot(level, 9, 2, 2).indexOf('minecraft:cooked_beef') > 0, sfSlot(level, 9, 2, 2))
    stCheck('fornos: fábrica funde 2 pilhas ao mesmo tempo com energia', sfSlot(level, 11, 2, 15).indexOf('iron_ingot') > 0 && sfSlot(level, 11, 2, 16).indexOf('iron_ingot') > 0 &&
      Number(sfNbt(level, 11, 2).getInt('Energy')) < 9000, sfSlot(level, 11, 2, 15) + ' / ' + sfSlot(level, 11, 2, 16) + ' / FE ' + sfNbt(level, 11, 2).getInt('Energy'))
    stCheck('fornos: gerador faz FE com carvão', Number(sfNbt(level, 13, 2).getInt('Energy')) > 0, String(sfNbt(level, 13, 2).getInt('Energy')))

    // ---- troca pelo Upgrade: um forno por troca, com itens, fábrica e energia dentro
    server.runCommandSilent('kill @e[type=item,x=0,y=215,z=0,dx=16,dy=15,dz=16]')
    SF_TROCAS.forEach((t, i) => {
      var x = 1 + (i % 7) * 2
      var z = i < 7 ? 6 : 10
      stTenta('fornos: ' + t[1], () => {
        var comum = t[0] == 'minecraft:furnace'
        server.runCommandSilent('setblock ' + x + ' ' + SF_Y + ' ' + z + ' ' + t[0] + '[facing=west]')
        if (comum) { sfPoe(server, x, z, 0, 'minecraft:raw_iron 8'); sfPoe(server, x, z, 1, 'minecraft:coal 8') }
        else {
          server.runCommandSilent('data merge block ' + x + ' ' + SF_Y + ' ' + z + ' {Augment:[I;0,1,1],Energy:9000,CustomName:\'{"text":"Forge One"}\'}')
          sfPoe(server, x, z, 4, 'ironfurnaces:augment_speed'); sfPoe(server, x, z, 5, 'ironfurnaces:augment_factory')
          sfPoe(server, x, z, 9, 'minecraft:raw_iron 8')
        }
        if (i == 0) {
          sfClica(level, fake, x, z, 'ironfurnaces:' + t[1], false)
          stCheck('fornos: sem agachar o Upgrade não troca', sfBloco(level, x, z) == t[0], sfBloco(level, x, z))
        }
        var sobrou = sfClica(level, fake, x, z, 'ironfurnaces:' + t[1], true)
        stCheck('fornos: ' + t[1] + ' troca o bloco, gasta 1 e mantém a direção', sfBloco(level, x, z) == 'ironfurnaces:' + t[2] && sobrou == 1 &&
          String(level.getBlock(x, SF_Y, z).getProperties().get('facing')) == 'west', sfBloco(level, x, z) + ' / ' + sobrou + ' / ' + level.getBlock(x, SF_Y, z).getProperties().get('facing'))
      })
    })
    stTenta('fornos: Upgrade em bloco sem conteúdo', () => {
      var sobrou = sfClica(level, fake, 8, 14, 'ironfurnaces:upgrade_gold', true)
      server.runCommandSilent('setblock 8 ' + SF_Y + ' 14 minecraft:stone')
      sobrou = sfClica(level, fake, 8, 14, 'ironfurnaces:upgrade_gold', true)
      stCheck('fornos: Upgrade em pedra não faz nada (o mod dava NullPointerException)', sobrou == 2 && sfBloco(level, 8, 14) == 'minecraft:stone')
    })
  })

  server.scheduleInTicks(340, () => {
    SF_TROCAS.forEach((t, i) => {
      var x = 1 + (i % 7) * 2
      var z = i < 7 ? 6 : 10
      var nbt = sfNbt(level, x, z)
      if (t[0] == 'minecraft:furnace') {
        stCheck('fornos: ' + t[1] + ' guarda os itens do forno comum', sfSlot(level, x, z, 0).indexOf('8 minecraft:raw_iron') == 0 && sfSlot(level, x, z, 1).indexOf('coal') > 0,
          sfSlot(level, x, z, 0) + ' / ' + sfSlot(level, x, z, 1))
      } else {
        // o de netherite (2 ticks por item com Speed) já fundiu algum: conta crus + lingotes, e os 8.000 FE gastos em cada um
        var cru = sfSlot(level, x, z, 9), pronto = sfSlot(level, x, z, 15)
        var feitos = pronto.indexOf('minecraft:iron_ingot') > 0 ? parseInt(pronto) : 0
        stCheck('fornos: ' + t[1] + ' guarda itens, augments, energia e nome', cru.indexOf('minecraft:raw_iron') > 0 && parseInt(cru) + feitos == 8 && sfSlot(level, x, z, 4) == '1 ironfurnaces:augment_speed' &&
          sfSlot(level, x, z, 5) == '1 ironfurnaces:augment_factory' && Number(nbt.getInt('Energy')) + feitos * 8000 > 3000 && String(nbt.getString('CustomName')).indexOf('Forge One') > 0,
          cru + ' + ' + pronto + ' / FE ' + nbt.getInt('Energy'))
      }
    })
    stCheck('fornos: nenhuma troca joga itens no chão', sfChao(level) == 0, String(sfChao(level)))
  })

  server.scheduleInTicks(425, () => {
    // o forno trocado continua trabalhando (o tick não quebrou)
    stCheck('fornos: o forno comum trocado funde', (parseInt(sfSlot(level, 3, 6, 2)) || 0) > 0 || sfSlot(level, 3, 6, 0) == '7 minecraft:raw_iron' || Number(sfNbt(level, 3, 6).getInt('CookTime')) > 0,
      sfSlot(level, 3, 6, 2) + ' / ' + sfNbt(level, 3, 6).getInt('CookTime'))
    stCheck('fornos: a fábrica trocada funde', sfSlot(level, 11, 6, 15).indexOf('iron_ingot') > 0, sfSlot(level, 11, 6, 15))
    server.runCommandSilent('fill 0 220 0 15 224 15 minecraft:air')
    server.runCommandSilent('kill @e[type=item,x=0,y=215,z=0,dx=16,dy=15,dz=16]')
    stResumo('fornos')
  })
})
