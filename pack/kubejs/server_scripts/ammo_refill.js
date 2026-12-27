// Apocalypse Survival - Ammo Refill Card (upgrade do Wireless Terminal do AE2), 26.12.5.0.
// A cada 2 s, para cada jogador com um terminal sem fio com o card no inventário ou no slot Curio (Wireless Terminal,
// Wireless Crafting Terminal e, com o AE2WTLib, o Wireless Universal Terminal e os de padrões):
// rede ligada ao terminal → alcance pelo rangeCheck do AE2 (Wireless Booster, Infinity Booster e Dimension Card valem;
// nos terminais do AE2WTLib o Quantum Bridge Card também)
// → para cada Ammo Box escolhida abaixo do disparo, puxa da rede a munição do calibre até o alvo, respeitando a reserva.
// Energia: extração normal da rede + bateria do terminal (50 AE por recarga + 1 AE por bala).
// Sem munição: aviso na barra de ação (no máximo a cada 30 s) e, se ligado, pedido de autocraft (1 job por calibre,
// 1 box de quantidade, no máximo a cada 60 s).
// Configuração: NBT "AmmoRefill" do card (dentro da lista "upgrades" do terminal). Tela: baú do KubeJS com o fundo
// desenhado pelo título (fonte kubejs:ammo_refill); abre com Shift + clique direito no terminal ou clique direito com o card.
// Utilidades de munição (abrCalibre, abrCapacidade...): ammo_box_receita.js. Item e registro no AE2: startup_scripts/ammo_refill.js.
// Documentação: docs/AMMO_REFILL.md. Testes: test/server/kubejs/server_scripts/zz_teste_ammo_refill.js.

const AR_CARD = 'kubejs:ammo_refill_card'
const AR_TERMINAIS = ['ae2:wireless_terminal', 'ae2:wireless_crafting_terminal', 'ae2wtlib:wireless_universal_terminal',
  'ae2wtlib:wireless_pattern_access_terminal', 'ae2wtlib:wireless_pattern_encoding_terminal']
const AR_PERIODO = 40
const AR_AVISO_TICKS = 600
const AR_CRAFT_TICKS = 1200
const AR_AE_RECARGA = 50
const AR_DISPAROS = [10, 25, 50, 75]
const AR_ENCHER = [50, 75, 100]
const AR_RESERVAS = [0, 64, 256, 1024]
const AR_MODOS = ['Inventory + hotbar', 'Hotbar only', 'Only the caliber of the gun in hand']
const AR_MAX_CALIBRES = 6

const AR_WTMH = Java.loadClass('appeng.helpers.WirelessTerminalMenuHost')
const AR_ItemWT = Platform.isLoaded('ae2wtlib') ? Java.loadClass('de.mari_023.ae2wtlib.terminal.ItemWT') : null
const AR_CuriosApi = Platform.isLoaded('curios') ? Java.loadClass('top.theillusivec4.curios.api.CuriosApi') : null
const AR_AEItemKey = Java.loadClass('appeng.api.stacks.AEItemKey')
const AR_StorageHelper = Java.loadClass('appeng.api.storage.StorageHelper')
const AR_IActionSource = Java.loadClass('appeng.api.networking.security.IActionSource')
const AR_Actionable = Java.loadClass('appeng.api.config.Actionable')
const AR_CalcStrategy = Java.loadClass('appeng.api.networking.crafting.CalculationStrategy')
const AR_IGun = Java.loadClass('com.tacz.guns.api.item.IGun')
const AR_CompoundTag = Java.loadClass('net.minecraft.nbt.CompoundTag')
const AR_ListTag = Java.loadClass('net.minecraft.nbt.ListTag')
const AR_StringTag = Java.loadClass('net.minecraft.nbt.StringTag')
const AR_Component = Java.loadClass('net.minecraft.network.chat.Component')
const AR_Serializer = Java.loadClass('net.minecraft.network.chat.Component$Serializer')
const AR_SoundEvents = Java.loadClass('net.minecraft.sounds.SoundEvents')
const AR_SoundSource = Java.loadClass('net.minecraft.sounds.SoundSource')

// estado em memória (por jogador / calibre): último aviso, último pedido de craft, cálculos de craft pendentes
const AR_AVISOS = {}
const AR_PEDIDOS = {}
const AR_PENDENTES = []

// ---------------------------------------------------------------- configuração

function arPadrao() {
  return { on: true, modo: 0, disparo: 25, encher: 100, reserva: 256, calibres: [], aviso: true, craft: false }
}

function arLerCfg(tag) {
  let c = arPadrao()
  if (!tag) return c
  if (tag.contains('on')) c.on = tag.getBoolean('on')
  if (tag.contains('modo')) c.modo = Math.max(0, Math.min(2, Number(tag.getInt('modo'))))
  if (tag.contains('disparo') && AR_DISPAROS.indexOf(Number(tag.getInt('disparo'))) >= 0) c.disparo = Number(tag.getInt('disparo'))
  if (tag.contains('encher') && AR_ENCHER.indexOf(Number(tag.getInt('encher'))) >= 0) c.encher = Number(tag.getInt('encher'))
  if (tag.contains('reserva') && AR_RESERVAS.indexOf(Number(tag.getInt('reserva'))) >= 0) c.reserva = Number(tag.getInt('reserva'))
  if (tag.contains('aviso')) c.aviso = tag.getBoolean('aviso')
  if (tag.contains('craft')) c.craft = tag.getBoolean('craft')
  if (tag.contains('calibres')) {
    let l = tag.getList('calibres', 8)
    for (let i = 0; i < l.size() && c.calibres.length < AR_MAX_CALIBRES; i++) c.calibres.push(String(l.getString(i)))
  }
  return c
}

function arCfgTag(c) {
  let t = new AR_CompoundTag()
  t.putBoolean('on', c.on)
  t.putInt('modo', c.modo)
  t.putInt('disparo', c.disparo)
  t.putInt('encher', c.encher)
  t.putInt('reserva', c.reserva)
  t.putBoolean('aviso', c.aviso)
  t.putBoolean('craft', c.craft)
  let l = new AR_ListTag()
  c.calibres.forEach(k => l.add(AR_StringTag.valueOf(k)))
  t.put('calibres', l)
  return t
}

// ---------------------------------------------------------------- card dentro do terminal

function arEhTerminal(stack) {
  return !!stack && !stack.isEmpty() && AR_TERMINAIS.indexOf(String(stack.getId())) >= 0
}

// Entrada (CompoundTag) do card na lista "upgrades" do terminal, ou null.
function arEntradaCard(terminal) {
  if (!arEhTerminal(terminal)) return null
  let tag = terminal.getNbt()
  if (!tag || !tag.contains('upgrades', 9)) return null
  let l = tag.getList('upgrades', 10)
  for (let i = 0; i < l.size(); i++) {
    let e = l.getCompound(i)
    if (String(e.getString('id')) === AR_CARD) return e
  }
  return null
}

function arCfgDaEntrada(e) {
  return arLerCfg(e.contains('tag', 10) && e.getCompound('tag').contains('AmmoRefill', 10) ? e.getCompound('tag').getCompound('AmmoRefill') : null)
}

function arGravarNaEntrada(e, c) {
  if (!e.contains('tag', 10)) e.put('tag', new AR_CompoundTag())
  e.getCompound('tag').put('AmmoRefill', arCfgTag(c))
}

// Primeiro terminal com o card no inventário (0-35, depois a mão secundária, depois os slots do Curios):
// { slot, curio, stack, entrada, cfg } ou null. No Curios, slot = null e curio = índice no handler do Curios.
function arTerminalComCard(player) {
  let inv = player.getInventory()
  let slots = []
  for (let i = 0; i < 36; i++) slots.push(i)
  slots.push(40)
  for (let k = 0; k < slots.length; k++) {
    let s = inv.getItem(slots[k])
    let e = arEntradaCard(s)
    if (e) return { slot: slots[k], curio: -1, stack: s, entrada: e, cfg: arCfgDaEntrada(e) }
  }
  let curios = arCurios(player)
  for (let i = 0; i < curios.length; i++) {
    let e = arEntradaCard(curios[i])
    if (e) return { slot: null, curio: i, stack: curios[i], entrada: e, cfg: arCfgDaEntrada(e) }
  }
  return null
}

// Itens nos slots do Curios (o AE2WTLib marca os terminais sem fio com a tag curios:curio; o slot "curio" do jogador
// vem de kubejs/data/apocalypse/curios). Os ItemStack são os do próprio handler: mexer no NBT mexe no item.
function arCurios(player) {
  let out = []
  if (!AR_CuriosApi) return out
  try {
    let h = AR_CuriosApi.getCuriosInventory(player).resolve()
    if (!h.isPresent()) return out
    let inv = h.get().getEquippedCurios()
    for (let i = 0; i < inv.getSlots(); i++) {
      let s = inv.getStackInSlot(i)
      if (!s.isEmpty()) out.push(s)
    }
  } catch (e) {
    console.error('Ammo Refill: leitura do Curios falhou: ' + e)
  }
  return out
}

// ---------------------------------------------------------------- munição

function arCalibreDaArma(stack) {
  if (!stack || stack.isEmpty()) return ''
  let item = stack.getItem()
  if (!(item instanceof AR_IGun)) return ''
  try {
    let opt = ABR_TimelessAPI.getCommonGunIndex(item.getGunId(stack))
    return opt.isPresent() ? String(opt.get().getGunData().getAmmoId()) : ''
  } catch (e) {
    return ''
  }
}

// Calibre de bala, box ou arma ('' se não for nenhum).
function arCalibreDoItem(stack) {
  if (!stack || stack.isEmpty()) return ''
  let id = String(stack.getId())
  if (id === 'tacz:ammo' || id === 'tacz:ammo_box') return abrCalibre(stack)
  return arCalibreDaArma(stack)
}

function arNomeCalibre(calibre) {
  try {
    let opt = ABR_TimelessAPI.getCommonAmmoIndex(new ABR_RL(calibre))
    if (opt.isPresent()) return AR_Component.translatable(String(opt.get().getPojo().getName()))
  } catch (e) { }
  return Text.of(calibre.split(':')[1] || calibre)
}

function arBala(calibre, n) {
  return Item.of('tacz:ammo', n || 1, '{AmmoId:"' + calibre + '"}')
}

// Boxes que o card cuida e que precisam de recarga: [{ slot, stack, calibre, atual, alvo }].
function arBoxesElegiveis(player, cfg) {
  let inv = player.getInventory()
  let daArma = arCalibreDaArma(player.getMainHandItem())
  let slots = []
  let ate = cfg.modo === 1 ? 9 : 36
  for (let i = 0; i < ate; i++) slots.push(i)
  slots.push(40)
  let out = []
  slots.forEach(i => {
    let s = inv.getItem(i)
    if (s.isEmpty() || String(s.getId()) !== 'tacz:ammo_box' || abrBoxCriativa(s)) return
    let calibre = abrCalibre(s)
    if (!calibre) calibre = daArma // box vazia: calibre da arma na mão
    if (!calibre) return
    if (cfg.modo === 2 && calibre !== daArma) return
    if (cfg.calibres.length > 0 && cfg.calibres.indexOf(calibre) < 0) return
    let cap = abrCapacidade(s, calibre)
    if (cap <= 0) return
    let atual = abrCalibre(s) ? abrBalasNaBox(s) : 0
    if (atual * 100 >= cap * cfg.disparo) return
    let alvo = Math.floor(cap * cfg.encher / 100)
    if (alvo <= atual) return
    out.push({ slot: i, stack: s, calibre: calibre, atual: atual, alvo: alvo })
  })
  return out
}

// ---------------------------------------------------------------- rede

// { estado: 'ok' | 'semrede' | 'fora', grid, host }
function arRede(player, t) {
  let grid = t.stack.getItem().getLinkedGrid(t.stack, player.level, null)
  if (!grid) return { estado: 'semrede' }
  let host = new AR_WTMH(player, t.slot, t.stack, (p, s) => { })
  if (!host.rangeCheck() && !arQuantico(player, t.stack)) return { estado: 'fora', grid: grid }
  return { estado: 'ok', grid: grid, host: host }
}

// Terminal do AE2WTLib com Quantum Bridge Card ligado a uma Quantum Network Bridge: alcance infinito.
function arQuantico(player, stack) {
  if (!AR_ItemWT || !(stack.getItem() instanceof AR_ItemWT)) return false
  try {
    let qb = AR_ItemWT.getQuantumBridge(stack, player.level, null, null)
    return qb != null && qb.getActionableNode() != null && qb.getActionableNode().isPowered()
  } catch (e) {
    return false
  }
}

// Munição na rede por calibre: { calibre: [{ key, n }] } (todas as variantes de NBT de tacz:ammo com o AmmoId).
function arEstoque(grid, src) {
  let out = {}
  let inv = grid.getStorageService().getInventory()
  let it = grid.getStorageService().getCachedInventory().iterator()
  while (it.hasNext()) {
    let e = it.next()
    let key = e.getKey()
    if (!(key instanceof AR_AEItemKey) || String(key.getId()) !== 'tacz:ammo') continue
    let tag = key.getTag()
    if (!tag || !tag.contains('AmmoId')) continue
    let c = String(tag.getString('AmmoId'))
    // quantidade exata (o cache do AE2 só atualiza no tick seguinte)
    let n = Number(inv.extract(key, 2147483647, AR_Actionable.SIMULATE, src))
    if (n <= 0) continue
    if (!out[c]) out[c] = []
    out[c].push({ key: key, n: n })
  }
  return out
}

function arTotal(estoque, calibre) {
  return (estoque[calibre] || []).reduce((a, k) => a + k.n, 0)
}

// Extrai até n balas do calibre (maiores pilhas primeiro). Retorna o total extraído.
function arExtrair(grid, src, estoque, calibre, n) {
  let chaves = (estoque[calibre] || []).slice().sort((a, b) => b.n - a.n)
  let tirado = 0
  for (let i = 0; i < chaves.length && tirado < n; i++) {
    let k = chaves[i]
    let pedir = Math.min(k.n, n - tirado)
    if (pedir <= 0) continue
    let got = Number(AR_StorageHelper.poweredExtraction(grid.getEnergyService(), grid.getStorageService().getInventory(), k.key, pedir, src))
    k.n -= got
    tirado += got
  }
  return tirado
}

// ---------------------------------------------------------------- mensagens

function arMsg(player, comp, som) {
  player.displayClientMessage(comp, true)
  if (som) player.playNotifySound(som, AR_SoundSource.PLAYERS, 0.8, 1.0)
}

function arAvisar(player, comp) {
  let k = String(player.getUuid())
  let agora = Number(player.server.getTickCount())
  if (AR_AVISOS[k] !== undefined && agora - AR_AVISOS[k] < AR_AVISO_TICKS) return false
  AR_AVISOS[k] = agora
  arMsg(player, comp, AR_SoundEvents.DISPENSER_FAIL)
  return true
}

// ---------------------------------------------------------------- autocraft

function arPedirCraft(player, rede, calibre, n) {
  let cs = rede.grid.getCraftingService()
  let key = AR_AEItemKey.of(arBala(calibre).getItem(), arBala(calibre).getNbt())
  if (!cs.isCraftable(key) || cs.isRequesting(key)) return 'nao'
  let k = String(player.getUuid()) + '|' + calibre
  let agora = Number(player.server.getTickCount())
  if (AR_PEDIDOS[k] !== undefined && agora - AR_PEDIDOS[k] < AR_CRAFT_TICKS) return 'espera'
  AR_PEDIDOS[k] = agora
  let src = AR_IActionSource.ofPlayer(player, rede.host)
  let req = { getActionSource: () => src, getGridNode: () => rede.host.getActionableNode() }
  let fut = cs.beginCraftingCalculation(player.level, req, key, n, AR_CalcStrategy.CRAFT_LESS)
  AR_PENDENTES.push({ fut: fut, cs: cs, src: src, uuid: player.getUuid(), calibre: calibre, n: n, desde: agora })
  return 'pedido'
}

// Chamado a cada tick: envia os jobs cujos cálculos terminaram.
function arPedidosPendentes(server) {
  for (let i = AR_PENDENTES.length - 1; i >= 0; i--) {
    let p = AR_PENDENTES[i]
    let agora = Number(server.getTickCount())
    if (!p.fut.isDone()) {
      if (agora - p.desde > AR_CRAFT_TICKS) { p.fut.cancel(true); AR_PENDENTES.splice(i, 1) }
      continue
    }
    AR_PENDENTES.splice(i, 1)
    let player = server.getPlayerList().getPlayer(p.uuid)
    try {
      let plano = p.fut.get()
      let nome = arNomeCalibre(p.calibre)
      if (plano.simulation()) {
        if (player) arMsg(player, Text.of(Text.translate('apocalypse.recarga.ammo_refill_missing_materials_to_craft')).append(nome).red(), null)
        continue
      }
      let r = p.cs.submitJob(plano, null, null, false, p.src)
      if (player) {
        if (r.successful()) arMsg(player, Text.of(Text.translate('apocalypse.recarga.ammo_refill_autocrafting_of', global.TR(p.n))).append(nome).append(Text.translate('apocalypse.recarga.requested_from_the_me_network')).aqua(), null)
        else arMsg(player, Text.of(Text.translate('apocalypse.recarga.ammo_refill_autocrafting_refused', global.TR(r.errorCode()))).red(), null)
      }
    } catch (e) {
      console.error('Ammo Refill: autocraft: ' + e)
    }
  }
}

// ---------------------------------------------------------------- ciclo

// Um ciclo do card para o jogador. Retorna { estado, recargas: [{ calibre, n, slot }], faltou: [calibre], craft: [calibre] }.
// estado: 'semcard' | 'desligado' | 'nada' | 'semrede' | 'fora' | 'semenergia' | 'ok'
function arCiclo(player) {
  let r = { estado: 'semcard', recargas: [], faltou: [], craft: [] }
  let t = arTerminalComCard(player)
  if (!t) return r
  let cfg = t.cfg
  if (!cfg.on) { r.estado = 'desligado'; return r }
  let boxes = arBoxesElegiveis(player, cfg)
  if (boxes.length === 0) { r.estado = 'nada'; return r }
  let rede = arRede(player, t)
  if (rede.estado !== 'ok') { r.estado = rede.estado; return r }
  let term = t.stack.getItem()
  let bateria = Number(term.getAECurrentPower(t.stack))
  if (bateria < AR_AE_RECARGA + 1) {
    r.estado = 'semenergia'
    if (cfg.aviso) arAvisar(player, Text.of(Text.translate('apocalypse.recarga.ammo_refill_the_terminal_is_out')).red())
    return r
  }
  r.estado = 'ok'
  let src = AR_IActionSource.ofPlayer(player, rede.host)
  let estoque = arEstoque(rede.grid, src)
  let somas = {}
  let faltas = {}
  boxes.forEach(b => {
    let livre = arTotal(estoque, b.calibre) - cfg.reserva
    let pedir = Math.min(b.alvo - b.atual, livre, Math.floor(bateria - AR_AE_RECARGA))
    let got = pedir > 0 ? arExtrair(rede.grid, src, estoque, b.calibre, pedir) : 0
    if (got > 0) {
      let tag = b.stack.getOrCreateTag()
      tag.putString('AmmoId', b.calibre)
      tag.putInt('AmmoCount', b.atual + got)
      term.usePower(player, AR_AE_RECARGA + got, t.stack)
      bateria -= AR_AE_RECARGA + got
      somas[b.calibre] = (somas[b.calibre] || 0) + got
      r.recargas.push({ calibre: b.calibre, n: got, slot: b.slot })
    } else if (livre <= 0 && !faltas[b.calibre]) {
      faltas[b.calibre] = b.alvo - b.atual
      r.faltou.push(b.calibre)
    }
  })
  let cals = Object.keys(somas)
  if (cals.length > 0) {
    let msg = Text.of(Text.translate('apocalypse.recarga.ammo_refill')).green()
    cals.forEach((c, i) => {
      if (i > 0) msg.append(Text.of(i === cals.length - 1 ? Text.translate('apocalypse.recarga.and') : ', ').green())
      msg.append(Text.of('+' + somas[c] + ' ').green()).append(arNomeCalibre(c))
    })
    msg.append(Text.of(Text.translate('apocalypse.recarga.me_network')).gray())
    arMsg(player, msg, AR_SoundEvents.BUNDLE_INSERT)
  }
  if (r.faltou.length > 0) {
    if (cfg.craft) r.faltou.forEach(c => { if (arPedirCraft(player, rede, c, faltas[c]) === 'pedido') r.craft.push(c) })
    if (cfg.aviso && cals.length === 0) {
      let msg = Text.of(Text.translate('apocalypse.recarga.ammo_refill_no')).red()
      r.faltou.forEach((c, i) => {
        if (i > 0) msg.append(Text.of(', ').red())
        msg.append(arNomeCalibre(c))
      })
      msg.append(Text.of((r.craft.length > 0 ? Text.translate('apocalypse.recarga.in_the_me_network_autocrafting_requested') : Text.translate('apocalypse.recarga.in_the_me_network'))).red())
      arAvisar(player, msg)
    }
  }
  return r
}

ServerEvents.tick(event => {
  let server = event.server
  if (AR_PENDENTES.length > 0) arPedidosPendentes(server)
  if (Number(server.getTickCount()) % AR_PERIODO !== 0) return
  server.getPlayerList().getPlayers().forEach(p => {
    if (!p.isAlive() || p.isSpectator()) return
    try {
      arCiclo(p)
    } catch (e) {
      console.error('Ammo Refill: ciclo de ' + p.getGameProfile().getName() + ': ' + e)
    }
  })
})

// ---------------------------------------------------------------- tela de configuração

// Título = fundo da tela (HUD escura): glifo da fonte kubejs:ammo_refill, um por estado da rede (o selo do estado faz
// parte do fundo);  volta 8 px. Mesmo título = a tela só atualiza; outro estado = a tela reabre.
// Fundo e itens: scripts/gen_ammo_refill_art.py (layout igual ao de arTela).
const AR_GLIFOS = { ok: '\uE000', fora: '\uE002', sem: '\uE003', mao: '\uE004' }
function arTitulo(estado) {
  return Text.of('\uE001' + AR_GLIFOS[estado || 'ok']).font('kubejs:ammo_refill').white()
}

// O que a tela edita: { stack, cfg, gravar(cfg), terminal, slot } ou null se o item sumiu.
function arAlvo(player, ctx) {
  if (ctx.tipo === 'terminal') {
    let s = player.getInventory().getItem(ctx.slot)
    let e = arEntradaCard(s)
    if (!e) return null
    return { stack: s, cfg: arCfgDaEntrada(e), gravar: c => arGravarNaEntrada(arEntradaCard(s), c), terminal: true, slot: ctx.slot }
  }
  let s = player.getItemInHand(ctx.mao)
  if (s.isEmpty() || String(s.getId()) !== AR_CARD) return null
  let cfgTag = s.getNbt() && s.getNbt().contains('AmmoRefill', 10) ? s.getNbt().getCompound('AmmoRefill') : null
  return { stack: s, cfg: arLerCfg(cfgTag), gravar: c => s.getOrCreateTag().put('AmmoRefill', arCfgTag(c)), terminal: false }
}

const AR_CORES = { white: 'white', green: 'green', gray: 'gray', red: 'red', yellow: 'yellow', dark_gray: 'darkGray', blue: 'blue', aqua: 'aqua', gold: 'gold' }
function arTxt(s, cor) {
  return Text.of(global.TR(s))[AR_CORES[cor || 'white']]().italic(false)
}

function arItemUi(item, nome, lore) {
  let s = (typeof item === 'string' ? Item.of(item) : item.copy())
  s.setHoverName(nome)
  if (lore && lore.length > 0) {
    let l = new AR_ListTag()
    lore.forEach(c => l.add(AR_StringTag.valueOf(AR_Serializer.toJson(c))))
    s.getOrCreateTagElement('display').put('Lore', l)
  }
  return s
}

function arContarBoxes(player, calibre) {
  let n = 0
  let inv = player.getInventory()
  for (let i = 0; i < 36; i++) {
    let s = inv.getItem(i)
    if (!s.isEmpty() && String(s.getId()) === 'tacz:ammo_box' && abrCalibre(s) === calibre) n++
  }
  return n
}

// Devolve ao inventário os itens que o openChestGUI do KubeJS tira (ele só devolve um tick depois de fechar a tela,
// e um crash com a tela aberta perderia tudo). A parte de baixo da tela é só uma cópia, para escolher calibres.
function arDevolverInventario(player) {
  let mapa = player.server.restoreInventories().remove(player.getUuid())
  if (!mapa) return
  let items = player.getInventory().items
  let it = mapa.entrySet().iterator()
  while (it.hasNext()) {
    let e = it.next()
    items.set(Number(e.getKey()), e.getValue())
  }
  player.inventoryMenu.sendAllDataToRemote()
}

// Layout (slot (c, r) da parte de cima):
//   r0: c0 liga/desliga, c1 aviso, c2 autocraft (botões do AE2); c3..c8 selo do estado da rede (no fundo)
//   r1: Boxes (c3 tudo, c4 hotbar, c5 arma)    r2: Recarga (c3..c6)    r3: Encher (c3..c5)    r4: Reserva (c3..c6)
//   r5: calibres (c3..c8)    embaixo: cópia do inventário (clique numa bala, box ou arma = pôr o calibre na lista)
const AR_TELA_MODOS = ['tudo', 'hotbar', 'arma']
const AR_TELA_BARRAS = [
  { r: 2, lista: AR_DISPAROS, campo: 'disparo', p: 't', nome: v => 'Refill below ' + v + '%',
    desc: ['The box is refilled when it drops below', 'this percentage of its capacity', '(so it does not pull ammo on every shot).'] },
  { r: 3, lista: AR_ENCHER, campo: 'encher', p: 'f', nome: v => 'Fill up to ' + v + '%',
    desc: ['How much to fill the box (iron 3, gold 6', 'and diamond 9 stacks of the caliber).'] },
  { r: 4, lista: AR_RESERVAS, campo: 'reserva', p: 'r', nome: v => 'Reserve: ' + v + ' rounds in the network',
    desc: ['The card never leaves the network with less than', 'this of each caliber (so there is some left for', 'towers and other players).'] }
]

function arTela(player, ctx) {
  let alvo = arAlvo(player, ctx)
  if (!alvo) {
    if (player.containerMenu !== player.inventoryMenu) player.closeMenu()
    return
  }
  let cfg = alvo.cfg
  let rede = null
  let estoque = null
  if (alvo.terminal) {
    let t = { slot: alvo.slot, stack: alvo.stack }
    rede = arRede(player, t)
    if (rede.estado === 'ok') estoque = arEstoque(rede.grid, AR_IActionSource.ofPlayer(player, rede.host))
  }
  let estado = !alvo.terminal ? 'mao' : rede.estado === 'semrede' ? 'sem' : rede.estado === 'fora' ? 'fora' : 'ok'
  const mudar = fn => e => {
    let c = arAlvo(player, ctx)
    if (!c) { player.closeMenu(); return }
    fn(c.cfg, e)
    c.gravar(c.cfg)
    arTela(player, ctx)
  }

  player.openChestGUI(arTitulo(estado), 6, gui => {
    gui.playerSlots = false
    const por = (x, y, stack, clique) => gui.slot(x, y, s => {
      s.item = stack
      if (clique) s.setLeftClicked(clique)
    })
    const ui = id => 'kubejs:ar_' + id

    // r0: botões do AE2 (liga/desliga, aviso, autocraft)
    por(0, 0, arItemUi(ui(cfg.on ? 'power_on' : 'power_off'), arTxt(cfg.on ? 'On' : 'Off', cfg.on ? 'green' : 'red'), [
      arTxt('Refills the Ammo Boxes in your inventory', 'gray'), arTxt('with ammo from the ME network.', 'gray'),
      arTxt('Click: ' + (cfg.on ? 'turn off' : 'turn on'), 'dark_gray')]), mudar(c => { c.on = !c.on }))
    por(1, 0, arItemUi(ui(cfg.aviso ? 'aviso_on' : 'aviso_off'), arTxt('No ammo warning: ' + (cfg.aviso ? 'on' : 'off'), cfg.aviso ? 'yellow' : 'gray'), [
      arTxt('No ammo in the network: a warning on the action bar,', 'gray'), arTxt('with a sound, at most every 30 s.', 'gray'),
      arTxt('Click: ' + (cfg.aviso ? 'turn off' : 'turn on'), 'dark_gray')]), mudar(c => { c.aviso = !c.aviso }))
    por(2, 0, arItemUi(ui(cfg.craft ? 'craft_on' : 'craft_off'), arTxt('Autocrafting: ' + (cfg.craft ? 'on' : 'off'), cfg.craft ? 'aqua' : 'gray'), [
      arTxt('No ammo in the network: requests the craft if there is a pattern', 'gray'), arTxt('(enough for 1 box, at most every 60 s per caliber).', 'gray'),
      arTxt('Click: ' + (cfg.craft ? 'turn off' : 'turn on'), 'dark_gray')]), mudar(c => { c.craft = !c.craft }))

    // r0, c3..c8: selo do estado da rede (desenhado no fundo; aqui só o tooltip)
    let st = estado === 'mao' ? ['Card not in a terminal', 'red', ['Put the card in an upgrade slot of the', 'Wireless Terminal (or Wireless Crafting Terminal).']] :
      estado === 'sem' ? ['No network', 'red', ['The terminal is not linked to a Wireless Access Point,', 'or the network is off.']] :
      estado === 'fora' ? ['Out of range', 'gold', ['Get closer to the Wireless Access Point', '(Wireless Booster, Infinity Booster Card).']] :
      ['Network OK', 'green', ['Terminal battery: ' + Math.floor(Number(alvo.stack.getItem().getAECurrentPower(alvo.stack))) + ' AE']]
    let selo = arItemUi(ui('vazio'), arTxt(st[0], st[1]), st[2].map(l => arTxt(l, 'gray')))
    for (let c = 3; c < 9; c++) por(c, 0, selo, null)

    // r1: Boxes (controle segmentado)
    AR_TELA_MODOS.forEach((m, k) => {
      let sel = cfg.modo === k
      por(3 + k, 1, arItemUi(ui(sel ? 'modo_' + m : 'vazio'), arTxt('Boxes: ' + AR_MODOS[k], sel ? 'yellow' : 'white'), [
        arTxt('Which Ammo Boxes the card refills.', 'gray'), arTxt('An empty box takes the caliber of the gun in your hand.', 'gray'),
        arTxt(sel ? 'Selected' : 'Click: select', 'dark_gray')]), sel ? null : mudar(c => { c.modo = k }))
    })

    // r2..r4: barras com as paradas (nível em amarelo até a escolhida)
    AR_TELA_BARRAS.forEach(b => {
      let iSel = b.lista.indexOf(cfg[b.campo])
      b.lista.forEach((v, k) => {
        let sel = k === iSel
        let id = sel ? 'sel_' + b.p + v : k < iSel ? 'nivel' : 'vazio'
        por(3 + k, b.r, arItemUi(ui(id), arTxt(b.nome(v), sel ? 'yellow' : 'white'),
          b.desc.map(l => arTxt(l, 'gray')).concat([arTxt(sel ? 'Selected' : 'Click: select', 'dark_gray')])),
          sel ? null : mudar(c => { c[b.campo] = v }))
      })
    })

    // r5: calibres permitidos (vazio = todos)
    for (let k = 0; k < AR_MAX_CALIBRES; k++) {
      let c = cfg.calibres[k]
      if (c) {
        let lore = [arTxt(arContarBoxes(player, c) + ' box(es) in your inventory', 'gray')]
        if (estoque) lore.push(arTxt('In the ME network: ' + arTotal(estoque, c), 'gray'))
        lore.push(arTxt('Click: remove from the list', 'blue'))
        por(3 + k, 5, arItemUi(arBala(c), Text.of('').append(arNomeCalibre(c)), lore),
          mudar((cf) => { cf.calibres = cf.calibres.filter(x => x !== c) }))
      } else {
        por(3 + k, 5, arItemUi(ui('livre'), arTxt('Free slot', 'gray'), [
          arTxt(cfg.calibres.length === 0 ? 'Empty list: the card handles every caliber.' : 'Only the calibers on the list are refilled.', 'gray'),
          arTxt('To add one: click a round, box or gun', 'blue'), arTxt('in the inventory below.', 'blue')]), null)
      }
    }

    // Cópia do inventário: clique numa bala, box ou arma = pôr o calibre na lista
    let inv = player.getInventory()
    for (let i = 0; i < 36; i++) {
      let x = i % 9
      let y = i < 9 ? 9 : 6 + Math.floor((i - 9) / 9)
      let s = inv.getItem(i)
      if (s.isEmpty()) continue
      let c = arCalibreDoItem(s)
      por(x, y, s.copy(), c ? mudar(cf => {
        if (cf.calibres.indexOf(c) >= 0) return
        if (cf.calibres.length >= AR_MAX_CALIBRES) { arMsg(player, arTxt('Ammo Refill: the list already has ' + AR_MAX_CALIBRES + ' calibers', 'red'), null); return }
        cf.calibres.push(c)
      }) : null)
    }
  })
  arDevolverInventario(player)
}

ItemEvents.rightClicked(event => {
  let player = event.player
  let stack = event.item
  let id = String(stack.getId())
  if (id === AR_CARD) {
    arTela(player, { tipo: 'mao', mao: event.hand })
    event.cancel()
  } else if (AR_TERMINAIS.indexOf(id) >= 0 && player.isShiftKeyDown() && arEntradaCard(stack)) {
    let slot = String(event.hand) === 'MAIN_HAND' ? player.getInventory().selected : 40
    arTela(player, { tipo: 'terminal', slot: slot })
    event.cancel()
  }
})

// ---------------------------------------------------------------- receita (capítulo 8, depois de "Sem fio")
ServerEvents.recipes(event => {
  event.shaped(AR_CARD, [
    ' R ',
    'PAE',
    ' S '
  ], {
    R: 'ae2:wireless_receiver',
    P: 'ae2:calculation_processor',
    A: 'ae2:advanced_card',
    E: 'ae2:engineering_processor',
    S: 'tacz:ammo_storage'
  }).id('kubejs:ammo_refill_card')
})
