// A Terminal tática: ligar, gastar, passar adiante, marcas e receita, com o código que vai no jogo.  node --test testes/unit/mapa_tatico.test.js
const { test } = require('node:test'), as = require('node:assert/strict'), vm = require('node:vm'), fs = require('node:fs'), path = require('node:path')
const PACK = path.join(__dirname, '../../pack'), le = p => fs.readFileSync(path.join(PACK, p), 'utf8')
const TER = 'apocalypse:tactical_terminal', NAV = 'apocalypse:drone_navigator', GPS = 'apocalypse:army_gps'

const A_PILHA = [TER, GPS, NAV, 'apocalypse:recon_drone']
const tag = () => ({ on: false, get(k) { return this[k] }, put(k, v) { this[k] = v }, getBoolean(k) { return !!this[k] }, putBoolean(k, v) { this[k] = v }, contains(k) { return k in this }, remove(k) { delete this[k] } })
const item = (id, pontos = 1799) => ({ id, nbt: null, getId() { return id }, isEmpty: () => false, dano: 1799 - pontos, getMaxDamage: () => 1800, getDamageValue() { return this.dano }, setDamageValue(n) { this.dano = n }, getOrCreateTag() { return this.nbt = this.nbt || tag() } })
const dados = () => { const m = {}; return { m, contains: k => k in m, getString: k => m[k] || '', putString: (k, v) => { m[k] = v }, getBoolean: k => !!m[k], putBoolean: (k, v) => { m[k] = v } } }
function jogo() {
  const ev = { tick: [], entra: [], volta: [], sai: [], clique: {}, rede: {} }, jogadores = [], server = { t: 0, getTickCount: () => server.t, players: jogadores, persistentData: dados(), runCommandSilent() {} }
  const de = id => (typeof id == 'string' ? id : id.id), receitas = []
  const ctx = vm.createContext({ JSON, Math, String, Number, global: { mapaEsAPila: s => A_PILHA.includes(s.getId()) }, console, VD: {}, vdApura: () => 0, vlHay: () => false,
    Platform: { isLoaded: () => true }, Java: { loadClass: () => ({ getCuriosInventory: p => ({ resolve: () => ({ isPresent: () => true, get: () => ({ getEquippedCurios: () => ({ getSlots: () => p.curios.length, getStackInSlot: i => p.curios[i] }) }) }) }) }) },
    ServerEvents: { tick: f => ev.tick.push(f), recipes: f => f({ shaped: (...a) => rec('shaped', a), shapeless: (...a) => rec('shapeless', a) }) }, PlayerEvents: { loggedIn: f => ev.entra.push(f), respawned: f => ev.volta.push(f), loggedOut: f => ev.sai.push(f) },
    ItemEvents: { rightClicked: (id, f) => { if (f) ev.clique[id] = f } }, NetworkEvents: { dataReceived: (c, f) => { ev.rede[c] = f } }, Item: { of: id => ({ id, nbt: null, isEmpty: () => false, getId() { return id }, getOrCreateTag() { return this.nbt = this.nbt || tag() }, ignoreNBT() { return this }, strongNBT() { this.exato = true; return this } }) } })
  function rec(tipo, a) { const r = { tipo, sai: a[0], a, volta: null, keepIngredient(q) { r.volta = q; return r }, id(i) { r.nome = i; return r } }; receitas.push(r); return r }
  for (const f of ['mapa_jugador', 'mapa_tatico']) vm.runInContext(le('kubejs/server_scripts/' + f + '.js'), ctx)
  const novo = (nome, itens = [], curios = []) => { const p = { username: nome, server, itens, curios, inventory: { getContainerSize: () => p.itens.length, getItem: i => p.itens[i] }, level: { dimension: 'minecraft:overworld' }, stats: { getPlayTime: () => 0 }, persistentData: dados(), x: 0, z: 0, msgs: [], ganha: [], give(s) { this.ganha.push(s) }, sendData: (c, d) => { if (c == 'apoc_tac') p.msgs.push(d.j ? JSON.parse(d.j) : d.k) } }; jogadores.push(p); return p }
  const q = { ctx, ev, server, receitas, de, novo, anda(n) { for (let i = 0; i < n; i++) { server.t++; ev.tick.forEach(f => f({ server })) } }, usa(p, s) { server.t += 10; ev.clique[s.id]({ player: p, item: s }) }, manda(p, o) { ev.rede.apoc_tac({ player: p, data: { getString: () => JSON.stringify(o) } }) }, entra(p) { ev.entra.forEach(f => f({ player: p })) }, estado: p => p.msgs.filter(m => m.on !== undefined).pop(), ditos: p => p.msgs.filter(m => typeof m == 'string') }
  return q
}
const ligada = s => !!(s.nbt && s.nbt.on)

test('liga e desliga com um clique, também quando ele chega pelas duas mãos', () => {
  const q = jogo(), a = item(TER), b = item(TER), p = q.novo('A', [a, b]); q.entra(p); q.usa(p, a); as.ok(ligada(a)); as.deepEqual(q.estado(p), { on: true, senal: true, pila: 1799, lleno: 1799 })
  q.ev.clique[TER]({ player: p, item: b }); as.ok(ligada(a) && !ligada(b), 'a outra mão não conta'); q.usa(p, a); as.ok(!ligada(a)); as.equal(q.estado(p).on, false); as.deepEqual(q.ditos(p), ['on', 'off'])
})
test('gasta um ponto a cada 4 s, duas horas por pilha; sem pilha desliga e avisa uma vez', () => {
  const q = jogo(), s = item(TER), p = q.novo('A', [s]); q.usa(p, s); q.anda(4000); as.equal(s.dano, 50); as.equal(1799 * 4 / 3600 > 1.99, true)
  s.dano = 1798; q.anda(400); as.equal(s.dano, 1799); as.ok(!ligada(s)); as.equal(q.estado(p).on, false); as.deepEqual(q.ditos(p), ['on', 'empty']); q.usa(p, s); as.ok(!ligada(s)); as.deepEqual(q.ditos(p), ['on', 'empty', 'empty'])
})
test('desligada, num baú ou fora do mundo normal não gasta', () => {
  const q = jogo(), s = item(TER), p = q.novo('A', [s]); q.anda(400); as.equal(s.dano, 0); q.usa(p, s); p.level.dimension = 'minecraft:the_nether'; q.anda(400); as.equal(s.dano, 0); as.deepEqual([q.estado(p).on, q.estado(p).senal], [true, false])
  p.level.dimension = 'minecraft:overworld'; q.anda(20); as.equal(q.estado(p).senal, true); p.itens = []; const d = s.dano; q.anda(400); as.equal(s.dano, d); as.equal(q.estado(p).on, false)
})
test('vale no Curios, e ao sair de lá apaga o mapa', () => {
  const q = jogo(), s = item(TER), p = q.novo('A', [s]); q.usa(p, s); p.itens = []; p.curios = [s]; q.anda(100); as.equal(q.estado(p).on, true); as.ok(s.dano > 0); p.curios = []; q.anda(20); as.equal(q.estado(p).on, false)
})
test('morrer ou entregar: quem fica sem ela perde o mapa, quem a recebe ligada passa a ver o dele, cada um com as suas marcas', () => {
  const q = jogo(), s = item(TER), a = q.novo('A', [s]), b = q.novo('B'); q.entra(a); q.entra(b); q.usa(a, s); q.manda(a, { op: 'pon', s: 2, c: 1, x: 10.7, z: -3.2, t: 'casa' }); a.itens = []; b.itens = [s]; q.anda(20)
  as.equal(q.estado(a).on, false); as.equal(q.estado(b).on, true); q.ev.volta.forEach(f => f({ player: a })); q.ev.volta.forEach(f => f({ player: b })); const m = p => JSON.parse(JSON.stringify(p.msgs.filter(x => x.marcas).pop().marcas)); as.deepEqual(m(a), [{ i: 1, x: 10, z: -4, s: 2, c: 1, t: 'casa' }]); as.deepEqual(m(b), [])
})
test('duas ligadas: só a primeira vale e gasta. Reconectar mantém ligada', () => {
  const q = jogo(), a = item(TER), b = item(TER), p = q.novo('A', [a, b]); q.usa(p, a); b.getOrCreateTag().on = true; q.anda(400); as.ok(ligada(a) && !ligada(b)); as.equal(b.dano, 0); p.msgs = []; q.ev.sai.forEach(f => f({ player: p })); q.entra(p); as.equal(q.estado(p).on, true)
  as.match(p.msgs.find(m => m.mundo).mundo, /^[a-z0-9]{16}$/); as.equal(q.server.persistentData.m.apoc_tatico_mundo, p.msgs.find(m => m.mundo).mundo)
})
test('nunca junto com o navegador; o GPS não muda', () => {
  const q = jogo(), t = item(TER), n = item(NAV), g = item(GPS), p = q.novo('A', [t, n, g]); q.usa(p, n); as.ok(ligada(n)); q.usa(p, t); as.ok(ligada(t) && !ligada(n)); q.anda(400); as.equal(n.dano, 0); q.usa(p, n); as.ok(ligada(n) && !ligada(t)); as.equal(q.estado(p).on, false); as.equal(g.dano, 0); as.equal(g.nbt, null)
  t.getOrCreateTag().on = true; const d = n.dano; q.anda(20); q.anda(400); as.equal(n.dano, d, 'recebida já ligada: quem gasta é ela')
})
test('marcas: põe, muda, apaga; pedido estranho não entra e sem terminal ligada nada muda', () => {
  const q = jogo(), s = item(TER), p = q.novo('A', [s]), d = () => JSON.parse(p.persistentData.m.apoc_tatico || '{"m":[]}').m; q.manda(p, { op: 'pon', x: 1, z: 1 }); as.equal(d().length, 0); q.usa(p, s)
  q.manda(p, { op: 'pon', s: 99, c: -1, x: 5, z: 6, t: '\u00a7cÁgua ' + 'x'.repeat(40) }); as.deepEqual([d()[0].s, d()[0].c], [0, 0]); as.match(d()[0].t, /^.{1,24}$/); as.ok(d()[0].t.includes('Água'))
  q.manda(p, { op: 'cambia', i: 1, s: 3, c: 4, x: 900, z: 900, t: 'poço' }); as.deepEqual(d()[0], { i: 1, x: 5, z: 6, s: 3, c: 4, t: 'poço' }, 'mudar não move'); q.manda(p, { op: 'cambia', i: 7, s: 1 }); q.manda(p, { op: 'pon', x: 'a', z: 1 }); q.manda(p, { op: 'pon', x: 4e7, z: 1 }); q.manda(p, null); as.equal(d().length, 1)
  for (let i = 0; i < 80; i++) q.manda(p, { op: 'pon', x: i, z: i, t: 'ç'.repeat(24) }); as.equal(d().length, 64); as.ok(Buffer.byteLength(p.persistentData.m.apoc_tatico) < 20000); q.manda(p, { op: 'borra', i: 1 }); as.equal(d().length, 63); q.manda(p, { op: 'apaga' }); as.ok(!ligada(s))
})
test('a receita não pede nada da história: bússola comum no centro, e gasta a pilha; recarrega com uma pilha', () => {
  const q = jogo(), r = q.receitas.filter(x => x.sai == TER), [faz, carga] = r; as.equal(r.length, 2); as.deepEqual([...faz.a[1]], ['PMP', 'ECE', 'PBP'])
  as.deepEqual(Object.fromEntries(Object.entries(faz.a[2]).map(([k, v]) => [k, q.de(v)])), { P: '#forge:plates/steel', M: 'securitycraft:camera_monitor', E: 'immersiveengineering:component_electronic', C: 'minecraft:compass', B: 'apocalypse:radio_battery' })
  as.equal(faz.a[2].C.exato, true, 'a bússola do Laboratório Zero não entra'); as.equal(faz.volta, null, 'nada volta: a pilha se gasta'); as.deepEqual([...carga.a[1]].map(q.de), [TER, 'apocalypse:radio_battery'])
  const usam = q.receitas.filter(x => x.sai != TER && JSON.stringify(x.a.slice(1)).includes(TER)); as.equal(usam.length, 0, 'nenhuma receita a desfaz'); as.ok(!/tip_craft|tactical_receiver/.test(le('kubejs/startup_scripts/mapa_jugador.js') + le('kubejs/server_scripts/mapa_tatico.js')))
})
test('não se encanta: sem carga de graça pelo Mending. Na mesa, na bigorna, nem se chegar encantada', () => {
  for (const id of A_PILHA) for (const onde of ['itens', 'curios']) {
    const q = jogo(), s = item(id), p = q.novo('A', onde == 'itens' ? [s] : [], onde == 'curios' ? [s] : []), l = [{ id: 'minecraft:mending', lvl: 1 }, { id: 'minecraft:unbreaking', lvl: 3 }]; l.size = () => 2; l.copy = () => Object.assign(l.slice(), { size: () => 2 }); s.getOrCreateTag().Enchantments = l; s.dano = 900; q.anda(60)
    as.ok(!('Enchantments' in s.nbt), id + ': perde o encanto'); as.equal(s.dano, 900); as.deepEqual(p.ganha.map(b => [b.id, [...b.nbt.StoredEnchantments]]), [['minecraft:enchanted_book', [...l]]], id + ': um livro só, com os dois')
  }
  { const q = jogo(), s = item(TER), p = q.novo('A', [s]), e = item('minecraft:iron_sword'); p.itens.push(e); e.getOrCreateTag().Enchantments = [1]; q.usa(p, s); q.anda(60); as.ok(ligada(s)); as.ok('Enchantments' in e.nbt, 'a espada não perde nada'); as.equal(p.ganha.length, 0) }
  const ouve = {}, g = {}, cad = () => new Proxy(function () {}, { get: (_, k) => k == Symbol.toPrimitive ? () => '' : cad(), apply: () => cad() })
  vm.runInNewContext(le('kubejs/startup_scripts/mapa_jugador.js'), { global: g, String, RegExp, Text: cad(), StartupEvents: { registry() {} }, Platform: { isClientEnvironment: () => false }, ForgeEvents: { onEvent: (n, f) => { ouve[n.split('.').pop()] = f } } })
  const pilha = (id, enc = false) => ({ getId: () => id, isEnchanted: () => enc }), bigorna = (a, b) => { let fora = false; ouve.AnvilUpdateEvent({ getLeft: () => a, getRight: () => b, setCanceled(x) { fora = x } }); return fora }, mesa = a => { let n = 30; ouve.EnchantmentLevelSetEvent({ getItem: () => a, setEnchantLevel(x) { n = x } }); return n }
  for (const id of A_PILHA) as.deepEqual([bigorna(pilha(id), pilha('minecraft:enchanted_book')), bigorna(pilha(id), pilha(id, true)), bigorna(pilha(id), pilha(id)), mesa(pilha(id))], [true, true, false, 0], id)
  as.deepEqual([bigorna(pilha('minecraft:iron_sword'), pilha('minecraft:enchanted_book')), mesa(pilha('minecraft:iron_sword'))], [false, 30])
})
test('o GPS e o navegador continuam com as receitas de sempre', () => {
  const q = jogo(), r = Object.fromEntries(q.receitas.map(x => [x.nome, [x.sai, [...x.a[1]].map(q.de)]])), P = 'apocalypse:radio_battery'
  as.deepEqual(r['apocalypse:gps_nueva_pila'], [GPS, [GPS, P]]); as.deepEqual(r['apocalypse:drone_navigator'], [NAV, [GPS, 'apocalypse:drone_board', P]]); as.deepEqual(r['apocalypse:navigator_nueva_pila'], [NAV, [NAV, P]])
})
test('textos nas três línguas, com todas as chaves que o mapa usa', () => {
  const J = '../mods-propios/infectados/src/main/java/apocalypse/infectados/mapa/', tela = le(J + 'Pantalla.java'), usa = new Set(['on', 'off', 'empty', 'no_signal', 'tip', 'tip_battery', 'full']); for (const m of tela.matchAll(/Pluma\.t\("([\w.]+)"/g)) usa.add(m[1]); for (const m of tela.match(/NOMBRES = \{(.*?)\}/)[1].matchAll(/"(\w+)"/g)) usa.add(m[1]); for (const m of tela.matchAll(/"(mark\.\w+)"/g)) usa.add(m[1])
  const letras = le('kubejs/assets/apocalypse/font/tatico.json'), tem = new Set(JSON.parse(letras).providers.filter(x => x.chars).flatMap(x => x.chars.join('').split('')))
  for (const f of fs.readdirSync(path.join(PACK, 'kubejs/assets/apocalypse_mapa/lang'))) { const l = JSON.parse(le('kubejs/assets/apocalypse_mapa/lang/' + f)); as.ok(l['item.apocalypse.tactical_terminal'], f); for (const k of usa) { const v = l['apocalypse.tac.' + k]; as.ok(v, f + ' ' + k); for (const c of v.toUpperCase().replace('%S', '')) as.ok(c == ' ' || tem.has(c), `${f} ${k}: falta a letra ${c}`) } }
})
test('a tecla do mapa: ligada abre a terminal, também em mundo antigo; desligada volta ao papel', () => {
  const s = le('kubejs/client_scripts/mapa_jugador.js'), f = n => s.split('\n').find(l => l.startsWith('global.' + n + ' = ')), papel = [], tela = []; let on = true
  const c = vm.createContext({ global: { mapaTeclaAbrir: () => 77 }, String, MJ: { d: { hojas: ['road'] }, hoja: 'road' }, mjAbre: h => papel.push(h), console, Platform: { isLoaded: () => true }, Java: { loadClass: () => ({ activa: () => on, abre: k => tela.push(k) }) }, NetworkEvents: { dataReceived() {} }, ClientEvents: { tick() {} } })
  vm.runInContext(le('kubejs/client_scripts/mapa_tatico.js') + '\n' + f('mapaPorTecla') + '\n' + f('mapaAlAbrir'), c); const xaero = () => { const e = { fora: false, getNewScreen: () => ({ getClass: () => ({ getName: () => 'xaero.map.gui.GuiMap' }) }), setCanceled() { e.fora = true } }; c.global.mapaAlAbrir(e); return e.fora }
  c.global.mapaPorTecla(); as.deepEqual([papel, tela], [[], [77]]); as.equal(xaero(), true); on = false; c.global.mapaPorTecla(); as.deepEqual([papel, tela], [['road'], [77]]); as.equal(xaero(), false, 'num mundo antigo o Xaero continua')
  as.match(le('kubejs/startup_scripts/mapa_jugador.js'), /InputEvent\$Key'.*global\.mapaTactico\(\)/)
})
