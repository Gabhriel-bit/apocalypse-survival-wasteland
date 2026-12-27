// Regras de pack/kubejs/server_scripts/equipe_progresso.js com um FTB de mentira: node --test testes/unit/equipe.test.js
const { test } = require('node:test')
const assert = require('node:assert/strict')
const fs = require('node:fs'), path = require('node:path'), vm = require('node:vm')
const SCRIPT = fs.readFileSync(path.join(__dirname, '../../pack/kubejs/server_scripts/equipe_progresso.js'), 'utf8')

// como o FTB grava um livro: completed, task_progress e claimed_rewards são o que estas regras olham
class Livro {
  constructor() { this.d = { completed: {}, task_progress: {}, claimed_rewards: {} }; this.sujo = 0 }
  serializeNBT() { const c = JSON.parse(JSON.stringify(this.d)); Object.defineProperty(c, 'remove', { value: k => { delete c[k] } }); return c }
  deserializeNBT(n) { this.d = Object.assign({ completed: {}, task_progress: {}, claimed_rewards: {} }, JSON.parse(JSON.stringify(n))) }
  mergeData(o) {
    Object.assign(this.d.completed, o.d.completed); Object.assign(this.d.claimed_rewards, o.d.claimed_rewards)
    Object.entries(o.d.task_progress).forEach(([k, v]) => { this.d.task_progress[k] = Math.max(v, this.d.task_progress[k] || 0) })
  }
  clearCachedProgress() {}
  markDirty() { this.sujo++ }
  isCompleted(q) { return !!this.d.completed[q.id] }
}

function mundo() {
  const livros = {}, times = {}, eventos = {}, erros = [], enviados = []
  const livro = id => livros[id] || (livros[id] = new Livro())
  const quests = [['Q0', 'cap0_ok'], ['Q2', 'cap2_ok'], ['Q9', null]].map(([id, stage]) => ({ id, getCodeString: () => id, getRewards: () => [{ writeData: t => { if (stage) t.stage = stage } }] }))
  const java = {
    'dev.ftb.mods.ftbquests.quest.ServerQuestFile': { INSTANCE: { 'getOrCreateTeamData(java.util.UUID)': livro, forAllQuests: f => quests.forEach(f) } },
    'dev.ftb.mods.ftbteams.api.FTBTeamsAPI': { api: () => ({ getManager: () => ({ getTeamForPlayer: p => ({ orElse: () => ({ getId: () => times[p.id] || p.id }) }) }) }) },
    'dev.ftb.mods.ftbquests.net.SyncTeamDataMessage': function (l) { this['sendTo(net.minecraft.server.level.ServerPlayer)'] = p => enviados.push([p.username, l]) },
    'dev.ftb.mods.ftbquests.quest.TeamData': Livro,
    'java.util.UUID': { fromString: s => s }
  }
  const s = vm.createContext({
    Java: { loadClass: n => java[n] || assert.fail('classe inesperada ' + n) }, console: { info() {}, error: m => erros.push(m) },
    NBT: { compoundTag: () => ({ contains(k) { return k in this }, getString(k) { return this[k] } }) },
    ServerEvents: { command: (n, f) => { eventos[n] = f }, tick: f => { eventos.tick = f }, unloaded: f => { eventos.unloaded = f } },
    progStage: (p, e) => { p.etapas.push(e) }
  })
  vm.runInContext(SCRIPT + '\n;this.EQP = EQP; this.eqpVe = eqpVe; this.eqpEtapas = eqpEtapas', s)
  const jogador = id => {
    const pd = {}, p = { id, username: id, etapas: [], getUuid: () => id }
    p.persistentData = { getString: k => pd[k] || '', putString: (k, v) => { pd[k] = v }, putDouble: (k, v) => { pd[k] = v } }
    p.stages = { has: e => p.etapas.includes(e) }
    return p
  }
  const comando = (p, input) => eventos.ftbteams({ input, parseResults: { context: { source: { getPlayer: () => p } } } })
  return { s, livro, times, eventos, erros, enviados, jogador, comando, tick: (...ps) => eventos.tick({ server: { players: ps } }) }
}

test('durante o comando de entrar, o livro pessoal mostra só os prêmios já pegos; depois volta inteiro', () => {
  const m = mundo(), ana = m.jogador('ana'), l = m.livro('ana')
  l.d = { completed: { Q0: 1 }, task_progress: { T1: 5 }, claimed_rewards: { R0: 1 } }
  m.comando(ana, 'ftbteams party join Norte')
  assert.deepEqual(l.d, { completed: {}, task_progress: {}, claimed_rewards: { R0: 1 } })
  l.d.completed.Q9 = 1; l.d.task_progress.T1 = 2      // o que fez entre o comando e o tick seguinte
  m.tick()
  assert.deepEqual(l.d, { completed: { Q0: 1, Q9: 1 }, task_progress: { T1: 5 }, claimed_rewards: { R0: 1 } })
  assert.equal(l.sujo, 1)
  assert.deepEqual(m.erros, [])
})

test('repetir o comando antes do tick não troca o guardado pelo livro vazio', () => {
  const m = mundo(), ana = m.jogador('ana'), l = m.livro('ana')
  l.d.completed.Q0 = 1
  m.comando(ana, '/ftbteams party join Norte'); m.comando(ana, '/ftbteams party join Norte')
  m.tick()
  assert.deepEqual(l.d.completed, { Q0: 1 })
})

test('fechar o servidor no mesmo tick também devolve o livro', () => {
  const m = mundo(), l = m.livro('ana')
  l.d.completed.Q0 = 1
  m.comando(m.jogador('ana'), 'ftbteams party join Norte'); m.eventos.unloaded()
  assert.deepEqual(l.d.completed, { Q0: 1 })
})

test('outros comandos, e quem já está num grupo, não mexem no livro', () => {
  const m = mundo(), ana = m.jogador('ana'), l = m.livro('ana')
  l.d.completed.Q0 = 1
  for (const c of ['ftbteams party create X', 'ftbteams party leave', 'ftbteams party invite join']) m.comando(ana, c)
  assert.deepEqual(l.d.completed, { Q0: 1 })
  m.times.ana = 'norte'; m.comando(ana, 'ftbteams party join Sul')
  assert.deepEqual(l.d.completed, { Q0: 1 })
})

test('sair soma ao livro pessoal o que o grupo fez, sem tirar nada de nenhum dos dois', () => {
  const m = mundo(), ana = m.jogador('ana')
  m.livro('ana').d = { completed: { Q0: 1 }, task_progress: { T1: 5 }, claimed_rewards: { R0: 1 } }
  m.livro('norte').d = { completed: { Q2: 1 }, task_progress: { T1: 3, T2: 7 }, claimed_rewards: {} }
  m.s.eqpVe(ana)
  m.times.ana = 'norte'; m.s.eqpVe(ana)
  assert.deepEqual(m.livro('norte').d.completed, { Q2: 1 }, 'entrar não soma')
  delete m.times.ana; m.s.eqpVe(ana)
  assert.deepEqual(m.livro('ana').d, { completed: { Q0: 1, Q2: 1 }, task_progress: { T1: 5, T2: 7 }, claimed_rewards: { R0: 1 } })
  assert.deepEqual(m.livro('norte').d.completed, { Q2: 1 })
  assert.equal(m.enviados.length, 1, 'o cliente recebe o livro novo')
  assert.equal(m.s.eqpVe(ana), false, 'uma vez só')
  assert.equal(m.enviados.length, 1)
})

test('trocar direto de um grupo para outro guarda o do primeiro no livro pessoal', () => {
  const m = mundo(), ana = m.jogador('ana')
  m.livro('norte').d.completed.Q2 = 1
  m.times.ana = 'norte'; m.s.eqpVe(ana)
  m.times.ana = 'sul'; m.s.eqpVe(ana)
  assert.deepEqual(m.livro('ana').d.completed, { Q2: 1 })
  assert.deepEqual(m.livro('sul').d.completed, {})
})

test('cada membro recebe as etapas do que o grupo concluiu, uma vez', () => {
  const m = mundo(), eva = m.jogador('eva')
  m.times.eva = 'norte'; m.livro('norte').d.completed = { Q2: 1, Q9: 1 }
  m.s.eqpEtapas(eva); m.s.eqpEtapas(eva)
  assert.deepEqual(eva.etapas, ['cap2_ok'])
})

test('desligado, nada muda', () => {
  const m = mundo(), ana = m.jogador('ana'), l = m.livro('ana')
  m.s.EQP.ligado = false; l.d.completed.Q0 = 1
  m.comando(ana, 'ftbteams party join Norte')
  assert.deepEqual(l.d.completed, { Q0: 1 })
  for (let i = 0; i < 40; i++) m.tick(ana)
  assert.deepEqual(ana.etapas, [])
})
