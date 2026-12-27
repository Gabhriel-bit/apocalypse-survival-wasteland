// Ammo Refill Card: o ciclo inteiro (rede, reserva, energia, aviso e autocraft) com uma rede ME de mentira.
// O que se cobra: nenhuma bala nasce ou some, a reserva da rede e a bateria do terminal são respeitadas.
const { test, describe } = require('node:test')
const assert = require('node:assert/strict')
const { carrega, simples, Tag, Pilha, Caixa, Optional } = require('./ambiente')

const PILHAS = { 'tacz:9mm': 60, 'tacz:308': 30 }

function monta(o) {
  o = Object.assign({ cfg: {}, rede: {}, bateria: 1e6, alcance: true, ligado: true, caixas: {}, craft: null }, o)
  class RL { constructor(t) { this.t = t } }
  class Arma { getGunId(s) { return s.tag.getString('GunId') } }
  class Chave {
    constructor(cal) { this.cal = cal }
    static of(item, nbt) { return new Chave(nbt.getString('AmmoId')) }
    getId() { return 'tacz:ammo' }
    getTag() { return new Tag({ AmmoId: this.cal }) }
  }
  const m = { msgs: [], jobs: [], gasto: 0, estoque: Object.keys(o.rede).map(c => ({ key: new Chave(c), n: o.rede[c] })) }
  const tira = (key, n, simula) => {
    const e = m.estoque.find(x => x.key === key)
    const q = Math.min(n, e.n)
    if (!simula) e.n -= q
    return q
  }
  m.calculo = { pronto: false, cancelado: false, isDone() { return this.pronto }, cancel() { this.cancelado = true }, get: () => ({ simulation: () => !!o.semMaterial }) }
  const oficina = {
    isCraftable: () => !!o.craft, isRequesting: () => o.craft === 'andando',
    beginCraftingCalculation: (l, req, key, n) => { m.jobs.push([key.cal, n]); return m.calculo },
    submitJob: () => ({ successful: () => !o.recusa, errorCode: () => 'CPU_BUSY' })
  }
  const grid = {
    getEnergyService: () => 0, getCraftingService: () => oficina,
    getStorageService: () => ({ getInventory: () => ({ extract: (k, n) => tira(k, n, true) }), getCachedInventory: () => {
      let i = 0
      return { iterator: () => ({ hasNext: () => i < m.estoque.length, next: () => { const e = m.estoque[i++]; return { getKey: () => e.key } } }) }
    } })
  }
  const s = carrega(['server_scripts/ammo_box_receita.js', 'server_scripts/ammo_refill.js'], {
    globais: { Item: { of: (id, n, nbt) => new Pilha(id, n, nbt ? { AmmoId: /AmmoId:"([^"]+)"/.exec(nbt)[1] } : null) } },
    java: {
      'com.tacz.guns.api.TimelessAPI': {
        getCommonAmmoIndex: r => ({ isPresent: () => r.t in PILHAS, get: () => ({ getStackSize: () => PILHAS[r.t], getPojo: () => ({ getName: () => r.t }) }) }),
        getCommonGunIndex: () => new Optional(null)
      },
      'com.tacz.guns.config.sync.SyncConfig': { AMMO_BOX_STACK_SIZE: { get: () => 3 } },
      'net.minecraft.resources.ResourceLocation': RL,
      'net.minecraft.network.chat.Component': { translatable: t => t },
      'com.tacz.guns.api.item.IGun': Arma,
      'net.minecraft.nbt.CompoundTag': Tag,
      'net.minecraft.nbt.StringTag': { valueOf: String },
      'de.mari_023.ae2wtlib.terminal.ItemWT': class {},
      'top.theillusivec4.curios.api.CuriosApi': { getCuriosInventory: () => new Optional(o.curio ? { getEquippedCurios: () => new Caixa(1, [o.curio(terminal)]) } : null) },
      'appeng.helpers.WirelessTerminalMenuHost': class { rangeCheck() { return o.alcance } },
      'appeng.api.stacks.AEItemKey': Chave,
      'appeng.api.storage.StorageHelper': { poweredExtraction: (en, inv, k, n) => tira(k, n) },
      'appeng.api.networking.security.IActionSource': { ofPlayer: () => 0 }
    }
  })
  let bateria = o.bateria
  const item = {
    getLinkedGrid: () => (o.ligado ? grid : null),
    getAECurrentPower: () => bateria,
    usePower: (p, n) => { bateria -= n; m.gasto += n; return true }
  }
  function terminal() {
    const cfg = simples(Object.assign(simples(s.arPadrao()), o.cfg))
    return new Pilha('ae2:wireless_terminal', 1, { upgrades: [{ id: 'kubejs:ammo_refill_card', tag: { AmmoRefill: cfg } }] }, { item })
  }
  const inv = new Caixa(41)
  if (!o.curio && !o.semTerminal) inv.s[8] = terminal()
  Object.keys(o.caixas).forEach(i => {
    const [nivel, cal, n] = o.caixas[i]
    inv.s[i] = new Pilha('tacz:ammo_box', 1, Object.assign({ Level: nivel }, cal ? { AmmoId: cal, AmmoCount: n } : {}))
  })
  const srv = { t: 1000, getTickCount: () => srv.t, getPlayerList: () => ({ getPlayer: () => m.player, getPlayers: () => [m.player] }) }
  m.player = {
    server: srv, level: 0, getUuid: () => 'u1', isAlive: () => !o.morto, isSpectator: () => false, getInventory: () => inv,
    getMainHandItem: () => Pilha.EMPTY, displayClientMessage: c => m.msgs.push(String(c)), playNotifySound: () => {}, getGameProfile: () => ({ getName: () => 'Ana' })
  }
  m.s = s
  m.srv = srv
  m.ciclo = () => simples(s.arCiclo(m.player))
  m.balas = i => inv.s[i].tag.getInt('AmmoCount')
  m.naRede = c => m.estoque.filter(e => e.key.cal === c).reduce((a, e) => a + e.n, 0)
  m.bateria = () => bateria
  return m
}

describe('ammo_refill.js: ciclo do card', () => {
  test('sem terminal, desligado ou com tudo cheio não mexe em nada', () => {
    assert.equal(monta({ semTerminal: true, caixas: { 0: [0, 'tacz:9mm', 0] } }).ciclo().estado, 'semcard')
    assert.equal(monta({ cfg: { on: false }, caixas: { 0: [0, 'tacz:9mm', 0] } }).ciclo().estado, 'desligado')
    assert.equal(monta({ caixas: { 0: [0, 'tacz:9mm', 180] } }).ciclo().estado, 'nada')
  })
  test('sem rede ligada ou fora do alcance não puxa', () => {
    const base = { rede: { 'tacz:9mm': 5000 }, caixas: { 0: [0, 'tacz:9mm', 0] } }
    for (const [extra, estado] of [[{ ligado: false }, 'semrede'], [{ alcance: false }, 'fora']]) {
      const m = monta(Object.assign({}, base, extra))
      assert.equal(m.ciclo().estado, estado)
      assert.deepEqual([m.balas(0), m.naRede('tacz:9mm'), m.gasto], [0, 5000, 0])
    }
  })
  test('enche a caixa: o que sai da rede é o que entra, e a energia é 50 + 1 por bala', () => {
    const m = monta({ rede: { 'tacz:9mm': 5000 }, caixas: { 0: [0, 'tacz:9mm', 30] } })
    const r = m.ciclo()
    assert.deepEqual(r.recargas, [{ calibre: 'tacz:9mm', n: 150, slot: 0 }])
    assert.deepEqual([m.balas(0), m.naRede('tacz:9mm'), m.gasto], [180, 4850, 200])
    assert.match(m.msgs[0], /\+150 tacz:9mm \(ME network\)/)
    assert.equal(m.ciclo().estado, 'nada')
  })
  test('duas caixas do mesmo calibre dividem o estoque e param na reserva', () => {
    const m = monta({ cfg: { reserva: 64 }, rede: { 'tacz:9mm': 264 }, caixas: { 0: [0, 'tacz:9mm', 0], 1: [0, 'tacz:9mm', 0], 2: [0, 'tacz:9mm', 0] } })
    const r = m.ciclo()
    assert.deepEqual([m.balas(0), m.balas(1), m.balas(2), m.naRede('tacz:9mm')], [180, 20, 0, 64])
    assert.deepEqual(r.faltou, ['tacz:9mm'])
    assert.equal(m.msgs.length, 1)   // recarregou alguma coisa: não avisa da falta
  })
  test('bateria fraca: puxa só o que ela paga e nunca fica negativa', () => {
    const m = monta({ bateria: 90, rede: { 'tacz:9mm': 5000 }, caixas: { 0: [0, 'tacz:9mm', 0], 1: [0, 'tacz:9mm', 0] } })
    m.ciclo()
    assert.deepEqual([m.balas(0), m.balas(1), m.naRede('tacz:9mm'), m.bateria()], [40, 0, 4960, 0])
    assert.equal(m.ciclo().estado, 'semenergia')
    assert.match(m.msgs[1], /out of power/)
  })
  test('sem munição avisa no máximo a cada 30 s, e só se o aviso estiver ligado', () => {
    const m = monta({ rede: { 'tacz:9mm': 256 }, caixas: { 0: [0, 'tacz:9mm', 0] } })
    for (const [t, n] of [[1000, 1], [1040, 1], [1599, 1], [1600, 2]]) { m.srv.t = t; m.ciclo(); assert.equal(m.msgs.length, n, 'tick ' + t) }
    const mudo = monta({ cfg: { aviso: false }, caixas: { 0: [0, 'tacz:9mm', 0] } })
    mudo.ciclo()
    assert.equal(mudo.msgs.length, 0)
  })
  test('autocraft: um pedido por calibre a cada 60 s, com o que falta na caixa', () => {
    const m = monta({ cfg: { craft: true }, craft: 'livre', caixas: { 0: [0, 'tacz:9mm', 30], 1: [0, 'tacz:9mm', 0], 2: [0, 'tacz:308', 0] } })
    assert.deepEqual(m.ciclo().craft, ['tacz:9mm', 'tacz:308'])
    assert.deepEqual(m.jobs, [['tacz:9mm', 150], ['tacz:308', 90]])
    m.srv.t = 2199; m.ciclo(); assert.equal(m.jobs.length, 2)
    m.srv.t = 2200; m.ciclo(); assert.equal(m.jobs.length, 4)
    const outro = monta({ cfg: { craft: true }, craft: 'andando', caixas: { 0: [0, 'tacz:9mm', 30] } })
    assert.deepEqual([outro.ciclo().craft, outro.jobs], [[], []])
  })
  test('cálculo de craft: espera, envia, avisa do material que falta e desiste depois de 60 s', () => {
    const base = { cfg: { craft: true, aviso: false }, craft: 'livre', caixas: { 0: [0, 'tacz:9mm', 0] } }
    const pend = m => m.s.AR_PENDENTES.length
    const m = monta(base); m.ciclo()
    m.s.arPedidosPendentes(m.srv); assert.equal(pend(m), 1)
    m.calculo.pronto = true; m.s.arPedidosPendentes(m.srv)
    assert.equal(pend(m), 0)
    assert.match(m.msgs[0], /autocrafting of 180 tacz:9mm requested/)
    for (const [extra, texto] of [[{ semMaterial: true }, /missing materials/], [{ recusa: true }, /refused \(CPU_BUSY\)/]]) {
      const x = monta(Object.assign({}, base, extra)); x.ciclo(); x.calculo.pronto = true
      x.s.arPedidosPendentes(x.srv)
      assert.match(x.msgs[0], texto)
    }
    const velho = monta(base); velho.ciclo(); velho.srv.t += 1201
    velho.s.arPedidosPendentes(velho.srv)
    assert.deepEqual([pend(velho), velho.calculo.cancelado], [0, true])
  })
  test('terminal no slot do Curios também recarrega', () => {
    const m = monta({ curio: t => t(), rede: { 'tacz:308': 1000 }, caixas: { 4: [1, 'tacz:308', 0] } })
    assert.equal(m.ciclo().recargas[0].n, 180)
  })
  test('o tick roda a cada 2 s e pula quem morreu', () => {
    const m = monta({ rede: { 'tacz:9mm': 5000 }, caixas: { 0: [0, 'tacz:9mm', 0] } })
    m.srv.t = 1001; m.s.dispara('ServerEvents.tick', { server: m.srv }); assert.equal(m.balas(0), 0)
    m.srv.t = 1040; m.s.dispara('ServerEvents.tick', { server: m.srv }); assert.equal(m.balas(0), 180)
    const morto = monta({ morto: true, rede: { 'tacz:9mm': 5000 }, caixas: { 0: [0, 'tacz:9mm', 0] } })
    morto.srv.t = 1040; morto.s.dispara('ServerEvents.tick', { server: morto.srv }); assert.equal(morto.balas(0), 0)
    assert.deepEqual(m.s.log.error, [])
  })
})
