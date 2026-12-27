// Apocalypse Survival - Classes do jogador (26.12.7.0): compra de pontos e depósito da tela de atributos (servidor).
//
// O preço é pago por um depósito que o jogador enche aos poucos: XP em pontos inteiros e até três itens. O depósito
// fica em player.persistentData.apoc_classes (dep_xp, dep_itens), salvo junto com o inventário e o XP do jogador: se o
// jogo cair, os dois voltam do mesmo momento e o depósito é devolvido no próximo login.
// Regra única da devolução (clsDevolve): zera o depósito primeiro e devolve depois, então chamar duas vezes não duplica.
// Chamam: fechar a tela, trocar de tela ou de dimensão, morrer (antes da conta da perda), sair, parar o servidor, entrar.
//
// XP: tudo em pontos (nível e fração viram pontos), sem taxa. A devolução grava nível e fração direto, sem passar pelo
// evento de ganho de XP, então o bônus do Scavenger e o do Apothic Attributes não contam. Clique = 1 nível: o primeiro
// completa ou zera a fração do nível atual e os seguintes são níveis inteiros. A ideia do depósito vem do Experience
// Holder do Just Dire Things (MIT); o código é próprio e não tem a taxa de 1 nível dele.
// Dentro de funções é var (Rhino).

const CLS_ITENS = 3

// ---------- conta do XP ----------
function clsXpDoNivel(n) { return n >= 30 ? 112 + (n - 30) * 9 : n >= 15 ? 37 + (n - 15) * 5 : 7 + n * 2 }

// pontos para chegar ao nível n com a barra vazia (fórmula do vanilla)
function clsXpAte(n) {
  if (n <= 16) return n * n + 6 * n
  if (n <= 31) return (5 * n * n - 81 * n + 720) / 2
  return (9 * n * n - 325 * n + 4440) / 2
}

function clsNivelDe(pontos) {
  var a = 0, b = 21863   // último nível cuja soma cabe num inteiro
  while (a < b) {
    var m = Math.floor((a + b + 1) / 2)
    if (clsXpAte(m) <= pontos) a = m
    else b = m - 1
  }
  return a
}

function clsXp(player) {
  var n = Number(player.experienceLevel)
  return clsXpAte(n) + Math.round(Number(player.experienceProgress) * clsXpDoNivel(n))
}

function clsPoeXp(player, pontos) {
  var antes = clsXp(player)
  var n = clsNivelDe(pontos)
  player.setExperienceLevels(n)   // também força o reenvio ao cliente
  player.experienceProgress = (pontos - clsXpAte(n)) / clsXpDoNivel(n)
  player.totalExperience = Math.max(0, Number(player.totalExperience) + pontos - antes)
}

// quantos pontos saem ao guardar `niveis` níveis (0 = tudo), partindo de `pontos`
function clsSaem(pontos, niveis) {
  if (niveis == 0) return pontos
  var n = clsNivelDe(pontos)
  var alvo = pontos > clsXpAte(n) ? n - niveis + 1 : n - niveis
  return pontos - clsXpAte(Math.max(0, alvo))
}

// quantos pontos entram ao retirar `niveis` níveis
function clsEntram(pontos, niveis) { return clsXpAte(clsNivelDe(pontos) + niveis) - pontos }

// ---------- depósito ----------
function clsPreco(player) {
  var n = clsComprados(player)
  return n >= global.CLASSES.maxCompras ? null : global.CLASSES.preco(n + 1)
}

function clsDepXp(player) { return Number(clsDados(player).getInt('dep_xp')) }

function clsGuardaItens(player, caixa) {
  var m = global.clsMem(player)
  if (m == null || !m.dep || m.dep.caixa !== caixa) return
  clsDados(player).put('dep_itens', caixa.serializeNBT())
}

function clsMoveXp(player, pontos) {   // positivo: do jogador para o depósito
  if (pontos == 0) return
  clsDados(player).putInt('dep_xp', clsDepXp(player) + pontos)
  clsPoeXp(player, clsXp(player) - pontos)
}

function clsGuardaXp(player, niveis) {
  var p = clsPreco(player)
  if (p == null) return
  clsMoveXp(player, Math.max(0, Math.min(clsSaem(clsXp(player), niveis), p.xp - clsDepXp(player))))
}

function clsRetiraXp(player, niveis) {
  var tem = clsDepXp(player)
  clsMoveXp(player, -(niveis == 0 ? tem : Math.min(tem, clsEntram(clsXp(player), niveis))))
}

// completa o que falta com o XP e com os itens comuns (sem NBT) do inventário
function clsPreenche(player, caixa) {
  var p = clsPreco(player)
  if (p == null) return
  clsGuardaXp(player, 0)
  var inv = player.getInventory()
  for (var i = 0; i < CLS_ITENS; i++) {
    for (var k = 0; k < 36; k++) {
      var s = inv.getItem(k)
      if (s.isEmpty() || s.nbt != null || String(s.getId()) != global.CLASSES.PRECO_ITENS[i][0]) continue
      var tem = caixa.getStackInSlot(i)
      if (!tem.isEmpty() && tem.nbt != null) break
      var quer = p.itens[i] - Number(tem.getCount())
      if (quer <= 0) break
      var leva = Math.min(quer, Number(s.getCount()))
      caixa.setStackInSlot(i, Item.of(global.CLASSES.PRECO_ITENS[i][0], Number(tem.getCount()) + leva))
      s.shrink(leva)
    }
  }
  inv.setChanged()
  clsGuardaItens(player, caixa)
}

function clsCompleto(player, caixa) {
  var p = clsPreco(player)
  if (p == null || clsDepXp(player) != p.xp) return false
  for (var i = 0; i < CLS_ITENS; i++) {
    var s = caixa.getStackInSlot(i)
    if ((s.isEmpty() ? 0 : Number(s.getCount())) != p.itens[i]) return false
    if (p.itens[i] > 0 && String(s.getId()) != global.CLASSES.PRECO_ITENS[i][0]) return false
  }
  return true
}

function clsCompra(player, caixa) {
  if (!clsCompleto(player, caixa)) return false
  var d = clsDados(player)
  var n = clsComprados(player) + 1
  d.putInt('dep_xp', 0)
  d.remove('dep_itens')
  for (var i = 0; i < CLS_ITENS; i++) caixa.setStackInSlot(i, Item.empty)
  d.putInt('comprados', n)
  player.playSound('minecraft:entity.player.levelup', 0.6, 1.2)
  console.info('[Classes] ' + player.getUsername() + ' comprou o ponto ' + n)
  return true
}

// devolve tudo o que está no depósito. Zera antes de devolver. true se havia algo
function clsDevolve(player) {
  var m = global.clsMem(player)
  var d = clsDados(player)
  var xp = Number(d.getInt('dep_xp'))
  var itens = d.contains('dep_itens') ? d.getCompound('dep_itens').copy() : null
  d.putInt('dep_xp', 0)
  d.remove('dep_itens')
  if (m != null && m.dep) {
    var aberta = m.dep.caixa
    itens = aberta.serializeNBT()   // com a tela aberta, vale o que está nos espaços
    m.dep = null
    for (var i = 0; i < CLS_ITENS; i++) aberta.setStackInSlot(i, Item.empty)
  }
  var algo = xp > 0
  if (xp > 0) clsPoeXp(player, clsXp(player) + xp)
  if (itens != null) {
    var caixa = new (Java.loadClass('com.lowdragmc.lowdraglib.misc.ItemStackTransfer'))(CLS_ITENS)
    caixa.deserializeNBT(itens)
    for (var j = 0; j < CLS_ITENS; j++) {
      var s = caixa.getStackInSlot(j)
      if (s.isEmpty()) continue
      algo = true
      player.getInventory().add(s)
      if (!s.isEmpty()) player.block.popItem(s)
    }
  }
  return algo
}

// ---------- ligação com a tela (startup_scripts/classes_tela.js) ----------
global.clsSv = {
  limite: (player, i) => {
    var m = global.clsMem(player)
    return m == null || !m.dep ? 0 : global.clsLimite(clsComprados(player), i)
  },
  abre: (player, caixa) => {
    clsDevolve(player)
    clsMemDe(player).dep = { caixa: caixa, menu: null, dim: String(player.level.getDimension()), visto: '' }
  },
  guarda: (player, caixa) => clsGuardaItens(player, caixa),
  botao: (player, caixa, id, shift, ctrl) => {
    try {
      var m = global.clsMem(player)
      if (m == null || !m.dep || m.dep.caixa !== caixa || !player.isAlive()) return
      var niveis = ctrl ? 0 : shift ? 10 : 1
      if (id == 'dep') clsGuardaXp(player, niveis)
      else if (id == 'tir') clsRetiraXp(player, niveis)
      else if (id == 'enc') clsPreenche(player, caixa)
      else if (id == 'comprar') clsCompra(player, caixa)
    } catch (e) { clsErro('botão ' + id, e) }
  }
}

function clsManda(player, m) {
  var n = []
  for (var i = 0; i < CLS_ITENS; i++) {
    var s = m.dep.caixa.getStackInSlot(i)
    n.push(s.isEmpty() ? 0 : Number(s.getCount()))
  }
  var chave = [clsDepXp(player), clsXp(player), clsComprados(player), clsExtras(player).join(','), n.join(',')].join('|')
  if (m.dep.visto == chave) return
  m.dep.visto = chave
  clsEnvia(player, 'estado', { dep_xp: clsDepXp(player), xp: clsXp(player), nivel: Number(player.experienceLevel), n0: n[0], n1: n[1], n2: n[2] })
}

function clsAbreAtributos(player) {
  if (clsClasse(player) == '' || !player.isAlive() || player.isSpectator()) return
  clsEnvia(player, 'estado')   // antes da tela: o cliente usa os pontos comprados para montar os espaços
  var P = Java.loadClass('net.minecraft.core.BlockPos')
  // posição fora do mundo: sempre ar, então a tela nunca é fechada por causa de um bloco
  if (!BlockUIFactory.INSTANCE.openUI(player, new P(0, 2000, 0), global.CLASSES_GUI.UI)) return
  var m = global.clsMem(player)
  if (m == null || !m.dep) return
  m.dep.menu = player.containerMenu
  clsManda(player, m)
}

LDLibUI.block(global.CLASSES_GUI.UI, event => {
  var root = null
  try { root = global.clsMonta(event.getPlayer()) } catch (e) { clsErro('montagem da tela', e) }
  if (root != null) event.success(root)
})

// chamado a cada tick (classes.js) enquanto há depósito aberto
function clsVigia(player, m) {
  if (m.dep.menu == null) return
  if (player.containerMenu !== m.dep.menu) { clsDevolve(player); return }
  if (String(player.level.getDimension()) != m.dep.dim) { player.closeMenu(); clsDevolve(player); return }
  clsManda(player, m)
}

PlayerEvents.inventoryClosed(event => {
  try {
    var player = event.player
    if (player.level.isClientSide()) return
    var m = global.clsMem(player)
    if (m != null && m.dep && m.dep.menu === event.getInventoryContainer()) clsDevolve(player)
  } catch (e) { clsErro('fechar a tela', e) }
})

// LivingDeathEvent: antes de o jogo tirar o XP e soltar o inventário
EntityEvents.death('minecraft:player', event => {
  if (event.entity.level.isClientSide()) return
  try { clsDevolve(event.entity) } catch (e) { clsErro('devolução na morte', e) }
})

PlayerEvents.loggedOut(event => { try { clsDevolve(event.player) } catch (e) { clsErro('devolução na saída', e) } })
PlayerEvents.loggedIn(event => {
  try {
    if (clsDevolve(event.player)) event.player.tell(Text.of(Text.translate('apocalypse.clases.your_attribute_deposit_was_returned')))
  } catch (e) { clsErro('devolução na entrada', e) }
})
ServerEvents.unloaded(event => {
  event.server.players.forEach(p => { try { clsDevolve(p) } catch (e) { clsErro('devolução ao parar', e) } })
})
