// Apocalypse Survival - troca do forno já colocado pelo item Upgrade do Iron Furnaces (26.12.6.1).
//
// O código do mod (4.1.8) tem três defeitos, vistos em jogo:
//  1) clicar com o Upgrade num bloco sem conteúdo (chão, parede) dá NullPointerException no servidor;
//  2) num forno com augment Factory ou Generator, a troca joga no chão tudo o que estava dentro, e com qualquer augment o
//     combustível que já queimava se perde (o forno novo nasce achando que não tem augment e "troca de modo" no 1º tick);
//  3) o forno novo vira de frente para o jogador e perde a experiência guardada, o nome e, vindo do forno comum, os itens
//     caem no chão.
// Aqui o Upgrade é tratado antes do mod: a mesma troca (agachado + clique direito, gasta 1 item), mas com o NBT inteiro do
// forno antigo: itens, augments, energia, combustível, progresso, experiência, lados configurados, nome e direção.
// var, não const/let, dentro do evento (Rhino: "redeclaration of var" em função chamada várias vezes).

const IFU_TROCA = { // item -> [bloco de antes, bloco de depois]
  upgrade_copper: ['minecraft:furnace', 'copper_furnace'],
  upgrade_iron: ['minecraft:furnace', 'iron_furnace'],
  upgrade_iron2: ['ironfurnaces:copper_furnace', 'iron_furnace'],
  upgrade_silver: ['ironfurnaces:copper_furnace', 'silver_furnace'],
  upgrade_silver2: ['ironfurnaces:iron_furnace', 'silver_furnace'],
  upgrade_gold: ['ironfurnaces:iron_furnace', 'gold_furnace'],
  upgrade_gold2: ['ironfurnaces:silver_furnace', 'gold_furnace'],
  upgrade_diamond: ['ironfurnaces:gold_furnace', 'diamond_furnace'],
  upgrade_emerald: ['ironfurnaces:diamond_furnace', 'emerald_furnace'],
  upgrade_crystal: ['ironfurnaces:diamond_furnace', 'crystal_furnace'],
  upgrade_obsidian: ['ironfurnaces:emerald_furnace', 'obsidian_furnace'],
  upgrade_obsidian2: ['ironfurnaces:crystal_furnace', 'obsidian_furnace'],
  upgrade_netherite: ['ironfurnaces:obsidian_furnace', 'netherite_furnace']
}

function ifuTroca(level, pos, bloco, destino) {
  var comum = String(bloco.id) == 'minecraft:furnace'
  var props = bloco.getProperties() // facing e lit; nos fornos do mod também type (modo do augment) e jovial
  var velho = level.getBlockEntity(pos).saveWithoutMetadata()
  // sem a entidade do bloco, nada cai no chão quando o forno antigo sai; o ar no meio é o que o próprio mod faz
  level.removeBlockEntity(pos)
  bloco.set('minecraft:air', {}, 18)
  bloco.set('ironfurnaces:' + destino, props, 3)
  var novo = level.getBlockEntity(pos)
  // por cima do NBT padrão do forno novo: o forno comum não tem os campos do mod ("Augment" vazio derrubaria o tick)
  novo.load(novo.saveWithoutMetadata().merge(velho))
  if (comum) novo.placeConfig() // lados padrão: entra por cima, sai por baixo, combustível pelos lados
  novo.setChanged()
  var estado = level.getBlockState(pos)
  level.sendBlockUpdated(pos, estado, estado, 3)
}

if (Platform.isLoaded('ironfurnaces')) {
  ForgeEvents.onEvent('net.minecraftforge.event.entity.player.PlayerInteractEvent$RightClickBlock', event => {
    var stack = event.getItemStack()
    if (stack.isEmpty()) return
    var id = String(stack.getId())
    if (id.indexOf('ironfurnaces:upgrade_') != 0) return
    event.setUseItem('deny') // o useOn do mod nunca roda; abrir porta, baú ou a tela do forno continua normal
    var level = event.getLevel()
    var player = event.getEntity()
    if (level.isClientSide() || !player.isShiftKeyDown()) return
    var troca = IFU_TROCA[id.substring('ironfurnaces:'.length)]
    if (troca == null) return
    var pos = event.getPos()
    var bloco = level.getBlock(pos)
    if (String(bloco.id) != troca[0] || level.getBlockEntity(pos) == null) return
    try {
      ifuTroca(level, pos, bloco, troca[1])
      if (!player.isCreative()) stack.shrink(1)
      player.swing(event.getHand(), true)
    } catch (e) {
      console.error('[Apocalypse] Iron Furnaces: troca por ' + id + ' falhou: ' + e)
    }
    event.setCanceled(true)
  })
}
