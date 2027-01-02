// O coração de vida, água e comida num jogo de mentira, a 60 quadros por segundo.   node --test testes/unit/coracao_hud.test.js
const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path'), vm = require('vm')
const PACK = path.join(__dirname, '../../pack/kubejs'), ARQ = path.join(PACK, 'startup_scripts/coracao_hud.js')
const FORA = ['minecraft:player_health', 'minecraft:food_level', 'legendarysurvivaloverhaul:health_overhaul', 'legendarysurvivaloverhaul:cold_hunger', 'legendarysurvivaloverhaul:thirst']

function jogo(guardado) {
  const j = { agora: 1000000, vida: 20, agua: 20, comida: 20, temp: 'NORMAL', efeitos: [], absorcao: 0, armadura: 0, escudo: false, canhoto: false, criativo: false, espectador: false, lso: true, erros: [], ev: {}, dec: [], alfa: 1, arquivo: guardado }
  const p = {
    getHealth: () => j.vida, getMaxHealth: () => 20, getAbsorptionAmount: () => j.absorcao, getArmorValue: () => j.armadura, getOffhandItem: () => ({ isEmpty: () => !j.escudo }), getFoodData: () => ({ getFoodLevel: () => j.comida }),
    getMainArm: () => ({ name: () => j.canhoto ? 'LEFT' : 'RIGHT' }), isCreative: () => j.criativo, isSpectator: () => j.espectador,
    getActiveEffects: () => ({ iterator: () => { let i = 0; return { hasNext: () => i < j.efeitos.length, next: () => { const e = j.efeitos[i++]; return { getDescriptionId: () => e } } } } })
  }
  const g = {
    drawManaged: f => f(), fill: (x0, y0, x1, y1, cor) => j.dec.push({ f: true, x: x0, y: y0, w: x1 - x0, h: y1 - y0, cor }),
    blit: (t, x, y, w, h, u, v, w2, h2, tw, th) => j.dec.push({ x, y, w, h, u, v, tw, th, alfa: j.alfa })
  }
  const classes = {
    'net.minecraft.resources.ResourceLocation': function (a, b) { this.id = a + ':' + b }, 'net.minecraft.Util': { getNanos: () => j.agora * 1e6 },
    'com.mojang.blaze3d.systems.RenderSystem': { enableBlend() {}, defaultBlendFunc() {}, setShaderColor: (r, v, b, a) => { j.alfa = a } }, 'net.minecraft.client.Minecraft': { getInstance: () => ({ player: p }) },
    'sfiomn.legendarysurvivaloverhaul.util.CapabilityUtil': { getThirstCapability: () => { if (!j.lso) throw 'mudou'; return { getHydrationLevel: () => j.agua } }, getTempCapability: () => ({ getTemperatureEnum: () => ({ name: () => j.temp }) }) }
  }
  const c = vm.createContext({
    global: {}, console: { error: m => j.erros.push(m), info() {} }, Date: { now: () => j.agora }, Platform: { isClientEnvironment: () => true }, JsonIO: { read: () => j.arquivo, write: (f, d) => { j.arquivo = d } },
    Java: { loadClass: n => { if (!classes[n]) throw 'classe ' + n; return classes[n] } }, ForgeEvents: { onEvent: (n, f) => { j.ev[n.split('.').pop()] = f } }
  })
  vm.runInContext(fs.readFileSync(ARQ, 'utf8') + '\nglobal.T_ = COR_TABELA', c)
  j.g = c.global; j.T = c.global.T_
  const ev = id => { const e = { fora: false, getOverlay: () => ({ id: () => id }), getWindow: () => ({ getGuiScaledWidth: () => 640, getGuiScaledHeight: () => 360 }), getGuiGraphics: () => g, setCanceled: v => { e.fora = v } }; return e }
  // um quadro do jogo: devolve as barras que sumiram
  j.quadro = () => { j.agora += 16; j.dec = []; j.ev.RenderGuiOverlayEvent$Post(ev('minecraft:hotbar')); return FORA.concat('minecraft:armor_level', 'minecraft:air_level', 'legendarysurvivaloverhaul:temperature').filter(id => { const e = ev(id); j.ev.RenderGuiOverlayEvent$Pre(e); return e.fora }) }
  // corre uns segundos e confere o que vale em qualquer estado
  j.corre = (seg, muda) => {
    Object.assign(j, muda); j.agora += 5000
    let antes = 0, mov = 0, ult = ''; const acende = [], brilho = j.T.h_estados[0] + 5 * j.T.vida[2]
    for (let i = 0; i < seg * 60; i++) {
      j.quadro()
      assert.ok(j.dec.length > 0 && j.dec.filter(d => d.f).length < 110, 'traços demais num quadro')
      for (const d of j.dec) {
        assert.ok([d.x, d.y, d.w, d.h].every(Number.isInteger) && d.x >= 0 && d.y >= 0 && d.w > 0 && d.h > 0 && d.y + d.h <= 361, 'fora da tela')
        if (!d.f) assert.ok(Number.isInteger(d.u) && Number.isInteger(d.v) && d.u >= 0 && d.v >= 0 && d.u + d.w <= d.tw && d.v + d.h <= d.th, 'fora da folha')
      }
      const b = j.dec.find(d => !d.f && d.u === brilho && d.v >= j.T.h_estados[1]), a = b ? b.alfa : 0, s = JSON.stringify(j.dec)
      if (a > 0.5 && antes <= 0.5) acende.push(j.agora)
      antes = a; if (s !== ult) mov++; ult = s
    }
    assert.ok(acende.every((t, i) => acende.filter(q => q >= t && q - t < 1000).length <= 3), 'pisca mais de 3 vezes por segundo')
    assert.deepStrictEqual(j.erros, [])
    return { acende: acende.length / seg, mov, est: j.g.CORACAO_ESTADO(false).est }
  }
  return j
}

test('em sobrevivência, só saem as barras que o coração substitui', () => {
  const j = jogo()
  assert.deepStrictEqual(j.quadro(), FORA)
  assert.ok(j.dec.length > 0)
})

test('criativo, espectador e desligado ficam como o jogo faz', () => {
  for (const m of [{ criativo: true }, { espectador: true }]) { const j = Object.assign(jogo(), m); assert.deepStrictEqual(j.quadro(), []); assert.strictEqual(j.dec.length, 0) }
  const j = jogo(); j.g.CORACAO_PROPRIO = false
  assert.deepStrictEqual(j.quadro(), []); assert.strictEqual(j.dec.length, 0)
})

test('se algo falhar, as barras voltam no mesmo quadro e o erro sai uma vez', () => {
  const j = jogo(); j.quadro(); j.lso = false; j.agora += 200
  assert.deepStrictEqual(j.quadro(), []); j.quadro()
  assert.strictEqual(j.erros.length, 1)
})

test('o brilho só aparece no estado crítico, sem piscar rápido', () => {
  const j = jogo()
  assert.strictEqual(j.corre(30, {}).acende, 0)
  j.corre(20, { vida: 10, agua: 10, comida: 10 }); j.corre(20, { vida: 5, agua: 5, comida: 5 })
  const c = j.corre(90, { vida: 2, agua: 2, comida: 2 }).acende
  assert.ok(c > 1.2 && c < 3, String(c))
})

test('cada estado do corpo aparece, e o calor leve não', () => {
  const j = jogo()
  assert.ok(j.corre(2, { efeitos: ['effect.minecraft.poison'] }).est.veneno)
  assert.ok(j.corre(2, { efeitos: ['effect.hordes.infected'] }).est.infeccion)
  assert.ok(j.corre(2, { efeitos: [], absorcao: 8 }).est.absorcion)
  assert.ok(j.corre(2, { absorcao: 0, temp: 'FROSTBITE' }).est.frio)
  assert.ok(j.corre(2, { temp: 'HEAT_STROKE' }).est.calor)
  const e = j.corre(2, { temp: 'HOT' }).est; assert.ok(!e.calor && !e.frio)
  assert.ok(j.corre(1, { temp: 'NORMAL', armadura: 12 }).est.armadura)
  assert.ok(!j.corre(4, {}).est.armadura)      // só ao trocar
})

test('a vida desce sem salto e chega ao lugar; morto, o coração fica vazio', () => {
  const j = jogo(); j.corre(1, {}); j.vida = 8; j.quadro()
  assert.ok(j.g.CORACAO_ESTADO(false).vida > 0.6)
  j.corre(1, {}); assert.ok(Math.abs(j.g.CORACAO_ESTADO(false).vida - 0.4) < 0.001)
  j.corre(1, { vida: 0 }); assert.strictEqual(j.dec[0].u, j.T.h_vida[0])
})

test('abre espaço para a mão esquerda e para o canhoto', () => {
  const x = m => { const j = Object.assign(jogo(), m); j.corre(0.1, {}); return j.dec[0].x }
  assert.strictEqual(x({}) - x({ escudo: true }), 29)
  assert.strictEqual(x({}) - x({ canhoto: true, escudo: true }), 22)      // no canhoto o escudo vai para o outro lado
})

test('sem movimento, a imagem fica parada e o nível continua', () => {
  const j = jogo({ movimento: false }), r = j.corre(5, { vida: 2, agua: 2, comida: 2 })
  assert.ok(r.mov <= 2, String(r.mov))
  const u = j.dec[0].u; j.corre(1, { vida: 20 }); assert.notStrictEqual(j.dec[0].u, u)
})

test('a folha tem o tamanho que a tabela diz', () => {
  const b = fs.readFileSync(path.join(PACK, 'assets/apocalypse/textures/gui/coracao.png')), j = jogo()
  assert.deepStrictEqual([b.readUInt32BE(16), b.readUInt32BE(20)], [j.T.tw, j.T.th])
})
