// Apocalypse Survival - sons das armas de golpe, pelo material do que está na mão. Nada roda por tick: só responde a golpes.
//
//   No ar                   o jogo não faz som: toca `swing`
//   Num corpo               o jogo faz entity.player.attack.*: cada cliente o troca por `hit_body` (ou `hit_block`, se quem joga bateu no que não é um ser vivo)
//   Num bloco que não cede  a primeira batida do jogo é calada por 0,4 s e toca `hit_block`. Ferramenta certa no bloco certo é mineração: fica o som do jogo
//   A arma quebra           entity.item.break vira `break`
//   Bastão, adaga e karambit do LesRaisins: o mod tem os próprios lugares de som (vazios, menos o crítico); aqui eles são preenchidos na memória
//
// NUNCA ouvir PlayLevelSoundEvent aqui: ele também dispara nos threads que geram o terreno, e o mundo trava ao ser criado.
// Quem bate ouve na hora, no próprio cliente; os outros ouvem pelo servidor. Se algo falhar 3 vezes, tudo volta ao som do jogo.
global.SONS_ARMA = {
  // material por item; o que não está aqui sai do fim do nome (FIM), e o resto não muda de som
  ITEM: {
    'minecraft:stick': 'wood', 'minecraft:wooden_sword': 'wood', 'minecraft:wooden_axe': 'wood', 'minecraft:wooden_pickaxe': 'wood', 'minecraft:wooden_shovel': 'wood', 'minecraft:wooden_hoe': 'wood',
    'immersiveengineering:stick_treated': 'wood',
    'minecraft:stone_sword': 'brick', 'minecraft:stone_axe': 'brick', 'minecraft:stone_pickaxe': 'brick', 'minecraft:stone_shovel': 'brick', 'minecraft:stone_hoe': 'brick', 'minecraft:brick': 'brick', 'minecraft:nether_brick': 'brick',
    'mutantmonsters:hulk_hammer': 'concrete', 'minecraft:gray_concrete': 'concrete', 'minecraft:light_gray_concrete': 'concrete', 'minecraft:white_concrete': 'concrete',
    'minecraft:chain': 'chain', 'immersiveengineering:sawblade': 'saw', 'immersiveengineering:rockcutter': 'saw',
    'kubejs:crowbar': 'pipe', 'car:hammer': 'pipe', 'car:iron_stick': 'pipe', 'immersiveengineering:hammer': 'pipe', 'immersiveengineering:stick_iron': 'pipe', 'immersiveengineering:stick_steel': 'pipe',
    'immersiveengineering:stick_aluminum': 'pipe', 'voidlessframework:pipe': 'pipe', 'create:cardboard_sword': false, 'minecraft:trident': 'blade', 'rottencreatures:spear': 'blade'
  },
  FIM: [['_sword', 'blade'], ['_pickaxe', 'pipe'], ['_axe', 'blade'], ['_paxel', 'pipe'], ['_shovel', 'pipe'], ['_hoe', 'pipe'], ['wrench', 'pipe'], ['_knife', 'blade'], ['sword_steel', 'blade'], ['pickaxe_steel', 'pipe'], ['shovel_steel', 'pipe'], ['axe_steel', 'blade'], ['hoe_steel', 'pipe']],
  // armas do LesRaisins, pelo dado MeleeWeaponId
  LR: { 'lrtactical:baseball_bat': 'wood', 'lrtactical:dagger': 'blade', 'lrtactical:karambit': 'blade' },
  cache: {}, alvo: false, mudo: 0, sopro: 0, erros: 0,
  TOPE: 12, JANELA: 4, desde: -99, n: 0, quem: {}      // no máximo 12 sons a cada 4 ticks no servidor, e um a cada 3 ticks por jogador
}

function sarPorId(id) {
  var S = global.SONS_ARMA, i
  if (S.cache[id] !== undefined) return S.cache[id]
  if (S.ITEM[id] !== undefined) return S.cache[id] = S.ITEM[id]
  for (i = 0; i < S.FIM.length; i++) if (id.endsWith(S.FIM[i][0])) return S.cache[id] = S.FIM[i][1]
  return S.cache[id] = false
}
// material do que está na mão, ou false
global.somArmaMaterial = stack => {
  if (!stack || stack.isEmpty()) return false
  var id = String(stack.getId())
  if (id != 'lrtactical:melee') return sarPorId(id)
  var t = stack.getNbt()
  return (t && global.SONS_ARMA.LR[String(t.getString('MeleeWeaponId'))]) || false
}
function sarLR(stack) { return !stack.isEmpty() && String(stack.getId()) == 'lrtactical:melee' }
function sarTom(faixa) { return 1 - faixa + Math.random() * faixa * 2 }
function sarFalhou(onde, e) { global.SONS_ARMA.erros++; console.error('[Apocalypse] som das armas, ' + onde + ': ' + e) }

// cabe mais um som deste jogador agora? Pura
global.somArmaCabe = (quem, tick) => {
  var S = global.SONS_ARMA
  if (tick < S.desde || tick - S.desde >= S.JANELA) { S.desde = tick; S.n = 0; S.quem = {} }
  if (S.n >= S.TOPE || (S.quem[quem] !== undefined && tick - S.quem[quem] < 3)) return false
  S.n++
  S.quem[quem] = tick
  return true
}
// servidor. `longe` = desde que distância se ouve: 0 para todos, 0.2 para todos menos quem bateu (que já ouviu no cliente)
global.somArmaToca = (player, som, vol, longe, alcance) => {
  var level = player.getLevel(), x = Number(player.getX()).toFixed(2), y = Number(player.getY()).toFixed(2), z = Number(player.getZ()).toFixed(2)
  if (!global.somArmaCabe(String(player.getUuid()), Number(level.server.getTickCount()))) return false
  level.server.runCommandSilent('execute in ' + level.dimension + ' run playsound apocalypse_sons:melee.' + som + ' player @a[x=' + x + ',y=' + y + ',z=' + z + ',distance=' + (longe || '') + '..' + alcance + '] ' + x + ' ' + y + ' ' + z + ' ' + vol + ' ' + sarTom(0.07).toFixed(2))
  return true
}

// --- golpe num bloco: os dois lados recebem o evento; o cliente também o recebe a cada tick enquanto segura (CLIENT_HOLD) e sai na primeira linha
ForgeEvents.onEvent('net.minecraftforge.event.entity.player.PlayerInteractEvent$LeftClickBlock', event => {
  if (String(event.getAction()) != 'START') return
  var S = global.SONS_ARMA, p = event.getEntity(), pilha = p.getMainHandItem()
  if (S.erros > 2 || p.isCreative()) return
  try {
    var m = sarLR(pilha) ? false : global.somArmaMaterial(pilha), level = event.getLevel()
    if (!m || pilha.getDestroySpeed(level.getBlockState(event.getPos())) > 1) return
    if (!level.isClientSide()) { global.somArmaToca(p, m + '.hit_block', 0.8, 0.2, 16); return }
    S.mudo = Date.now() + 400
    global.somArmaCliente(m + '.hit_block', 0.8)
  } catch (e) { sarFalhou('bloco', e) }
})

// --- só o cliente. const no topo: dentro do if o Rhino do cliente reclama
const SAR_FORCA = { strong: 1, crit: 1, sweep: 1, weak: 0.7, nodamage: 0.5 }
const SAR_FORNO = { 'block.furnace.fire_crackle': 1, 'block.blastfurnace.fire_crackle': 1, 'block.smoker.smoke': 1 }
if (Platform.isClientEnvironment()) {
  global.SONS_CLI = { Som: Java.loadClass('net.minecraft.client.resources.sounds.SimpleSoundInstance'), At: Java.loadClass('net.minecraft.client.resources.sounds.SoundInstance$Attenuation'), Cat: Java.loadClass('net.minecraft.sounds.SoundSource'), Az: Java.loadClass('net.minecraft.util.RandomSource'), RL: Java.loadClass('net.minecraft.resources.ResourceLocation') }
  global.somCliente = (som, cat, vol, tom, volta, x, y, z) => { var C = global.SONS_CLI; return new C.Som(new C.RL('apocalypse_sons', som), C.Cat[cat], vol, tom, C.Az.create(), volta, 0, C.At.LINEAR, x, y, z, false) }
  global.somArmaCliente = (som, vol) => { var p = Client.player; Client.soundManager.play(global.somCliente('melee.' + som, 'PLAYERS', vol, sarTom(0.07), false, Number(p.getX()), Number(p.getY()) + 1, Number(p.getZ()))) }

  ForgeEvents.onEvent('net.minecraftforge.event.entity.player.PlayerInteractEvent$LeftClickEmpty', event => {
    var S = global.SONS_ARMA, ya = Date.now()
    if (S.erros > 2 || ya - S.sopro < 200) return
    try {
      var pilha = event.getEntity().getMainHandItem(), m = sarLR(pilha) ? false : global.somArmaMaterial(pilha)
      if (!m) return
      S.sopro = ya
      global.somArmaCliente(m + '.swing', 1)
      Client.player.sendData('apoc_golpe', {})
    } catch (e) { sarFalhou('ar', e) }
  })

  // em quem quem joga acabou de bater: o som chega logo depois, do servidor
  ForgeEvents.onEvent('net.minecraftforge.event.entity.player.AttackEntityEvent', event => {
    if (event.getEntity().getLevel().isClientSide()) global.SONS_ARMA.alvo = { vivo: !!event.getTarget().isLiving(), ate: Date.now() + 1000 }
  })
  // som do jogo para um golpe -> o da arma de quem está mais perto do ponto; undefined deixa o do jogo, null cala (o empurrão vem junto com outro som)
  global.somArmaGolpe = (tipo, x, y, z) => {
    var S = global.SONS_ARMA, quem = null, perto = 4, m, bloco
    Client.level.players.forEach(p => {
      var dx = p.getX() - x, dy = p.getY() - y, dz = p.getZ() - z, d = dx * dx + dy * dy + dz * dz
      if (d < perto) { perto = d; quem = p }
    })
    m = quem ? global.somArmaMaterial(quem.getMainHandItem()) : false
    if (!m) return undefined
    if (SAR_FORCA[tipo] === undefined) return null
    bloco = String(quem.getUuid()) == String(Client.player.getUuid()) && S.alvo && !S.alvo.vivo && Date.now() < S.alvo.ate
    return global.somCliente('melee.' + m + (bloco ? '.hit_block' : '.hit_body'), 'PLAYERS', SAR_FORCA[tipo], sarTom(0.07), false, x, y, z)
  }

  // de quem é a arma que acabou de quebrar neste ponto: o jogador ali com a arma no fim. Escudo e armadura usam o mesmo som do jogo e não contam
  global.somArmaQuebrou = (x, y, z) => {
    var achou = false
    Client.level.players.forEach(p => {
      var dx = p.getX() - x, dy = p.getY() - y, dz = p.getZ() - z, s = p.getMainHandItem()
      if (dx * dx + dy * dy + dz * dz < 0.25 && !s.isEmpty() && s.getMaxDamage() > 0 && s.getMaxDamage() - s.getDamageValue() <= 4) achou = global.somArmaMaterial(s) || achou
    })
    return achou
  }
  ForgeEvents.onEvent('net.minecraftforge.client.event.sound.PlaySoundEvent', event => {
    var S = global.SONS_ARMA, n = String(event.getName()), s, m
    if (S.erros > 2) return
    if (S.mudo && n.endsWith('.hit') && n.indexOf('block.') == 0) { if (Date.now() < S.mudo) event.setSound(null); else S.mudo = 0; return }
    var golpe = n.indexOf('entity.player.attack.') == 0
    if (n != 'entity.item.break' && !golpe && !SAR_FORNO[n]) return
    try {
      s = event.getOriginalSound()
      if (golpe) {
        m = Client.level ? global.somArmaGolpe(n.substring(21), Number(s.getX()), Number(s.getY()), Number(s.getZ())) : undefined
        if (m !== undefined) event.setSound(m)
        return
      }
      if (SAR_FORNO[n]) { if (global.somFornoChia && global.somFornoChia(Number(s.getX()), Number(s.getY()), Number(s.getZ()))) event.setSound(null); return }
      m = Client.level ? global.somArmaQuebrou(Number(s.getX()), Number(s.getY()), Number(s.getZ())) : false
      if (m) event.setSound(global.somCliente('melee.' + m + '.break', 'PLAYERS', 1, sarTom(0.05), false, s.getX(), s.getY(), s.getZ()))
    } catch (e) { sarFalhou('cliente', e) }
  })

  // LesRaisins: golpe no ar, acerto, crítico e morte são exclusivos no código do mod, então nunca soam dois acertos juntos
  global.somArmaLR = id => {
    var S = global.SONS_ARMA, C = global.SONS_CLI, m = S.LR[id], d, t
    if (!m || C.semLR) return false
    if (!C.LR) C.LR = Java.loadClass('me.xjqsh.lrtactical.client.resource.LrClientAssetsManager').INSTANCE
    d = C.LR.getMeleeDisplay(new C.RL(id))
    if (!d) return false
    t = d.getSounds()
    if (t.containsKey('attack_left_hit') && String(t.get('attack_left_hit')) == 'apocalypse_sons:melee.' + m + '.hit_body') return true
    ;['attack_left', 'attack_right'].forEach(k => { t.put(k, new C.RL('apocalypse_sons', 'melee.' + m + '.swing')); t.put(k + '_hit', new C.RL('apocalypse_sons', 'melee.' + m + '.hit_body')) })
    ;['crit', 'kill'].forEach(k => t.put(k, new C.RL('apocalypse_sons', 'melee.' + m + '.hit_body')))
    return true
  }
  // F3+T recarrega o mod e apaga os sons: confere no clique, antes do golpe
  ForgeEvents.onEvent('net.minecraftforge.client.event.InputEvent$MouseButton$Pre', event => {
    if (event.getAction() != 1 || global.SONS_ARMA.erros > 2 || !Client.player) return
    try {
      var s = Client.player.getMainHandItem()
      if (sarLR(s) && s.getNbt()) global.somArmaLR(String(s.getNbt().getString('MeleeWeaponId')))
    } catch (e) { global.SONS_CLI.semLR = true; console.error('[Apocalypse] sons do LesRaisins: ' + e) }
  })

  // forno aberto por quem joga: a partir daí o script dos fornos sabe onde ele está
  ForgeEvents.onEvent('net.minecraftforge.event.entity.player.PlayerInteractEvent$RightClickBlock', event => {
    if (!event.getLevel().isClientSide() || !global.somFornoVe) return
    var b = event.getPos()
    global.somFornoVe(Number(b.getX()), Number(b.getY()), Number(b.getZ()))
  })
}
