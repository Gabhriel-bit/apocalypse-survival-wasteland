// Apocalypse Survival - ambientação (item 231, fase B).
// Flag "horda" do Ambience Mini: "1" durante a noite de horda (dia múltiplo de 7, das 18000 às 24000, igual ao
// hordes-common.toml: hordeStartTime 18000, hordeSpawnDuration 6000, hordeSpawnDays 7), "0" fora dela.
// O ambience_music/music_config.txt toca a playlist "horda" com prioridade quando a flag vale "1".
// No começo da horda toca a trombeta de invasão vanilla para todos (sem arquivo de som novo).
// Placar "apoc_predios" (26.12.5.0): o Lost Souls roda `scoreboard players add @s apoc_predios 1` quando o jogador
// limpa um prédio infestado (commandCleared em defaultconfigs/lostsouls-server.toml); progressao.js transforma o placar
// nos stages predios_1/5/15/30. O objetivo é criado ao carregar o servidor; se já existir, o comando só falha em silêncio.

const PREDIOS_OBJ = 'apoc_predios'
let ambHorda = null
let ambTick = 0

function ambNoiteDeHorda(server) {
  let t = Number(server.overworld().getDayTime())
  let dia = Math.floor(t / 24000)
  let hora = t % 24000
  return dia > 0 && dia % 7 == 0 && hora >= 18000
}

function ambAtualiza(server, forcar) {
  let agora = ambNoiteDeHorda(server)
  if (!forcar && agora === ambHorda) return
  let comecou = agora && ambHorda === false
  ambHorda = agora
  server.runCommandSilent('ambience_mini flag create horda 0')
  server.runCommandSilent('ambience_mini flag update horda ' + (agora ? '1' : '0'))
  if (comecou) {
    server.runCommandSilent('execute as @a at @s run playsound minecraft:event.raid.horn hostile @s ~ ~ ~ 1 0.9')
    console.info('[Apocalypse] horda começou: flag horda=1')
  }
}

ServerEvents.loaded(event => {
  event.server.runCommandSilent('scoreboard objectives add ' + PREDIOS_OBJ + ' dummy "Prédios limpos"')
  ambAtualiza(event.server, true)
})

ServerEvents.tick(event => {
  ambTick++
  if (ambTick % 100 != 0) return
  ambAtualiza(event.server, false)
})
