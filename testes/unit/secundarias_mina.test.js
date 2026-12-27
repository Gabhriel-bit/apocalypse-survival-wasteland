// Twelve Names com o motor de verdade da história: os dois caminhos, as duas ordens, chegar tarde, reiniciar, dois jogadores, e o que muda na mina.  node --test testes/unit/secundarias_mina.test.js
const { test } = require('node:test'), as = require('node:assert/strict'), fs = require('fs'), path = require('path'), vm = require('vm')
const R = process.env.APOC_RAIZ || path.join(__dirname, '..', '..'), S = path.join(R, 'pack/kubejs/server_scripts'), T = path.join(R, 'pack/kubejs/assets/apocalypse_side/lang')
function valle() {
  const s = { console }; s.global = s; vm.createContext(s)
  fs.readdirSync(S).filter(f => /^historia_(?!mundo|sec_)|^historia_sec_twelve/.test(f)).map(f => [+(/^\/\/ priority: (-?\d+)/.exec(fs.readFileSync(path.join(S, f), 'utf8')) || [0, 0])[1], f]).sort((a, b) => b[0] - a[0]).forEach(q => vm.runInContext(fs.readFileSync(path.join(S, q[1]), 'utf8'), s, { filename: q[1] }))
  return s
}
const s = valle(), H = s.HIST
function mundo() {
  const m = { disco: {}, mem: {}, j: {} }
  m.entra = (n, grupo) => {
    let reloj = 5000; const j = { dicho: [], papel: [], ctx: { uuid: n, mem: m.mem, grupo: () => grupo || '', lee: k => m.disco[k] || '', guarda: (k, v) => { m.disco[k] = v }, dia: () => 60, hora: () => 3000, minuto: () => 1e5, entro: () => 0, etapa: () => false, cine: () => false, dist: () => 9999, reloj: () => reloj, saca: () => true, da() {}, paso: (p, como, op) => { j.dicho.push(...H.lineas(j.ctx, p, como, op)); if (p.papel) j.papel.push(p.papel) } } }
    j.usa = (id, ag) => { reloj += 5000; return H.usa(j.ctx, 'usa', id, ag).tipo }; j.ha = id => H.hecho(j.ctx, id); j.pon = (...l) => l.forEach(k => { H.avance(j.ctx).h[k] = 50; H.mundo(j.ctx).h[k] = 50 }); j.mina = () => { H.cuenta(j.ctx, 'evento:twelve_mina', 1); H.ciclo(j.ctx) }; return j
  }
  return m
}
const TW = 'apocalypse.side.twelve.'
test('antes de ler o diário de Lund não há missão nem marca', () => {
  const j = mundo().entra('a'); j.mina(); as.equal(j.ha('twelve_see'), false); as.equal(H.cumple(j.ctx, H.marcas.twelve_tablero.si), false); j.usa('twelve_tablero'); j.usa('twelve_chapas'); as.equal(j.papel.length, 0)
})
test('pela folha, na ordem da folha: do começo ao fim, uma vez só', () => {
  const j = mundo().entra('a'); j.pon('a9_lund'); j.mina(); as.ok(j.ha('twelve_see')); j.usa('twelve_tablero'); as.ok(j.ha('twelve_sheet')); as.deepEqual(j.papel, [TW + 'crew'])
  as.notEqual(j.usa('los_doce'), 'pregunta', 'antes de dispensá-los não há nomes a dizer'); j.usa('twelve_tablero'); as.equal(j.ha('twelve_board'), false)
  j.pon('a9_doce'); as.equal(j.usa('los_doce'), 'pregunta'); as.equal(j.usa('los_doce', false), 'paso'); as.equal(H.dato(j.ctx, 'twelve'), 'lista'); as.equal(j.dicho.at(-1), TW + 'foreman_after')
  j.usa('twelve_tablero'); as.ok(j.ha('twelve_board')); as.equal(j.papel.at(-1), TW + 'lund'); const n = j.papel.length; as.equal(j.usa('twelve_tablero'), 'repite'); as.equal(j.papel.length, n)
})
test('pelas chapas, e quem já tinha dispensado os doze também consegue', () => {
  const j = mundo().entra('a'); j.pon('a9_lund', 'a9_cajon', 'a9_doce'); j.mina(); as.notEqual(j.usa('los_doce'), 'pregunta', 'sem os nomes não pergunta'); j.usa('twelve_chapas'); as.ok(j.ha('twelve_tags')); j.usa('twelve_tablero'); as.equal(j.ha('twelve_sheet'), false, 'uma prova basta')
  j.usa('los_doce'); j.usa('los_doce', true); as.equal(H.dato(j.ctx, 'twelve'), 'siete'); j.usa('twelve_tablero'); as.ok(j.ha('twelve_board'))
})
test('sabendo os nomes antes, o mesmo clique da história ainda dispensa os onze primeiro', () => {
  const j = mundo().entra('a'); j.pon('a9_lund', 'a9_cajon'); j.mina(); j.usa('twelve_chapas'); as.equal(j.usa('los_doce'), 'paso'); as.ok(j.ha('a9_doce')); as.equal(j.ha('twelve_say'), false); as.equal(j.usa('los_doce'), 'pregunta')
})
test('nenhum passo da história espera por esta missão, nem muda por causa dela', () => H.orden.filter(k => !k.startsWith('twelve_')).forEach(k => as.doesNotMatch(JSON.stringify({ ...H.pasos[k], de: 0 }), /twelve_/, k)))
test('largar no meio e voltar depois de reiniciar: continua de onde estava', () => {
  const m = mundo(); let j = m.entra('a'); j.pon('a9_lund', 'a9_doce'); j.mina(); j.usa('twelve_chapas'); j.usa('los_doce'); m.mem = {}; j = m.entra('a'); as.ok(j.ha('twelve_tags')); as.equal(j.ha('twelve_say'), false); as.equal(j.usa('los_doce'), 'pregunta'); j.usa('los_doce'); as.ok(j.ha('twelve_say'))
})
test('dois sozinhos: cada um faz a sua; em grupo, vale para os dois', () => {
  const m = mundo(), a = m.entra('a'), b = m.entra('b'); a.pon('a9_lund', 'a9_doce'); a.mina(); a.usa('twelve_chapas'); as.equal(b.ha('twelve_see'), false); as.equal(H.cumple(b.ctx, H.marcas.twelve_tablero.si), true, 'a marca é do mundo')
  const g = mundo(), c = g.entra('c', 'g1'), d = g.entra('d', 'g1'); H.revisaGrupo(c.ctx); H.revisaGrupo(d.ctx); c.pon('a9_lund', 'a9_doce'); c.mina(); c.usa('twelve_tablero'); as.ok(d.ha('twelve_sheet')); d.usa('los_doce'); d.usa('los_doce'); as.ok(c.ha('twelve_say'))
})

// o que muda à vista
function cena(o) {
  const cmd = [], ev = [], pd = {}, c = { SC: { tick: {}, hecho: (p, k) => p.h.includes(k), mundo: (_, k) => (o.mundo || []).includes(k), evento: (p, e) => ev.push(p.n + ':' + e) }, psCargado: () => o.carregado !== false }; c.global = c
  if (o.lote !== undefined) c.hwBase = (_, id) => id == 'mina' ? { '@lote': o.lote } : null
  vm.createContext(c); vm.runInContext(fs.readFileSync(path.join(S, 'sec_twelve.js'), 'utf8'), c)
  const sv = { players: o.j || [], persistentData: { getBoolean: k => !!pd[k], putBoolean: (k, v) => { pd[k] = v } }, runCommandSilent: x => cmd.push(x), overworld: () => ({ getBlock: () => ({ id: o.bloco || 'minecraft:birch_wall_sign' }) }) }
  return { bate: () => { for (let n = 0; n < 80; n++) c.SC.tick.twelve(sv, n) }, cmd, ev, pd }
}
test('sem a mina construída neste mundo a missão não se oferece', () => { for (const lote of [undefined, null]) { const q = cena({ lote, j: [{ n: 'a', h: ['a9_lund'] }], mundo: ['twelve_board'] }); q.bate(); as.deepEqual([q.ev, q.cmd], [[], []]) } })
test('com a mina: chama só quem leu o diário e ainda não começou', () => { const q = cena({ lote: [100, 20, 200, 0], j: [{ n: 'a', h: ['a9_lund'] }, { n: 'b', h: [] }, { n: 'c', h: ['a9_lund', 'twelve_see'] }] }); q.bate(); as.deepEqual([...new Set(q.ev)], ['a:twelve_mina']); as.equal(q.cmd.length, 0) })
test('a placa das lâmpadas muda uma vez, no lugar certo, também com o lote girado', () => {
  for (const [lote, onde] of [[[100, 20, 200, 0], '108 59 217'], [[100, 20, 200, 1], '123 59 214']]) { const q = cena({ lote, mundo: ['twelve_board'] }); q.bate(); as.equal(q.cmd.length, 1); as.ok(q.cmd[0].includes('data merge block ' + onde + ' {front_text:{messages:['), q.cmd[0]); as.equal(q.cmd[0].match(/apocalypse\.side\.twelve\.sign_/g).length, 3) }
})
test('longe espera; com a placa quebrada não inventa outra', () => { let q = cena({ lote: [0, 0, 0, 0], mundo: ['twelve_board'], carregado: false }); q.bate(); as.deepEqual([q.cmd.length, q.pd], [0, {}]); q = cena({ lote: [0, 0, 0, 0], mundo: ['twelve_board'], bloco: 'minecraft:air' }); q.bate(); as.equal(q.cmd.length, 0); as.equal(q.pd.apoc_sec_twelve, true) })
test('a placa cabe na largura de uma placa', () => { for (const i of ['en_us', 'es_es', 'pt_br']) { const t = JSON.parse(fs.readFileSync(path.join(T, i + '.json'), 'utf8')); for (const n of [1, 2, 3]) as.ok(t[TW + 'sign_' + n].length <= 16, i + ' ' + n) } })

const LC = process.env.HIST_LC || path.join(R, 'pack/kubejs/data/apocalypse'), hay = fs.existsSync(path.join(LC, 'lostcities/palettes/mina.json'))
test('no prédio da mina, cada marca está onde a missão diz', { skip: hay ? false : 'a mina ainda não está no pack' }, () => {
  const le = (d, n) => JSON.parse(fs.readFileSync(path.join(LC, 'lostcities', d, n + '.json'), 'utf8')), pal = {}; le('palettes', 'mina').palette.forEach(e => { pal[e.char] = String(e.block || 'azar') })
  // y do lote: o primeiro bloco do porão mais fundo (s6) é 1
  const em = (x, y, z) => { const c = y - 1 - 36, n = Math.floor(c / 6), p = le('parts', `mina_${x >> 4}_${z >> 4}_${n < 0 ? 's' + -n : n}`).slices[c - n * 6], t = Array.isArray(p) ? p.join('') : p; return pal[[...t][(z % 16) * 16 + x % 16]] }
  as.match(em(...H.marcas.twelve_tablero.en), /time_rack_empty/); as.match(em(8, 39, 17), /_wall_sign/)
  const [x, y, z] = H.marcas.twelve_chapas.en; as.match(em(x, y, z), /air/); as.match(em(x, y + 1, z), /air/); as.doesNotMatch(em(x, y - 1, z), /water/)
  H.DE_PIE.find(g => g.id == 'mina').en.forEach(q => as.ok(q[0] != x || q[2] != z, 'em cima de alguém'))
})
