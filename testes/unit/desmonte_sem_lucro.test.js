// Fabricar um móvel e desmontar nunca pode devolver mais do que custou, em nenhum material: nem com sorte, nem no nível mais alto do ofício.
//   node --test testes/unit/desmonte_sem_lucro.test.js
//   APOC_JARS=<pasta dos mods> confere também as receitas dos mods e do jogo (só lê os jars; sem ela essa prova é pulada)
const { test } = require('node:test'), assert = require('node:assert/strict')
const { desmonte, rende, lucro, doScript, custo, saidas, temJars, dosJars, receita } = require('./apoio_desmonte')
const PALE = 'doomsday_decoration:woodenpallets'

test('o que os scripts do pack fabricam não dá lucro ao desmontar', () => {
  const { DES } = desmonte(), feitos = saidas().filter(x => DES.resto(x[0])), vistos = new Set()
  assert.ok(feitos.some(x => x[0] === PALE), 'a busca não achou nem o palé')
  for (const [id, arquivo] of feitos) {
    const r = doScript(arquivo).filter(x => x.sai[0] === id)
    assert.ok(r.length, id + ': a receita de ' + arquivo + ' não foi lida')
    r.forEach(x => { vistos.add(id); assert.deepEqual(lucro(custo(x), id), [], id + ' em ' + arquivo) })
  }
  assert.ok(vistos.has(PALE))
})

test('os palés dos prédios continuam dando tábuas e pepitas', () => {
  const { DES } = desmonte()
  assert.deepEqual(JSON.parse(JSON.stringify(DES.da(PALE, DES.resto(PALE)))), [['minecraft:oak_planks', 2, 3, 1], ['minecraft:iron_nugget', 1, 3, 1]])
})

test('a conta percebe a receita antiga do palé e um material que não entrou', () => {
  assert.deepEqual(lucro({ madeira: 1.25 }, PALE).map(x => x.split(':')[0]).sort(), ['ferro', 'madeira'])
  assert.deepEqual(lucro({ madeira: 3, linha: 12 }, 'minecraft:red_bed'), [])
  assert.ok(lucro({ madeira: 9, ferro: 9 }, 'doomsday_decoration:fridge').some(x => x.startsWith('createaddition:copper_wire')))
})

test('nenhuma receita dos mods nem do jogo fabrica algo que dê lucro ao desmontar', { skip: !temJars && 'sem APOC_JARS' }, () => {
  const { DES } = desmonte(), { l, comJogo } = dosJars(), ruins = [], vistos = {}
  assert.ok(comJogo, 'sem o jar do jogo as camas e estantes ficam de fora')
  for (const [nome, d] of l) if (nome.includes('/recipes/') && d && typeof d === 'object') for (const r of receita(d)) {
    if (!DES.resto(r.sai[0])) continue
    vistos[r.sai[0]] = (vistos[r.sai[0]] || 0) + 1
    const x = lucro(custo(r), r.sai[0]); if (x.length) ruins.push(nome + ' -> ' + r.sai[0] + ' ' + x.join('; '))
  }
  assert.deepEqual(ruins, [])
  assert.equal(Object.keys(vistos).length, 19, Object.keys(vistos).join(' '))      // 16 camas, duas estantes e a vidraça
})
