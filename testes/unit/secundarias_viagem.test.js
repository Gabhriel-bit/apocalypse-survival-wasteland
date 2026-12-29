// The Last Trip com o motor de verdade da história e um rio de mentira, bloco por bloco: os quatro giros da ilha, remar sem luz, as tábuas, reiniciar, dois jogadores e a sessão de sábado.  node --test testes/unit/secundarias_viagem.test.js
const { test } = require('node:test'), as = require('node:assert/strict'), fs = require('fs'), path = require('path'), vm = require('vm')
const R = process.env.APOC_RAIZ || path.join(__dirname, '..', '..'), S = path.join(R, 'pack/kubejs/server_scripts'), T = path.join(R, 'pack/kubejs/assets/apocalypse_side/lang'), le = f => fs.readFileSync(path.join(S, f), 'utf8')
const D = 'apocalypse.side.trip.', Y = 64, trecho = (f, ini) => { const t = le(f), a = t.indexOf(ini); as.ok(a >= 0, ini); const l = t.slice(a, t.indexOf('\n', a)); return /\}\s*(\/\/.*)?$/.test(l) && (l.match(/\{/g) || []).length == (l.match(/\}/g) || []).length ? l : t.slice(a, t.indexOf('\n}', a) + 2) }
// o rio: a ilha em (0,0), a margem a `agua` blocos das tábuas e `alto` blocos acima do convés, e Deegan 30 blocos terra adentro
function mundo(o = {}) {
  const g = o.giro || 'e', agua = o.agua || 12, alto = o.alto === undefined ? 7 : o.alto, w = { disco: {}, mem: {}, js: [], pd: {}, bl: {}, cmd: [], quitas: [], tick: 3, tempo: 10 * 24000 + 3000, sitio: true, muro: false }, s = { console: { ...console, info() {}, error: (...a) => { throw new Error(a.join(' ')) } } }; s.global = s
  const evs = {}, M = { MOTION_BLOCKING_NO_LEAVES: 0 }, liga = new Proxy({}, { get: (_, k) => f => { (evs[k] = evs[k] || []).push(f) } })
  Object.assign(s, { ServerEvents: liga, PS_Alto: M, PS_Pos: function (x, y, z) { Object.assign(this, { x, y, z }) }, PS: { gente: {}, orden: [], vivos: {}, sucio: false, dados: {}, falas: [] }, SC: { tick: {}, habla: {} }, VD: { C: false, r: { lugares: [{ id: 'puerto', x: 0, z: 0, fs: o.semIlha ? [['apocalypse:puerto_c', 9, 9]] : [['apocalypse:puerto_c', 9, 9], ['apocalypse:barcaza_isla_' + g, 0, 0]] }] } } })
  const PS = s.PS, SC = s.SC; s.psDe = (_, id) => PS.dados[id] = PS.dados[id] || {}; s.psHorda = () => !!w.horda
  Object.assign(PS, { dato: s.psDe, dia: () => Math.floor(w.tempo / 24000), hora: () => w.tempo % 24000, horda: s.psHorda, guarda() {}, persona: d => { PS.gente[d.id] = d; PS.orden.push(d.id) }, dice: (_, p, id, l) => p.j.dito.push(...l), quita: (_, id) => { w.quitas.push(id); delete PS.vivos[id] }, lugares: () => [] })
  Object.assign(SC, { dist: (p, l) => Math.hypot(p.x - l.x, p.z - l.z), hecho: (p, k) => s.HIST.hecho(p.j.ctx, k), dato: (p, k) => s.HIST.dato(p.j.ctx, k), evento: (p, e) => s.HIST.cuenta(p.j.ctx, 'evento:' + e), alHablar: (id, f) => { (SC.habla[id] = SC.habla[id] || []).push(f) }, saca: (p, t, n) => { as.equal(t, 'minecraft:planks'); if ((p.j.tabuas || 0) < n) return false; p.j.tabuas -= n; return true } })
  s.hwCtx = p => p.j.ctx; s.histSitio = (_, id) => id != 'deegan' || !w.sitio ? null : w.muro ? { x: 900.5, y: 70, z: 900.5, lugar: 'muro' } : { ...w.porto, lugar: 'puerto' }
  vm.createContext(s); s.psCargado = (lv, x, z) => lv.hasChunk(x >> 4, z >> 4); s.psGiro = (e, v) => { e.giro = v }
  for (const [f, i] of [['personas.js', 'function psLibre('], ['personas.js', 'function psPiso('], ['personas.js', 'PS.piso ='], ['personas.js', 'function psBusca('], ['personas.js', 'function psBuscaPaso('], ['personas.js', 'function psSueloMedio('], ['personas.js', 'PS.donde ='], ['personas.js', 'function psCerca('], ['personas.js', 'function psPisoEn('], ['sec_mundo.js', 'SC.camas =']]) vm.runInContext(trecho(f, i), s, { filename: f })
  PS.vive = (_, id, x, y, z) => { const q = s.psDe(0, id); q.hogar = [x, y, z]; q.c = [x, y, z]; q.l = 'hogar' }
  fs.readdirSync(S).filter(f => /^historia_(?!mundo|sec_)|^historia_sec_trip/.test(f)).map(f => [+(/^\/\/ priority: (-?\d+)/.exec(le(f)) || [0, 0])[1], f]).sort((a, b) => b[0] - a[0]).forEach(q => vm.runInContext(le(q[1]), s, { filename: q[1] }))
  PS.persona({ id: 'deegan', historia: true, nombre: 'Walter Deegan' }); vm.runInContext(le('personas_trip.js'), s); vm.runInContext(le('sec_trip.js'), s, { filename: 'sec_trip.js' }); w.s = s; w.TR = s.TRIP; w.H = s.HIST; w.PS = PS
  // terreno
  const m = w.TR.M[g], L = w.TR.LADO[g], t = m.tablones, av = (x, z) => (x - t[0]) * L[0] + (z - t[2]) * L[1], marcas = Object.values(m).flatMap(v => Array.isArray(v[0]) ? v : [v]), lado = [L[1], L[0]].map(Math.abs)
  const xs = marcas.map(v => v[0]), zs = marcas.map(v => v[2]), cx = [Math.min(...xs) - (L[0] < 0 ? 0 : 2), Math.max(...xs) + (L[0] > 0 ? 0 : 2)], cz = [Math.min(...zs) - (L[1] < 0 ? 0 : 2), Math.max(...zs) + (L[1] > 0 ? 0 : 2)], moveis = new Set([m.mesa, ...m.camas].map(v => v[0] + ',' + v[2]))
  w.ponto = (k, l = 0) => ({ x: t[0] + L[0] * k + lado[0] * l + 0.5, z: t[2] + L[1] * k + lado[1] * l + 0.5 }); w.porto = { ...w.ponto(agua + 30), y: Y + alto }
  w.que = (x, y, z) => { const k = w.bl[[x, y, z]]; if (k) return k; if (av(x, z) >= agua) return y < Y + (o.rampa ? Math.min(alto, 1 + Math.floor((av(x, z) - agua) / 2)) : alto) ? 'terra' : 'ar'; if (x >= cx[0] && x <= cx[1] && z >= cz[0] && z <= cz[1]) return y == Y - 1 || (y == Y && moveis.has(x + ',' + z)) ? 'madeira' : y < Y - 1 ? 'agua' : 'ar'; return y < Y - 1 ? 'agua' : 'ar' }
  const st = p => { const b = w.que(p.x, p.y, p.z); return { getFluidState: () => ({ isEmpty: () => b != 'agua' }), getCollisionShape: () => ({ isEmpty: () => b == 'ar' || b == 'agua' }) } }
  const lv = { hasChunk: () => w.carregado !== false, getBlockState: st, canSeeSky: () => !o.casa, getHeight: (_, x, z) => { for (let y = 90; y > 40; y--) if (w.que(x, y - 1, z) != 'ar') return y } }
  w.sv = { get players() { return w.js.map(j => j.p) }, overworld: () => lv, persistentData: { getString: k => w.pd[k] || '', putString: (k, v) => { w.pd[k] = v } }, runCommandSilent: c => { w.cmd.push(c); as.doesNotMatch(c, /NaN|undefined/); const q = / run setblock (-?\d+) (-?\d+) (-?\d+) (\S+)( keep)?/.exec(c); if (q) { const k = [+q[1], +q[2], +q[3]]; if (!q[5]) as.ok(['ar', 'agua'].includes(w.que(...k)), 'pisou ' + k + ' ' + w.que(...k)); if (!q[5] || w.que(...k) == 'ar') w.bl[k] = q[4] } } }
  w.entra = (n, grupo) => {
    let reloj = 5000; const j = { w, dito: [], ganhou: [] }
    j.ctx = { uuid: n, mem: w.mem, grupo: () => grupo || '', lee: k => w.disco[k] || '', guarda: (k, v) => { w.disco[k] = v }, dia: () => PS.dia(), hora: () => PS.hora(), minuto: () => 1e5, entro: () => 0, etapa: () => false, cine: () => false, dist: () => 1e9, reloj: () => reloj, saca: () => true, da: (p, l) => { if (p.id.startsWith('trip_')) l.forEach(q => j.ganhou.push(q[0])) }, paso: (p, como, op) => j.dito.push(...w.H.lineas(j.ctx, p, como, op)) }
    // como no jogo: primeiro a história, depois as conversas próprias
    j.fala = (id, ag) => { for (let k = 0; k < 20; k++) { reloj += 5000; const r = w.H.usa(j.ctx, 'habla', id, ag); if (r.tipo != 'paso' && r.tipo != 'pregunta') { (SC.habla[id] || []).some(f => f(w.sv, j.p, ag)); return r.tipo } if (r.tipo == 'pregunta' || r.paso.id.startsWith('trip_')) return r.tipo } }
    j.ha = k => w.H.hecho(j.ctx, k); j.pon = (...l) => l.forEach(k => { w.H.avance(j.ctx).h[k] = 9; w.H.mundo(j.ctx).h[k] = 9 }); j.vai = q => { j.p.x = q.x; j.p.z = q.z }
    const it = id => ({ id: id || 'minecraft:air', nbt: null }); j.mao = [null, null]; j.nbt = null
    j.p = { x: w.porto.x, y: Y, z: w.porto.z, uuid: n, j, level: { dimension: 'minecraft:overworld' }, isSpectator: () => false, getMainHandItem: () => ({ ...it(j.mao[0]), nbt: j.nbt }), getOffhandItem: () => it(j.mao[1]) }; w.js.push(j); return j
  }
  // os corpos: aparecem onde PS.donde diz, e andam até q.sale
  w.corpos = () => PS.orden.forEach(id => { const l = PS.donde(w.sv, PS.gente[id]), q = s.psDe(0, id), v = PS.vivos[id]; if (!v) { if (l && s.psCerca(w.sv, l.x, l.z, 72)) { q.l = l.id; q.c = [...l.c]; PS.vivos[id] = { e: { x: l.c[0] + 0.5, y: l.c[1], z: l.c[2] + 0.5 } } } } else if (q.sale && !q.quieta) Object.assign(v.e, { x: q.sale[0] + 0.5, y: q.sale[1], z: q.sale[2] + 0.5 }) })
  w.anda = n => { for (let i = 0; i < n; i++) { w.tick++; if (w.tick % 10 == 3) SC.tick.trip(w.sv, w.tick); if (w.tick % 20 == 0) { w.js.forEach(j => w.H.ciclo(j.ctx)); w.corpos() } } }
  w.hora = h => { w.tempo = Math.floor(w.tempo / 24000) * 24000 + h }; w.dia = d => { w.tempo = d * 24000 + w.tempo % 24000 }
  w.reinicia = () => { w.mem = {}; w.js.forEach(j => { j.ctx.mem = w.mem }); PS.vivos = {}; PS.dados = JSON.parse(JSON.stringify(PS.dados)); (evs.loaded || []).forEach(f => f({})) }
  w.ilha = { x: 16, z: 16 }; w.nora = () => { const c = PS.dados.nora.c; return { x: c[0], z: c[2] } }
  // a pé, do convés até Deegan: sobe um bloco, desce até três
  w.passa = () => { const ini = [t[0], Y, t[2]], fila = [ini], visto = new Set([String(ini)]); while (fila.length) { const [x, y, z] = fila.shift(); if (Math.hypot(x + 0.5 - w.porto.x, z + 0.5 - w.porto.z) < 2) return true; for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) for (const dy of [1, 0, -1, -2, -3]) { const q = [x + a, y + dy, z + b]; if (Math.abs(q[0]) > 90 || Math.abs(q[2]) > 90 || visto.has(String(q)) || !s.psPiso(lv, ...q) || (dy == 1 && w.que(x, y + 2, z) != 'ar')) continue; visto.add(String(q)); fila.push(q) } } return false }
  return w
}
const pronto = o => { const w = mundo(o), j = w.entra('a'); j.pon('a4_deegan'); w.anda(80); return [w, j] }
// escolhe: 0 = venha comigo, 1 = eu vou
const pede = (j, op) => { as.equal(j.fala('deegan'), 'pregunta'); as.equal(j.fala('deegan', op == 1), 'paso'); as.equal(j.ctx && String(vmDato(j)), op ? 'solo' : 'con'); as.ok(j.ha('trip_ask')) }
const visita = (w, j, op = 1) => { pede(j, op); j.vai(w.ilha); w.anda(60); as.equal(j.fala('nora'), 'paso'); as.ok(j.ha('trip_meet')); w.anda(40) }
const vmDato = j => j.w.H.dato(j.ctx, 'trip')
const GIROS = ['e', 's', 'o', 'n']

test('sem a ilha neste mundo, ou com o vale ainda sendo calculado: nada aparece e nada se pede', () => {
  const [w, j] = pronto({ semIlha: true }); w.anda(400); as.equal(j.ha('trip_see'), false); as.notEqual(j.fala('deegan'), 'pregunta'); as.ok(!w.PS.vivos.nora)
  const v = mundo(), k = v.entra('a'); v.s.VD.C = true; k.pon('a4_deegan'); v.anda(200); as.equal(k.ha('trip_see'), false); v.s.VD.C = false; v.anda(80); as.ok(k.ha('trip_see'))
})
test('só depois de conhecer Deegan, e só perto do porto', () => { const w = mundo(), j = w.entra('a'); w.anda(200); as.equal(j.ha('trip_see'), false); j.pon('a4_deegan'); j.p.x += 300; w.anda(100); as.equal(j.ha('trip_see'), false); j.p.x -= 300; w.anda(60); as.ok(j.ha('trip_see')) })
test('nos quatro giros os três ficam de pé no convés, cada um no seu lugar', () => { for (const giro of GIROS) { const [w] = pronto({ giro }), c = w.TR.GENTE.map(id => w.PS.dados[id].c); as.equal(new Set(c.map(String)).size, 3, giro); c.forEach(q => { as.equal(q[1], Y, giro); as.equal(w.que(q[0], Y - 1, q[2]), 'madeira', giro + ' ' + q) }) } })
test('de noite e sem luz: eles vêm atrás, em silêncio, e chegam', () => {
  for (const giro of GIROS) {
    const [w, j] = pronto({ giro }); visita(w, j); as.ok(j.dito.includes(D + 'walter_nora_1') && !j.dito.includes(D + 'late_nora_1')); w.hora(14000); w.anda(40); j.vai(w.ponto(20)); w.anda(40); as.equal(j.dito.at(-1), D + 'behind'); as.ok(!w.TR.datos(w.sv).casa)
    j.vai(w.porto); w.anda(60); as.equal(w.TR.datos(w.sv).casa, 'remo', giro); as.ok(j.ha('trip_row')); for (const id of w.TR.GENTE) as.ok(Math.hypot(w.PS.dados[id].hogar[0] - w.porto.x, w.PS.dados[id].hogar[2] - w.porto.z) < 12)
    as.equal(j.ha('trip_home'), false); j.fala('deegan'); as.ok(j.ha('trip_home')); as.deepEqual(j.dito.slice(-2), [D + 'without_deegan_1', D + 'without_nora_1']); as.equal(j.ganhou.filter(x => x == 'minecraft:oak_chest_boat').length, 1)
  }
})
test('com luz na mão eles voltam para a ilha, e dá para tentar de novo', () => {
  for (const luz of [['minecraft:torch', null], [null, 'minecraft:lantern'], ['kubejs:flashlight', null]]) {
    const [w, j] = pronto(); visita(w, j); w.hora(14000); w.anda(40); j.mao = luz; j.nbt = { getBoolean: () => true }; j.vai(w.ponto(20)); w.anda(60); as.ok(j.dito.includes(D + 'light_nora_1')); j.mao = [null, null]; j.vai(w.porto); w.anda(100); as.ok(!w.TR.datos(w.sv).casa, 'já tinham voltado'); as.equal(j.ha('trip_row'), false)
    j.vai(w.ilha); w.anda(40); j.vai(w.ponto(20)); w.anda(40); j.vai(w.porto); w.anda(60); as.ok(j.ha('trip_row'))
  }
})
test('a lanterna desligada não conta como luz', () => { const [w, j] = pronto(); visita(w, j); w.hora(14000); w.anda(40); j.mao = ['kubejs:flashlight', null]; j.nbt = { getBoolean: () => false }; j.vai(w.ponto(20)); w.anda(40); j.vai(w.porto); w.anda(60); as.ok(j.ha('trip_row')) })
test('de dia ninguém segue, e se amanhece no caminho eles voltam', () => {
  const [w, j] = pronto(); visita(w, j); j.vai(w.ponto(20)); w.anda(40); j.vai(w.porto); w.anda(100); as.ok(!w.TR.datos(w.sv).casa)
  j.vai(w.ilha); w.hora(23000); w.anda(40); j.vai(w.ponto(20)); w.anda(40); w.hora(23500); w.anda(40); as.equal(j.dito.at(-1), D + 'dawn_nora_1'); j.vai(w.porto); w.anda(60); as.ok(!w.TR.datos(w.sv).casa)
})
test('as tábuas: o passeio liga o convés a Deegan em qualquer giro, distância e altura, e não pisa em nada', () => {
  for (const giro of GIROS) for (const agua of [8, 12, 16]) for (const alto of [0, 1, 2, 7]) for (const rampa of [false, true]) {
    if (rampa && alto < 2) continue
    const [w, j] = pronto({ giro, agua, alto, rampa }), n = [giro, agua, alto, rampa].join(' '); visita(w, j); as.equal(w.passa(), false, 'antes não se passa ' + n); j.fala('nora'); as.equal(j.dito.at(-1), D + 'need_nora_1'); j.tabuas = 20; j.fala('nora'); as.equal(j.tabuas, 4); w.anda(40); as.ok(j.ha('trip_planks'), n); as.ok(w.passa(), 'não se chega a pé: ' + n)
    as.ok(!w.TR.datos(w.sv).casa); j.vai(w.porto); w.anda(60); as.equal(w.TR.datos(w.sv).casa, 'tablas'); j.fala('deegan'); as.ok(j.ha('trip_home')); as.equal(j.ha('trip_row'), false)
  }
})
test('o passeio tem duas tábuas de largura, do convés à margem, nos quatro giros', () => { for (const giro of GIROS) { const [w, j] = pronto({ giro, alto: 0 }); visita(w, j); j.tabuas = 16; j.fala('nora'); for (let k = 1; k < 12; k++) for (const l of [0, 1]) { const p = w.ponto(k, l); as.equal(w.que(Math.floor(p.x), Y - 1, Math.floor(p.z)), 'minecraft:spruce_planks', [giro, k, l].join(' ')) } } })
test('de noite não se martela, e as tábuas ficam com o jogador', () => { const [w, j] = pronto(); visita(w, j); w.hora(15000); j.tabuas = 16; j.fala('nora'); as.equal(j.dito.at(-1), D + 'night_nora_1'); as.equal(j.tabuas, 16) })
test('levando Deegan: ele aparece no convés, fala com Nora e volta ao porto com os três', () => {
  const [w, j] = pronto(); pede(j, 0); j.vai(w.ilha); w.anda(60); const q = w.PS.dados.deegan; as.ok(q.visita); as.equal(w.que(q.visita[0], Y - 1, q.visita[2]), 'madeira'); as.ok(!('v_dia' in q), 'as visitas da base não mexem nele'); j.fala('nora'); as.ok(j.dito.includes(D + 'late_deegan_1'))
  w.hora(14000); w.anda(40); j.vai(w.ponto(20)); w.anda(40); j.vai(w.porto); w.anda(80); as.ok(j.ha('trip_row')); as.ok(!q.visita, 'está no porto'); j.fala('deegan'); as.deepEqual(j.dito.slice(-2), [D + 'with_deegan_1', D + 'with_tess_1'])
})
test('levando Deegan e desistindo: ele volta para o barco dele, também depois de reiniciar', () => { const [w, j] = pronto(); pede(j, 0); j.vai(w.ilha); w.anda(60); as.ok(w.PS.dados.deegan.visita); w.reinicia(); j.p.x += 400; w.anda(60); as.ok(!w.PS.dados.deegan.visita); as.ok(!w.TR.datos(w.sv).fue) })
test('a visita de base não manda embora quem outra missão levou', () => { as.match(le('base_visitas.js'), /q\.v_dia === undefined\) return/) })
test('reiniciar em cada parte não perde nada nem duplica', () => {
  const [w, j] = pronto(); w.reinicia(); w.anda(60); as.ok(j.ha('trip_see')); visita(w, j); w.reinicia(); w.anda(40); j.tabuas = 16; j.fala('nora'); w.anda(40); w.reinicia(); w.anda(40); as.ok(j.ha('trip_planks')); const n = Object.keys(w.bl).length; j.vai(w.porto); w.anda(60); w.reinicia(); w.anda(60)
  as.equal(w.TR.datos(w.sv).casa, 'tablas'); j.fala('deegan'); as.ok(j.ha('trip_home')); w.reinicia(); w.anda(100); as.deepEqual(j.ganhou, ['minecraft:oak_chest_boat']); as.ok(Object.keys(w.bl).length >= n)
})
test('dois sem grupo: um os traz e o outro também termina, cada um com o seu prêmio', () => {
  const [w, a] = pronto(), b = w.entra('b'), c = w.entra('c'); b.pon('a4_deegan'); c.pon('a4_deegan'); w.anda(40); visita(w, a); visita(w, b); pede(c, 1); a.tabuas = 16; a.fala('nora'); b.tabuas = 16; b.fala('nora'); as.equal(b.tabuas, 16, 'as tábuas já estão postas'); w.anda(40); as.ok(b.ha('trip_planks'))
  a.vai(w.porto); b.vai(w.porto); w.anda(60); a.fala('deegan'); b.fala('deegan'); as.ok(a.ha('trip_home') && b.ha('trip_home')); w.anda(60); c.fala('nora'); c.fala('deegan'); w.anda(60); c.fala('deegan'); as.ok(c.ha('trip_home'), 'quem só tinha perguntado não fica preso')
  const [v, d] = pronto(), e = v.entra('e'); e.pon('a4_deegan'); v.anda(40); visita(v, d); visita(v, e); v.hora(14000); e.p.x += 900; v.anda(40); d.vai(v.ponto(20)); v.anda(40); d.vai(v.porto); v.anda(60); as.ok(d.ha('trip_row')); as.equal(e.ha('trip_row'), false); e.vai(v.porto); v.anda(80); e.fala('deegan'); as.ok(e.ha('trip_home'))
})
test('em grupo vale para os dois', () => { const w = mundo(), a = w.entra('a', 'g'), b = w.entra('b', 'g'); w.H.revisaGrupo(a.ctx); w.H.revisaGrupo(b.ctx); a.pon('a4_deegan'); w.anda(80); visita(w, a); a.tabuas = 16; a.fala('nora'); a.vai(w.porto); w.anda(60); a.fala('deegan'); w.anda(60); as.ok(a.ha('trip_home') && b.ha('trip_home')) })
test('ignorar não muda nada: seguem na ilha, sem castigo', () => { const [w, j] = pronto(); w.tempo += 60 * 24000; w.anda(200); as.ok(w.PS.dados.nora.c && !w.TR.datos(w.sv).casa); pede(j, 1) })
test('Deegan ajudando no muro: o porto continua no lugar, e eles chegam ao porto', () => { const [w, j] = pronto(); visita(w, j); w.muro = true; w.hora(14000); w.anda(40); j.vai(w.ponto(20)); w.anda(40); j.vai(w.porto); w.anda(60); as.equal(w.TR.datos(w.sv).casa, 'remo'); as.ok(Math.hypot(w.PS.dados.nora.hogar[0] - w.porto.x, w.PS.dados.nora.hogar[2] - w.porto.z) < 12) })
const emCasa = () => { const [w, j] = pronto(); visita(w, j); j.tabuas = 16; j.fala('nora'); j.vai(w.porto); w.anda(60); j.fala('deegan'); as.ok(j.ha('trip_home')); return [w, j] }
test('a sessão de sábado: os três sentados olhando para Deegan, e depois cada um volta à sua vida', () => {
  const [w, j] = emCasa(); as.equal(j.ha('trip_show'), false); w.dia(16); w.hora(7700); w.anda(100); as.equal(j.ha('trip_show'), false, 'ainda não são duas horas'); for (const id of w.TR.GENTE) { as.equal(w.PS.dados[id].quieta, 'sit'); as.equal(w.PS.vivos[id].e.giro, 180) } as.equal(w.PS.vivos.deegan.e.giro, 0)
  for (const id of w.TR.GENTE) as.ok(w.PS.vivos[id].e.z > w.PS.vivos.deegan.e.z, 'na frente dele'); w.hora(8100); w.anda(60); as.ok(j.ha('trip_show')); as.equal(j.dito.at(-1), D + 'show'); as.equal(j.ganhou.filter(x => x == 'minecraft:cooked_cod').length, 1)
  w.reinicia(); w.anda(80); as.equal(w.PS.vivos.nora.e.giro, 180, 'depois de reiniciar continua olhando para ele'); w.hora(11200); w.anda(40); for (const id of ['deegan', ...w.TR.GENTE]) as.ok(!w.PS.dados[id].quieta && !w.PS.dados[id].sale, id); as.ok(!w.TR.datos(w.sv).muda)
})
test('não há sessão em outro dia, em noite de horda nem com Deegan no muro; e se todos vão embora, ninguém fica sentado', () => {
  for (const f of [w => w.dia(15), w => { w.dia(16); w.horda = true }, w => { w.dia(16); w.muro = true }]) { const [w, j] = emCasa(); f(w); w.hora(8100); w.anda(200); as.equal(j.ha('trip_show'), false); as.ok(!w.PS.dados.nora.quieta) }
  const [w, j] = emCasa(); w.dia(16); w.hora(7700); w.anda(100); as.ok(w.PS.dados.nora.quieta); j.p.x += 500; w.anda(40); as.ok(!w.PS.dados.nora.quieta && !w.PS.dados.deegan.sale)
})
test('nenhum passo da história espera por esta missão, e cada texto existe nas três línguas', () => {
  const w = mundo(); w.entra('a'); const H = w.H; H.orden.filter(k => !k.startsWith('trip_')).forEach(k => as.doesNotMatch(JSON.stringify({ ...H.pasos[k], de: 0 }), /"trip_/, k)); as.deepEqual([...H.revisa?.() || []].filter(x => /trip_/.test(x)), [])
  const usa = new Set([...(le('historia_sec_trip.js') + le('personas_trip.js')).matchAll(/T[PD] \+ '(\w+)'/g)].map(m => m[1])); [...le('sec_trip.js').matchAll(/TR\.oye\(s, p, \['(\w+)'\]/g)].forEach(m => usa.add(m[1])); as.ok(usa.size > 25)
  for (const l of ['en_us', 'es_es', 'pt_br']) { const t = JSON.parse(fs.readFileSync(path.join(T, l + '.json'), 'utf8')); usa.forEach(k => as.ok(t[D + k], l + ' ' + k)); as.equal(Object.keys(t).filter(k => k.startsWith(D)).length, usa.size, l + ': nenhum sobra') }
})
test('a peça de verdade da ilha tem cada coisa onde a missão procura, nos quatro giros', t => {
  const P = path.join(R, 'pack/kubejs/data/apocalypse/lostcities'), J = f => JSON.parse(fs.readFileSync(path.join(P, f), 'utf8')); if (!fs.existsSync(path.join(P, 'palettes/barcaza_isla_e.json'))) return t.skip('sem a peça nesta versão')
  const w = mundo()
  for (const g of GIROS) {
    const pal = {}, b = {}; J('palettes/barcaza_isla_' + g + '.json').palette.forEach(q => { pal[q.char] = q.block || (q.blocks && q.blocks[0].block) || '?' })
    for (const x0 of [0, 1]) for (const z0 of [0, 1]) for (const [s, y0] of [['s2', 1], ['s1', 7]]) { const f = `parts/barcaza_isla_${g}_${x0}_${z0}_${s}.json`; if (fs.existsSync(path.join(P, f))) J(f).slices.forEach((c, y) => c.forEach((r, z) => [...r].forEach((k, x) => { b[[x0 * 16 + x, y0 + y, z0 * 16 + z]] = k == ' ' ? '' : pal[k] || '' }))) }
    const m = w.TR.M[g], q = (p, dy = 0) => b[[p[0], p[1] + dy, p[2]]] || ''
    m.camas.forEach(c => as.match(q(c), /_bed\[/, g + ' cama ' + c)); as.match(q(m.mesa), /table/, g); as.match(q(m.silla), /chair/, g); as.ok(q(m.tablones, -1), g + ': o convés'); as.equal(q(m.tablones) + q(m.tablones, 1), '', g + ': livre para passar'); const L = w.TR.LADO[g]; as.equal(q([m.tablones[0] + L[0], m.tablones[1], m.tablones[2] + L[1]], -1), '', g + ': depois da beirada é água')
  }
})
