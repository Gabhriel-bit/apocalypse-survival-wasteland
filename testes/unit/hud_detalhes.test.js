// Desgaste dos itens e etiqueta do Jade, com um jogo de mentira.   node --test testes/unit/hud_detalhes.test.js
const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path'), vm = require('vm')
const ARQ = path.join(__dirname, '../../pack/kubejs/startup_scripts/hud_detalhes.js')

function item(max, dano, barra) {
  return { isEmpty: () => max === 0 && !barra, isDamageableItem: () => max > 0, isBarVisible: () => dano > 0 || !!barra, getDamageValue: () => dano, getMaxDamage: () => max }
}
function jogo(guardado, jadeQuebra, dono) {
  const j = { barras: [], jade: [], erros: [], avisos: [], ev: {}, itens: [], arquivo: guardado, espectador: false, agora: 1000 }
  const g = { fill: (t, x0, y0, x1, y1, cor) => j.barras.push({ x0, y0, x1, y1, cor }) }
  const nota = n => (a, b) => { if (jadeQuebra) throw 'mudou'; j.jade.push([n, b === undefined ? a : b]) }
  const classes = {
    'net.minecraft.client.Minecraft': { getInstance: () => ({ player: { isSpectator: () => j.espectador, getInventory: () => ({ getItem: i => j.itens[i] || item(0, 0) }) } }) },
    'net.minecraft.client.renderer.RenderType': { guiOverlay: () => 'por cima' }, 'net.minecraft.resources.ResourceLocation': function (a, b) { this.id = a + ':' + b },
    'snownee.jade.Jade': { CONFIG: { get: () => ({ getGeneral: () => ({ setItemModNameTooltip: nota('dica') }) }), save: () => {} } }, 'snownee.jade.impl.config.PluginConfig': { INSTANCE: { set: nota('plugin'), save: () => {} } },
    'snownee.jade.api.Identifiers': { UNIVERSAL_ITEM_STORAGE: 'jade:item_storage' },
    'snownee.jade.impl.WailaClientRegistration': { INSTANCE: { addTooltipCollectedCallback: (n, f) => { if (jadeQuebra) throw 'mudou'; j.bauNovo = f }, tooltipCollectedCallback: { sort: () => { j.bau = (j.bau || []).concat(j.bauNovo) } },
      addRayTraceCallback: (n, f) => { j.miraNova = f }, rayTraceCallback: { sort: () => { j.mira = (j.mira || []).concat(j.miraNova) } },
      blockAccessor: () => { const o = {}, b = { blockState: e => { o.estado = e; return b }, hit: h => { o.onde = h; return b }, build: () => o }; return b } } },
    'com.raiiiden.doomsday_decoration.block.CollisionHelpers': { pickOwner: (l, p, q) => { if (dono == 'quebra') throw 'mudou'; return q == 'ana' && dono ? dono : null } }
  }
  const c = vm.createContext({
    global: {}, console: { error: m => j.erros.push(m), warn: m => j.avisos.push(m) }, Date: { now: () => j.agora }, Platform: { isClientEnvironment: () => true, isLoaded: () => true },
    Java: { loadClass: n => { if (!classes[n]) throw 'classe ' + n; return classes[n] } }, JsonIO: { read: () => j.arquivo, write: (f, d) => { j.arquivo = d } }, ForgeEvents: { onEvent: (n, f) => { j.ev[n.split('.').pop()] = f } }
  })
  vm.runInContext(fs.readFileSync(ARQ, 'utf8'), c)
  j.global = c.global
  j.quadro = (id = 'minecraft:hotbar') => { j.barras = []; j.ev.RenderGuiOverlayEvent$Post({ getOverlay: () => ({ id: () => id }), getWindow: () => ({ getGuiScaledWidth: () => 640, getGuiScaledHeight: () => 360 }), getGuiGraphics: () => g }) }
  j.tela = (id, espacos) => { j.barras = []; j.ev.ContainerScreenEvent$Render$Foreground({ getGuiGraphics: () => g, getContainerScreen: () => ({ getMenu: () => ({ containerId: id, slots: { size: () => espacos.length, get: i => ({ x: 8 + 18 * i, y: 84, isActive: () => espacos[i].ativo !== false, getItem: () => espacos[i] }) } }) }) }) }
  return j
}

test('a barra diz o desgaste pelo comprimento e pela cor', () => {
  const j = jogo()
  j.itens = [item(100, 0), item(100, 30), item(100, 60), item(100, 90), item(100, 100)]
  j.quadro()
  const cheias = j.barras.filter((b, i) => i % 2)
  assert.deepStrictEqual(cheias.map(b => b.x1 - b.x0), [9, 5, 1, 1])      // item novo não tem barra; o quase quebrado ainda mostra um pixel
  assert.strictEqual(new Set(cheias.map(b => b.cor)).size, 3)
  assert.strictEqual(cheias[0].x0, 320 - 88 + 20 + 2)
  assert.deepStrictEqual(j.erros, [])
})

test('barra de energia continua sendo a do mod', () => {
  const j = jogo()
  j.itens = [item(0, 0, true)]
  j.quadro()
  assert.strictEqual(j.barras.length, 0)
})

test('nada em outra camada, para espectador nem desligado', () => {
  const j = jogo()
  j.itens = [item(100, 50)]
  j.quadro('minecraft:crosshair'); assert.strictEqual(j.barras.length, 0)
  j.espectador = true; j.quadro(); assert.strictEqual(j.barras.length, 0)
  j.espectador = false; j.global.HUD_DETALHES = false; j.quadro(); assert.strictEqual(j.barras.length, 0)
})

test('baú de saque fechado: some só a linha do Jade sobre o conteúdo, registrada uma vez', () => {
  const j = jogo()
  j.quadro(); j.quadro()
  assert.strictEqual(j.bau.length, 1)
  const olha = loot => { const fora = []; j.bau[0]({ remove: i => fora.push(i) }, { getServerData: () => ({ getBoolean: k => k === 'Loot' && loot }) }); return fora }
  assert.deepStrictEqual([olha(true), olha(false)], [['jade:item_storage'], []])
  j.global.HUD_DETALHES = false; assert.deepStrictEqual(olha(true), [])
})

test('gente de pé da história não tem etiqueta; o resto continua tendo', () => {
  const j = jogo()
  j.quadro(); j.quadro()
  assert.strictEqual(j.mira.length, 1)
  const ente = s => ({ getTarget: () => ({ hasCustomName: () => s !== undefined, getCustomName: () => ({ getStyle: () => ({ getInsertion: () => s }) }) }) })
  const olha = a => j.mira[0](null, a, a), ar = { getTarget: () => null }, bloco = { getTarget: () => ({}) }, comum = ente(), batizado = ente(null), outro = ente('Tester')
  assert.strictEqual(olha(ente('de_pie:3:atento:0')), null)
  for (const a of [null, ar, bloco, comum, batizado, outro]) assert.strictEqual(olha(a), a)
  const fonte = fs.readFileSync(path.join(__dirname, '../../pack/kubejs/server_scripts/historia_mundo.js'), 'utf8')
  assert.ok(/insertion[^\n]*de_pie:/.test(fonte), 'o servidor mudou a marca de quem está de pé')
  assert.deepStrictEqual(j.erros, [])
})

test('nas telas, só espaços ativos, e trocar de tela atualiza na hora', () => {
  const j = jogo(), some = item(100, 50)
  some.ativo = false
  j.tela(3, [item(100, 50), some]); assert.strictEqual(j.barras.length, 2)
  j.tela(4, [item(100, 50), item(100, 20)]); assert.strictEqual(j.barras.length, 4)
})

test('o Jade é ajustado uma vez só, e depois vale a escolha do jogador', () => {
  const j = jogo()
  j.quadro(); j.quadro()
  assert.deepStrictEqual(j.jade, [['dica', false], ['plugin', false]])
  const de_novo = jogo(j.arquivo)
  de_novo.quadro()
  assert.deepStrictEqual(de_novo.jade, [])
})

test('se o Jade mudar por dentro, o desgaste continua', () => {
  const j = jogo(null, true)
  j.itens = [item(100, 50)]
  j.quadro(); j.quadro()
  assert.strictEqual(j.barras.length, 2)
  assert.strictEqual(j.avisos.length, 2)      // um por ajuste do Jade, uma vez só
  assert.deepStrictEqual(j.erros, [])
})

test('móvel grande: a etiqueta mostra o bloco dono da cela, e não "Vehicle"', () => {
  const alvo = id => ({ getTarget: () => null, getBlockState: () => 'cela', getPosition: () => ({ getX: () => 1, getY: () => 65, getZ: () => 2 }), getPlayer: () => 'ana', getHitResult: () => ({ withPosition: p => 'mira em ' + p }),
    getLevel: () => ({ getBlock: (x, y, z) => { assert.deepStrictEqual([x, y, z], [1, 65, 2]); return { id } }, getBlockState: p => 'estado de ' + p }) }), CELA = 'doomsday_decoration:vehicle_collision'
  const com = (dono, a) => { const j = jogo({ cartel: 1 }, false, dono); j.quadro(); return [j.mira[0](null, a, a), j] }
  assert.deepStrictEqual({ ...com('armeiro', alvo(CELA))[0] }, { estado: 'estado de armeiro', onde: 'mira em armeiro' })
  let a = alvo('minecraft:stone'); assert.strictEqual(com('armeiro', a)[0], a)
  a = alvo(CELA); assert.strictEqual(com(null, a)[0], a)                    // cela sem dono: fica como está
  const [r, j] = com('quebra', a); assert.strictEqual(r, a); j.mira[0](null, a, a); assert.strictEqual(j.erros.length, 1); assert.strictEqual(j.global.HUD_DETALHES, true)      // se o mod mudar, avisa uma vez e o resto segue
})
