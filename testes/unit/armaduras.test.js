// Armaduras e escudos: dados e funções puras, sem abrir o jogo.  node --test testes/unit/armaduras.test.js
const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path'), vm = require('vm')
const R = path.join(__dirname, '..', '..', 'pack'), WORLD = path.join(R, 'resourcepacks', 'Apocalypse Survival - World', 'assets'), lee = f => fs.readFileSync(path.join(R, f), 'utf8')
const pasta = n => path.join(n === 'kubejs' ? path.join(R, 'kubejs', 'assets') : WORLD, n)
const ctx = vm.createContext({ console, Date, Math, Platform: { isClientEnvironment: () => false } }); ctx.global = ctx
vm.runInContext(lee('kubejs/startup_scripts/proteccion_modelo.js') + '\n' + lee('kubejs/startup_scripts/proteccion.js') + '\nglobal.f={proItem,proVersao,PRO_MEMBROS}', ctx)
const M = ctx.PROTECCION_MODELO, F = ctx.f

test('cada item da família encontra o seu jogo e a sua parte', () => {
  const casos = { 'minecraft:leather_helmet': ['leather', 0], 'minecraft:golden_boots': ['gold', 3], 'minecraft:netherite_leggings': ['netherite', 2], 'minecraft:chainmail_chestplate': ['chainmail', 1],
    'mekanismtools:steel_helmet': ['steel', 0], 'tfmg:steel_chestplate': ['steel', 1], 'immersiveengineering:armor_steel_boots': ['steel', 3] }
  for (const id in casos) { const k = F.proItem(id); assert.ok(k, id); assert.deepEqual([k.jogo, k.parte], casos[id]) }
})
test('o que não é da família fica como está', () => {
  for (const id of ['minecraft:turtle_helmet', 'minecraft:elytra', 'minecraft:diamond_horse_armor', 'create:copper_diving_helmet', 'mekanismtools:bronze_helmet', 'minecraft:player_head', 'minecraft:iron_sword']) assert.equal(F.proItem(id), null, id)
})
test('a versão é estável por pessoa e reparte as três', () => {
  const n = [0, 0, 0]; for (let i = 0; i < 3000; i++) { const u = require('crypto').randomUUID(); assert.equal(F.proVersao(u, 1), F.proVersao(u, 1)); n[F.proVersao(u, i % 4)]++ }
  n.forEach(v => assert.ok(v > 850 && v < 1150, 'reparto ' + n))
})
test('sete jogos completos: quatro partes nas três versões, com textura dentro do atlas e em inteiros', () => {
  assert.equal(Object.keys(M.juegos).length, 7)
  for (const j in M.juegos) {
    for (let p = 0; p < 4; p++) for (const v of '012') assert.ok(M.juegos[j].some(q => q[0] === p && q[2].includes(v)), `${j} ${p} ${v}`)
    for (const q of M.juegos[j]) {
      assert.ok(Number.isInteger(q[5]) && Number.isInteger(q[6]), j + ' uv entero'); assert.ok(q[1] >= 0 && q[1] < 6)
      const [w, h, d] = q[9]; assert.ok(q[5] + 2 * (w + d) <= M.ancho + 1 && q[6] + h + d <= M.alto + 1, j + ' fuera del atlas')
    }
  }
})
test('limite de peças por pessoa', () => { for (const j in M.juegos) for (const v of '012') assert.ok(M.juegos[j].filter(q => q[2].includes(v)).length <= 80, j + v) })
test('todo modelo de escudo aponta para arquivos que existem', () => {
  const ruta = id => { const [n, r] = id.split(':'); return path.join(pasta(n), 'models', r + '.json') }
  const nossos = path.join(pasta('kubejs'), 'models/item/shield'), mek = path.join(pasta('mekanismtools'), 'models/item')
  const lista = [path.join(pasta('minecraft'), 'models/item/shield.json'), ...fs.readdirSync(mek).filter(f => f.endsWith('_shield.json')).map(f => path.join(mek, f)), ...fs.readdirSync(nossos).map(f => path.join(nossos, f))]
  assert.ok(lista.length >= 25)
  for (const f of lista) {
    const j = JSON.parse(fs.readFileSync(f))
    ;[j.parent, ...(j.overrides || []).map(o => o.model)].filter(Boolean).forEach(m => assert.ok(fs.existsSync(ruta(m)), f + ' -> ' + m))
    Object.values(j.textures || {}).forEach(x => { const [n, r] = x.split(':'); assert.ok(fs.existsSync(path.join(pasta(n), 'textures', r + '.png')), x) })
  }
})
test('o escudo pesado não tem peças que brilham', () => {
  const j = JSON.parse(fs.readFileSync(path.join(pasta('kubejs'), 'models/item/shield/heavy.json')))
  j.elements.forEach(e => assert.ok(!e.forge_data || !e.forge_data.block_light, JSON.stringify(e.forge_data)))
})
test('o escudo do inventário recebe o desenho, uma vez; o evento só traz uma cópia', () => {
  const novo = (id, nbt) => ({ id, nbt, getId() { return this.id }, getOrCreateTag() { this.nbt = this.nbt || {}; const n = this.nbt; return { contains: k => k in n, putInt: (k, v) => { n[k] = v } } }, copy() { return novo(this.id, this.nbt && { ...this.nbt }) } })
  let ouve = null; vm.runInNewContext(lee('kubejs/server_scripts/escudos.js'), { Math, String, PlayerEvents: { inventoryChanged: (id, f) => { assert.equal(id, 'minecraft:shield'); ouve = f } } })
  const itens = [novo('minecraft:dirt'), novo('minecraft:shield'), novo('minecraft:shield', { CustomModelData: 2, Damage: 7 }), novo('mekanismtools:steel_shield')]
  const evento = () => ouve({ item: itens[1].copy(), slot: 37, player: { getInventory: () => ({ getContainerSize: () => itens.length, getItem: i => itens[i] }) } })
  evento(); const n = itens[1].nbt.CustomModelData; assert.ok(n >= 1 && n <= 3, 'tem ' + n)
  for (let i = 0; i < 20; i++) evento(); assert.equal(itens[1].nbt.CustomModelData, n, 'não troca depois')
  assert.deepEqual(itens[2].nbt, { CustomModelData: 2, Damage: 7 }); assert.equal(itens[0].nbt, undefined); assert.equal(itens[3].nbt, undefined)
})
