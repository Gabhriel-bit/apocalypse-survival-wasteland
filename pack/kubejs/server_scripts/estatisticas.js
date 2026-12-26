// Apocalypse Survival - Estatísticas do jogador (26.12.6.0): os valores.
// A tela (client_scripts/estatisticas.js) pede pelo canal apoc_stats enquanto está aberta; aqui o servidor lê os
// atributos, o Legendary Survival Overhaul, as estatísticas do vanilla e a progressão do pack e responde só para quem
// pediu. A lista e os textos ficam em startup_scripts/estatisticas.js (global.ESTATISTICAS).
// Resposta: { <id>: número ou texto, <id>_b: valor base do atributo (só quando é diferente do valor) }.
// Se uma estatística falhar (mod atualizado), só ela some da resposta (a tela mostra "-") e o erro sai uma vez no log.
// Usa DIF_ZUMBIS, difBonusAtual (dificuldade.js) e tierAtual (tier_mundo.js). Dentro de funções é var (Rhino).

const $EstForge = Java.loadClass('net.minecraftforge.registries.ForgeRegistries')
const $EstRL = Java.loadClass('net.minecraft.resources.ResourceLocation')
const $EstRegistros = Java.loadClass('net.minecraft.core.registries.BuiltInRegistries')
const $EstStats = Java.loadClass('net.minecraft.stats.Stats')
const $EstRegras = Java.loadClass('dev.shadowsoffire.attributeslib.api.ALCombatRules')
const $EstLso = Java.loadClass('sfiomn.legendarysurvivaloverhaul.util.CapabilityUtil')
const $EstParte = Java.loadClass('sfiomn.legendarysurvivaloverhaul.api.bodydamage.BodyPartEnum')
const EST_DIA = 24000
const EST_INTERVALO = 5   // ticks mínimos entre duas respostas para o mesmo jogador
const EST_MOLHADO_MAX = 400 // WetnessCapability.WETNESS_LIMIT
const EST_DISTANCIAS = ['walk', 'sprint', 'crouch', 'swim', 'walk_on_water', 'walk_under_water', 'climb', 'fall', 'fly',
  'aviate', 'horse', 'boat', 'minecart', 'pig', 'strider']
const EST_RESISTENCIA = { head: 'head', chest: 'chest', right_arm: 'right_arm', left_arm: 'left_arm', right_leg: 'legs',
  left_leg: 'legs', right_foot: 'feet', left_foot: 'feet' }
const EST = { erros: {}, ultimo: {}, attr: {}, custom: {}, zumbis: null }

function estErro(id, e) {
  if (EST.erros[id]) return
  EST.erros[id] = true
  console.error('Estatísticas: ' + id + ': ' + e)
}

function estInst(player, id) {
  if (EST.attr[id] === undefined) EST.attr[id] = $EstForge.ATTRIBUTES.getValue(new $EstRL(id))
  return EST.attr[id] == null ? null : player.getAttribute(EST.attr[id])
}

function estAttr(player, id) {
  var inst = estInst(player, id)
  return inst == null ? 0 : Number(inst.getValue())
}

function estNum(v) {
  return String(Math.round(v * 10) / 10)
}

// O registro das estatísticas compara o ResourceLocation por identidade: precisa ser o objeto do próprio registro
function estCustom(player, nome) {
  if (!EST.custom[nome]) EST.custom[nome] = $EstStats.CUSTOM.get($EstRegistros.CUSTOM_STAT.get(new $EstRL('minecraft', nome)))
  return Number(player.getStats().get(EST.custom[nome]))
}

function estDiaMundo(server) {
  return Math.floor(Number(server.overworld().getDayTime()) / EST_DIA)
}

// ---------- dias desde a última morte ----------
// O dia em que a vida atual começou fica nos dados do servidor (dormir pula a noite, então o contador de ticks do
// vanilla ficaria atrás do calendário). Para quem já jogava antes desta versão, o ponto de partida é estimado.
function estVidas(server) {
  var pd = server.persistentData
  if (!pd.contains('apoc_vida')) pd.put('apoc_vida', NBT.compoundTag())
  return pd.getCompound('apoc_vida')
}

function estDiaInicio(server, player) {
  var vidas = estVidas(server)
  var chave = String(player.getUuid())
  if (vidas.contains(chave)) return vidas.getInt(chave)
  var hoje = estDiaMundo(server)
  var ticks = estCustom(player, 'time_since_death')
  var inicio = Math.max(0, hoje - Math.floor(ticks / EST_DIA))
  // nunca morreu e jogou boa parte dos dias deste mundo: está vivo desde o dia 0
  if (estCustom(player, 'deaths') == 0 && ticks >= hoje * EST_DIA * 0.4) inicio = 0
  vidas.putInt(chave, inicio)
  return inicio
}

EntityEvents.death('minecraft:player', event => {
  if (event.entity.level.isClientSide()) return
  estVidas(event.server).putInt(String(event.entity.getUuid()), estDiaMundo(event.server))
})

PlayerEvents.loggedIn(event => {
  try { estDiaInicio(event.server, event.player) } catch (e) { estErro('dias_vivo', e) }
})

// ---------- valores que não são um atributo puro ----------
function estZumbis(player) {
  if (EST.zumbis == null) {
    EST.zumbis = []
    Object.keys(DIF_ZUMBIS).forEach(id => {
      var rl = new $EstRL(id)
      if ($EstForge.ENTITY_TYPES.containsKey(rl)) EST.zumbis.push($EstForge.ENTITY_TYPES.getValue(rl))
    })
  }
  var st = player.getStats()
  var n = 0
  for (var i = 0; i < EST.zumbis.length; i++) n += Number(st.getKilled(EST.zumbis[i]))
  return n
}

function estTemp(v) {
  var nome = v < 7.5 ? 'Freezing' : v < 15 ? 'Cold' : v < 25 ? 'Normal' : v < 32.5 ? 'Hot' : 'Overheat'
  return estNum(v) + '°C ' + nome
}

function estMembro(player, nome) {
  return Number($EstLso.getBodyDamageCapability(player).getBodyPartHealthRatio($EstParte.get(nome))) * 100
}

// valor de um atributo de arma do TaCZ (o GunsmithLib só põe o valor base com uma arma na mão)
function estArma(player, id, mult, sufixo) {
  if (!estTemArma(player)) return 'No gun'
  return estNum(estAttr(player, id) * mult) + sufixo
}

function estTemArma(player) {
  return String(player.getMainHandItem().getId()) == 'tacz:modern_kinetic_gun'
}

const EST_CALC = {
  bala: p => estArma(p, 'gunsmithlib:bullet_damage', 1, ''),
  cabeca: p => estArma(p, 'gunsmithlib:headshot_multiplier', 100, '%'),
  bala_perfura: p => estArma(p, 'gunsmithlib:armor_piercing_ratio', 100, '%'),
  rpm: p => estArma(p, 'gunsmithlib:rpm', 1, ' RPM'),
  vida: p => estNum(Number(p.getHealth())) + ' / ' + estNum(Number(p.getMaxHealth())),
  absorcao: p => Number(p.getAbsorptionAmount()),
  reducao: p => {
    var armadura = estAttr(p, 'minecraft:generic.armor')
    if (armadura <= 0) return 0
    return (1 - Number($EstRegras.getArmorDamageReduction(10, armadura, estAttr(p, 'minecraft:generic.armor_toughness')))) * 100
  },
  fome: p => Number(p.getFoodData().getFoodLevel()) + ' / 20',
  saturacao: p => Number(p.getFoodData().getSaturationLevel()),
  sede: p => Number($EstLso.getThirstCapability(p).getHydrationLevel()) + ' / 20',
  sede_sat: p => Number($EstLso.getThirstCapability(p).getSaturationLevel()),
  temp: p => estTemp(Number($EstLso.getTempCapability(p).getTemperatureLevel())),
  temp_alvo: p => estTemp(Number($EstLso.getTempCapability(p).getTargetTemperatureLevel())),
  molhado: p => Number($EstLso.getWetnessCapability(p).getWetness()) * 100 / EST_MOLHADO_MAX,
  dias_vivo: (p, s) => Math.max(0, estDiaMundo(s) - estDiaInicio(s, p)),
  dia: (p, s) => estDiaMundo(s),
  zumbis: p => estZumbis(p),
  mobs: p => estCustom(p, 'mob_kills'),
  mortes: p => estCustom(p, 'deaths'),
  dano_causado: p => Math.round(estCustom(p, 'damage_dealt') / 10),
  dano_sofrido: p => Math.round(estCustom(p, 'damage_taken') / 10),
  distancia: p => {
    var cm = 0
    EST_DISTANCIAS.forEach(d => { cm += estCustom(p, d + '_one_cm') })
    return cm < 100000 ? Math.round(cm / 100) + ' m' : estNum(cm / 100000) + ' km'
  },
  tempo: p => {
    var min = Math.floor(estCustom(p, 'play_time') / 1200)
    return min < 60 ? min + ' min' : Math.floor(min / 60) + 'h ' + (min % 60) + 'min'
  },
  nivel: p => Number(p.experienceLevel),
  tier: (p, s) => tierAtual(s) + ' / 6',
  z_vida: (p, s) => difBonusAtual(s)[0] * 100,
  z_dano: (p, s) => difBonusAtual(s)[1] * 100
}
Object.keys(EST_RESISTENCIA).forEach(m => { EST_CALC['m_' + m] = p => estMembro(p, m) })

// Todos os valores do jogador. Usado também pelo autoteste (test-kit).
function estCalcula(player, server) {
  var r = {}
  global.ESTATISTICAS.GRUPOS.forEach(g => g.itens.forEach(it => {
    var id = it[0]
    try {
      if (it[2] == 'a') return // Mob Senses: só o cliente sabe
      if (EST_CALC[id]) r[id] = EST_CALC[id](player, server)
      if (!it[4]) return
      var inst = estInst(player, it[4])
      if (inst == null) { if (!EST_CALC[id]) estErro(id, 'o jogador não tem o atributo ' + it[4]); return }
      var v = Number(inst.getValue()) * it[5]
      var b = Number(inst.getBaseValue()) * it[5]
      if (!EST_CALC[id]) r[id] = v
      if (Math.abs(v - b) > 0.005 && r[id] != 'No gun') { r[id + '_b'] = b; r[id + '_v'] = v }
    } catch (e) { estErro(id, e) }
  }))
  Object.keys(EST_RESISTENCIA).forEach(m => {
    try {
      var res = estAttr(player, 'legendarysurvivaloverhaul:body_resistance') +
        estAttr(player, 'legendarysurvivaloverhaul:' + EST_RESISTENCIA[m] + '_resistance')
      r['m_' + m + '_r'] = res * 100
    } catch (e) { estErro('resistência ' + m, e) }
  })
  return r
}

NetworkEvents.dataReceived(global.ESTATISTICAS.CANAL, event => {
  var p = event.player
  var chave = String(p.getUuid())
  var agora = Number(event.server.getTickCount())
  var antes = EST.ultimo[chave]
  if (antes !== undefined && agora >= antes && agora - antes < EST_INTERVALO) return
  EST.ultimo[chave] = agora
  try {
    p.sendData(global.ESTATISTICAS.CANAL, estCalcula(p, event.server))
  } catch (e) { estErro('resposta', e) }
})
