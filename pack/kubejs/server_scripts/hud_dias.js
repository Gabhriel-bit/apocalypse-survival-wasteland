// Apocalypse Survival - HUD de dias (Painter do KubeJS, lado direito da tela, escala 0,7)
// Mostra "Dia X", "Próxima horda: dia Y" (Y = próximo múltiplo de 7), o bônus atual dos zumbis
// (difBonus do dificuldade.js: curva até o dia 400) e o tier do mundo do Apotheosis (tierAtual do tier_mundo.js:
// o maior entre o tier pelo dia e o tier pelo progresso do livro) e a dificuldade do Improved Mobs (o contador
// "Difficulty" dele, que ficava sobreposto ao painel do Mob Senses, está desligado em config/improvedmobs/client.toml).
// Antes era o sidebar do scoreboard, que o vanilla não escala; o Painter desenha com escala própria (HUD_ESCALA).
// Coerente com The Hordes (hordeSpawnDays=7, hordeSpawnVariation=0, hordeEventByPlayerTime=false):
// o The Hordes conta o dia como floor(dayTime / 24000) e a horda começa às 18000 (meia-noite) do dia múltiplo de 7.
// Contador de dias no canto superior direito, logo abaixo do minimapa do Xaero (Painter do KubeJS).
// O Day Count (cliente) não tem âncora à direita (só coordenadas absolutas), por isso o overlay dele
// fica desligado em config/daycount-client.toml e o número é desenhado aqui.
// Premissa de posição: minimapa do Xaero com tamanho e escala automáticos (padrão). Nesse modo a altura
// do minimapa em pixels de GUI é ~0,24 x altura da tela em qualquer escala de GUI (2, 3, 4/auto), e as
// linhas de informação embaixo dele (coordenadas) ocupam ~0,04. O texto vai em y = 0,30 x altura.

const HUD_OBJ = 'apoc_hud' // objetivo do scoreboard antigo (removido ao carregar o mundo)
const HORDE_DAYS = 7
const DAY_LENGTH = 24000
const HUD_ESCALA = 0.7          // 30% menor que o texto normal (o sidebar antigo era escala 1)
const HUD_LINHA = 10            // espaçamento das linhas em pixels de texto (antes da escala)
const HUD_Y = '$screenH * 0.40' // onde ficava o sidebar (meio da tela, à direita)
const HUD_TITULO = '§c§l☣ Apocalypse Survival'
const HUD_IM_DIFICULDADE = (() => {
  try { return Java.loadClass('io.github.flemmli97.improvedmobs.difficulty.DifficultyData') } catch (e) { return null }
})()
let hudTick = 0
let hudLines = []
let hudPaintedDay = -1
const HUD_DAY_Y = '$screenH * 0.30'

// Largura dos caracteres na fonte padrão do Minecraft (px, já com o espaço entre letras); o resto = 6.
const HUD_LARGURA = (() => {
  const m = {}
  const grupos = { 2: "!',.:;i|", 3: '`lí', 4: ' "()*I[]t{}Í', 5: '<>fk', 7: '@~', 9: '☣' }
  Object.keys(grupos).forEach(w => grupos[w].split('').forEach(c => { m[c] = Number(w) }))
  return m
})()

function hudLargura(texto) {
  let w = 0
  let negrito = false
  for (let i = 0; i < texto.length; i++) {
    let c = texto.charAt(i)
    if (c === '§' && i + 1 < texto.length) {
      let f = texto.charAt(++i).toLowerCase()
      if (f === 'l') negrito = true
      else if (f === 'r' || '0123456789abcdef'.indexOf(f) >= 0) negrito = false
      continue
    }
    w += (HUD_LARGURA[c] || 6) + (negrito ? 1 : 0) // negrito: +1 em todo caractere, espaço inclusive
  }
  return w
}

function hudDificuldadeIM(server) {
  if (HUD_IM_DIFICULDADE == null) return null
  try {
    return Number(HUD_IM_DIFICULDADE.get(server).getDifficulty())
  } catch (e) {
    return null
  }
}

function paintDay(player, day) {
  player.paint({
    apoc_dia: {
      type: 'text',
      text: '§eDia §f' + day,
      alignX: 'right',
      alignY: 'top',
      x: -6,
      y: HUD_DAY_Y,
      scale: 1.5,
      shadow: true,
      draw: 'ingame'
    }
  })
}

// Painel: fundo escuro translúcido (como o sidebar), faixa do título um pouco mais escura e as linhas por cima.
function hudPaintPainel(player, lines) {
  const todas = [HUD_TITULO].concat(lines)
  let maior = 0
  todas.forEach(l => { maior = Math.max(maior, hudLargura(l)) })
  const w = Math.ceil(maior * HUD_ESCALA) + 5
  const lh = HUD_LINHA * HUD_ESCALA
  const h = Math.ceil(todas.length * lh) + 3
  player.paint({
    apoc_hud_fundo: { type: 'rectangle', alignX: 'right', alignY: 'top', x: -1, y: HUD_Y, w: w, h: h, color: 0x4C000000, draw: 'ingame' },
    apoc_hud_titulo: { type: 'rectangle', alignX: 'right', alignY: 'top', x: -1, y: HUD_Y, w: w, h: Math.ceil(lh) + 1, color: 0x33000000, draw: 'ingame' },
    apoc_hud: {
      type: 'text', textLines: todas, alignX: 'right', alignY: 'top', x: -3, y: HUD_Y + ' + 2',
      scale: HUD_ESCALA, lineSpacing: HUD_LINHA, shadow: false, draw: 'ingame'
    }
  })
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
    '§eDia §f' + day,
    next == day ? '§4§lHORDA HOJE À NOITE!' : '§cPróxima horda: §fdia ' + next,
    '§7Zumbis: §f+' + Math.round(b[0] * 100) + '% vida +' + Math.round(b[1] * 100) + '% dano'
  ]
  const dif = hudDificuldadeIM(server)
  if (dif != null) lines.push('§6Dificuldade: §f' + dif.toFixed(1))
  lines.push('§dTier ' + tierTexto(tier) + ' §7(sorte +' + tierSorte(tier) + ')')
  return { day: day, lines: lines }
}

function updateHud(server) {
  const r = hudLinhas(server)
  if (r.day != hudPaintedDay) {
    server.players.forEach(p => paintDay(p, r.day))
    hudPaintedDay = r.day
  }
  if (String(r.lines) == String(hudLines)) return
  server.players.forEach(p => hudPaintPainel(p, r.lines))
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
  hudRemoveSidebar(event.server)
  updateHud(event.server)
})

PlayerEvents.loggedIn(event => {
  const r = hudLinhas(event.server)
  paintDay(event.player, r.day)
  hudPaintPainel(event.player, r.lines)
})

ServerEvents.tick(event => {
  hudTick++
  if (hudTick % 40 != 0) return
  updateHud(event.server)
})
