// Apocalypse Survival - Ammo Refill Card (upgrade dos terminais sem fio do AE2 e do AE2WTLib), 26.12.5.0.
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

  // Itens só de interface da tela de configuração (não aparecem no JEI nem no criativo). Mesma lista de
  // UI_ITENS em scripts/gen_ammo_refill_art.py (texturas) e AR_UI em server_scripts/ammo_refill.js.
  // o nome só aparece se o item sair da tela por algum comando; sem ele o KubeJS monta um pelo ID ("Ar Vazio")
  const ui = (id) => event.create(id).displayName('Ammo Refill Card').texture('kubejs:item/' + id).maxStackSize(64).tag('kubejs:ammo_refill_ui')
  ;['vazio', 'power_on', 'power_off', 'aviso_on', 'aviso_off', 'craft_on', 'craft_off',
    'modo_tudo', 'modo_hotbar', 'modo_arma', 'nivel', 'livre'].forEach(v => ui('ar_' + v))
  ;['t10', 't25', 't50', 't75', 'f50', 'f75', 'f100', 'r0', 'r64', 'r256', 'r1024'].forEach(v => ui('ar_sel_' + v))
})

StartupEvents.postInit(event => {
  const card = Item.of('kubejs:ammo_refill_card').getItem()
  const direto = t => AR_Upgrades.add(card, Item.of(t).getItem(), 1, 'gui.ae2.WirelessTerminals')
  direto('ae2:wireless_terminal')
  // AE2WTLib: o helper do próprio mod registra no Wireless Universal Terminal e em todos os terminais dele
  // (Wireless Crafting Terminal do AE2 e os de padrões, acesso e codificação), esperando o mod ficar pronto.
  if (Platform.isLoaded('ae2wtlib')) {
    try {
      Java.loadClass('de.mari_023.ae2wtlib.UpgradeHelper').addUpgradeToAllTerminals(card, 1)
      return
    } catch (e) {
      console.error('Ammo Refill Card: registro no AE2WTLib falhou (' + e + '), registrando direto')
      ;['ae2wtlib:wireless_universal_terminal', 'ae2wtlib:wireless_pattern_access_terminal',
        'ae2wtlib:wireless_pattern_encoding_terminal'].forEach(direto)
    }
  }
  direto('ae2:wireless_crafting_terminal')
})

StartupEvents.modifyCreativeTab('kubejs:tab', event => {
  event.remove('#kubejs:ammo_refill_ui')
  event.add('kubejs:ammo_refill_card')
})
