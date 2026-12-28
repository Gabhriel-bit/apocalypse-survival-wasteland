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

// O Lost Souls manda cada mensagem como chave de tradução: com a chave no lugar do texto, cada jogador lê no seu idioma.
// Mundos já criados guardam o texto antigo, em português ou em inglês, no serverconfig (o defaultconfigs só vale para mundo
// novo): troca só os textos antigos do pack, sem mexer no que o dono do servidor mudou.
const LS_TEXTOS = [
  ['MESSAGE_UNSAFE_BUILDING', 'apocalypse.predio.trancado', ['§eO prédio ainda não está seguro!', '§eThe building is not safe yet!']],
  ['MESSAGE_BUILDING_HAUNTED', 'apocalypse.predio.infestado', ['§eEste prédio está infestado. Cuidado!', '§eThis building is infested. Be careful!']],
  ['MESSAGE_BUILDING_CLEARED', 'apocalypse.predio.limpo', ['§aO prédio parece bem mais seguro agora!', '§aThe building feels a lot safer now!']],
  ['MESSAGE_BUILDING_HALFWAY', 'apocalypse.predio.metade', ['§eMetade do caminho! Continue!', '§eHalfway there! Keep going!']]
]
function lsTextosPorIdioma() {
  if (!Platform.isLoaded('lostsouls')) return
  try {
    var cfg = Java.loadClass('mcjty.lostsouls.setup.Config')
    LS_TEXTOS.forEach(t => {
      if (t[2].indexOf(String(cfg[t[0]].get())) < 0) return
      cfg[t[0]].set(t[1])
      console.info('[Apocalypse] Lost Souls: ' + t[0] + ' agora no idioma de cada jogador')
    })
  } catch (e) {
    console.error('[Apocalypse] Lost Souls: mensagens antigas não trocadas: ' + e)
  }
}

ServerEvents.loaded(event => {
  lsTextosPorIdioma()
  // "add" não faz nada se o placar já existe; o "modify" troca o nome em português dos mundos até a 26.12.6.0
  event.server.runCommandSilent('scoreboard objectives add ' + PREDIOS_OBJ + ' dummy {"translate":"apocalypse.avisos.cleared_buildings"}')
  event.server.runCommandSilent('scoreboard objectives modify ' + PREDIOS_OBJ + ' displayname {"translate":"apocalypse.avisos.cleared_buildings"}')
  ambAtualiza(event.server, true)
})

ServerEvents.tick(event => {
  ambTick++
  if (ambTick % 100 != 0) return
  ambAtualiza(event.server, false)
})
