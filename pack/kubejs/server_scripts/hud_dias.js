// Apocalypse Survival - HUD de dias no sidebar (scoreboard)
// Mostra "Dia X", "Próxima horda: dia Y" (Y = próximo múltiplo de 7), o bônus atual dos zumbis
// (difBonus do dificuldade.js: curva até o dia 400) e o tier do mundo do Apotheosis (tierAtual do tier_mundo.js:
// o maior entre o tier pelo dia e o tier pelo progresso do livro).
// Coerente com The Hordes (hordeSpawnDays=7, hordeSpawnVariation=0, hordeEventByPlayerTime=false):
// o The Hordes conta o dia como floor(dayTime / 24000) e a horda começa às 18000 (meia-noite) do dia múltiplo de 7.
// Contador de dias no canto superior direito, logo abaixo do minimapa do Xaero (Painter do KubeJS).
// O Day Count (cliente) não tem âncora à direita (só coordenadas absolutas), por isso o overlay dele
// fica desligado em config/daycount-client.toml e o número é desenhado aqui.
// Premissa de posição: minimapa do Xaero com tamanho e escala automáticos (padrão). Nesse modo a altura
// do minimapa em pixels de GUI é ~0,24 x altura da tela em qualquer escala de GUI (2, 3, 4/auto), e as
// linhas de informação embaixo dele (coordenadas) ocupam ~0,04. O texto vai em y = 0,30 x altura.

const HUD_OBJ = 'apoc_hud'
const HORDE_DAYS = 7
const DAY_LENGTH = 24000
let hudTick = 0
let hudLines = []
let hudPaintedDay = -1
const HUD_DAY_Y = '$screenH * 0.30'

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

function hudObjective(server) {
  const sb = server.scoreboard
  let obj = sb.getObjective(HUD_OBJ)
  if (obj == null) {
    server.runCommandSilent('scoreboard objectives add ' + HUD_OBJ + ' dummy {"text":"☣ Apocalypse Survival","color":"red","bold":true}')
    obj = sb.getObjective(HUD_OBJ)
  }
  server.runCommandSilent('scoreboard objectives setdisplay sidebar ' + HUD_OBJ)
  return obj
}

function nextHordeDay(day) {
  if (day > 0 && day % HORDE_DAYS == 0) return day // horda é hoje à noite
  return (Math.floor(day / HORDE_DAYS) + 1) * HORDE_DAYS
}

function updateHud(server) {
  const obj = hudObjective(server)
  if (obj == null) return
  const day = Math.floor(Number(server.overworld().getDayTime()) / DAY_LENGTH)
  const next = nextHordeDay(day)
  const b = difBonusAtual(server)
  const tier = tierAtual(server)
  const lines = [
    '§eDia §f' + day,
    next == day ? '§4§lHORDA HOJE À NOITE!' : '§cPróxima horda: §fdia ' + next,
    '§7Zumbis: §f+' + Math.round(b[0] * 100) + '% vida +' + Math.round(b[1] * 100) + '% dano',
    '§dTier ' + tierTexto(tier) + ' §7(sorte +' + tierSorte(tier) + ')'
  ]
  if (day != hudPaintedDay) {
    server.players.forEach(p => paintDay(p, day))
    hudPaintedDay = day
  }
  if (String(lines) == String(hudLines)) return
  const sb = server.scoreboard
  // limpa todas as linhas (inclusive restos de um /reload anterior)
  server.runCommandSilent('scoreboard players reset * ' + HUD_OBJ)
  for (let i = 0; i < lines.length; i++) {
    sb.getOrCreatePlayerScore(lines[i], obj).setScore(lines.length - i)
  }
  hudLines = lines
}

ServerEvents.loaded(event => {
  hudLines = []
  hudPaintedDay = -1
  // Só zumbis: sem phantoms (insônia) e sem patrulhas de pillagers
  event.server.runCommandSilent('gamerule doInsomnia false')
  event.server.runCommandSilent('gamerule doPatrolSpawning false')
  updateHud(event.server)
})

PlayerEvents.loggedIn(event => {
  const day = Math.floor(Number(event.server.overworld().getDayTime()) / DAY_LENGTH)
  paintDay(event.player, day)
})

ServerEvents.tick(event => {
  hudTick++
  if (hudTick % 40 != 0) return
  updateHud(event.server)
})
