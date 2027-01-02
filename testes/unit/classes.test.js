// Classes do jogador: validação da escolha, atributos sem soma repetida, troca de classe, XP e depósito da compra de pontos.
const { test, describe } = require('node:test')
const assert = require('node:assert/strict')
const { carrega, simples, servidor, Tag, Lista, Pilha, Caixa } = require('./ambiente')

// ItemStackTransfer do LDLib: guarda e lê os espaços como o jogo
class Espacos extends Caixa {
  serializeNBT() { return new Tag({ Items: this.s.map((p, i) => ({ i, id: p.id, n: p.isEmpty() ? 0 : p.n })) }) }
  // o contêiner só mexe quando não é simulação e devolve o que não coube
  insertItem(i, p, simula) { const foto = this.s.slice(), volta = super.insertItem(i, p); if (simula) this.s = foto; return volta }
  deserializeNBT(t) { this.s = t.simples().Items.map(o => (o.n > 0 ? new Pilha(o.id, o.n) : Pilha.EMPTY)) }
}
class Mod { constructor(uuid, nome, quanto, op) { Object.assign(this, { uuid, nome, quanto, op }) } getAmount() { return this.quanto } }
const java = {
  'com.lowdragmc.lowdraglib.misc.ItemStackTransfer': Espacos,
  'net.minecraft.world.entity.ai.attributes.AttributeModifier': Mod,
  'net.minecraft.world.entity.ai.attributes.AttributeModifier$Operation': { ADDITION: '+', MULTIPLY_TOTAL: '*' },
  'net.minecraft.resources.ResourceLocation': class { constructor(id) { this.id = id } },
  'java.util.UUID': { fromString: t => t },
  'net.minecraftforge.registries.ForgeRegistries': { ATTRIBUTES: { getValue: r => r.id } }
}
const s = carrega(['startup_scripts/classes.js', 'startup_scripts/classes_tela.js', 'server_scripts/classes.js', 'server_scripts/classes_atributos.js'], { java })
const C = s.global.CLASSES

let conta = 0
function jogador(o) {
  o = o || {}
  const uuid = 'u' + (++conta), attrs = {}, chao = [], falas = []
  const inv = Object.assign(new Caixa(41, o.itens), { setChanged() {}, add(p) { if (o.cheio) return false; const i = inv.s.findIndex(q => q.isEmpty()); inv.s[i] = p.copy(); p.n = 0; return true } })
  const p = {
    uuid, getUuid: () => uuid, getUsername: () => 'Ana', persistentData: new Tag(), server: servidor({ dia: o.dia || 0 }), chao, falas, attrs, inv,
    getInventory: () => inv, getMainHandItem: () => Object.assign(new Pilha('minecraft:air', 0), { hasTag: () => false }), tell: t => falas.push(String(t)), isCreative: () => !!o.criativo, isAlive: () => true, playSound() {}, vida: 20,
    getHealth: () => p.vida, setHealth: v => { p.vida = Math.min(v, p.getMaxHealth()) },
    getMaxHealth: () => 20 + Object.values((attrs['minecraft:generic.max_health'] || { m: {} }).m).reduce((a, x) => a + x.quanto, 0),
    give: i => { inv.add(i) }, level: { getDimension: () => 'minecraft:overworld' }, block: { popItem: i => chao.push([i.id, i.n]) },
    getAttribute: id => {
      const a = attrs[id] = attrs[id] || { m: {}, fixos: 0 }
      return { getModifier: u => a.m[u] || null, removeModifier: u => { delete a.m[u] },
        addTransientModifier: x => { assert.ok(!a.m[x.uuid], 'repetido'); a.m[x.uuid] = x }, addPermanentModifier: x => { assert.ok(!a.m[x.uuid], 'repetido'); a.m[x.uuid] = x; a.fixos++ } }
    },
    experienceLevel: 0, _f: 0, totalExperience: 0, setExperienceLevels: n => { p.experienceLevel = n },
    // no jogo a barra é um float
    get experienceProgress() { return p._f }, set experienceProgress(v) { p._f = Math.fround(v) }
  }
  if (o.xp) s.clsPoeXp(p, o.xp)
  return p
}
const ligados = p => Object.values(p.attrs).reduce((n, a) => n + Object.keys(a.m).length, 0)
const pronto = (o, classe, extras) => { const p = jogador(o); assert.equal(s.clsEscolhe(p, classe || 'scavenger', extras || ['light_eater', 'camel', 'caretaker']), null); return p }

describe('definições', () => {
  test('ids, números dos modificadores e custos não se repetem nem faltam', () => {
    const linhas = simples([...C.CLASSES, ...C.EXTRAS]).flatMap(x => x.attrs)
    assert.equal(new Set(linhas.map(l => l[0])).size, linhas.length)      // o número vira o UUID salvo no mundo
    const ids = simples([...C.CLASSES, ...C.EXTRAS]).map(x => x.id)
    assert.equal(new Set(ids).size, ids.length)
    linhas.forEach(l => assert.ok(['soma', 'vezes'].includes(l[2]) && l[3] !== 0 && /^\w+:[\w.]+$/.test(l[1]), l.join()))
    assert.equal(C.maxCompras + C.PONTOS, C.EXTRAS.reduce((a, e) => a + e.custo, 0))
  })
  test('o preço nunca baixa e todo item cabe num espaço', () => {
    let antes = [0, 0, 0, 0]
    for (let n = 1; n <= C.maxCompras; n++) {
      const p = simples(C.preco(n)), agora = [p.xp, ...p.itens]
      agora.forEach((v, i) => assert.ok(Number.isInteger(v) && v >= antes[i], `compra ${n}`))
      p.itens.forEach(q => assert.ok(q <= 64, `compra ${n}`))
      antes = agora
    }
  })
})

describe('escolha', () => {
  test('clsInvalida recusa classe, extra, repetição e conta de pontos', () => {
    const f = (c, e, t, g) => s.clsInvalida(c, e, t, g)
    assert.equal(f('athlete', ['lucky', 'camel', 'brawler'], 3, true), null)
    assert.match(f('ninja', [], 3, false), /Unknown class/)
    assert.match(f('athlete', ['voar'], 3, false), /Unknown extra/)
    assert.match(f('athlete', ['lucky', 'lucky'], 3, false), /only be picked once/)
    assert.match(f('athlete', ['evasive', 'bloodthirst'], 3, false), /Not enough/)
    assert.match(f('athlete', ['lucky'], 3, true), /Spend all 3/)
    assert.equal(f('athlete', ['lucky'], 3, false), null)
  })
  test('a primeira escolha grava, dá o kit uma vez e não se repete', () => {
    const p = pronto()
    const tem = p.inv.s.filter(x => !x.isEmpty()).map(x => [x.id, x.n])
    assert.deepEqual(tem, simples(C.classe('scavenger').kit).map(k => [k[0], k[1]]))
    assert.match(s.clsEscolhe(p, 'medic', ['lucky', 'camel', 'brawler']), /already/)
    assert.equal(s.clsKit(p, 'scavenger'), false)
    assert.equal(s.clsClasse(p), 'scavenger')
  })
  test('a arma do começo vem com o carregador cheio: 17 balas na Glock 17, e a reserva continua a mesma', () => {
    const k = C.classe('marksman').kit, arma = k.find(i => i[0] == 'tacz:modern_kinetic_gun')
    assert.match(arma[2], /GunId:"tacz:glock_17"/); assert.equal(Number(/GunCurrentAmmoCount:(\d+)/.exec(arma[2])[1]), 17); assert.equal(k.find(i => i[0] == 'tacz:ammo')[1], 60)
  })
  test('toda classe começa com luz: 8 tochas, o Miner com 32 e o Electrician com 2 lanternas', () => {
    const n = id => (C.classe(id).kit.find(k => k[0] == 'minecraft:torch') || [0, 0])[1]
    assert.deepEqual(['athlete', 'marksman', 'medic', 'scavenger', 'miner', 'ex_con', 'carpenter', 'diner_cook'].map(n), [8, 8, 8, 8, 32, 8, 8, 8]); assert.ok(C.classe('electrician').kit.some(k => k[0] == 'minecraft:lantern'))
  })
  test('uma recusa não grava nem entrega nada', () => {
    const p = jogador()
    assert.match(s.clsEscolhe(p, 'medic', ['lucky']), /Spend all/)
    assert.equal(s.clsClasse(p), '')
    assert.ok(p.inv.s.every(x => x.isEmpty()) && ligados(p) === 0)
  })
  test('aplicar os atributos de novo não soma, e trocar de classe tira os de antes', () => {
    const p = pronto({}, 'medic', ['lucky', 'thick_skin', 'brawler'])
    const n = ligados(p)
    assert.equal(n, 6)
    for (let i = 0; i < 5; i++) s.clsAplica(p)
    assert.equal(ligados(p), n)
    assert.equal(p.vida, 24)
    assert.equal(p.attrs['minecraft:generic.max_health'].fixos, 1)      // o único que fica salvo
    s.clsGrava(p, 'miner', ['lucky'])
    assert.deepEqual(Object.keys(p.attrs).filter(k => Object.keys(p.attrs[k].m).length).sort(), ['attributeslib:mining_speed', 'forge:block_reach', 'minecraft:generic.luck'])
    assert.equal(p.vida, 20)      // a vida não fica acima do novo máximo
  })
  test('gastar um ponto livre: sem classe, sem pontos, repetido e certo', () => {
    assert.match(s.clsGasta(jogador(), 'lucky'), /Pick a class/)
    const p = pronto()
    assert.match(s.clsGasta(p, 'lucky'), /Not enough/)
    s.clsDados(p).putInt('comprados', 1)
    assert.match(s.clsGasta(p, 'camel'), /only be picked once/)
    assert.equal(s.clsGasta(p, 'lucky'), null)
    assert.equal(s.clsLivres(p), 0)
  })
  test('extras desconhecidos num mundo salvo são ignorados', () => {
    const p = jogador()
    s.clsDados(p).putString('extras', 'lucky,extra_removido,,camel')
    assert.deepEqual(simples(s.clsExtras(p)), ['lucky', 'camel'])
  })
})

describe('troca com o manual', () => {
  const troca = p => s.clsTroca(p, 'miner', ['evasive', 'lucky'])
  test('gasta um manual, espera 3 dias e não dá outro kit', () => {
    const p = pronto({ dia: 5 })
    assert.match(troca(p), /need a Retraining Manual/)
    p.inv.s[30] = new Pilha(C.MANUAL, 1); p.inv.s[31] = new Pilha(C.MANUAL, 1)
    const antes = p.inv.s.filter(x => !x.isEmpty() && x.id !== C.MANUAL).length
    assert.equal(troca(p), null)
    assert.equal(p.inv.s[30].isEmpty() && !p.inv.s[31].isEmpty(), true)
    assert.equal(p.inv.s.filter(x => !x.isEmpty() && x.id !== C.MANUAL).length, antes)
    assert.match(s.clsTroca(p, 'medic', ['lucky']), /in 3 days/)
    p.server.tempo += 71999; assert.match(s.clsTroca(p, 'medic', ['lucky']), /in 1 hour/)
    p.server.tempo += 1; assert.equal(s.clsTroca(p, 'medic', ['lucky']), null)
  })
  test('escolher o mesmo em outra ordem não gasta o manual', () => {
    const p = pronto()
    p.inv.s[30] = new Pilha(C.MANUAL, 1)
    assert.match(s.clsTroca(p, 'scavenger', ['caretaker', 'light_eater', 'camel']), /Nothing changed/)
    assert.equal(p.inv.s[30].n, 1)
  })
  test('voltar o relógio do mundo não prende a troca por mais de 3 dias', () => {
    const p = pronto({ dia: 900 })
    p.inv.s[30] = new Pilha(C.MANUAL, 1)
    troca(p)
    p.server.tempo = 1000
    assert.equal(s.clsEsperaTroca(p), C.ESPERA)
    p.server.tempo = 1000 + C.ESPERA
    assert.equal(s.clsEsperaTroca(p), 0)
  })
  test('texto da espera', () => {
    assert.deepEqual([1, 1000, 1001, 24000, 25000, 72000, 50000].map(t => s.clsTextoEspera(t)), ['1 hour', '1 hour', '2 hours', '1 day', '1 day and 1 hour', '3 days', '2 days and 2 hours'])
  })
})

describe('bônus por tick', () => {
  // o mod soma cansaço e, ao passar de 4, desconta 4 e gasta um ponto
  function gasta(parte, passos) {
    const reg = { antes: 0, sobra: 0 }
    let cansaco = 0, pontos = 0, entrou = 0
    passos.forEach(q => { cansaco += q; entrou += q; if (cansaco > 4) { cansaco -= 4; pontos++ } if (parte) cansaco -= s.clsEconomia(cansaco, reg, parte) })
    return { pontos, cansaco, entrou, sobra: reg.sobra }
  }
  test('Light Eater e Camel poupam 20% do que se gasta, em qualquer ritmo', () => {
    ;[[0.005], [0.1], [0.05, 0, 0, 1.5], [3.9], [0.2, 0.01, 3]].forEach(ritmo => {
      const r = gasta(0.2, Array.from({ length: 20000 }, (_, i) => ritmo[i % ritmo.length]))
      const cobrado = r.pontos * 4 + r.cansaco - r.sobra
      assert.ok(Math.abs(cobrado / r.entrou - 0.8) < 1e-6, ritmo + ': ' + cobrado / r.entrou)
      assert.ok(r.sobra < 4 && r.cansaco >= 0)
    })
  })
  // o jogo guarda o cansaço em float: o que o script devolve volta arredondado, às vezes um fio abaixo do que ele anotou
  test('com os arredondamentos do jogo também poupa 20%, e não quase tudo', () => {
    const f = Math.fround
    ;[0.03, 0.005, 0.1].forEach(passo => {
      const conta = parte => {
        const reg = { antes: 0, sobra: 0 }
        let cansaco = 0, pontos = 0
        for (let t = 0; t < 72000; t++) {
          if (t % 10 == 0) cansaco = f(cansaco + f(passo))
          if (cansaco > 4) { cansaco = f(cansaco - 4); pontos++ }
          if (parte && s.clsEconomia(cansaco, reg, parte) > 0) cansaco = f(reg.antes)
        }
        return pontos
      }
      const sem = conta(0), com = conta(0.2)
      assert.ok(Math.abs(com - sem * 0.8) <= 1, passo + ' por vez, em uma hora: ' + sem + ' pontos sem o bônus, ' + com + ' com ele')
    })
  })
  test('comer ou parar não devolve cansaço que não entrou', () => {
    const reg = { antes: 0, sobra: 0 }
    assert.equal(s.clsEconomia(0, reg, 0.2), 0)
    assert.ok(Math.abs(s.clsEconomia(1, reg, 0.2) - 0.2) < 1e-9)
    for (let i = 0; i < 10; i++) assert.equal(s.clsEconomia(reg.antes, reg, 0.2), 0)
  })
  test('Caretaker devolve pontos só do mesmo item e nunca conserta além do que gastou', () => {
    class Ferramenta {}
    const d = carrega(['startup_scripts/classes.js', 'server_scripts/classes.js'], { java: { 'net.minecraft.world.item.TieredItem': Ferramenta } })
    d.roda('CLS.J = { Gasta: [Java.loadClass("net.minecraft.world.item.TieredItem")] }')
    const novo = (dano, tipo) => Object.assign(new Pilha('x', 1), { maxDano: 100, dano, item: tipo || new Ferramenta() })
    const nada = () => Pilha.EMPTY, p = { mao: novo(10), getMainHandItem: () => p.mao, getOffhandItem: nada, getHeadArmorItem: nada, getChestArmorItem: nada, getLegsArmorItem: nada, getFeetArmorItem: nada }
    const m = {}
    d.clsDesgaste(p, m); assert.equal(p.mao.dano, 10)
    d.sorteio([0.24, 0.26, 0.1]); p.mao.dano = 13; d.clsDesgaste(p, m); assert.equal(p.mao.dano, 11)
    d.sorteio([0]); d.clsDesgaste(p, m); assert.equal(p.mao.dano, 11)
    p.mao = novo(50); d.clsDesgaste(p, m); assert.equal(p.mao.dano, 50)            // outro item no lugar
    p.mao = novo(5, {}); d.clsDesgaste(p, m); p.mao.dano = 9; d.clsDesgaste(p, m); assert.equal(p.mao.dano, 9)   // não é ferramenta, arma nem armadura
  })
  test('sem classe: não leva dano nem causa, mas o vazio mata; com classe tudo vale', () => {
    const dano = (alvo, autor, tipo) => { let c = false; s.dispara('EntityEvents.hurt', { entity: alvo, source: { player: autor || null, getType: () => tipo || 'mob' }, cancel: () => { c = true } }); return c }
    const p = Object.assign(jogador(), { isPlayer: () => true }), z = { level: {}, isPlayer: () => false }
    p.level.isClientSide = z.level.isClientSide = () => false
    s.clsCarrega(p).pendente = true
    assert.deepEqual([dano(p), dano(z, p), dano(p, null, 'outOfWorld'), dano(p, null, 'genericKill')], [true, true, false, false])
    s.clsEscolhe(p, 'miner', ['evasive', 'lucky'])
    assert.deepEqual([dano(p), dano(z, p)], [false, false])
  })
  test('sem classe: volta ao lugar se anda, pode cair, não tem fome nem sede, e nenhuma tela é pedida', () => {
    const p = jogador(), envios = []
    const pos = { x: 0, y: 70, z: 0 }
    Object.assign(p, { getX: () => pos.x, getY: () => pos.y, getZ: () => pos.z, teleportTo: (x, y, z) => { Object.assign(pos, { x, y, z }) }, sendData: (c, d) => envios.push(d.a) })
    const m = s.clsCarrega(p); m.pendente = true; m.lugar = [0, 70, 0]
    const f = { n: 20, s: 5, e: 0, getFoodLevel() { return this.n }, setFoodLevel(v) { this.n = v }, getSaturationLevel() { return this.s }, setSaturation(v) { this.s = v }, setExhaustion(v) { this.e = v } }; p.getFoodData = () => f
    pos.y = 64; s.clsSegura(p, m); f.n = 12; f.s = 0; f.e = 4; pos.x = 3; s.clsSegura(p, m)
    assert.deepEqual([pos.x, pos.y], [0, 64])
    for (let i = 0; i < 78; i++) s.clsSegura(p, m)
    assert.deepEqual(envios, []); assert.deepEqual([f.n, f.s, f.e], [20, 5, 0])
    s.clsEscolhe(p, 'miner', ['evasive', 'lucky']); s.clsSegura(p, m)
    assert.equal(m.pendente, false)
  })
})

describe('XP em pontos', () => {
  test('clsXpAte é a soma dos níveis e clsNivelDe é o inverso', () => {
    let soma = 0
    for (let n = 0; n <= 400; n++) {
      assert.equal(s.clsXpAte(n), soma, `nível ${n}`)
      assert.equal(s.clsNivelDe(soma), n)
      soma += s.clsXpDoNivel(n)
      assert.equal(s.clsNivelDe(soma - 1), n)
    }
    assert.ok(s.clsXpAte(21863) <= 2147483647 && s.clsXpAte(21864) > 2147483647)
  })
  test('gravar e ler o XP não perde nem cria pontos, com a barra em float', () => {
    const p = jogador()
    for (let x = 0; x < 60000; x += 7) { s.clsPoeXp(p, x); assert.equal(s.clsXp(p), x) }
  })
  test('guardar e retirar 1, 10 ou tudo param em níveis inteiros', () => {
    const p = s.clsXpAte(12) + 5
    assert.equal(s.clsSaem(p, 1), 5)
    assert.equal(s.clsSaem(p - 5, 1), s.clsXpDoNivel(11))
    assert.equal(s.clsSaem(p, 10), p - s.clsXpAte(3))
    assert.equal(s.clsSaem(p, 100), p)
    assert.equal(s.clsSaem(p, 0), p)
    assert.equal(s.clsEntram(p, 1), s.clsXpAte(13) - p)
  })
})

describe('depósito', () => {
  const aberto = o => { const p = pronto(o), c = new Espacos(3); s.global.clsSv.abre(p, c); return [p, c] }
  const botao = (p, c, id, shift, ctrl) => s.global.clsSv.botao(p, c, id, !!shift, !!ctrl)
  // tudo o que o jogador tem, em qualquer lugar
  const tudo = (p, c) => ({ xp: s.clsXp(p) + s.clsDepXp(p), diamantes: [...p.inv.s, ...c.s].filter(x => !x.isEmpty() && x.id === 'minecraft:diamond').reduce((a, x) => a + x.n, 0) + p.chao.filter(x => x[0] === 'minecraft:diamond').reduce((a, x) => a + x[1], 0) })

  test('comprar um ponto cobra o preço exato', () => {
    const [p, c] = aberto({ xp: 1000 })
    p.inv.s[20] = new Pilha('minecraft:diamond', 5)
    botao(p, c, 'comprar'); assert.equal(s.clsComprados(p), 0)
    botao(p, c, 'enc')
    assert.equal(s.clsDepXp(p), 300)
    botao(p, c, 'comprar')
    assert.equal(s.clsComprados(p), 1)
    assert.deepEqual(tudo(p, c), { xp: 700, diamantes: 3 })
    assert.equal(s.clsDevolve(p), false)
  })
  test('nenhuma ordem de botões cria nem perde nada; devolver duas vezes não duplica', () => {
    let semente = 7
    const r = n => { semente = (semente * 48271) % 2147483647; return semente % n }
    for (let volta = 0; volta < 60; volta++) {
      const [p, c] = aberto({ xp: r(4000), cheio: volta % 3 === 0 })
      p.inv.s[20] = new Pilha('minecraft:diamond', r(4))
      const antes = tudo(p, c)
      for (let i = 0; i < 25; i++) botao(p, c, ['dep', 'tir', 'enc'][r(3)], r(3) === 0, r(6) === 0)
      assert.deepEqual(tudo(p, c), antes)
      assert.ok(s.clsDepXp(p) >= 0 && s.clsDepXp(p) <= 300)
      s.clsDevolve(p); s.clsDevolve(p)
      assert.equal(s.clsDepXp(p), 0)
      assert.deepEqual(tudo(p, c), antes, `volta ${volta}`)
    }
  })
  test('o jogo caiu com a tela aberta: no login seguinte o depósito volta', () => {
    const [p, c] = aberto({ xp: 1000 })
    p.inv.s[20] = new Pilha('minecraft:diamond', 5)
    botao(p, c, 'enc')
    delete s.global.CLS_MEM[p.uuid]      // a memória some; ficam só os dados salvos
    assert.equal(s.clsDevolve(p), true)
    assert.deepEqual(tudo(p, new Espacos(3)), { xp: 1000, diamantes: 5 })
  })
  test('um item com dados próprios nunca entra sozinho no pagamento', () => {
    const [p, c] = aberto({ xp: 1000 })
    p.inv.s[20] = new Pilha('minecraft:diamond', 5, { display: { Name: 'x' } })
    botao(p, c, 'enc')
    assert.ok(c.s.every(x => x.isEmpty()))
    assert.equal(p.inv.s[20].n, 5)
  })
  test('com tudo comprado não há preço e os botões não fazem nada', () => {
    const [p, c] = aberto({ xp: 5000 })
    s.clsDados(p).putInt('comprados', C.maxCompras)
    ;['dep', 'enc', 'comprar'].forEach(b => botao(p, c, b))
    assert.equal(s.clsXp(p), 5000)
    assert.equal(s.clsComprados(p), C.maxCompras)
  })
  test('gastar um ponto com o depósito aberto não solta o que está nele', () => {
    const [p, c] = aberto({ xp: 1000 })
    s.clsDados(p).putInt('comprados', 1)
    c.s[0] = new Pilha('minecraft:diamond', 2)      // posto à mão, ainda só na tela
    assert.equal(s.clsGasta(p, 'lucky'), null)
    botao(p, c, 'dep', true)
    assert.ok(s.clsDepXp(p) > 0)
    s.clsDevolve(p)
    assert.deepEqual(tudo(p, c), { xp: 1000, diamantes: 2 })
  })
  test('os espaços aceitam só o item e a quantidade do preço, e o resto volta inteiro', () => {
    const c = new Espacos(3), r = s.clsRegras(c, i => [4, 0, 2][i]), d = n => new Pilha('minecraft:diamond', n)
    assert.equal(r.insertItem(0, d(10), true).n, 6); assert.ok(c.s[0].isEmpty())      // simular não mexe
    assert.equal(r.insertItem(0, d(3), false).isEmpty(), true)
    assert.equal(r.insertItem(0, d(5), false).n, 4); assert.equal(c.s[0].n, 4)
    assert.equal(r.insertItem(0, d(1), false).n, 1)
    assert.equal(r.insertItem(0, new Pilha('minecraft:dirt', 1), false).n, 1)
    assert.equal(r.insertItem(1, new Pilha(C.PRECO_ITENS[1][0], 1), false).n, 1)      // limite 0: este preço não pede o item
    assert.deepEqual([r.isItemValid(0, d(1)), r.isItemValid(2, d(1)), r.getSlotLimit(2)], [true, false, 2])
    assert.equal(s.global.clsLimite(C.maxCompras, 0), 0)
  })
  test('nada disso deixou erro no registro', () => assert.deepEqual(s.log.error, []))
})
