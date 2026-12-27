// A missão "Radio tower" de quem usou o painel antes da hora (progressao.js, progTorre)
const { test } = require('node:test')
const assert = require('node:assert/strict')
const fs = require('node:fs'), path = require('node:path'), vm = require('node:vm')

const CODIGO = fs.readFileSync(path.join(__dirname, '../../pack/kubejs/server_scripts/progressao.js'), 'utf8')
const funcao = CODIGO.slice(CODIGO.indexOf('function progTorre('), CODIGO.indexOf('\n}', CODIGO.indexOf('function progTorre(')) + 2)

function livro(o) {
  const quest = {}, tarefa = { getQuest: () => quest, getMaxProgress: () => 1 }, feitas = []
  const dados = { isCompleted: () => feitas.length > 0, getProgress: () => o.avanco, areDependenciesComplete: q => q === quest && o.vez, markTaskCompleted: t => feitas.push(t) }
  const q = { parseCodeString: s => s, get: s => s == '398E570D9EA839F9' ? tarefa : null }
  q['getOrCreateTeamData(net.minecraft.world.entity.Entity)'] = () => dados
  const c = vm.createContext({ PROG_Quests: { INSTANCE: q }, PROG_TAREFA_TORRE: '398E570D9EA839F9' })
  vm.runInContext(funcao, c)
  return { o, feitas, ve: usou => c.progTorre({ stages: { has: s => s == 'torre_1' && usou } }) }
}

test('o painel usado antes da hora cumpre a missão quando as anteriores terminam, uma vez só', () => {
  const l = livro({ avanco: 1, vez: false })
  l.ve(true)
  assert.equal(l.feitas.length, 0, 'antes da hora fica guardado')
  l.o.vez = true
  l.ve(true); l.ve(true)
  assert.equal(l.feitas.length, 1)
})

test('quem não usou o painel, ou teve a missão zerada, não a ganha', () => {
  const a = livro({ avanco: 1, vez: true }); a.ve(false); assert.equal(a.feitas.length, 0)
  const b = livro({ avanco: 0, vez: true }); b.ve(true); assert.equal(b.feitas.length, 0)
})

test('o ciclo do jogador olha a missão da torre', () => {
  const i = CODIGO.indexOf('function progCiclo('), corpo = CODIGO.slice(i, CODIGO.indexOf('\n}', i))
  assert.match(corpo, /progTorre\(player\)/)
})
