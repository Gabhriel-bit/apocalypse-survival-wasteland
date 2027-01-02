// Torre de Monitoramento: geometria, categoria e escolha de alvo, munição em grupos, desgaste, upgrades e textos.
const { test, describe } = require('node:test')
const assert = require('node:assert/strict')
const { carrega, simples, Tag, Pilha, Caixa } = require('./ambiente')

const EIXO = { X: 0, Y: 1, Z: 2 }
class Vec3 {
  constructor(x, y, z) { this.c = [x, y, z] }
  get(e) { return this.c[e] }
  add(o) { return new Vec3(this.c[0] + o.c[0], this.c[1] + o.c[1], this.c[2] + o.c[2]) }
  scale(k) { return new Vec3(...this.c.map(v => v * k)) }
}
class Viva {
  constructor(id, x, y, z, o) { Object.assign(this, { id, x, y, z, vida: 20, vel: 0.23, arm: 0, altura: 2, vivo: true, nomeada: false }, o) }
  isAlive() { return this.vivo } isRemoved() { return false } isSpectator() { return false }
  hasCustomName() { return this.nomeada } getType() { return this.id }
  getX() { return this.x } getY() { return this.y } getZ() { return this.z } getBbHeight() { return this.altura }
  getHealth() { return this.vida } getArmorValue() { return this.arm } getAttributeValue() { return this.vel }
  distanceToSqr(v) { return (v.c[0] - this.x) ** 2 + (v.c[1] - this.y) ** 2 + (v.c[2] - this.z) ** 2 }
  getName() { return { getString: () => this.id.split(':')[1] } }
}
class Jogador extends Viva {}
class Falso extends Jogador { constructor(nome) { super('minecraft:player', 0, 0, 0); this.n = nome } getGameProfile() { return { getName: () => this.n } } }
class ComDono extends Viva { getOwnerUUID() { return this.dono || null } }
class Zumbi extends Viva {}
const Inimigo = { [Symbol.hasInstance]: e => e instanceof Zumbi || (e && e.hostil === true) }
class Bala { isAmmoOfGun(g, s) { return g.cal === s.tag.getString('AmmoId') } getAmmoId(s) { return s.tag.getString('AmmoId') } }
class CaixaBala {
  isAllTypeCreative(s) { return s.tag.getBoolean('AllTypeCreative') } isCreative(s) { return s.tag.getBoolean('Creative') }
  isAmmoBoxOfGun(g, s) { return g.cal === s.tag.getString('AmmoId') } getAmmoId(s) { return s.tag.getString('AmmoId') }
  getAmmoCount(s) { return s.tag.getInt('AmmoCount') } setAmmoCount(s, n) { s.tag.putInt('AmmoCount', n) }
}
const BALA = new Bala(), CAIXA = new CaixaBala()
const bala = (cal, n, max) => new Pilha('tacz:ammo', n, { AmmoId: cal }, { item: BALA, max: max || 64 })
const caixa = (cal, n, extra) => new Pilha('tacz:ammo_box', 1, Object.assign({ AmmoId: cal, AmmoCount: n }, extra), { item: CAIXA, max: 1 })
const quedas = []

const s = carrega(['startup_scripts/torre_monitoramento.js', 'server_scripts/torre_monitoramento.js'], { java: {
  'net.minecraft.world.phys.Vec3': Vec3,
  'net.minecraft.core.Direction$Axis': EIXO,
  'net.minecraft.world.entity.LivingEntity': Viva,
  'net.minecraft.world.entity.player.Player': Jogador,
  'net.minecraftforge.common.util.FakePlayer': Falso,
  'net.minecraft.world.entity.OwnableEntity': ComDono,
  'net.minecraft.world.entity.monster.Enemy': Inimigo,
  'net.minecraft.world.entity.monster.Zombie': Zumbi,
  // como no jogo: e.getType() do KubeJS é texto, e o registro não acha nada com ele
  'net.minecraftforge.registries.ForgeRegistries': { ENTITY_TYPES: { getKey: () => null } },
  'com.tacz.guns.api.item.IAmmo': Bala,
  'com.tacz.guns.api.item.IAmmoBox': CaixaBala,
  'net.minecraft.world.item.ItemStack': Pilha,
  'net.minecraft.nbt.CompoundTag': Tag,
  'net.minecraft.world.level.block.Block': { popResource: (l, p, i) => quedas.push(i) }
} })
const T = s.global.TORRE

function torre(o) {
  o = o || {}
  const traits = { municao: new Caixa(o.visiveis || 4, o.vis), municao_extra: new Caixa(8, o.ext), arma: new Caixa(4, o.armas),
    upgrade_ia: new Caixa(1), upgrade_alcance: new Caixa(1), upgrade_eficiencia: new Caixa(1), upgrade_reparo: new Caixa(1) }
  Object.keys(o.upg || {}).forEach(k => { traits[k] = new Caixa(1, [new Pilha(o.upg[k])]) })
  const m = {
    cd: new Tag(o.dados), traits,
    getTraitByName: n => (traits[n] ? { storage: traits[n] } : null),
    getPos: () => ({ getX: () => 0, getY: () => 64, getZ: () => 0, above: () => 'cima' }),
    getLevel: () => ({ getDimension: () => 'minecraft:overworld' }),
    getCustomData: () => m.cd, setCustomData: c => { m.cd = c }
  }
  return m
}
const zumbi = (x, z, o) => new Zumbi('minecraft:zombie', x, 64, z, o)
const hostil = (id, o) => new Viva(id, 0, 0, 0, Object.assign({ hostil: true }, o))

describe('categoria do alvo', () => {
  const cat = e => s.global.torreCategoria(e)
  test('jogador, passivo, morto e mob com dono nunca são alvo', () => {
    assert.equal(cat(new Jogador('minecraft:player')), 0)
    assert.equal(cat(new Viva('minecraft:villager')), 0)
    assert.equal(cat(zumbi(0, 0, { vivo: false })), 0)
    assert.equal(cat(new ComDono('x:lobo', 0, 0, 0, { hostil: true, dono: 'u' })), 0)
    assert.equal(cat(new ComDono('x:lobo', 0, 0, 0, { hostil: true })), 4)
    assert.equal(cat(null), 0)
  })
  test('zumbis, mutantes e outros', () => {
    assert.equal(cat(zumbi(0, 0)), 1)
    ;['minecraft:husk', 'minecraft:drowned', 'rottencreatures:zombie_x'].forEach(i => assert.equal(cat(hostil(i)), 1, i))
    ;['mutantmonsters:mutant_creeper', 'mutantmonsters:spider_pig', 'mutantszombies:mutant_brute'].forEach(i => assert.equal(cat(hostil(i)), 2, i))
    ;['minecraft:skeleton', 'minecraft:spider'].forEach(i => assert.equal(cat(hostil(i)), 4, i))
  })
  test('todo o Mutants & Zombies é mutante, como diz a dica do filtro', () => {
    ;['crawler', 'spitter', 'blister_zombie', 'split_head_zombie', 'zombie_brute', 'rotten_mutant'].forEach(i =>
      assert.equal(cat(hostil('mutantszombies:' + i)), 2, i))
  })
  test('filtro por bits e etiqueta de nome', () => {
    const vale = (e, f) => s.global.torreAlvoValido(e, f)
    assert.equal(vale(zumbi(0, 0), 15), true)
    assert.equal(vale(zumbi(0, 0), 14), false)
    assert.equal(vale(hostil('minecraft:spider'), 4), true)
    assert.equal(vale(zumbi(0, 0, { nomeada: true }), 7), false)
    assert.equal(vale(zumbi(0, 0, { nomeada: true }), 15), true)
  })
  test('torreEhFake só reconhece o atirador da torre', () => {
    assert.equal(s.global.torreEhFake(new Falso('[Torre]')), true)
    assert.equal(s.global.torreEhFake(new Falso('[Minecraft]')), false)
    assert.equal(s.global.torreEhFake(new Jogador('minecraft:player')), false)
  })
})

describe('geometria', () => {
  const perto = (a, b, msg) => assert.ok(Math.abs(a - b) < 1e-6, (msg || '') + ' ' + a + ' != ' + b)
  test('tmsWrap deixa o ângulo entre -180 e 180', () => {
    assert.deepEqual([190, -190, 540, 180, -180, 0].map(a => s.tmsWrap(a)), [-170, 170, 180, 180, -180, 0])
  })
  test('tmsGira anda no máximo max graus e pelo lado mais curto', () => {
    assert.equal(s.tmsGira(0, 90, 9), 9)
    assert.equal(s.tmsGira(0, 5, 9), 5)
    assert.equal(s.tmsGira(175, -175, 9), 184)
    assert.equal(s.tmsGira(-175, 175, 4), -179)
  })
  test('tmsAngulos e tmsDir são inversos', () => {
    for (let yaw = -170; yaw <= 170; yaw += 20) for (let p = -60; p <= 35; p += 19) {
      const a = s.tmsAngulos(new Vec3(1, 2, 3), new Vec3(1, 2, 3).add(s.tmsDir(yaw, p).scale(7)))
      perto(a[0], yaw, 'yaw'); perto(a[1], p, 'pitch')
    }
  })
  test('cada face mira para fora e as 4 juntas cobrem os 360 graus', () => {
    const m = torre()
    ;[[0, 0, -10], [1, 10, 0], [2, 0, 10], [3, -10, 0]].forEach(([i, x, z]) => {
      const ang = s.tmsAngulos(s.tmsPivo(m, i), s.tmsPontoAlvo(zumbi(0.5 + x, 0.5 + z)))
      assert.ok(Math.abs(s.tmsWrap(ang[0] - T.FACES[i].yaw)) < 1e-6, 'face ' + i)
    })
    for (let g = 0; g < 360; g += 3) {
      const r = g * Math.PI / 180
      const alvo = s.tmsPontoAlvo(zumbi(0.5 + 12 * Math.cos(r), 0.5 + 12 * Math.sin(r)))
      assert.ok([0, 1, 2, 3].some(i => s.tmsNoSetor(i, s.tmsAngulos(s.tmsPivo(m, i), alvo))), 'sem face em ' + g)
    }
  })
  test('tmsNoSetor respeita o limite vertical', () => {
    assert.equal(s.tmsNoSetor(2, [0, 35]), true)
    assert.equal(s.tmsNoSetor(2, [0, 90]), true)       // para baixo não há limite
    assert.equal(s.tmsNoSetor(2, [61, 50]), false)     // mas os 120 graus da face valem
    assert.equal(s.tmsNoSetor(2, [0, -61]), false)
    assert.equal(s.tmsNoSetor(0, [-150, 0]), true)
    assert.equal(s.tmsNoSetor(0, [100, 0]), false)
  })
  describe('perto da torre a arma vai até a vertical', () => {
    const m = torre(), C = [0.5, 0.5]
    // pés do zumbi a (dx, dz) do centro e dy da base da torre; devolve as faces que o pegam
    const faces = (dx, dy, dz, preso) => {
      const e = new Zumbi('minecraft:zombie', C[0] + dx, 64 + dy, C[1] + dz)
      return [0, 1, 2, 3].filter(i => s.tmsNoSetor(i, s.tmsAngulos(s.tmsPivo(m, i), s.tmsPontoAlvo(e)), s.tmsDoCentro(m, e), preso))
    }
    test('para cima, 5 blocos exatos é dentro; passou disso, 60 graus', () => {
      assert.deepEqual([faces(5, 12, 0), faces(3, 12, 4).length > 0, faces(5.01, 12, 0), faces(7, 12, 0), faces(7, 8, 0)], [[1], true, [], [], [1]])
    })
    test('para baixo, todo o chão em volta tem face, do pé da torre até 40 blocos, e as diagonais têm duas', () => {
      for (const dy of [-3, -5, -10, -15, -30]) for (let d = 0; d <= 40; d += 0.5) for (let g = 0; g < 360; g += 5) {
        const f = faces(d * Math.cos(g * Math.PI / 180), dy, d * Math.sin(g * Math.PI / 180))
        if (dy < -4 || d > 2) assert.ok(f.length > 0, [d, g, dy].join(' '))
        if (g % 90 === 45 && d >= 5) assert.equal(f.length, 2, [d, g, dy].join(' '))
      }
      assert.deepEqual([faces(7, -10, 0), faces(0, -10, 13), faces(-20, -15, 0)], [[1], [2], [3]])
    })
    test('alvo travado que vai e volta nos 35 graus, na beira do setor da face, não é solto', () => {
      const g = 58 * Math.PI / 180, x = 4.5 * Math.cos(g), z = 4.5 * Math.sin(g), tem = (dy, preso) => faces(x, dy, z, preso).includes(1)
      assert.deepEqual([tem(-4, false), tem(-3.3, false)], [true, false])      // trava com 37 graus; com 31 ela não o pegaria
      for (let dy = -4; dy <= -3.3; dy += 0.05) assert.ok(tem(dy, true), 'soltou a ' + dy)
      assert.equal(tem(-2, true), false)
    })
    test('o alvo já travado sai da regra só a 5,5', () => {
      assert.deepEqual([faces(5.4, 12, 0, true), faces(5.6, 12, 0, true)], [[1], []])
    })
    test('em volta de todo o bloco, em cima e embaixo, alguma face pega; a até 1 do centro, as quatro', () => {
      for (let d = 0; d <= 5; d += 0.25) for (let g = 0; g < 360; g += 5) for (const dy of [12, 9, 4, -6, -10]) {
        const f = faces(d * Math.cos(g * Math.PI / 180), dy, d * Math.sin(g * Math.PI / 180))
        assert.ok(f.length > 0, [d, g, dy].join(' '))
        if (d <= 1 && Math.abs(dy) >= 6) assert.equal(f.length, 4, [d, g, dy].join(' '))
      }
    })
    test('no mesmo nível os lados não mudaram: a quina colada continua sem face', () => {
      assert.deepEqual([faces(1, 0, 1), faces(4, 0, 0), faces(4, 0, 4)], [[], [1], [1, 2]])
    })
    test('quase na vertical da arma ela aponta reto e não muda de giro', () => {
      const piv = new Vec3(0, 0, 0), f = { yaw: 77 }
      assert.deepEqual([s.tmsMira(f, piv, new Vec3(0.1, 9, 0)).join(), s.tmsMira(f, piv, new Vec3(0, -9, -0.1)).join()], ['77,-90', '77,90'])
      perto(s.tmsMira(f, piv, new Vec3(0.2, 9, 0))[0], -90)
    })
  })
  test('tmsNota: perto, vida, velocidade e armadura', () => {
    const forte = zumbi(0, 0, { vida: 100 }), rapido = zumbi(0, 0, { vel: 0.5 }), blindado = zumbi(0, 0, { arm: 20 })
    assert.ok(s.tmsNota(forte, 0, 4) > s.tmsNota(rapido, 0, 9))
    assert.ok(s.tmsNota(forte, 1, 200) > s.tmsNota(rapido, 1, 1))
    assert.ok(s.tmsNota(rapido, 2, 200) > s.tmsNota(forte, 2, 1))
    assert.ok(s.tmsNota(blindado, 3, 200) > s.tmsNota(forte, 3, 1))
  })
})

describe('munição', () => {
  const g9 = { cal: 'tacz:9mm' }
  const ids = c => c.s.map(p => (p.isEmpty() ? 0 : p.n))
  test('tmsMunicaoServe', () => {
    assert.deepEqual([bala('tacz:9mm', 1), bala('tacz:308', 1), caixa('tacz:9mm', 5), caixa('tacz:308', 5), caixa('tacz:9mm', 0, { Creative: true }),
      caixa('', 0, { AllTypeCreative: true }), new Pilha('minecraft:dirt')].map(p => s.tmsMunicaoServe(g9, p)), [1, 0, 3, 0, 2, 2, 0])
  })
  test('tmsContaBalas soma soltas e caixas do calibre; criativa é infinita', () => {
    assert.equal(s.tmsContaBalas(torre({ vis: [bala('tacz:9mm', 10), bala('tacz:308', 7)], ext: [caixa('tacz:9mm', 90)] }), g9), 100)
    assert.equal(s.tmsContaBalas(torre({ vis: [caixa('tacz:9mm', 0, { Creative: true })] }), g9), 99999)
  })
  test('tmsTiraBalas gasta primeiro dos escondidos e nunca tira mais do que tem', () => {
    const m = torre({ vis: [bala('tacz:9mm', 10), bala('tacz:308', 7)], ext: [bala('tacz:9mm', 5), caixa('tacz:9mm', 20)] })
    assert.equal(s.tmsTiraBalas(m, g9, 22), 22)
    assert.equal(m.traits.municao.s[0].n, 10)
    assert.equal(s.tmsTiraBalas(m, g9, 100), 13)
    assert.equal(s.tmsTiraBalas(m, g9, 1), 0)
    assert.equal(m.traits.municao.s[1].n, 7)
  })
  test('tmsArrumaMunicao não cria nem perde bala, para qualquer mistura', () => {
    let semente = 7
    const r = n => { semente = (semente * 1103515245 + 12345) % 2147483648; return semente % n }
    const cal = [['tacz:9mm', 64], ['tacz:308', 48], ['tacz:338', 30]]
    for (let caso = 0; caso < 300; caso++) {
      const novo = () => { if (r(3) === 0) return Pilha.EMPTY; const c = cal[r(3)]; return bala(c[0], 1 + r(c[1]), c[1]) }
      const m = torre({ vis: [0, 0, 0, 0].map(novo), ext: [0, 0, 0, 0, 0, 0, 0, 0].map(novo) })
      const soma = () => { const o = {}; m.traits.municao.s.concat(m.traits.municao_extra.s, quedas).forEach(p => { if (!p.isEmpty()) { const k = p.tag.getString('AmmoId'); o[k] = (o[k] || 0) + p.n } }); return o }
      quedas.length = 0
      const antes = soma()
      s.tmsArrumaMunicao(m)
      assert.deepEqual(soma(), antes, 'caso ' + caso)
      for (let g = 0; g < 4; g++) {
        const grupo = [m.traits.municao.s[g], m.traits.municao_extra.s[g], m.traits.municao_extra.s[g + 4]].filter(p => !p.isEmpty())
        assert.ok(new Set(grupo.map(p => p.tag.getString('AmmoId'))).size <= 1, 'grupo com dois calibres')
        if (grupo.length) assert.ok(!m.traits.municao.s[g].isEmpty(), 'visível vazio com bala escondida')
      }
      const depois = ids(m.traits.municao).concat(ids(m.traits.municao_extra))
      s.tmsArrumaMunicao(m)
      assert.deepEqual(ids(m.traits.municao).concat(ids(m.traits.municao_extra)), depois, 'segunda arrumação mudou algo')
    }
  })
  test('tmsArrumaMunicao deixa meia pilha no visível e migra a torre antiga de 9 slots', () => {
    const m = torre({ vis: [bala('tacz:9mm', 64)] })
    s.tmsArrumaMunicao(m)
    assert.deepEqual([ids(m.traits.municao)[0], ids(m.traits.municao_extra)[0]], [32, 32])
    const velha = torre({ visiveis: 9, vis: [null, null, null, null, null, null, null, null, bala('tacz:9mm', 50)] })
    s.tmsArrumaMunicao(velha)
    assert.equal(velha.traits.municao.s[8].isEmpty(), true)
    assert.equal(s.tmsBalasGrupo(velha, 0), 50)
  })
  test('tmsMunicaoMudou só acusa mudança de verdade', () => {
    const m = torre({ vis: [bala('tacz:9mm', 10)] }), rt = {}
    assert.equal(s.tmsMunicaoMudou(m, rt), true)
    // slot vazio: o jogo devolve sempre o mesmo ItemStack.EMPTY; a Pilha.EMPTY do teste é nova a cada leitura, mas fica no slot
    assert.equal(s.tmsMunicaoMudou(m, rt), false)
    m.traits.municao.s[0].n = 11
    assert.equal(s.tmsMunicaoMudou(m, rt), true)
  })
  test('tmsCompletaRecarga aplica a economia', () => {
    const arma = { cal: 'tacz:9mm', n: 0 }
    const ig = { getCurrentAmmoCount: g => g.n, setCurrentAmmoCount: (g, n) => { g.n = n } }
    const m = torre({ vis: [bala('tacz:9mm', 60)] })
    const rt = { faces: [{ info: { ig, cap: 30 } }], upg: { economia: 0.5 } }
    s.tmsCompletaRecarga(m, rt, 0, arma)
    assert.equal(arma.n, 30)
    assert.equal(m.traits.municao.s[0].n, 45)
    arma.n = 0; m.traits.municao.s[0].n = 5
    s.tmsCompletaRecarga(m, rt, 0, arma)
    assert.equal(arma.n, 10)
  })
})

describe('upgrades, desgaste e configuração', () => {
  test('tmsUpgrades', () => {
    assert.deepEqual(simples(s.tmsUpgrades(torre())), { ia: false, alcance: 0, nivelAlcance: 0, economia: 0, reparo: false })
    assert.deepEqual(simples(s.tmsUpgrades(torre({ upg: { upgrade_ia: 'kubejs:upgrade_torre_ia', upgrade_alcance: 'kubejs:upgrade_torre_alcance_2',
      upgrade_eficiencia: 'kubejs:upgrade_torre_eficiencia_3', upgrade_reparo: 'kubejs:upgrade_torre_reparo' } }))),
    { ia: true, alcance: 16, nivelAlcance: 2, economia: 0.45, reparo: true })
  })
  test('tmsDesgaste fica entre 0 e o dano atual', () => {
    const g = new Pilha('tacz:modern_kinetic_gun', 1, {}, { dano: 10, maxDano: 100 })
    assert.equal(s.tmsDesgaste(g, 4), 4)
    assert.equal(s.tmsDesgaste(g, 50), 10)
    g.dano = 3
    assert.equal(s.tmsDesgaste(g, 0), 3)
    assert.equal(s.tmsDesgaste(g, -9), 0)
    assert.equal(g.tag.contains('TorreDesgaste'), false)
  })
  test('tmsRepara conserta só o desgaste da torre e guarda a reserva de FE', () => {
    const g = new Pilha('tacz:modern_kinetic_gun', 1, { TorreDesgaste: 2 }, { dano: 10, maxDano: 100 })
    const m = torre({ armas: [g] })
    const rt = { faces: [{}, {}, {}, {}] }
    const fe = { n: 2250, getEnergyStored: () => fe.n, extractEnergy: q => { fe.n -= q } }
    s.tmsRepara(m, rt, fe); assert.deepEqual([g.dano, rt.reparo, rt.pendente, fe.n], [9, 2, 1, 2150])
    s.tmsRepara(m, rt, fe); assert.deepEqual([g.dano, rt.reparo, rt.pendente], [8, 2, 0])
    s.tmsRepara(m, rt, fe); assert.deepEqual([g.dano, rt.reparo], [8, 1])
    g.dano = 9; g.tag.putInt('TorreDesgaste', 1); fe.n = 2050
    s.tmsRepara(m, rt, fe); assert.deepEqual([g.dano, rt.reparo, rt.pendente], [9, 3, 1])
  })
  test('tmsCfg tem padrões e torreMudaCfg zera a prioridade sem IA', () => {
    const m = torre()
    assert.deepEqual(simples(s.tmsCfg(m)), { on: 1, faces: 15, prio: 0, rs: 0, filtro: 15, ia: 0 })
    s.global.torreMudaCfg(m, c => { c.putInt('prio', 2); c.putInt('rs', 1) })
    assert.deepEqual([s.tmsCfg(m).prio, s.tmsCfg(m).rs], [0, 1])
    s.global.torreMudaCfg(m, c => { c.putInt('ia', 1); c.putInt('prio', 2) })
    assert.equal(s.tmsCfg(m).prio, 2)
  })
  test('tmsHex completa com zeros e aceita coordenada negativa', () => {
    assert.equal(s.tmsHex(5, 4), '0005')
    assert.equal(s.tmsHex(-1, 8), 'ffffffff')
    assert.equal(s.tmsHex(-64, 4), 'ffc0')
  })
})

describe('textos', () => {
  test('tmsNum, tmsK e tmsCorta', () => {
    assert.equal(s.tmsNum(1234567.4), '1,234,567')
    assert.deepEqual([999, 1000, 93365, 100000, 1000000].map(n => s.tmsK(n)), ['999', '1k', '93.4k', '100k', '1000k'])
    assert.equal(s.tmsCorta('Mutant Zombie Villager', 11), 'Mutant Zom.')
    assert.equal(s.tmsCorta('Zombie', 11), 'Zombie')
  })
  test('tmOpcoes marca a opção atual', () => {
    const l = s.tmOpcoes(['A', 'B'], ['x', 'y'], 1)
    assert.ok(l[1].startsWith('§e»') && !l[0].startsWith('§e»'))
  })
})
