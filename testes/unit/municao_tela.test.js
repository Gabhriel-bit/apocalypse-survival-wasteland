// Ammo Refill Card: a tela de configuração. O que se cobra: cada botão grava no item certo, nada do inventário some
// (a parte de baixo é cópia) e a tela fecha se o card saiu do lugar.
const { test, describe } = require('node:test')
const assert = require('node:assert/strict')
const { carrega, simples, Tag, Lista, Pilha, Caixa, Optional } = require('./ambiente')

const cor = t => { ['font', 'italic', 'white', 'green', 'gray', 'red', 'yellow', 'darkGray', 'blue', 'aqua', 'gold'].forEach(c => { t[c] = () => t }); return t }
const txt = v => { const t = cor({ v: String(v), append: x => { t.v += String(x); return t }, toString: () => t.v }); return t }
Pilha.prototype.setHoverName = function (n) { this.nome = String(n) }
class Arma { constructor(cal) { this.cal = cal } getGunId() { return this.cal } }

function monta(o) {
  o = Object.assign({ itens: {}, cfg: {}, estado: 'mao' }, o)
  const s = carrega(['server_scripts/ammo_box_receita.js', 'server_scripts/ammo_refill.js'], {
    globais: { Text: { of: txt }, Item: { of: (id, n, nbt) => (id instanceof Pilha ? id : new Pilha(id, n, nbt ? { AmmoId: /AmmoId:"([^"]+)"/.exec(nbt)[1] } : null)) } },
    java: {
      'com.tacz.guns.api.TimelessAPI': {
        getCommonAmmoIndex: r => ({ isPresent: () => true, get: () => ({ getStackSize: () => 60, getPojo: () => ({ getName: () => r.t }) }) }),
        getCommonGunIndex: cal => new Optional(cal ? { getGunData: () => ({ getAmmoId: () => cal }) } : null)
      },
      'net.minecraft.resources.ResourceLocation': class { constructor(t) { this.t = t } },
      'net.minecraft.network.chat.Component': { translatable: t => t },
      'com.tacz.guns.api.item.IGun': Arma,
      'net.minecraft.nbt.CompoundTag': Tag, 'net.minecraft.nbt.ListTag': Lista, 'net.minecraft.nbt.StringTag': { valueOf: String },
      'top.theillusivec4.curios.api.CuriosApi': { getCuriosInventory: () => new Optional(null) }
    }
  })
  const inv = new Caixa(41)
  inv.selected = 0
  inv.items = { set: (i, v) => { inv.s[i] = v } }
  Object.keys(o.itens).forEach(i => { inv.s[i] = o.itens[i] })
  const guardados = new Map(), m = { s, inv, aberta: 0, fechou: 0, msgs: [], tela: null }
  const p = m.p = {
    inventoryMenu: { sendAllDataToRemote() {} }, containerMenu: 0, level: 0, getInventory: () => inv, getItemInHand: () => inv.s[0], getMainHandItem: () => inv.s[0], getUuid: () => 'u',
    isShiftKeyDown: () => !!o.shift, displayClientMessage: c => m.msgs.push(String(c)), closeMenu: () => { m.fechou++; p.containerMenu = p.inventoryMenu },
    server: { restoreInventories: () => ({ remove: u => { const g = guardados.get(u); guardados.delete(u); return g && { entrySet: () => ({ iterator: () => { const l = [...g]; return { hasNext: () => l.length > 0, next: () => { const [k, v] = l.shift(); return { getKey: () => k, getValue: () => v } } } } }) } } }) },
    // como o KubeJS: monta a tela e depois guarda e esvazia o inventário de quem abriu
    openChestGUI: (titulo, linhas, f) => {
      m.aberta++; m.titulo = String(titulo); m.tela = {}; p.containerMenu = 1
      f({ slot: (x, y, fs) => fs({ set item(v) { m.tela[x + ',' + y] = { item: v } }, setLeftClicked: c => { m.tela[x + ',' + y].clique = c } }) })
      const g = new Map(); inv.s.forEach((x, i) => { if (i < 36 && !x.isEmpty()) { g.set(i, x); inv.s[i] = Pilha.EMPTY } })
      guardados.set('u', g)
    }
  }
  m.usa = (item) => { let c = false; s.dispara('ItemEvents.rightClicked', { player: p, item, hand: 'MAIN_HAND', cancel: () => { c = true } }); return c }
  m.clica = (x, y) => m.tela[x + ',' + y].clique({})
  return m
}
const cartao = () => new Pilha('kubejs:ammo_refill_card', 1)
const cfgDe = c => c.tag.simples().AmmoRefill

describe('tela do card na mão', () => {
  test('abrir não muda o item nem o inventário', () => {
    const c = cartao(), caixa = new Pilha('tacz:ammo_box', 1, { AmmoId: 'tacz:9mm', AmmoCount: 5 }), m = monta({ itens: { 0: c, 20: caixa } })
    assert.equal(m.usa(c), true)
    assert.ok(m.inv.s[0] === c && m.inv.s[20] === caixa && c.tag === null)
    assert.equal(m.inv.total(), 2)
    assert.equal(m.titulo, '\uE001\uE004')
  })
  test('cada botão grava a sua opção, e a escolhida não tem clique', () => {
    const c = cartao(), m = monta({ itens: { 0: c } })
    m.usa(c)
    ;[[0, 0], [1, 0], [2, 0], [4, 1], [6, 2], [3, 3], [6, 4]].forEach(([x, y]) => m.clica(x, y))
    assert.deepEqual(cfgDe(c), { on: false, modo: 1, disparo: 75, encher: 50, reserva: 1024, aviso: false, craft: true, calibres: [] })
    m.clica(3, 4); assert.equal(cfgDe(c).reserva, 0)
    assert.ok(['4,1', '6,2', '3,3', '3,4', '3,0'].every(k => !m.tela[k].clique))
    m.clica(0, 0); assert.equal(cfgDe(c).on, true)
  })
  test('clicar numa bala, caixa ou arma põe o calibre uma vez; a lista para em 6 e o clique nela tira', () => {
    const c = cartao(), itens = { 0: c, 1: new Pilha('tacz:ammo_box', 1, { AmmoId: 'tacz:a', AmmoCount: 9 }), 2: new Pilha('tacz:modern_kinetic_gun', 1, null, { item: new Arma('tacz:b') }), 9: new Pilha('minecraft:dirt', 3) }
    ;['a', 'c', 'd', 'e', 'f', 'g'].forEach((k, i) => { itens[10 + i] = new Pilha('tacz:ammo', 30, { AmmoId: 'tacz:' + k }) })
    const m = monta({ itens }), antes = m.inv.total()
    m.usa(c)
    m.clica(1, 9); m.clica(2, 9)                                  // hotbar embaixo
    assert.deepEqual(cfgDe(c).calibres, ['tacz:a', 'tacz:b'])
    assert.ok(!m.tela['0,6'].clique)                              // terra não é munição
    for (let i = 1; i <= 6; i++) m.clica(i, 6)
    assert.deepEqual(cfgDe(c).calibres, ['a', 'b', 'c', 'd', 'e', 'f'].map(k => 'tacz:' + k))
    assert.match(m.msgs[0], /already has 6 calibers/)
    m.clica(4, 5); assert.deepEqual(cfgDe(c).calibres, ['a', 'c', 'd', 'e', 'f'].map(k => 'tacz:' + k))
    assert.equal(m.inv.total(), antes)
    assert.equal(m.inv.s[10].n, 30)
  })
  test('o card saiu da mão com a tela aberta: fecha e não grava', () => {
    const c = cartao(), m = monta({ itens: { 0: c } })
    m.usa(c); m.inv.s[0] = Pilha.EMPTY; m.clica(0, 0)
    assert.deepEqual([m.fechou, m.aberta, c.tag], [1, 1, null])
  })
})

describe('card dentro do terminal', () => {
  const rede = o => ({ getLinkedGrid: () => null, getAECurrentPower: () => 0 })
  const terminal = () => new Pilha('ae2:wireless_terminal', 1, { upgrades: [{ id: 'ae2:energy_card' }, { id: 'kubejs:ammo_refill_card' }], outro: 1 }, { item: rede() })
  test('grava só na entrada do card e guarda o resto do terminal', () => {
    const t = terminal(), m = monta({ shift: true, itens: { 0: t } })
    assert.equal(m.usa(t), true)
    assert.equal(m.titulo, '\uE001\uE003')                        // sem rede
    m.clica(5, 1)
    const n = t.tag.simples()
    assert.deepEqual([n.outro, n.upgrades[0], n.upgrades[1].tag.AmmoRefill.modo], [1, { id: 'ae2:energy_card' }, 2])
    assert.equal(m.s.arTerminalComCard(m.p).cfg.modo, 2)
  })
  test('sem Shift, ou sem o card, o terminal abre a tela do AE2', () => {
    const t = terminal(); assert.equal(monta({ itens: { 0: t } }).usa(t), false)
    const v = new Pilha('ae2:wireless_terminal', 1, { upgrades: [] }); assert.equal(monta({ shift: true, itens: { 0: v } }).usa(v), false)
  })
})
