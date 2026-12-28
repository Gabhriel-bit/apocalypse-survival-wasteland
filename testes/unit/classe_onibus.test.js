// A classe se escolhe só dentro do ônibus: classes.js e as cinemáticas do servidor juntas, com jogadores simulados.
// Rodar:  node --test testes/unit/classe_onibus.test.js
const { test, describe, beforeEach } = require('node:test'), assert = require('node:assert/strict')
const { carrega, Tag, Pilha } = require('./ambiente')

class Mod { constructor(uuid, nome, quanto) { Object.assign(this, { uuid, quanto }) } getAmount() { return this.quanto } }
const java = {
  'java.util.UUID': { fromString: t => t }, 'net.minecraft.resources.ResourceLocation': class { constructor(id) { this.id = id } },
  'net.minecraft.world.entity.ai.attributes.AttributeModifier': Mod, 'net.minecraft.world.entity.ai.attributes.AttributeModifier$Operation': { ADDITION: '+', MULTIPLY_TOTAL: '*' },
  'net.minecraftforge.registries.ForgeRegistries': { ATTRIBUTES: { getValue: r => r.id } },
  'sfiomn.legendarysurvivaloverhaul.util.CapabilityUtil': { getThirstCapability: p => p.agua }
}
let s, sv, agora
const CINE = 'apoc_cine', CLASSES = 'apoc_classes'
function servidor(hora) {
  const v = { on: {}, hora, tick: 0, agenda: [], persistentData: new Tag(), getTickCount: () => v.tick, scheduleInTicks: (n, f) => v.agenda.push(f),
    getPlayerList: () => ({ getPlayer: u => v.on[u] || null, getPlayers: () => Object.values(v.on) }), overworld: () => v.nivel }
  v.nivel = { dimension: 'minecraft:overworld', isClientSide: () => false, getDayTime: () => v.hora, getEntitiesWithin: () => [] }
  return v
}
// salvo: o que fica gravado do jogador. mundo: segundos que já jogou
function entra(nome, o) {
  const p = Object.assign({ salvo: new Tag(), jogado: 0, chao: true, vivo: true, x: 0, y: 64, z: 0, vida: 20, age: 0, hurtTime: 0, latency: 0, dedo: [], kit: [], falas: [] }, o)
  const attrs = {}
  Object.assign(p, { persistentData: p.salvo, server: sv, level: sv.nivel, stats: { getPlayTime: () => p.jogado }, comida: { n: 20, e: 0, s: 5, getFoodLevel() { return this.n }, setFoodLevel(v) { this.n = v }, getExhaustionLevel() { return this.e }, setExhaustion(v) { this.e = v }, getSaturationLevel() { return this.s }, setSaturation(v) { this.s = v } },
    agua: { n: 20, e: 0, s: 5, getHydrationLevel() { return this.n }, setHydrationLevel(v) { this.n = v }, getThirstExhaustion() { return this.e }, setExhaustion(v) { this.e = v }, getSaturationLevel() { return this.s }, setSaturation(v) { this.s = v } },
    getUuid: () => nome, getUsername: () => nome, isPlayer: () => true, isAlive: () => p.vivo, isSpectator: () => false, isPassenger: () => false, isSleeping: () => false, isOnFire: () => false, isInLava: () => false, isInWater: () => false, isCreative: () => false,
    onGround: () => p.chao, getAbilities: () => ({ flying: false }), getLastHurtByMob: () => null, getLastHurtByMobTimestamp: () => 0, extinguish() {}, setAirSupply() {}, getMaxAirSupply: () => 300, getBoundingBox: () => ({ inflate: () => 0 }), closeMenu() {},
    getX: () => p.x, getY: () => p.y, getZ: () => p.z, getYaw: () => 0, teleportTo(x, y, z) { p.x = x; p.y = y; p.z = z }, connection: { teleport(x, y, z) { p.x = x; p.y = y; p.z = z } }, getFoodData: () => p.comida,
    getMainHandItem: () => ({ hasTag: () => false }), getHealth: () => p.vida, setHealth(v) { p.vida = v }, getMaxHealth: () => 20, give: i => p.kit.push(i.id), tell: t => p.falas.push(String(t)), setStatusMessage() {},
    getAttribute: id => { const a = attrs[id] = attrs[id] || {}; return { getModifier: u => a[u] || null, removeModifier: u => { delete a[u] }, addTransientModifier: x => { a[x.uuid] = x }, addPermanentModifier: x => { a[x.uuid] = x } } },
    sendData: (c, d) => p.dedo.push(Object.assign({ canal: c }, d)) })
  sv.on[nome] = p
  s.dispara('PlayerEvents.loggedIn', { player: p, server: sv })
  return p
}
const manda = (p, canal, d) => s.dispara('NetworkEvents.dataReceived', { player: p, data: new Tag(d) }, canal)
const carregou = p => { manda(p, CLASSES, { a: 'pronto' }); manda(p, CINE, { a: 'listo' }) }      // o que o cliente manda quando termina de carregar o mundo
const sai = p => { s.dispara('PlayerEvents.loggedOut', { player: p }); delete sv.on[p.getUuid()] }
const volta = (p, o) => { sai(p); const q = entra(p.getUuid(), Object.assign({ salvo: p.salvo, jogado: p.jogado, x: p.x, y: p.y, z: p.z }, o)); carregou(q); return q }
const passa = seg => { for (let i = 0; i < seg * 20; i++) { agora.t += 50; sv.tick++; sv.hora++; Object.values(sv.on).forEach(p => { p.age++; p.jogado++; s.dispara('PlayerEvents.tick', { player: p, server: sv }) }); s.dispara('ServerEvents.tick', { server: sv }); sv.agenda.splice(0).forEach(f => f()) } }
const velha = p => p.dedo.filter(d => d.canal == CLASSES && d.a == 'escolher').length       // a tela antiga de classes
const onibus = p => p.dedo.filter(d => d.canal == CINE && d.a == 'abre' && d.c == 'bus').length
const classe = p => s.clsClasse(p)
const dano = p => { let c = false; s.dispara('EntityEvents.hurt', { entity: p, source: { player: null, getType: () => 'mob' }, cancel: () => { c = true } }); return !c }
beforeEach(() => {
  sv = servidor(1000); agora = { t: 1e6 }
  s = carrega(['startup_scripts/classes.js', 'server_scripts/cine.js', 'server_scripts/cine_larkin.js', 'server_scripts/cine_omnibus.js', 'server_scripts/classes.js'], { java, globais: { __r: agora, global: { CINE: { CANAL: CINE, n: 0 } } } })
  s.roda('Date.now = () => __r.t')
})
const escolhe = (p, i, x) => manda(p, CINE, { a: 'elige', i: i, x: x === undefined ? 'critical_eye,lucky' : x })
const certo = p => { assert.equal(velha(p), 0, 'apareceu a tela antiga'); assert.ok(onibus(p) > 0, 'o ônibus não apareceu') }

describe('a classe se escolhe só no ônibus', () => {
  test('REGRESSÃO: PC lento, o mundo leva 40 segundos para carregar e a tela antiga não aparece', () => { const p = entra('a'); passa(40); carregou(p); passa(3); certo(p) })
  test('REGRESSÃO: carrega na hora e a tela antiga não aparece nem um instante antes do ônibus', () => { const p = entra('a'); manda(p, CLASSES, { a: 'pronto' }); assert.equal(velha(p), 0); passa(2); manda(p, CINE, { a: 'listo' }); passa(1); certo(p) })
  test('REGRESSÃO: mundo antigo, já jogava e ainda não tem classe', () => { const p = entra('a', { jogado: 90000 }); carregou(p); passa(60); certo(p) })
  test('REGRESSÃO: passa dois minutos no ônibus, fecha o jogo e volta', () => { let p = entra('a'); carregou(p); passa(120); assert.ok(onibus(p) > 0); p = volta(p); passa(60); certo(p) })
  test('REGRESSÃO: morre antes de escolher; renasce, segue protegido e o ônibus volta', () => {
    const p = entra('a'); carregou(p); passa(2); p.vivo = false; passa(2); const n = onibus(p); p.vivo = true; s.dispara('PlayerEvents.respawned', { player: p, server: sv, getKeepData: () => false }); passa(10)
    certo(p); assert.ok(onibus(p) > n, 'o ônibus não voltou'); assert.equal(dano(p), false)
  })
  test('REGRESSÃO: a classe e os 3 pontos entram juntos no ônibus; depois não abre nenhuma tela', () => {
    const p = entra('a'); carregou(p); passa(2); escolhe(p, 'medic'); assert.equal(classe(p), 'medic'); assert.deepEqual([...s.clsExtras(p)], ['critical_eye', 'lucky']); assert.ok(p.kit.length > 0)
    manda(p, CINE, { a: 'fim', modo: 'vista' }); passa(20); certo(p); assert.equal(onibus(p), 1); assert.equal(dano(p), true)
  })
  const resposta = p => p.dedo.filter(d => d.a == 'elegido').pop(), modo = p => p.dedo.filter(d => d.a == 'tomados' && d.m).pop().m
  test('extras inválidos: não grava nada, diz por quê e deixa pedir de novo; repetir o pedido não dá outro kit', () => {
    const p = entra('a'); carregou(p); passa(2)
    for (const x of ['', 'lucky', 'critical_eye,evasive', 'lucky,lucky,lucky', 'inventado,lucky,camel']) { escolhe(p, 'medic', x); assert.equal(classe(p), '', x); assert.ok(resposta(p).no, x) }
    escolhe(p, 'medic'); assert.equal(resposta(p).i, 'medic'); const n = p.kit.length; p.dedo.length = 0; escolhe(p, 'medic'); assert.equal(resposta(p).i, 'medic', 'a resposta se perdeu: responde outra vez'); escolhe(p, 'miner'); assert.equal(classe(p), 'medic'); assert.equal(p.kit.length, n)
  })
  test('a primeira escolha não passa pelo canal da tela antiga', () => { const p = entra('a'); carregou(p); passa(2); manda(p, CLASSES, { a: 'escolher', modo: 'novo', classe: 'miner', extras: 'critical_eye,lucky' }); assert.equal(classe(p), '') })
  test('sem limite de tempo, e sem dano, fome nem sede enquanto escolhe', () => {
    const p = entra('a'); carregou(p); passa(1); manda(p, CINE, { a: 'abriu' }); const n = onibus(p)
    for (let i = 0; i < 40; i++) { p.comida.e = 3; p.agua.e = 3; p.comida.s = 0; p.comida.n = Math.min(p.comida.n, 17); p.agua.n -= 1; passa(60) }
    assert.equal(p.comida.n, 20); assert.equal(p.comida.s, 5); assert.equal(p.agua.n, 20); assert.equal(p.comida.e + p.agua.e, 0); assert.equal(dano(p), false); assert.equal(onibus(p), n, 'continua o mesmo ônibus')
    escolhe(p, 'medic'); manda(p, CINE, { a: 'fim', modo: 'vista' }); passa(10); p.comida.n = 12; passa(1); assert.equal(p.comida.n, 12, 'depois de escolher a fome volta')
  })
  test('no servidor cada um vê o seu ônibus, e quem já joga não para', () => {
    const v = entra('v', { jogado: 90000 }); carregou(v); passa(1); escolhe(v, 'miner'); manda(v, CINE, { a: 'fim', modo: 'vista' }); passa(10)
    const a = entra('a'), b = entra('b', { chao: false }); passa(8); carregou(a); carregou(b); passa(2); for (const p of [a, b]) { certo(p); assert.equal(modo(p), 'novo') }
    escolhe(a, 'medic'); assert.equal(classe(a), 'medic'); assert.equal(classe(b), ''); v.x += 5; passa(1); assert.equal(v.x, 5); assert.equal(dano(v), true); assert.equal(onibus(v), 1); escolhe(b, 'medic'); assert.equal(classe(b), 'medic')
  })
  test('quem vem de um mundo antigo escolhe e fica onde estava; quem é novo continua novo depois de dez minutos no ônibus', () => {
    for (const lento of [false, true]) { const p = entra('a', { jogado: 90000, x: 300, z: -80 }); if (lento) passa(30); carregou(p); passa(2); assert.equal(modo(p), 'viejo'); escolhe(p, 'medic'); manda(p, CINE, { a: 'baja' }); passa(3); manda(p, CINE, { a: 'fim', modo: 'vista' }); passa(3); assert.deepEqual([p.x, p.z], [300, -80]); assert.ok(!p.dedo.some(d => d.a == 'larkin' || d.a == 'espera')); sai(p) }
    let n = entra('n'); passa(90); carregou(n); passa(600); assert.equal(modo(n), 'novo'); n = volta(n); passa(2); assert.equal(modo(n), 'novo')
  })
  test('caindo, dentro de um carro ou como espectador, sem classe vê o ônibus igual', () => {
    const p = entra('a', { chao: false }); let carro = true; p.isPassenger = () => carro; p.stopRiding = () => { carro = false }; carregou(p); passa(1); certo(p); assert.equal(carro, false); const q = entra('b'); q.isSpectator = () => true; carregou(q); passa(1); certo(q)
  })
  test('a parada de Larkin se prepara ao abrir e ao escolher, só para quem vai descer nela', () => {
    let n = 0; s.roda('global').cinePrepara = () => { n++ }; const p = entra('a'); carregou(p); passa(1); assert.equal(n, 1); escolhe(p, 'medic', 'lucky'); assert.equal(n, 1); escolhe(p, 'medic'); assert.equal(n, 2)
    const v = entra('v', { jogado: 90000 }); carregou(v); passa(1); escolhe(v, 'miner'); assert.equal(classe(v), 'miner'); assert.equal(n, 2)
  })
  test('quem já tem classe não vê o ônibus ao entrar nem ao renascer', () => {
    let p = entra('a'); carregou(p); passa(2); escolhe(p, 'medic'); manda(p, CINE, { a: 'fim', modo: 'vista' }); p = volta(p); passa(30); assert.equal(onibus(p), 0); s.dispara('PlayerEvents.respawned', { player: p, server: sv, getKeepData: () => false }); passa(30); assert.equal(onibus(p), 0); assert.equal(velha(p), 0)
  })
  test('Retraining Manual: usar só abre a passagem; o manual, os pontos e a espera se gastam ao confirmar, e as regras são as de antes', () => {
    const p = entra('a'); carregou(p); passa(2); escolhe(p, 'medic'); manda(p, CINE, { a: 'fim', modo: 'vista' }); passa(10); const M = s.global.CLASSES.MANUAL, pilha = { n: 2, getId: () => M, shrink(q) { this.n -= q } }, kit = p.kit.length
    p.getInventory = () => ({ getContainerSize: () => 1, getItem: () => pilha.n > 0 ? pilha : { getId: () => 'minecraft:air' } }); const usa = () => s.dispara('ItemEvents.rightClicked', { player: p }, M), pede = (c, x) => { p.dedo.length = 0; manda(p, CLASSES, { a: 'escolher', classe: c, extras: x }); return p.dedo.filter(d => d.canal == CLASSES).pop() }
    usa(); assert.equal(velha(p), 1); assert.equal(pilha.n, 2); passa(30); assert.equal(dano(p), true, 'o manual não protege'); assert.equal(pilha.n, 2); assert.equal(classe(p), 'medic'); assert.equal(onibus(p), 1)
    assert.equal(pede('medic', 'lucky,critical_eye').texto, 'Nothing changed.'); assert.equal(pede('miner', 'critical_eye,evasive').a, 'erro'); assert.equal(pede('ninja', '').a, 'erro'); assert.equal(pilha.n, 2)
    assert.equal(pede('miner', 'lucky').a, 'feito'); assert.equal(pilha.n, 1); assert.equal(classe(p), 'miner'); assert.equal(p.kit.length, kit); usa(); assert.equal(velha(p), 0, 'ainda não passaram 3 dias'); assert.equal(pede('medic', '').a, 'erro'); assert.equal(pilha.n, 1)
    sv.hora += 72000; p.dedo.length = 0; usa(); assert.equal(velha(p), 1)
  })
  test('a tela fecha, dá erro ou o servidor não recebe o aviso: o ônibus volta sempre', () => {
    const p = entra('a'); passa(12); assert.ok(onibus(p) >= 1, 'o cliente nunca avisou'); for (const m of ['corta', 'error', 'tarde', 'limite']) { const n = onibus(p); manda(p, CINE, { a: 'fim', modo: m }); passa(3); assert.ok(onibus(p) > n, m) } assert.equal(velha(p), 0)
  })
})
test('REGRESSÃO: ninguém pede uma estatística com o nome em texto (dá erro no KubeJS e travava as suítes do servidor)', () => {
  const fs = require('fs'), path = require('path'), R = path.join(__dirname, '../..'), f = ['pack/kubejs/server_scripts', 'pack/kubejs/startup_scripts', 'testes/integracao/kubejs/server_scripts'].flatMap(d => fs.readdirSync(path.join(R, d)).filter(n => n.endsWith('.js')).map(n => d + '/' + n))
  assert.ok(f.length > 100); assert.deepEqual(f.filter(n => /\.stats\.(get|set|add)\(\s*['"`]/.test(fs.readFileSync(path.join(R, n), 'utf8'))), [])
})
