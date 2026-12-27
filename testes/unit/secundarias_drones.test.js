// Joan and the Drones com o motor de verdade da história e um mundo de mentira onde cada drone voa tick por tick: os dois jeitos, errar, largar, reiniciar, dois jogadores.  node --test testes/unit/secundarias_drones.test.js
const { test } = require('node:test'), as = require('node:assert/strict'), fs = require('fs'), path = require('path'), vm = require('vm')
const R = process.env.APOC_RAIZ || path.join(__dirname, '..', '..'), S = path.join(R, 'pack/kubejs/server_scripts'), T = path.join(R, 'pack/kubejs/assets/apocalypse_side/lang'), le = f => fs.readFileSync(path.join(S, f), 'utf8')
const D = 'apocalypse.side.drones.', PASSOS = { 1: 'joan_harbor', 2: 'joan_post', 3: 'joan_camp' }
function mundo(o = {}) {
  const w = { disco: {}, mem: {}, js: [], pd: {}, blocos: {}, cmd: [], ent: [], tick: 3, tempo: 10 * 24000 + 3000, evs: {}, dif: 'normal' }, s = { console: { ...console, error: (...a) => { throw new Error(a.join(' ')) } } }; s.global = s
  const liga = n => new Proxy({}, { get: (_, k) => (a, b) => { (w.evs[n + '.' + k] = w.evs[n + '.' + k] || []).push(b ? [a, b] : [null, a]) } })
  Object.assign(s, { ServerEvents: liga('server'), BlockEvents: liga('bloco'), ItemEvents: liga('item'), Text: { translate: (k, a) => k + (a ? ' ' + a.join('/') : '') }, PS_Mano: 'MAIN_HAND', PS_Alto: { MOTION_BLOCKING_NO_LEAVES: 0 },
    PS_AABB: function () {}, PS_Pos: function (x, y, z) { Object.assign(this, { x, y, z }) }, psSueloMedio: () => 64, psCargado: () => o.carregado !== false,
    psPiso: (_, x, y, z) => y == 64 && !(o.tapado && o.tapado(x, z)), psCerca: (_, x, z, r) => w.js.find(j => Math.hypot(j.p.x - x, j.p.z - z) < r) || null,
    PS: { dia: () => Math.floor(w.tempo / 24000), hora: () => w.tempo % 24000, piso: (lv, x, z) => s.psPiso(lv, Math.floor(x), 64, Math.floor(z)) ? { x: Math.floor(x), y: 64, z: Math.floor(z) } : null },
    SC: { tick: {}, dist: (p, l) => Math.hypot(p.x - l.x, p.z - l.z), hecho: (p, k) => s.HIST.hecho(p.j.ctx, k), mundo: (_, k) => Object.keys(s.HIST.mundo(ctx0()).h).includes(k), evento: (p, e) => s.HIST.cuenta(p.j.ctx, 'evento:' + e) }, hwCtx: p => p.j.ctx, hwBase: () => o.base === undefined ? {} : o.base, histLugar: (_, id) => ({ x: { puerto: 0, puesto: 1000, base: 2000 }[id], z: 0 }) })
  vm.createContext(s)
  fs.readdirSync(S).filter(f => /^historia_(?!mundo|sec_)|^historia_sec_drones/.test(f)).map(f => [+(/^\/\/ priority: (-?\d+)/.exec(le(f)) || [0, 0])[1], f]).sort((a, b) => b[0] - a[0]).forEach(q => vm.runInContext(le(q[1]), s, { filename: q[1] }))
  const ctx0 = () => w.js[0].ctx
  vm.runInContext(le('sec_drones.js'), s, { filename: 'sec_drones.js' }); w.s = s; w.J = s.JOAN; w.H = s.HIST
  const cruza = (x, y, z) => ({ id: w.blocos[[x, y, z]] || 'minecraft:air' })
  const lv = { getBlock: cruza, canSeeSky: () => true, getHeight: () => 64, getDifficulty: () => w.dif, getEntitiesWithin: () => { const l = w.ent.filter(e => !e.foi); return { size: () => l.length, get: i => l[i] } },
    createEntity: id => { const e = { type: id, tags: [], inv: 0, x: 0, y: 0, z: 0, rastro: [], mergeNbt: n => { e.nbt = n; e.tags = n.Tags }, getTags: () => ({ contains: t => e.tags.includes(t) }), setPos: (x, y, z) => { as.ok([x, y, z].every(Number.isFinite)); Object.assign(e, { x, y, z }); e.rastro.push([x, y, z]) }, spawn: () => w.ent.push(e), discard: () => { e.foi = true }, isRemoved: () => !!e.foi, getInvulnerableTicks: () => e.inv, setInvulnerableTicks: v => { e.inv = v }, setYaw() {}, setYBodyRot() {}, setYHeadRot() {} }; return e } }
  w.sv = { get players() { return w.js.map(j => j.p) }, overworld: () => lv, persistentData: { getString: k => w.pd[k] || '', putString: (k, v) => { w.pd[k] = v } }, runCommandSilent: c => { w.cmd.push(c); const m = / run setblock (-?\d+) (-?\d+) (-?\d+) (\S+)( keep)?/.exec(c); if (m && !(m[5] && w.blocos[[m[1], m[2], m[3]]])) { if (m[4] == 'minecraft:air') delete w.blocos[[m[1], m[2], m[3]]]; else w.blocos[[m[1], m[2], m[3]]] = m[4] } } }
  w.entra = (n, grupo) => {
    let reloj = 5000; const j = { dito: [], papel: [], avisos: [], ganhou: [] }
    j.ctx = { uuid: n, mem: w.mem, grupo: () => grupo || '', lee: k => w.disco[k] || '', guarda: (k, v) => { w.disco[k] = v }, dia: () => s.PS.dia(), hora: () => s.PS.hora(), minuto: () => 1e5, entro: () => 0, etapa: () => false, cine: () => false, dist: () => 1e9, reloj: () => reloj, saca: () => true, da: (p, l) => l.forEach(q => j.ganhou.push(q[0])), paso: (p, como, op) => { if (p.papel) j.papel.push(p.papel); j.dito.push(...w.H.lineas(j.ctx, p, como, op)) } }
    j.fala = (id, ag) => { for (let k = 0; k < 20; k++) { reloj += 5000; const r = w.H.usa(j.ctx, 'habla', id, ag); if (r.tipo != 'paso' || r.paso.id.startsWith('joan_')) return r.tipo } }; j.ha = k => w.H.hecho(j.ctx, k); j.pon = (...l) => l.forEach(k => { w.H.avance(j.ctx).h[k] = 9; w.H.mundo(j.ctx).h[k] = 9 })
    j.p = { x: 0, y: 64, z: 0, j, level: { dimension: 'minecraft:overworld' }, isSpectator: () => false, isCrouching: () => false, displayClientMessage: t => j.avisos.push(t) }; w.js.push(j); return j
  }
  w.anda = n => { for (let i = 0; i < n; i++) { w.tick++; if (w.tick % 10 == 3) s.SC.tick.drones(w.sv, w.tick); w.evs['server.tick'].forEach(q => q[1]({ server: w.sv })); if (w.tick % 20 == 0) w.js.forEach(j => w.H.ciclo(j.ctx)) } }
  w.hora = h => { w.tempo = Math.floor(w.tempo / 24000) * 24000 + h }; w.vivos = () => w.ent.filter(e => !e.foi)
  w.toca = (j, i, vezes = 1) => { let r; for (let k = 0; k < vezes; k++) { let cancelou = false; w.evs['item.entityInteracted'].forEach(q => q[1]({ target: w.J.V[i] && w.J.V[i].e, hand: 'MAIN_HAND', server: w.sv, player: j.p, cancel: () => { cancelou = true } })); if (w.J.V[i]) as.ok(cancelou); w.anda(14) } return r }
  w.clica = (j, p) => { let c = false; w.evs['bloco.rightClicked'].forEach(q => q[1]({ hand: 'MAIN_HAND', level: { dimension: 'minecraft:overworld' }, server: w.sv, player: j.p, block: { x: p[0], y: p[1], z: p[2] }, cancel: () => { c = true } })); return c }
  w.mala = (x, z, id = 'doomsday_decoration:greenluggage') => { w.blocos[[x, 64, z]] = id; w.evs['bloco.placed'].forEach(q => q[1]({ block: { id, x, y: 64, z }, level: { dimension: 'minecraft:overworld' }, server: w.sv })) }
  w.reinicia = () => { w.mem = {}; w.js.forEach(j => { j.ctx.mem = w.mem }); w.evs['server.loaded'].forEach(q => q[1]({})) }
  return w
}
const pronto = o => { const w = mundo(o), j = w.entra('a'); j.pon('a4_dron'); w.anda(400); return [w, j] }

test('antes do drone da história não há nenhum no céu; depois, só o do porto', () => { const w = mundo(), j = w.entra('a'); w.anda(600); as.equal(w.ent.length, 0); as.equal(j.ha('joan_see'), false); j.pon('a4_dron'); w.anda(400); as.equal(w.vivos().length, 1); as.ok(j.ha('joan_see')); as.ok(w.vivos()[0].tags.includes('apoc_joan_1')) })
test('é inofensivo: sem inteligência, invulnerável, calado e com nome próprio, que é o que tira a barra', () => { const [w] = pronto(), n = w.vivos()[0].nbt; for (const k of ['NoAI', 'Invulnerable', 'Silent', 'PersistenceRequired', 'NoGravity']) as.equal(n[k], true, k); as.ok(n.CustomName.includes(w.J.NOMBRE)); as.ok(fs.readFileSync(path.join(R, 'pack/kubejs/startup_scripts/sec_drones_barra.js'), 'utf8').includes("'" + w.J.NOMBRE + "'")) })
test('de dia dá voltas no alto e nunca desce', () => { const [w] = pronto(), e = w.vivos()[0]; e.rastro = []; w.anda(1200); as.ok(e.rastro.length > 1000); as.ok(e.rastro.every(p => p[1] >= 64 + 13)); as.ok(Math.max(...e.rastro.map(p => p[0])) > 15 && Math.min(...e.rastro.map(p => p[0])) < -15); as.equal(e.inv, 0) })
test('de noite: desligar a bateria e quatro parafusos', () => {
  const [w, j] = pronto(); as.equal(j.fala('tully'), 'paso'); as.ok(j.ha('joan_ask')); as.deepEqual(j.papel, [D + 'howto']); as.equal(j.ganhou.filter(x => /luggage/.test(x)).length, 1)
  const d = w.J.datos(w.sv)[1]; as.equal(w.blocos[d.c], w.J.BATERIA); as.ok(w.clica(j, d.c)); as.equal(j.avisos.at(-1), D + 'idle')
  w.hora(14000); w.anda(500); const v = w.J.V[1]; as.equal(v.est, 'posado'); as.ok(v.llego); as.deepEqual([v.e.x, v.e.y, v.e.z], [...d.n]); as.equal(v.e.inv, 220, 'pousado fica apagado')
  as.ok(w.clica(j, d.c)); as.equal(j.avisos.at(-1), D + 'cut'); w.toca(j, 1, 3); as.equal(j.ha('joan_harbor'), false); as.equal(j.avisos.at(-1), D + 'screw 3/4'); w.toca(j, 1); w.anda(40)
  as.ok(j.ha('joan_harbor')); as.equal(j.papel.at(-1), D + 'list_1'); as.equal(w.vivos().length, 0); w.anda(2000); as.equal(w.vivos().length, 0, 'não volta')
})
test('mexer enquanto carrega: vai embora até a noite seguinte, sem machucar ninguém', () => {
  const [w, j] = pronto(); j.fala('tully'); w.hora(14000); w.anda(500); w.toca(j, 1); as.equal(j.avisos.at(-1), D + 'scared'); w.anda(600); as.equal(w.J.V[1].est, 'vuela', 'na mesma noite não desce de novo'); w.toca(j, 1, 6); as.equal(j.ha('joan_harbor'), false)
  w.tempo += 24000; w.anda(600); as.equal(w.J.V[1].est, 'posado'); w.clica(j, w.J.datos(w.sv)[1].c); w.toca(j, 1, 4); w.anda(40); as.ok(j.ha('joan_harbor'))
})
test('de dia: a mala o faz descer; em vinte segundos dá tempo, e a mala fica', () => {
  const [w, j] = pronto(); j.fala('tully'); w.mala(5, 7); as.equal(w.J.V[1].est, 'cebo'); w.toca(j, 1, 2); as.equal(w.J.V[1].tor, 0, 'no ar não se alcança'); for (let i = 0; i < 400 && !w.J.V[1].llego; i++) w.anda(1); const e = w.J.V[1].e; as.deepEqual([e.x, e.z], [5.5, 7.5]); as.ok(e.y - 64 < 1.5); as.equal(e.inv, 0, 'continua ligado')
  w.toca(j, 1, 4); w.anda(40); as.ok(j.ha('joan_harbor')); as.equal(w.blocos['5,64,7'], 'doomsday_decoration:greenluggage')
})
test('sem ninguém perto da mala, queima a mala, sobe e aceita outra', () => {
  const [w, j] = pronto(); j.fala('tully'); w.mala(5, 7); w.anda(1000); as.equal(w.blocos['5,64,7'], undefined); as.equal(w.J.V[1].est, 'vuela'); as.equal(j.avisos.at(-1), D + 'burned'); as.equal(j.ha('joan_harbor'), false)
  w.mala(-4, 3, 'doomsday_decoration:khakiluggage'); as.equal(w.J.V[1].est, 'cebo')
})
test('uma mala longe, ou outro bloco, não chama', () => { const [w] = pronto(); w.mala(60, 0); w.mala(3, 3, 'minecraft:chest'); as.equal(w.J.V[1].est, 'vuela') })
test('se a mala queima mas alguém já pôs outro bloco ali, o bloco fica', () => { const [w] = pronto(); w.mala(5, 7); w.anda(300); w.blocos['5,64,7'] = 'minecraft:chest'; w.anda(700); as.equal(w.blocos['5,64,7'], 'minecraft:chest') })
test('nunca anda de lado perto do chão: não atravessa casas', () => {
  const [w, j] = pronto(); const e = w.vivos()[0]; e.rastro = []; w.mala(5, 7); w.anda(1000); w.hora(14000); w.anda(600); w.hora(3000); w.tempo += 24000; w.anda(600); w.mala(-9, 2); w.anda(900)
  for (let i = 1; i < e.rastro.length; i++) { const [a, b] = [e.rastro[i - 1], e.rastro[i]]; if (Math.hypot(a[0] - b[0], a[2] - b[2]) > 0.61) as.fail('salto ' + a + ' ' + b); if (Math.min(a[1], b[1]) < 76) as.ok(Math.hypot(a[0] - b[0], a[2] - b[2]) < 0.6 && Math.abs(a[1] - b[1]) <= 0.3001); if (Math.min(a[1], b[1]) < 74) as.ok(Math.hypot(a[0] - b[0], a[2] - b[2]) < 0.01, 'de lado em ' + b) }
})
test('o servidor cai com o drone embaixo, junto da mala, e volta de noite: sobe antes de ir para o ninho', () => {
  const [w] = pronto(); w.mala(5, 7); w.anda(300); const e = w.J.V[1].e; as.ok(e.y < 66); w.hora(14000); w.reinicia(); e.rastro = []; w.anda(700); as.equal(w.J.V[1].e, e); as.ok(w.J.V[1].llego); as.equal(w.J.V[1].est, 'posado')
  for (let i = 1; i < e.rastro.length; i++) if (e.rastro[i][1] < 74) as.ok(Math.hypot(e.rastro[i][0] - e.rastro[i - 1][0], e.rastro[i][2] - e.rastro[i - 1][2]) < 0.01, 'de lado em ' + e.rastro[i])
})
test('levar a bateria embora também corta a carga', () => { const [w, j] = pronto(); j.fala('tully'); w.hora(14000); w.anda(500); delete w.blocos[w.J.datos(w.sv)[1].c]; w.toca(j, 1, 4); w.anda(40); as.ok(j.ha('joan_harbor')) })
test('desarmar antes de falar com Joan também vale', () => { const [w, j] = pronto(); w.mala(5, 7); w.anda(300); w.toca(j, 1, 4); w.anda(40); as.equal(j.ha('joan_harbor'), false); j.fala('tully'); w.anda(40); as.ok(j.ha('joan_harbor')); as.equal(j.papel.length, 2) })
test('quem se afasta: some, e ao voltar é um só, também depois de reiniciar no meio', () => {
  const [w, j] = pronto(); j.fala('tully'); j.p.x = 400; w.anda(60); as.equal(w.vivos().length, 0); j.p.x = 0; w.anda(60); as.equal(w.vivos().length, 1); const d = JSON.stringify(w.J.datos(w.sv))
  w.hora(14000); w.anda(500); w.reinicia(); w.anda(200); as.equal(w.vivos().length, 1, 'adota o que ficou salvo no mundo'); as.equal(JSON.stringify(w.J.datos(w.sv)), d, 'o ninho não muda'); as.ok(j.ha('joan_ask'))
  w.s.JOAN.V = {}; const outro = w.sv.overworld().createEntity('minecraft:wither'); outro.mergeNbt({ Tags: ['apoc_joan', 'apoc_joan_1'] }); outro.spawn(); w.anda(220); as.equal(w.vivos().length, 1, 'os repetidos saem')
})
test('reiniciar depois de desarmar: não volta, e o segundo jogador ainda lê a lista nos restos', () => {
  const [w, j] = pronto(); j.fala('tully'); w.mala(5, 7); w.anda(300); w.toca(j, 1, 4); w.anda(40); w.reinicia(); w.anda(400); as.equal(w.vivos().length, 0); as.ok(j.ha('joan_harbor')); const b = w.entra('b'); b.pon('a4_dron', 'joan_see'); b.fala('tully'); w.anda(60); as.ok(b.ha('joan_harbor')); as.equal(b.papel.at(-1), D + 'list_1')
  const c = w.entra('c'); c.p.x = 300; c.pon('a4_dron', 'joan_see'); c.fala('tully'); w.anda(60); as.equal(c.ha('joan_harbor'), false, 'de longe não conta')
})
test('em grupo vale para os dois, e o prêmio sai uma vez para cada um', () => { const w = mundo(), a = w.entra('a', 'g'), b = w.entra('b', 'g'); w.H.revisaGrupo(a.ctx); w.H.revisaGrupo(b.ctx); a.pon('a4_dron'); w.anda(400); a.fala('tully'); w.mala(5, 7); w.anda(300); w.toca(a, 1, 2); w.toca(b, 1, 2); w.anda(80); as.ok(a.ha('joan_harbor') && b.ha('joan_harbor')); for (const j of [a, b]) as.equal(j.ganhou.filter(x => x == 'create:electron_tube').length, 1) })
test('os três, em qualquer ordem, e as três respostas; Deegan reage a cada uma', () => {
  for (const [cliques, dato] of [[0, 'ella'], [1, 'tu'], [2, 'nadie']]) {
    const [w, j] = pronto(); j.fala('tully'); j.pon('a6_llega', 'a8_llega'); w.anda(400); as.equal(w.vivos().length, 1, 'só voa o que tem alguém perto'); as.notEqual(j.fala('tully'), 'pregunta')
    for (const i of [3, 1, 2]) { j.p.x = (i - 1) * 1000; w.hora(3000); w.anda(300); w.hora(14000); w.anda(700); const d = w.J.datos(w.sv)[i]; w.clica(j, d.c); w.toca(j, i, 4); w.anda(80); as.ok(j.ha(PASSOS[i]), 'drone ' + i) }
    as.equal(w.vivos().length, 0); as.notEqual(j.fala('tully'), 'pregunta', 'antes da lista de Rosa não pergunta'); j.pon('a9_lista'); as.equal(j.fala('tully'), 'pregunta'); for (let k = 0; k < cliques; k++) as.equal(j.fala('tully', true), 'pregunta'); as.equal(j.fala('tully', false), 'paso')
    as.equal(w.H.dato(j.ctx, 'joan'), dato); as.ok(j.ganhou.includes('kubejs:upgrade_torre_ia')); j.fala('deegan'); j.fala('deegan'); j.fala('deegan'); as.ok(j.ha('joan_after')); as.ok(j.dito.at(-1).endsWith({ ella: 'she', tu: 'me', nadie: 'nobody' }[dato] + '_deegan_1'))
  }
})
test('sem lugar plano, sem a história no lugar ou em pacífico: nada aparece e nada se pede', () => {
  for (const o of [{ tapado: () => true }, { base: null }, { carregado: false }]) { const [w, j] = pronto(o); w.anda(2000); as.equal(w.ent.length, 0); as.equal(j.ha('joan_see'), false) }
  const w = mundo(), j = w.entra('a'); w.dif = 'peaceful'; j.pon('a4_dron'); w.anda(400); as.equal(w.ent.length, 0)
})
test('o ninho não cai em cima de nada: três por três livre e a bateria ao lado', () => { const [w] = pronto({ tapado: (x, z) => Math.abs(x) < 25 && Math.abs(z) < 25 }), d = w.J.datos(w.sv)[1]; as.ok(Math.max(Math.abs(d.n[0] - 0.5), Math.abs(d.n[2] - 0.5)) >= 26); as.equal(Math.abs(d.c[0] + 0.5 - d.n[0]) + Math.abs(d.c[2] + 0.5 - d.n[2]), 3) })
test('nenhum passo da história espera por esta missão, e Joan só dá o sobrenome no ato 8', () => {
  const w = mundo(), H = w.H; H.orden.filter(k => !k.startsWith('joan_')).forEach(k => as.doesNotMatch(JSON.stringify({ ...H.pasos[k], de: 0 }), /joan_/, k)); const en = JSON.parse(fs.readFileSync(path.join(T, 'en_us.json'), 'utf8'))
  as.deepEqual(Object.keys(en).filter(k => k.startsWith(D) && /tully/i.test(en[k])), [D + 'list_3']); as.equal(H.orden.some(k => k.startsWith('joan_') && JSON.stringify(H.pasos[k].da || '').includes('drone_board')), false)
})
