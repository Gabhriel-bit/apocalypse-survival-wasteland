// Apocalypse Survival - Classes do jogador (26.12.7.0): dados, bônus, itens iniciais e validação no servidor.
// Definições, textos e o desenho dos dados salvos: startup_scripts/classes.js. Guia: docs/CLASSES.md.
//
// Os modificadores de atributo têm UUID fixo por linha e são conferidos no login, no respawn, na escolha e a cada
// CLS_CICLO ticks: aplicar de novo nunca soma. São transitórios (não ficam no arquivo do jogador), menos a vida
// máxima, que precisa existir antes de o jogo ler a vida salva (senão quem tem 24 de vida voltaria com 20).
// O cliente nunca decide nada: ele pede (canal apoc_classes) e aqui se confere classe, extras, pontos, item e espera.
// Dentro de funções é var (Rhino).

const CLS_PD = 'apoc_classes'
const CLS_CICLO = 40
const CLS_UUID = 'c1a55e00-0000-4000-8000-0000000000'
const CLS_VIDA = 'minecraft:generic.max_health'
const CLS = { erros: {}, attr: {}, uuid: {}, J: null, bau: {}, tiros: {}, tiroTick: -1 }
const CLS_CHEFES = { 'rottencreatures:immortal': true, 'rottencreatures:dead_beard': true, 'mutantmonsters:mutant_zombie': true,
  'mutantmonsters:mutant_zombie_villager': true, 'mutantszombies:mutant_brute': true }

function clsErro(onde, e) {
  if (CLS.erros[onde]) return
  CLS.erros[onde] = true
  console.error('Classes: ' + onde + ': ' + e)
}

function clsJ() {
  if (CLS.J == null) {
    CLS.J = {
      Forge: Java.loadClass('net.minecraftforge.registries.ForgeRegistries'),
      RL: Java.loadClass('net.minecraft.resources.ResourceLocation'),
      UUID: Java.loadClass('java.util.UUID'),
      Mod: Java.loadClass('net.minecraft.world.entity.ai.attributes.AttributeModifier'),
      Op: Java.loadClass('net.minecraft.world.entity.ai.attributes.AttributeModifier$Operation'),
      Sede: Java.loadClass('sfiomn.legendarysurvivaloverhaul.util.CapabilityUtil'),
      Lootr: Java.loadClass('noobanidus.mods.lootr.data.DataStorage'),
      LootrBloco: Java.loadClass('noobanidus.mods.lootr.api.blockentity.ILootBlockEntity'),
      LootParams: Java.loadClass('net.minecraft.world.level.storage.loot.LootParams$Builder'),
      Params: Java.loadClass('net.minecraft.world.level.storage.loot.parameters.LootContextParams'),
      ParamSets: Java.loadClass('net.minecraft.world.level.storage.loot.parameters.LootContextParamSets'),
      Vec3: Java.loadClass('net.minecraft.world.phys.Vec3'),
      Ruido: Java.loadClass('com.kasper.mobsenses.MobSenses'),
      Ouvido: Java.loadClass('com.kasper.mobsenses.b.forge_1_20_1.server.ServerHearing'),
      Gasta: ['net.minecraft.world.item.TieredItem', 'net.minecraft.world.item.ArmorItem', 'net.minecraft.world.item.ProjectileWeaponItem',
        'net.minecraft.world.item.ShieldItem', 'net.minecraft.world.item.ShearsItem', 'net.minecraft.world.item.TridentItem',
        'net.minecraft.world.item.FishingRodItem', 'net.minecraft.world.item.FlintAndSteelItem'].map(c => Java.loadClass(c))
    }
  }
  return CLS.J
}

// ---------- dados ----------
function clsDados(player) {
  var pd = player.persistentData
  if (!pd.contains(CLS_PD)) pd.put(CLS_PD, NBT.compoundTag())
  return pd.getCompound(CLS_PD)
}

function clsLista(texto) {
  return String(texto).split(',').filter(x => x != '' && global.CLASSES.extra(x) != null)
}

function clsExtras(player) { return clsLista(clsDados(player).getString('extras')) }
function clsClasse(player) { return String(clsDados(player).getString('classe')) }
function clsComprados(player) { return Number(clsDados(player).getInt('comprados')) }
function clsTotal(player) { return global.CLASSES.PONTOS + clsComprados(player) }
function clsLivres(player) { return clsTotal(player) - global.CLASSES.custo(clsExtras(player)) }

// Cópia em memória para os eventos que rodam o tempo todo
function clsCarrega(player) {
  var m = { classe: clsClasse(player), extras: {}, pendente: false, ref: {} }
  if (global.CLASSES.classe(m.classe) == null) m.classe = ''
  clsExtras(player).forEach(x => { m.extras[x] = true })
  global.CLS_MEM[String(player.getUuid())] = m
  return m
}

function clsMemDe(player) { return global.clsMem(player) || clsCarrega(player) }

// ---------- atributos ----------
function clsInst(player, id) {
  if (CLS.attr[id] === undefined) {
    CLS.attr[id] = clsJ().Forge.ATTRIBUTES.getValue(new (clsJ().RL)(id))
    if (CLS.attr[id] == null) console.error('Classes: atributo inexistente: ' + id)
  }
  return CLS.attr[id] == null ? null : player.getAttribute(CLS.attr[id])
}

function clsUuid(n) {
  if (!CLS.uuid[n]) CLS.uuid[n] = clsJ().UUID.fromString(CLS_UUID + (n < 10 ? '0' + n : String(n)))
  return CLS.uuid[n]
}

function clsLinha(player, linha, ligado) {
  var inst = clsInst(player, linha[1])
  if (inst == null) return
  var uuid = clsUuid(linha[0])
  var atual = inst.getModifier(uuid)
  if (atual != null && ligado && Math.abs(Number(atual.getAmount()) - linha[3]) < 1e-9) return
  if (atual != null) inst.removeModifier(uuid)   // removePermanentModifier ignora os transitórios
  if (!ligado) return
  var mod = new (clsJ().Mod)(uuid, 'apoc_classe_' + linha[0], linha[3], linha[2] == 'soma' ? clsJ().Op.ADDITION : clsJ().Op.MULTIPLY_TOTAL)
  if (linha[1] == CLS_VIDA) inst.addPermanentModifier(mod)
  else inst.addTransientModifier(mod)
}

// o bônus de velocidade do Carpenter é só do machado
function clsMachado(player) { return player.getMainHandItem().hasTag('minecraft:axes') === true }

function clsAplica(player) {
  var m = clsMemDe(player)
  m.machado = clsMachado(player)
  global.CLASSES.CLASSES.forEach(c => c.attrs.forEach(l => clsLinha(player, l, m.classe == c.id && (l[4] === undefined || m[l[4]] === true))))
  global.CLASSES.EXTRAS.forEach(x => x.attrs.forEach(l => clsLinha(player, l, m.extras[x.id] === true)))
  if (Number(player.getHealth()) > Number(player.getMaxHealth())) player.setHealth(player.getMaxHealth())
}

// ---------- escolha ----------
// null quando a escolha vale; senão o motivo (em inglês, vai para o jogador). total: pontos que ele tem.
function clsInvalida(classe, extras, total, gastarTudo) {
  if (global.CLASSES.classe(classe) == null) return 'Unknown class.'
  var visto = {}
  for (var i = 0; i < extras.length; i++) {
    if (global.CLASSES.extra(extras[i]) == null) return 'Unknown extra.'
    if (visto[extras[i]]) return 'Each extra can only be picked once.'
    visto[extras[i]] = true
  }
  var custo = global.CLASSES.custo(extras)
  if (custo > total) return 'Not enough attribute points.'
  if (gastarTudo && custo != total) return 'Spend all ' + total + ' points first.'
  return null
}

function clsItem(k) {
  var s = Item.of(k[0], k[1])
  return k.length > 2 ? s.withNBT(k[2]) : s
}

function clsKit(player, classe) {
  var d = clsDados(player)
  if (d.getBoolean('kit')) return false
  d.putBoolean('kit', true)
  global.CLASSES.classe(classe).kit.forEach(k => player.give(clsItem(k)))
  return true
}

function clsGrava(player, classe, extras) {
  var d = clsDados(player)
  d.putString('classe', classe)
  d.putString('extras', extras.join(','))
  var dep = clsMemDe(player).dep   // gastar um ponto não pode soltar o depósito da tela aberta
  var m = clsCarrega(player)
  if (dep) m.dep = dep
  clsAplica(player)
}

// A primeira escolha é feita só dentro do ônibus de abertura (cine_omnibus.js), que chama clsEscolhe com a classe e os extras.
// primeira escolha: devolve null se deu certo ou o motivo
function clsEscolhe(player, classe, extras) {
  if (clsClasse(player) != '') return 'You already have a class.'
  var erro = clsInvalida(classe, extras, clsTotal(player), true)
  if (erro != null) return erro
  clsGrava(player, classe, extras)
  clsKit(player, classe)
  player.setHealth(player.getMaxHealth())
  player.tell(Text.of(Text.translate('apocalypse.clases.you_are_now_a_open_the', global.TR(global.CLASSES.classe(classe).nome))))
  console.info('[Classes] ' + player.getUsername() + ' escolheu ' + classe + ' com ' + extras.join(', '))
  return null
}

// gasta pontos livres num extra a mais (tela de atributos)
function clsGasta(player, extra) {
  if (clsClasse(player) == '') return 'Pick a class first.'
  var lista = clsExtras(player)
  var erro = clsInvalida(clsClasse(player), lista.concat([String(extra)]), clsTotal(player), false)
  if (erro != null) return erro
  clsGrava(player, clsClasse(player), lista.concat([String(extra)]))
  return null
}

// troca de classe com o Retraining Manual. Devolve null se deu certo ou o motivo
function clsEsperaTroca(player) {
  var d = clsDados(player)
  if (!d.contains('troca')) return 0
  var agora = Number(player.server.overworld().getDayTime())
  // alguém voltou o relógio do mundo: a espera nunca passa de 3 dias
  if (d.getDouble('troca') > agora) d.putDouble('troca', agora)
  return Math.max(0, global.CLASSES.ESPERA - (agora - Number(d.getDouble('troca'))))
}

function clsTextoEspera(ticks) {
  var h = Math.ceil(ticks / 1000)   // horas do jogo
  var dias = Math.floor(h / 24)
  h = h % 24
  return (dias > 0 ? dias + (dias == 1 ? ' day' : ' days') : '') + (dias > 0 && h > 0 ? ' and ' : '') + (h > 0 ? h + (h == 1 ? ' hour' : ' hours') : '')
}

function clsAchaManual(player) {
  var inv = player.getInventory()
  for (var i = 0; i < inv.getContainerSize(); i++) if (String(inv.getItem(i).getId()) == global.CLASSES.MANUAL) return inv.getItem(i)
  return null
}

function clsTroca(player, classe, extras) {
  if (clsClasse(player) == '') return 'Pick a class first.'
  var espera = clsEsperaTroca(player)
  if (espera > 0) return 'You can retrain again in ' + clsTextoEspera(espera) + '.'
  var manual = clsAchaManual(player)
  if (manual == null) return 'You need a Retraining Manual.'
  var erro = clsInvalida(classe, extras, clsTotal(player), false)
  if (erro != null) return erro
  if (classe == clsClasse(player) && extras.slice().sort().join(',') == clsExtras(player).sort().join(',')) return 'Nothing changed.'
  if (!player.isCreative()) manual.shrink(1)
  clsDados(player).putDouble('troca', Number(player.server.overworld().getDayTime()))
  clsGrava(player, classe, extras)
  player.tell(Text.of(Text.translate('apocalypse.clases.retraining_complete_you_can_retrain_again', global.TR(global.CLASSES.classe(classe).nome))))
  console.info('[Classes] ' + player.getUsername() + ' trocou para ' + classe + ' com ' + extras.join(', '))
  return null
}

ItemEvents.rightClicked(global.CLASSES.MANUAL, event => {
  var player = event.player
  if (player.level.isClientSide() || clsClasse(player) == '') return
  var espera = clsEsperaTroca(player)
  if (espera > 0) player.setStatusMessage(Text.of(Text.translate('apocalypse.clases.you_can_retrain_again_in', global.TR(clsTextoEspera(espera)))))
  else clsEnvia(player, 'escolher')
})

// ---------- mensagens ----------
function clsEnvia(player, acao, mais) {
  var dados = { a: acao, classe: clsClasse(player), extras: clsExtras(player).join(','), comprados: clsComprados(player) }
  if (mais) Object.keys(mais).forEach(k => { dados[k] = mais[k] })
  player.sendData(global.CLASSES.CANAL, dados)
}

NetworkEvents.dataReceived(global.CLASSES.CANAL, event => {
  var player = event.player
  try {
    var d = event.data
    var a = String(d.getString('a'))
    if (a == 'pronto') {
      clsEnvia(player, 'estado')
    } else if (a == 'escolher') {
      var extras = String(d.getString('extras')).split(',').filter(x => x != '')
      var erro = clsTroca(player, String(d.getString('classe')), extras)
      if (erro != null) clsEnvia(player, 'erro', { texto: erro })
      else clsEnvia(player, 'feito')
    } else if (a == 'atributos') {
      clsAbreAtributos(player)
    } else if (a == 'gastar') {
      var motivo = clsGasta(player, String(d.getString('extra')))
      if (motivo != null) player.setStatusMessage(Text.of(global.TR(motivo)).red())
      if (global.clsMem(player).dep) clsManda(player, global.clsMem(player))
    }
  } catch (e) { clsErro('pedido do cliente', e) }
})

// ---------- entrada, morte e saída ----------
// sem classe: parado e protegido até escolher no ônibus. Vale ao entrar e ao renascer
function clsEspera(player) {
  var m = clsCarrega(player)
  m.pendente = m.classe == ''
  if (m.pendente) m.lugar = [Number(player.getX()), Number(player.getY()), Number(player.getZ())]
  return m
}
PlayerEvents.loggedIn(event => {
  var player = event.player
  try {
    clsEspera(player)
    clsAplica(player)
    clsEnvia(player, 'estado')
  } catch (e) { clsErro('login', e) }
})

PlayerEvents.respawned(event => {
  var player = event.player
  try {
    clsEspera(player)
    clsAplica(player)
    if (event.getKeepData()) return
    // depois dos outros mods (o Simple Hearts mexe no valor base da vida no respawn)
    event.server.scheduleInTicks(1, () => {
      clsAplica(player)
      player.setHealth(player.getMaxHealth())
    })
  } catch (e) { clsErro('respawn', e) }
})

PlayerEvents.loggedOut(event => { delete global.CLS_MEM[String(event.player.getUuid())] })

// ---------- parado e sem dano até escolher ----------
function clsPendente(player) {
  var m = global.clsMem(player)
  return m != null && m.pendente === true
}

function clsSegura(player, m) {
  if (m.classe != '' || clsClasse(player) != '') { m.pendente = false; return }
  try { clsCorpo(player, m) } catch (e) { clsErro('corpo', e) }
  m.aviso = (m.aviso || 0) + 1
  // 5 segundos para o cliente avisar que carregou; depois o servidor começa sozinho
  if (m.aviso > 100 && m.aviso % CLS_CICLO == 0 && global.cineOnibus) global.cineOnibus(player)
  // durante uma cena quem o segura é cine.js, que o leva a Larkin: depois fica parado ali, e não onde entrou
  if (global.cineOcupado && global.cineOcupado(player)) { m.lugar = [Number(player.getX()), Number(player.getY()), Number(player.getZ())]; return }
  var p = m.lugar
  if (Number(player.getY()) < p[1]) p[1] = Number(player.getY())
  var dx = Number(player.getX()) - p[0], dy = Number(player.getY()) - p[1], dz = Number(player.getZ()) - p[2]
  if (dx * dx + dz * dz > 0.04 || dy > 0.6) player.teleportTo(p[0], p[1], p[2])
}
// escolher não tem limite de tempo: enquanto isso a fome e a sede não andam
function clsCorpo(player, m) {
  var f = player.getFoodData(), a = clsJ().Sede.getThirstCapability(player)
  if (!m.corpo) { m.corpo = [Number(f.getFoodLevel()), Number(f.getSaturationLevel()), Number(a.getHydrationLevel()), Number(a.getSaturationLevel())]; return }
  f.setExhaustion(0); a.setExhaustion(0)
  if (Number(f.getFoodLevel()) < m.corpo[0]) f.setFoodLevel(m.corpo[0])
  if (Number(f.getSaturationLevel()) < m.corpo[1]) f.setSaturation(m.corpo[1])
  if (Number(a.getHydrationLevel()) < m.corpo[2]) a.setHydrationLevel(m.corpo[2])
  if (Number(a.getSaturationLevel()) < m.corpo[3]) a.setSaturation(m.corpo[3])
}

EntityEvents.hurt(event => {
  var alvo = event.entity
  if (alvo.level.isClientSide()) return
  if (alvo.isPlayer() && clsPendente(alvo) && !/^(outOfWorld|genericKill)$/.test(String(event.source.getType()))) event.cancel()
  var autor = event.source.player
  if (autor != null && clsPendente(autor)) event.cancel()
})
BlockEvents.broken(event => { if (event.player != null && clsPendente(event.player)) event.cancel() })
BlockEvents.placed(event => { if (event.entity != null && event.entity.isPlayer() && clsPendente(event.entity)) event.cancel() })

// ---------- bônus com lógica própria, por tick ----------
// Fome e sede: os dois mods somam cansaço e descontam 4 quando gastam um ponto. Aqui se devolve uma parte do que
// entrou no tick; o que não cabe (cansaço já descontado) fica guardado para o próximo.
function clsEconomia(agora, reg, parte) {
  var entrou = agora - reg.antes
  // o jogo guarda o cansaço com menos casas que o Rhino: devolvido, ele volta um fio abaixo de antes, e isso não é um ponto gasto
  if (entrou < -0.001) entrou += 4
  if (entrou > 0 && entrou < 40) reg.sobra += entrou * parte
  var tira = Math.min(agora, reg.sobra)
  reg.sobra -= tira
  reg.antes = agora - tira
  return tira
}

function clsFome(player, m) {
  var f = player.getFoodData()
  var agora = Number(f.getExhaustionLevel())
  if (!m.fome) { m.fome = { antes: agora, sobra: 0 }; return }
  if (clsEconomia(agora, m.fome, global.CLASSES.FOME) > 0) f.setExhaustion(m.fome.antes)
}

// parte: quanto se poupa. Camel e Diner Cook juntos: 20% e depois 20% do que sobra
function clsSede(player, m, parte) {
  var s = clsJ().Sede.getThirstCapability(player)
  var agora = Number(s.getThirstExhaustion())
  if (!m.sede) { m.sede = { antes: agora, sobra: 0 }; return }
  if (clsEconomia(agora, m.sede, parte) > 0) s.setExhaustion(m.sede.antes)
}

// Diner Cook: a comida enche 20% mais. Mede o que a barra subiu, venha de onde vier (item, bolo, lata), e guarda a fração
// até completar um ponto. A saturação não passa da fome, como no jogo.
function clsComida(player, m) {
  var f = player.getFoodData(), fome = Number(f.getFoodLevel()), sat = Number(f.getSaturationLevel()), c = m.comida
  if (!c) { m.comida = { fome: fome, sat: sat, sobra: 0 }; return }
  var subiu = fome - c.fome, subiuSat = sat - c.sat
  if (subiu > 0) {
    c.sobra += subiu * global.CLASSES.COMIDA
    var ponto = Math.floor(c.sobra + 1e-6)
    c.sobra -= ponto
    if (ponto > 0) { fome = Math.min(20, fome + ponto); f.setFoodLevel(fome) }
  }
  if (subiuSat > 0) { sat = Math.min(fome, sat + subiuSat * global.CLASSES.COMIDA); f.setSaturation(sat) }
  c.fome = fome; c.sat = sat
}

function clsGasta25(item) {
  var it = item.getItem()
  return clsJ().Gasta.some(c => it instanceof c)
}

// Caretaker: cada ponto de desgaste tem 25% de chance de voltar. Só compara o mesmo item no mesmo lugar.
// Ex-Con: o mesmo, só no que a mão gastou batendo. so: olhar só a mão; mao: a chance dela (0 = gastou em outra coisa).
function clsDesgaste(player, m, so, mao) {
  if (!m.gasto) m.gasto = [null, null, null, null, null, null]
  var itens = [player.getMainHandItem(), player.getOffhandItem(), player.getHeadArmorItem(), player.getChestArmorItem(),
    player.getLegsArmorItem(), player.getFeetArmorItem()]
  for (var i = 0; i < (so ? 1 : 6); i++) {
    var s = itens[i]
    if (s == null || s.isEmpty() || !s.isDamageableItem()) { m.gasto[i] = null; continue }
    var d = Number(s.getDamageValue())
    var g = m.gasto[i]
    if (g == null || g.item !== s) { m.gasto[i] = clsGasta25(s) ? { item: s, dano: d } : null; continue }
    if (d > g.dano) {
      var volta = 0, chance = i == 0 && mao !== undefined ? mao : global.CLASSES.DESGASTE
      for (var k = d - g.dano; k > 0; k--) if (Math.random() < chance) volta++
      if (volta > 0) { d -= volta; s.setDamageValue(d) }
    }
    g.dano = d
  }
}

// Volta ao normal o alcance das armas reduzidas no tick anterior. Fica fora dos dados do jogador para valer também
// quando ele sai do servidor ou perde o extra logo depois do tiro.
function clsSoltaTiros(tick) {
  if (CLS.tiroTick == tick) return
  CLS.tiroTick = tick
  Object.keys(CLS.tiros).forEach(chave => {
    clsJ().Ruido.settings().setGunRange(chave, null)
    clsJ().Ruido.settings().setGunSilencedRange(chave, null)
  })
  CLS.tiros = {}
}

// Quiet Steps: os barulhos deste tick já estão na fila do Mob Senses (ele só os espalha no fim do tick do servidor).
// Troca o alcance dos que são deste jogador e devolve os outros como estavam.
function clsRuido(player, m) {
  var R = clsJ().Ruido
  var fator = 1 - global.CLASSES.RUIDO
  var fila = R.coalescer()
  var lista = fila.drainWorld(String(player.level.getDimension()))
  var eu = String(player.getUuid())
  for (var i = 0; i < lista.size(); i++) {
    var n = lista.get(i)
    var dono = n.sourcePlayerId()
    var meu = dono != null && String(dono) == eu
    fila.record(n.world(), n.kind(), n.eventId(), n.x(), n.y(), n.z(), n.range() * (meu ? fator : 1), dono)
  }
  // Tiro: o Mob Senses mede dentro do tick dele, então o alcance desta arma muda só enquanto o tiro é percebido
  if (m.tiro > 0) {
    m.tiro--
    var arma = player.getMainHandItem()
    if (arma.isEmpty()) return
    var chave = String(clsJ().Ouvido.itemId(arma)) + ' ' + String(clsJ().Ouvido.itemTagSummary(arma))
    if (CLS.tiros[chave]) return   // outro jogador com a mesma arma já reduziu neste tick
    var alto = Number(R.settings().gunRangeFor(chave, false)) * fator
    var baixo = Number(R.settings().gunRangeFor(chave, true)) * fator
    R.settings().setGunRange(chave, alto)
    R.settings().setGunSilencedRange(chave, baixo)
    CLS.tiros[chave] = true
  }
}

PlayerEvents.tick(event => {
  var player = event.player
  if (player.level.isClientSide()) return
  try { clsSoltaTiros(Number(player.server.getTickCount())) } catch (e) { clsErro('alcance do tiro', e) }
  var m = global.clsMem(player)
  if (m == null) return
  if (m.pendente) {
    try { clsSegura(player, m) } catch (e) { clsErro('espera da escolha', e) }
    return
  }
  if (m.dep) { try { clsVigia(player, m) } catch (e) { clsErro('tela de atributos', e) } }
  m.ciclo = (m.ciclo || 0) + 1
  if (m.ciclo % CLS_CICLO == 0) { try { clsAplica(player) } catch (e) { clsErro('atributos', e) } }
  if (m.extras.light_eater) { try { clsFome(player, m) } catch (e) { clsErro('fome', e) } }
  if (m.extras.camel || m.classe == 'diner_cook') {
    try { clsSede(player, m, 1 - (m.extras.camel ? 1 - global.CLASSES.SEDE : 1) * (m.classe == 'diner_cook' ? 1 - global.CLASSES.SEDE : 1)) } catch (e) { clsErro('sede', e) }
  }
  if (m.classe == 'diner_cook') { try { clsComida(player, m) } catch (e) { clsErro('comida', e) } }
  if (m.classe == 'carpenter') { try { if (clsMachado(player) !== m.machado) clsAplica(player) } catch (e) { clsErro('machado', e) } }
  if (m.extras.caretaker || m.classe == 'ex_con') {
    try {
      var cuida = m.extras.caretaker === true
      clsDesgaste(player, m, !cuida, 1 - (cuida ? 1 - global.CLASSES.DESGASTE : 1) * (m.golpe === true ? 1 - global.CLASSES.DESGASTE : 1))
    } catch (e) { clsErro('desgaste', e) }
    m.golpe = false
  }
  if (m.extras.quiet_steps) { try { clsRuido(player, m) } catch (e) { clsErro('ruído', e) } }
})

// Ex-Con: bateu com a mão neste tick (tiro e flecha não contam)
EntityEvents.hurt(event => {
  var autor = event.source.player
  if (autor == null || event.entity.level.isClientSide() || !global.clsEh(autor, 'ex_con')) return
  if (event.source.immediate != null && String(event.source.immediate.getUuid()) == String(autor.getUuid())) global.clsMem(autor).golpe = true
})

// ---------- Carpenter e Electrician: o que um móvel rende ----------
// desarme.js chama com a lista [item, quantidade], tanto ao desmontar quanto ao quebrar. Carpenter: o dobro da madeira. Electrician: cada
// peça tem 20% de chance de vir com mais uma. O móvel que um jogador pôs rende só o de sempre: senão levar, pôr e desmontar daria material.
global.clsMovel = (player, posto, lista, azar) => {
  var C = global.CLASSES, madeira = global.clsEh(player, 'carpenter'), peca = global.clsEh(player, 'electrician')
  if (posto || !madeira && !peca) return lista
  return lista.map(q => {
    var n = q[1], k
    if (madeira && C.MADEIRAS.indexOf(q[0]) >= 0) n *= C.MADEIRA
    if (peca && C.PECAS.indexOf(q[0]) >= 0) for (k = 0; k < q[1]; k++) if (azar() < C.PECA) n++
    return [q[0], n]
  })
}

// ---------- Miner: minério extra ----------
// O item extra só cai no tick seguinte, se o bloco saiu mesmo (outro mod pode cancelar a quebra).
function clsMinerio(player, block) {
  if (!block.hasTag('forge:ores') || player.isCreative()) return null
  if (!player.hasCorrectToolForDrops(block.getBlockState())) return null
  var id = String(block.id)
  var drops = block.getDrops(player, player.getMainHandItem())
  if (drops == null) return null
  for (var i = 0; i < drops.size(); i++) {
    var s = drops.get(i)
    if (!s.isEmpty() && String(s.getId()) != id && !/_ore$/.test(String(s.getId()))) return s.copyWithCount(1)
  }
  return null
}

BlockEvents.broken(event => {
  try {
    var player = event.player
    if (player == null || event.level.isClientSide() || !global.clsEh(player, 'miner')) return
    if (Math.random() >= global.CLASSES.MINERIO) return
    var block = event.block
    var extra = clsMinerio(player, block)
    if (extra == null) return
    var id = String(block.id)
    var x = block.getX(), y = block.getY(), z = block.getZ(), level = event.level
    event.server.scheduleInTicks(1, () => {
      var agora = level.getBlock(x, y, z)   // o objeto do evento guarda o bloco antigo em cache
      if (String(agora.id) != id) agora.popItem(extra)
    })
  } catch (e) { clsErro('minério extra', e) }
})

// ---------- Scavenger: dobro dos drops ----------
function clsPodeDobrar(entity) {
  var id = String(entity.type)
  if (!DIF_ZUMBIS[id] || CLS_CHEFES[id] || /_player$/.test(id)) return false
  var fd = lootForgeData(entity)
  return fd == null || !(fd.contains('apoth.boss') || fd.contains('apoth.miniboss'))
}

function clsMarcaDobro(entity) {
  var fora = {}
  ;[entity.getMainHandItem(), entity.getOffhandItem(), entity.getHeadArmorItem(), entity.getChestArmorItem(),
    entity.getLegsArmorItem(), entity.getFeetArmorItem()].forEach(s => { if (s != null && !s.isEmpty()) fora[String(s.getId())] = true })
  global.CLS_DOBRO = { id: entity.getId(), fora: fora }
}

// usado por loot_armas.js: este zumbi foi sorteado para dobrar?
function clsDobra(entity) { return global.CLS_DOBRO !== false && global.CLS_DOBRO.id == entity.getId() }

EntityEvents.death(event => {
  try {
    var mob = event.entity
    var player = event.source.player
    if (mob.level.isClientSide()) return
    global.CLS_DOBRO = false
    if (player == null || !global.clsEh(player, 'scavenger') || !clsPodeDobrar(mob)) return
    if (Math.random() < global.CLASSES.DOBRO) clsMarcaDobro(mob)
  } catch (e) { clsErro('dobro de drops', e) }
})

// ---------- Scavenger: item extra no baú ----------
// Antes de abrir: o baú tem tabela de loot e este jogador nunca o abriu? O Lootr guarda para sempre quem já abriu cada
// baú (isScored), então não há como repetir o sorteio. Depois de abrir: 20% de 1 item da mesma tabela.
function clsRolaTabela(player, tabela) {
  var J = clsJ()
  var t = player.server.getLootData().getLootTable(new (J.RL)(String(tabela)))
  var params = new (J.LootParams)(player.level)
    .withParameter(J.Params.ORIGIN, new (J.Vec3)(player.getX(), player.getY(), player.getZ()))
    .withParameter(J.Params.THIS_ENTITY, player)
    .withLuck(player.getLuck())
    .create(J.ParamSets.CHEST)
  // uma rolagem pode sair vazia
  for (var i = 0; i < 5; i++) {
    var lista = t.getRandomItems(params)
    var bons = []
    for (var j = 0; j < lista.size(); j++) if (!lista.get(j).isEmpty()) bons.push(lista.get(j))
    if (bons.length) return bons[Math.floor(Math.random() * bons.length)].copyWithCount(1)
  }
  return null
}

function clsMarcaBau(player, tabela) {
  if (tabela == null || String(tabela) == '') return
  CLS.bau[String(player.getUuid())] = { tabela: String(tabela), tick: Number(player.server.getTickCount()) }
}

BlockEvents.rightClicked(event => {
  try {
    var player = event.player
    if (event.level.isClientSide() || !global.clsEh(player, 'scavenger')) return
    var be = event.block.getEntity()
    if (be == null) return
    if (be instanceof clsJ().LootrBloco) {
      var id = be.getTileId()
      if (id != null && !clsJ().Lootr.isScored(player.getUuid(), id)) clsMarcaBau(player, be.getTable())
      return
    }
    var nbt = event.block.getEntityData()
    if (nbt != null && nbt.contains('LootTable')) clsMarcaBau(player, nbt.getString('LootTable'))
  } catch (e) { clsErro('baú', e) }
})

// carrinhos com baú do Lootr
ItemEvents.entityInteracted(event => {
  try {
    var player = event.player
    if (event.level.isClientSide() || !global.clsEh(player, 'scavenger')) return
    var alvo = event.target
    if (String(alvo.type) != 'lootr:lootr_minecart' || clsJ().Lootr.isScored(player.getUuid(), alvo.getUuid())) return
    var nbt = alvo.nbt
    if (nbt.contains('LootTable')) clsMarcaBau(player, nbt.getString('LootTable'))
  } catch (e) { clsErro('carrinho', e) }
})

// põe o item num espaço vazio do contêiner aberto (ou entrega, se estiver cheio)
function clsPoeNoBau(player, menu, item) {
  var caixa = menu.getSlot(0).container
  var vazios = []
  for (var i = 0; i < caixa.getContainerSize(); i++) if (caixa.getItem(i).isEmpty()) vazios.push(i)
  if (vazios.length == 0) player.give(item)
  else caixa.setItem(vazios[Math.floor(Math.random() * vazios.length)], item)
}

PlayerEvents.inventoryOpened(event => {
  try {
    var player = event.player
    if (player.level.isClientSide()) return
    var chave = String(player.getUuid())
    var b = CLS.bau[chave]
    if (!b) return
    delete CLS.bau[chave]
    if (Number(player.server.getTickCount()) - b.tick > 1 || Math.random() >= global.CLASSES.BAU) return
    var item = clsRolaTabela(player, b.tabela)
    if (item == null) return
    clsPoeNoBau(player, event.getInventoryContainer(), item)
    player.setStatusMessage(Text.of(Text.translate('apocalypse.clases.scavenger_you_found_something_extra')))
  } catch (e) { clsErro('item extra do baú', e) }
})

ServerEvents.loaded(event => {
  // quem estava conectado num /reload continua com a memória do startup; num servidor novo ela começa vazia
  global.CLASSES.CLASSES.forEach(c => c.kit.forEach(k => {
    if (Item.of(k[0]).isEmpty()) console.error('Classes: item inicial inexistente: ' + k[0])
  }))
})

ServerEvents.recipes(event => {
  event.shaped('kubejs:retraining_manual', [
    'DPD',
    'SBS',
    'DPD'
  ], {
    D: 'minecraft:diamond',
    P: 'create:precision_mechanism',
    S: '#forge:plates/steel',
    B: 'minecraft:book'
  }).id('apocalypse:classes/retraining_manual')
})
