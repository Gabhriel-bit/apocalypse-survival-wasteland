// Nenhum aldeão negocia (startup_scripts/aldeanos_sin_tratos.js): a lista de cada nível fica vazia, depois dos mods, e o ambulante não entra
const test = require('node:test'), assert = require('node:assert/strict'), fs = require('fs'), path = require('path'), vm = require('vm')
const COD = fs.readFileSync(path.join(__dirname, '../../pack/kubejs/startup_scripts/aldeanos_sin_tratos.js'), 'utf8')
const itera = l => { let i = 0; return { hasNext: () => i < l.length, next: () => l[i++] } }
const lista = (...x) => ({ x, clear() { this.x.length = 0 } })
// o mapa do Forge dentro do Rhino: ler qualquer nome nele, até `values`, é erro
const soInteiro = n => new Proxy({}, { get: (_, k) => { if (k !== 'copia') throw new TypeError('String cannot be cast to Integer: ' + String(k)); return () => ({ values: () => ({ iterator: () => itera(n) }) }) } })
function abre() {
  const ouve = [], c = { global: {}, Java: { loadClass: n => n.endsWith('EventPriority') ? { LOWEST: 'LOWEST' } : n.endsWith('MinecraftForge') ? { EVENT_BUS: { addListener: (...a) => ouve.push(a) } } : n === 'java.util.HashMap' ? function (m) { return m.copia() } : n } }
  vm.runInNewContext(COD, c)
  return ouve
}
test('ouve só o evento dos ofícios, por último', () => {
  const o = abre()
  assert.equal(o.length, 1)
  assert.deepEqual(o[0].slice(0, 3), ['LOWEST', false, 'net.minecraftforge.event.village.VillagerTradesEvent'], 'o vendedor ambulante usa outro evento')
})
test('todos os níveis ficam vazios, também um nível que um mod invente, e repetir não falha', () => {
  const n = [lista('pão', 'trigo'), lista(), lista('mapa'), lista('sino'), lista('livro'), lista('extra')], e = { getTrades: () => soInteiro(n) }, fn = abre()[0][3]
  fn(e); fn(e)
  assert.deepEqual(n.map(l => l.x.length), [0, 0, 0, 0, 0, 0])
})
test('o vendedor ambulante deixa de aparecer', () => { assert.match(fs.readFileSync(path.join(__dirname, '../../pack/kubejs/server_scripts/hud_dias.js'), 'utf8'), /gamerule doTraderSpawning false/) })
