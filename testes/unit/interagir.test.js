// "[O] Interact" só onde dá para fazer algo, e "já está vazio" no que já foi revistado.   node --test testes/unit/interagir.test.js
const { test } = require('node:test'), assert = require('node:assert/strict'), fs = require('fs'), path = require('path'), vm = require('vm')
const { carrega, servidor, Tag, RAIZ, simples } = require('./ambiente')

const S = (dados, java) => {
  const s = carrega(['server_scripts/registro_datos.js', 'server_scripts/registro.js', 'server_scripts/interagir.js'], { java })
  s.srv = servidor({ dados: { registro: Object.assign({ mundo: 'novo', mundo2: 'novo' }, dados) } })
  s.level = { getServer: () => s.srv, getDimension: () => 'minecraft:overworld', dimension: 'minecraft:overworld' }
  s.estado = (id, u = 'ana') => s.intEstado({ uuid: u, server: s.srv }, { id, level: s.level, x: 1, y: 64, z: 2, properties: { get: () => null } })
  return s
}
const AQUI = 'minecraft:overworld|1,64,2'
// uma "classe" do Java com as suas de cima, da mais específica à mais geral
const classe = (...n) => n.reduceRight((cima, nome) => ({ getName: () => nome, getSuperclass: () => cima }), null)
const bloco = (...n) => ({ getClass: () => classe(...n, 'net.minecraft.world.level.block.Block', 'java.lang.Object') })
const IE = 'blusunrize.immersiveengineering.common.blocks.', MC = 'net.minecraft.world.level.block.', KJS = 'dev.latvian.mods.kubejs.block.custom.BasicBlockJS'
class Porta { constructor(mao) { this.mao = mao } type() { return { canOpenByHand: () => this.mao } } getClass() { return classe(MC + 'DoorBlock') } }
class Alcapao { constructor(mao) { this.f = { canOpenByHand: () => mao } } getClass() { return classe(MC + 'TrapDoorBlock') } }
const J = { Porta, Alcapao, FU: { readField: (o, n) => { assert.equal(n, 'f_271458_'); return o.f } } }

test('parede, cerca, escada, concreto e bloco decorativo não convidam; máquina, baú e porta de madeira sim', () => {
  const l = simples(S().intListas([
    ['immersiveengineering:sheetmetal_colored_light_gray', bloco(IE + 'IEBaseBlock')], ['immersiveengineering:cushion', bloco(IE + 'cloth.CushionBlock', IE + 'IEBaseBlock')],
    ['immersiveengineering:stairs_concrete', bloco(IE + 'IEStairsBlock', MC + 'StairBlock')], ['minecraft:oak_fence', bloco(MC + 'FenceBlock')], ['apocalypse:rolling_stock', bloco(KJS)],
    ['immersiveengineering:electric_lantern', bloco(IE + 'metal.ElectricLanternBlock', IE + 'IEEntityBlock', IE + 'IEBaseBlock')],
    ['doomsday_decoration:iron_trapdoor', new Alcapao(false)], ['x:iron_door', new Porta(false)],
    ['immersiveengineering:crate', bloco(IE + 'wooden.CrateBlock', IE + 'IEEntityBlock', IE + 'IEBaseBlock')], ['minecraft:chest', bloco(MC + 'ChestBlock')], ['minecraft:oak_door', new Porta(true)],
    ['minecraft:oak_trapdoor', new Alcapao(true)], ['mod:novo', bloco('mod.novo.Bloco')], ['minecraft:iron_door', new Porta(false)], ['apocalypse:engineer_note', bloco(KJS)]
  ], J))
  assert.deepEqual(l.nao, ['immersiveengineering:sheetmetal_colored_light_gray', 'immersiveengineering:cushion', 'immersiveengineering:stairs_concrete', 'minecraft:oak_fence', 'apocalypse:rolling_stock', 'immersiveengineering:electric_lantern', 'doomsday_decoration:iron_trapdoor', 'x:iron_door'])
  assert.deepEqual(l.sim, ['apocalypse:engineer_note'])
})
test('todo móvel e todo móvel revistado aceita a tecla e pergunta; a cama fica como sempre', () => {
  const s = S(), R = s.global.REGISTRO, ids = [...new Set([...Object.keys(R.TIPO), ...Object.values(R.ABRE)])], l = s.intListas(ids.map(i => [i, bloco(KJS)]), J), moveis = ids.filter(i => !/^minecraft:.*_bed$/.test(i))
  assert.ok(moveis.length > 400); assert.deepEqual([...l.sim].sort(), [...moveis].sort())
  for (const i of moveis) assert.ok(l.pergunta.includes(i), i)
  assert.ok(l.pergunta.includes('doomsday_decoration:vehicle_collision') && l.pergunta.includes('minecraft:iron_door')); assert.ok(!l.pergunta.some(i => /^minecraft:.*_bed$/.test(i)))
})
test('bloco do pack que um script atende pelo nome não fica bloqueado', () => {
  const s = S(), dir = path.join(RAIZ, 'server_scripts')
  for (const a of fs.readdirSync(dir)) {
    const t = fs.readFileSync(path.join(dir, a), 'utf8')
    for (const m of t.matchAll(/BlockEvents\.rightClicked\((?:'((?:apocalypse|kubejs):[^']+)'|([A-Z_]+), )/g)) {
      const id = m[1] || (t.match(new RegExp('\\b' + m[2] + "\\s*=\\s*'([^']+)'")) || [])[1]
      assert.ok(id, a + ' ' + m[0]); assert.ok(s.v('INT_ATENDE').test(id) || s.global.REGISTRO.TIPO[id], a + ': ' + id)
    }
  }
})
test('as mesmas respostas do clique: por revistar, com sobra, vazio e de um jogador', () => {
  const abre = Object.entries(S().global.REGISTRO.ABRE)[0], g = S().global.REGISTRO, semAbrir = Object.keys(g.TIPO).find(i => !g.ABRE[i] && g.TIPO[i] != 'pista' && !/_bed$/.test(i)), pista = Object.keys(g.TIPO).find(i => g.TIPO[i] == 'pista')
  assert.equal(S().estado(abre[0]), 'sim'); assert.equal(S().estado(abre[1]), 'vazio'); assert.equal(S({ [AQUI]: [{ id: 'x' }] }).estado(abre[1]), 'sim')
  assert.equal(S({ ['v' + AQUI]: true }).estado(abre[0]), 'vazio'); assert.equal(S({ ['p' + AQUI]: 'ana' }).estado(abre[0]), 'nao')
  assert.equal(S().estado(semAbrir), 'sim'); assert.equal(S({ ['v' + AQUI]: true }).estado(semAbrir), 'vazio'); assert.equal(S({ ['v' + AQUI]: true, [AQUI]: [{ id: 'x' }] }).estado(semAbrir), 'sim')
  const b = S({ ['v' + AQUI + '#ana']: true }); assert.equal(b.estado(pista, 'ana'), 'vazio'); assert.equal(b.estado(pista, 'bia'), 'sim')
  assert.equal(S().estado('minecraft:stone'), 'nao'); assert.equal(S().estado('minecraft:chiseled_bookshelf'), 'vazio')
  { const s = S(); assert.equal(s.intEstado({ uuid: 'ana', server: s.srv }, { id: 'minecraft:chiseled_bookshelf', blockState: 'Block{x}[facing=north,slot_3_occupied=true]', level: s.level, x: 1, y: 64, z: 2 }), 'sim') }
})
test('perguntar não muda nada no mundo', () => {
  const s = S({ ['v' + AQUI]: true, [AQUI]: [{ id: 'x' }] }), antes = JSON.stringify(s.srv.persistentData.simples())
  for (const id of Object.keys(s.global.REGISTRO.TIPO)) s.estado(id)
  assert.equal(JSON.stringify(s.srv.persistentData.simples()), antes); assert.deepEqual(simples(s.global.REG.vivos), {})
})
test('o servidor só responde sobre o que está ao alcance', () => {
  const s = S(), dito = [], vai = x => s.dispara('NetworkEvents.dataReceived', { data: new Tag({ x, y: 64, z: 2 }), player: { x: 0, y: 64, z: 0, uuid: 'ana', server: s.srv, level: { getBlock: (a, b, c) => ({ id: 'minecraft:stone', level: s.level, x: a, y: b, z: c }) }, sendData: (c, d) => dito.push([c, d.x, d.e]) } })
  vai(3); vai(300); assert.deepEqual(dito, [['apoc_interagir', 3, 'nao']])
})
test('porta de ferro: só a que tem chave, nas duas metades e também no prédio espelhado', () => {
  const t = fs.readFileSync(path.join(RAIZ, 'server_scripts/historia_mundo.js'), 'utf8'), f = /^function hwPuerta[\s\S]*?^}/m.exec(t)[0]
  for (const [esp, x, z] of [[false, 103, 205], [true, 128, 226]]) {
    const c = { HWM: { lugares: { a: {}, b: { lote: [32, 32], puertas: [{ en: [3, 1, 5], si: 'x' }] } } }, hwBase: () => ({ '@lote': [100, 64, 200, esp] }), Number, String }
    vm.createContext(c); vm.runInContext(f, c); const L = { dimension: 'minecraft:overworld', getServer: () => 1 }
    assert.equal(c.hwPuerta(L, x, 65, z).y, 65); assert.equal(c.hwPuerta(L, x, 66, z).y, 65); assert.equal(c.hwPuerta(L, x, 67, z), null); assert.equal(c.hwPuerta(L, x + 1, 65, z), null)
    assert.equal(c.hwPuerta({ dimension: 'minecraft:the_nether', getServer: () => 1 }, x, 65, z), null)
  }
})

// ---- o cliente
class Arma {} class Corpo {}
function tela(o = {}) {
  const mandou = [], escrito = [], mira = { x: 1, y: 64, z: 2, tipo: 'BLOCK', tag: true }, hora = { t: 10000 }
  const mc = { font: { width: t => { assert.equal(typeof t, 'string'); return 60 } }, get hitResult() { return { getType: () => mira.tipo, getBlockPos: () => ({ getX: () => mira.x, getY: () => mira.y, getZ: () => mira.z }) } },
    player: { isSpectator: () => false, getMainHandItem: () => ({ getItem: () => o.mao === undefined ? new Arma() : o.mao }), level: { getBlock: () => ({ hasTag: t => { assert.equal(t, 'apocalypse:interact_ask'); return mira.tag } }) }, sendData: (c, d) => mandou.push(d.x) } }
  const s = carrega(['client_scripts/interagir.js'], { cliente: true, globais: { Date: { now: () => hora.t } }, java: {
    'net.minecraft.client.Minecraft': { getInstance: () => mc }, 'net.minecraft.network.chat.Component': { translatable: k => ({ getString: () => k }) }, 'com.tacz.guns.api.item.IGun': Arma, 'me.xjqsh.lrtactical.api.item.IMeleeWeapon': Corpo,
    'com.tacz.guns.config.client.RenderConfig': { DISABLE_INTERACT_HUD_TEXT: { get: () => !!o.sem } } } })
  const passa = (id = 'tacz:tac_interact_key_overlay') => { let c = false; s.global.itgSobre({ getOverlay: () => ({ id: () => id }), setCanceled: v => { c = v }, getWindow: () => ({ getGuiScaledWidth: () => 400, getGuiScaledHeight: () => 200 }), getGuiGraphics: () => ({ drawWordWrap: (f, t, x, y) => escrito.push([t.getString(), x, y]) }) }); return c }
  const chega = e => s.dispara('NetworkEvents.dataReceived', { data: new Tag({ x: mira.x, y: mira.y, z: mira.z, e }) })
  return { s, passa, chega, mandou, escrito, mira, hora }
}
test('no cliente: espera a resposta, convida no que serve, diz vazio no revistado e cala no resto', () => {
  const r = tela(); assert.equal(r.passa(), true); assert.deepEqual(r.mandou, [1]); assert.deepEqual(r.escrito, [])
  r.chega('sim'); assert.equal(r.passa(), false)
  r.chega('vazio'); assert.equal(r.passa(), true); assert.deepEqual(r.escrito, [['apocalypse.search.hint_empty', 170, 75]])
  r.chega('nao'); assert.equal(r.passa(), true); assert.equal(r.escrito.length, 1); assert.deepEqual(r.s.log.error, [])
})
test('pergunta ao mirar outro bloco e a cada meio segundo, não a cada quadro; a resposta atrasada de outro bloco não vale', () => {
  const r = tela(); r.passa(); r.passa(); r.hora.t += 400; r.passa(); assert.equal(r.mandou.length, 1); r.hora.t += 100; r.passa(); assert.equal(r.mandou.length, 2)
  r.chega('sim'); r.mira.x = 5; r.hora.t += 10; assert.equal(r.passa(), true); assert.equal(r.mandou.length, 2); r.hora.t += 100; r.passa(); assert.equal(r.mandou[2], 5)
  r.s.dispara('NetworkEvents.dataReceived', { data: new Tag({ x: 1, y: 64, z: 2, e: 'sim' }) }); assert.equal(r.passa(), true)
})
test('o que não se pergunta fica como o TaCZ decidir, e outros textos da tela não são tocados', () => {
  const r = tela(); r.mira.tag = false; assert.equal(r.passa(), false); r.mira.tag = true; r.mira.tipo = 'MISS'; assert.equal(r.passa(), false); r.mira.tipo = 'BLOCK'
  assert.equal(r.passa('minecraft:hotbar'), false); assert.deepEqual(r.mandou, [])
})
test('o "vazio" sai uma vez só: arma de fogo pelo TaCZ, arma branca pelo LR Tactical, e respeita a opção de esconder', () => {
  for (const [mao, vezes, sem] of [[new Arma(), 1], [new Corpo(), 1], [{}, 0], [new Arma(), 0, true]]) {
    const r = tela({ mao, sem }); r.passa(); r.chega('vazio'); r.passa(); r.passa('lrtactical:lrt_interact_key_overlay'); assert.equal(r.escrito.length, vezes)
  }
})
