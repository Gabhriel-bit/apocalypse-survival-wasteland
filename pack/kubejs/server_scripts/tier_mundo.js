// Apocalypse Survival - "tier do mundo" do Apotheosis
// 26.12.5.0: tier = max(tier pelo dia, tier pelo progresso). Tabela em docs/PROGRESSAO.md.
//   pelo dia:       tier 1 (dia 0), 2 (dia 30), 3 (dia 90), 4 (dia 180), 5 (dia 300)
//   pelo progresso: tier 2 (capítulo 3 concluído), 3 (cap. 5), 4 (cap. 7), 5 (cap. 8)
//   O progresso é o do MUNDO: o maior capítulo que qualquer jogador já concluiu (progressao.js, nunca desce).
// Antes (até 26.12.4) o tier subia a cada 7 dias e chegava no 5 no dia 28 (~6–9 h de jogo).
// O Apotheosis do pack é o 7.4.8 (MC 1.20.1), que não tem World Tiers (eles só existem no Apotheosis 8.x,
// MC 1.21). No 7.x tudo o que é sorteado por raridade usa a SORTE do jogador (atributo minecraft:generic.luck):
//   - raridade dos itens afixados (loot e mobs que nascem com item afixado),
//   - qual boss/invasor nasce e a raridade dele e do equipamento,
//   - qual miniboss nasce e a raridade do item dele,
//   - raridade das gemas que caem dos monstros.
// O peso de cada raridade é  peso + qualidade × sorte  (common 400/0, uncommon 320/5, rare 150/10,
// epic 90/15, mythic 40/20). Este script imita os 5 World Tiers do Apotheosis 8 dando sorte a todo jogador
// conforme o tier:
//   Tier 1 Refúgio   sorte +0  -> mythic 4%,  epic 9%
//   Tier 2 Fronteira sorte +2  -> mythic 7%,  epic 11%
//   Tier 3 Ascensão  sorte +4  -> mythic 10%, epic 12,5%
//   Tier 4 Cume      sorte +6  -> mythic 12%, epic 14%
//   Tier 5 Pináculo  sorte +8  -> mythic 14%, epic 15%
//   Tier 6 Abismo    sorte +10 -> só com o NG+ ligado (Protocolo Tier 6, lazaro.js)
// Os bosses de superfície do Overworld têm raridade limitada a uncommon–rare pelos JSON do Apotheosis; épicos e
// míticos só no Nether e no End.
// A sorte também melhora um pouco o loot vanilla que usa "quality" (baús, pesca), como qualquer fonte de sorte.

const TIER_DIAS_INICIO = [0, 30, 90, 180, 300]      // dia em que começa cada tier (1..5)
const TIER_POR_CAPITULO = [[8, 5], [7, 4], [5, 3], [3, 2]]   // [capítulo concluído, tier]
const TIER_NOMES = ['Haven', 'Frontier', 'Ascent', 'Summit', 'Pinnacle', 'Abyss']
const TIER_SORTE = [0, 2, 4, 6, 8, 10]   // tier 6 = NG+ (Protocolo Tier 6, lazaro.js)
const TIER_MOD = 'apoc_tier_sorte'
const $TierUUID = Java.loadClass('java.util.UUID')
const $TierModifier = Java.loadClass('net.minecraft.world.entity.ai.attributes.AttributeModifier')
const $TierOperation = Java.loadClass('net.minecraft.world.entity.ai.attributes.AttributeModifier$Operation')
const $TierAttributes = Java.loadClass('net.minecraft.world.entity.ai.attributes.Attributes')
const TIER_UUID = $TierUUID.fromString('a9c3f0d2-7b41-4e8a-9a55-0c0de7d1e4a1')
let tierTick = 0

function tierDoDia(dia) {
  let tier = 1
  for (let i = 0; i < TIER_DIAS_INICIO.length; i++) {
    if (dia >= TIER_DIAS_INICIO[i]) tier = i + 1
  }
  return tier
}

function tierDoProgresso(server) {
  let cap = server.persistentData.getInt('apoc_cap_mundo')
  for (let i = 0; i < TIER_POR_CAPITULO.length; i++) {
    if (cap >= TIER_POR_CAPITULO[i][0]) return TIER_POR_CAPITULO[i][1]
  }
  return 1
}

// tier valendo agora (usado também pelo hud_dias.js)
function tierAtual(server) {
  if (server.persistentData.getBoolean('apoc_ng_plus')) return 6
  return Math.max(tierDoDia(tierDia(server)), tierDoProgresso(server))
}

function tierDia(server) {
  return Math.floor(Number(server.overworld().getDayTime()) / 24000)
}

function tierTexto(tier) {
  return tier + ' ' + TIER_NOMES[tier - 1]
}

// para o chat e o título: o nome no idioma do jogador
const TIER_CHAVES = ['apocalypse.avisos.tier_haven', 'apocalypse.avisos.tier_frontier', 'apocalypse.avisos.tier_ascent', 'apocalypse.avisos.tier_summit', 'apocalypse.avisos.tier_pinnacle', 'apocalypse.avisos.tier_abyss']
function tierNome(tier) {
  return Text.of(tier + ' ').append(Text.translate(TIER_CHAVES[tier - 1]))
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
  let tier = tierAtual(server)
  let pd = server.persistentData
  let antes = pd.contains('apoc_tier') ? pd.getInt('apoc_tier') : 0
  if (antes != tier) {
    pd.putInt('apoc_tier', tier)
    if (anunciar && antes > 0) {
      let subiu = tier > antes
      server.tell(Text.of((subiu ? (subiu ? Text.translate('apocalypse.avisos.the_world_just_got_more_dangerous', tierNome(tier), global.TR(tierSorte(tier))) : Text.translate('apocalypse.avisos.the_world_just_got_more_dangerous_2', tierNome(tier), global.TR(tierSorte(tier)))) : (subiu ? Text.translate('apocalypse.avisos.the_world_tier_dropped_tier_luck', tierNome(tier), global.TR(tierSorte(tier))) : Text.translate('apocalypse.avisos.the_world_tier_dropped_tier_luck_2', tierNome(tier), global.TR(tierSorte(tier)))))))
      if (subiu) {
        server.runCommandSilent('title @a subtitle {"translate":"apocalypse.avisos.world_tier","with":[{"text":"' + tier + ' ","extra":[{"translate":"' + TIER_CHAVES[tier - 1] + '"}]}],"color":"light_purple"}')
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
  event.player.tell(Text.of(Text.translate('apocalypse.avisos.world_tier_luck_it_goes_up', tierNome(tier), global.TR(tierSorte(tier)))))
})

PlayerEvents.respawned(event => { tierAplica(event.player, tierAtual(event.server)) })

ServerEvents.tick(event => {
  tierTick++
  if (tierTick % 40 != 0) return
  tierAtualiza(event.server, true)
})
