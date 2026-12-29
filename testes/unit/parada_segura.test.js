// Os primeiros minutos depois de acordar na parada de Larkin: cine.js, cine_omnibus.js, cine_larkin.js e parada_segura.js juntos, com
// jogadores e infectados simulados. Os infectados andam até quem conseguem ter como alvo, como no jogo.
// Rodar:  node --test testes/unit/parada_segura.test.js
const { test, describe, beforeEach } = require('node:test'), assert = require('node:assert/strict')
const { carrega, Tag } = require('./ambiente')

const CINE = 'apoc_cine', PASSO = 0.115, VE = 35        // quanto anda um zumbi por tick e até onde enxerga
let s, sv, agora, bichos
const java = {
  'java.util.UUID': { fromString: t => t }, 'net.minecraft.world.phys.AABB': class { constructor(...a) { this.a = a } },
  'net.smileycorp.hordes.common.capability.HordesCapabilities': { HORDESPAWN: 'horda' }
}
function novo(o) {
  o = Object.assign({ hora: 1000, larkin: true }, o); agora = { t: 1e6 }; bichos = []
  sv = { on: {}, hora: o.hora, persistentData: new Tag(), players: [], getAllLevels: () => [], getPlayerList: () => ({ getPlayer: u => sv.on[u] || null, getPlayers: () => Object.values(sv.on) }), overworld: () => sv.nivel }
  sv.nivel = { dimension: 'minecraft:overworld', isClientSide: () => false, getDayTime: () => sv.hora, getChunkSource: () => ({ addRegionTicket() {} }), getHeight: () => 72, getBlock: (x, y) => ({ blockState: { blocksMotion: () => y < 72 } }), getEntitiesWithin: c => bichos.filter(b => b.vivo && b.level == sv.nivel && b.x >= c.a[0] && b.x <= c.a[3] && b.y >= c.a[1] && b.y <= c.a[4] && b.z >= c.a[2] && b.z <= c.a[5]) }
  s = carrega(['startup_scripts/cine_motor.js', 'server_scripts/hordas_guarda.js', 'server_scripts/cine.js', 'server_scripts/cine_larkin.js', 'server_scripts/cine_omnibus.js', 'server_scripts/parada_segura.js'], { java, globais: { __r: agora, global: {} } })
  s.roda('Date.now = () => __r.t')
  if (o.minutos !== undefined) s.roda('PARADA.MINUTOS = ' + o.minutos)
  if (o.larkin) sv.persistentData.putString('apoc_cine_larkin', JSON.stringify({ x: 200, y: 70, z: 0, v: 0, n: 48 }))
}
function entra(nome, o) {
  const p = Object.assign({ salvo: new Tag(), jogado: 0, x: 0, y: 70, z: 0, dedo: [], golpes: 0, vivo: true, nivel: sv.nivel }, o), caixa = (a, b, c) => ({ a: [p.x - a, p.y - b, p.z - c, p.x + a, p.y + b, p.z + c] })
  Object.assign(p, { persistentData: p.salvo, server: sv, level: p.nivel, age: 0, hurtTime: 0, latency: 0, stats: { getPlayTime: () => p.jogado }, connection: { teleport(x, y, z) { Object.assign(p, { x, y, z }) } }, teleportTo(x, y, z) { Object.assign(p, { x, y, z }) },
    getUuid: () => nome, getUsername: () => nome, getProfile: () => ({ getId: () => nome }), isPlayer: () => true, isLiving: () => true, isMonster: () => false, isAlive: () => p.vivo, isSpectator: () => false, isPassenger: () => false, isSleeping: () => false, isOnFire: () => false, isInLava: () => false, isInWater: () => false, onGround: () => true,
    getAbilities: () => ({ flying: false }), getLastHurtByMob: () => null, setAirSupply() {}, getMaxAirSupply: () => 300, getBoundingBox: () => ({ inflate: caixa }), getX: () => p.x, getY: () => p.y, getZ: () => p.z, getYaw: () => 0, sendData: (c, d) => p.dedo.push(d) })
  return sv.on[nome] = p
}
const longe = (a, b) => Math.hypot(a.x - b.x, a.z - b.z)
// nasce: passa pelo evento de aparecer no mundo. o.dono: de quem é a horda
function bicho(x, z, o) {
  const b = Object.assign({ x, y: 70, z, vivo: true, alvo: null, nome: false, fica: false, tags: [], dono: '', bateu: null, some: true, level: sv.nivel }, o)
  Object.assign(b, { isLiving: () => true, isMonster: () => !b.vaca, isPlayer: () => false, isAlive: () => b.vivo, hasCustomName: () => b.nome, isPersistenceRequired: () => b.fica, removeWhenFarAway: () => b.some, getTags: () => ({ contains: t => b.tags.includes(t) }), getX: () => b.x, getY: () => b.y, getZ: () => b.z,
    getTarget: () => b.alvo, getLastHurtByMob: () => b.bateu, discard() { b.vivo = false }, getCapability: () => ({ resolve: () => ({ isPresent: () => b.dono != '', get: () => ({ getPlayerUUID: () => b.dono }) }) }),
    setTarget(a) { if (a != null) { let c = false; s.dispara('ForgeEvents.onEvent', { getNewTarget: () => a, getEntity: () => b, setCanceled(v) { c = c || v } }, 'net.minecraftforge.event.entity.living.LivingChangeTargetEvent'); if (c) return } b.alvo = a } })
  bichos.push(b); s.dispara('EntityEvents.spawned', { entity: b, server: sv }); return b
}
function anda(b) {
  if (!b.vivo || b.vaca) return
  if (b.alvo == null) { const l = Object.values(sv.on).filter(p => p.vivo && p.level == b.level && longe(p, b) <= VE).sort((p, q) => longe(p, b) - longe(q, b)); for (const p of l) { b.setTarget(p); if (b.alvo) break } }
  const a = b.alvo; if (!a) return
  const d = longe(a, b); if (d < 1.2) { a.golpes++; return } b.x += (a.x - b.x) / d * PASSO; b.z += (a.z - b.z) / d * PASSO
}
const passa = (seg, cada) => { for (let i = 0; i < seg * 20; i++) { agora.t += 50; sv.hora++; Object.values(sv.on).forEach(p => { p.age++; p.jogado++ }); bichos.forEach(anda); s.dispara('ServerEvents.tick', { server: sv }); if (cada) cada() } }
const manda = (p, d) => s.dispara('NetworkEvents.dataReceived', { player: p, data: new Tag(d) }, CINE)
// do ônibus até acordar. prologo: segundos lendo depois de descer
function desce(p) { manda(p, { a: 'listo' }); passa(2); manda(p, { a: 'abriu' }); manda(p, { a: 'elige', i: 'medic', x: 'critical_eye,lucky' }); manda(p, { a: 'baja' }) }
function acorda(p, prologo) { desce(p); passa(prologo === undefined ? 72 : prologo); manda(p, { a: 'fim', modo: 'vista' }) }
const fica = p => p.salvo.getCompound('apoc_cine').getInt('parada_fica')
const perto = (p, r) => bichos.filter(b => b.vivo && !b.vaca && longe(p, b) <= r)
beforeEach(() => novo())

describe('os primeiros minutos na parada de Larkin', () => {
  test('a causa: sem isto, o infectado que estava a 30 blocos chega e bate antes de 20 segundos', () => {
    novo({ minutos: 0 }); const p = entra('a'); acorda(p); assert.ok(longe(p, { x: 215, z: 14 }) < 3, 'não acordou na parada'); bicho(p.x + 30, p.z); passa(5); assert.equal(p.golpes, 0); passa(15); assert.ok(p.golpes > 0)
  })
  test('REGRESSÃO: ninguém chega nem fica a menos de 40 blocos durante 3 minutos', () => {
    const p = entra('a'); desce(p); bicho(p.x + 20, p.z); bicho(p.x, p.z - 39); passa(1); assert.equal(perto(p, 40).length, 0, 'enquanto lê o prólogo'); passa(70); manda(p, { a: 'fim', modo: 'vista' })
    let n = 0, pior = 99
    passa(179, () => { perto(p, 40).forEach(b => { pior = Math.min(pior, longe(p, b)) }); if (n++ % 40 == 0) { const a = n * 0.7, r = 24 + n % 60; bicho(p.x + Math.cos(a) * r, p.z + Math.sin(a) * r) } })
    assert.equal(p.golpes, 0); assert.ok(pior > 38, 'um ficou a ' + pior.toFixed(1)); assert.ok(bichos.some(b => b.vivo), 'os de fora continuam no mundo')
  })
  test('passados os 3 minutos o jogo volta ao normal, e não se repete', () => {
    const p = entra('a'); acorda(p); assert.equal(fica(p), 3600); passa(178); assert.ok(fica(p) > 0); passa(3); assert.equal(fica(p), 0); assert.equal(s.global.CINE.parada, 0)
    const b = bicho(p.x + 20, p.z); passa(12); assert.ok(b.vivo && p.golpes > 0); assert.equal(s.global.paradaAbre(p, [0, 0, 0]), false)
  })
  test('o tempo não anda durante a cena nem com o jogador fora; ao voltar segue de onde parou', () => {
    const p = entra('a'); desce(p); passa(60); assert.equal(fica(p), 3600); manda(p, { a: 'fim', modo: 'salta' }); passa(60); const q = fica(p); assert.ok(Math.abs(q - 2400) <= 20, q)
    s.dispara('PlayerEvents.loggedOut', { player: p, server: sv }); delete sv.on.a; passa(200); assert.equal(s.global.CINE.parada, 0); const v = entra('a', { salvo: p.salvo, jogado: 5000, x: p.x, z: p.z }); passa(1); assert.ok(Math.abs(fica(v) - q) <= 30); const b = bicho(v.x + 15, v.z); passa(1); assert.ok(!b.vivo)
  })
  test('não apaga quem persegue outro jogador, nem a horda dele, e esses não trocam de alvo para o protegido', () => {
    const o = entra('velho', { x: 262, z: 14 }); o.salvo.put('apoc_cine', new Tag({ personaje: 'medic', opening: 1 })); const p = entra('a'); acorda(p)
    const b = bicho(p.x + 34, p.z), h = bicho(p.x - 30, p.z, { dono: 'velho' }), solto = bicho(p.x, p.z + 20); b.alvo = o; passa(1)
    assert.ok(b.vivo && h.vivo, 'apagou o que era de outro'); assert.ok(!solto.vivo); b.alvo = null; b.setTarget(p); assert.equal(b.alvo, null); b.setTarget(o); assert.equal(b.alvo, o)
    delete sv.on.velho; b.alvo = null; h.dono = ''; passa(1); assert.ok(!b.vivo && !h.vivo, 'sem o outro, saem')
  })
  test('cada jogador tem o seu tempo: a parada fica limpa enquanto sobrar a algum', () => {
    const a = entra('a'); acorda(a); passa(120); const b = entra('b'); acorda(b, 20); passa(60); assert.equal(fica(a), 0); assert.ok(fica(b) > 2000); a.x -= 100; let z = bicho(b.x + 25, b.z); passa(1); assert.ok(!z.vivo); passa(125); assert.equal(fica(b), 0); z = bicho(b.x + 25, b.z); passa(1); assert.ok(z.vivo)
  })
  test('ficam os que têm nome, os que nunca somem, os da história e os animais; nenhum ataca o protegido, só se ele bater primeiro', () => {
    const p = entra('a'); acorda(p); passa(6); const l = [bicho(p.x + 6, p.z, { nome: true }), bicho(p.x - 6, p.z, { fica: true }), bicho(p.x, p.z + 6, { some: false }), bicho(p.x, p.z - 6, { tags: ['apoc_standing'] }), bicho(p.x + 3, p.z, { vaca: true })]
    l[0].alvo = p; passa(20); assert.deepEqual(l.map(b => b.vivo), [true, true, true, true, true]); assert.equal(p.golpes, 0); assert.equal(l[0].alvo, null); l[1].bateu = p; passa(5); assert.ok(p.golpes > 0)
  })
  test('o lugar é a parada: longe dela, noutra altura ou noutra dimensão nada muda', () => {
    const p = entra('a'); acorda(p); passa(6); const l = [bicho(p.x + 45, p.z), bicho(p.x, p.z, { y: 20 }), bicho(p.x + 5, p.z, { level: { dimension: 'minecraft:the_nether', isClientSide: () => false } })]; l.forEach(b => { b.setTarget = () => {} }); passa(1); assert.deepEqual(l.map(b => b.vivo), [true, true, true])
    p.x += 100; const b = bicho(p.x + 10, p.z); passa(6); assert.ok(b.vivo && p.golpes > 0, 'quem se afasta sai da proteção')
  })
  test('calor e frio não ferem nesses 3 minutos, vendo ou saltando a abertura; depois sim, e voltar ao mundo não renova', () => {
    const fere = (p, t) => { let c = false; s.dispara('EntityEvents.hurt', { entity: p, source: { getType: () => t, player: null }, cancel: () => { c = true } }); return !c }
    const L = 'legendarysurvivaloverhaul.', T = [L + 'hyperthermia', L + 'hypothermia']
    for (const modo of ['vista', 'salta']) {
      novo(); const p = entra('a'), o = entra('velho', { x: 900 }); o.salvo.put('apoc_cine', new Tag({ personaje: 'medic', opening: 1 }))
      desce(p); passa(modo == 'vista' ? 72 : 3); manda(p, { a: 'fim', modo }); passa(1)
      assert.deepEqual(T.map(t => fere(p, t)), [false, false], modo); assert.deepEqual(T.map(t => fere(o, t)), [true, true], 'só quem acaba de chegar')
      assert.ok(fere(p, L + 'dehydration') && fere(p, 'mob'), 'os outros danos continuam')
      p.x += 300; passa(100); assert.equal(fere(p, T[0]), false, 'também longe da parada')
      s.dispara('PlayerEvents.loggedOut', { player: p, server: sv }); delete sv.on.a; passa(5); const v = entra('a', { salvo: p.salvo, jogado: 5000, x: p.x, z: p.z }); passa(82); assert.ok(fere(v, T[0]), modo + ': passados os 3 minutos fere, mesmo tendo saído no meio')
    }
  })
  test('sem Larkin vale onde ele acorda; quem já jogava ou só olha a cena de novo não ganha nada', () => {
    novo({ larkin: false }); const p = entra('a', { x: 30, z: 30 }); acorda(p); assert.equal(fica(p), 3600); const b = bicho(50, 30); passa(1); assert.ok(!b.vivo)
    novo(); const v = entra('v', { jogado: 90000 }); acorda(v); assert.equal(fica(v), 0); assert.equal(s.global.CINE.parada, 0)
    novo(); const r = entra('r', { salvo: new Tag({ apoc_cine: new Tag({ personaje: 'medic', opening: 1 }) }) }); s.global.cineSolo(r, 'bus'); passa(2); manda(r, { a: 'baja' }); passa(3); manda(r, { a: 'fim', modo: 'vista' }); assert.equal(fica(r), 0)
  })
  test('os dois números mandam', () => {
    novo({ minutos: 1 }); s.roda('PARADA.DISTANCIA = 20'); const p = entra('a'); acorda(p); const d = bicho(p.x + 15, p.z), f = bicho(p.x + 25, p.z); passa(.1); assert.deepEqual([d.vivo, f.vivo], [false, true]); passa(61); assert.equal(fica(p), 0)
    assert.deepEqual(s.log.error, [])
  })
})
