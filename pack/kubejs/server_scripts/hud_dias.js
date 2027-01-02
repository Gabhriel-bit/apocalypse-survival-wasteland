// Apocalypse Survival - HUD de dias (Painter do KubeJS, lado direito da tela, escala 0,7)
// Mostra "Dia X", "Próxima horda: dia Y" (Y = próximo múltiplo de 7), o bônus atual dos zumbis
// (difBonus do dificuldade.js: curva até o dia 400) e o tier do mundo do Apotheosis (tierAtual do tier_mundo.js:
// o maior entre o tier pelo dia e o tier pelo progresso do livro) e a dificuldade do Improved Mobs (o contador
// "Difficulty" dele, que ficava sobreposto ao painel do Mob Senses, está desligado em config/improvedmobs/client.toml).
// Antes era o sidebar do scoreboard, que o vanilla não escala; o Painter desenha com escala própria (HUD_ESCALA).
// Coerente com The Hordes (hordeSpawnDays=7, hordeSpawnVariation=0, hordeEventByPlayerTime=false):
// o The Hordes conta o dia como floor(dayTime / 24000) e a horda começa às 18000 (meia-noite) do dia múltiplo de 7.
// Contador de dias no canto superior direito, logo abaixo do minimapa do Xaero (Painter do KubeJS).
// O número do dia é desenhado aqui (o Day Count saiu do pack no item 231, fase B).
// Premissa de posição: minimapa do Xaero com tamanho e escala automáticos (padrão). Nesse modo o minimapa e as
// coordenadas embaixo dele terminam em ~0,29 x altura da tela em 1920x1080 e ~0,31 em 1280x720, em qualquer escala de
// GUI. O "Dia X" vai em 0,325 x altura e o painel logo abaixo dele (26.12.6.0: antes o "Dia" ia em 0,30 e encostava nas
// coordenadas em 720p, e o painel ia em 0,40 sem relação com o "Dia"). Com ícone de efeito no canto superior direito o
// Xaero desce o minimapa uma fila de ícones (só efeitos bons ou só ruins) ou duas (bons e ruins); o "Dia" e o painel
// descem junto (hudEfeitos, conferido a cada 2 s como o resto do HUD).
// Fundo do painel (26.12.6.0): margem HUD_MARGEM igual nos 4 lados e largura pela maior linha. As larguras vêm da fonte
// vanilla, que o resource pack Apocalypse Survival - Interface traz. Se o jogador usa outra fonte, client_scripts/hud_dias_cliente.js
// mede as linhas com a fonte dele (canal apoc_hud) e corrige só a largura do fundo no próprio cliente.
// Com o cinto (global.CINTURON, startup_scripts/cinturon.js) nada disto é desenhado: dia, horda e ameaça estão no rádio. Daqui só saem
// os dados que ele lê. Desenhar e o cliente apagar depois fazia o painel piscar a cada golpe que mudava os efeitos.
// Nada de variáveis do Painter ($x) nos objetos: variável que o cliente não definiu derruba o jogo ao desenhar.

const HUD_OBJ = 'apoc_hud' // objetivo do scoreboard antigo (removido ao carregar o mundo)
const HORDE_DAYS = 7
const DAY_LENGTH = 24000
const HUD_ESCALA = 0.7          // 30% menor que o texto normal (o sidebar antigo era escala 1)
const HUD_LINHA = 10            // espaçamento das linhas em pixels de texto (antes da escala)
const HUD_MARGEM = 3            // margem do fundo em volta do texto, igual nos 4 lados (pixels de GUI)
const HUD_BORDA = 2             // distância do fundo até a borda direita da tela (pixels de GUI)
const HUD_DIA_ESCALA = 1.5
const HUD_DIA_TOPO = 0.325      // "Dia X": fração da altura da tela, abaixo das coordenadas do minimapa
const HUD_PAINEL_DESCE = 9 * HUD_DIA_ESCALA + 6 // painel logo abaixo do "Dia X" (linha de 9 px x 1,5 + 6 de folga)
const HUD_FILA_EFEITO = 26      // uma fila de ícones de efeito do vanilla, em pixels de GUI
const HUD_TITULO = '§c§l☣ Apocalypse Survival'
const HUD_IM_DIFICULDADE = (() => {
  try { return Java.loadClass('io.github.flemmli97.improvedmobs.difficulty.DifficultyData') } catch (e) { return null }
})()
let hudTick = 0
let hudLines = []
let hudPaintedDay = -1
const hudEfeitosPintado = {} // uuid -> deslocamento dos efeitos com que o "Dia" e o painel foram desenhados

// Largura dos caracteres na fonte vanilla (px, já com o 1 px vazio depois da letra; tirada dos arquivos da fonte do
// 1.20.1, com o ☣ do unifont); o resto = 6. Negrito: +1 em todo caractere, espaço inclusive.
const HUD_LARGURA = (() => {
  const m = {}
  const grupos = {
    2: "!',.:;i|", 3: '`lí', 4: ' "()*I[]t{}Í', 5: '<>fk', 7: '@~', 8: '☣'
  }
  Object.keys(grupos).forEach(w => grupos[w].split('').forEach(c => { m[c] = Number(w) }))
  return m
})()

function hudLargura(texto) {
  var w = 0
  var negrito = false
  for (var i = 0; i < texto.length; i++) {
    var c = texto.charAt(i)
    if (c === '§' && i + 1 < texto.length) {
      var f = texto.charAt(++i).toLowerCase()
      if (f === 'l') negrito = true
      else if (f === 'r' || '0123456789abcdef'.indexOf(f) >= 0) negrito = false
      continue
    }
    w += (HUD_LARGURA[c] || 6) + (negrito ? 1 : 0)
  }
  return w
}

// Quanto o Xaero desce o minimapa por causa dos ícones de efeito (pixels de GUI): fila dos bons e/ou dos ruins.
function hudEfeitos(player) {
  var bom = false
  var ruim = false
  try {
    var it = player.getActiveEffects().iterator()
    while (it.hasNext()) {
      var e = it.next()
      if (!e.showIcon()) continue
      if (e.getEffect().isBeneficial()) bom = true
      else ruim = true
    }
  } catch (err) {
    return 0
  }
  return ((bom ? 1 : 0) + (ruim ? 1 : 0)) * HUD_FILA_EFEITO
}

function hudTopo(efeitos, desce) {
  return '$screenH * ' + HUD_DIA_TOPO + ' + ' + (efeitos + desce)
}

function hudDificuldadeIM(server) {
  if (HUD_IM_DIFICULDADE == null) return null
  try {
    return Number(HUD_IM_DIFICULDADE.get(server).getDifficulty())
  } catch (e) {
    return null
  }
}

function paintDay(player, day, efeitos) {
  if (global.CINTURON) return
  player.paint({
    apoc_dia: {
      type: 'text',
      text: '§eDay §f' + day,
      alignX: 'right',
      alignY: 'top',
      x: -6,
      y: hudTopo(efeitos, 0),
      scale: HUD_DIA_ESCALA,
      shadow: true,
      draw: 'ingame'
    }
  })
}

// Painel: fundo escuro translúcido (como o sidebar), faixa do título um pouco mais escura e as linhas por cima.
// Medidas em pixels de GUI. A largura de cada letra já inclui 1 px vazio depois dela e a linha tem 8 px de altura
// (7 + 1 da perna do g/p/y); com o texto em HUD_ESCALA a parte visível tem (maior - 1) x escala de largura e
// (linhas - 1) x HUD_LINHA x escala + 8 x escala de altura. O fundo é essa caixa mais HUD_MARGEM de cada lado.
function hudPaintPainel(player, lines, efeitos) {
  var todas = [HUD_TITULO].concat(lines)
  var maior = 0
  todas.forEach(l => { maior = Math.max(maior, hudLargura(l)) })
  var lh = HUD_LINHA * HUD_ESCALA
  var w = (maior - 1) * HUD_ESCALA + 2 * HUD_MARGEM
  var h = (todas.length - 1) * lh + 8 * HUD_ESCALA + 2 * HUD_MARGEM
  var y = hudTopo(efeitos, HUD_PAINEL_DESCE)
  if (!global.CINTURON) player.paint({
    apoc_hud_fundo: { type: 'rectangle', alignX: 'right', alignY: 'top', x: -HUD_BORDA, y: y, w: w, h: h, color: 0x4C000000, draw: 'ingame' },
    apoc_hud_titulo: {
      type: 'rectangle', alignX: 'right', alignY: 'top', x: -HUD_BORDA, y: y, w: w,
      h: HUD_MARGEM + (lh + 8 * HUD_ESCALA) / 2, color: 0x33000000, draw: 'ingame' // até o meio do vão entre o título e a 2ª linha
    },
    apoc_hud: {
      type: 'text', textLines: todas, alignX: 'right', alignY: 'top', x: -(HUD_BORDA + HUD_MARGEM - HUD_ESCALA),
      y: y + ' + ' + HUD_MARGEM, scale: HUD_ESCALA, lineSpacing: HUD_LINHA, shadow: false, draw: 'ingame'
    }
  })
  // para o cliente conferir com a fonte que ele usa (hud_dias_cliente.js); sem o script do cliente, nada muda
  player.sendData('apoc_hud', { linhas: todas, largura: maior, escala: HUD_ESCALA, margem: HUD_MARGEM })
}

function nextHordeDay(day) {
  if (day > 0 && day % HORDE_DAYS == 0) return day // horda é hoje à noite
  return (Math.floor(day / HORDE_DAYS) + 1) * HORDE_DAYS
}

function hudLinhas(server) {
  const day = Math.floor(Number(server.overworld().getDayTime()) / DAY_LENGTH)
  const next = nextHordeDay(day)
  const b = difBonusAtual(server)
  const tier = tierAtual(server)
  const lines = [
    '§eDay §f' + day,
    next == day ? '§4§lHORDE TONIGHT!' : '§cNext horde: §fday ' + next,
    '§7Zombies: §f+' + Math.round(b[0] * 100) + '% health +' + Math.round(b[1] * 100) + '% damage'
  ]
  const dif = hudDificuldadeIM(server)
  if (dif != null) lines.push('§6Difficulty: §f' + dif.toFixed(1))
  lines.push('§dTier ' + tierTexto(tier) + ' §7(luck +' + tierSorte(tier) + ')')
  return { day: day, lines: lines }
}

function updateHud(server) {
  var r = hudLinhas(server)
  var diaMudou = r.day != hudPaintedDay
  var linhasMudaram = String(r.lines) != String(hudLines)
  server.players.forEach(p => {
    var ef = hudEfeitos(p)
    var uuid = String(p.getUuid())
    var efMudou = hudEfeitosPintado[uuid] !== ef
    if (diaMudou || efMudou) paintDay(p, r.day, ef)
    if (linhasMudaram || (efMudou && !global.CINTURON)) hudPaintPainel(p, r.lines, ef)
    hudEfeitosPintado[uuid] = ef
  })
  hudPaintedDay = r.day
  hudLines = r.lines
}

// Mundo de versões antigas: tira o sidebar do scoreboard (o HUD agora é o Painter)
function hudRemoveSidebar(server) {
  server.runCommandSilent('scoreboard objectives setdisplay sidebar')
  if (server.scoreboard.getObjective(HUD_OBJ) != null) server.runCommandSilent('scoreboard objectives remove ' + HUD_OBJ)
}

ServerEvents.loaded(event => {
  hudLines = []
  hudPaintedDay = -1
  // Só zumbis: sem phantoms (insônia) e sem patrulhas de pillagers
  event.server.runCommandSilent('gamerule doInsomnia false')
  event.server.runCommandSilent('gamerule doPatrolSpawning false')
  // Sem vendedor ambulante. A gente da história usa o mesmo corpo, mas é personas.js quem a cria: não depende desta regra
  event.server.runCommandSilent('gamerule doTraderSpawning false')
  hudRemoveSidebar(event.server)
  updateHud(event.server)
})

PlayerEvents.loggedIn(event => {
  var r = hudLinhas(event.server)
  var ef = hudEfeitos(event.player)
  paintDay(event.player, r.day, ef)
  hudPaintPainel(event.player, r.lines, ef)
  hudEfeitosPintado[String(event.player.getUuid())] = ef
})

ServerEvents.tick(event => {
  hudTick++
  if (hudTick % 40 != 0) return
  updateHud(event.server)
})
