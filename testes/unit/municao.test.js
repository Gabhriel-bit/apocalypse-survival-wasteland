// Ammo Box na bancada, Ammo Refill Card e Round Assembler.
const { test, describe } = require('node:test')
const assert = require('node:assert/strict')
const { carrega, simples, Tag, Lista, Pilha, Caixa } = require('./ambiente')

const PILHAS = { 'tacz:9mm': 60, 'tacz:308': 30 }
class RL { constructor(t) { this.t = t } }
class Arma { getGunId(s) { return s.tag.getString('GunId') } }
const ARMA = new Arma()
const api = {
  getCommonAmmoIndex: r => ({ isPresent: () => r.t in PILHAS, get: () => ({ getStackSize: () => PILHAS[r.t], getPojo: () => ({ getName: () => r.t }) }) }),
  getCommonGunIndex: id => ({ isPresent: () => id === 'tacz:glock', get: () => ({ getGunData: () => ({ getAmmoId: () => 'tacz:9mm' }) }) })
}
class Mesa {}
class Chave { constructor(cal, n) { this.cal = cal; this.n = n } getId() { return 'tacz:ammo' } getTag() { return new Tag({ AmmoId: this.cal }) } }
const s = carrega(['server_scripts/ammo_box_receita.js', 'server_scripts/ammo_refill.js'], { java: {
  'com.tacz.guns.api.TimelessAPI': api,
  'com.tacz.guns.config.sync.SyncConfig': { AMMO_BOX_STACK_SIZE: { get: () => 3 } },
  'net.minecraft.resources.ResourceLocation': RL,
  'net.minecraft.world.inventory.CraftingMenu': Mesa,
  'net.minecraft.world.inventory.InventoryMenu': class {},
  'com.tacz.guns.api.item.IGun': Arma,
  'net.minecraft.nbt.CompoundTag': Tag,
  'net.minecraft.nbt.ListTag': Lista,
  'net.minecraft.nbt.StringTag': { valueOf: String },
  'appeng.api.stacks.AEItemKey': Chave,
  'appeng.api.storage.StorageHelper': { poweredExtraction: (en, inv, k, n) => { const q = Math.min(n, k.n); k.n -= q; return q } }
} })

const caixa = (nivel, cal, n, extra) => new Pilha('tacz:ammo_box', 1, Object.assign({ Level: nivel }, cal ? { AmmoId: cal, AmmoCount: n } : {}, extra))
const bala = (cal, n) => new Pilha('tacz:ammo', n, { AmmoId: cal })
const plano = l => s.abrPlano(i => l[i], l.length)

describe('ammo_box_receita.js', () => {
  test('abrCalibre, abrPilha e abrCapacidade', () => {
    assert.equal(s.abrCalibre(caixa(0)), '')
    assert.equal(s.abrCalibre(caixa(0, 'tacz:empty', 0)), '')
    assert.equal(s.abrCalibre(bala('tacz:9mm', 1)), 'tacz:9mm')
    assert.deepEqual([s.abrPilha('tacz:9mm'), s.abrPilha('x:y'), s.abrPilha('')], [60, 0, 0])
    assert.deepEqual([0, 1, 2].map(n => s.abrCapacidade(caixa(n), 'tacz:9mm')), [180, 360, 540])
  })
  test('soma as balas e mantém o resto da caixa', () => {
    const p = plano([caixa(2, 'tacz:9mm', 100, { cor: 5 }), bala('tacz:9mm', 60), Pilha.EMPTY, bala('tacz:9mm', 10)])
    assert.equal(p.depois, 170)
    assert.deepEqual(p.resultado.tag.simples(), { Level: 2, AmmoId: 'tacz:9mm', AmmoCount: 170, cor: 5 })
    assert.deepEqual(simples(p.slots), [1, 3])
  })
  test('só tira o que cabe', () => {
    const p = plano([bala('tacz:9mm', 60), caixa(0, 'tacz:9mm', 100), bala('tacz:9mm', 60)])
    assert.equal(p.depois, 180)
    assert.deepEqual(simples(p.tirar), { 0: 60, 2: 20 })
  })
  test('recusa caixa cheia, criativa, calibre misturado ou errado, duas caixas, item estranho e calibre desconhecido', () => {
    ;[[caixa(0, 'tacz:9mm', 180), bala('tacz:9mm', 1)], [caixa(0, null, 0, { Creative: true }), bala('tacz:9mm', 1)],
      [caixa(0), bala('tacz:9mm', 1), bala('tacz:308', 1)], [caixa(0, 'tacz:308', 1), bala('tacz:9mm', 1)],
      [caixa(0), caixa(0), bala('tacz:9mm', 1)], [caixa(0), bala('tacz:9mm', 1), new Pilha('minecraft:dirt')],
      [caixa(0), bala('x:y', 1)], [caixa(0)], [bala('tacz:9mm', 1)]
    ].forEach((l, i) => assert.equal(plano(l), null, 'caso ' + i))
  })
  test('abrAcao + 1 por slot do vanilla: nenhuma bala criada ou perdida', () => {
    for (const [antes, a, b] of [[0, 60, 60], [100, 60, 60], [179, 60, 60], [120, 60, 5], [0, 1, 1]]) {
      const c = new Caixa(4, [caixa(0, 'tacz:9mm', antes), bala('tacz:9mm', a), bala('tacz:9mm', b)])
      const p = plano(c.s)
      ;[1, 2].forEach(i => s.abrAcao(c.s[i], i, c))
      const sobra = (c.s[1].n - 1) + (c.s[2].n - 1)
      assert.equal(p.depois + sobra, antes + a + b, JSON.stringify([antes, a, b]))
    }
  })
  test('só vale na bancada e no inventário', () => {
    assert.equal(s.abrMenuValido(new Mesa()), true)
    assert.equal(s.abrMenuValido({}), false)
    assert.equal(s.abrMenuValido(null), false)
  })
})

describe('ammo_refill.js', () => {
  const cfg = o => Object.assign(simples(s.arPadrao()), o)
  const jogador = (slots, mao) => {
    const inv = new Caixa(41)
    Object.keys(slots).forEach(i => { inv.s[i] = slots[i] })
    return { getInventory: () => inv, getMainHandItem: () => mao || Pilha.EMPTY }
  }
  const glock = new Pilha('tacz:modern_kinetic_gun', 1, { GunId: 'tacz:glock' }, { item: ARMA })

  test('configuração: ida e volta pelo NBT', () => {
    const c = cfg({ on: false, modo: 2, disparo: 75, encher: 50, reserva: 0, calibres: ['tacz:9mm', 'tacz:308'], aviso: false, craft: true })
    assert.deepEqual(simples(s.arLerCfg(s.arCfgTag(c))), c)
    assert.deepEqual(simples(s.arLerCfg(null)), cfg())
  })
  test('configuração estragada volta ao padrão', () => {
    const c = s.arLerCfg(new Tag({ modo: 9, disparo: 33, encher: 1, reserva: 7, calibres: ['a', 'b', 'c', 'd', 'e', 'f', 'g'] }))
    assert.deepEqual([c.modo, c.disparo, c.encher, c.reserva, c.calibres.length], [2, 25, 100, 256, 6])
  })
  test('arEntradaCard só acha o card dentro de um terminal', () => {
    const tag = new Tag({ upgrades: [{ id: 'ae2:energy_card' }, { id: 'kubejs:ammo_refill_card' }] })
    assert.ok(s.arEntradaCard(new Pilha('ae2:wireless_terminal', 1, tag)))
    assert.equal(s.arEntradaCard(new Pilha('minecraft:stick', 1, tag)), null)
    assert.equal(s.arEntradaCard(new Pilha('ae2:wireless_terminal', 1)), null)
  })
  test('caixas elegíveis: disparo, alvo, modo e filtro de calibre', () => {
    const slots = { 0: caixa(0, 'tacz:9mm', 44), 1: caixa(0, 'tacz:9mm', 45), 20: caixa(0, 'tacz:308', 0), 5: caixa(0), 6: caixa(0, null, 0, { Creative: true }) }
    const ve = (c, mao) => simples(s.arBoxesElegiveis(jogador(slots, mao), cfg(c))).map(b => [b.slot, b.calibre, b.atual, b.alvo])
    assert.deepEqual(ve({}), [[0, 'tacz:9mm', 44, 180], [20, 'tacz:308', 0, 90]])
    assert.deepEqual(ve({ modo: 1, encher: 50 }), [[0, 'tacz:9mm', 44, 90]])
    assert.deepEqual(ve({ modo: 2 }, glock), [[0, 'tacz:9mm', 44, 180], [5, 'tacz:9mm', 0, 180]])
    assert.deepEqual(ve({ calibres: ['tacz:308'] }), [[20, 'tacz:308', 0, 90]])
  })
  test('arExtrair tira das maiores pilhas e para no pedido', () => {
    const e = { c: [5, 100, 20].map(n => ({ key: new Chave('c', n), n })) }
    const grid = { getEnergyService: () => 0, getStorageService: () => ({ getInventory: () => 0 }) }
    assert.equal(s.arExtrair(grid, 0, e, 'c', 110), 110)
    assert.deepEqual(e.c.map(k => k.n), [5, 0, 10])
    assert.equal(s.arExtrair(grid, 0, e, 'c', 999), 15)
    assert.equal(s.arTotal(e, 'c'), 0)
    assert.equal(s.arTotal(e, 'nada'), 0)
  })
})

describe('ammo_matrix (Round Assembler)', () => {
  test('amNum põe vírgula de milhar', () => {
    const a = carrega(['startup_scripts/ammo_matrix.js'])
    assert.deepEqual([0, 999, 1000, 1234567].map(n => a.amNum(n)), ['0', '999', '1,000', '1,234,567'])
  })
  test('amModificar segue as fórmulas do Mekanism e não muda a receita original', () => {
    const CAP = 'fe'
    const m = carrega(['server_scripts/ammo_matrix_maquina.js'], { java: {
      'com.lowdragmc.mbd2.common.capability.recipe.ForgeEnergyRecipeCapability': { CAP },
      'com.lowdragmc.mbd2.api.recipe.content.ContentModifier': { of: (a, b) => b }
    } })
    const receita = (d, fe) => {
      const l = [{ content: fe, copy: (c, v) => ({ content: v }) }]
      return { duration: d, inputs: { get: () => ({ size: () => l.length, get: i => l[i], set: (i, v) => { l[i] = v } }) }, copy: () => receita(d, fe) }
    }
    const r = receita(200, 100)
    const v = (sp, en) => { const x = m.amModificar(r, sp, en); return [x.duration, x.inputs.get(CAP).get(0).content] }
    assert.deepEqual(v(8, 0), [20, 10000])
    assert.deepEqual(v(0, 8), [200, 10])
    assert.deepEqual(v(8, 8), [20, 1000])
    assert.deepEqual([r.duration, r.inputs.get(CAP).get(0).content], [200, 100])
  })
  test('amUpgrades conta no máximo 8', () => {
    const m = carrega(['server_scripts/ammo_matrix_maquina.js'])
    const maq = p => ({ getTraitByName: () => (p === undefined ? null : { storage: new Caixa(1, [p]) }) })
    assert.deepEqual([undefined, null, new Pilha('a', 3), new Pilha('a', 64)].map(p => m.amUpgrades(maq(p), 'x')), [0, 0, 3, 8])
  })
})
