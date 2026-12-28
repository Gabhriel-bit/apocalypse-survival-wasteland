// Apocalypse Survival - Projeto Lázaro (capítulos 9 e 10, 26.12.5.0). Tabelas e números: docs/LAZARO.md.
//
// Capítulo 9: amostras de tecido (Kit de Coleta + 6 classes de mutante) -> análise no Mekanism (lazaro_receitas.js)
//   -> Vacina Protótipo (cura hordes:infected, imunidade 20 min) -> triangulação (stage torre_3 + quest) ->
//   Sinal do Laboratório Zero (bússola apontando para as coordenadas, geradas por mundo).
// Capítulo 10: o Laboratório Zero (template NBT apocalypse:laboratorio_zero colocado quando um jogador chega perto)
//   -> Paciente Zero (mutantmonsters:mutant_zombie, vida virtual fixa, teto de dano por golpe e por segundo,
//   barra de boss, 3 fases) -> Amostra-Mãe -> Cura Definitiva (autocraft do AE2) -> O Último Amanhecer
//   (3 noites seguidas de horda máxima na base) -> imunidade permanente, título, troféu e Protocolo Tier 6 (NG+).
//
// O dano no chefe passa por global.apocLazaroDano, chamado do LivingDamageEvent (startup_scripts/lazaro_eventos.js).
// Sem UUIDs: o chefe e os lacaios são achados por varredura perto da arena (marca no persistentData).

const LZ_Attributes = Java.loadClass('net.minecraft.world.entity.ai.attributes.Attributes')
const LZ_AABB = Java.loadClass('net.minecraft.world.phys.AABB')
const LZ_BossEvent = Java.loadClass('net.minecraft.server.level.ServerBossEvent')
const LZ_BarColor = Java.loadClass('net.minecraft.world.BossEvent$BossBarColor')
const LZ_BarOverlay = Java.loadClass('net.minecraft.world.BossEvent$BossBarOverlay')
const LZ_Heightmap = Java.loadClass('net.minecraft.world.level.levelgen.Heightmap$Types')
const LZ_Random = Java.loadClass('java.util.Random')
const LZ_BlockPos = Java.loadClass('net.minecraft.core.BlockPos')
const LZ_ChunkPos = Java.loadClass('net.minecraft.world.level.ChunkPos')
const LZ_Efeitos = Java.loadClass('net.minecraftforge.registries.ForgeRegistries').MOB_EFFECTS
const LZ_RL = Java.loadClass('net.minecraft.resources.ResourceLocation')
const LZ_Hordas = Java.loadClass('net.smileycorp.hordes.hordeevent.capability.HordeSavedData')

// Math.PI dá NaN no Rhino deste KubeJS (testado no servidor); constante própria
const LZ_PI = 3.141592653589793

// ---------- números (docs/LAZARO.md) ----------
const PZ_VIDA = 12000            // vida virtual do Paciente Zero (fixa, fora da escala por dia)
const PZ_TETO_GOLPE = 60         // dano máximo por golpe (depois da armadura)
const PZ_TETO_SEGUNDO = 150      // dano máximo somado em 1 segundo (20 ticks)
const PZ_VIDA_REAL = 1000        // vida "de verdade" da entidade; a virtual é mapeada nela (barra e morte)
const PZ_DANO = 22               // dano do golpe (fases 1-2); fase 3 ganha Força II
const PZ_FASE2 = 0.66
const PZ_FASE3 = 0.33
const PZ_PUSTULAS = 4
const PZ_INFECCAO_TICKS = 2400   // fase 3: hordes:infected nível 3 por 2 min a cada golpe
const PZ_REVANCHE_TICKS = 24000  // depois de morto, revanche só depois de 1 dia
const LZ_DIST_MIN = 3500         // Laboratório Zero: 3500-4000 blocos do spawn
const LZ_DIST_MAX = 4000
const LZ_RAIO_COLOCA = 48        // coloca o template quando um jogador chega a 48 blocos
const LZ_RAIO_ARENA = 16         // o chefe nasce quando um jogador entra a 16 blocos do centro
const LZ_TEMPLATE = 'apocalypse:laboratorio_zero'
const LZ_TAM = 33                // template 33 x 16 x 33, piso na camada 1
const LZ_COLEIRA = 40            // o chefe volta ao centro se passar disto
const LZ_Y_PERDIDA = -60         // arena "colocada" com o terreno sem carregar (até a 26.12.7.0): ficou no fundo do mundo
const AM_RAIO_BASE = 128         // Último Amanhecer: o jogador tem que ficar a 128 blocos da base durante a noite
const AM_ONDAS = 10              // ondas por noite (uma a cada ~1000 ticks)
const AM_POR_ONDA = 30           // /hordes spawnWave 30 -> 300 zumbis por noite (teto de 250 vivos do The Hordes)
const AM_MUTANTES = 2            // mutantes grandes por onda, além da onda do The Hordes
const VAC_IMUNIDADE = 24000      // 20 min
const CURA_IMUNIDADE = 48000     // 2 dias do jogo

const LZ_CLASSES = {
  'mutantszombies:crawler': ['rastejante', 0.25],
  'mutantszombies:spitter': ['cuspidor', 0.25],
  'mutantszombies:blister_zombie': ['bolhoso', 0.25],
  'mutantszombies:split_head_zombie': ['cabeca_partida', 0.25],
  'mutantszombies:zombie_brute': ['brutamontes', 0.35],
  'mutantszombies:mutant_brute': ['brutamontes', 0.6],
  'mutantmonsters:mutant_zombie': ['gigante', 1.0],
  'mutantszombies:mutant_zombie': ['gigante', 1.0],
  'mutantszombies:rotten_mutant': ['gigante', 0.6]
}

let lzBarra = null
let lzTick = 0
// jogadores online + os que o teste do servidor de teste acrescenta (vazio no jogo)
let lzJogadoresExtra = []
function lzJogadores(server) {
  let l = []
  server.players.forEach(p => l.push(p))
  lzJogadoresExtra.forEach(p => { if (l.indexOf(p) < 0) l.push(p) })
  return l
}

function lzStage(player, stage, aviso) {
  if (player.stages.has(stage)) return false
  player.stages.add(stage)
  if (aviso) player.tell(Text.of(global.TR(aviso)))
  console.info('[Apocalypse] lázaro: stage ' + stage + ' -> ' + player.username)
  return true
}

// tempo do mundo em ticks (level.getGameTime() não resolve no Rhino; getLevelData() resolve)
function lzAgora(level) {
  return Number(level.getLevelData().getGameTime())
}

function lzEfeito(id) {
  return LZ_Efeitos.getValue(new LZ_RL(id))
}

// efeitos pela API (funciona também para quem não está na lista de jogadores, como o jogador de teste)
function lzInfecta(p, ticks, nivel) {
  p.potionEffects.add('hordes:infected', ticks, nivel, false, true)
}

function lzImuniza(p, ticks) {
  p.removeEffect(lzEfeito('hordes:infected'))
  p.potionEffects.add('hordes:immunity', ticks, 0, true, false)
}

function lzCmd(server, cmd) {
  server.runCommandSilent(cmd)
}

function lzTemItem(player, id) {
  let inv = player.inventory
  for (let i = 0; i < inv.getContainerSize(); i++) {
    let s = inv.getItem(i)
    if (!s.isEmpty() && String(s.getItem().id) == id) return s
  }
  return null
}

function lzDist2(x1, z1, x2, z2) {
  return (x1 - x2) * (x1 - x2) + (z1 - z2) * (z1 - z2)
}

// ---------- amostras ----------
EntityEvents.death(event => {
  let e = event.entity
  if (e.level.isClientSide()) return
  let player = event.source.player
  if (player != null) lzAmostra(e, player)
})

function lzAmostra(e, player) {
  let c = LZ_CLASSES[String(e.type)]
  if (!c) return
  let kit = lzTemItem(player, 'kubejs:kit_coleta')
  if (kit == null || Math.random() >= c[1]) return
  player.give(Item.of('kubejs:amostra_' + c[0]))
  kit.setDamageValue(kit.getDamageValue() + 1)
  if (kit.getDamageValue() >= kit.getMaxDamage()) {
    kit.shrink(1)
    player.tell(Text.of(Text.translate('apocalypse.avisos.the_sampling_kit_is_used_up')))
  }
  lzStage(player, 'amostra_' + c[0], null)
}

// ---------- vacina e cura ----------
function lzVacina(event, ticks, stage) {
  if (event.level.isClientSide()) return
  lzUsaVacina(event.player, event.item, ticks, stage)
  event.cancel()
}

function lzUsaVacina(p, item, ticks, stage) {
  lzImuniza(p, ticks)
  if (!p.isCreative()) item.shrink(1)
  p.addItemCooldown(item.getItem(), 40)
  p.tell(Text.of(Text.translate('apocalypse.avisos.the_infection_recedes_immunity_for_minutes', String(Math.round(ticks / 1200)))))
  lzStage(p, stage, null)
}
ItemEvents.rightClicked('kubejs:vacina_prototipo', event => lzVacina(event, VAC_IMUNIDADE, 'vacina_usada'))
ItemEvents.rightClicked('kubejs:cura_definitiva', event => lzVacina(event, CURA_IMUNIDADE, 'cura_usada'))

// ---------- Laboratório Zero: coordenadas ----------
function lzLab(server) {
  let pd = server.persistentData
  if (pd.getBoolean('apoc_lab_ok')) return [pd.getInt('apoc_lab_x'), pd.getInt('apoc_lab_z')]
  let level = server.overworld()
  let sp = level.getSharedSpawnPos()
  let rnd = new LZ_Random(level.getSeed() ^ 0x1A2A05E0)
  let x = 0
  let z = 0
  for (let i = 0; i < 24; i++) {
    let ang = rnd.nextDouble() * LZ_PI * 2
    let dist = LZ_DIST_MIN + rnd.nextDouble() * (LZ_DIST_MAX - LZ_DIST_MIN)
    x = Math.floor(sp.getX() + Math.cos(ang) * dist)
    z = Math.floor(sp.getZ() + Math.sin(ang) * dist)
    let bioma = ''
    try { bioma = String(level.getBiome(new LZ_BlockPos(x, 64, z)).unwrapKey().get().location()) } catch (e) { bioma = '' }
    if (bioma.indexOf('ocean') < 0 && bioma.indexOf('river') < 0) break
  }
  pd.putInt('apoc_lab_x', x)
  pd.putInt('apoc_lab_z', z)
  pd.putBoolean('apoc_lab_ok', true)
  console.info('[Apocalypse] lázaro: Laboratório Zero em ' + x + ', ' + z)
  return [x, z]
}

function lzBussola(server) {
  let c = lzLab(server)
  let nome = JSON.stringify({ translate: 'apocalypse.avisos.laboratory_zero_signal', color: 'aqua', italic: false })
  let lore = JSON.stringify({ text: 'X ' + c[0] + '  Z ' + c[1], color: 'gray', italic: false })
  return Item.of('minecraft:compass', '{LodestoneDimension:"minecraft:overworld",LodestoneTracked:0b,LodestonePos:{X:' + c[0] +
    ',Y:80,Z:' + c[1] + '},display:{Name:\'' + nome + '\',Lore:[\'' + lore + '\']}}')
}

// ---------- Laboratório Zero: arena ----------
// Terreno e entidades salvas já carregados até `raio` blocos do centro? Quem chega voando, por teleporte ou entrando no
// servidor aparece antes deles. Nesse intervalo getHeight devolve o fundo do mundo, "place template" recusa sem avisar
// e o chefe salvo no chunk ainda não aparece na busca.
function lzCarregado(level, raio) {
  let c = lzLab(level.server)
  for (let x = Math.floor((c[0] - raio) / 16); x <= Math.floor((c[0] + raio) / 16); x++) {
    for (let z = Math.floor((c[1] - raio) / 16); z <= Math.floor((c[1] + raio) / 16); z++) {
      if (!level.hasChunk(x, z) || !level.areEntitiesLoaded(new LZ_ChunkPos(x, z).toLong())) return false
    }
  }
  return true
}

function lzColocaArena(server, level) {
  let pd = server.persistentData
  let c = lzLab(server)
  let h = level.getHeight(LZ_Heightmap.MOTION_BLOCKING_NO_LEAVES, c[0], c[1])
  let x0 = c[0] - Math.floor(LZ_TAM / 2)
  let z0 = c[1] - Math.floor(LZ_TAM / 2)
  let y0 = h - 2
  lzCmd(server, 'execute in minecraft:overworld run place template ' + LZ_TEMPLATE + ' ' + x0 + ' ' + y0 + ' ' + z0)
  // fundação: preenche o vão embaixo do piso (terreno irregular)
  ;['minecraft:air', 'minecraft:water', 'minecraft:lava'].forEach(b => {
    lzCmd(server, 'execute in minecraft:overworld run fill ' + x0 + ' ' + (y0 - 8) + ' ' + z0 + ' ' + (x0 + LZ_TAM - 1) + ' ' + (y0 - 1) + ' ' +
      (z0 + LZ_TAM - 1) + ' minecraft:cobbled_deepslate replace ' + b)
  })
  let ok = String(level.getBlock(c[0], y0 + 1, c[1]).id) == 'minecraft:white_concrete'   // centro do piso do template
  pd.putBoolean('apoc_lab_colocado', ok)
  pd.putInt('apoc_lab_y', y0 + 2)
  console.info('[Apocalypse] lázaro: arena ' + (ok ? 'colocada' : 'FALHOU') + ' em ' + x0 + ' ' + y0 + ' ' + z0)
  return ok
}

function lzEntidadesArena(level, raio) {
  let c = lzLab(level.server)
  let y = level.server.persistentData.getInt('apoc_lab_y')
  return level.getEntitiesWithin(new LZ_AABB(c[0] - raio, y - 16, c[1] - raio, c[0] + raio, y + 32, c[1] + raio))
}

function lzAchaChefe(level) {
  let lista = lzEntidadesArena(level, 64)
  for (let i = 0; i < lista.size(); i++) {
    let e = lista.get(i)
    if (e.isAlive() && e.persistentData.getBoolean('apoc_pz')) return e
  }
  return null
}

// chefe ainda no mundo, mesmo morrendo (a animação de morte do mutante leva ~5 s)
function lzChefeNoMundo(level) {
  let lista = lzEntidadesArena(level, 64)
  for (let i = 0; i < lista.size(); i++) {
    let e = lista.get(i)
    if (!e.isRemoved() && e.persistentData.getBoolean('apoc_pz')) return true
  }
  return false
}

function lzContaMarcados(level, marca) {
  let lista = lzEntidadesArena(level, 64)
  let n = 0
  for (let i = 0; i < lista.size(); i++) {
    let e = lista.get(i)
    if (e.isAlive() && e.persistentData.getBoolean(marca)) n++
  }
  return n
}

function lzInvoca(level, id, x, y, z, pustula) {
  let e = level.createEntity(id)
  e.setPos(x, y, z)
  e.persistentData.putBoolean('apoc_pz_lacaio', true)
  if (pustula) {
    e.persistentData.putBoolean('apoc_pz_pustula', true)
    e.mergeNbt({ CustomName: JSON.stringify({ translate: 'apocalypse.avisos.pustule', color: 'gold' }), CustomNameVisible: true, PersistenceRequired: true, Glowing: true })
  }
  e.spawn()
  return e
}

function lzAnel(level, cx, y, cz, raio, n, ids, pustula) {
  for (let i = 0; i < n; i++) {
    let a = LZ_PI * 2 * i / n + Math.random() * 0.4
    lzInvoca(level, ids[i % ids.length], cx + Math.cos(a) * raio + 0.5, y, cz + Math.sin(a) * raio + 0.5, pustula)
  }
}

function lzSpawnChefe(server, level) {
  let c = lzLab(server)
  let y = server.persistentData.getInt('apoc_lab_y')
  let e = level.createEntity('mutantmonsters:mutant_zombie')
  e.setPos(c[0] + 0.5, y, c[1] + 0.5)
  let pd = e.persistentData
  pd.putBoolean('apoc_pz', true)
  pd.putBoolean('apoc_dif', true)        // fora da escala por dia e do sorteio de elites (dificuldade.js)
  pd.putDouble('pz_vida', PZ_VIDA)
  pd.putInt('pz_fase', 1)
  e.mergeNbt({
    Lives: 0, PersistenceRequired: true, CustomNameVisible: true,
    CustomName: JSON.stringify({ translate: 'apocalypse.avisos.patient_zero', color: 'dark_red', bold: true })
  })
  e.spawn()
  e.getAttribute(LZ_Attributes.MAX_HEALTH).setBaseValue(PZ_VIDA_REAL)
  e.getAttribute(LZ_Attributes.ATTACK_DAMAGE).setBaseValue(PZ_DANO)
  e.getAttribute(LZ_Attributes.KNOCKBACK_RESISTANCE).setBaseValue(1.0)
  e.getAttribute(LZ_Attributes.FOLLOW_RANGE).setBaseValue(48)
  e.setHealth(e.getMaxHealth())
  server.persistentData.putLong('apoc_pz_nasceu', lzAgora(level))
  lzJogadores(server).forEach(p => {
    if (lzDist2(p.x, p.z, c[0], c[1]) < 80 * 80) {
      lzCmd(server, 'title ' + p.username + ' title {"translate":"apocalypse.avisos.patient_zero","color":"dark_red","bold":true}')
      lzCmd(server, 'title ' + p.username + ' subtitle {"translate":"apocalypse.avisos.the_origin_of_it_all_has","color":"gray"}')
    }
  })
  console.info('[Apocalypse] lázaro: Paciente Zero nasceu (vida real ' + e.getMaxHealth() + ', virtual ' + PZ_VIDA + ')')
  return e
}

function lzObtemBarra(server) {
  if (lzBarra == null) {
    lzBarra = new LZ_BossEvent(Text.of(Text.translate('apocalypse.avisos.patient_zero')), LZ_BarColor.RED, LZ_BarOverlay.NOTCHED_10)
    lzBarra.setDarkenScreen(true)
  }
  return lzBarra
}

function lzAtualizaBarra(server, chefe) {
  let barra = lzObtemBarra(server)
  if (chefe == null) {
    barra.removeAllPlayers()
    return
  }
  let pd = chefe.persistentData
  let frac = Math.max(0, pd.getDouble('pz_vida') / PZ_VIDA)
  barra.setProgress(frac)
  let fase = pd.getInt('pz_fase')
  let protegido = fase == 2 && pd.getInt('pz_pustulas_vivas') > 0
  barra.setName(Text.of((protegido ? Text.translate('apocalypse.avisos.patient_zero_phase_shielded_by_the', global.TR(fase)) : Text.translate('apocalypse.avisos.patient_zero_phase', global.TR(fase)))))
  barra.setColor(fase == 3 ? LZ_BarColor.PURPLE : (protegido ? LZ_BarColor.YELLOW : LZ_BarColor.RED))
  lzJogadores(server).forEach(p => {
    if (p.level == chefe.level && lzDist2(p.x, p.z, chefe.x, chefe.z) < 80 * 80) barra.addPlayer(p)
    else barra.removePlayer(p)
  })
}

// fases e lacaios (a cada 10 ticks com jogador perto)
function lzCicloChefe(server, level, chefe, t) {
  let pd = chefe.persistentData
  let c = lzLab(server)
  let y = server.persistentData.getInt('apoc_lab_y')
  let frac = pd.getDouble('pz_vida') / PZ_VIDA
  let fase = pd.getInt('pz_fase')
  if (fase == 1 && frac <= PZ_FASE2) {
    pd.putInt('pz_fase', 2)
    lzAnel(level, c[0], y, c[1], 10, PZ_PUSTULAS, ['mutantszombies:blister_zombie'], true)
    lzAnel(level, c[0], y, c[1], 13, 10, ['minecraft:zombie', 'mutantszombies:zombie_brute', 'mutantszombies:crawler', 'hordes:zombie_player'], false)
    lzAvisa(server, chefe, '§6The pustules shield Patient Zero. Kill the ' + PZ_PUSTULAS + ' glowing pustules!')
    fase = 2
  } else if (fase == 2 && frac <= PZ_FASE3) {
    pd.putInt('pz_fase', 3)
    lzAnel(level, c[0], y, c[1], 12, 6, ['mutantszombies:mutant_brute', 'mutantszombies:spitter'], false)
    lzAvisa(server, chefe, '§5Patient Zero flies into a rage. Every hit infects you!')
    fase = 3
  }
  if (fase == 2) pd.putInt('pz_pustulas_vivas', lzContaMarcados(level, 'apoc_pz_pustula'))
  if (fase == 3 && t % 200 == 0) {
    chefe.potionEffects.add('minecraft:speed', 300, 1, false, false)
    chefe.potionEffects.add('minecraft:strength', 300, 1, false, false)
  }
  // fase 1: rastejantes e cuspidores a cada 15 s, no máximo 10 lacaios vivos
  if (fase == 1 && t % 300 == 0 && lzContaMarcados(level, 'apoc_pz_lacaio') < 10) {
    lzAnel(level, chefe.x, y, chefe.z, 6, 3, ['mutantszombies:crawler', 'mutantszombies:crawler', 'mutantszombies:spitter'], false)
  }
  // coleira: não sai da arena
  if (lzDist2(chefe.x, chefe.z, c[0], c[1]) > LZ_COLEIRA * LZ_COLEIRA) chefe.teleportTo(c[0] + 0.5, y, c[1] + 0.5)
}

function lzAvisa(server, chefe, msg) {
  lzJogadores(server).forEach(p => {
    if (p.level == chefe.level && lzDist2(p.x, p.z, chefe.x, chefe.z) < 80 * 80) p.tell(Text.of(global.TR(msg)))
  })
}

// quem causou o dano (DamageSource.getEntity() não resolve no Rhino; getActual() é do KubeJS)
function lzFonte(src) {
  try { return src.getActual() } catch (e) { }
  try { return src.actual } catch (e) { }
  return null
}

// dano no chefe (vida virtual) e do chefe (infecção na fase 3). Chamado do LivingDamageEvent (startup).
global.apocLazaroDano = event => {
  let alvo = event.getEntity()
  let fonte = lzFonte(event.getSource())
  if (alvo.persistentData.getBoolean('apoc_pz')) {
    pzRecebe(alvo, event)
  } else if (fonte != null && fonte.isLiving() && fonte.persistentData.getBoolean('apoc_pz') && alvo.isPlayer()) {
    if (fonte.persistentData.getInt('pz_fase') == 3) {
      lzInfecta(alvo, PZ_INFECCAO_TICKS, 2)
    }
  }
}

function pzRecebe(chefe, event) {
  let pd = chefe.persistentData
  if (pd.getInt('pz_fase') == 2 && pd.getInt('pz_pustulas_vivas') > 0) {
    event.setAmount(0)
    return
  }
  let t = lzAgora(chefe.level)
  if (t - pd.getLong('pz_janela') >= 20) {
    pd.putLong('pz_janela', t)
    pd.putDouble('pz_janela_dano', 0)
  }
  pd.putDouble('pz_bruto_total', pd.getDouble('pz_bruto_total') + event.getAmount())
  let dano = Math.min(event.getAmount(), PZ_TETO_GOLPE)
  dano = Math.max(0, Math.min(dano, PZ_TETO_SEGUNDO - pd.getDouble('pz_janela_dano')))
  pd.putDouble('pz_janela_dano', pd.getDouble('pz_janela_dano') + dano)
  let vida = pd.getDouble('pz_vida') - dano
  pd.putDouble('pz_vida', vida)
  pd.putDouble('pz_dano_total', pd.getDouble('pz_dano_total') + dano)
  if (vida <= 0) {
    event.setAmount(chefe.getHealth() + 1000)
    return
  }
  let real = chefe.getMaxHealth() * vida / PZ_VIDA
  event.setAmount(Math.max(0, chefe.getHealth() - real))
}

// morte do chefe: Amostra-Mãe para quem estiver perto
EntityEvents.death(event => {
  let e = event.entity
  if (e.level.isClientSide() || !e.persistentData.getBoolean('apoc_pz')) return
  let server = e.server
  server.persistentData.putLong('apoc_pz_morreu', lzAgora(e.level))
  server.persistentData.putInt('apoc_pz_mortes', server.persistentData.getInt('apoc_pz_mortes') + 1)
  let duracao = (lzAgora(e.level) - server.persistentData.getLong('apoc_pz_nasceu')) / 20
  console.info('[Apocalypse] lázaro: Paciente Zero morreu em ' + Math.round(duracao) + ' s')
  let quem = []
  lzJogadores(server).forEach(p => {
    if (p.level == e.level && lzDist2(p.x, p.z, e.x, e.z) <= 96 * 96) quem.push(p)
  })
  let matou = event.source.player
  if (matou != null && quem.indexOf(matou) < 0) quem.push(matou)
  quem.forEach(p => {
    p.give(Item.of('kubejs:amostra_mae'))
    lzStage(p, 'paciente_zero', '§4Patient Zero is down. §fYou collected the Mother Sample.')
    lzCmd(server, 'title ' + p.username + ' title {"translate":"apocalypse.avisos.mother_sample","color":"dark_red"}')
  })
  lzAtualizaBarra(server, null)
})

// ---------- O Último Amanhecer ----------
ItemEvents.rightClicked('kubejs:sinalizador_amanhecer', event => {
  if (event.level.isClientSide()) return
  if (amComeca(event.player) && !event.player.isCreative()) event.item.shrink(1)
  event.cancel()   // sempre por último: no KubeJS o cancel() corta a função ali mesmo
})

function amComeca(p) {
  let pd = p.server.persistentData
  if (pd.getBoolean('apoc_am_ativo')) {
    p.tell(Text.of(Text.translate('apocalypse.avisos.the_last_dawn_is_already_under')))
    return false
  }
  if (String(p.level.dimension) != 'minecraft:overworld') {
    p.tell(Text.of(Text.translate('apocalypse.avisos.only_in_the_overworld')))
    return false
  }
  pd.putBoolean('apoc_am_ativo', true)
  pd.putString('apoc_am_jogador', p.username)
  pd.putInt('apoc_am_x', Math.floor(p.x))
  pd.putInt('apoc_am_z', Math.floor(p.z))
  pd.putInt('apoc_am_noites', 0)
  pd.putInt('apoc_am_noite', -1)
  pd.putBoolean('apoc_am_falhou', false)
  lzStage(p, 'amanhecer_inicio', null)
  p.server.tell(Text.of(Text.translate('apocalypse.avisos.started_broadcasting_the_formula_of_the', global.TR(p.username))))
  return true
}

// quem começou o evento (online) ou null
function amJogador(server, nome) {
  let p = null
  lzJogadores(server).forEach(q => { if (q.username == nome) p = q })
  return p
}

// todos os jogadores online mais o dono do evento
function amTodos(server, p) {
  let l = []
  lzJogadores(server).forEach(q => l.push(q))
  if (p != null && l.indexOf(p) < 0) l.push(p)
  return l
}

function amHorda(p) {
  // getEvent(ServerPlayer) e getEvent(UUID): o Rhino acha ambíguo, então a assinatura vai explícita
  return LZ_Hordas.getData(p.server.overworld())['getEvent(net.minecraft.server.level.ServerPlayer)'](p)
}

function amFalha(server, motivo) {
  let pd = server.persistentData
  if (pd.getBoolean('apoc_am_falhou')) return
  pd.putBoolean('apoc_am_falhou', true)
  pd.putInt('apoc_am_noites', 0)
  server.tell(Text.of(Text.translate('apocalypse.avisos.the_broadcast_went_down_the_last', global.TR(motivo))))
}

function amCiclo(server, t) {
  let pd = server.persistentData
  if (!pd.getBoolean('apoc_am_ativo')) return
  let level = server.overworld()
  let dt = Number(level.getLevelData().getDayTime())
  let dia = Math.floor(dt / 24000)
  let hora = dt % 24000
  let nome = String(pd.getString('apoc_am_jogador'))
  let p = amJogador(server, nome)
  let noite = pd.getInt('apoc_am_noite')
  let noiteAgora = hora >= 13000 && hora < 23000
  // começo da noite
  if (noiteAgora && noite != dia) {
    pd.putInt('apoc_am_noite', dia)
    pd.putBoolean('apoc_am_falhou', false)
    pd.putInt('apoc_am_onda', 0)
    noite = dia
    server.tell(Text.of(Text.translate('apocalypse.avisos.night_of_3_of_the_last', global.TR(pd.getInt('apoc_am_noites') + 1))))
    if (p != null) {
      let h = amHorda(p)
      if (!h.isActive()) h.tryStartEvent(p, 10000, true)
    }
  }
  if (noite == dia && noiteAgora) {
    if (p == null) { amFalha(server, nome + ' left the game'); return }
    if (String(p.level.dimension) != 'minecraft:overworld' ||
      lzDist2(p.x, p.z, pd.getInt('apoc_am_x'), pd.getInt('apoc_am_z')) > AM_RAIO_BASE * AM_RAIO_BASE) {
      amFalha(server, nome + ' left the base')
      return
    }
    // ondas: uma a cada 1000 ticks da noite
    let onda = Math.floor((hora - 13000) / 1000)
    if (onda >= pd.getInt('apoc_am_onda') && pd.getInt('apoc_am_onda') < AM_ONDAS) {
      pd.putInt('apoc_am_onda', pd.getInt('apoc_am_onda') + 1)
      amHorda(p).spawnWave(p, AM_POR_ONDA)
      for (let i = 0; i < AM_MUTANTES; i++) {
        let a = Math.random() * LZ_PI * 2
        let x = p.x + Math.cos(a) * 40
        let z = p.z + Math.sin(a) * 40
        let y = level.getHeight(LZ_Heightmap.MOTION_BLOCKING_NO_LEAVES, Math.floor(x), Math.floor(z))
        let m = level.createEntity(i % 2 == 0 ? 'mutantmonsters:mutant_zombie' : 'mutantszombies:mutant_brute')
        m.setPos(x, y, z)
        m.spawn()
      }
    }
  }
  // amanheceu depois de uma noite do evento
  if (noite >= 0 && !noiteAgora && (dia > noite || hora >= 23000) && !pd.getBoolean('apoc_am_contada_' + noite)) {
    pd.putBoolean('apoc_am_contada_' + noite, true)
    if (p != null && amHorda(p).isActive()) amHorda(p).stopEvent(p, true)
    if (pd.getBoolean('apoc_am_falhou')) return
    let n = pd.getInt('apoc_am_noites') + 1
    pd.putInt('apoc_am_noites', n)
    amTodos(server, p).forEach(q => lzStage(q, 'amanhecer_' + n, null))
    server.tell(Text.of(Text.translate('apocalypse.avisos.dawn_breaks_night_of_3_of', global.TR(n))))
    if (n >= 3) amVitoria(server, nome, p)
  }
}

function amVitoria(server, nome, dono) {
  let pd = server.persistentData
  pd.putBoolean('apoc_am_ativo', false)
  pd.putBoolean('apoc_am_vencido', true)
  lzCmd(server, 'team add apoc_lazaro')
  lzCmd(server, 'team modify apoc_lazaro prefix {"text":"[Lazarus] ","color":"gold"}')
  amTodos(server, dono).forEach(p => {
    if (String(p.level.dimension) != 'minecraft:overworld') return
    if (lzDist2(p.x, p.z, pd.getInt('apoc_am_x'), pd.getInt('apoc_am_z')) > AM_RAIO_BASE * AM_RAIO_BASE * 4 && p.username != nome) return
    lzStage(p, 'amanhecer_ok', null)
    lzStage(p, 'imune_permanente', '§bYou are immune to the infection forever.')
    p.give(Item.of('kubejs:trofeu_lazaro'))
    p.give(Item.of('kubejs:protocolo_tier6'))
    lzCmd(server, 'team join apoc_lazaro ' + p.username)
    lzCmd(server, 'title ' + p.username + ' title {"translate":"apocalypse.avisos.the_last_dawn","color":"gold"}')
    lzCmd(server, 'title ' + p.username + ' subtitle {"translate":"apocalypse.avisos.the_cure_exists","color":"white"}')
  })
  server.tell(Text.of(Text.translate('apocalypse.avisos.the_last_dawn_has_come_the')))
}

// sem dormir durante o evento (pularia a noite)
BlockEvents.rightClicked(event => {
  if (!event.server || !event.server.persistentData.getBoolean('apoc_am_ativo')) return
  if (String(event.block.id).indexOf('_bed') < 0) return
  event.player.tell(Text.of(Text.translate('apocalypse.avisos.you_can_t_sleep_during_the')))
  event.cancel()
})

// ---------- NG+ ----------
ItemEvents.rightClicked('kubejs:protocolo_tier6', event => {
  let p = event.player
  if (event.level.isClientSide()) return
  if (!p.isShiftKeyDown()) p.tell(Text.of(Text.translate('apocalypse.avisos.crouch_and_click_again_to_turn')))
  else if (lzNgPlus(p) && !p.isCreative()) event.item.shrink(1)
  event.cancel()
})

function lzNgPlus(p) {
  let pd = p.server.persistentData
  if (pd.getBoolean('apoc_ng_plus')) {
    p.tell(Text.of(Text.translate('apocalypse.avisos.ng_is_already_on')))
    return false
  }
  pd.putBoolean('apoc_ng_plus', true)
  lzStage(p, 'ng_plus', null)
  p.server.tell(Text.of(Text.translate('apocalypse.avisos.ng_turned_on_by_tier_6', global.TR(p.username))))
  console.info('[Apocalypse] lázaro: NG+ ligado por ' + p.username)
  return true
}

// ---------- ciclo ----------
function lzCicloJogador(server, p) {
  // triangulação: a quest dá o stage lab_sinal; aqui vira bússola + coordenadas
  if (p.stages.has('lab_sinal') && !p.stages.has('lab_coordenadas')) {
    let c = lzLab(server)
    p.give(lzBussola(server))
    lzStage(p, 'lab_coordenadas', '§bSignal triangulated: §fLaboratory Zero at X ' + c[0] + ', Z ' + c[1] + '. The compass points there.')
  }
  if (p.stages.has('imune_permanente') && !p.hasEffect(lzEfeito('hordes:immunity'))) lzImuniza(p, -1)
}

function lzCicloLab(server, t) {
  let pd = server.persistentData
  if (!pd.getBoolean('apoc_lab_ok')) return
  let level = server.overworld()
  let c = lzLab(server)
  let perto = []
  lzJogadores(server).forEach(p => {
    if (p.level != level || !p.stages.has('lab_coordenadas')) return
    let d2 = lzDist2(p.x, p.z, c[0], c[1])
    if (d2 < LZ_RAIO_COLOCA * LZ_RAIO_COLOCA) {
      lzStage(p, 'lab_chegou', '§7You reached Laboratory Zero.')
      perto.push([p, d2])
    }
  })
  if (perto.length == 0) {
    if (lzBarra != null && t % 100 == 0) lzAtualizaBarra(server, lzAchaChefe(level))
    return
  }
  let perdida = pd.getBoolean('apoc_lab_colocado') && pd.getInt('apoc_lab_y') <= LZ_Y_PERDIDA
  if (perdida || !pd.getBoolean('apoc_lab_colocado')) {
    if (!lzCarregado(level, LZ_TAM / 2)) return
    let preso = perdida ? lzAchaChefe(level) : null
    if (preso != null) preso.discard()
    lzColocaArena(server, level)
    return
  }
  let chefe = lzAchaChefe(level)
  if (chefe == null && !lzChefeNoMundo(level) && lzCarregado(level, LZ_COLEIRA)) {
    // quem ainda não venceu o chefe aciona a luta ao entrar na arena; revanche (1 dia depois da última morte):
    // agachar a 3 blocos do centro
    let morto = pd.getInt('apoc_pz_mortes') > 0
    let revanche = morto && lzAgora(level) - pd.getLong('apoc_pz_morreu') > PZ_REVANCHE_TICKS
    let gatilho = false
    perto.forEach(pp => {
      if (pp[1] > LZ_RAIO_ARENA * LZ_RAIO_ARENA) return
      if (!pp[0].stages.has('paciente_zero')) gatilho = true
      else if (revanche && pp[1] < 9 && pp[0].isShiftKeyDown()) gatilho = true
    })
    if (gatilho) {
      chefe = lzSpawnChefe(server, level)
      perto.forEach(pp => lzStage(pp[0], 'lab_arena', null))
    }
  }
  if (chefe != null) {
    lzCicloChefe(server, level, chefe, t)
    lzAtualizaBarra(server, chefe)
  } else {
    lzAtualizaBarra(server, null)
  }
}

ServerEvents.tick(event => {
  lzTick++
  if (lzTick % 10 != 0) return
  let server = event.server
  lzCicloLab(server, lzTick)
  if (lzTick % 20 == 0) amCiclo(server, lzTick)
  if (lzTick % 40 == 0) lzJogadores(server).forEach(p => lzCicloJogador(server, p))
})

EntityEvents.death('minecraft:player', event => {
  let p = event.entity
  let pd = p.server.persistentData
  if (!pd.getBoolean('apoc_am_ativo') || String(pd.getString('apoc_am_jogador')) != p.username) return
  let hora = Number(p.server.overworld().getLevelData().getDayTime()) % 24000
  if (hora >= 13000 && hora < 23000) amFalha(p.server, p.username + ' died')
})

// Mundo que já venceu o Último Amanhecer antes da 26.12.6.1: o time guarda o prefixo antigo, em português
ServerEvents.loaded(event => {
  if (!event.server.persistentData.getBoolean('apoc_am_vencido')) return
  lzCmd(event.server, 'team modify apoc_lazaro prefix {"text":"[Lazarus] ","color":"gold"}')
})
