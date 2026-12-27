// Avisos de conquista fora do caminho e nome do botão do Create.   node --test testes/unit/avisos.test.js
const { test } = require('node:test'), assert = require('node:assert/strict'), fs = require('fs'), path = require('path'), vm = require('vm')
const K = path.join(__dirname, '../../pack/kubejs'), le = f => fs.readFileSync(path.join(K, f), 'utf8')
const VAN = 'net.minecraft.client.gui.components.toasts.'

function jogo(gs = 3) {
  const ouve = {}, erros = [], q = { hora: 1e6, desenhos: [], sons: 0 }
  const mc = { player: { hurtTime: 0 }, screen: null, options: { hideGui: false, renderDebug: false }, getSoundManager: () => 0, getToasts: () => 0 }
  const classes = { 'net.minecraft.client.Minecraft': { getInstance: () => mc }, [VAN + 'Toast$Visibility']: { SHOW: { playSound: () => q.sons++ } }, 'net.minecraft.client.gui.components.Tooltip': { create: c => c }, 'net.minecraft.network.chat.Component': { translatable: k => k } }
  const c = vm.createContext({ Math, String, Number, Boolean, Date: { now: () => q.hora }, console: { error: e => erros.push(e), warn: e => erros.push(e) }, global: { CINE: { activa: false } }, Java: { loadClass: n => { assert.ok(classes[n], n); return classes[n] } },
    Platform: { isClientEnvironment: () => true, isLoaded: () => true }, ForgeEvents: { onEvent: (n, f) => { ouve[n.split('.').pop()] = f } } })
  vm.runInContext(le('startup_scripts/avisos.js'), c)
  let pos = [0, 0], esc = 1
  const g = { pose: () => ({ pushPose() { pos = [0, 0]; esc = 1 }, popPose() {}, translate: (x, y) => { pos = [x, y] }, scale: k => { esc = k } }) }
  q.aviso = (nome, classe = VAN + 'AdvancementToast') => {
    const a = { getClass: () => ({ getName: () => classe }), width: () => 160, render: (h, t, ms) => { q.desenhos.push({ nome, x: pos[0], y: pos[1], k: esc, ms }); return ms >= 5000 ? 'HIDE' : 'SHOW' } }
    let fora = false; ouve.ToastAddEvent({ getToast: () => a, setCanceled: v => { fora = v } }); return fora
  }
  q.anda = ms => { q.desenhos = []; for (; ms > 0; ms -= 50) { q.hora += 50; ouve.RenderGuiEvent$Post({ getGuiGraphics: () => g, getWindow: () => ({ getGuiScale: () => gs }) }) } return [...new Set(q.desenhos.map(d => d.nome))] }
  q.bate = () => ouve.AttackEntityEvent({ getEntity: () => ({ getLevel: () => ({ isClientSide: () => true }) }) })
  q.atira = p => ouve.GunFireEvent({ getShooter: () => p || mc.player })
  return Object.assign(q, { mc, c, ouve, erros })
}

test('um por vez, à esquerda, menor, e nunca do lado dos efeitos', () => {
  const j = jogo()
  assert.ok(j.aviso('a') && j.aviso('b') && j.aviso('q', 'dev.ftb.mods.ftbquests.client.gui.ToastQuestObject'))
  assert.deepEqual(j.anda(4000), ['a'])
  assert.ok(j.desenhos.every(d => d.x <= 0 && d.y === 16 && Math.abs(d.k - 2 / 3) < 1e-9)); assert.equal(j.desenhos.at(-1).x, -0)
  j.anda(1100); assert.deepEqual(j.anda(3000), ['b']); j.anda(2200); assert.deepEqual(j.anda(3000), ['q'])
  assert.equal(j.sons, 3); j.anda(3000); assert.deepEqual(j.anda(500), []); assert.deepEqual(j.erros, [])
  const p = jogo(2); p.aviso('a'); p.anda(500); assert.equal(p.desenhos[0].k, 1, 'com a interface em 2 a letra não encolhe')
})
test('avisos do sistema ficam com o jogo; o de receita some, porque o pack não tem livro de receitas', () => {
  const j = jogo()
  assert.equal(j.aviso('s', VAN + 'SystemToast'), false)
  assert.equal(j.aviso('r', VAN + 'RecipeToast'), true); assert.deepEqual(j.anda(500), [])
  j.mc.player = null; assert.equal(j.aviso('menu'), false)
})
test('nenhum aviso durante uma cena, e o que chegou aparece depois', () => {
  for (const k of ['activa', 'tapa', 'tono']) {
    const j = jogo(); j.c.global.CINE[k] = true; j.aviso('a'); assert.deepEqual(j.anda(20000), [], k)
    j.c.global.CINE[k] = false; assert.deepEqual(j.anda(1000), ['a'], k)
  }
})
test('nenhum aviso no primeiro minuto de uma luta: golpe dado, tiro ou dano', () => {
  const comecos = { golpe: j => j.bate(), tiro: j => j.atira(), dano: j => { j.mc.player.hurtTime = 10; j.anda(50); j.mc.player.hurtTime = 0 } }
  for (const [n, f] of Object.entries(comecos)) {
    const j = jogo(); j.anda(100); f(j); j.aviso('a'); assert.deepEqual(j.anda(59000), [], n); assert.deepEqual(j.anda(2000), ['a'], n)
  }
  const j = jogo(); j.anda(100); j.atira({}); j.aviso('a'); assert.deepEqual(j.anda(100), ['a'], 'tiro de outro jogador não conta')
})
test('luta que passa de um minuto não segura mais; depois de uma pausa, a seguinte segura outra vez', () => {
  const j = jogo(); j.anda(100); for (let i = 0; i < 13; i++) { j.bate(); j.anda(5000) }
  j.aviso('a'); assert.deepEqual(j.anda(1000), ['a']); j.anda(20000); j.bate(); j.aviso('b'); assert.deepEqual(j.anda(30000), [])
})
test('de luta em luta, o aviso não espera para sempre nem pisca', () => {
  const j = jogo(); j.anda(100); j.aviso('x'); j.anda(6000); j.bate(); j.aviso('a'); j.aviso('b'); let visto = 0
  for (let i = 0; i < 12; i++) { j.bate(); if (j.anda(30000).includes('a')) visto++ }
  assert.equal(visto, 1); assert.deepEqual(j.erros, [])
})
test('interrompido no começo volta inteiro; tela aberta para o tempo; sair do mundo limpa a fila', () => {
  const j = jogo(); j.aviso('a'); j.anda(1000); j.c.global.CINE.activa = true; assert.deepEqual(j.anda(3000), []); j.c.global.CINE.activa = false
  j.anda(100); assert.ok(j.desenhos[0].ms < 100); j.anda(1000); const ms = j.desenhos.at(-1).ms
  j.mc.screen = {}; assert.deepEqual(j.anda(20000), []); j.mc.screen = null; j.anda(50); assert.ok(j.desenhos[0].ms - ms <= 100)
  j.aviso('b'); j.ouve.ClientPlayerNetworkEvent$LoggingOut({}); assert.deepEqual(j.anda(9000), [])
})
test('se algo quebra, os avisos voltam ao lugar do jogo e só há um erro', () => {
  const j = jogo(); j.mc.getToasts = () => { throw new Error('x') }; j.aviso('a'); j.anda(500); assert.equal(j.erros.length, 1); assert.equal(j.aviso('b'), false)
})
test('o botão do Create no menu ganha texto, nos três idiomas, esteja ele antes ou depois no mesmo evento', () => {
  const j = jogo(), nome = n => ({ getClass: () => ({ getName: () => n }) }), L = []
  const b = Object.assign(nome('com.simibubi.create.infrastructure.gui.OpenCreateMenuButton'), { setTooltip: t => { b.t = t } }), outro = nome('net.minecraft.client.gui.components.Button')
  const t = Object.assign(nome('net.minecraft.client.gui.screens.TitleScreen'), { children: () => L })
  j.ouve.ScreenEvent$Init$Post({ getScreen: () => t }); L.push(outro, b); j.ouve.ScreenEvent$Render$Pre({ getScreen: () => t })
  assert.equal(b.t, 'menu.apocalypse.create'); assert.deepEqual(j.erros, [])
  for (const l of ['en_us', 'es_es', 'pt_br']) assert.match(JSON.parse(le(`assets/apocalypse_mochila/lang/${l}.json`))[b.t], /^Create: .+\n.+/)
})
