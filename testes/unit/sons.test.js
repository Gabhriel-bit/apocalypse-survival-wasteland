// Sons de armas, fornos e quebra: cada som tem arquivo e algo que o dispara, nunca dois juntos, e nada por tick.  node --test testes/unit/sons.test.js
const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path')
const { carrega, Pilha } = require('./ambiente')
const K = path.join(__dirname, '..', '..', 'pack', 'kubejs'), A = path.join(K, 'assets/apocalypse_sons'), J = JSON.parse(fs.readFileSync(A + '/sounds.json', 'utf8'))
const MATERIAIS = ['wood', 'pipe', 'chain', 'saw', 'blade', 'brick', 'concrete']

// os que ainda não têm quem os dispare, e por quê. Quem ligar um deles tira daqui
const ESPERA = {
  'melee.chain.break': 'nenhuma corrente do pack se gasta: espera as armas improvisadas',
  'melee.saw.break': 'as serras do pack só se gastam dentro da máquina: espera as armas improvisadas'
}
// as ferramentas soam quando existir o desmonte de móveis (server_scripts/desarme.js), que chama global.herramientaSonido
const DESMONTE = fs.readdirSync(K + '/server_scripts').some(f => f !== 'sons_armas.js' && /herramientaSonido\(/.test(fs.readFileSync(path.join(K, 'server_scripts', f), 'utf8')))
if (!DESMONTE) Object.keys(J).filter(k => k.startsWith('tool.')).forEach(k => { ESPERA[k] = 'espera o desmonte de móveis' })

const ouvidos = new Set()                        // tudo o que algum gatilho tocou de verdade nas provas
const anota = c => { const m = String(c).match(/apocalypse_sons:([\w.]+)/); if (m) ouvidos.add(m[1]); return c }

// ---------- arquivos
test('todo evento tem três variantes (forno: uma), arquivo mono, legenda nos três idiomas; nenhum arquivo sobra', () => {
  const usados = new Set()
  for (const k in J) {
    assert.ok(J[k].sounds.length >= (k.startsWith('furnace.') ? 1 : 3), k)
    for (const s of J[k].sounds) {
      const r = s.name.split(':')[1], b = fs.readFileSync(`${A}/sounds/${r}.ogg`)
      usados.add(r); assert.equal(b.toString('latin1', 0, 4), 'OggS'); assert.equal(b[b.indexOf('\x01vorbis', 0, 'latin1') + 11], 1, r + ' não é mono'); assert.ok(b.length < 80000, r)
    }
  }
  for (const l of ['en_us', 'es_es', 'pt_br']) { const L = JSON.parse(fs.readFileSync(`${A}/lang/${l}.json`, 'utf8')); assert.deepEqual(Object.keys(L).sort(), Object.values(J).map(v => v.subtitle).sort(), l) }
  assert.deepEqual(fs.globSync('**/*.ogg', { cwd: A + '/sounds' }).map(f => f.replace(/\\/g, '/').slice(0, -4)).sort(), [...usados].sort())
})

// ---------- jogo de mentira
const RL = class { constructor(n, p) { this.s = p === undefined ? String(n) : n + ':' + p } toString() { return this.s } }
const EV = { golpe: 'net.minecraftforge.event.entity.player.AttackEntityEvent', som: 'net.minecraftforge.event.PlayLevelSoundEvent$AtPosition', bloco: 'net.minecraftforge.event.entity.player.PlayerInteractEvent$LeftClickBlock', ar: 'net.minecraftforge.event.entity.player.PlayerInteractEvent$LeftClickEmpty', cliente: 'net.minecraftforge.client.event.sound.PlaySoundEvent', clique: 'net.minecraftforge.client.event.InputEvent$MouseButton$Pre', abre: 'net.minecraftforge.event.entity.player.PlayerInteractEvent$RightClickBlock' }
class Som { constructor(...a) { [this.rl, this.cat, this.vol, this.tom, this.az, this.volta, this.d, this.at, this.x, this.y, this.z] = a } getX() { return this.x } getY() { return this.y } getZ() { return this.z } }

function mundo(lado) {
  // `players` é lista, como o KubeJS mostra o nível: chamar players() dá "It is not a function, it is object"
  const cliente = lado === 'cliente', m = { tick: 100, comandos: [], esperando: [], tocados: [], parados: [], soa: new Set(), agenda: [], enviados: [], lr: {}, blocos: {}, agora: 1e6 }
  const server = { getTickCount: () => m.tick, scheduleInTicks: (t, f) => m.esperando.push([t, f]), runCommandSilent: c => { assert.match(c, /^execute in minecraft:overworld run playsound /); m.comandos.push(anota(c)) } }
  m.level = { server, isClientSide: () => cliente, runCommandSilent: () => assert.fail('roda com a permissão de cada jogador: sem operador não soa'), getBlockState: p => p.estado, dimension: 'minecraft:overworld', get players() { return [m.p] }, getBlock: (x, y, z) => ({ id: (m.blocos[x + ' ' + y + ' ' + z] || {}).id || 'minecraft:air', properties: new Map(Object.entries({ lit: (m.blocos[x + ' ' + y + ' ' + z] || {}).lit })) }) }
  m.pessoa = (id, uuid) => { const mao = id instanceof Pilha ? id : new Pilha(id); mao.getDestroySpeed = e => (e && e.cede ? 6 : 1); return { mao, getMainHandItem() { return this.mao }, getLevel: () => m.level, getUuid: () => uuid || 'u1', isCreative: () => false, getX: () => 10.5, getY: () => 64, getZ: () => -3.25, sendData: (c, d) => m.enviados.push(c) } }
  const Client = { get player() { return m.p }, get level() { return m.fora ? null : m.level }, scheduleInTicks: (t, f) => m.agenda.push([t, f]), soundManager: { play: s => { anota(s.rl); m.tocados.push(s); m.soa.add(s) }, stop: s => { m.parados.push(s); m.soa.delete(s) }, isActive: s => m.soa.has(s) } }
  const java = { 'net.minecraft.client.resources.sounds.SimpleSoundInstance': Som, 'net.minecraft.client.resources.sounds.SoundInstance$Attenuation': { LINEAR: 'L' }, 'net.minecraft.sounds.SoundSource': { PLAYERS: 'players', BLOCKS: 'blocks' }, 'net.minecraft.util.RandomSource': { create: () => 0 }, 'net.minecraft.resources.ResourceLocation': RL,
    'me.xjqsh.lrtactical.client.resource.LrClientAssetsManager': { INSTANCE: { getMeleeDisplay: id => { const t = m.lr[id]; return t ? { getSounds: () => ({ get: k => t.get(k), put: (k, v) => { anota(v); t.set(k, v) }, containsKey: k => t.has(k) }) } : null } } } }
  m.s = carrega(['startup_scripts/sons_rotura.js', 'startup_scripts/sons_armas.js', ...(cliente ? ['client_scripts/sons_fornos.js'] : ['server_scripts/sons_armas.js'])], { cliente, java, globais: { Client, Date: { now: () => m.agora } } })
  m.g = m.s.global; m.manda = (q, e) => { m.s.dispara('ForgeEvents.onEvent', e, EV[q]); return e }
  // o que o jogo faz num golpe: o evento no cliente de quem bate, depois um ou dois sons que chegam do servidor no ponto de quem bateu
  m.bate = (id, sons, alvo) => {
    const p = m.p = m.pessoa(id)
    m.manda('golpe', { getEntity: () => p, getTarget: () => ({ isLiving: () => alvo !== 'carro' }) })
    return sons.map(n => { const s = m.ouve(n, 10.5, 64, -3.25); return s === null ? null : s.rl ? String(anota(s.rl)) : 'jogo' })
  }
  m.ouve = (nome, x, y, z) => { const o = { getX: () => x, getY: () => y, getZ: () => z }; return m.manda('cliente', { som: o, getName: () => nome, getOriginalSound: () => o, setSound(v) { this.som = v } }).som }
  m.pula = () => { const a = m.agenda.splice(0); a.forEach(q => q[1]()); return a.length }
  m.erros = () => [...m.s.log.error]
  return m
}
const comum = m => MATERIAIS.map(x => [x, Object.keys(m.g.SONS_ARMA.ITEM).find(i => m.g.SONS_ARMA.ITEM[i] === x)])

// ---------- armas
test('cada material tem um item do pack que o usa', () => { const m = mundo('servidor'); for (const [x, i] of comum(m)) assert.equal(m.g.somArmaMaterial(new Pilha(i)), x, i) })

test('nomes conhecidos caem no material certo e o resto não muda de som', () => {
  const m = mundo('servidor'), de = (i, t) => m.g.somArmaMaterial(new Pilha(i, 1, t))
  const casos = { 'minecraft:iron_sword': 'blade', 'minecraft:iron_axe': 'blade', 'minecraft:iron_pickaxe': 'pipe', 'mekanismtools:osmium_paxel': 'pipe', 'immersiveengineering:sword_steel': 'blade', 'immersiveengineering:axe_steel': 'blade', 'immersiveengineering:pickaxe_steel': 'pipe', 'ae2:nether_quartz_cutting_knife': 'blade', 'create:wrench': 'pipe', 'minecraft:stone_axe': 'brick', 'minecraft:wooden_sword': 'wood', 'create:cardboard_sword': false, 'tacz:modern_kinetic_gun': false, 'minecraft:bread': false, 'minecraft:air': false }
  for (const i in casos) assert.equal(de(i), casos[i], i)
  assert.equal(de('lrtactical:melee', { MeleeWeaponId: 'lrtactical:baseball_bat' }), 'wood'); assert.equal(de('lrtactical:melee', { MeleeWeaponId: 'x:y' }), false); assert.equal(de('lrtactical:melee'), false)
})

test('golpe num corpo: o som do jogo é trocado no cliente por um só, com tom variado', () => {
  const m = mundo('cliente'), tons = new Set()
  for (const [x, i] of comum(m)) {
    assert.deepEqual(m.bate(i, ['entity.player.attack.knockback', 'entity.player.attack.strong', 'entity.zombie.hurt']), [null, `apocalypse_sons:melee.${x}.hit_body`, 'jogo'], x)
    assert.deepEqual(m.bate(i, ['entity.player.attack.sweep'], 'carro'), [`apocalypse_sons:melee.${x}.hit_block`])
  }
  for (let i = 0; i < 20; i++) { m.bate('minecraft:iron_sword', []); tons.add(m.ouve('entity.player.attack.crit', 10.5, 64, -3.25).tom) }
  assert.ok(tons.size > 5, 'tom sempre igual'); assert.equal(m.ouve('entity.player.attack.weak', 10.5, 64, -3.25).vol, 0.7); assert.deepEqual(m.erros(), [])
})

test('mão vazia, arma de fogo, golpe longe daqui e servidor ficam como no jogo', () => {
  const m = mundo('cliente'), v = mundo('servidor')
  for (const i of ['minecraft:air', 'tacz:modern_kinetic_gun']) assert.deepEqual(m.bate(i, ['entity.player.attack.strong', 'entity.player.attack.knockback']), ['jogo', 'jogo'])
  m.bate('minecraft:iron_sword', []); assert.equal(m.ouve('entity.player.attack.strong', 90, 64, 0).rl, undefined)
  v.manda('golpe', { getEntity: () => v.pessoa('minecraft:iron_sword'), getTarget: () => ({ isLiving: () => true }) }); assert.equal(v.comandos.length, 0)
  m.agora += 5000; assert.equal(String(m.ouve('entity.player.attack.strong', 10.5, 64, -3.25).rl), 'apocalypse_sons:melee.blade.hit_body', 'golpe de outro, sem alvo conhecido')
})

test('limite: um som a cada 3 ticks por jogador e 12 a cada 4 ticks no servidor', () => {
  const m = mundo('servidor'), cabe = m.g.somArmaCabe
  assert.ok(cabe('a', 1000)); assert.ok(!cabe('a', 1002)); assert.ok(cabe('b', 1002))
  let n = 0; for (let i = 0; i < 100; i++) if (cabe('j' + i, 2000)) n++
  assert.equal(n, 12); assert.ok(cabe('outro', 2004))
})

const bate = (m, i, acao, cede) => { m.tick += 10; const p = m.p = m.pessoa(i); m.manda('bloco', { getAction: () => acao, getEntity: () => p, getLevel: () => m.level, getPos: () => ({ estado: { cede } }) }) }
test('golpe num bloco: quem bate ouve no cliente, os outros pelo servidor, e a primeira batida do jogo cala', () => {
  const v = mundo('servidor'), c = mundo('cliente')
  for (const [x, i] of comum(v)) {
    v.comandos.length = 0; bate(v, i, 'START'); assert.equal(v.comandos.length, 1); assert.match(v.comandos[0], new RegExp(`melee\\.${x}\\.hit_block player @a\\[.*distance=0\\.2\\.\\.16\\]`))
    c.tocados.length = 0; c.agora += 1000; bate(c, i, 'START'); assert.equal(String(c.tocados[0].rl), `apocalypse_sons:melee.${x}.hit_block`); assert.equal(c.tocados.length, 1)
    assert.equal(c.ouve('block.stone.hit', 0, 0, 0), null); assert.notEqual(c.ouve('entity.arrow.hit', 0, 0, 0), null); c.agora += 500; assert.notEqual(c.ouve('block.stone.hit', 0, 0, 0), null)
  }
  c.tocados.length = 0
  bate(c, 'minecraft:iron_pickaxe', 'START', true); assert.equal(c.tocados.length, 0, 'minerar com a ferramenta certa')
  bate(c, 'minecraft:iron_sword', 'CLIENT_HOLD'); assert.equal(c.tocados.length, 0, 'segurar o botão')
  assert.deepEqual([...v.erros(), ...c.erros()], [])
})

test('golpe no ar: toca no cliente na hora, avisa o servidor, que confere a arma e toca para os outros', () => {
  const c = mundo('cliente'), v = mundo('servidor')
  for (const [x, i] of comum(v)) {
    c.p = c.pessoa(i); c.agora += 1000; c.tocados.length = c.enviados.length = 0
    c.manda('ar', { getEntity: () => c.p }); c.manda('ar', { getEntity: () => c.p })
    assert.deepEqual(c.tocados.map(s => String(s.rl)), [`apocalypse_sons:melee.${x}.swing`]); assert.deepEqual(c.enviados, ['apoc_golpe'])
    v.tick += 10; v.comandos.length = 0; v.s.dispara('NetworkEvents.dataReceived', { player: v.pessoa(i) }, 'apoc_golpe'); assert.match(v.comandos[0], new RegExp(`melee\\.${x}\\.swing.*distance=0\\.2\\.\\.8`))
  }
  v.comandos.length = 0; v.tick += 10; v.s.dispara('NetworkEvents.dataReceived', { player: v.pessoa('minecraft:air') }, 'apoc_golpe'); assert.equal(v.comandos.length, 0)
})

test('arma que quebra: troca o som do jogo; escudo, armadura e arma inteira não', () => {
  const c = mundo('cliente'), arma = (i, max, dano) => { const p = c.pessoa(new Pilha(i, 1, null, { maxDano: max, dano })); c.p = p }
  const gastam = { wood: 'minecraft:wooden_sword', pipe: 'kubejs:crowbar', blade: 'minecraft:iron_sword', brick: 'minecraft:stone_sword', concrete: 'mutantmonsters:hulk_hammer' }
  for (const x in gastam) { arma(gastam[x], 250, 249); const s = c.ouve('entity.item.break', 10.5, 64, -3.25); anota(s.rl); assert.equal(String(s.rl), `apocalypse_sons:melee.${x}.break`) }
  arma('minecraft:iron_sword', 250, 20); assert.equal(c.ouve('entity.item.break', 10.5, 64, -3.25).rl, undefined)
  arma('minecraft:iron_sword', 250, 249); assert.equal(c.ouve('entity.item.break', 90, 64, 0).rl, undefined, 'longe')
})

test('LesRaisins: bastão, adaga e karambit recebem os sons, e de novo depois de recarregar', () => {
  const c = mundo('cliente'); for (const i of Object.keys(c.g.SONS_ARMA.LR)) c.lr[i] = new Map([['crit', 'minecraft:entity.player.attack.crit']])
  c.s.dispara('ClientEvents.loggedIn', {})
  for (const i in c.lr) { assert.deepEqual([...c.lr[i].keys()].sort(), ['attack_left', 'attack_left_hit', 'attack_right', 'attack_right_hit', 'crit', 'kill']); for (const v of c.lr[i].values()) assert.ok(J[String(v).split(':')[1]], String(v)) }
  c.lr['lrtactical:dagger'] = new Map(); c.p = c.pessoa(new Pilha('lrtactical:melee', 1, { MeleeWeaponId: 'lrtactical:dagger' })); c.manda('clique', { getAction: () => 1 })
  assert.equal(String(c.lr['lrtactical:dagger'].get('kill')), 'apocalypse_sons:melee.blade.hit_body')
  c.agora += 1000; c.manda('ar', { getEntity: () => c.p }); assert.equal(c.tocados.length, 0, 'o mod já toca o dele'); assert.deepEqual(c.erros(), [])
})

test('três falhas e tudo volta ao som do jogo', () => {
  const m = mundo('servidor'); let n = 0; m.level.server.runCommandSilent = () => { n++; throw new Error('x') }
  for (let i = 0; i < 5; i++) bate(m, 'minecraft:iron_sword', 'START')
  assert.equal(n, 3); assert.equal(m.erros().length, 3)
})

// ---------- fornos
const nomes = m => m.tocados.map(s => String(s.rl).split('furnace.')[1])
test('forno: acende, trabalha em volta, apaga; o estalo do jogo cala só enquanto o novo toca', () => {
  const tipos = mundo('cliente').s.v('SFO_TIPO'), vistos = new Set()
  for (const id in tipos) {
    const t = tipos[id], m = mundo('cliente'); vistos.add(t); m.p = m.pessoa('minecraft:air'); const b = m.blocos['12 64 -3'] = { id, lit: 'false' }
    m.manda('abre', { getLevel: () => m.level, getPos: () => ({ getX: () => 12, getY: () => 64, getZ: () => -3 }) })
    assert.notEqual(m.ouve('block.furnace.fire_crackle', 12.5, 64, -2.5), null)
    m.pula(); assert.deepEqual(nomes(m), []); b.lit = 'true'; m.pula(); m.pula(); m.pula()
    assert.deepEqual(nomes(m), [t + '.ignite', t + '.work']); assert.equal(m.tocados[1].volta, true); assert.equal(m.tocados[0].volta, false)
    assert.equal(m.ouve('block.furnace.fire_crackle', 12.5, 64, -2.5), null)
    b.lit = 'false'; m.pula(); assert.deepEqual(nomes(m).slice(2), [t + '.shutdown']); assert.equal(m.parados.length, 1); assert.equal(m.soa.has(m.tocados[1]), false)
    delete m.blocos['12 64 -3']; m.pula(); assert.equal(m.pula(), 0, 'sem forno por perto nada fica agendado'); assert.deepEqual(m.erros(), [])
  }
  assert.deepEqual([...vistos].sort(), ['arc', 'firebrick', 'foundry', 'gas', 'resistance'])
})
test('fornos: três ao mesmo tempo, os mais próximos; longe cala; sair do mundo limpa', () => {
  const m = mundo('cliente'); m.p = m.pessoa('minecraft:air')
  for (let i = 0; i < 6; i++) { m.blocos[`${11 + i} 64 -3`] = { id: 'minecraft:furnace', lit: 'true' }; m.ouve('block.furnace.fire_crackle', 11.5 + i, 64, -2.5) }
  m.pula(); assert.deepEqual(nomes(m), ['firebrick.work', 'firebrick.work', 'firebrick.work'], 'já estava aceso: não toca o acender'); assert.deepEqual(m.tocados.map(s => s.x), [11.5, 12.5, 13.5])
  assert.notEqual(m.ouve('block.furnace.fire_crackle', 16.5, 64, -2.5), null, 'o quarto fica com o estalo do jogo'); assert.equal(m.agenda.length, 1, 'um só relógio')
  assert.ok(new Set(m.tocados.map(s => s.tom)).size > 1); m.p.getX = () => 40; m.pula(); assert.equal(m.soa.size, 0)
  m.p.getX = () => 10; m.pula(); assert.equal(m.soa.size, 3); m.s.dispara('ClientEvents.loggedOut', {}); assert.equal(m.soa.size, 0); m.pula(); assert.equal(m.pula(), 0)
})

// ---------- quebrar e desmontar
test('quebrar: sete materiais, três passos e a queda dez ticks depois, até onde atrai zumbis e com limite', () => {
  const m = mundo('servidor'), S = m.g.ROTURA_SOM
  for (const x in S.MATERIAL) for (const p of [1, 2, 3]) { m.tick += 10; m.comandos.length = 0; assert.ok(m.g.roturaSonido(m.level, 1, 2, 3, p, x)); assert.match(m.comandos[0], new RegExp(`breaking\\.${S.MATERIAL[x]}\\.${S.PASO[p]} block`)); const [, d] = m.comandos[0].match(/distance=\.\.(\d+)/); assert.equal(Number(m.comandos[0].split(' ').at(-2)) * 8, Number(d)) }
  assert.equal(m.esperando.length, 7); m.esperando.forEach(([t, f]) => { assert.equal(t, 10); m.tick += 10; f() })
  for (const h in S.HERRAMIENTA) { m.tick += 10; m.comandos.length = 0; assert.ok(m.g.herramientaSonido(m.level, 0, 0, 0, h)); assert.ok(J['tool.' + S.HERRAMIENTA[h]]) }
  assert.equal(m.g.roturaSonido(m.level, 0, 0, 0, 1, 'queijo'), false); assert.equal(m.g.herramientaSonido(m.level, 0, 0, 0, 'mano'), false)
  m.tick += 10; m.comandos.length = 0; for (let i = 0; i < 50; i++) m.g.roturaSonido(m.level, i, 0, 0, 1, 'madera'); assert.equal(m.comandos.length, 8)
  assert.match(fs.readFileSync(K + '/server_scripts/ruina_quebra.js', 'utf8'), /global\.roturaSonido\(level, x, y, z, paso, mat, ruido\)/)
})

// ---------- o fecho
test('nada roda por tick', () => { for (const f of ['startup_scripts/sons_rotura.js', 'startup_scripts/sons_armas.js', 'client_scripts/sons_fornos.js', 'server_scripts/sons_armas.js']) assert.doesNotMatch(fs.readFileSync(path.join(K, f), 'utf8'), /\.tick\(|TickEvent|setInterval|scheduleRepeating/, f) })
test('todo som registrado foi disparado por algum gatilho, ou está na lista de espera com o motivo', () => {
  assert.deepEqual(Object.keys(J).filter(k => !ouvidos.has(k) || k in ESPERA).sort(), Object.keys(ESPERA).sort())
  for (const k of ouvidos) assert.ok(J[k], 'toca um som que não existe: ' + k)
  for (const k in ESPERA) assert.ok(J[k] && ESPERA[k].length > 10, k)
})
