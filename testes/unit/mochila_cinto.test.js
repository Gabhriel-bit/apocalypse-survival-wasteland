// Mochila no inventário, cinto de aparelhos e lista de efeitos, num jogo de mentira que anota cada desenho.   node --test testes/unit/mochila_cinto.test.js
const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path'), vm = require('vm')
const R = path.join(__dirname, '../..'), K = path.join(R, 'pack/kubejs'), TELAS = path.join(R, 'pack/resourcepacks/Apocalypse Survival - Interface/assets'), le = f => fs.readFileSync(f, 'utf8'), S = K + '/startup_scripts/'
const JS = [S + 'cinturon_tabela.js', S + 'cinturon.js', S + 'mochila_apoc.js'], igual = (a, b) => assert.deepEqual(JSON.parse(JSON.stringify(a)), b)
const PURAS = '{cinRadio,cinPonteiros,cinAmeaca,cinAvisos,cinEscala,cinFracao,cinPassos,cinDireita,cinLados,CIN_ITENS,mocTipo,mocClasse,mocAvisos,mocFrase,mocLugar,mocMostra,MOC_AVISOS}'
const INV = 'net.minecraft.client.gui.screens.inventory.InventoryScreen'

// como no jogo: `global` é um mapa Java, e ler uma chave com null derruba o cliente
function mundo(o = {}) {
  const ops = [], ev = {}, erros = []; let prof = false, grava = true, z = [[0, 0, 0]]
  const T = t => ({ getString: () => t }), larg = t => String(t.getString ? t.getString() : t).length * 6
  const anota = (n, ...a) => { ops.push({ n, a, prof, grava, z: z[z.length - 1].slice() }); if (o.quebra && o.quebra(n, a)) throw new Error('quebrou') }
  const g = { blit: (...a) => anota('blit', ...a), fill: (...a) => anota('fill', ...a), renderOutline: (...a) => anota('borda', ...a), drawWordWrap: (f, t, x, y, w, c) => anota('texto', t.getString(), x, y, c),
    pose: () => ({ pushPose: () => z.push(z[z.length - 1].slice()), popPose: () => z.pop(), translate: (x, y, k) => { z[z.length - 1][0] += x; z[z.length - 1][1] += y; z[z.length - 1][2] += k }, scale() {} }) }
  const RS = { enableBlend() {}, defaultBlendFunc() {}, setShaderColor() {}, enableDepthTest: () => { prof = true }, depthMask: v => { grava = v } }
  const efeito = e => ({ getDescriptionId: () => e[0], getAmplifier: () => e[2] || 0, getEffect: () => ({ getDisplayName: () => T(e[1]), isBeneficial: () => e[3] !== false }) })
  const itera = l => { let i = 0; return { hasNext: () => i < l.length, next: () => l[i++] } }
  const pl = { experienceLevel: o.nivel || 0, getHealth: () => 20, isCreative: () => !!o.criativo, isSpectator: () => false, getActiveEffects: () => ({ iterator: () => itera((o.efeitos || []).map(efeito)) }), getAirSupply: () => 300, getMaxAirSupply: () => 300, getYaw: () => 0 }
  const mc = { player: pl, level: { getDayTime: () => o.hora || 0 }, screen: null, options: { hideGui: false }, font: { width: larg }, getMobEffectTextures: () => ({ get: () => 'icone' }) }
  function RL(a, b) { this.toString = () => a + ':' + b }
  function Ef() {}
  const cls = { 'net.minecraft.client.Minecraft': { getInstance: () => mc }, 'net.minecraft.resources.ResourceLocation': RL, 'com.mojang.blaze3d.systems.RenderSystem': RS, 'net.minecraft.network.chat.Component': { translatable: (k, ...a) => T(k == 'enchantment.level.2' ? 'II' : [k, ...a].join(' ')), literal: T },
    'net.minecraft.client.gui.screens.inventory.EffectRenderingInventoryScreen': Ef, 'net.minecraft.world.effect.MobEffectUtil': { formatDuration: () => T('01:02') },
    'top.theillusivec4.curios.api.CuriosApi': { getCuriosInventory: () => ({ resolve: () => ({ isPresent: () => true, get: () => ({ getStacksHandler: k => { const l = (o.leva || {})[k]; return { isPresent: () => !!l, get: () => ({ getStacks: () => ({ getSlots: () => l.length, getStackInSlot: i => ({ id: l[i], nbt: null, isEmpty: () => !l[i] }) }) }) } } }) }) }) } }
  const on = (n, f) => { (ev[n.split('.').pop()] = ev[n.split('.').pop()] || []).push(f) }
  const c = vm.createContext({ console: { error: m => erros.push(String(m)), warn() {}, info() {} }, Date, Math, Object, Platform: { isClientEnvironment: () => true }, StartupEvents: { registry() {} }, ForgeEvents: { onEvent: on }, ForgeModEvents: { onEvent: on },
    Java: { loadClass: k => { if (!cls[k]) throw new Error('sem ' + k); return cls[k] } }, Client: { player: { sendData() {} } } })
  c.global = new Proxy({}, { get(q, k) { if (typeof k == 'string' && k in q && q[k] === null) throw new Error('global.' + k + ' é null'); return q[k] } })
  for (const f of JS) vm.runInContext(le(f), c, { filename: f })
  if (o.horda !== undefined) c.global.HORDA_DIAS = o.horda      // o que o servidor manda pelo canal apoc_horda
  const tela = (nome, w = 640, h = 360, jan = 176, efeitos = true) => { const s = efeitos ? new Ef() : {}; return Object.assign(s, { width: w, getClass: () => ({ getName: () => nome }), getGuiLeft: () => (w - jan) / 2, getGuiTop: () => (h - 166) / 2, getXSize: () => jan, getSlotUnderMouse: () => o.lugar || null }) }
  const dispara = (n, e) => { e.canceled = false; e.setCanceled = v => { e.canceled = v }; (ev[n] || []).forEach(f => f(e)); return e }
  const abre = (s, mx = 0, my = 0) => { const e = { getScreen: () => s, getContainerScreen: () => s, getGuiGraphics: () => g, getMouseX: () => mx, getMouseY: () => my }; ops.length = 0; prof = false
    dispara('ScreenEvent$BackgroundRendered', { ...e }); ops.push({ n: 'janela' }); dispara('ContainerScreenEvent$Render$Background', { ...e }); prof = false; dispara('ContainerScreenEvent$Render$Foreground', { ...e }); return ops.slice() }
  const passa = n => { for (let i = 0; i < n; i++) dispara('TickEvent$ClientTickEvent', { phase: 'END' }) }
  const jan = { getGuiScaledWidth: () => 640, getGuiScaledHeight: () => 360 }
  const hud = id => { ops.length = 0; return dispara('RenderGuiOverlayEvent$Pre', { getOverlay: () => ({ id: () => id }), getWindow: () => jan, getGuiGraphics: () => g }) }
  const notas = () => { ops.length = 0; dispara('RenderGuiEvent$Post', { getWindow: () => jan, getGuiGraphics: () => g }); return ops.slice() }
  return { c, ops, erros, gravaZ: () => grava, abre, tela, dispara, passa, hud, notas, v: t => vm.runInContext(t, c), F: vm.runInContext('(' + PURAS + ')', c) }
}
const F = mundo().F, blits = (l, t) => l.filter(q => q.n == 'blit' && String(q.a[0]).includes(t)), XAERO = ['no_minimap', 'no_entity_radar', 'no_cave_maps', 'no_waypoints'].map(n => ['effect.xaerominimap.' + n, n]).concat([['effect.xaeroworldmap.no_world_map', 'no_world_map']])

test('a mochila vai antes da janela e o miolo depois, com teste de profundidade para o boneco ficar na frente', () => {
  for (const n of [INV, 'top.theillusivec4.curios.client.gui.CuriosScreen', 'top.theillusivec4.curios.client.gui.CuriosScreenV2']) {
    const m = mundo({ leva: { back: ['sophisticatedbackpacks:iron_backpack'] } }); m.passa(1)
    const l = m.abre(m.tela(n)), j = l.findIndex(q => q.n == 'janela'), b = blits(l, 'mochila/inv_militar')
    assert.equal(b.length, 2); assert.ok(l.indexOf(b[0]) < j && l.indexOf(b[1]) > j)
    igual(b[0].a.slice(1), [232 - 62, 97 - 57, 0, 0, 342, 342, 342, 342]); igual(b[1].a.slice(1), [232, 97, 62, 57, 176, 166, 342, 342]); assert.ok(b[1].prof && !b[0].prof); assert.deepEqual(m.erros, [])
  }
})
// Como o jogo: cada blit com o teste ligado grava o z dele na área; o botão (AbstractWidget liga o teste) vai em z = 0 e só passa se nada estiver na frente
function tampado(l, x, y, w, h) {
  let fundo = 0
  for (const q of l) if (q.n == 'blit' && q.prof && q.grava) { const n = q.a.length, a = q.a[1] + q.z[0], b = q.a[2] + q.z[1], [c, d] = n == 11 ? q.a.slice(3, 5) : q.a.slice(5, 7); if (a < x + w && a + c > x && b < y + h && b + d > y) fundo = Math.max(fundo, q.z[2]) }
  return fundo > 0
}
test('nada do que a mochila desenha tampa os botões do inventário: três mochilas, limpas e sujas, e nas telas do Curios', () => {
  // x e y dentro da janela: estatísticas e livro de receitas, os dois com o livro à vista, classe e atributos, Curios
  const BOTOES = [[104, 61, 20, 18], [126, 61, 20, 18], [148, 61, 20, 18], [26, 8, 14, 14]]
  for (const n of [INV, 'top.theillusivec4.curios.client.gui.CuriosScreen', 'top.theillusivec4.curios.client.gui.CuriosScreenV2'])
    for (const back of [[], ['sophisticatedbackpacks:backpack'], ['sophisticatedbackpacks:iron_backpack']]) for (const suja of [false, true]) {
      const m = mundo({ leva: { back } }); m.passa(1)
      if (suja) m.c.global.suciedadDibuja = (g, x, y, w, h) => g.blit('sujeira', x, y, w, h, 0, 0, 640, 400, 640, 400)
      const s = m.tela(n), l = m.abre(s)
      assert.equal(blits(l, 'sujeira').length, suja ? 1 : 0)
      for (const [x, y, w, h] of BOTOES) assert.ok(!tampado(l, s.getGuiLeft() + x, s.getGuiTop() + y, w, h), [n, back, suja, x].join(' '))
      assert.ok(m.gravaZ(), 'a gravação de profundidade volta para o resto do jogo'); assert.deepEqual(m.erros, [])
    }
})
test('se o desenho do miolo falha, a profundidade também volta', () => {
  const m = mundo({ quebra: (n, a) => n == 'blit' && a.length == 9 && a[3] == 62 }); m.passa(1); m.abre(m.tela(INV))
  assert.ok(m.gravaZ()); assert.equal(m.c.global.MOCHILA, false)
})
test('baú, móvel revistado e mochila aberta só ganham o contorno do lugar; outras telas não mudam', () => {
  const o = { lugar: { x: 8, y: 18 } }
  for (const [n, k] of [['net.minecraft.client.gui.screens.inventory.ContainerScreen', 2], ['net.p3pp3rf1y.sophisticatedbackpacks.client.gui.BackpackScreen', 2], [INV, 2], ['net.minecraft.client.gui.screens.inventory.FurnaceScreen', 0]]) {
    const m = mundo(o), l = m.abre(m.tela(n, 640, 360, 176, false)); assert.equal(l.filter(q => q.n == 'borda').length, k, n); assert.equal(blits(l, 'inv_').length, n == INV ? 2 : 0)
  }
})
test('os efeitos que apagam o mapa não aparecem na lista, e os outros saem fora da mochila', () => {
  const m = mundo({ efeitos: [...XAERO, ['effect.legendarysurvivaloverhaul.temperature_immunity', 'Temperature Immunity'], ['effect.minecraft.poison', 'Poison', 1, false]] }), l = m.abre(m.tela(INV))
  const t = l.filter(q => q.n == 'texto').map(q => q.a[0]); assert.deepEqual(t, ['Temperature Immunity', '01:02', 'Poison II', '01:02'])
  for (const q of l.filter(q => q.n == 'fill' || q.n == 'texto')) assert.ok(q.a[q.n == 'fill' ? 0 : 1] >= 222, JSON.stringify(q))
  assert.ok(m.dispara('ScreenEvent$RenderInventoryMobEffects', {}).canceled); m.c.global.MOCHILA = false; assert.ok(!m.dispara('ScreenEvent$RenderInventoryMobEffects', {}).canceled)
  const so = mundo({ efeitos: XAERO }); assert.equal(so.abre(so.tela(INV)).filter(q => q.n == 'fill' || q.n == 'texto').length, 0)
  assert.ok(F.mocMostra('effect.minecraft.speed')); assert.ok(!F.mocMostra('effect.xaeroworldmap.no_world_map'))
})
test('com pouco espaço ficam só os ícones, e o nome aparece com o mouse em cima; sem espaço, nada', () => {
  igual(F.mocLugar(640, 232, 176, 120, 2, true, false), { x: 222, w: 120, p: 26 }); assert.equal(F.mocLugar(480, 152, 176, 120, 2, true, false).w, 0); assert.equal(F.mocLugar(427, 125, 176, 120, 1, true, false).w, 0); assert.equal(F.mocLugar(320, 72, 176, 120, 1, true, false).w, -1)
  igual(F.mocLugar(640, 222, 195, 120, 7, false, false), { x: 197, w: 120, p: 20 }); assert.equal(F.mocLugar(640, 232, 176, 120, 1, true, true).w, 0)
  const m = mundo({ efeitos: [['effect.minecraft.speed', 'Speed']] }), s = m.tela(INV, 440); assert.equal(m.abre(s).filter(q => q.n == 'texto').length, 0); assert.deepEqual(m.abre(s, 132 + 230, 97 + 10).filter(q => q.n == 'texto').map(q => q.a[0]), ['Speed', '01:02'])
})
test('uma falha desliga a mochila, avisa uma vez e devolve as barras e a lista do jogo', () => {
  const m = mundo({ quebra: (n, a) => n == 'blit' && String(a[0]).includes('inv_') }); m.passa(1); m.abre(m.tela(INV)); m.abre(m.tela(INV)); assert.equal(m.erros.length, 1); assert.equal(m.c.global.MOCHILA, false); assert.ok(!m.hud('minecraft:armor_level').canceled)
})
test('no HUD saem armadura, ar e experiência, não o que é do coração; o nível passa para o inventário', () => {
  const m = mundo({ nivel: 12 }); m.passa(1); for (const n of ['armor_level', 'air_level', 'experience_bar']) assert.ok(m.hud('minecraft:' + n).canceled, n)
  for (const n of ['player_health', 'food_level', 'hotbar']) assert.ok(!m.hud('minecraft:' + n).canceled, n)
  m.hud('minecraft:hotbar'); igual(blits(m.ops, 'mochila/hud')[0].a.slice(1), [228, 332, 0, 0, 252, 34, 384, 64]); assert.ok(m.abre(m.tela(INV)).some(q => q.n == 'texto' && q.a[0] == 'hud.apocalypse.level 12'))
})
test('o perigo se avisa mesmo sem aparelho, e o mais grave leva borda clara', () => {
  const cu = { horda: 4, hora: 1000, temp: 'NORMAL', ferida: 0, ar: 1 }, a = o => F.mocAvisos({ ...cu, ...o })
  igual(a({}), {}); igual(a({ horda: 1 }), { horda: 1 }); igual(a({ horda: 0 }), { horda: 2 }); igual(a({ horda: 0, hora: 20000 }), { horda: 3 }); igual(a({ horda: -1 }), {}); igual(a({ temp: 'FROSTBITE' }), { frio: 3 }); igual(a({ ferida: 2 }), { herida: 3 }); igual(a({ ar: .1 }), { aire: 3 })
  for (const [h, n] of [[24000 * 7 + 1000, 0], [24000 * 7 + 18000, 1]]) { const m = mundo({ hora: h, horda: 0 }); m.passa(1); assert.equal(m.notas().filter(q => q.n == 'borda' && q.a[4] == (0xFFF6E8CE | 0)).length, n) }
})
test('a horda que passa para a noite seguinte volta a dizer o texto', () => {
  const o = { hora: 20000, horda: 0 }, m = mundo(o); m.passa(1); const antes = m.v('MOC.desde.horda'); m.v('MOC.desde.horda = 1'); m.passa(5); assert.equal(m.v('MOC.desde.horda'), 1, 'o mesmo nível não repete')
  o.hora = 1000; m.passa(5); assert.ok(m.v('MOC.desde.horda') >= antes); assert.equal(m.v('MOC.nivel.horda'), 2)
})
test('a mochila sai do que há nas costas', () => {
  assert.equal(F.mocTipo(''), 'bolsa'); for (const t of ['backpack', 'copper_backpack']) assert.equal(F.mocTipo('sophisticatedbackpacks:' + t), 'escolar'); for (const t of ['iron', 'gold', 'diamond', 'netherite']) assert.equal(F.mocTipo('sophisticatedbackpacks:' + t + '_backpack'), 'militar')
})
test('rádio, relógio, ameaça e avisos dos aparelhos', () => {
  igual([0, 4, -1].map(h => F.cinRadio(8, h).b), ['TONIGHT', 'HORDE-4', '']); igual([0, 1, -1].map(h => F.cinRadio(8, h).hoje), [true, false, false]); igual(F.cinPonteiros(0), { h: 180, m: 0 }); igual(F.cinPonteiros(6000), { h: 0, m: 0 })
  assert.equal(F.cinAmeaca(['§eDay 3', '§dTier 4 Summit']), 4); assert.equal(F.cinAmeaca([]), 1)
  const cal = { dia: 3, horda: 4, hora: 1000, ruido: .1, luz: .2, rad: 0, temp: 0, estado: 'HIDDEN' }, a = o => F.cinAvisos({ ...cal, ...o }); igual(a({}), {}); igual(a({ horda: 0, hora: 12000 }), { radio: 3 }); igual(a({ horda: 1 }), { radio: 1 }); igual(a({ horda: -1 }), {}); igual(a({ estado: 'EXPOSED' }), { detector: 2 }); igual(a({ rad: .8 }), { geiger: 3 })
})
test('nenhum aparelho cai sobre os efeitos nem se perde, em cinco larguras de tela', () => {
  for (const W of [427, 480, 640, 853, 960]) for (const p of [0, 120, 160]) { const x = Math.floor((W - 176) / 2), d = F.cinDireita(W, x, p), r = F.cinLados(['a', 'b', 'c'], d); assert.equal(r[0].length + r[1].length, 3); const e = F.mocLugar(W, x, 176, p, 1, true, false); if (p && d) assert.ok(W - d >= x + e.x + (e.w || 26), [W, p, d, e.w].join()) }
})
test('o ponteiro é contínuo e chega à ponta', () => { for (let a = 0; a < 360; a += 7) { const p = F.cinPassos(20, 20, a, 0, 12); for (let i = 1; i < p.length; i++) { const d = Math.max(Math.abs(p[i][0] - p[i - 1][0]), Math.abs(p[i][1] - p[i - 1][1])); assert.equal(d, 1) } } })
test('do painel de dias só se apaga o que existe', () => {
  let tick, tem = new Set(['apoc_dia', 'apoc_hud']), pedidos = []
  const P = { getObject: k => tem.has(k) ? {} : null, paint: t => { pedidos.push(Object.keys(t)); for (const k in t) { assert.ok(tem.has(k), k); tem.delete(k) } } }
  vm.runInNewContext(le(K + '/client_scripts/cinturon_cliente.js'), { global: { CINTURON: true }, console, Java: { loadClass: () => ({ INSTANCE: P }) }, NBT: { toTagCompound: x => x }, NetworkEvents: { dataReceived() {} }, ClientEvents: { tick: f => { tick = f } } })
  for (let i = 0; i < 100; i++) tick(); assert.deepEqual(pedidos, [['apoc_dia', 'apoc_hud']])
})
test('um amuleto só, contando o cinto; cada objeto do cinto tem receita ou já existe', () => {
  assert.match(le(S + 'amuleto_alerta.js'), /AM_SLOTS = \['charm', 'curio', 'tool_belt'\]/)
  const s = le(K + '/server_scripts/cinturon_servidor.js'); assert.match(s, /amuletoAlertaEquipado\(pl\)\) return/); for (const n of ['flashlight', 'work_belt', 'military_belt']) assert.ok(s.includes("shaped('kubejs:" + n))
  assert.ok(!/field_radio|multitool|gps_receiver/.test(JS.map(le).join() + s))
})
test('desenhos, modelos, etiquetas e textos nos três idiomas', () => {
  const png = f => { const b = fs.readFileSync(f); return [b.readUInt32BE(16), b.readUInt32BE(20)] }, G = K + '/assets/kubejs/', T = mundo().c.global.CINTURON_TABELA
  assert.deepEqual(png(G + 'textures/gui/cinturon/hoja.png'), [512, 256]); assert.deepEqual(png(G + 'textures/gui/mochila/hud.png'), [384, 64]); for (const n of ['bolsa', 'escolar', 'militar']) assert.deepEqual(png(G + `textures/gui/mochila/inv_${n}.png`), [342, 342])
  const tag = JSON.parse(le(K + '/data/curios/tags/items/tool_belt.json')).values.map(v => v.id || v)
  for (const [id, n] of Object.entries(F.CIN_ITENS)) { const [x, y, w, h] = T[n].s; assert.ok(x + w <= 512 && y + h <= 256, n); assert.ok(tag.includes(id), id); assert.ok(fs.existsSync(G + `textures/item/cinturon/${n}.png`), n); for (const e of JSON.parse(le(G + `models/item/cinturon/${n}.json`)).elements) for (const v of [...e.from, ...e.to]) assert.ok(v >= -16 && v <= 32, n) }
  const L = ['en_us', 'es_es', 'pt_br'].map(l => JSON.parse(le(K + `/assets/apocalypse_mochila/lang/${l}.json`)))
  for (const n of F.MOC_AVISOS) for (const v of [1, 2, 3]) for (const k of F.mocFrase(n, v)) for (const l of L) assert.ok(l['hud.apocalypse.' + k], k)
  for (const k of [...JS, K + '/server_scripts/cinturon_servidor.js'].map(le).join().matchAll(/'((?:hud|key)\.[\w.]+\w)'/g)) for (const l of L) assert.ok(l[k[1]], k[1])
})
test('as folhas de lona têm o mesmo tamanho lógico, e o inventário do jogo fica como estava', () => {
  for (const f of ['minecraft/textures/gui/widgets', 'minecraft/textures/gui/slider', 'minecraft/textures/gui/container/generic_54', 'curios/textures/gui/inventory', 'curios/textures/gui/inventory_revamp', ...['gui_controls', 'slots_background', 'storage_background_9', 'storage_background_12'].map(n => 'sophisticatedcore/textures/gui/' + n)]) { const b = fs.readFileSync(path.join(TELAS, f + '.png')); assert.equal(b.readUInt32BE(16), 256, f); assert.equal(b.readUInt32BE(20), 256, f) }
  assert.equal(fs.readFileSync(path.join(TELAS, 'minecraft/textures/gui/container/inventory.png')).readUInt32BE(16), 512)
})
module.exports = { mundo, INV, XAERO }
