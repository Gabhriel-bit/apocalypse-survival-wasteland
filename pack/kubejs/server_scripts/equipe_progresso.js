// Apocalypse Survival - Progresso de equipe: ninguém perde nada. Regras em docs/PROGRESSAO.md, "Progresso em grupo".
//
// O FTB Quests guarda o livro por EQUIPE. Sem este script, quem entra num grupo soma o que já tinha, e quem sai volta para o
// livro pessoal, que ficou parado no dia em que entrou: tudo o que fez com o grupo some. Aqui:
//   entrar: o grupo segue no próprio ritmo; o livro de quem entra fica guardado, inteiro. Passam só os prêmios que ele já
//           cobrou, para ninguém cobrar duas vezes o mesmo prêmio.
//   sair:   (saiu, foi expulso com ou sem estar online, trocou de grupo) o livro do grupo é somado ao pessoal.
// Somar nunca apaga: tarefa fica com o maior valor, quest feita continua feita, prêmio cobrado continua cobrado.
//
// Também entrega as etapas (capN_ok) do que a equipe já concluiu a cada membro. Hoje elas são um prêmio que cada um
// precisa clicar no livro, e quem entra tarde ou esquece fica sem os Projetos daquele capítulo.
//
// Dados no jogador: apoc_equipe (última equipe vista), apoc_equipe_desde (ms de quando entrou no grupo atual).
// Usa progStage (progressao.js). Dentro de funções é var (Rhino).

const $EqpQuests = Java.loadClass('dev.ftb.mods.ftbquests.quest.ServerQuestFile')
const $EqpTeams = Java.loadClass('dev.ftb.mods.ftbteams.api.FTBTeamsAPI')
const $EqpSync = Java.loadClass('dev.ftb.mods.ftbquests.net.SyncTeamDataMessage')
const $EqpUUID = Java.loadClass('java.util.UUID')
const EQP_TICKS = 20
const EQP = { ligado: true, guardado: {}, tick: 0, premios: null, premiosTick: 0, quests: {}, erros: {} }

function eqpErro(onde, e) {
  if (EQP.erros[onde]) return
  EQP.erros[onde] = true
  console.error('[Apocalypse] equipe: ' + onde + ': ' + e)
}

function eqpTime(player) { return $EqpTeams.api().getManager().getTeamForPlayer(player).orElse(null) }

// livro de uma equipe pelo id (o de um jogador sozinho é o próprio UUID dele)
function eqpLivro(id) { return $EqpQuests.INSTANCE['getOrCreateTeamData(java.util.UUID)']($EqpUUID.fromString(id)) }

const $EqpDados = Java.loadClass('dev.ftb.mods.ftbquests.quest.TeamData')

// O FTB soma o livro pessoal ao do grupo dentro do próprio comando de entrar, a única porta de entrada. Durante esse comando o
// livro pessoal fica só com os prêmios cobrados; no tick seguinte ele volta, somado ao que o jogador tiver feito nesse tick.
function eqpGuarda(player) {
  var time = eqpTime(player), id = String(player.getUuid())
  if (time == null || String(time.getId()) != id || EQP.guardado[id]) return
  var meu = eqpLivro(id), tudo = meu.serializeNBT(), so = meu.serializeNBT()
  ;['task_progress', 'started', 'completed', 'repeatable', 'completion_count'].forEach(k => { so.remove(k) })
  EQP.guardado[id] = tudo
  meu.deserializeNBT(so)
  meu.clearCachedProgress()
}
function eqpDevolve() {
  Object.keys(EQP.guardado).forEach(id => {
    var copia = new $EqpDados($EqpUUID.fromString(id), $EqpQuests.INSTANCE), meu = eqpLivro(id)
    copia.deserializeNBT(meu.serializeNBT())
    meu.deserializeNBT(EQP.guardado[id])
    meu.mergeData(copia)
    meu.clearCachedProgress()
    meu.markDirty()
    delete EQP.guardado[id]
  })
}

ServerEvents.command('ftbteams', event => {
  if (!EQP.ligado || !/^\/?ftbteams party join /.test(String(event.input))) return
  try { eqpGuarda(event.parseResults.context.source.getPlayer()) } catch (e) { eqpErro('entrar', e) }
})
ServerEvents.unloaded(event => { try { eqpDevolve() } catch (e) { eqpErro('fechar', e) } })

function eqpManda(player, livro) { new $EqpSync(livro, true)['sendTo(net.minecraft.server.level.ServerPlayer)'](player) }

// chamada com o jogador online; devolve true se a equipe mudou desde a última vez
function eqpVe(player) {
  var time = eqpTime(player)
  if (time == null) return false
  var agora = String(time.getId()), pessoal = String(player.getUuid()), pd = player.persistentData
  var antes = String(pd.getString('apoc_equipe'))
  if (antes == agora) return false
  pd.putString('apoc_equipe', agora)
  if (agora != pessoal) pd.putDouble('apoc_equipe_desde', Number(Date.now()))
  if (antes == '' || antes == pessoal) return true
  var meu = eqpLivro(pessoal)
  meu.mergeData(eqpLivro(antes))
  meu.clearCachedProgress()
  meu.markDirty()
  if (agora == pessoal) eqpManda(player, meu)
  console.info('[Apocalypse] equipe: ' + player.username + ' saiu do grupo ' + antes + ' e ficou com o que fizeram juntos')
  return true
}

// [quest, etapa] dos prêmios de etapa do livro; refeito de 30 em 30 s por causa do /ftbquests reload
function eqpPremios() {
  if (EQP.premios != null && EQP.tick - EQP.premiosTick < 600) return EQP.premios
  EQP.premiosTick = EQP.tick
  EQP.premios = []
  EQP.quests = {}
  $EqpQuests.INSTANCE.forAllQuests(q => {
    EQP.quests[String(q.getCodeString())] = q
    q.getRewards().forEach(r => {
      var t = NBT.compoundTag()
      r.writeData(t)
      if (t.contains('stage') && !t.contains('remove')) EQP.premios.push([q, String(t.getString('stage'))])
    })
  })
  return EQP.premios
}

function eqpEtapas(player) {
  var time = eqpTime(player)
  if (time == null) return
  var livro = eqpLivro(String(time.getId()))
  eqpPremios().forEach(p => { if (!player.stages.has(p[1]) && livro.isCompleted(p[0])) progStage(player, p[1], null) })
}

function eqpCiclo(player) {
  if (!EQP.ligado || $EqpQuests.INSTANCE == null) return
  try { eqpVe(player) } catch (e) { eqpErro('equipe', e) }
  try { eqpEtapas(player) } catch (e) { eqpErro('etapas', e) }
}

ServerEvents.tick(event => {
  EQP.tick++
  try { eqpDevolve() } catch (e) { eqpErro('devolve', e) }
  if (EQP.tick % EQP_TICKS != 0) return
  event.server.players.forEach(p => eqpCiclo(p))
})
