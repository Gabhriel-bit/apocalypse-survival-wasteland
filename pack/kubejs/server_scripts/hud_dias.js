// Apocalypse Survival - HUD de dias no sidebar (scoreboard)
// Mostra "Dia X" e "Próxima horda: dia Y", com Y = próximo múltiplo de 7.
// Coerente com The Hordes (hordeSpawnDays=7, hordeSpawnVariation=0, hordeEventByPlayerTime=false):
// o The Hordes conta o dia como floor(dayTime / 24000) e a horda começa às 18000 (meia-noite) do dia múltiplo de 7.
// O Day Count (cliente) usa dayOffset=0 para mostrar o mesmo número.

const HUD_OBJ = 'apoc_hud'
const HORDE_DAYS = 7
const DAY_LENGTH = 24000
let hudTick = 0
let hudLines = []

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
  const lines = [
    '§eDia §f' + day,
    next == day ? '§4§lHORDA HOJE À NOITE!' : '§cPróxima horda: §fdia ' + next
  ]
  if (String(lines) == String(hudLines)) return
  const sb = server.scoreboard
  // limpa todas as linhas (inclusive restos de um /reload anterior)
  server.runCommandSilent('scoreboard players reset * ' + HUD_OBJ)
  sb.getOrCreatePlayerScore(lines[0], obj).setScore(2)
  sb.getOrCreatePlayerScore(lines[1], obj).setScore(1)
  hudLines = lines
}

ServerEvents.loaded(event => {
  hudLines = []
  updateHud(event.server)
})

ServerEvents.tick(event => {
  hudTick++
  if (hudTick % 40 != 0) return
  updateHud(event.server)
})
