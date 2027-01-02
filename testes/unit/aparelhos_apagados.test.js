// A cidade não tem luz: o mapa não põe televisor, monitor nem lâmpada acesos fora da lista abaixo.  node --test testes/unit/aparelhos_apagados.test.js
const { test } = require('node:test'), as = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path'), zlib = require('node:zlib'), vm = require('node:vm')
const DADOS = path.join(__dirname, '../../pack/kubejs/data')
// luz que cada bloco dá (0 a 15), lida do registro de cada mod. Os do Doomsday Decoration não têm estado: aceso e apagado são blocos diferentes
const LUZ = { crt_2: 6, oldtv_2: 6, fridge_2: 5, watch: 5, exit: 5, exit_2: 5, exit_3: 5, tablelamp: 10, tablelamp_2: 10, parkstreetlights: 10, fluorescentlamp_1: 15, spotlight: 15, streetlamp_1: 15, streetlamp_2: 15,
  roundlamps: 15, floodlight: 15, floodlight_2: 15, floodlight_3: 15, lamp: 15, lampstaircase: 15, lamp_steps: 15, white: 15, whitestaircase: 15, white_steps: 15, whitewall: 15, greenscreenstaircase: 15, green_screen_steps: 15, greenwall: 15 }
const JOGO = new Set('torch wall_torch soul_torch soul_wall_torch lantern soul_lantern sea_lantern glowstone jack_o_lantern shroomlight end_rod beacon ochre_froglight verdant_froglight pearlescent_froglight fire soul_fire lava magma_block conduit light'.split(' '))
const JA_ACESO = new Set(['campfire', 'soul_campfire', 'redstone_torch', 'redstone_wall_torch'])      // sem lit escrito, nascem acesos
function aceso(b) {
  const [id, p = ''] = b.split('['), [mod, n] = id.split(':')
  if (mod == 'doomsday_decoration') return n in LUZ
  if (mod == 'immersiveengineering') return n == 'lantern'
  if (id == 'apocalypse:sock_lantern' || /^apocalypse:(low|searched)_(tablelamp|oldtv_2|crt_2|fridge_2)$/.test(id)) return true
  return mod == 'minecraft' && (JOGO.has(n) || (JA_ACESO.has(n) ? !p.includes('lit=false') : p.includes('lit=true')))
}
// [bloco, onde, quantos no máximo]. Menos do que isso passa; mais, ou noutro lugar, não
const COM_MOTIVO = [
  ['minecraft:magma_block', /^apocalypse:mina_/, 49], ['minecraft:campfire', /^apocalypse:mina_/, 9],                        // o fogo que nunca se apagou debaixo da mina
  ['minecraft:candle', /^apocalypse:hospital_/, 3], ['apocalypse:low_tablelamp', /^apocalypse:hospital_/, 1],                // quem ficou no hospital
  ['minecraft:lantern', /^apocalypse:aceria_/, 1], ['minecraft:lantern', /^apocalypse:larkin_parada_/, 1], ['minecraft:lantern', /^nbt apocalypse:map\/holding$/, 3], ['minecraft:campfire', /^nbt apocalypse:map\/the_post$/, 1],
  ['immersiveengineering:lantern', /^apocalypse:prision_/, 6], ['immersiveengineering:lantern', /^apocalypse:puerto_/, 40], ['apocalypse:sock_lantern', /^apocalypse:puerto_/, 40],      // os lampiões das barcaças
  ['minecraft:sea_lantern', /^nbt apocalypse:laboratorio_zero$/, 8],                                                         // tem gerador
  ['doomsday_decoration:streetlamp_1', /^apocalypse:street\/n3_straight_54$/, 1], ['doomsday_decoration:floodlight_3', /^apocalypse:street\/(n2_straight_41|n3_straight_11|n3_straight_54)$/, 3]      // os quatro da rua ao lado de um gerador
]
// acesos hoje e sem motivo na história: dão luz de verdade, que guia e não deixa nascer infectado. Ficam até o dono do pack decidir; não podem aumentar
const A_DECIDIR = [
  ['doomsday_decoration:floodlight', /^nbt apocalypse:route\/army_stop/, 1], ['doomsday_decoration:floodlight_2', /^nbt apocalypse:route\/army_stop/, 5],
  ['doomsday_decoration:floodlight_3', /^nbt apocalypse:map\/the_queue$/, 1], ['immersiveengineering:lantern', /^lcmt:railway\//, 23],
  ['minecraft:sea_lantern', /^lostcities:oilrig01$/, 6], ['minecraft:redstone_wall_torch', /^lostcities:oilrig01$/, 1]
]

const arquivos = (d, fim) => fs.existsSync(d) ? fs.readdirSync(d, { recursive: true }).map(f => f.replace(/\\/g, '/')).filter(f => f.endsWith(fim)) : []
const le = f => JSON.parse(fs.readFileSync(f, 'utf8'))
function nbt(b) {
  if (b[0] == 0x1f) b = zlib.gunzipSync(b)
  let i = 0; const n = (t, k) => { const v = b['read' + t](i); i += k; return v }, s = () => { const k = n('UInt16BE', 2); i += k; return b.toString('utf8', i - k, i) }
  const le1 = { 1: () => n('Int8', 1), 2: () => n('Int16BE', 2), 3: () => n('Int32BE', 4), 4: () => n('BigInt64BE', 8), 5: () => n('FloatBE', 4), 6: () => n('DoubleBE', 8), 7: () => { i += n('Int32BE', 4) }, 8: s,
    9: () => { const t = n('Int8', 1); return Array.from({ length: n('Int32BE', 4) }, () => le1[t]()) }, 10: () => { const o = {}; for (let t; (t = n('Int8', 1)) != 0;) { const k = s(); o[k] = le1[t]() } return o },
    11: () => { i += 4 * n('Int32BE', 4) }, 12: () => { i += 8 * n('Int32BE', 4) } }
  const t = n('Int8', 1); s(); return le1[t]()
}
// { bloco sem estado: { peça: quantos } } de tudo o que está aceso
function acesos() {
  const paletas = {}, dona = {}, r = {}, soma = (b, onde, k) => { const id = b.split('[')[0]; (r[id] ||= {})[onde] = (r[id][onde] || 0) + k }, blocos = e => e.block ? [e.block] : (e.blocks || []).map(q => q.block)
  let pecas = 0, estruturas = 0
  for (const mod of fs.readdirSync(DADOS)) for (const f of arquivos(`${DADOS}/${mod}/lostcities/palettes`, '.json')) paletas[`${mod}:${f.slice(0, -5)}`] = le(`${DADOS}/${mod}/lostcities/palettes/${f}`).palette
  for (const mod of fs.readdirSync(DADOS)) for (const f of arquivos(`${DADOS}/${mod}/lostcities/buildings`, '.json')) { const d = le(`${DADOS}/${mod}/lostcities/buildings/${f}`); if (d.refpalette) for (const p of [...d.parts || [], ...d.parts2 || []]) dona[p.part] = d.refpalette }
  for (const mod of fs.readdirSync(DADOS)) {
    for (const f of arquivos(`${DADOS}/${mod}/lostcities/parts`, '.json')) {
      const id = `${mod}:${f.slice(0, -5)}`, d = le(`${DADOS}/${mod}/lostcities/parts/${f}`), letras = {}; pecas++
      for (const e of [...paletas[d.refpalette || dona[id]] || [], ...(Array.isArray(d.palette) ? d.palette : d.palette?.palette || [])]) { const l = blocos(e).filter(aceso); if (l.length) letras[e.char] = l; else delete letras[e.char] }
      if (Object.keys(letras).length) for (const c of d.slices.flat(2).join('')) for (const b of letras[c] || []) soma(b, id, 1)
    }
    for (const f of arquivos(`${DADOS}/${mod}/structures`, '.nbt')) {
      if (/_g[123]\.nbt$/.test(f)) continue // cópia girada do mesmo desenho: quem a confere é testes/py/test_pecas_giradas.py
      const d = nbt(fs.readFileSync(`${DADOS}/${mod}/structures/${f}`)); estruturas++
      const nomes = (d.palette || d.palettes[0]).map(q => q.Name + (q.Properties ? `[${Object.entries(q.Properties).map(([k, v]) => k + '=' + v)}]` : ''))
      for (const q of d.blocks) if (aceso(nomes[q.state])) soma(nomes[q.state], `nbt ${mod}:${f.slice(0, -4)}`, 1)
    }
  }
  return { r, pecas, estruturas }
}
const { r, pecas, estruturas } = acesos(), blocosDe = e => [e.block, ...(e.blocks || []).map(q => q.block)].filter(Boolean).join(' ')

test('a leitura vê o mapa inteiro', () => { as.ok(pecas > 3000, pecas + ' peças'); as.ok(estruturas > 20, estruturas + ' estruturas') })
test('sabe o que é aceso', () => {
  for (const b of ['doomsday_decoration:oldtv_2[facing=east]', 'minecraft:campfire', 'minecraft:candle[candles=2,lit=true]', 'minecraft:lantern[hanging=true]']) as.ok(aceso(b), b)
  for (const b of ['doomsday_decoration:oldtv[facing=east]', 'doomsday_decoration:oldtv_3', 'doomsday_decoration:streetlamp_3', 'minecraft:campfire[lit=false]', 'minecraft:candle', 'minecraft:furnace[lit=false]', 'minecraft:light_gray_wool']) as.ok(!aceso(b), b)
})
test('nenhum televisor nem computador com imagem na tela', () => { for (const n of ['oldtv_2', 'crt_2']) as.deepEqual(r['doomsday_decoration:' + n] || {}, {}) })
test('nada aceso fora da lista', () => {
  const fora = []
  for (const [b, onde] of Object.entries(r)) for (const [p, k] of Object.entries(onde)) if (![...COM_MOTIVO, ...A_DECIDIR].some(q => q[0] == b && q[1].test(p))) fora.push(`${b} em ${p} (${k})`)
  as.deepEqual(fora, [])
})
test('e nenhuma luz da lista aumentou', () => {
  for (const [b, re, max] of [...COM_MOTIVO, ...A_DECIDIR]) { const k = Object.entries(r[b] || {}).filter(q => re.test(q[0])).reduce((n, q) => n + q[1], 0); as.ok(k <= max, `${b} em ${re}: ${k}, eram ${max}`) }
})
test('na rua só ficam acesos os quatro postes e refletores que têm gerador ao lado', () => {
  const RUA = `${DADOS}/apocalypse/lostcities`, pal = {}, com = [], sem = []; let apagados = 0
  for (const n of ['streets_n', 'streets_c']) pal['apocalypse:' + n] = Object.fromEntries(le(`${RUA}/palettes/${n}.json`).palette.map(e => [e.char, blocosDe(e)]))
  for (const f of arquivos(`${RUA}/parts/street`, '.json')) {
    const d = le(`${RUA}/parts/street/${f}`), p = pal[d.refpalette], luz = [], ger = []; if (!p) continue
    d.slices.forEach((l, y) => l.forEach((q, z) => [...(Array.isArray(q) ? q.join('') : q)].forEach((c, x) => {
      const b = p[c] || ''
      if (/:(streetlamp_[12]|floodlight(_[23])?)\b/.test(b)) luz.push([x, y, z]); if (/:(streetlamp_[34]|floodlight_[456])\b/.test(b)) apagados++; if (/:generator\b/.test(b)) ger.push([x, y, z])
    })))
    for (const [x, y, z] of luz) (ger.some(g => Math.max(Math.abs(g[0] - x), Math.abs(g[2] - z)) <= 8) ? com : sem).push(`${f.slice(0, -5)} ${x},${y},${z}`)
  }
  as.deepEqual(sem, []); as.deepEqual(com.sort(), ['n2_straight_41 4,1,3', 'n3_straight_11 3,1,3', 'n3_straight_54 13,7,13', 'n3_straight_54 4,1,12'])
  as.ok(apagados >= 150, apagados + ' apagados: os postes continuam na rua')
})
test('o televisor de cima da barricada tem um móvel de um bloco embaixo, não outro televisor', () => {
  const pal = Object.fromEntries(le(`${DADOS}/apocalypse/lostcities/palettes/streets_n.json`).palette.map(e => [e.char, e.block || ''])); let n = 0
  for (const f of arquivos(`${DADOS}/apocalypse/lostcities/parts/street`, '.json')) {
    const d = le(`${DADOS}/apocalypse/lostcities/parts/street/${f}`); if (d.refpalette != 'apocalypse:streets_n') continue
    const s = d.slices.map(l => l.map(x => Array.isArray(x) ? x.join('') : x))
    for (let y = 2; y < s.length; y++) for (let z = 0; z < 16; z++) for (let x = 0; x < 16; x++) if (/:oldtv/.test(pal[s[y][z][x]])) { n++; as.ok(!/:oldtv/.test(pal[s[y - 1][z][x]]), `${f} ${x},${y},${z}`) }
  }
  as.ok(n >= 18, n + ' televisores')
})
test('móvel nenhum fica aceso depois de revistado', () => {
  const g = {}, tirados = [], b = {}, cx = { global: g, BlockEvents: { modification: f => f({ modify: (id, q) => { const x = { lightEmission: 15 }; q(x); if (x.lightEmission === 0) tirados.push(id) } }) } }
  vm.runInNewContext(fs.readFileSync(path.join(DADOS, '../startup_scripts/moveis_sem_luz.js'), 'utf8'), cx)
  vm.runInNewContext(fs.readFileSync(path.join(DADOS, '../server_scripts/registro_datos.js'), 'utf8'), { global: b })
  const abre = Object.values(b.REGISTRO.ABRE); as.ok(abre.length > 200, abre.length + ' móveis que mudam')
  as.deepEqual([...new Set(abre)].filter(id => aceso(id) && !tirados.includes(id)), [])
  as.deepEqual(tirados, ['doomsday_decoration:fridge_2'])
})
