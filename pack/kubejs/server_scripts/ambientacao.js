// Apocalypse Survival - ambientação (26.12.5.0)
// Placar "apoc_predios": o Lost Souls roda `scoreboard players add @s apoc_predios 1` quando o jogador limpa
// um prédio infestado (commandCleared em defaultconfigs/lostsouls-server.toml). O placar fica pronto para as
// quests da feature de progressão virarem stages ("limpe 1 / 5 / 15 / 30 prédios").
// O objetivo é criado ao carregar o servidor; se já existir, o comando só falha em silêncio.

const PREDIOS_OBJ = 'apoc_predios'

ServerEvents.loaded(event => {
  event.server.runCommandSilent('scoreboard objectives add ' + PREDIOS_OBJ + ' dummy "Prédios limpos"')
})
