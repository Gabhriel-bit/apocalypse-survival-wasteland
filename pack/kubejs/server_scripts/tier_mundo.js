// Apocalypse Survival - "tier do mundo" do Apotheosis, sobe a cada 7 dias
// O Apotheosis do pack é o 7.4.8 (MC 1.20.1), que não tem World Tiers (eles só existem no Apotheosis 8.x,
// MC 1.21). No 7.x tudo o que é sorteado por raridade usa a SORTE do jogador (atributo minecraft:generic.luck):
//   - raridade dos itens afixados (loot e mobs que nascem com item afixado),
//   - qual boss/invasor nasce e a raridade dele e do equipamento,
//   - qual miniboss nasce e a raridade do item dele,
//   - raridade das gemas que caem dos monstros.
// O peso de cada raridade é  peso + qualidade × sorte  (common 400/0, uncommon 320/5, rare 150/10,
// epic 90/15, mythic 40/20). Este script imita os 5 World Tiers do Apotheosis 8 dando sorte a todo jogador
// conforme o dia do mundo (o mesmo "Dia N" do HUD e do The Hordes): sobe junto com cada horda (dias 7, 14, 21, 28).
//   Tier 1 Refúgio   (dias 0–6)   sorte +0  -> mythic 4%,  epic 9%
//   Tier 2 Fronteira (dias 7–13)  sorte +2  -> mythic 7%,  epic 11%
//   Tier 3 Ascensão  (dias 14–20) sorte +4  -> mythic 10%, epic 12,5%
//   Tier 4 Cume      (dias 21–27) sorte +6  -> mythic 12%, epic 14%
//   Tier 5 Pináculo  (dia 28+)    sorte +8  -> mythic 14%, epic 15%
// Os bosses de superfície do Overworld têm raridade limitada a uncommon–rare pelos JSON do Apotheosis; épicos e
// míticos só no Nether e no End.
// A sorte também melhora um pouco o loot vanilla que usa "quality" (baús, pesca), como qualquer fonte de sorte.

const TIER_DIAS = 7
const TIER_NOMES = ['Refúgio', 'Fronteira', 'Ascensão', 'Cume', 'Pináculo']
const TIER_SORTE = [0, 2, 4, 6, 8]
const TIER_MOD = 'apoc_tier_sorte'
const $TierUUID = Java.loadClass('java.util.UUID')
const $TierModifier = Java.loadClass('net.minecraft.world.entity.ai.attributes.AttributeModifier')
const $TierOperation = Java.loadClass('net.minecraft.world.entity.ai.attributes.AttributeModifier$Operation')
const $TierAttributes = Java.loadClass('net.minecraft.world.entity.ai.attributes.Attributes')
const TIER_UUID = $TierUUID.fromString('a9c3f0d2-7b41-4e8a-9a55-0c0de7d1e4a1')
let tierTick = 0

function tierDoDia(dia) {
  return Math.min(Math.floor(dia / TIER_DIAS), TIER_NOMES.length - 1) + 1
}

function tierDia(server) {
  return Math.floor(Number(server.overworld().getDayTime()) / 24000)
}

function tierTexto(tier) {
  return tier + ' ' + TIER_NOMES[tier - 1]
}

function tierSorte(tier) {
  return TIER_SORTE[tier - 1]
}

// aplica (ou corrige) a sorte do tier no jogador; transitório: some ao morrer/relogar e volta no próximo ciclo
function tierAplica(player, tier) {
  let inst = player.getAttribute($TierAttributes.LUCK)
  if (inst == null) return
  let valor = tierSorte(tier)
  let atual = inst.getModifier(TIER_UUID)
  if (atual != null && atual.getAmount() == valor) return
  if (atual != null) inst.removeModifier(TIER_UUID)
  if (valor > 0) inst.addTransientModifier(new $TierModifier(TIER_UUID, TIER_MOD, valor, $TierOperation.ADDITION))
}

function tierAtualiza(server, anunciar) {
  let tier = tierDoDia(tierDia(server))
  let pd = server.persistentData
  let antes = pd.contains('apoc_tier') ? pd.getInt('apoc_tier') : 0
  if (antes != tier) {
    pd.putInt('apoc_tier', tier)
    if (anunciar && antes > 0) {
      let subiu = tier > antes
      server.tell(Text.of((subiu ? '§6§l☣ O mundo ficou mais perigoso! ' : '§e☣ O tier do mundo baixou. ') +
        '§r§dTier ' + tierTexto(tier) + '§7 — sorte +' + tierSorte(tier) +
        ': afixos, gemas e chefes do Apotheosis mais raros.'))
      if (subiu) {
        server.runCommandSilent('title @a subtitle {"text":"Tier do mundo ' + tierTexto(tier) + '","color":"light_purple"}')
        server.runCommandSilent('title @a title {"text":"☣","color":"gold"}')
      }
    }
    console.info('[Apocalypse] tier do mundo: ' + antes + ' -> ' + tier)
  }
  server.players.forEach(p => tierAplica(p, tier))
  return tier
}

ServerEvents.loaded(event => { tierAtualiza(event.server, false) })

PlayerEvents.loggedIn(event => {
  let tier = tierAtualiza(event.server, false)
  event.player.tell(Text.of('§dTier do mundo ' + tierTexto(tier) + '§7 (sorte +' + tierSorte(tier) +
    '). Sobe a cada ' + TIER_DIAS + ' dias, junto com as hordas.'))
})

PlayerEvents.respawned(event => { tierAplica(event.player, tierDoDia(tierDia(event.server))) })

ServerEvents.tick(event => {
  tierTick++
  if (tierTick % 40 != 0) return
  tierAtualiza(event.server, true)
})
