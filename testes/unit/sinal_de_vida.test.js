// Sinal de vida (sinal_de_vida.js): num servidor o cliente nunca passa 30 s calado, nem na tela de morte.
const { test } = require('node:test'), as = require('node:assert/strict'), fs = require('fs'), path = require('path'), vm = require('vm')
const fonte = fs.readFileSync(path.join(__dirname, '..', '..', 'pack', 'kubejs', 'client_scripts', 'sinal_de_vida.js'), 'utf8')
function jogo(op) {
  op = op || {}; const j = { mandou: [], erros: [], n: 0 }; let tic
  const player = { sendData: (canal) => { if (op.falha) throw new Error('caiu'); j.mandou.push([canal, j.n]) } }
  const c = { console: { error: s => j.erros.push(s) }, ClientEvents: { tick: f => { tic = f } }, Client: { player: op.semJogador ? null : player, getSingleplayerServer: () => op.local ? {} : null } }
  vm.createContext(c); vm.runInContext(fonte, c); j.anda = n => { for (let i = 0; i < n; i++) { j.n++; tic({}) } }; return j
}
test('num servidor manda um sinal bem antes dos 30 s, vivo ou morto', () => {
  const j = jogo(); j.anda(20 * 120); const t = [0, ...j.mandou.map(x => x[1])]
  as.ok(j.mandou.every(x => x[0] == 'apoc_vivo')); as.ok(j.mandou.length >= 12)
  for (let i = 1; i < t.length; i++) as.ok(t[i] - t[i - 1] <= 20 * 10, 'silêncio de ' + (t[i] - t[i - 1]) + ' tiques')
  as.deepEqual(j.erros, [])
})
test('num mundo local ou no menu não manda nada', () => { for (const op of [{ local: true }, { semJogador: true }]) { const j = jogo(op); j.anda(1000); as.deepEqual([j.mandou, j.erros], [[], []]) } })
test('se a conexão cair no meio, anota uma vez só', () => { const j = jogo({ falha: true }); j.anda(2000); as.equal(j.erros.length, 1) })
