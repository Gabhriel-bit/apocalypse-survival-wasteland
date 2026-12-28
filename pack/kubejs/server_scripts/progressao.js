// Apocalypse Survival - progressão da campanha (26.12.5.0): stages das quests e rotas dos Projetos.
// Tabela completa em docs/PROGRESSAO.md.
//
// Stages = tags de entidade do jogador (o KubeJS usa TagWrapperStages e o FTB Library usa EntityTagStageProvider:
// os dois leem as mesmas tags, então o "gamestage" do FTB Quests enxerga o player.stages do KubeJS sem mod extra).
//
//   cidade              entrou num chunk de cidade do Lost Cities (Overworld ou dimensão lostcity)
//   predios_1/5/15/30   prédios limpos do Lost Souls (placar apoc_predios, ver ambientacao.js)
//   torre_1/torre_3     painéis de rádio diferentes usados em torres geradas (painel colocado por jogador não conta)
//   airdrop_1           um airdrop do Radio Towers caiu a até 160 blocos do jogador
//   dia_N               o jogador estava no mundo quando chegou o dia N (7, 8, 14, 28, 49, 70, 100, 150, 200, 300, 400)
//   elite_t1..elite_t5  matou uma elite do Champions daquele tier ou maior (elite_t3 dá também t1 e t2)
//   apoth_afixado       matou um mob com item afixado do Apotheosis
//   apoth_miniboss      matou um miniboss do Apotheosis (ou um boss, que vale mais)
//   apoth_boss          matou um boss/invasor do Apotheosis. No Overworld só nascem os bosses zumbis (regra onjoin
//                       do In Control), então a quest pede "boss zumbi" e qualquer boss que o jogador encontre vale.
//   expedicao_1000/2000 chegou a 1.000 / 2.000 blocos (na horizontal) do spawn do mundo, no Overworld
//   aviao               pilotou uma aeronave do Immersive Aircraft ou do Civilian Aviation
//   veiculo             dirigiu um carro do Ultimate Car Mod (item 231, fase B; o stage antigo do Immersive Vehicles
//                       saiu na 26.12.5.1 e voltou com o mesmo nome)
//   helicoptero         pilotou um helicóptero do Civilian Aviation (Dragonfly ou Ranger)
//   capN_ok             concluiu o capítulo N do livro (recompensa "gamestage" da quest final do capítulo)
//   lazaro_liberado     tem cap7_ok e cap8_ok: abre o arco final (feature/boss-final, capítulos 9-10)
//
// Rotas dos Projetos (todas valem para todo Projeto; nenhuma depende só de sorte):
//   1. recompensa garantida da quest que pede o Projeto (livro);
//   2. prédio limpo do Lost Souls: 30% de chance de um Projeto (sorteio abaixo);
//   3. airdrop: pool própria em kubejs/data/radiotowers/loot_tables/chests/airdrop_loot.json;
//   4. boss do Apotheosis (100%) e miniboss (35%);
//   5. receita de "redesenho" sem RNG e receita de cópia (server_scripts/projetos.js).
// O sorteio das rotas 2 e 4 só oferece Projetos já "liberados" pelo capítulo do jogador e dá peso 3 para os que ele
// ainda não recebeu.

const PROG_PREDIOS = [1, 5, 15, 30]
const PROG_DIAS = [7, 8, 14, 28, 49, 70, 100, 150, 200, 300, 400]
const PROG_EXPEDICAO = [1000, 2000]
const PROG_PREDIO_CHANCE_PROJETO = 0.30
const PROG_MINIBOSS_CHANCE_PROJETO = 0.35
const PROG_AIRDROP_RAIO = 160

// [id do Projeto, stage que libera (null = sempre)]
const PROG_PROJETOS = [
  ['kubejs:projeto_armas_t2', null],
  ['kubejs:projeto_refinaria', null],
  ['kubejs:projeto_alto_forno', 'cap2_ok'],
  ['kubejs:projeto_armas_t3', 'cap3_ok'],
  ['kubejs:projeto_mekanism', 'cap3_ok'],
  ['kubejs:projeto_armas_t4', 'cap5_ok'],
  ['kubejs:projeto_rede_me', 'cap5_ok'],
  ['kubejs:projeto_escavadeira', 'cap3_ok'],
  ['kubejs:projeto_torre', 'cap2_ok'],
  ['kubejs:projeto_oficina', 'cap3_ok'],
  ['kubejs:projeto_reforcador', 'cap3_ok']
]

const $ProgLostCities = (() => {
  try { return Java.loadClass('mcjty.lostcities.LostCities') } catch (e) { return null }
})()
let progErroCidade = false
let progTick = 0

function progStage(player, stage, aviso) {
  if (player.stages.has(stage)) return false
  player.stages.add(stage)
  if (aviso) player.tell(Text.of('§a✔ ').append(Text.of(global.TR(aviso)).gray()))
  console.info('[Apocalypse] stage ' + stage + ' -> ' + player.username)
  return true
}

function progDia(server) {
  return Math.floor(Number(server.overworld().getDayTime()) / 24000)
}

// ---------- Projetos: sorteio das rotas 2 e 4 ----------
function progSorteiaProjeto(player) {
  let pd = player.persistentData
  let recebidos = pd.contains('apoc_projetos') ? String(pd.getString('apoc_projetos')) : ''
  let opcoes = []
  let total = 0
  PROG_PROJETOS.forEach(p => {
    if (p[1] != null && !player.stages.has(p[1])) return
    let peso = recebidos.indexOf(p[0] + ';') >= 0 ? 1 : 3
    opcoes.push([p[0], peso])
    total += peso
  })
  let r = Math.random() * total
  for (let i = 0; i < opcoes.length; i++) {
    r -= opcoes[i][1]
    if (r < 0) return opcoes[i][0]
  }
  return opcoes[0][0]
}

function progDaProjeto(player, origem) {
  let id = progSorteiaProjeto(player)
  player.give(Item.of(id))
  let pd = player.persistentData
  let recebidos = pd.contains('apoc_projetos') ? String(pd.getString('apoc_projetos')) : ''
  if (recebidos.indexOf(id + ';') < 0) pd.putString('apoc_projetos', recebidos + id + ';')
  player.tell(Text.of('§b📜 ').append(Text.of(global.TR(origem)).aqua()).append(Text.of(': ').aqua()).append(Item.of(id).getHoverName()))
  console.info('[Apocalypse] projeto ' + id + ' -> ' + player.username + ' (' + origem + ')')
}

// ---------- Lost Souls: placar -> stages + Projeto ----------
function progPredios(server, player) {
  let sb = server.scoreboard
  let obj = sb.getObjective('apoc_predios')
  if (obj == null) return
  let nome = String(player.username)   // nome no placar = nome do perfil (getScoreboardName não existe no KubeJS)
  if (!sb.hasPlayerScore(nome, obj)) return
  let n = sb.getOrCreatePlayerScore(nome, obj).getScore()
  let pd = player.persistentData
  let visto = pd.getInt('apoc_predios_visto')
  if (n <= visto) return
  pd.putInt('apoc_predios_visto', n)
  for (let i = visto; i < n; i++) {
    if (Math.random() < PROG_PREDIO_CHANCE_PROJETO) progDaProjeto(player, 'Found in the cleared building')
  }
  PROG_PREDIOS.forEach(k => {
    if (n >= k) progStage(player, 'predios_' + k, k == 1 ? k + ' building cleared' : k + ' buildings cleared')
  })
}

// ---------- Lost Cities: chunk de cidade ----------
function progCidade(player) {
  if ($ProgLostCities == null || player.stages.has('cidade')) return
  let dim = String(player.level.dimension)
  if (dim != 'minecraft:overworld' && dim != 'lostcities:lostcity') return
  try {
    let info = $ProgLostCities.lostCitiesImp.getLostInfo(player.level)
    if (info == null) return
    let c = info.getChunkInfo(Math.floor(player.x) >> 4, Math.floor(player.z) >> 4)
    if (c != null && c.isCity()) progStage(player, 'cidade', 'You reached a ruined city')
  } catch (e) {
    if (!progErroCidade) {
      console.error('[Apocalypse] progressão: falha ao consultar o Lost Cities: ' + e)
      progErroCidade = true
    }
  }
}

// ---------- distância do spawn, dias, veículos, capítulos ----------
function progCiclo(server, player) {
  progPredios(server, player)
  progCidade(player)
  let dia = progDia(server)
  PROG_DIAS.forEach(d => { if (dia >= d) progStage(player, 'dia_' + d, null) })
  if (String(player.level.dimension) == 'minecraft:overworld') {
    let spawn = server.overworld().getSharedSpawnPos()
    let dx = player.x - spawn.x
    let dz = player.z - spawn.z
    let dist = Math.sqrt(dx * dx + dz * dz)
    PROG_EXPEDICAO.forEach(k => {
      if (dist >= k) progStage(player, 'expedicao_' + k, 'Expedition: ' + k + ' blocks from spawn')
    })
  }
  let v = player.vehicle
  if (v != null) {
    let t = String(v.type)
    if (t.indexOf('immersive_aircraft:') == 0) progStage(player, 'aviao', 'First flight')
    if (t.indexOf('civilian_aviation:') == 0) progStage(player, 'aviao', 'First flight')
    if (t.indexOf('civilian_aviation:bell') == 0) progStage(player, 'helicoptero', 'First helicopter flight')
    if (t == 'car:car') progStage(player, 'veiculo', 'On the road')
  }
  // quest "Planta técnica": qualquer Projeto no inventário (o FTB Quests sem mod de filtro só aceita um item exato)
  if (!player.stages.has('projeto_1')) {
    let inv = player.inventory
    for (let i = 0; i < inv.getContainerSize(); i++) {
      let s = inv.getItem(i)
      if (!s.isEmpty() && s.hasTag('kubejs:projetos')) { progStage(player, 'projeto_1', null); break }
    }
  }
  if (player.stages.has('cap7_ok') && player.stages.has('cap8_ok')) {
    progStage(player, 'lazaro_liberado', null)
  }
  progMundoAtualiza(server, player)
  progTorre(player)
}

// Progresso do MUNDO (usado pelo tier_mundo.js): o maior capítulo concluído por qualquer jogador. Nunca desce.
function progMundoAtualiza(server, player) {
  let cap = 0
  for (let n = 10; n >= 0; n--) {
    if (player.stages.has('cap' + n + '_ok')) { cap = n; break }
  }
  let pd = server.persistentData
  if (cap > pd.getInt('apoc_cap_mundo')) {
    pd.putInt('apoc_cap_mundo', cap)
    console.info('[Apocalypse] progresso do mundo: capítulo ' + cap + ' (' + player.username + ')')
  }
}

// ---------- Radio Towers: painel de rádio ----------
const PROG_TAREFA_TORRE = '398E570D9EA839F9'          // catadores.snbt
const PROG_Quests = Java.loadClass('dev.ftb.mods.ftbquests.quest.ServerQuestFile')

// Quem usa o painel antes de fazer as missões anteriores fica com o avanço guardado, mas no modo "linear" do livro o FTB Quests
// nunca o revê: a missão ficava em 1 de 1, aberta para sempre, e nem outra torre a fechava. Aqui ela se cumpre quando chega a vez.
function progTorre(player) {
  if (!player.stages.has('torre_1')) return
  let q = PROG_Quests.INSTANCE
  if (q == null) return
  let t = q.get(q.parseCodeString(PROG_TAREFA_TORRE))
  if (t == null) return
  let d = q['getOrCreateTeamData(net.minecraft.world.entity.Entity)'](player)
  if (d.isCompleted(t) || Number(d.getProgress(t)) < Number(t.getMaxProgress()) || !d.areDependenciesComplete(t.getQuest())) return
  d.markTaskCompleted(t)
}

BlockEvents.placed('radiotowers:radio_panel', event => {
  let pd = event.server.persistentData
  let k = event.block.dimension + '@' + event.block.x + ',' + event.block.y + ',' + event.block.z + ';'
  pd.putString('apoc_paineis_jogador', String(pd.getString('apoc_paineis_jogador')) + k)
})

BlockEvents.rightClicked('radiotowers:radio_panel', event => {
  let player = event.player
  if (player == null || String(event.hand) != 'MAIN_HAND') return
  let k = event.block.dimension + '@' + event.block.x + ',' + event.block.y + ',' + event.block.z + ';'
  if (String(event.server.persistentData.getString('apoc_paineis_jogador')).indexOf(k) >= 0) return
  let pd = player.persistentData
  let usados = String(pd.getString('apoc_paineis'))
  if (usados.indexOf(k) >= 0) return
  usados += k
  pd.putString('apoc_paineis', usados)
  let n = usados.split(';').length - 1
  // a missão "Torre de rádio" olha a estrutura radiotowers:radiotower: a torre do início e a do segundo modelo não são essa estrutura, e o painel vale igual
  if (n == 1 && player.server) player.server.runCommandSilent('ftbquests change_progress ' + player.username + ' complete ' + PROG_TAREFA_TORRE)
  progStage(player, 'torre_1', 'Radio tower activated (' + n + ')')
  if (n >= 3) progStage(player, 'torre_3', '3 radio towers activated: the signal can be triangulated')
})

EntityEvents.spawned('radiotowers:airdropentity', event => {
  let e = event.entity
  let server = e.server
  if (server == null) return
  server.players.forEach(p => {
    if (p.level != e.level) return
    let dx = p.x - e.x
    let dz = p.z - e.z
    if (dx * dx + dz * dz <= PROG_AIRDROP_RAIO * PROG_AIRDROP_RAIO) progStage(p, 'airdrop_1', 'Airdrop on the way')
  })
})

// ---------- mortes: elites, Apotheosis ----------
EntityEvents.death(event => {
  let entity = event.entity
  if (entity.level.isClientSide()) return
  let player = event.source.player
  if (player == null) return
  progMorte(entity, player)
})

function progMorte(entity, player) {
  let tier = lootTierChampion(entity)
  for (let t = 1; t <= tier && t <= 5; t++) progStage(player, 'elite_t' + t, t == tier ? 'Tier ' + t + ' elite killed' : null)
  let fd = lootForgeData(entity)
  if (fd != null && fd.contains('apoth.boss')) {
    progStage(player, 'apoth_boss', 'Apotheosis boss killed')
    progStage(player, 'apoth_miniboss', null)
    progStage(player, 'apoth_afixado', null)
    progDaProjeto(player, 'Blueprint found on the boss')
  } else if (fd != null && fd.contains('apoth.miniboss')) {
    progStage(player, 'apoth_miniboss', 'Apotheosis miniboss killed')
    progStage(player, 'apoth_afixado', null)
    if (Math.random() < PROG_MINIBOSS_CHANCE_PROJETO) progDaProjeto(player, 'Blueprint found on the miniboss')
  } else if (lootTemAfixo(entity)) {
    progStage(player, 'apoth_afixado', 'Mob with Apotheosis affix gear killed')
  }
}

PlayerEvents.loggedIn(event => { progCiclo(event.server, event.player) })

ServerEvents.tick(event => {
  progTick++
  if (progTick % 40 != 0) return
  event.server.players.forEach(p => progCiclo(event.server, p))
  event.server.players.forEach(p => sucControla(p))       // sujeira_servidor.js
})
