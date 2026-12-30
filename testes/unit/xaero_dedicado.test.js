// Xaero em servidor dedicado (xaero_dedicado.js): o cliente põe sozinho os efeitos que o servidor não conhece. Mundo local e mundo antigo não mudam.
const { test } = require('node:test'), as = require('node:assert/strict'), fs = require('fs'), path = require('path'), vm = require('vm')
const le = p => fs.readFileSync(path.join(__dirname, '..', '..', 'pack', 'kubejs', p, 'xaero_dedicado.js'), 'utf8'), fonte = le('client_scripts')
const MINI = 'xaerominimap:no_minimap', TODOS = ['xaeroworldmap:no_world_map', 'xaerominimap:no_entity_radar', 'xaerominimap:no_cave_maps', 'xaerominimap:no_waypoints', MINI].sort()
function jogo(op) {
  op = op || {}; const ev = {}, erros = [], registro = { fora: false }, efeitos = {}
  const j = { ef: new Map(), dim: 'minecraft:overworld', bolsa: [], cinto: [] }
  const p = { level: { get dimension() { return j.dim } }, inventory: { getContainerSize: () => j.bolsa.length, getItem: i => j.bolsa[i] },
    hasEffect: e => j.ef.has(e), getEffect: e => j.ef.get(e) || null, forceAddEffect: i => { j.ef.set(i.e, i) }, removeEffectNoUpdate: e => { j.ef.delete(e) } }
  const classes = {
    'net.minecraft.world.effect.MobEffectInstance': function (e, dur) { this.e = e; this.dur = dur },
    'net.minecraft.resources.ResourceLocation': function (s) { this.s = s },
    'net.minecraftforge.registries.ForgeRegistries': { MOB_EFFECTS: { containsKey: r => !op.semXaero && !registro.fora, getValue: r => registro.fora ? null : efeitos[r.s] = efeitos[r.s] || { id: r.s, nome: null, getDescriptionId() { return this.nome = this.nome || (registro.fora ? 'vazio' : 'effect.' + r.s.replace(':', '.')) } } } },
    'top.theillusivec4.curios.api.CuriosApi': { getCuriosInventory: () => ({ resolve: () => ({ isPresent: () => true, get: () => ({ getEquippedCurios: () => ({ getSlots: () => j.cinto.length, getStackInSlot: i => j.cinto[i] }) }) }) }) }
  }
  const c = { global: {}, console: { error: s => erros.push(s) }, Platform: { isLoaded: () => true, isClientEnvironment: () => !op.servidor }, StartupEvents: { postInit: f => f({}) }, Java: { loadClass: n => { as.ok(classes[n], n); return classes[n] } },
    Client: { player: p, getSingleplayerServer: () => op.local ? {} : null },
    NetworkEvents: { dataReceived: (k, f) => { ev[k] = f } }, ClientEvents: { tick: f => { ev.tick = f }, loggedOut: f => { ev.sai = f } } }
  vm.createContext(c); vm.runInContext(le('startup_scripts'), c); registro.fora = !op.local; if (!op.servidor) vm.runInContext(fonte, c)     // ao conectar, o Forge tira do registro o que o servidor não tem
  return Object.assign(j, { erros, papel: v => ev.apoc_mapa({ data: { getBoolean: () => v } }), tic: n => { for (let i = 0; i < (n || 1); i++) ev.tick({}) }, sai: () => { ev.sai({}); j.ef.clear() }, lista: () => [...j.ef.keys()].map(e => e.id).sort(), mini: () => efeitos[MINI], guardou: () => Object.keys(c.global.xaeroEfectos), recarrega: () => vm.runInContext(fonte, c) })
}
const nav = (on, gasto) => ({ id: 'apocalypse:drone_navigator', nbt: { getBoolean: k => k == 'on' && on }, getMaxDamage: () => 1800, getDamageValue: () => gasto || 0 })

test('jogador novo em servidor dedicado: sem minimapa, radar, cavernas, marcas nem mapa grande', () => {
  const j = jogo(); j.tic(3); as.deepEqual(j.lista(), [], 'antes de o servidor responder não mexe')
  j.papel(true); j.tic(); as.deepEqual(j.lista(), TODOS); as.ok([...j.ef.values()].every(i => i.dur == -1)); as.equal(j.mini().getDescriptionId(), 'effect.xaerominimap.no_minimap', 'o nome fica guardado: a lista do inventário os reconhece por ele')
  j.ef.clear(); j.tic(); as.deepEqual(j.lista(), TODOS, 'morrer ou mudar de dimensão cria outro jogador: volta no tique seguinte'); as.deepEqual(j.erros, [])
})
test('mundo antigo, mundo local e pack sem Xaero ficam como estão', () => {
  let j = jogo(); j.papel(false); j.tic(20); as.deepEqual(j.lista(), [])
  j = jogo({ local: true }); j.papel(true); j.tic(20); as.deepEqual(j.lista(), [])
  j = jogo({ semXaero: true }); j.papel(true); j.tic(20); as.deepEqual([j.lista(), j.erros], [[], []])
})
test('o navegador ligado devolve só o minimapa, na mochila ou no cinto', () => {
  const j = jogo(), sem = TODOS.filter(x => x != MINI); j.papel(true); j.tic(10)
  j.bolsa = [nav(false)]; j.tic(10); as.deepEqual(j.lista(), TODOS)
  j.bolsa = [nav(true)]; j.tic(10); as.deepEqual(j.lista(), sem)
  j.dim = 'minecraft:the_nether'; j.tic(10); as.deepEqual(j.lista(), TODOS, 'fora da superfície não'); j.dim = 'minecraft:overworld'
  j.bolsa = [nav(true, 1799)]; j.tic(10); as.deepEqual(j.lista(), TODOS, 'sem pilha não')
  j.bolsa = []; j.cinto = [nav(true)]; j.tic(10); as.deepEqual(j.lista(), sem)
})
test('só tira o que ele mesmo pôs, também depois de recarregar os recursos', () => {
  const j = jogo(); j.papel(true); j.tic(10); j.recarrega(); j.bolsa = [nav(true)]; j.tic(10); as.ok(!j.ef.has(j.mini()))
  const alheio = { e: j.mini() }; j.ef.set(j.mini(), alheio); j.bolsa = []; j.tic(10); j.bolsa = [nav(true)]; j.tic(10); as.equal(j.ef.get(j.mini()), alheio, 'o de outro (terminal ou servidor) fica')
})
test('ao sair de um servidor esquece tudo', () => {
  const j = jogo(); j.papel(true); j.tic(); j.sai(); j.tic(20); as.deepEqual(j.lista(), [], 'o próximo servidor pode não ser deste pack')
})
test('no próprio servidor dedicado não procura nada', () => { as.deepEqual(jogo({ servidor: true }).guardou(), []) })
