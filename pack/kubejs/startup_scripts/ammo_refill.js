// Apocalypse Survival - Ammo Refill Card (upgrade do Wireless Terminal do AE2), 26.12.5.0.
// O card é um UpgradeCardItem do próprio AE2 (tooltip "Compatível com" e slot de upgrade como os outros cards).
// Lógica (refil, tela, autocraft): server_scripts/ammo_refill.js. Texturas: scripts/gen_ammo_refill_art.py.
// Documentação: docs/AMMO_REFILL.md.

const AR_Upgrades = Java.loadClass('appeng.api.upgrades.Upgrades')
const AR_ItemProps = Java.loadClass('net.minecraft.world.item.Item$Properties')

StartupEvents.registry('item', event => {
  // Plano A: UpgradeCardItem do AE2. Se falhar, o card vira um item comum (plano B): o slot de upgrade do
  // terminal aceita qualquer item registrado com Upgrades.add, só some o tooltip automático do AE2.
  try {
    event.createCustom('ammo_refill_card', () => AR_Upgrades.createUpgradeCardItem(new AR_ItemProps()))
  } catch (e) {
    console.error('Ammo Refill Card: UpgradeCardItem falhou (' + e + '), usando item comum')
    event.create('ammo_refill_card').texture('kubejs:item/ammo_refill_card').maxStackSize(64)
  }

  // Itens só de interface da tela de configuração (não aparecem no JEI nem no criativo).
  const ui = (id) => event.create(id).texture('kubejs:item/' + id).maxStackSize(64).tag('kubejs:ammo_refill_ui')
  ui('ar_botao')
  ui('ar_ligado')
  ui('ar_desligado')
  ;['t10', 't25', 't50', 't75', 'f50', 'f75', 'f100', 'r0', 'r64', 'r256', 'r1024'].forEach(v => ui('ar_v_' + v))
  ;['ok', 'fora', 'sem'].forEach(v => ui('ar_s_' + v))
})

StartupEvents.postInit(event => {
  const card = Item.of('kubejs:ammo_refill_card').getItem()
  ;['ae2:wireless_terminal', 'ae2:wireless_crafting_terminal'].forEach(t => {
    AR_Upgrades.add(card, Item.of(t).getItem(), 1, 'gui.ae2.WirelessTerminals')
  })
})

StartupEvents.modifyCreativeTab('kubejs:tab', event => {
  event.remove('#kubejs:ammo_refill_ui')
  event.add('kubejs:ammo_refill_card')
})
