// Apocalypse Survival - Amuleto de Alerta (26.12.6.0).
// Item do slot "Amuleto" (charm) do Curios. Só com ele equipado aparece o painel "Caution / Noise / Light" do Mob
// Senses (o desenho do painel fica em mob_senses_hud.js; sem o amuleto o painel fica escondido).
//
// Apotheosis 7.4.8 não conhece os slots do Curios: os afixos e as gemas só valem na armadura e nas mãos. Este script:
//  1) registra a categoria de saque "apocalypse:amuleto" só para este item (raridade, afixos, sockets e gemas na
//     Mesa de Reforja, na mesa de ferreiro e no Sigilo de Socket como qualquer item do Apotheosis);
//  2) passa os atributos dos afixos e das gemas para o slot do Curios (CurioAttributeModifierEvent), com UUID por slot;
//  3) passa as habilidades (redução de dano e efeitos ao levar dano/atacar), que o Apotheosis só lê da armadura e das
//     mãos (LivingHurtEvent no servidor).
// A categoria não tem slot do vanilla: segurar o amuleto na mão não dá bônus nenhum.
// Os afixos e as gemas que aceitam "apocalypse:amuleto" estão em kubejs/data/apotheosis (scripts/gen_amuleto_apotheosis.py).
// Só 1 amuleto por jogador (o pack tem 2 slots de amuleto: kubejs/data/apocalypse/curios/slots/charm.json).
// Receita: server_scripts/amuleto_alerta.js. Teste: test/server/kubejs/server_scripts/zz_teste_amuleto.js.
// Dentro de funções e eventos é var, não const/let (Rhino: "redeclaration of var" em funções chamadas várias vezes).

const AMULETO_ID = 'kubejs:amuleto_alerta'
const AMULETO_CATEGORIA = 'apocalypse:amuleto'

StartupEvents.registry('item', event => {
  event.create('amuleto_alerta')
    .displayName('Caution Charm')
    .texture('kubejs:item/amuleto_alerta')
    .maxStackSize(1)
    .rarity('uncommon')
    .tag('curios:charm')
    .tooltip(Text.translate('apocalypse.objetos.a_microphone_a_photocell_and_a'))
    .tooltip(Text.translate('apocalypse.objetos.in_a_charm_slot_curios_shows'))
    .tooltip(Text.translate('apocalypse.objetos.the_panel_stays_hidden_without_it'))
    .tooltip(Text.translate('apocalypse.objetos.takes_apotheosis_rarity_affixes_sockets_and'))
})

const AM = {
  ok: false,
  falhou: false,
  item: null,
  cat: null,
  proxy: null,
  C: null
}

function amCarregar() {
  if (AM.ok) return true
  if (AM.falhou) return false
  try {
    AM.C = {
      Curios: Java.loadClass('top.theillusivec4.curios.api.CuriosApi'),
      AffixHelper: Java.loadClass('dev.shadowsoffire.apotheosis.adventure.affix.AffixHelper'),
      SocketHelper: Java.loadClass('dev.shadowsoffire.apotheosis.adventure.socket.SocketHelper'),
      LootCategory: Java.loadClass('dev.shadowsoffire.apotheosis.adventure.loot.LootCategory'),
      EquipmentSlot: Java.loadClass('net.minecraft.world.entity.EquipmentSlot'),
      Modifier: Java.loadClass('net.minecraft.world.entity.ai.attributes.AttributeModifier'),
      UUID: Java.loadClass('java.util.UUID'),
      Result: Java.loadClass('net.minecraftforge.eventbus.api.Event$Result')
    }
    AM.item = Item.of(AMULETO_ID).getItem()
    // As botas de ferro emprestam a categoria "boots" (slot dos pés) para o AttributeAffix montar o modificador; o
    // modificador final é recriado com o UUID do slot do Curios.
    AM.proxy = Item.of('minecraft:iron_boots', '{affix_data:{}}')
    AM.ok = true
    return true
  } catch (e) {
    AM.falhou = true
    console.error('Amuleto de Alerta: classes do Curios/Apotheosis não carregaram: ' + e)
    return false
  }
}

// A categoria precisa existir antes de o servidor ler os afixos e as gemas (datapack); o item precisa existir para o
// Ingredient (o teste do Ingredient é Java puro, sem chamar o Rhino a cada LootCategory.forItem).
StartupEvents.postInit(event => {
  try {
    if (!amCarregar()) return
    if (AM.C.LootCategory.byId(AMULETO_CATEGORIA) == null) {
      AM.cat = AM.C.LootCategory.register(null, AMULETO_CATEGORIA, Ingredient.of(AMULETO_ID), AM.C.LootCategory.NONE.getSlots())
    } else {
      AM.cat = AM.C.LootCategory.byId(AMULETO_CATEGORIA)
    }
    console.info('Amuleto de Alerta: categoria do Apotheosis ' + AMULETO_CATEGORIA + ' registrada')
  } catch (e) {
    console.error('Amuleto de Alerta: falha ao registrar a categoria do Apotheosis: ' + e)
  }
})

function amEhAmuleto(stack) {
  return stack != null && !stack.isEmpty() && AM.item != null && stack.getItem() == AM.item
}

// Amuletos nos slots do Curios: lista JS de { stack, slot, index } (vazia se o Curios não respondeu).
// Só os slots que aceitam o amuleto ("charm" pela tag; "curio" é o slot genérico; "tool_belt" é o cinto de aparelhos). Percorre à mão: findCurios(Item)
// é ambíguo para o Rhino e o mapa getCurios() é imutável (o Rhino não consegue iterar).
const AM_SLOTS = ['charm', 'curio', 'tool_belt']
function amEquipados(entity) {
  var saida = []
  if (entity == null || !amCarregar()) return saida
  var opt = AM.C.Curios.getCuriosInventory(entity).resolve()
  if (!opt.isPresent()) return saida
  for (var k = 0; k < AM_SLOTS.length; k++) {
    var sh = opt.get().getStacksHandler(AM_SLOTS[k])
    if (!sh.isPresent()) continue
    var pilhas = sh.get().getStacks()
    for (var i = 0; i < pilhas.getSlots(); i++) {
      var st = pilhas.getStackInSlot(i)
      if (amEhAmuleto(st)) saida.push({ stack: st, slot: AM_SLOTS[k], index: i })
    }
  }
  return saida
}

// Usado pelo painel do Mob Senses (cliente) e pelo teste (servidor).
global.amuletoAlertaEquipado = function (entity) {
  return amEquipados(entity).length > 0
}

// UUID estável (o Curios tira e põe os modificadores pelo UUID). Só o tamanho da chave conta, e não as letras: duas gemas do mesmo atributo, no mesmo
// amuleto ou em dois, ficam com o mesmo UUID e vale uma só. Sempre foi assim no jogo; misturar as letras faria as gemas somarem, o que muda o equilíbrio.
function amHash32(s, semente) {
  var h = semente >>> 0
  for (var i = 0; i < s.length; i++) h = Math.imul(h, 16777619) >>> 0
  return h
}
function amUuid(chave) {
  var hex = ''
  var sementes = [2166136261, 3735928559, 305419896, 2654435769]
  for (var i = 0; i < 4; i++) hex += ('00000000' + amHash32(chave, sementes[i]).toString(16)).slice(-8)
  return AM.C.UUID.fromString(hex.substring(0, 8) + '-' + hex.substring(8, 12) + '-' + hex.substring(12, 16) + '-' + hex.substring(16, 20) + '-' + hex.substring(20, 32))
}

// Chama cb(atributo, modificador, chave) para cada atributo dos afixos e das gemas do amuleto.
function amModificadores(stack, cb) {
  var afixos = AM.C.AffixHelper.getAffixes(stack)
  var it = afixos.values().iterator()
  while (it.hasNext()) {
    var inst = it.next()
    if (!inst.isValid()) continue
    var chave = 'afixo/' + inst.affix().getId()
    inst.affix().get().addModifiers(AM.proxy, inst.rarity().get(), inst.level(), AM.C.EquipmentSlot.FEET, (attr, mod) => cb(attr, mod, chave))
  }
  var gemas = AM.C.SocketHelper.getGems(stack)
  for (var i = 0; i < gemas.size(); i++) {
    var gi = gemas.get(i)
    if (!gi.isValid()) continue
    var bonus = gi.gem().get().getBonus(gi.cat(), gi.rarity().get())
    if (!bonus.isPresent()) continue
    var chave = 'gema/' + i
    bonus.get().addModifiers(gi.gemStack(), gi.rarity().get(), (attr, mod) => cb(attr, mod, chave))
  }
}
global.amuletoAlertaModificadores = function (stack) {
  var saida = []
  if (!amCarregar() || !amEhAmuleto(stack)) return saida
  amModificadores(stack, (attr, mod, chave) => saida.push({ attr: attr, mod: mod, chave: chave }))
  return saida
}

// 2) atributos no slot do Curios
ForgeEvents.onEvent('top.theillusivec4.curios.api.event.CurioAttributeModifierEvent', event => {
  try {
    var stack = event.getItemStack()
    if (!amCarregar() || !amEhAmuleto(stack)) return
    var base = String(event.getUuid())
    var n = 0
    amModificadores(stack, (attr, mod, chave) => {
      n++
      event.addModifier(attr, new AM.C.Modifier(amUuid(base + '/' + chave + '/' + n), mod.getName(), mod.getAmount(), mod.getOperation()))
    })
  } catch (e) {
    console.error('Amuleto de Alerta: atributos do Apotheosis no slot do Curios falharam: ' + e)
  }
})

// 3) habilidades: redução de dano e efeitos ao levar dano (vítima com amuleto) e ao atacar (atacante com amuleto)
ForgeEvents.onEvent('net.minecraftforge.event.entity.living.LivingHurtEvent', event => {
  try {
    if (AM.falhou) return
    var vitima = event.getEntity()
    var src = event.getSource()
    var atacante = src.getActual() // DamageSource.getEntity() no KubeJS
    var vitimaJogador = vitima != null && vitima.isPlayer()
    var atacanteJogador = atacante != null && atacante.isPlayer() && atacante != vitima
    if (!vitimaJogador && !atacanteJogador) return
    if (vitimaJogador) {
      var lista = amEquipados(vitima)
      if (lista.length > 0) {
        var dano = event.getAmount()
        for (var k = 0; k < lista.length; k++) {
          var stack = lista[k].stack
          var gemas = AM.C.SocketHelper.getGems(stack)
          dano = gemas.onHurt(src, vitima, dano)
          if (atacante != null && atacante.isLiving()) gemas.doPostHurt(vitima, atacante)
          var it = AM.C.AffixHelper.getAffixes(stack).values().iterator()
          while (it.hasNext()) {
            var inst = it.next()
            if (!inst.isValid()) continue
            dano = inst.onHurt(src, vitima, dano)
            if (atacante != null && atacante.isLiving()) inst.doPostHurt(vitima, atacante)
          }
        }
        event.setAmount(dano)
      }
    }
    if (atacanteJogador && vitima != null) {
      var lista = amEquipados(atacante)
      for (var k = 0; k < lista.length; k++) {
        var stack = lista[k].stack
        AM.C.SocketHelper.getGems(stack).doPostAttack(atacante, vitima)
        var it = AM.C.AffixHelper.getAffixes(stack).values().iterator()
        while (it.hasNext()) {
          var inst = it.next()
          if (inst.isValid()) inst.doPostAttack(atacante, vitima)
        }
      }
    }
  } catch (e) {
    console.error('Amuleto de Alerta: habilidades do Apotheosis falharam: ' + e)
  }
})

// Só 1 amuleto por jogador (os afixos somariam nos 2 slots de amuleto).
ForgeEvents.onEvent('top.theillusivec4.curios.api.event.CurioEquipEvent', event => {
  try {
    if (!amCarregar() || !amEhAmuleto(event.getStack())) return
    var ctx = event.getSlotContext()
    var lista = amEquipados(ctx.entity())
    for (var k = 0; k < lista.length; k++) {
      if (lista[k].slot != String(ctx.identifier()) || lista[k].index != ctx.index()) {
        event.setResult(AM.C.Result.DENY)
        return
      }
    }
  } catch (e) {
    console.error('Amuleto de Alerta: checagem de 1 por jogador falhou: ' + e)
  }
})
