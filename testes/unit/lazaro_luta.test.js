// Projeto Lázaro: vacinas, bússola, fases do Paciente Zero, infecção pelo golpe, prêmio da vitória, NG+ e imunidade.
const { test, describe } = require('node:test')
const assert = require('node:assert/strict')
const { carrega, simples, servidor, stages, Tag, Pilha, traduz } = require('./ambiente')

const s = carrega(['server_scripts/lazaro.js'], { java: {
  'net.minecraft.resources.ResourceLocation': class { constructor(t) { this.t = t } },
  'net.minecraftforge.registries.ForgeRegistries': { MOB_EFFECTS: { getValue: r => r.t } },
  'net.minecraft.world.phys.AABB': class { constructor(...a) { this.a = a } }
}, globais: { Item: { of: (id, nbt) => { const p = new Pilha(id, 1); p.txt = nbt; return p } } } })
const CX = 3600, CZ = -400, Y = 70

function mundo(o) {
  o = Object.assign({ hora: 1000, dados: {} }, o)
  const m = { ents: [] }
  const sv = m.sv = servidor({ hora: o.hora, dados: Object.assign({ apoc_lab_ok: true, apoc_lab_x: CX, apoc_lab_z: CZ, apoc_lab_colocado: true, apoc_lab_y: Y }, o.dados) })
  const lvl = m.lvl = { server: sv, dimension: 'minecraft:overworld', isClientSide: () => false, getLevelData: () => ({ getDayTime: () => sv.tempo, getGameTime: () => sv.tempo }),
    createEntity: id => m.ent(id), getEntitiesWithin: () => ({ size: () => m.ents.length, get: i => m.ents[i] }) }
  sv.overworld = () => lvl
  m.ent = (id, dados) => { const e = { id, x: CX, y: Y, z: CZ, level: lvl, server: sv, vivo: true, efeitos: [], persistentData: new Tag(dados), isAlive: () => e.vivo, isRemoved: () => !e.vivo, isLiving: () => true, isPlayer: () => false,
    setPos(a, b, c) { e.x = a; e.y = b; e.z = c }, teleportTo(a, b, c) { e.setPos(a, b, c) }, mergeNbt() {}, spawn() { m.ents.push(e) }, potionEffects: { add: (...a) => e.efeitos.push(a) } }; return e }
  m.jogador = (nome, x, o2) => {
    const p = Object.assign(m.ent('minecraft:player'), { username: nome, x: CX + x, stages: stages(), falas: [], itens: [], isPlayer: () => true, isCreative: () => false, tell: t => p.falas.push(String(t)),
      give: i => p.itens.push(i), removeEffect: e => { p.efeitos = p.efeitos.filter(a => a[0] !== e) }, hasEffect: e => p.efeitos.some(a => a[0] === e), addItemCooldown() {}, isShiftKeyDown: () => !!p.agachado }, o2)
    sv.players.push(p); return p
  }
  m.chefe = (vida, fase) => { const c = m.ent('mutantmonsters:mutant_zombie', { apoc_pz: true, pz_vida: vida * s.PZ_VIDA, pz_fase: fase }); m.ents.push(c); return c }
  m.lacaios = () => m.ents.filter(e => e.vivo && e.persistentData.getBoolean('apoc_pz_lacaio'))
  m.luta = (c, t) => s.lzCicloChefe(sv, lvl, c, t || 10)
  return m
}
const usa = (ev, p, item) => { let c = false; s.dispara('ItemEvents.rightClicked', { player: p, item, level: p.level, cancel: () => { c = true } }, ev); return c }

describe('vacinas', () => {
  test('tira a infecção, dá a imunidade certa, gasta 1 (menos no criativo) e marca o avanço', () => {
    ;[['kubejs:vacina_prototipo', 24000, 'vacina_usada', '20'], ['kubejs:cura_definitiva', 48000, 'cura_usada', '40']].forEach(([id, ticks, stage, min]) => {
      const p = mundo().jogador('Ana', 0), item = new Pilha(id, 2)
      p.efeitos.push(['hordes:infected', 100, 0], ['minecraft:speed', 5, 0])
      assert.equal(usa(id, p, item), true)
      assert.deepEqual(p.efeitos.map(e => [e[0], e[1]]), [['minecraft:speed', 5], ['hordes:immunity', ticks]])
      assert.deepEqual([item.n, p.stages.has(stage)], [1, true])
      assert.match(p.falas[0], new RegExp('for ' + min + ' minutes'))
      p.isCreative = () => true; usa(id, p, item); assert.equal(item.n, 1)
    })
  })
  test('imunidade permanente volta depois de morrer ou beber leite, sem repetir a cada ciclo', () => {
    const m = mundo(), p = m.jogador('Ana', 0)
    s.lzCicloJogador(m.sv, p); assert.equal(p.efeitos.length, 0)
    p.stages.add('imune_permanente')
    s.lzCicloJogador(m.sv, p); s.lzCicloJogador(m.sv, p)
    assert.deepEqual(p.efeitos.map(e => [e[0], e[1]]), [['hordes:immunity', -1]])
    p.efeitos = []; s.lzCicloJogador(m.sv, p); assert.equal(p.efeitos.length, 1)
  })
})

describe('caminho até o laboratório', () => {
  test('a bússola sai uma vez e o NBT dela aponta para as coordenadas do mundo', () => {
    const m = mundo(), p = m.jogador('Ana', 0)
    s.lzCicloJogador(m.sv, p); assert.equal(p.itens.length, 0)
    p.stages.add('lab_sinal'); s.lzCicloJogador(m.sv, p); s.lzCicloJogador(m.sv, p)
    assert.equal(p.itens.length, 1)
    assert.match(p.itens[0].txt, /LodestonePos:\{X:3600,Y:80,Z:-400\}/)
    const [, nome, lore] = /Name:'(.+?)',Lore:\['(.+?)'\]/.exec(p.itens[0].txt)
    assert.deepEqual([traduz(JSON.parse(nome).translate, []), JSON.parse(lore).text], ['Laboratory Zero Signal', 'X 3600  Z -400'])
    assert.match(p.falas[0], /X 3600, Z -400/)
  })
})

describe('Paciente Zero: fases', () => {
  test('fase 1: lacaios a cada 300 ticks, até 10 vivos', () => {
    const m = mundo(), c = m.chefe(1, 1)
    m.luta(c, 290); assert.equal(m.lacaios().length, 0)
    for (let t = 300; t <= 3000; t += 300) m.luta(c, t)
    assert.equal(m.lacaios().length, 12)       // com 9 vivos ainda chama mais 3
    m.lacaios().slice(0, 3).forEach(e => { e.vivo = false }); m.luta(c, 3300); assert.equal(m.lacaios().length, 12)
  })
  test('66%: chama 4 pústulas uma vez e fica protegido até a última morrer', () => {
    const m = mundo(), p = m.jogador('Ana', 5), longe = m.jogador('Bia', 90), c = m.chefe(0.66, 1)
    m.luta(c); m.luta(c)
    const pust = m.lacaios().filter(e => e.persistentData.getBoolean('apoc_pz_pustula'))
    assert.deepEqual([pust.length, m.lacaios().length, c.persistentData.getInt('pz_pustulas_vivas')], [4, 14, 4])
    assert.deepEqual([p.falas.length, longe.falas.length], [1, 0])
    pust.forEach((e, i) => { e.vivo = false; m.luta(c); assert.equal(c.persistentData.getInt('pz_pustulas_vivas'), 3 - i) })
    assert.equal(c.persistentData.getInt('pz_fase'), 2)
  })
  test('33%: fase 3, com força e velocidade renovadas antes de acabar', () => {
    const m = mundo(), c = m.chefe(0.33, 2)
    m.luta(c, 10); assert.deepEqual([c.persistentData.getInt('pz_fase'), m.lacaios().length], [3, 6])
    m.luta(c, 200); assert.deepEqual(simples(c.efeitos).map(e => [e[0], e[1] > 200]), [['minecraft:speed', true], ['minecraft:strength', true]])
    m.luta(c, 210); assert.equal(m.lacaios().length, 6)
  })
  test('a coleira devolve o chefe ao centro só quando passa de 40 blocos', () => {
    const m = mundo(), c = m.chefe(1, 1)
    c.x = CX + 40; m.luta(c); assert.equal(c.x, CX + 40)
    c.x = CX + 41; m.luta(c); assert.deepEqual([c.x, c.y, c.z], [CX + 0.5, Y, CZ + 0.5])
  })
  test('só o golpe do chefe na fase 3 infecta, e só jogadores', () => {
    const m = mundo(), p = m.jogador('Ana', 0), vaca = m.ent('minecraft:cow')
    const bate = (alvo, fonte) => s.global.apocLazaroDano({ getEntity: () => alvo, getSource: () => ({ getActual: () => fonte }), getAmount: () => 5, setAmount() {} })
    bate(p, m.chefe(0.5, 2)); bate(p, m.ent('minecraft:zombie')); bate(p, null); assert.equal(p.efeitos.length, 0)
    const c = m.chefe(0.3, 3); bate(p, c); bate(vaca, c)
    assert.deepEqual([p.efeitos[0].slice(0, 3), vaca.efeitos.length], [['hordes:infected', 2400, 2], 0])
  })
})

describe('depois da luta', () => {
  test('a Amostra-Mãe vai uma vez para quem está a 96 blocos e para quem matou de longe', () => {
    const m = mundo({ dados: { apoc_pz_nasceu: 0 } }), a = m.jogador('Ana', 0), b = m.jogador('Bia', 96), c = m.jogador('Caio', 97), d = m.jogador('Duda', 300)
    s.dispara('EntityEvents.death', { entity: m.chefe(0, 3), source: { player: d } })
    assert.deepEqual([a, b, c, d].map(p => [p.itens.map(i => i.id), p.stages.has('paciente_zero')]), [[['kubejs:amostra_mae'], true], [['kubejs:amostra_mae'], true], [[], false], [['kubejs:amostra_mae'], true]])
    assert.equal(m.sv.persistentData.getInt('apoc_pz_mortes'), 1)
    s.dispara('EntityEvents.death', { entity: m.chefe(0, 3), source: { player: a } }); assert.equal(a.itens.length, 2)   // quem matou de perto não ganha dobrado
  })
  test('NG+: precisa agachar, liga uma vez e gasta um protocolo só', () => {
    const m = mundo(), p = m.jogador('Ana', 0), item = new Pilha('kubejs:protocolo_tier6', 2), id = 'kubejs:protocolo_tier6'
    usa(id, p, item); assert.deepEqual([item.n, m.sv.persistentData.getBoolean('apoc_ng_plus')], [2, false])
    p.agachado = true; usa(id, p, item); usa(id, p, item)
    assert.deepEqual([item.n, m.sv.persistentData.getBoolean('apoc_ng_plus'), p.stages.has('ng_plus')], [1, true, true])
  })
})

describe('Último Amanhecer: proteções', () => {
  const ativo = { apoc_am_ativo: true, apoc_am_jogador: 'Ana', apoc_am_noites: 2 }
  test('a cama só é bloqueada durante o evento', () => {
    const cama = (m, id) => { let c = false; const p = m.jogador('Ana', 0); s.dispara('BlockEvents.rightClicked', { server: m.sv, player: p, block: { id }, cancel: () => { c = true } }); return c }
    assert.deepEqual([cama(mundo(), 'minecraft:red_bed'), cama(mundo({ dados: ativo }), 'minecraft:red_bed'), cama(mundo({ dados: ativo }), 'minecraft:chest')], [false, true, false])
  })
  test('morrer de noite zera a contagem; de dia, ou outro jogador, não', () => {
    const morre = (hora, nome) => { const m = mundo({ hora, dados: ativo }); s.dispara('EntityEvents.death', { entity: m.jogador(nome, 0), source: { player: null } }); return m.sv.persistentData.getInt('apoc_am_noites') }
    assert.deepEqual([morre(15000, 'Ana'), morre(6000, 'Ana'), morre(15000, 'Bia'), morre(23000, 'Ana')], [0, 2, 2, 2])
  })
  test('nada disso deixou erro no registro', () => assert.deepEqual(s.log.error, []))
})
