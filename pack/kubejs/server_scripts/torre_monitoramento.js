// Apocalypse Survival - Torre de Monitoramento (26.12.6.0): varredura, mira, disparo, energia, dono e receitas.
// Constantes, itens, GUI e travas de segurança: startup_scripts/torre_monitoramento.js (global.TORRE).
// Desenho: client_scripts/torre_monitoramento.js. Documentação: docs/TORRE.md.
//
// Como a arma atira: cada face tem um "atirador falso" (FakePlayer "[Torre]") que segura a arma do slot daquela
// face, fica na boca do cano, olha para o alvo e chama o disparo do próprio TaCZ (IGunOperator.shoot). Saem as
// balas do TaCZ, com dano, cadência, dispersão, acessórios e munição da arma, e os eventos de dano do TaCZ
// (afixos do Apotheosis Modern Ragnarok inclusos). O atirador falso não "tica" como um jogador: a recarga, o
// ferrolho e a mira (ADS) são feitos aqui, respeitando o carregador e o tempo de recarga da arma.
//
// Desempenho: varredura a cada TORRE.VARREDURA ticks (com deslocamento por posição), alvo travado enquanto válido,
// linha de visão revalidada a cada TORRE.REVALIDA ticks, no máximo TORRE.RAYCASTS raycasts por face e varredura.
// (var, não const/let, dentro de funções chamadas várias vezes: o Rhino acusa "redeclaration".)

const TORRE_PI = 3.141592653589793   // Math.PI é undefined no Rhino deste KubeJS
const TMS = global.TORRE
const TMS_E = TMS.E
const $TFakeFactory = Java.loadClass('net.minecraftforge.common.util.FakePlayerFactory')
const $TGameProfile = Java.loadClass('com.mojang.authlib.GameProfile')
const $TUUID = Java.loadClass('java.util.UUID')
const $TFloat = Java.loadClass('java.lang.Float')
const $TIGun = Java.loadClass('com.tacz.guns.api.item.IGun')
const $TIAmmo = Java.loadClass('com.tacz.guns.api.item.IAmmo')
const $TIAmmoBox = Java.loadClass('com.tacz.guns.api.item.IAmmoBox')
const $TOperator = Java.loadClass('com.tacz.guns.api.entity.IGunOperator')
const $TTimeless = Java.loadClass('com.tacz.guns.api.TimelessAPI')
const $TAttUtils = Java.loadClass('com.tacz.guns.util.AttachmentDataUtils')
const $TSynced = Java.loadClass('com.tacz.guns.entity.sync.ModSyncedEntityData')
const $THand = Java.loadClass('net.minecraft.world.InteractionHand')
const $TSlot = Java.loadClass('net.minecraft.world.entity.EquipmentSlot')
const $TClip = Java.loadClass('net.minecraft.world.level.ClipContext')
const $TClipBlock = Java.loadClass('net.minecraft.world.level.ClipContext$Block')
const $TClipFluid = Java.loadClass('net.minecraft.world.level.ClipContext$Fluid')
const $THitType = Java.loadClass('net.minecraft.world.phys.HitResult$Type')
const $TAABB = Java.loadClass('net.minecraft.world.phys.AABB')
const $TVec3 = Java.loadClass('net.minecraft.world.phys.Vec3')
const $TLiving = Java.loadClass('net.minecraft.world.entity.LivingEntity')
const $TAttributes = Java.loadClass('net.minecraft.world.entity.ai.attributes.Attributes')
const $TIMachine = Java.loadClass('com.lowdragmc.mbd2.api.machine.IMachine')
const $TCompound = Java.loadClass('net.minecraft.nbt.CompoundTag')
const $TItemStack = Java.loadClass('net.minecraft.world.item.ItemStack')
const $TBlock = Java.loadClass('net.minecraft.world.level.block.Block')
const $TDurab = Platform.isLoaded('gundb') ? Java.loadClass('mod.cdv.gdb.DataLookup') : null
const $TFTB = (() => { try { return Java.loadClass('dev.ftb.mods.ftbteams.api.FTBTeamsAPI') } catch (e) { return null } })()

// Estado de execução por torre (não persistido): atiradores falsos, alvos, recarga, ângulos.
const TMS_RT = {}
const TMS_ERROS = {}
const TMS_PARADO = new $TVec3(0, 0, 0)
const TMS_QUEM = {}      // uuid do atirador falso -> a face dele

function tmsLog(chave, msg) {
  if (TMS_ERROS[chave]) return
  TMS_ERROS[chave] = true
  console.error('[Torre] ' + msg)
}

function tmsChave(m) {
  var p = m.getPos()
  return String(m.getLevel().getDimension()) + '|' + p.getX() + ',' + p.getY() + ',' + p.getZ()
}

function tmsRt(m) {
  var k = tmsChave(m)
  var rt = TMS_RT[k]
  if (!rt) {
    var p = m.getPos()
    rt = {
      chave: k, prox: 0, fase: Math.abs(p.getX() * 7 + p.getY() * 13 + p.getZ() * 31) % TMS.VARREDURA,
      faces: [{}, {}, {}, {}], alvos: [], upg: null, alcance: TMS.ALCANCE_BASE, sinal: false,
      pub: '', combate: false, feT: 0, ativa: 0, reparo: 0, pendente: 0
    }
    for (var i = 0; i < 4; i++) {
      rt.faces[i] = { estado: TMS_E.SEM_ARMA, alvo: null, yaw: TMS.FACES[i].yaw, pitch: 0, recargaAte: 0,
        prontoEm: 0, ultimoTiro: -100, boltAte: 0, seguraAte: 0, segura: true, reserva: 0, info: null, fp: null,
        mods: null, sujo: false, obstruida: false, resultado: '', bloqueado: 0, destravaAte: 0, esperaAte: 0,
        danoVisto: -1, parada: false, pula: 0 }
    }
    TMS_RT[k] = rt
  }
  return rt
}

// ---------- Configuração (customData.cfg, sincronizada com o cliente) ----------
function tmsCfgPadrao(c) {
  if (!c.contains('on')) c.putInt('on', 1)
  if (!c.contains('faces')) c.putInt('faces', 15)
  if (!c.contains('prio')) c.putInt('prio', 0)
  if (!c.contains('rs')) c.putInt('rs', 0)
  if (!c.contains('filtro')) c.putInt('filtro', TMS.FILTRO_PADRAO)
  if (!c.contains('ia')) c.putInt('ia', 0)
  return c
}

function tmsCfg(m) {
  var cd = m.getCustomData()
  var c = cd.contains('cfg') ? cd.getCompound('cfg') : new $TCompound()
  return {
    on: c.contains('on') ? c.getInt('on') : 1,
    faces: c.contains('faces') ? c.getInt('faces') : 15,
    prio: c.contains('prio') ? c.getInt('prio') : 0,
    rs: c.contains('rs') ? c.getInt('rs') : 0,
    filtro: c.contains('filtro') ? c.getInt('filtro') : TMS.FILTRO_PADRAO,
    ia: c.contains('ia') ? c.getInt('ia') : 0
  }
}

// Usada pelos botões da GUI (startup) e pelo próprio servidor. fn recebe o CompoundTag cfg (cópia).
global.torreMudaCfg = function (m, fn) {
  var cd = m.getCustomData().copy()
  var c = tmsCfgPadrao(cd.contains('cfg') ? cd.getCompound('cfg') : new $TCompound())
  fn(c)
  if (!c.getInt('ia')) c.putInt('prio', 0)
  cd.put('cfg', c)
  m.setCustomData(cd)
  var rt = TMS_RT[tmsChave(m)]
  if (rt) { rt.cfg = null; rt.ocioso = false }
}

// ---------- Dono e time (FTB Teams) ----------
function tmsPode(m, player) {
  if (!player) return false
  if (player.hasPermissions(2) && player.isCreative()) return true   // admin no criativo
  var cd = m.getCustomData()
  if (!cd.contains('dono')) return true
  var dono = String(cd.getString('dono'))
  if (String(player.getUuid()) == dono) return true
  try {
    if ($TFTB) {
      var api = $TFTB.api()
      if (api.isManagerLoaded() && api.getManager().arePlayersInSameTeam(player.getUuid(), $TUUID.fromString(dono))) return true
    }
  } catch (err) { tmsLog('ftb', 'FTB Teams: ' + err) }
  return false
}

function tmsDonoNome(m) {
  var cd = m.getCustomData()
  return cd.contains('donoNome') ? String(cd.getString('donoNome')) : '?'
}

// ---------- Atirador falso de cada face ----------
function tmsHex(n, len) {
  var s = (n >>> 0).toString(16)
  while (s.length < len) s = '0' + s
  return s.substring(s.length - len)
}

function tmsFake(m, rt, i) {
  var f = rt.faces[i]
  var lvl = m.getLevel()
  if (f.fp && f.fp.getLevel() == lvl) return f.fp
  var p = m.getPos()
  var dim = String(lvl.getDimension())
  var h = 0   // fica 0 na superfície: é a identidade que as torres já postas sempre tiveram
  if (dim != 'minecraft:overworld') for (var k = 0; k < dim.length; k++) h = (h * 31 + dim.codePointAt(k)) & 0x3fff
  var uuid = $TUUID.fromString(tmsHex(p.getX(), 8) + '-' + tmsHex(p.getY(), 4) + '-4' + tmsHex(i, 3) + '-' +
    tmsHex(0x8000 | h, 4) + '-7e44' + tmsHex(p.getZ(), 8))
  f.fp = $TFakeFactory.get(lvl, new $TGameProfile(uuid, TMS.FAKE_NOME))
  TMS_QUEM[String(uuid)] = { f: f, i: i, x: p.getX(), y: p.getY(), z: p.getZ() }
  return f.fp
}

function tmsZeraAtributos(fp, mods) {
  mods.keySet().forEach(a => {
    var inst = fp.getAttributes().getInstance(a)
    if (inst) inst.removeModifiers()
  })
}

function tmsSolta(f) {
  if (!f.fp) return
  try {
    if (f.mods) tmsZeraAtributos(f.fp, f.mods)
    f.mods = null
    if (!f.fp.getMainHandItem().isEmpty()) f.fp.setItemInHand($THand.MAIN_HAND, $TItemStack.EMPTY)
  } catch (err) { tmsLog('solta', 'soltar arma: ' + err) }
  f.info = null
  f.eq = false
}

// Arma nova no slot: o atirador falso segura a MESMA pilha do slot (munição e durabilidade mudam nela).
function tmsEquipa(m, rt, i, gun) {
  var f = rt.faces[i]
  var fp = tmsFake(m, rt, i)
  tmsSolta(f)
  fp.setItemInHand($THand.MAIN_HAND, gun)
  // atributos da arma, dos afixos e das gemas do Apotheosis (o jogador recebe isso ao trocar de item no tick)
  var mods = gun.getAttributeModifiers($TSlot.MAINHAND)
  // zera antes esses atributos: o FakePlayer é reaproveitado (troca de arma, /reload) e os afixos do
  // Apotheosis geram UUID novo a cada chamada, então removeAttributeModifiers não acharia os antigos
  tmsZeraAtributos(fp, mods)
  fp.getAttributes().addTransientAttributeModifiers(mods)
  f.mods = mods
  fp.setOnGround(true)
  var op = $TOperator.fromLivingEntity(fp)
  op.initialData()
  op.draw(() => fp.getMainHandItem())
  // mirando (ADS): dispersão de mira, não a do quadril. new Float: o TaCZ guarda Float (o Rhino passaria Double).
  $TSynced.AIMING_PROGRESS_KEY.setValue(fp, new $TFloat(1.0))
  $TSynced.IS_AIMING_KEY.setValue(fp, true)
  f.info = tmsArmaInfo(gun)
  f.eq = true
  f.prontoEm = m.getLevel().getServer().getTickCount() + (f.info ? f.info.saque : 10) + 1
  f.recargaAte = 0
  f.destravaAte = 0
  f.esperaAte = 0
  f.parada = false
  f.alvo = null
  f.danoVisto = gun.getDamageValue()
  tmsDesgaste(gun, 0)   // limita o desgaste guardado ao dano atual (reparo feito fora da torre)
}

// ---------- Desgaste e Auto Repair ----------
// Quanto a arma perdeu de durabilidade nesta torre (ou em outra), guardado na própria arma: o Auto Repair nunca
// repara além disso. soma > 0 acrescenta; o valor fica sempre entre 0 e o dano atual da arma.
function tmsDesgaste(gun, soma) {
  var tag = gun.getNbt()
  var atual = tag && tag.contains(TMS.DESGASTE) ? tag.getInt(TMS.DESGASTE) : 0
  var novo = Math.max(0, Math.min(gun.getDamageValue(), atual + soma))
  if (novo == atual) return atual
  if (novo == 0) tag.remove(TMS.DESGASTE)
  else gun.getOrCreateTag().putInt(TMS.DESGASTE, novo)
  return novo
}

// Arma gasta: o tacz-durability cancela a bala com o dano igual ao máximo da arma, tenha ou não munição (a menos que os dados
// dela digam FireOnZero, que ele guarda em preventFiring). Ele só cancela depois de o TaCZ responder SUCCESS, então a torre faz a mesma conta
function tmsGasta(gun) {
  if (!$TDurab || gun.getMaxDamage() <= 0 || gun.getDamageValue() != gun.getMaxDamage()) return false
  var d = $TDurab.getModifiers(gun)
  return d != null && !d.preventFiring()
}

// A face com a arma gasta para. Com Auto Repair ela só volta depois de REPARO.volta pontos, ou quando não há mais o que
// reparar ou falta FE para isso: voltar a cada ponto seria um tiro e outra quebra, 4 vezes por segundo
function tmsParada(rt, f, gun) {
  f.conserta = rt.upg.reparo && rt.reparo != 3 && tmsDesgaste(gun, 0) > 0
  if (tmsGasta(gun)) f.parada = true
  else if (!f.conserta || gun.getDamageValue() <= gun.getMaxDamage() - TMS.REPARO.volta) f.parada = false
  return f.parada
}

function tmsAcompanhaDesgaste(f, gun) {
  var d = gun.getDamageValue()
  if (f.danoVisto >= 0 && d > f.danoVisto) { tmsDesgaste(gun, d - f.danoVisto); f.sujo = true }
  f.danoVisto = d
}

// Repara 1 ponto em cada arma com desgaste da torre. rt.reparo: 0 sem upgrade, 1 parado, 2 reparando, 3 sem FE.
function tmsRepara(m, rt, energia) {
  var armas = m.getTraitByName('arma').storage
  var R = TMS.REPARO
  var pend = 0
  var fez = false
  var falta = false
  for (var k = 0; k < 4; k++) {
    var gun = armas.getStackInSlot(k)
    if (gun.isEmpty() || gun.getMaxDamage() <= 0) continue
    var f = rt.faces[k]
    // conta antes o desgaste do último tiro (o reparo roda antes das faces no tick)
    if (f.eq) tmsAcompanhaDesgaste(f, gun)
    var w = tmsDesgaste(gun, 0)
    if (w <= 0) continue
    if (energia.getEnergyStored() < R.reserva + R.fe) { pend += w; falta = true; continue }
    energia.extractEnergy(R.fe, false)
    gun.setDamageValue(gun.getDamageValue() - 1)
    tmsDesgaste(gun, -1)
    if (f.eq) f.danoVisto = gun.getDamageValue()
    f.sujo = true
    fez = true
    pend += w - 1
  }
  rt.pendente = pend
  rt.reparo = fez ? 2 : (falta ? 3 : 1)
}

function tmsArmaInfo(gun) {
  var ig = $TIGun.getIGunOrNull(gun)
  if (!ig) return null
  var gunId = ig.getGunId(gun)
  var opt = $TTimeless.getCommonGunIndex(gunId)
  if (!opt.isPresent()) return null
  var idx = opt.get()
  var gd = idx.getGunData()
  var bd = idx.getBulletData()
  var ex = bd.getExplosionData()
  var ammoId = String(gd.getAmmoId())
  return {
    ig: ig, id: String(gunId), ammo: ammoId, calibre: ammoId.substring(ammoId.indexOf(':') + 1),
    cap: $TAttUtils.getAmmoCountWithAttachment(gun, gd),
    bolt: String(gd.getBolt()),
    recarga: Math.max(10, Math.ceil(gd.getReloadData().getFeed().getEmptyTime() * 20)),
    ferrolho: Math.max(1, Math.ceil(gd.getBoltActionTime() * 20)),
    saque: Math.ceil(gd.getDrawTime() * 20),
    explosiva: ex != null && ex.isExplode(),
    invAmmo: ig.useInventoryAmmo(gun) || ig.useDummyAmmo(gun)
  }
}

// ---------- Munição ----------
function tmsMunicaoServe(gun, s) {
  var item = s.getItem()
  if (item instanceof $TIAmmo) return item.isAmmoOfGun(gun, s) ? 1 : 0
  if (item instanceof $TIAmmoBox) {
    if (item.isAllTypeCreative(s)) return 2
    if (!item.isAmmoBoxOfGun(gun, s)) return 0
    return item.isCreative(s) ? 2 : 3
  }
  return 0
}

// Todos os slots de munição: [storage, slot], os escondidos primeiro (gastos antes, o slot visível fica por último)
function tmsSlotsMunicao(m) {
  var out = []
  var ext = m.getTraitByName('municao_extra')
  if (ext) for (var k = ext.storage.getSlots() - 1; k >= 0; k--) out.push([ext.storage, k])
  var vis = m.getTraitByName('municao').storage
  for (var j = vis.getSlots() - 1; j >= 0; j--) out.push([vis, j])
  return out
}

function tmsContaBalas(m, gun) {
  var n = 0
  var sl = tmsSlotsMunicao(m)
  for (var k = 0; k < sl.length; k++) {
    var s = sl[k][0].getStackInSlot(sl[k][1])
    if (s.isEmpty()) continue
    var tipo = tmsMunicaoServe(gun, s)
    if (tipo == 1) n += s.getCount()
    else if (tipo == 2) return 99999
    else if (tipo == 3) n += s.getItem().getAmmoCount(s)
  }
  return n
}

// Tira até n balas (soltas ou de Ammo Box) e devolve quantas tirou
function tmsTiraBalas(m, gun, n) {
  var sl = tmsSlotsMunicao(m)
  var tirou = 0
  for (var i = 0; i < sl.length && tirou < n; i++) {
    var st = sl[i][0]
    var k = sl[i][1]
    var s = st.getStackInSlot(k)
    if (s.isEmpty()) continue
    var tipo = tmsMunicaoServe(gun, s)
    if (tipo == 0) continue
    if (tipo == 2) return n
    if (tipo == 1) {
      var q = Math.min(n - tirou, s.getCount())
      st.extractItem(k, q, false)
      tirou += q
    } else {
      var box = s.getItem()
      var c = box.getAmmoCount(s)
      var q2 = Math.min(n - tirou, c)
      if (q2 <= 0) continue
      box.setAmmoCount(s, c - q2)
      st.setStackInSlot(k, s)   // marca o slot como alterado (salva e sincroniza)
      tirou += q2
    }
  }
  return tirou
}

// Tipo de munição de uma pilha (bala solta ou caixa, pelo calibre): um grupo de slots só guarda um tipo
function tmsTipoMunicao(s) {
  var item = s.getItem()
  if (item instanceof $TIAmmo) return 'a' + item.getAmmoId(s)
  if (item instanceof $TIAmmoBox) return 'b' + item.getAmmoId(s) + (item.isCreative(s) ? 'c' : '') + (item.isAllTypeCreative(s) ? 'x' : '')
  return 'o' + s.getId()
}

// Grupos de munição: o slot visível g e os escondidos g e g+4. Arruma a cada poucos ticks:
// - pilhas de outro tipo no grupo (ou sobras da torre antiga de 9 slots) vão para um grupo do mesmo tipo ou vazio;
//   sem lugar, caem em cima da torre;
// - balas soltas: o visível fica com até MUNICAO.manter e o resto vai para os escondidos (até 3 pilhas no total);
// - caixas (não empilham): o visível nunca fica vazio enquanto o grupo tiver alguma.
function tmsArrumaMunicao(m) {
  var vis = m.getTraitByName('municao').storage
  var extT = m.getTraitByName('municao_extra')
  if (!extT) return
  var ext = extT.storage
  var G = TMS.MUNICAO.grupos
  var grupos = []
  for (var g = 0; g < G; g++) grupos.push([[vis, g], [ext, g], [ext, g + G]])
  var soltos = []
  for (var k = G; k < vis.getSlots(); k++) {
    var sv = vis.getStackInSlot(k)
    if (!sv.isEmpty()) { soltos.push(sv.copy()); vis.setStackInSlot(k, $TItemStack.EMPTY) }
  }
  var tipos = []
  for (var g2 = 0; g2 < G; g2++) {
    tipos.push(null)
    for (var j = 0; j < 3; j++) {
      var p = grupos[g2][j]
      var s = p[0].getStackInSlot(p[1])
      if (s.isEmpty()) continue
      var tp = tmsTipoMunicao(s)
      if (tipos[g2] == null) tipos[g2] = tp
      else if (tp != tipos[g2]) { soltos.push(s.copy()); p[0].setStackInSlot(p[1], $TItemStack.EMPTY) }
    }
  }
  soltos.forEach(s => {
    var tp = tmsTipoMunicao(s)
    var resto = s
    for (var passo = 0; passo < 2 && !resto.isEmpty(); passo++) {
      for (var g3 = 0; g3 < G && !resto.isEmpty(); g3++) {
        if (passo == 0 ? tipos[g3] != tp : tipos[g3] != null) continue
        for (var j2 = 0; j2 < 3 && !resto.isEmpty(); j2++) {
          var q = grupos[g3][j2]
          resto = q[0].insertItem(q[1], resto, false)
        }
        if (tipos[g3] == null && resto.getCount() < s.getCount()) tipos[g3] = tp
      }
    }
    if (!resto.isEmpty()) $TBlock.popResource(m.getLevel(), m.getPos().above(), resto)
  })
  for (var g4 = 0; g4 < G; g4++) {
    if (tipos[g4] == null) continue
    var pl = grupos[g4]
    var st = pl.map(q2 => q2[0].getStackInSlot(q2[1]))
    var proto = null
    for (var j3 = 0; j3 < 3; j3++) if (!st[j3].isEmpty()) { proto = st[j3]; break }
    if (!proto) continue
    var cap = Math.min(64, proto.getMaxStackSize())
    if (cap <= 1) {
      if (st[0].isEmpty()) {
        var de = st[1].isEmpty() ? 2 : 1
        pl[0][0].setStackInSlot(pl[0][1], st[de].copy())
        pl[de][0].setStackInSlot(pl[de][1], $TItemStack.EMPTY)
      }
      continue
    }
    var total = 0
    var iguais = true
    for (var j4 = 0; j4 < 3; j4++) {
      if (st[j4].isEmpty()) continue
      if (!$TItemStack.isSameItemSameTags(st[j4], proto)) iguais = false
      total += st[j4].getCount()
    }
    if (!iguais) continue
    // no máximo meia pilha no visível enquanto os escondidos têm espaço: o funil sempre acha lugar no slot
    // visível (as pilhas do TaCZ variam por calibre: .338 = 30, .308 = 48, 9 mm = 64)
    var manter = Math.min(TMS.MUNICAO.manter, Math.max(1, Math.floor(cap / 2)))
    var nv = Math.min(cap, Math.min(total, manter) + Math.max(0, total - manter - 2 * cap))
    var r1 = Math.min(cap, total - nv)
    var r2 = Math.min(cap, total - nv - r1)
    var quer = [nv, r1, r2]
    if (total > nv + r1 + r2) $TBlock.popResource(m.getLevel(), m.getPos().above(), proto.copyWithCount(total - nv - r1 - r2))
    for (var j5 = 0; j5 < 3; j5++) {
      if (st[j5].getCount() == quer[j5] && (quer[j5] > 0 || st[j5].isEmpty())) continue
      pl[j5][0].setStackInSlot(pl[j5][1], quer[j5] > 0 ? proto.copyWithCount(quer[j5]) : $TItemStack.EMPTY)
    }
  }
}

// Os slots visíveis mudaram desde a última arrumação (funil, pipe, AE2, jogador)? Só eles importam: a recarga gasta
// primeiro dos escondidos. Compara a pilha (mesmo objeto Java) e a quantidade; barato o bastante para cada 5 ticks.
function tmsMunicaoMudou(m, rt) {
  var vis = m.getTraitByName('municao').storage
  if (!rt.munVis) rt.munVis = []
  var mudou = vis.getSlots() > TMS.MUNICAO.grupos   // torre antiga de 9 slots: migra
  for (var k = 0; k < TMS.MUNICAO.grupos; k++) {
    var s = vis.getStackInSlot(k)
    var c = s.getCount()
    var v = rt.munVis[k]
    if (!v || v.s !== s || v.c != c) { mudou = true; rt.munVis[k] = { s: s, c: c } }
  }
  return mudou
}

// Total de balas de um grupo (para o número ao lado do slot visível); -1 = caixa criativa
function tmsBalasGrupo(m, g) {
  var vis = m.getTraitByName('municao').storage
  var extT = m.getTraitByName('municao_extra')
  var pl = [[vis, g]]
  if (extT) { pl.push([extT.storage, g]); pl.push([extT.storage, g + TMS.MUNICAO.grupos]) }
  var n = 0
  for (var j = 0; j < pl.length; j++) {
    var s = pl[j][0].getStackInSlot(pl[j][1])
    if (s.isEmpty()) continue
    var item = s.getItem()
    if (item instanceof $TIAmmoBox) {
      if (item.isCreative(s) || item.isAllTypeCreative(s)) return -1
      n += item.getAmmoCount(s)
    } else n += s.getCount()
  }
  return n
}

// Recarga completa: enche o carregador; a Eficiência faz parte das balas não sair do estoque.
function tmsCompletaRecarga(m, rt, i, gun) {
  var f = rt.faces[i]
  var info = f.info
  var atual = info.ig.getCurrentAmmoCount(gun)
  var falta = Math.max(0, info.cap - atual)
  if (falta <= 0) return
  var eco = rt.upg ? rt.upg.economia : 0
  var custo = falta * (1 - eco)
  custo = Math.floor(custo) + (Math.random() < custo - Math.floor(custo) ? 1 : 0)
  var tirou = tmsTiraBalas(m, gun, custo)
  var carrega = tirou >= custo ? falta : Math.min(falta, Math.floor(tirou / Math.max(0.01, 1 - eco)))
  info.ig.setCurrentAmmoCount(gun, atual + carrega)
  f.sujo = true
}

// ---------- Upgrades ----------
function tmsUpgrades(m) {
  var u = { ia: false, alcance: 0, nivelAlcance: 0, economia: 0, reparo: false }
  TMS.SLOTS_UPGRADE.forEach(nome => {
    var t = m.getTraitByName(nome)
    if (!t) return
    var s = t.storage.getStackInSlot(0)
    if (s.isEmpty()) return
    var d = TMS.UPGRADES[String(s.getId())]
    if (!d) return
    if (d.tipo == 'ia') u.ia = true
    if (d.alcance) { u.alcance += d.alcance; u.nivelAlcance += d.nivel }
    if (d.economia) u.economia += d.economia
    if (d.tipo == 'reparo') u.reparo = true
  })
  u.economia = Math.min(TMS.ECONOMIA_MAX, u.economia)
  return u
}

// ---------- Geometria ----------
function tmsPivo(m, i) {
  var p = m.getPos()
  var fc = TMS.FACES[i]
  return new $TVec3(p.getX() + 0.5 + fc.dx * TMS.PIVO, p.getY() + TMS.PIVO_Y, p.getZ() + 0.5 + fc.dz * TMS.PIVO)
}

// Vec3 tem campo e método x/y/z com o mesmo nome e o Rhino não resolve nenhum dos dois: lê pelo eixo
const $TAxis = Java.loadClass('net.minecraft.core.Direction$Axis')
const TMS_EIXO = { x: $TAxis.X, y: $TAxis.Y, z: $TAxis.Z }
function tmsV(v, eixo) { return v.get(TMS_EIXO[eixo]) }

function tmsDir(yaw, pitch) {
  var y = yaw * TORRE_PI / 180
  var pt = pitch * TORRE_PI / 180
  return new $TVec3(-Math.sin(y) * Math.cos(pt), -Math.sin(pt), Math.cos(y) * Math.cos(pt))
}

function tmsWrap(a) {
  while (a > 180) a -= 360
  while (a < -180) a += 360
  return a
}

function tmsPontoAlvo(e) {
  return new $TVec3(e.getX(), e.getY() + e.getBbHeight() * 0.6, e.getZ())
}

// [yaw, pitch] do pivô até o ponto
function tmsAngulos(origem, ponto) {
  var dx = tmsV(ponto, 'x') - tmsV(origem, 'x')
  var dy = tmsV(ponto, 'y') - tmsV(origem, 'y')
  var dz = tmsV(ponto, 'z') - tmsV(origem, 'z')
  var hz = Math.sqrt(dx * dx + dz * dz)
  var yaw = -Math.atan2(dx, dz) * 180 / TORRE_PI
  var pitch = -Math.atan2(dy, hz) * 180 / TORRE_PI
  return [yaw, pitch]
}

// Arma muito inclinada: mais de 60° para cima (só para alvo perto da torre, TORRE.PERTO) ou de 35° para baixo.
// folga: graus a menos que já contam
function tmsInclinado(pitch, folga) {
  return pitch < TMS.PITCH_MIN + (folga || 0) || pitch > TMS.BAIXO - (folga || 0)
}

// Distância na horizontal e lado do alvo, medidos do centro da torre
function tmsDoCentro(m, e) {
  var p = m.getPos()
  var dx = e.getX() - p.getX() - 0.5
  var dz = e.getZ() - p.getZ() - 0.5
  return { d: Math.sqrt(dx * dx + dz * dz), yaw: -Math.atan2(dx, dz) * 180 / TORRE_PI }
}

// centro: o que tmsDoCentro devolve; sem ele a regra de perto não vale. preso: o alvo já travado tem a folga
function tmsNoSetor(i, ang, centro, preso) {
  var face = TMS.FACES[i].yaw
  if (ang[1] >= TMS.PITCH_MIN && Math.abs(tmsWrap(ang[0] - face)) <= TMS.ARCO) return true      // para baixo não há limite
  var P = TMS.PERTO
  var folga = (preso ? P.FOLGA : 0) + 1e-6      // exatamente 5 (e 1) conta como dentro
  if (!centro || centro.d > P.RAIO + folga || !tmsInclinado(ang[1], preso ? P.GRAUS : 0)) return false
  // o lado é medido do centro, não do pivô: assim as 4 faces juntas dão a volta toda, mesmo colado na torre
  return centro.d <= P.TOPO + folga || Math.abs(tmsWrap(centro.yaw - face)) <= TMS.ARCO
}

// Para onde girar: [yaw, pitch]. Com o alvo quase na vertical da arma ela aponta reto e fica no giro em que está
function tmsMira(f, piv, ponto) {
  var ang = tmsAngulos(piv, ponto)
  if (!tmsInclinado(ang[1])) return ang
  var dx = tmsV(ponto, 'x') - tmsV(piv, 'x')
  var dz = tmsV(ponto, 'z') - tmsV(piv, 'z')
  if (dx * dx + dz * dz >= TMS.PERTO.PRUMO * TMS.PERTO.PRUMO) return ang
  return [f.yaw, ang[1] < 0 ? TMS.PERTO.PITCH_MIN : TMS.PITCH_MAX]
}

// Face obstruída: qualquer bloco com colisão encostado naquela lateral (inclusive cabo)
function tmsObstruida(m, i) {
  var fc = TMS.FACES[i]
  var lvl = m.getLevel()
  var bp = m.getPos().offset(fc.dx, 0, fc.dz)
  var bs = lvl.getBlockState(bp)
  return !bs.isAir() && !bs.getCollisionShape(lvl, bp).isEmpty()
}

// Linha de visão sem blocos (vidro e folhas bloqueiam). Inclinado conta só o peito, que é onde a bala vai: a borda da
// própria torre pode deixar ver os olhos e tapar o tiro
function tmsVisivel(m, fp, de, e) {
  var lvl = m.getLevel()
  var pts = [tmsPontoAlvo(e)]
  if (!tmsInclinado(tmsAngulos(de, pts[0])[1])) pts.push(e.getEyePosition())
  for (var k = 0; k < pts.length; k++) {
    var r = lvl.clip(new $TClip(de, pts[k], $TClipBlock.COLLIDER, $TClipFluid.NONE, fp))
    if (r.getType() == $THitType.MISS) return true
  }
  return false
}

// Alvo colado na torre: a boca do cano fica dentro dele, e a bala que nasce dentro de um corpo não o acerta nunca. Ela sai então
// da beira de cima do bloco, se dali até o peito não houver nada. null: sai da boca do cano, como sempre
function tmsSaida(m, i, fp, piv, boca, e) {
  var caixa = e.getBoundingBox()
  if (!caixa.contains(piv) && !caixa.clip(piv, boca).isPresent()) return null
  var p = m.getPos()
  var fc = TMS.FACES[i]
  var topo = new $TVec3(p.getX() + 0.5 + fc.dx * 0.49, p.getY() + 1.02, p.getZ() + 0.5 + fc.dz * 0.49)
  if (caixa.contains(topo)) return null
  var r = m.getLevel().clip(new $TClip(topo, tmsPontoAlvo(e), $TClipBlock.COLLIDER, $TClipFluid.NONE, fp))
  return r.getType() == $THitType.MISS ? topo : null
}

// Ninguém protegido (jogador, pet, passivo, aldeão) na linha de fogo até o alvo
function tmsLinhaSegura(m, fp, de, alvo) {
  var para = tmsPontoAlvo(alvo)
  var caixa = new $TAABB(tmsV(de, "x"), tmsV(de, "y"), tmsV(de, "z"), tmsV(para, "x"), tmsV(para, "y"), tmsV(para, "z")).inflate(1.0)
  var lista = m.getLevel().getEntitiesOfClass($TLiving, caixa, e => e != alvo && e.isAlive() && !e.isSpectator() && global.torreCategoria(e) == 0)
  for (var k = 0; k < lista.size(); k++) {
    if (lista.get(k).getBoundingBox().inflate(0.3).clip(de, para).isPresent()) return false
  }
  return true
}

// ---------- Escolha de alvo ----------
function tmsNota(e, prio, d2) {
  if (prio == 1) return e.getHealth() * 1000 - d2
  if (prio == 2) return e.getAttributeValue($TAttributes.MOVEMENT_SPEED) * 100000 - d2
  if (prio == 3) return e.getArmorValue() * 1000 - d2
  return -d2
}

function tmsCandidatos(m, rt, cfg) {
  var p = m.getPos()
  var c = new $TVec3(p.getX() + 0.5, p.getY() + 0.5, p.getZ() + 0.5)
  var r = rt.alcance
  var r2 = r * r
  var lista = m.getLevel().getEntitiesOfClass($TLiving, new $TAABB(p).inflate(r), e => global.torreAlvoValido(e, cfg.filtro))
  var out = []
  for (var k = 0; k < lista.size(); k++) {
    var e = lista.get(k)
    var d2 = e.distanceToSqr(c)
    if (d2 <= r2) out.push({ e: e, d2: d2 })
  }
  return out
}

function tmsAlvoOk(m, rt, i, fp, e, cfg) {
  if (!e || !e.isAlive() || e.isRemoved() || !global.torreAlvoValido(e, cfg.filtro)) return false
  var piv = tmsPivo(m, i)
  if (e.distanceToSqr(piv) > (rt.alcance + 1) * (rt.alcance + 1)) return false
  if (!tmsNoSetor(i, tmsAngulos(piv, tmsPontoAlvo(e)), tmsDoCentro(m, e), true)) return false
  return tmsVisivel(m, fp, piv, e)
}

function tmsEscolhe(m, rt, i, fp, cfg) {
  var f = rt.faces[i]
  if (f.alvo && tmsAlvoOk(m, rt, i, fp, f.alvo, cfg)) return f.alvo   // alvo travado
  var piv = tmsPivo(m, i)
  var prio = rt.upg && rt.upg.ia ? cfg.prio : 0
  var setor = []
  rt.alvos.forEach(c => {
    if (tmsNoSetor(i, tmsAngulos(piv, tmsPontoAlvo(c.e)), tmsDoCentro(m, c.e), false)) setor.push({ e: c.e, nota: tmsNota(c.e, prio, c.d2) })
  })
  setor.sort((a, b) => b.nota - a.nota)
  // nenhum dos primeiros serve (uma horda escondida embaixo do teto em que a torre está): a varredura seguinte olha os outros
  var pula = f.pula < setor.length ? f.pula : 0
  f.pula = 0
  for (var k = pula; k < setor.length && k < pula + TMS.RAYCASTS; k++) {
    // visível e sem ninguém protegido no caminho (senão a torre travaria mirando num zumbi atrás de um aldeão)
    if (tmsVisivel(m, fp, piv, setor[k].e) && tmsLinhaSegura(m, fp, piv, setor[k].e)) return setor[k].e
  }
  f.pula = pula + TMS.RAYCASTS
  return null
}

// ---------- Tick ----------
function tmsGira(atual, alvo, max) {
  var d = tmsWrap(alvo - atual)
  if (Math.abs(d) <= max) return alvo
  return atual + (d > 0 ? max : -max)
}

// Sem alvo a arma volta devagar para a frente da face
function tmsRepousa(f, i) {
  f.yaw = tmsGira(f.yaw, TMS.FACES[i].yaw, TMS.GIRO / 3)
  f.pitch = tmsGira(f.pitch, 0, TMS.GIRO / 3)
}

function tmsFace(m, rt, i, t, varre, cfg, energia) {
  var f = rt.faces[i]
  var gun = m.getTraitByName('arma').storage.getStackInSlot(i)
  if (gun.isEmpty()) {
    if (f.info || (f.fp && !f.fp.getMainHandItem().isEmpty())) tmsSolta(f)
    f.estado = TMS_E.SEM_ARMA
    f.alvo = null
    return
  }
  if ((cfg.faces & (1 << i)) == 0) { f.estado = TMS_E.FACE_OFF; f.alvo = null; return }
  if (varre) f.obstruida = tmsObstruida(m, i)
  if (f.obstruida) { f.estado = TMS_E.OBSTRUIDA; f.alvo = null; return }
  var fp = tmsFake(m, rt, i)
  // f.eq: o FakePlayer é reaproveitado (FakePlayerFactory) e depois de um /reload já segura a arma
  if (!f.eq || !fp.getMainHandItem().equals(gun)) tmsEquipa(m, rt, i, gun)
  var info = f.info
  if (!info || info.explosiva || info.invAmmo) { f.estado = TMS_E.NAO_ACEITA; f.alvo = null; return }
  var ig = info.ig
  tmsAcompanhaDesgaste(f, gun)
  tmsEsfria(ig, gun)
  if (varre) f.reserva = tmsContaBalas(m, gun)
  // gasta vem antes de recarregar, destravar e mirar: nada disso adianta, e a recarga gastaria munição
  if (tmsParada(rt, f, gun)) {
    f.alvo = null
    f.recargaAte = 0
    f.destravaAte = 0
    tmsRepousa(f, i)
    f.estado = f.conserta ? TMS_E.REPARANDO : TMS_E.QUEBRADA
    return
  }
  // recarga (o carregador e o tempo de recarga da própria arma)
  if (f.recargaAte > 0) {
    if (t < f.recargaAte) { f.estado = TMS_E.RECARREGANDO; return }
    f.recargaAte = 0
    tmsCompletaRecarga(m, rt, i, gun)
    f.reserva = tmsContaBalas(m, gun)
  }
  // arma emperrada (tacz-durability marca "Jammed" na arma e cancela o disparo): a torre destrava sozinha,
  // no tempo de meia recarga, e recarrega se o carregador estiver baixo
  var tg = gun.getNbt()
  if (f.destravaAte > 0) {
    if (t < f.destravaAte) { f.estado = TMS_E.DESTRAVANDO; return }
    f.destravaAte = 0
    if (tg) tg.putBoolean('Jammed', false)   // o mesmo que o UnjamPacket do tacz-durability faz
    f.sujo = true
    var depois = ig.getCurrentAmmoCount(gun) + (ig.hasBulletInBarrel(gun) ? 1 : 0)
    f.reserva = tmsContaBalas(m, gun)
    if (depois <= info.cap / 4 && f.reserva > 0) { f.recargaAte = t + info.recarga; f.estado = TMS_E.RECARREGANDO; return }
  } else if (tg && tg.getBoolean('Jammed')) {
    f.destravaAte = t + Math.max(20, Math.round(info.recarga / 2))
    f.estado = TMS_E.DESTRAVANDO
    return
  }
  var mag = ig.getCurrentAmmoCount(gun) + (ig.hasBulletInBarrel(gun) ? 1 : 0)
  if (mag <= 0) {
    f.alvo = null
    if (f.reserva > 0) { f.recargaAte = t + info.recarga; f.estado = TMS_E.RECARREGANDO }
    else f.estado = TMS_E.SEM_MUNICAO
    return
  }
  // alvo
  if (varre) f.alvo = tmsEscolhe(m, rt, i, fp, cfg)
  else if (f.alvo && (t + i) % TMS.REVALIDA == 0 && !tmsAlvoOk(m, rt, i, fp, f.alvo, cfg)) f.alvo = null
  if (f.alvo && !f.alvo.isAlive()) f.alvo = null
  var piv = tmsPivo(m, i)
  if (!f.alvo) {
    tmsRepousa(f, i)
    // recarga tática: sem alvo e com o carregador incompleto, completa (a próxima onda começa de pente cheio)
    if (mag < info.cap && f.reserva > 0 && t >= f.prontoEm) {
      f.recargaAte = t + info.recarga
      f.estado = TMS_E.RECARREGANDO
      return
    }
    f.estado = TMS_E.LIVRE
    return
  }
  rt.combate = true
  var ang = tmsMira(f, piv, tmsPontoAlvo(f.alvo))
  f.yaw = tmsGira(f.yaw, ang[0], TMS.GIRO)
  f.pitch = tmsGira(f.pitch, ang[1], TMS.GIRO)
  var atirando = t - f.ultimoTiro < 10
  // com mais de 60° de inclinação o mesmo giro desvia cada vez menos o tiro: a tolerância do giro cresce junto
  var desvio = Math.abs(tmsWrap(f.yaw - ang[0])) * Math.min(1, 2 * Math.cos(ang[1] * TORRE_PI / 180))
  if (desvio > TMS.ALINHADO || Math.abs(f.pitch - ang[1]) > TMS.ALINHADO) {
    f.estado = atirando ? TMS_E.ATIRANDO : TMS_E.MIRANDO
    return
  }
  if (t < f.prontoEm) { f.estado = TMS_E.PREPARANDO; return }
  if (energia.getEnergyStored() < TMS.FE.tiro) { f.estado = TMS_E.SEM_ENERGIA; return }
  // linha de fogo (cacheada por 5 ticks)
  if (t >= f.seguraAte) { f.segura = tmsLinhaSegura(m, fp, piv, f.alvo); f.seguraAte = t + 5 }
  if (!f.segura) {
    f.estado = TMS_E.MIRANDO
    if (++f.bloqueado > 40) { f.alvo = null; f.bloqueado = 0 }   // 2 s sem linha de fogo: procura outro
    return
  }
  f.bloqueado = 0
  // disparo recusado há pouco (evento cancelado por outro mod): tenta de novo a cada segundo
  if (t < f.esperaAte) return
  // ferrolho manual: a torre arma a próxima bala depois do tempo de ferrolho da arma
  if (info.bolt == 'MANUAL_ACTION' && !ig.hasBulletInBarrel(gun)) {
    if (t < f.boltAte) { f.estado = TMS_E.ATIRANDO; return }
    if (ig.getCurrentAmmoCount(gun) <= 0) return
    ig.reduceCurrentAmmoCount(gun)
    ig.setBulletInBarrel(gun, true)
  }
  // posiciona o atirador na boca do cano (a bala nasce na altura dos olhos - 0,1) e dispara
  var dir = tmsDir(f.yaw, f.pitch)
  var boca = piv.add(dir.scale(TMS.CANO))
  var topo = tmsSaida(m, i, fp, piv, boca, f.alvo)
  var sai = topo || boca
  var rumo = topo ? tmsAngulos(topo, tmsPontoAlvo(f.alvo)) : [f.yaw, f.pitch]
  // o Rhino não acha setYRot/setXRot nem o moveTo de 5 argumentos; setRotation (KubeJS) chama o moveTo em Java
  fp.setPos(tmsV(sai, 'x'), tmsV(sai, 'y') - fp.getEyeHeight() + 0.1, tmsV(sai, 'z'))
  fp.setRotation(rumo[0], rumo[1])
  fp.setYHeadRot(rumo[0])
  // a bala herda a velocidade de quem atira. O infectado de elite com Knocking empurra quem o fere, e o atirador falso não tem tick
  // que gaste o empurrão: a face erraria todos os tiros até o servidor fechar. O coice de algumas armas soma do mesmo jeito
  fp.setDeltaMovement(TMS_PARADO)
  fp.setOnGround(true)
  var op = $TOperator.fromLivingEntity(fp)
  var r = String(op.shoot(null, null))
  tmsEsfria(ig, gun)
  f.resultado = r
  if (r == 'SUCCESS') {
    energia.extractEnergy(TMS.FE.tiro, false)
    f.ultimoTiro = t
    f.sujo = true
    if (info.bolt == 'MANUAL_ACTION') f.boltAte = t + info.ferrolho
    f.estado = TMS_E.ATIRANDO
  } else if (r == 'COOL_DOWN' || r == 'IS_BOLTING') {
    f.estado = TMS_E.ATIRANDO
  } else if (r == 'IS_DRAWING') {
    f.estado = TMS_E.PREPARANDO
  } else if (r == 'NO_AMMO' || r == 'NEED_BOLT') {
    f.estado = TMS_E.ATIRANDO
  } else if (r == 'OVERHEATED') {
    f.estado = TMS_E.ATIRANDO       // não deveria acontecer (tmsEsfria): tenta no próximo tick
  } else if (r == 'FORGE_EVENT_CANCEL') {
    var tg2 = gun.getNbt()
    if (tg2 && tg2.getBoolean('Jammed')) {
      f.destravaAte = t + Math.max(20, Math.round(info.recarga / 2))
      f.estado = TMS_E.DESTRAVANDO
    } else {
      f.estado = TMS_E.TRAVADA
      f.esperaAte = t + 20
      tmsLog('cancel_' + info.id, 'disparo cancelado por outro mod (' + info.id + ')')
    }
  } else {
    f.estado = TMS_E.TRAVADA
    f.esperaAte = t + 20
    tmsLog('shoot_' + r, 'disparo recusado pelo TaCZ: ' + r + ' (' + info.id + ')')
  }
}

// A bala saiu de verdade (o SUCCESS do TaCZ não garante isso; numa rajada é uma vez por bala). Som, recuo e clarão são do
// cliente: avisa quem está a até 48 blocos, o alcance do som do tiro
TimelessGunEvents.gunFirePost(event => {
  var q = TMS_QUEM[String(event.getShooter().getUuid())]
  if (!q) return
  q.f.tiros = (q.f.tiros || 0) + 1   // diagnóstico
  tmsAvisaTiro(event.getShooter().getLevel(), q.x, q.y, q.z, q.i)
})

function tmsAvisaTiro(lvl, x, y, z, i) {
  lvl.getServer().players.forEach(j => {
    if (j.getLevel() != lvl) return
    var dx = j.getX() - x, dy = j.getY() - y, dz = j.getZ() - z
    if (dx * dx + dy * dy + dz * dz <= 2304) j.sendData(TMS.CANAL_TIRO, { x: NBT.i(x), y: NBT.i(y), z: NBT.i(z), f: NBT.i(i) })
  })
}

// Superaquecimento: montada na torre a arma não acumula calor nem trava por ele (fora da torre volta ao normal,
// o calor e a trava ficam na própria pilha da arma)
function tmsEsfria(ig, gun) {
  if (!ig.hasHeatData(gun)) return
  if (ig.getHeatAmount(gun) != 0) ig.setHeatAmount(gun, 0)
  if (ig.isOverheatLocked(gun)) ig.setOverheatLocked(gun, false)
}

function tmsPublica(m, rt) {
  // só o que o cliente precisa para desenhar: ligada, estado e alvo de cada face
  var sig = String(rt.ativa)
  for (var i = 0; i < 4; i++) {
    var f = rt.faces[i]
    sig += '|' + f.estado + ':' + (f.alvo ? f.alvo.getId() : -1)
  }
  if (sig == rt.pub) return
  rt.pub = sig
  var cd = m.getCustomData().copy()
  var st = new $TCompound()
  st.putInt('on', rt.ativa)
  for (var k = 0; k < 4; k++) {
    var fk = rt.faces[k]
    st.putInt('s' + k, fk.estado)
    st.putInt('t' + k, fk.alvo ? fk.alvo.getId() : -1)
  }
  cd.put('st', st)
  m.setCustomData(cd)
}

function tmsTodas(rt, estado) {
  for (var i = 0; i < 4; i++) { rt.faces[i].estado = estado; rt.faces[i].alvo = null }
}

function tmsTick(m) {
  var lvl = m.getLevel()
  var t = lvl.getServer().getTickCount()
  var rt = tmsRt(m)
  var varre = t >= rt.prox && (t % TMS.VARREDURA) == rt.fase
  // a configuração fica em cache: relida na varredura ou quando a GUI muda algo (torreMudaCfg zera o cache)
  if (varre || !rt.cfg) rt.cfg = tmsCfg(m)
  var cfg = rt.cfg
  if (varre) {
    rt.prox = t + 1
    rt.sinal = lvl.hasNeighborSignal(m.getPos())
    rt.upg = tmsUpgrades(m)
    rt.alcance = TMS.ALCANCE_BASE + rt.upg.alcance
    if ((rt.upg.ia ? 1 : 0) != cfg.ia) global.torreMudaCfg(m, c => c.putInt('ia', rt.upg.ia ? 1 : 0))
  }
  if (!rt.upg) rt.upg = tmsUpgrades(m)
  // munição em grupos de até 3 pilhas: também com a torre desligada ou sem FE (o funil continua enchendo)
  if (t % 5 == rt.fase % 5 && (tmsMunicaoMudou(m, rt) || t % 100 == rt.fase)) { tmsArrumaMunicao(m); tmsMunicaoMudou(m, rt) }
  var ligada = cfg.on == 1 && (cfg.rs == 0 || (cfg.rs == 1 && rt.sinal) || (cfg.rs == 2 && !rt.sinal))
  var energia = m.getTraitByName('energy').storage
  if (!ligada) {
    rt.ativa = 0
    rt.feT = 0
    tmsTodas(rt, TMS_E.TORRE_OFF)
    tmsPublica(m, rt)
    return
  }
  var consumo = rt.combate ? TMS.FE.combate : TMS.FE.espera + TMS.FE.porAlcance * rt.upg.nivelAlcance
  if (energia.getEnergyStored() < consumo) {
    rt.ativa = 0
    rt.feT = 0
    tmsTodas(rt, TMS_E.SEM_ENERGIA)
    tmsPublica(m, rt)
    return
  }
  var antes = energia.getEnergyStored()
  energia.extractEnergy(consumo, false)
  // Auto Repair: antes do atalho da torre ociosa
  if (rt.upg.reparo) {
    if (t % TMS.REPARO.intervalo == rt.fase % TMS.REPARO.intervalo) {
      tmsRepara(m, rt, energia)
      if (rt.reparo == 2) rt.ocioso = false
    }
  } else rt.reparo = 0
  // ociosa (sem alvo, sem recarga, armas em repouso): fora da varredura nada muda, só gasta a energia de espera
  if (!varre && rt.ocioso && rt.ativa == 1) { rt.feT = rt.feT * 0.9 + consumo * 0.1; return }
  rt.ativa = 1
  if (varre) rt.alvos = tmsCandidatos(m, rt, cfg)
  rt.combate = false
  for (var i = 0; i < 4; i++) tmsFace(m, rt, i, t, varre, cfg, energia)
  rt.feT = rt.feT * 0.9 + (antes - energia.getEnergyStored()) * 0.1
  rt.ocioso = true
  for (var j = 0; j < 4; j++) {
    var fj = rt.faces[j]
    if (fj.alvo || fj.recargaAte > 0 || fj.destravaAte > 0 || fj.esperaAte > t || fj.sujo || fj.yaw != TMS.FACES[j].yaw ||
      fj.pitch != 0) { rt.ocioso = false; break }
  }
  // a pilha da arma muda por dentro (munição, durabilidade): salva e sincroniza o slot a cada segundo
  if (t % 20 == rt.fase) {
    var armas = m.getTraitByName('arma').storage
    for (var k = 0; k < 4; k++) {
      var fk = rt.faces[k]
      if (!fk.sujo) continue
      fk.sujo = false
      var g = armas.getStackInSlot(k)
      if (!g.isEmpty()) armas.setStackInSlot(k, g)
    }
  }
  tmsPublica(m, rt)
}

MBDMachineEvents.onTick(TMS.ID, e => {
  var m = e.getEvent().machine
  if (!TMS_ERROS.primeiroTick) { TMS_ERROS.primeiroTick = true; console.info('[Torre] primeiro tick em ' + m.getPos()) }
  try {
    tmsTick(m)
  } catch (err) {
    tmsLog('tick:' + String(err).substring(0, 60), 'erro no tick da torre em ' + m.getPos() + ': ' + err)
  }
})

MBDMachineEvents.onPlaced(TMS.ID, e => {
  var ev = e.getEvent()
  var m = ev.machine
  var cd = m.getCustomData().copy()
  if (ev.player && ev.player.isPlayer()) {
    cd.putString('dono', String(ev.player.getUuid()))
    cd.putString('donoNome', String(ev.player.getName().getString()))
  }
  cd.put('cfg', tmsCfgPadrao(cd.contains('cfg') ? cd.getCompound('cfg') : new $TCompound()))
  m.setCustomData(cd)
})

MBDMachineEvents.onRemoved(TMS.ID, e => {
  var m = e.getEvent().machine
  var k = tmsChave(m)
  var rt = TMS_RT[k]
  if (rt) rt.faces.forEach(f => { if (f.fp) delete TMS_QUEM[String(f.fp.getUuid())]; tmsSolta(f) })
  delete TMS_RT[k]
})

MBDMachineEvents.onOpenUI(TMS.ID, e => {
  var ev = e.getEvent()
  if (tmsPode(ev.machine, ev.player)) return
  ev.setCanceled(true)
  ev.player.tell(Text.of(Text.translate('apocalypse.torre.this_tower_belongs_to_only_the', global.TR(tmsDonoNome(ev.machine)))))
})

BlockEvents.broken(TMS.ID, e => {
  var opt = $TIMachine.ofMachine(e.level, e.block.pos)
  if (!opt.isPresent()) return
  if (tmsPode(opt.get(), e.player)) return
  e.player.tell(Text.of(Text.translate('apocalypse.torre.this_tower_belongs_to_only_the_2', global.TR(tmsDonoNome(opt.get())))))
  e.cancel()
})

// Só para diagnóstico e para o teste automático (tools/, fora do pack)
global.torreDebug = function () { return TMS_RT }

// ---------- Textos da GUI (chamados pelos LabelWidget da startup, no servidor) ----------
// Textos do jogo em inglês (também com o jogo em pt_br): número com vírgula de milhar e ponto decimal
function tmsNum(n) {
  return String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ',')
}

// 93365 -> "93.4k" (a linha de energia precisa caber na GUI)
function tmsK(n) {
  if (n < 1000) return String(Math.round(n))
  return (n / 1000).toFixed(n < 100000 ? 1 : 0).replace('.0', '') + 'k'
}

// Nome do alvo cortado para caber na caixa de informações (fonte do pack: ~7 px por letra)
function tmsCorta(t, max) {
  t = String(t)
  return t.length > max ? t.substring(0, max - 1) + '.' : t
}

global.torreTexto = function (m, chave) {
  var rt = tmsRt(m)
  if (chave == 'estado') {
    if (!rt.ativa) return tmsCfg(m).on ? '§e● NO POWER' : '§8● OFF'
    var txt = rt.combate ? '§c● IN COMBAT' : '§a● ACTIVE'
    if (rt.reparo == 2) txt += ' §8· §6Auto Repair: §f' + tmsNum(rt.pendente) + ' §6pts left'
    else if (rt.reparo == 3) txt += ' §8· §cAuto Repair: no spare FE'
    return txt
  }
  // número ao lado de cada slot de munição: total de balas do grupo (até 3 pilhas)
  if (chave.charAt(0) == 'm') {
    var n = tmsBalasGrupo(m, Number(chave.charAt(1)))
    if (n < 0) return '§d∞'
    if (n == 0) return ''
    return '§f' + (n < 1000 ? String(n) : tmsK(n))
  }
  // ao lado de cada slot de upgrade: o que ele faz agora
  if (chave.charAt(0) == 'u') {
    var nome = TMS.SLOTS_UPGRADE[Number(chave.charAt(1))]
    var tr = m.getTraitByName(nome)
    var su = tr ? tr.storage.getStackInSlot(0) : null
    var d = su && !su.isEmpty() ? TMS.UPGRADES[String(su.getId())] : null
    if (!d) return ''
    if (d.tipo == 'ia') return '§dOn'
    if (d.tipo == 'alcance') return '§b' + (TMS.ALCANCE_BASE + d.alcance) + ' m'
    if (d.tipo == 'eficiencia') return '§a-' + Math.round(d.economia * 100) + '%'
    if (d.tipo == 'reparo') return rt.reparo == 2 ? '§6Fixing' : rt.reparo == 3 ? '§cNo FE' : '§7Idle'
    return ''
  }
  if (chave == 'alvo') {
    for (var i = 0; i < 4; i++) {
      var f = rt.faces[i]
      if (!f.alvo) continue
      var e = f.alvo
      var d = Math.sqrt(e.distanceToSqr(tmsPivo(m, i))).toFixed(1)
      return '§7Target: §f' + tmsCorta(e.getName().getString(), 11) + ' §c♥§f' + Math.ceil(e.getHealth()) +
        ' §8· §7' + d + ' m §8· ' + TMS.FACES[i].letra
    }
    return '§7Target: §8none §7· range §f' + rt.alcance + ' m'
  }
  if (chave == 'energia') {
    var en = m.getTraitByName('energy').storage
    return '§e⚡ §f' + tmsK(en.getEnergyStored()) + '§7/' + tmsK(en.getMaxEnergyStored()) + ' FE §8· §7-' + tmsNum(rt.feT) + ' FE/t' +
      (rt.upg && rt.upg.economia > 0 ? ' §8· saves ' + Math.round(rt.upg.economia * 100) + '%' : '')
  }
  var fi = Number(chave.charAt(1))
  var fc = rt.faces[fi]
  var est = TMS.ESTADOS[fc.estado] || ['?', '§7']
  // só o estado: o alvo aparece na caixa de informações (o nome não cabe antes do botão da face)
  if (chave.charAt(2) == 'a') return est[1] + est[0]
  if (!fc.info) return ''
  var gun = m.getTraitByName('arma').storage.getStackInSlot(fi)
  if (gun.isEmpty()) return ''
  var mag = fc.info.ig.getCurrentAmmoCount(gun) + (fc.info.ig.hasBulletInBarrel(gun) ? 1 : 0)
  // o calibre aparece no item de munição; aqui só pente e reserva (cabe antes do botão ON)
  return '§f' + mag + '/' + fc.info.cap + ' §8+ ' + (fc.reserva >= 99999 ? '∞' : fc.reserva)
}

// ---------- Receitas e tags ----------
ServerEvents.recipes(event => {
  const keepP = Ingredient.of('kubejs:projeto_torre')
  // Capítulo 3 (aço/TFMG): Projeto: Torre de Monitoramento como catalisador (volta inteiro)
  event.shaped(TMS.ID, [
    'POP',
    'MJM',
    'PCP'
  ], {
    P: '#forge:plates/steel',
    O: 'minecraft:observer',
    M: 'tfmg:steel_mechanism',
    J: keepP,
    C: 'create:precision_mechanism'
  }).keepIngredient(keepP).id('apocalypse:torre/torre_monitoramento')

  event.shaped(Item.of('kubejs:placa_upgrade_torre', 2), [
    'BRB',
    'RMR',
    'BRB'
  ], {
    B: '#forge:plates/brass',
    R: 'minecraft:redstone',
    M: 'create:precision_mechanism'
  }).id('apocalypse:torre/placa_upgrade')

  // Mk I: capítulo 3
  event.shaped('kubejs:upgrade_torre_eficiencia_1', [
    ' G ',
    'SPS',
    ' G '
  ], { P: 'kubejs:placa_upgrade_torre', S: 'tfmg:steel_mechanism', G: 'minecraft:gunpowder' })
    .id('apocalypse:torre/eficiencia_1')
  event.shaped('kubejs:upgrade_torre_alcance_1', [
    ' L ',
    'GPG'
  ], { P: 'kubejs:placa_upgrade_torre', L: 'minecraft:spyglass', G: '#forge:glass' })
    .id('apocalypse:torre/alcance_1')
  // Mk II: capítulo 5 (Immersive Engineering)
  event.shapeless('kubejs:upgrade_torre_eficiencia_2', ['kubejs:upgrade_torre_eficiencia_1',
    '2x immersiveengineering:component_steel', 'immersiveengineering:component_electronic'])
    .id('apocalypse:torre/eficiencia_2')
  event.shapeless('kubejs:upgrade_torre_alcance_2', ['kubejs:upgrade_torre_alcance_1',
    '2x immersiveengineering:component_electronic', 'minecraft:spyglass'])
    .id('apocalypse:torre/alcance_2')
  // IA: capítulo 7 (Mekanism)
  event.shapeless('kubejs:upgrade_torre_ia', ['kubejs:placa_upgrade_torre', '2x #forge:circuits/advanced',
    'mekanism:alloy_infused', 'kubejs:nucleo_mutante'])
    .id('apocalypse:torre/ia')
  // Mk III: capítulos 7-8 (Mekanism / AE2)
  event.shapeless('kubejs:upgrade_torre_eficiencia_3', ['kubejs:upgrade_torre_eficiencia_2',
    '2x mekanism:alloy_reinforced', '#forge:circuits/advanced'])
    .id('apocalypse:torre/eficiencia_3')
  event.shapeless('kubejs:upgrade_torre_alcance_3', ['kubejs:upgrade_torre_alcance_2',
    'ae2:engineering_processor', '#forge:circuits/advanced'])
    .id('apocalypse:torre/alcance_3')
  // Auto Repair: capítulo 5 (Immersive Engineering), junto do Mk II; a bigorna é o "reparo"
  event.shapeless('kubejs:upgrade_torre_reparo', ['kubejs:placa_upgrade_torre', 'minecraft:anvil',
    '2x immersiveengineering:component_electronic', 'tfmg:steel_mechanism'])
    .id('apocalypse:torre/reparo')
})

ServerEvents.tags('block', event => {
  event.add('minecraft:mineable/pickaxe', TMS.ID)
})

// ---------- Comando de diagnóstico (op) ----------
// /torre_info <x> <y> <z>: estado de cada face, alvo, munição, energia e o último resultado do TaCZ.
ServerEvents.commandRegistry(event => {
  const { commands: Commands, arguments: Arguments } = event
  event.register(Commands.literal('torre_info').requires(s => s.hasPermission(2))
    .then(Commands.argument('pos', Arguments.BLOCK_POS.create(event)).executes(ctx => {
      try {
        var src = ctx.source
        var pos = Arguments.BLOCK_POS.getResult(ctx, 'pos')
        var opt = $TIMachine.ofMachine(src.level, pos)
        if (!opt.isPresent()) { src.sendFailure(Text.of(Text.translate('apocalypse.torre.no_tower_at', global.TR(pos)))); return 0 }
        var m = opt.get()
        var rt = tmsRt(m)
        var cfg = tmsCfg(m)
        var linhas = ['[Torre] ' + pos + ' ativa=' + rt.ativa + ' combate=' + rt.combate + ' alcance=' + rt.alcance +
          ' FE=' + m.getTraitByName('energy').storage.getEnergyStored() + ' FE/t=' + rt.feT.toFixed(1) +
          ' cfg=' + JSON.stringify(cfg) + ' upg=' + JSON.stringify(rt.upg) + ' dono=' + tmsDonoNome(m) + ' candidatos=' + rt.alvos.length]
        for (var i = 0; i < 4; i++) {
          var f = rt.faces[i]
          linhas.push('  ' + TMS.FACES[i].letra + ': ' + (TMS.ESTADOS[f.estado] || ['?'])[0] + ' arma=' + (f.info ? f.info.id : '-') +
            ' alvo=' + (f.alvo ? f.alvo.getType().toString() + '#' + f.alvo.getId() : '-') + ' yaw=' + f.yaw.toFixed(1) +
            ' pitch=' + f.pitch.toFixed(1) + ' reserva=' + f.reserva + ' ultimo=' + f.resultado +
          (f.info ? ' mag=' + f.info.ig.getCurrentAmmoCount(f.fp.getMainHandItem()) + '/' + f.info.cap : '') +
          (f.fp && !f.fp.getMainHandItem().isEmpty() ? ' dano=' + f.fp.getMainHandItem().getDamageValue() + '/' +
            f.fp.getMainHandItem().getMaxDamage() + ' desgaste=' + tmsDesgaste(f.fp.getMainHandItem(), 0) +
            (f.info && f.info.ig.hasHeatData(f.fp.getMainHandItem()) ? ' calor=' + f.info.ig.getHeatAmount(f.fp.getMainHandItem()) : '') : ''))
          // candidatos no setor desta face: v = visível, s = linha de fogo segura
          var piv = tmsPivo(m, i)
          var det = []
          rt.alvos.forEach(c => {
            var ang = tmsAngulos(piv, tmsPontoAlvo(c.e))
            if (!tmsNoSetor(i, ang) && !global.torreDebugSetor) return
            det.push(String(c.e.getType()).replace('minecraft:', '') + '(' + ang[0].toFixed(0) + '/' + ang[1].toFixed(0) + (tmsNoSetor(i, ang) ? '' : ' fora') +
              (f.fp ? (tmsVisivel(m, f.fp, piv, c.e) ? ' v' : ' -') + (tmsLinhaSegura(m, f.fp, piv, c.e) ? 's' : '-') : '') + ')')
          })
          if (global.torreDebugSetor && rt.alvos.length) {
            var pa = tmsPontoAlvo(rt.alvos[0].e)
            linhas.push('     dbg piv=' + piv + ' pa=' + pa + ' vx=' + tmsV(piv, 'x') + ' tipo=' + typeof tmsV(piv, 'x') + ' ey=' + rt.alvos[0].e.getY() + ' bb=' + rt.alvos[0].e.getBbHeight() + ' ang=' + JSON.stringify(tmsAngulos(piv, pa)) + ' dx=' + (tmsV(pa, 'x') - tmsV(piv, 'x')) + ' PI=' + TORRE_PI + ' sq=' + Math.sqrt(4) + ' at=' + Math.atan2(1, 2) + ' at2=' + Math.atan2(tmsV(pa, 'x') - tmsV(piv, 'x'), 2))
          }
          if (det.length) linhas.push('     setor: ' + det.join(' '))
        }
        linhas.forEach(l => { console.info(l); src.sendSuccess(Text.of(l), false) })
        return 1
      } catch (err) {
        console.error('[Torre] torre_info: ' + err)
        ctx.source.sendFailure(Text.of('erro: ' + err))
        return 0
      }
    })))
})
