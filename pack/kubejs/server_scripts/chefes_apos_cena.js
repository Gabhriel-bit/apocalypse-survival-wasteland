// priority: 6
// Nenhum chefe do Apotheosis nasce enquanto alguém vê uma cena nem nos 3 minutos seguintes. Vale para o servidor inteiro.
//
// Chefe que chega sozinho: o Apotheosis lê a chance de cada dimensão em BOSS_SPAWN_RULES e, sem regra, nem sorteia. Aqui as regras
// saem do mapa durante a espera e voltam depois. Ficam em global: um /reload no meio da espera não as perde.
// Minichefe (Butcher, Mutant Alpha): é um infectado comum que o Apotheosis marca ao nascer. O marcado não entra no mundo.
// Os que já existiam, os que alguém invoca e o Paciente Zero não passam por aqui.
const CHE = { ESPERA: 3600, PD: 'apoc_sem_chefe_ate', ate: null, segura: false, tick: 0 }
const CHE_REGRAS = Java.loadClass('dev.shadowsoffire.apotheosis.adventure.AdventureConfig').BOSS_SPAWN_RULES

function cheCena() { return Number(global.CINE.n) > 0 || (typeof CTONO != 'undefined' && Object.keys(CTONO.v).length > 0) }
// regras: o mapa do Apotheosis; guarda: onde ficam enquanto isso. Se o Apotheosis recarregou a configuração no meio, valem as novas
function cheTira(regras, guarda) { if (regras.isEmpty()) return; guarda.clear(); guarda.putAll(regras); regras.clear() }
function cheDevolve(regras, guarda) { if (regras.isEmpty() && !guarda.isEmpty()) regras.putAll(guarda); guarda.clear() }
function cheGuarda() { if (!global.cheRegras) global.cheRegras = new (Java.loadClass('java.util.HashMap'))(); return global.cheRegras }

function chePasso(server, agora) {
  if (CHE.ate === null) CHE.ate = Number(server.persistentData.getDouble(CHE.PD))
  if (cheCena()) { CHE.ate = agora + CHE.ESPERA; server.persistentData.putDouble(CHE.PD, CHE.ate) }
  var segura = agora < CHE.ate
  if (segura != CHE.segura) console.info('[Chefes] ' + (segura ? 'em espera por uma cena' : 'podem nascer de novo'))
  CHE.segura = segura
  if (segura) cheTira(CHE_REGRAS, cheGuarda()); else cheDevolve(CHE_REGRAS, cheGuarda())
}
ServerEvents.tick(event => { if (++CHE.tick % 10 == 0) chePasso(event.server, Number(event.server.overworld().getLevelData().getGameTime())) })
ServerEvents.unloaded(event => { cheDevolve(CHE_REGRAS, cheGuarda()); CHE.ate = null; CHE.segura = false })

// 'apoc_dif' (dificuldade.js) já está em quem veio do disco: este script corre antes e só olha os recém-nascidos
EntityEvents.spawned(event => {
  if (!CHE.segura) return
  var e = event.entity
  if (!DIF_ZUMBIS[String(e.type)] || e.persistentData.getBoolean('apoc_dif')) return
  var marcas = lootForgeData(e)
  if (marcas != null && marcas.contains('apoth.miniboss')) event.cancel()
})
