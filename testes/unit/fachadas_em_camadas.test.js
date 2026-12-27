// Fachadas em camadas de Larkin: muda a parede da rua para fora e o telhado; quartos, portas, móveis de revistar e saque ficam como estavam
const { test } = require('node:test'), as = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path'), { createHash } = require('node:crypto')
const D = path.join(__dirname, '../../pack/kubejs/data/apocalypse/lostcities'), J = p => JSON.parse(fs.readFileSync(path.join(D, p + '.json'), 'utf8')), C = i => i.split(':').pop()
// saque e portas: resumo tirado das peças de antes da mudança. Se um prédio mudar por dentro de propósito, o resumo novo aparece na mensagem do erro
const ANTES = {
  larkin_hotel_0_3n: [2, '67bd9d13c4be', 120, 'f6d49e43a703'], pueblo_tienda_0_3: [3, '2c281688f440', 32, 'b566f69c0a11'], larkin_comisaria_0_3n: [2, '39ba215b3262', 30, '61822e90571d'], pueblo_departamentos_0_2n: [11, '12b6ac557e69', 118, '5825f5303635'], larkin_comercios_9_3: [7, '544d12da90d8', 74, '5cea5cb8998a']
}
const peca = id => {
  const base = J('buildings/' + C(J('multibuildings/' + id).buildings[0][0])).refpalette, pal = Object.fromEntries([...J('palettes/' + C(base)).palette, ...J('palettes/' + id).palette].map(q => [q.char, q])), b = new Map()
  J('multibuildings/' + id).buildings.forEach((f, i) => f.forEach((e, j) => J('buildings/' + C(e)).parts.forEach(q => { if (C(q.part) == 'vacio') return; const y0 = Number(q.range.split(',')[0]) * 6; J('parts/' + C(q.part)).slices.forEach((s, y) => s.forEach((l, z) => [...l].forEach((c, x) => { if (c == ' ') return; as.ok(pal[c], `${id}: letra ${c} sem bloco`); b.set([i * 16 + x, y0 + y, j * 16 + z].join(), pal[c]) }))) })))
  return b
}
const resumo = l => createHash('sha1').update(l.sort().join('\n')).digest('hex').slice(0, 12), PECAS = Object.fromEntries(Object.keys(ANTES).map(id => [id, peca(id)]))
const saque = b => [...b].filter(([, q]) => q.tag && q.tag.LootTable).map(([k, q]) => k + ' ' + q.tag.LootTable)
const portas = b => [...b].filter(([k, q]) => { const p = k.split(',').map(Number), e = q.block || '', par = d => { const v = (b.get([p[0], p[1] + d, p[2]].join()) || {}).block || ''; return /half=(lower|upper)/.test(v) && v.split('[')[0] == e.split('[')[0] }; return /door/.test(e.split(':')[1]) && !/trapdoor/.test(e) && /half=(lower|upper)/.test(e) && par(/half=lower/.test(e) ? 1 : -1) }).map(([k, q]) => k + ' ' + q.block)

for (const id in ANTES) test(id + ': o saque e as portas inteiras são os de antes', () => { const s = saque(PECAS[id]), p = portas(PECAS[id]); as.deepEqual([s.length, resumo(s), p.length, resumo(p)], ANTES[id]) })
test('a fachada tem volume: cornija que sai da parede e desce em degrau', () => {
  for (const id in PECAS) { const n = [...PECAS[id].values()].filter(q => /polished_andesite_stairs\[.*half=top/.test(q.block || '')).length; as.ok(n >= 15, `${id}: ${n} molduras`) }      // antes: zero em todas
})
test('nenhuma peça passa da altura que o mapa conhece', () => { for (const id in PECAS) as.ok(Math.max(...[...PECAS[id].keys()].map(k => Number(k.split(',')[1]))) < 48, id) })
