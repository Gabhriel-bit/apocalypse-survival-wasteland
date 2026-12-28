// O FTB Quests compara o item exato, e o Almost Unified deixa um só item por material: a chapa de aço do martelo e das prensas é
// tfmg:heavy_plate. As quests pedem essa; aqui também contam as equivalentes que o jogador já tinha de baú ou de prêmio.
// Tarefa -> etiqueta. testes/py/test_origem_das_missoes.py não deixa uma quest pedir um item que o Almost Unified trocou.
const QEQ = { TAREFA: { '05DC77553D10241B': 'forge:plates/steel', '14309F8B80892CC7': 'forge:plates/steel' }, TICKS: 100, tick: 0, lista: null, desde: 0, erro: false }
const QEQ_Livro = Java.loadClass('dev.ftb.mods.ftbquests.quest.ServerQuestFile')

// refeito de 30 em 30 s por causa do /ftbquests reload
function qeqTarefas() {
  if (QEQ.lista != null && QEQ.tick - QEQ.desde < 600) return QEQ.lista
  QEQ.lista = []; QEQ.desde = QEQ.tick
  QEQ_Livro.INSTANCE.forAllQuests(q => { q.getTasks().forEach(t => { var e = QEQ.TAREFA[String(t.getCodeString())]; if (e) QEQ.lista.push({ q: q, t: t, e: e }) }) })
  return QEQ.lista
}
function qeqConta(p, etiqueta) {
  var v = p.getInventory(), n = 0, i, it
  for (i = 0; i < v.getContainerSize(); i++) { it = v.getItem(i); if (!it.isEmpty() && it.hasTag(etiqueta)) n += Number(it.getCount()) }
  return n
}
function qeqVe(p) {
  var d = null
  qeqTarefas().forEach(o => {
    if (d == null) d = QEQ_Livro.INSTANCE['getOrCreateTeamData(net.minecraft.world.entity.Entity)'](p)
    if (d.isCompleted(o.t) || !d.canStartTasks(o.q)) return
    var n = Math.min(qeqConta(p, o.e), Number(o.t.getMaxProgress()))
    if (n > Number(d.getProgress(o.t))) d.setProgress(o.t, n)
  })
}
ServerEvents.tick(event => {
  QEQ.tick++
  if (QEQ.tick % QEQ.TICKS != 0 || QEQ_Livro.INSTANCE == null) return
  event.server.players.forEach(p => { try { qeqVe(p) } catch (e) { if (!QEQ.erro) { QEQ.erro = true; console.error('[Apocalypse] quests_equivalentes: ' + e) } } })
})
