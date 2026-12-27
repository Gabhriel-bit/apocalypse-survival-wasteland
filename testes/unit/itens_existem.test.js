// Prêmio, receita, loot ou missão que pede ou dá um item próprio que ninguém registrou: o jogo não avisa, o jogador só não recebe nada.
// Aqui os scripts de registro rodam de verdade, com um evento de mentira que anota cada id. Itens dos outros mods, quem confere é a
// suíte de servidor `itens`, com o registro do jogo aberto.
const { test } = require('node:test')
const assert = require('node:assert/strict')
const fs = require('fs')
const path = require('path')
const { RAIZ, carrega } = require('./ambiente')

const PACK = path.join(RAIZ, '..')
const arquivos = (d, re) => fs.readdirSync(d, { recursive: true }).map(f => path.join(d, String(f))).filter(f => re.test(f))
// parecem id de item e não são: receita, fonte e etiquetas
const OUTRA_COISA = new Set(['kubejs:ammo_box_recarga', 'kubejs:ammo_box_recarga_exemplo', 'kubejs:ammo_refill', 'kubejs:projetos', 'kubejs:radios'])

function registrados() {
  const ids = new Set(), qualquer = new Proxy(function () {}, { get: (t, k) => (k === Symbol.toPrimitive ? () => '' : qualquer), apply: () => qualquer })
  const cria = id => { ids.add(String(id).includes(':') ? String(id) : 'kubejs:' + id); return qualquer }
  const prioridade = f => Number((fs.readFileSync(path.join(RAIZ, 'startup_scripts', f), 'utf8').match(/^\/\/ *priority: *(-?\d+)/m) || [0, 0])[1])
  const fs_ = fs.readdirSync(path.join(RAIZ, 'startup_scripts')).filter(f => f.endsWith('.js')).sort((a, b) => prioridade(b) - prioridade(a) || (a < b ? -1 : 1))
  const s = carrega(fs_.map(f => 'startup_scripts/' + f), { globais: { Text: qualquer } })
  for (const o of s.ouvintes['StartupEvents.registry'] || []) if (o.filtro === 'item' || o.filtro === 'block') o.fn({ create: cria, createCustom: cria })
  for (const f of arquivos(path.join(PACK, 'ldlib/assets/mbd2/machine'), /\.sm$/)) ids.add('kubejs:' + path.basename(f, '.sm'))       // máquinas do MBD2
  return ids
}

function usados() {
  const r = new Map(), anota = (id, f) => { if (!r.has(id)) r.set(id, new Set()); r.get(id).add(path.relative(PACK, f).replace(/\\/g, '/')) }
  const onde = [...arquivos(path.join(RAIZ, 'server_scripts'), /\.js$/), ...arquivos(path.join(RAIZ, 'data'), /[\\/](loot_tables|recipes|tags[\\/]items)[\\/].*\.json$/), ...arquivos(path.join(PACK, 'config/ftbquests'), /\.snbt$/)]
  for (const f of onde) {
    const t = fs.readFileSync(f, 'utf8').replace(/(^|\s)\/\/.*$/gm, '')
    // aspas dos dois lados: um pedaço que se completa com + não é um id
    for (const m of t.matchAll(/(['"`])(?:\d+x )?(kubejs:[a-z0-9_]+)\1(?!\s*\+)/g)) if (!OUTRA_COISA.has(m[2])) anota(m[2], f)
  }
  return r
}

test('todo item próprio que um prêmio, uma receita, o loot ou uma missão usa está registrado', () => {
  const ha = registrados(), ruins = []
  assert.ok(ha.size > 100, 'só ' + ha.size + ' registrados: o evento de mentira parou de funcionar')
  for (const [id, f] of usados()) if (!ha.has(id)) ruins.push(id + ' em ' + [...f].slice(0, 3).join(', '))
  assert.deepEqual(ruins, [])
})
