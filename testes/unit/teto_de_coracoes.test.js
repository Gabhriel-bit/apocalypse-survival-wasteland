// Teto de corações (startup_scripts/teto_de_coracoes.js) e fragmento de coração fora do saque
const test = require('node:test'), assert = require('node:assert/strict'), fs = require('fs'), path = require('path'), vm = require('vm')
const R = path.join(__dirname, '../..'), le = f => fs.readFileSync(path.join(R, f), 'utf8'), K = 'pack/kubejs/'
function liga(arq) { const ev = {}, c = { global: {}, Text: { translate: (...a) => a }, ForgeEvents: { onEvent: (n, f) => { ev[n] = f } }, Java: { loadClass: () => ({ PLAYER_VARIABLES_CAPABILITY: 'cap' }) } }; vm.runInNewContext(le(arq), c); return { c, ev } }

test('corações: o sexto pedaço e o segundo Eternal não entram; quem já passa do teto não perde nada', () => {
  const { ev } = liga(K + 'startup_scripts/teto_de_coracoes.js'), fn = Object.values(ev)[0]; assert.match(Object.keys(ev)[0], /RightClickItem$/)
  const clica = (id, v, cliente) => { const r = { avisos: [], v }; fn({ getItemStack: () => ({ getId: () => id }), setCanceled: q => { r.nao = q }, getEntity: () => ({ level: { isClientSide: () => !!cliente }, getCapability: () => ({ orElse: () => v }), displayClientMessage: t => r.avisos.push(t) }) }); return r }
  const P = 'simple_hearts:heart_piece', E = 'simple_hearts:eternal_heart'
  assert.equal(clica(P, { HeartPieceCount: 4, EternalHeartCount: 1 }).nao, undefined); assert.equal(clica(E, { HeartPieceCount: 9, EternalHeartCount: 0 }).nao, undefined); assert.equal(clica('minecraft:apple', { HeartPieceCount: 9, EternalHeartCount: 9 }).nao, undefined)
  const r = clica(P, { HeartPieceCount: 9, EternalHeartCount: 2 }); assert.equal(r.nao, true); assert.deepEqual(r.v, { HeartPieceCount: 9, EternalHeartCount: 2 }); assert.equal(r.avisos.length, 1)
  assert.equal(clica(E, { EternalHeartCount: 1 }, true).nao, true); assert.equal(clica(E, { EternalHeartCount: 1 }, true).avisos.length, 0, 'o aviso sai só do servidor')
  for (const l of ['en_us', 'es_es', 'pt_br']) assert.match(JSON.parse(le(K + `assets/apocalypse/lang/${l}.json`))['apocalypse.avisos.heart_at_its_limit'], /%1\$s/)
  assert.ok(!fs.existsSync(path.join(R, 'pack/config/simplehearts.json')), 'baixar o limite do mod tira corações de quem já tem mais, ao renascer')
})
test('o fragmento de coração não sai de nenhuma tabela do pack, nem das que o mod dele soma aos cofres', () => {
  const anda = d => fs.readdirSync(path.join(R, d), { withFileTypes: true }).flatMap(x => x.isDirectory() ? anda(d + '/' + x.name) : d + '/' + x.name)
  assert.deepEqual(anda(K + 'data').filter(f => /loot_tables.*\.json$/.test(f) && le(f).includes('legendarysurvivaloverhaul:heart_')), [])
  for (const n of ['abandoned_mineshaft', 'bastion_treasure', 'buried_treasure', 'jungle_temple']) assert.ok(JSON.parse(le(K + `data/legendarysurvivaloverhaul/loot_tables/inject/chests/${n}.json`)).pools, n)
})
