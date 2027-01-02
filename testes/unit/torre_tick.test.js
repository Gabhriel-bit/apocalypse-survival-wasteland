// Torre de Monitoramento: o tick inteiro num mundo de mentira. O que se cobra: acerta o hostil, nunca atira com alguém
// protegido no caminho, não gasta bala nem energia que não tem, e parada custa quase nada.
const { test, describe } = require('node:test')
const assert = require('node:assert/strict')
const { carrega, Tag, Pilha, Caixa } = require('./ambiente')

const EIXO = { X: 0, Y: 1, Z: 2 }
class Vec3 {
  constructor(x, y, z) { this.c = [x, y, z] }
  get(e) { return this.c[e] }
  add(o) { return new Vec3(...this.c.map((v, i) => v + o.c[i])) }
  scale(k) { return new Vec3(...this.c.map(v => v * k)) }
}
const passos = (a, b) => Array.from({ length: 201 }, (_, i) => a.c.map((v, k) => v + (b.c[k] - v) * i / 200))
class AABB {
  constructor(...a) {
    if (a.length === 1) { const p = a[0]; a = [p.getX(), p.getY(), p.getZ(), p.getX() + 1, p.getY() + 1, p.getZ() + 1] }
    this.a = [0, 1, 2].map(i => Math.min(a[i], a[i + 3])); this.b = [0, 1, 2].map(i => Math.max(a[i], a[i + 3]))
  }
  inflate(r) { return new AABB(...this.a.map(v => v - r), ...this.b.map(v => v + r)) }
  tem(p) { return p.every((v, i) => v >= this.a[i] && v <= this.b[i]) }
  contains(v) { return this.tem(v.c) }
  clip(de, para) { const t = passos(de, para).some(p => this.tem(p)); return { isPresent: () => t } }
}
let ids = 0
class Viva {
  constructor(tipo, x, z, o) { Object.assign(this, { tipo, x, y: 64, z, vida: 20, vivo: true, id: ++ids }, o) }
  isAlive() { return this.vivo } isRemoved() { return !this.vivo } isSpectator() { return false } hasCustomName() { return false } getId() { return this.id }
  getType() { return this.tipo } getX() { return this.x } getY() { return this.y } getZ() { return this.z } getBbHeight() { return 2 } getHealth() { return this.vida }
  getEyePosition() { return new Vec3(this.x, this.y + 1.7, this.z) } getBoundingBox() { return new AABB(this.x - 0.3, this.y, this.z - 0.3, this.x + 0.3, this.y + 2, this.z + 0.3) }
  distanceToSqr(v) { return (v.c[0] - this.x) ** 2 + (v.c[1] - this.y) ** 2 + (v.c[2] - this.z) ** 2 } getName() { return { getString: () => this.tipo } }
}
class Jogador extends Viva {}
class Zumbi extends Viva {}
class Falso extends Jogador {
  constructor(lvl, uuid) { super('minecraft:player', 0, 0); this.lvl = lvl; this.uuid = uuid; this.mao = Pilha.EMPTY; this.mov = new Vec3(0, 0, 0); falso = this }
  setDeltaMovement(v) { this.mov = v }
  getLevel() { return this.lvl } getUuid() { return this.uuid } getMainHandItem() { return this.mao } setItemInHand(h, i) { this.mao = i } getEyeHeight() { return 1.62 } getAttributes() { return { getInstance: () => null, addTransientAttributeModifiers() {} } }
  setPos(x, y, z) { Object.assign(this, { x, y, z }) } setRotation(y, p) { this.rot = [y, p] } setYHeadRot() {} setOnGround() {} getGameProfile() { return { getName: () => '[Torre]' } }
}
class Bala { isAmmoOfGun() { return true } getAmmoId() { return 'tacz:9mm' } }
const ig = {
  getGunId: () => 'tacz:glock', getRPM: () => 600, useInventoryAmmo: () => false, useDummyAmmo: () => false, hasBulletInBarrel: g => g.cano, setBulletInBarrel: (g, v) => { g.cano = v },
  getCurrentAmmoCount: g => g.pente, setCurrentAmmoCount: (g, n) => { g.pente = n }, reduceCurrentAmmoCount: g => { g.pente-- },
  hasHeatData: g => g.calor !== undefined, getHeatAmount: g => g.calor, setHeatAmount: (g, v) => { g.calor = v }, isOverheatLocked: g => !!g.presa, setOverheatLocked: (g, v) => { g.presa = v }
}
const INFO = { bolt: 'OPEN_BOLT', explode: false, fireOnZero: false }
let tiros, acaso, chamadas, falso, balas
const s = carrega(['startup_scripts/torre_monitoramento.js', 'server_scripts/torre_monitoramento.js'], { java: {
  'net.minecraft.world.phys.Vec3': Vec3, 'net.minecraft.world.phys.AABB': AABB, 'net.minecraft.core.Direction$Axis': EIXO,
  'net.minecraft.world.entity.LivingEntity': Viva, 'net.minecraft.world.entity.player.Player': Jogador, 'net.minecraftforge.common.util.FakePlayer': Falso,
  'net.minecraft.world.entity.OwnableEntity': class {}, 'net.minecraft.world.entity.monster.Enemy': Zumbi, 'net.minecraft.world.entity.monster.Zombie': Zumbi,
  // como no jogo: e.getType() do KubeJS é texto, e o registro não acha nada com ele
  'net.minecraftforge.registries.ForgeRegistries': { ENTITY_TYPES: { getKey: () => null } },
  'net.minecraftforge.common.util.FakePlayerFactory': { get: (l, perfil) => new Falso(l, perfil.id) },
  'com.mojang.authlib.GameProfile': class { constructor(id) { this.id = id } },
  // tacz-durability: o limite é o dano máximo da arma, e FireOnZero libera
  'mod.cdv.gdb.DataLookup': { getModifiers: g => (g.maxDano ? { preventFiring: () => INFO.fireOnZero } : null) },
  'java.util.UUID': { fromString: t => t }, 'dev.ftb.mods.ftbteams.api.FTBTeamsAPI': { api: () => ({ isManagerLoaded: () => true, getManager: () => ({ arePlayersInSameTeam: (a, b) => a === 'amiga' && b === 'dona' }) }) },
  'com.tacz.guns.api.item.IAmmo': Bala, 'com.tacz.guns.api.item.IAmmoBox': class {}, 'com.tacz.guns.api.item.IGun': { getIGunOrNull: g => (g.arma ? ig : null) },
  'com.tacz.guns.api.TimelessAPI': { getCommonGunIndex: () => ({ isPresent: () => true, get: () => ({ getBulletData: () => ({ getExplosionData: () => ({ isExplode: () => INFO.explode }) }),
    getGunData: () => ({ getAmmoId: () => 'tacz:9mm', getBolt: () => INFO.bolt, getReloadData: () => ({ getFeed: () => ({ getEmptyTime: () => 2 }) }), getBoltActionTime: () => 1, getDrawTime: () => 0.5 }) }) }) },
  'com.tacz.guns.util.AttachmentDataUtils': { getAmmoCountWithAttachment: () => 10 },
  'com.tacz.guns.api.entity.IGunOperator': { fromLivingEntity: fp => ({ initialData() {}, draw() {}, shoot: () => {
    const g = fp.mao, r = acaso ? acaso(g) : 'SUCCESS'
    chamadas++
    // como no TaCZ: SUCCESS sai antes, e o tacz-durability cancela a bala da arma gasta sem mudar a resposta
    if (r === 'SUCCESS' && (INFO.fireOnZero || !g.maxDano || g.dano !== g.maxDano)) {
      if (g.cano) g.cano = false; else g.pente--
      if (INFO.desgasta) g.dano += INFO.desgasta
      tiros.push(fp.rot); balas.push({ de: new Vec3(fp.x, fp.y + 1.62 - 0.1, fp.z), rot: fp.rot, mov: fp.mov }); s.dispara('TimelessGunEvents.gunFirePost', { getShooter: () => fp })
    }
    return r } }) },
  'net.minecraft.world.level.ClipContext': class { constructor(a, b) { this.a = a; this.b = b } },
  'net.minecraft.world.phys.HitResult$Type': { MISS: 0 },
  'net.minecraft.world.item.ItemStack': Pilha, 'net.minecraft.nbt.CompoundTag': Tag
} })
const T = s.global.TORRE, E = T.E, SUL = [...T.FACES].findIndex(f => f.dz === 1)
let lugar = 0

function mundo(o) {
  o = Object.assign({ fe: 100000, balas: 64, pente: 10, cfg: {} }, o)
  tiros = []; balas = []; acaso = null; chamadas = 0; INFO.desgasta = 0; Object.assign(INFO, { bolt: 'OPEN_BOLT', explode: false, fireOnZero: false }, o.info)
  const X = 100 * ++lugar, w = { ents: [], blocos: new Set(), t: 0, sinal: false, fe: o.fe, buscas: 0, gravou: 0, jogadores: [], lvl: null, X }
  const lvl = { getServer: () => ({ getTickCount: () => w.t, players: w.jogadores }), getDimension: () => 'minecraft:overworld', hasNeighborSignal: () => w.sinal,
    getBlockState: p => ({ isAir: () => !w.blocos.has(p.k), getCollisionShape: () => ({ isEmpty: () => false }) }),
    clip: c => { const bate = passos(c.a, c.b).some(p => w.blocos.has(p.map(Math.floor).join())); return { getType: () => (bate ? 1 : 0) } },
    getEntitiesOfClass: (c, caixa, f) => { w.buscas++; const l = w.ents.filter(e => caixa.tem([e.x, e.y, e.z]) || caixa.tem([e.x, e.y + 1, e.z])).filter(f); return { size: () => l.length, get: i => l[i] } } }
  w.lvl = lvl
  const pos = (x, y, z) => ({ k: [x, y, z].join(), getX: () => x, getY: () => y, getZ: () => z, above: () => 0, offset: (a, b, c) => pos(x + a, y + b, z + c) })
  w.arma = Object.assign(new Pilha('tacz:modern_kinetic_gun', 1, { a: 1 }), { arma: true, getAttributeModifiers: () => ({ keySet: () => [] }), equals(x) { return x === this }, pente: o.pente, cano: false, maxDano: 1000, max: 1 }, o.gun)
  const cx = n => new Caixa(n), tr = { municao: cx(4), municao_extra: cx(8), arma: cx(4), upgrade_ia: cx(1), upgrade_alcance: cx(1), upgrade_eficiencia: cx(1), upgrade_reparo: cx(1),
    energy: { getEnergyStored: () => w.fe, extractEnergy: n => { assert.ok(w.fe >= n, 'gastou energia que não tinha'); w.fe -= n; return n }, getMaxEnergyStored: () => 1e6 } }
  if (!o.semArma) tr.arma.s[SUL] = w.arma
  if (o.balas) tr.municao.s[0] = new Pilha('tacz:ammo', o.balas, null, { item: new Bala() })
  const p0 = pos(X, 64, 0)
  w.m = { cd: new Tag({ cfg: Object.assign({}, o.cfg) }), getPos: () => p0, getLevel: () => lvl, getTraitByName: n => (tr[n] ? { storage: tr[n] } : null), getCustomData: () => w.m.cd, setCustomData: c => { w.m.cd = c; w.gravou++ } }
  w.balas = () => tr.municao.total() + tr.municao_extra.total() + w.arma.pente + (w.arma.cano ? 1 : 0)
  w.poe = (C, dx, z, o2) => { const e = new C(C === Zumbi ? 'minecraft:zombie' : C === Jogador ? 'minecraft:player' : 'minecraft:villager', X + 0.5 + dx, z, o2); w.ents.push(e); return e }
  w.reparo = () => { tr.upgrade_reparo.s[0] = new Pilha('kubejs:upgrade_torre_reparo', 1) }
  w.alcance = n => { tr.upgrade_alcance.s[0] = new Pilha('kubejs:upgrade_torre_alcance_' + n / 8, 1) }
  w.parede = (z, h) => { for (let y = 64; y < 64 + (h || 4); y++) for (let x = -3; x <= 3; x++) w.blocos.add([X + x, y, z].join()) }
  w.roda = n => { for (let i = 0; i < n; i++) { w.t++; s.tmsTick(w.m) } }
  w.estado = () => s.tmsRt(w.m).faces[SUL].estado
  return w
}

describe('alvo e segurança', () => {
  test('atira no zumbi, com a mira a menos de 3 graus dele, e para quando ele morre', () => {
    const w = mundo(), z = w.poe(Zumbi, 2, 10)
    w.roda(60)
    assert.ok(tiros.length > 5)
    const certo = s.tmsAngulos(s.tmsPivo(w.m, SUL), s.tmsPontoAlvo(z))
    tiros.forEach(r => assert.ok(Math.abs(r[0] - certo[0]) <= 3 && Math.abs(r[1] - certo[1]) <= 3))
    z.vivo = false; const n = tiros.length; w.roda(40)
    assert.equal(tiros.length, n)
  })
  test('cada tiro que sai vira um aviso de clarão para quem está por perto, no mesmo mundo', () => {
    const w = mundo(), jogador = (dist, lvl) => ({ recebeu: [], getLevel: () => lvl, getX: () => w.X + dist, getY: () => 64, getZ: () => 0, sendData(canal, d) { this.recebeu.push([canal, d]) } })
    const perto = jogador(40, w.lvl), longe = jogador(60, w.lvl), outro = jogador(5, {})
    w.jogadores.push(perto, longe, outro); w.poe(Zumbi, 2, 10); w.roda(60)
    assert.ok(tiros.length > 5)
    assert.equal(perto.recebeu.length, tiros.length)
    assert.equal(JSON.stringify(perto.recebeu[0]), JSON.stringify([T.CANAL_TIRO, { x: w.X, y: 64, z: 0, f: SUL }]))
    assert.equal(longe.recebeu.length + outro.recebeu.length, 0)
  })
  test('infectado de elite com Knocking empurra o atirador falso: as balas seguintes saem sem herdar o empurrão', () => {
    const w = mundo(); w.poe(Zumbi, 0, 10); w.roda(50); assert.ok(balas.length > 0)
    falso.mov = new Vec3(-7.44, 0.4, 6.69)
    const n = balas.length; w.roda(30)
    assert.ok(balas.length > n)
    balas.slice(n).forEach(b => assert.equal(Math.hypot(...b.mov.c), 0))
  })
  test('zumbi colado na torre: a bala nasce fora do corpo dele e vai para dentro', () => {
    ;[1.3, 1.45, 1.6].forEach(z => {
      const w = mundo(), e = w.poe(Zumbi, 0, z), cx = e.getBoundingBox(); w.roda(60)
      assert.ok(balas.length > 5, 'colado a ' + z)
      balas.forEach(b => {
        assert.ok(!cx.contains(b.de), 'nasceu dentro, a ' + z)
        assert.ok(cx.clip(b.de, b.de.add(s.tmsDir(...b.rot).scale(4))).isPresent(), 'passou ao lado, a ' + z)
      })
    })
  })
  test('zumbi colado e bloco em cima da torre: sem saída por cima, atira do cano como antes', () => {
    const w = mundo(); w.poe(Zumbi, 0, 1.3); w.blocos.add([w.X, 65, 0].join()); w.roda(60)
    assert.ok(balas.length > 5)
    balas.forEach(b => assert.ok(b.de.c[1] < 65.02 || b.de.c[2] > 1))
  })
  test('jogador, aldeão, zumbi fora do alcance, atrás da torre ou atrás da parede: nenhum tiro', () => {
    ;[w => w.poe(Jogador, 0, 8), w => w.poe(Viva, 0, 8), w => w.poe(Zumbi, 0, 18), w => w.poe(Zumbi, 0, -8), w => { w.poe(Zumbi, 0, 10); w.parede(5) }].forEach((f, i) => {
      const w = mundo(); f(w); w.roda(100); assert.equal(tiros.length, 0, 'caso ' + i)
    })
  })
  test('com um protegido no caminho não atira, mas atira em outro zumbi livre', () => {
    const w = mundo(); w.poe(Zumbi, 0, 10); w.poe(Jogador, 0, 6)
    w.roda(120); assert.equal(tiros.length, 0)
    const livre = w.poe(Zumbi, 7, 9), yaw = s.tmsAngulos(s.tmsPivo(w.m, SUL), s.tmsPontoAlvo(livre))[0]
    w.roda(60); assert.ok(tiros.length > 0 && tiros.every(r => Math.abs(r[0] - yaw) <= 3))
  })
  test('alguém que entra na linha com a torre atirando: ela para em até 5 ticks', () => {
    const w = mundo(); w.poe(Zumbi, 0, 12); w.roda(50); assert.ok(tiros.length > 0)
    const j = w.poe(Jogador, 0, 6); w.roda(5); const n = tiros.length; w.roda(30); assert.equal(tiros.length, n)
    j.x += 20; w.roda(60); assert.ok(tiros.length > n)
  })
  test('zumbi em cima do centro: atira quase reto, não fica girando, e a bala passa a menos de meio corpo dele', () => {
    const w = mundo(), z = w.poe(Zumbi, 0, 0.5, { y: 74 }); w.roda(60)
    assert.ok(tiros.length > 5)
    const piv = s.tmsPivo(w.m, SUL), alvo = s.tmsPontoAlvo(z), d = alvo.c[1] - piv.c[1]
    tiros.forEach(r => { const p = piv.add(s.tmsDir(r[0], r[1]).scale(d / -Math.sin(r[1] * Math.PI / 180))); assert.ok(Math.hypot(p.c[0] - alvo.c[0], p.c[2] - alvo.c[2]) < 0.3, r.join()) })
    const giro = s.tmsRt(w.m).faces[SUL].yaw; w.roda(30); assert.equal(s.tmsRt(w.m).faces[SUL].yaw, giro)
  })
  test('zumbi que vai e volta na linha dos 5 blocos: a torre não solta o alvo', () => {
    const w = mundo({ pente: 500 }), z = w.poe(Zumbi, 0, 5.3, { y: 76 }); w.roda(30)      // pente grande: ao recarregar ela sempre solta o alvo
    const f = s.tmsRt(w.m).faces[SUL]; assert.ok(f.alvo)
    for (let i = 0; i < 100; i++) { z.z = 0.5 + 5.05 + 0.3 * Math.sin(i / 4); w.roda(1); assert.ok(f.alvo, 'soltou no tick ' + i) }
  })
  test('torre no alto, zumbi no chão a 7, 13 e 20 blocos: atira, e a bala passa a menos de meio corpo dele', () => {
    ;[[7, 54], [13, 54], [20, 49]].forEach(([d, y]) => {
      const w = mundo(); w.alcance(24); const z = w.poe(Zumbi, 0, 0.5 + d, { y }); w.roda(60)
      assert.ok(tiros.length > 5, 'a ' + d)
      const piv = s.tmsPivo(w.m, SUL), alvo = s.tmsPontoAlvo(z), v = alvo.c.map((n, i) => n - piv.c[i]), L = Math.hypot(...v)
      tiros.slice(1).forEach(r => { const p = piv.add(s.tmsDir(r[0], r[1]).scale(L)); assert.ok(Math.hypot(...p.c.map((n, i) => n - alvo.c[i])) < 0.3, r.join()) })
    })
  })
  test('zumbi que anda do pé da torre até 15 blocos e volta: nunca é solto', () => {
    const w = mundo({ pente: 900 }); w.alcance(8); const z = w.poe(Zumbi, 0, 1.35, { y: 54 }); w.roda(30)
    const f = s.tmsRt(w.m).faces[SUL]; assert.ok(f.alvo)
    for (let i = 0; i <= 240; i++) { z.z = 1.35 + 14.15 * (1 - Math.abs(1 - i / 120)); w.roda(1); assert.ok(f.alvo, 'soltou a ' + z.z) }
  })
  test('para baixo longe da torre, peito tapado e olhos à vista: nenhum tiro', () => {
    const w = mundo(), z = w.poe(Zumbi, 0, 7.5, { y: 54 }); z.getEyePosition = () => new Vec3(z.x, 64.5, z.z)
    for (const x of [-1, 0, 1]) for (const d of [4, 5, 6, 7, 8]) w.blocos.add([w.X + x, 57, d].join())
    w.roda(60); assert.equal(tiros.length, 0)
  })
  test('uma horda escondida mais perto não impede de atirar em quem está à vista', () => {
    const w = mundo(); for (let i = 0; i < 20; i++) w.poe(Zumbi, 0, 2 + i / 10, { y: 54 })
    for (let x = -3; x <= 3; x++) for (let d = 0; d <= 3; d++) w.blocos.add([w.X + x, 60, d].join())
    w.poe(Zumbi, 0, 11, { y: 56 }); w.roda(80); assert.ok(tiros.length > 5)
  })
  test('a 7 blocos, acima dos 60 graus: nenhum tiro; bloco no caminho reto: nenhum tiro', () => {
    const w = mundo(); w.poe(Zumbi, 0, 7.5, { y: 76 }); w.roda(60); assert.equal(tiros.length, 0)
    const b = mundo(); b.poe(Zumbi, 0, 0.5, { y: 74 }); for (const x of [-1, 0, 1]) for (const z of [-1, 0, 1]) b.blocos.add([b.X + x, 69, z].join()); b.roda(60); assert.equal(tiros.length, 0)
  })
  test('perdeu a linha de visão: para em até 5 ticks', () => {
    const w = mundo(); w.poe(Zumbi, 0, 12); w.roda(50); w.parede(5); w.roda(5); const n = tiros.length; w.roda(30); assert.equal(tiros.length, n)
  })
})

describe('munição, energia e arma', () => {
  test('cada tiro gasta uma bala: nada some nem nasce até o fim, e ela para sem munição', () => {
    const w = mundo({ balas: 25 }); w.poe(Zumbi, 0, 8)
    const antes = w.balas(); w.roda(1000)
    assert.deepEqual([tiros.length + w.balas(), tiros.length, w.estado()], [antes, 35, E.SEM_MUNICAO])
  })
  test('sem FE para o tiro não atira e nunca gasta o que não tem', () => {
    const w = mundo({ fe: 300 }); w.poe(Zumbi, 0, 8); w.roda(200)
    assert.ok(w.fe >= 0 && tiros.length <= 2)
    assert.match(s.global.torreTexto(w.m, 'estado'), /NO POWER/)
  })
  test('ferrolho manual: um tiro por tempo de ferrolho', () => {
    const w = mundo({ info: { bolt: 'MANUAL_ACTION' }, balas: 0 }); w.poe(Zumbi, 0, 8)
    const antes = w.balas(); w.roda(130)
    assert.ok(tiros.length >= 4 && tiros.length <= 7, tiros.length + ' tiros')
    assert.equal(tiros.length + w.balas(), antes)
  })
  test('emperrou: destrava sozinha e volta a atirar', () => {
    const w = mundo(); w.poe(Zumbi, 0, 8); let uma = true
    acaso = g => { if (uma && tiros.length === 3) { uma = false; g.tag.putBoolean('Jammed', true); return 'FORGE_EVENT_CANCEL' } return 'SUCCESS' }
    for (let i = 0; i < 80 && uma; i++) w.roda(1)
    w.roda(5); assert.deepEqual([w.estado(), tiros.length], [E.DESTRAVANDO, 3]); w.roda(60)
    assert.ok(tiros.length > 3 && !w.arma.tag.getBoolean('Jammed'))
  })
  test('tiro recusado por outro mod: tenta uma vez por segundo, não em todo tick', () => {
    const w = mundo(); w.poe(Zumbi, 0, 8); acaso = () => 'FORGE_EVENT_CANCEL'
    w.roda(230); assert.ok(chamadas >= 8 && chamadas <= 12, chamadas + ' tentativas'); assert.equal(w.estado(), E.TRAVADA)
    assert.match(s.log.error.splice(0).join(), /cancelado por outro mod/)
  })
  const perto = w => { const j = { recebeu: 0, getLevel: () => w.lvl, getX: () => w.X, getY: () => 64, getZ: () => 0, sendData() { this.recebeu++ } }; w.jogadores.push(j); return j }
  test('arma que chega ao fim atirando: o último tiro sai, e depois nem mira, nem tenta, nem gasta', () => {
    const w = mundo({ gun: { dano: 995 }, info: { desgasta: 1 } }), j = perto(w); w.poe(Zumbi, 3, 8); w.roda(60)
    const f = s.tmsRt(w.m).faces[SUL], balas = w.balas()
    assert.deepEqual([tiros.length, chamadas, j.recebeu, w.estado(), f.alvo, w.arma.dano], [5, 5, 5, E.QUEBRADA, null, 1000])
    w.roda(20); const fe = w.fe; w.roda(200)
    assert.deepEqual([tiros.length, chamadas, w.balas(), fe - w.fe, f.yaw], [5, 5, balas, 200 * T.FE.espera, T.FACES[SUL].yaw])
    assert.match(s.global.torreTexto(w.m, 'f' + SUL + 'a'), /Broken/)
  })
  test('arma gasta com o pente vazio também é Broken: não recarrega nem pede munição', () => {
    for (const balas of [64, 0]) { const w = mundo({ gun: { dano: 1000 }, pente: 0, balas }); w.poe(Zumbi, 0, 8); w.roda(100); assert.deepEqual([w.estado(), w.balas(), chamadas], [E.QUEBRADA, balas, 0]) }
  })
  test('um ponto antes do fim ela atira, e com FireOnZero atira mesmo no fim', () => {
    for (const o of [{ gun: { dano: 999 } }, { gun: { dano: 1000 }, info: { fireOnZero: true } }, { gun: { dano: 0, maxDano: 0 } }]) { const w = mundo(o); w.poe(Zumbi, 0, 8); w.roda(50); assert.ok(tiros.length > 5) }
  })
  test('Auto Repair: conserta, só volta com o que promete e atira de novo sozinha, sem ligar e desligar a cada ponto', () => {
    const w = mundo({ gun: { dano: 995 }, info: { desgasta: 1 } }); w.arma.tag.putInt(T.DESGASTE, 300); w.reparo(); w.poe(Zumbi, 0, 8)
    let mudou = 0, antes = null, volta = null
    for (let i = 0; i < 600; i++) {
      w.roda(1); const e = w.estado(), fora = e === E.REPARANDO || e === E.QUEBRADA
      if (antes !== null && fora !== antes) { mudou++; if (!fora) { volta = volta || w.arma.dano } }
      antes = fora
    }
    assert.ok(volta <= 1000 - T.REPARO.volta && volta > 1000 - T.REPARO.volta - 3, 'voltou com ' + volta)
    assert.ok(mudou >= 2 && mudou <= 12, mudou + ' mudanças em 30 s')
    assert.ok(tiros.length > 30 && tiros.length < 600 / T.REPARO.intervalo + 10, tiros.length + ' tiros')
  })
  test('Auto Repair sem nada para consertar (o desgaste veio de fora) ou sem FE de folga: Broken', () => {
    const fora = mundo({ gun: { dano: 1000 } }); fora.reparo(); fora.poe(Zumbi, 0, 8); fora.roda(200)
    assert.deepEqual([fora.estado(), fora.arma.dano, chamadas], [E.QUEBRADA, 1000, 0])
    const seca = mundo({ gun: { dano: 1000 }, fe: 2050 }); seca.arma.tag.putInt(T.DESGASTE, 50); seca.reparo(); seca.poe(Zumbi, 0, 8); seca.roda(50)
    assert.deepEqual([seca.estado(), seca.arma.dano], [E.QUEBRADA, 1000])
    seca.fe = 50000; seca.roda(10); assert.equal(seca.estado(), E.REPARANDO); seca.roda(120); assert.ok(tiros.length > 0)
  })
  test('pouco desgaste da torre: volta assim que não há mais o que consertar', () => {
    const w = mundo({ gun: { dano: 1000 } }); w.arma.tag.putInt(T.DESGASTE, 3); w.reparo(); w.poe(Zumbi, 0, 8); w.roda(60)
    assert.equal(w.arma.dano, 997); assert.ok(tiros.length > 0)
  })
  test('trocar a arma gasta por uma boa: atira logo', () => {
    const w = mundo({ gun: { dano: 1000 } }); w.poe(Zumbi, 0, 8); w.roda(40); assert.equal(w.estado(), E.QUEBRADA)
    const boa = Object.assign(new Pilha('tacz:modern_kinetic_gun', 1, { a: 1 }), { arma: true, getAttributeModifiers: () => ({ keySet: () => [] }), equals(x) { return x === this }, pente: 10, cano: false, maxDano: 1000, max: 1 })
    w.m.getTraitByName('arma').storage.s[SUL] = boa; w.roda(40); assert.ok(tiros.length > 0)
  })
  test('calor não trava a arma na torre; arma explosiva não é aceita', () => {
    const w = mundo({ gun: { calor: 50, presa: true } }); w.poe(Zumbi, 0, 8); w.roda(50)
    assert.deepEqual([w.arma.calor, w.arma.presa, tiros.length > 0], [0, false, true])
    const x = mundo({ info: { explode: true } }); x.poe(Zumbi, 0, 8); x.roda(60)
    assert.deepEqual([tiros.length, x.estado()], [0, E.NAO_ACEITA])
  })
  test('tirar a arma do slot solta o atirador falso; bloco encostado fecha a face', () => {
    const w = mundo(); w.poe(Zumbi, 0, 8); w.roda(40)
    const f = s.tmsRt(w.m).faces[SUL]; w.m.getTraitByName('arma').storage.s[SUL] = Pilha.EMPTY; w.roda(1)
    assert.deepEqual([f.estado, f.fp.mao.isEmpty(), f.info], [E.SEM_ARMA, true, null])
    const b = mundo(); b.poe(Zumbi, 0, 8); b.blocos.add([b.X, 64, 1].join()); b.roda(60)
    assert.deepEqual([tiros.length, b.estado()], [0, E.OBSTRUIDA])
  })
})

describe('liga, desliga e custo parada', () => {
  test('redstone: sempre, só com sinal, só sem sinal; e a face desligada na tela', () => {
    const f = (cfg, sinal) => { const w = mundo({ cfg }); w.sinal = sinal; w.poe(Zumbi, 0, 8); w.roda(50); return tiros.length > 0 }
    assert.deepEqual([[0, false], [0, true], [1, false], [1, true], [2, false], [2, true]].map(([rs, sin]) => f({ rs }, sin)), [true, true, false, true, true, false])
    assert.equal(f({ on: 0 }), false)
    assert.equal(f({ faces: 15 & ~(1 << SUL) }), false)
  })
  test('parada: uma busca de entidades a cada 10 ticks e nenhuma mensagem para o cliente', () => {
    const w = mundo(); w.roda(60); const b = w.buscas, g = w.gravou, fe = w.fe
    w.roda(200)
    assert.deepEqual([w.buscas - b, w.gravou - g, fe - w.fe], [20, 0, 200 * T.FE.espera])
  })
  test('mudar algo na tela vale no tick seguinte, mesmo com a torre parada', () => {
    const w = mundo(); w.roda(61); s.global.torreMudaCfg(w.m, c => c.putInt('on', 0)); w.roda(1)
    assert.match(s.global.torreTexto(w.m, 'estado'), /OFF/)
  })
  test('só o dono, o time dele e o admin no criativo abrem; torre sem dono é de todos', () => {
    const j = (u, op) => ({ getUuid: () => u, hasPermissions: () => !!op, isCreative: () => !!op }), w = mundo()
    assert.equal(s.tmsPode(w.m, j('x')), true)
    w.m.cd.putString('dono', 'dona'); w.m.cd.putString('donoNome', 'Ana')
    assert.deepEqual([j('dona'), j('amiga'), j('x'), j('x', true), null].map(p => s.tmsPode(w.m, p)), [true, true, false, true, false])
    let fechou = false; const falas = []
    s.dispara('MBDMachineEvents.onOpenUI', { getEvent: () => ({ machine: w.m, player: Object.assign(j('x'), { tell: t => falas.push(String(t)) }), setCanceled: v => { fechou = v } }) })
    assert.ok(fechou && /belongs to Ana/.test(falas[0]))
  })
  test('nada disso deixou erro no registro', () => assert.deepEqual(s.log.error, []))
})
