// SÓ NO SERVIDOR DE TESTE. Os quatro botiquins e a Blood Pack da LRTactical já não curam a infecção (uso de verdade, até o fim da barra), o Baseball Bat bate 9
// e as granadas M67 e RGN pedem também uma chapa de ferro, feitas na bancada da LRTactical.
const BTQ = {
  x: 2640, y: 200, z: 0, S: Java.loadClass('net.minecraft.world.entity.EquipmentSlot'), At: Java.loadClass('net.minecraft.world.entity.ai.attributes.Attributes'), Ac: Java.loadClass('me.xjqsh.lrtactical.api.melee.MeleeAction'), Lista: Java.loadClass('java.util.ArrayList'),
  RL: Java.loadClass('net.minecraft.resources.ResourceLocation'), MALES: ['poison', 'weakness', 'slowness', 'blindness', 'nausea'],
  GOLPE: 'attack(net.minecraft.world.entity.player.Player,net.minecraft.world.item.ItemStack,me.xjqsh.lrtactical.api.melee.MeleeAction,java.util.List,int)'
}
// feridas da Legendary Survival dão fraqueza e lentidão sem fim, que tapam as da prova: sara tudo e espera que elas saiam antes de começar
const BTQ_Corpo = Java.loadClass('sfiomn.legendarysurvivaloverhaul.api.bodydamage.BodyDamageUtil'), BTQ_Partes = Java.loadClass('sfiomn.legendarysurvivaloverhaul.api.bodydamage.BodyPartEnum')
function btqSara(t) { var l = BTQ_Partes.values(), i; for (i = 0; i < l.length; i++) BTQ_Corpo.healBodyPart(t, l[i], 1000) }
function btqKit(k) { return Item.of('lrtactical:consumable', '{ConsumableId:"lrtactical:' + k + '"}') }
// só o que a prova deu, que dura 600 s. A Legendary Survival põe fraqueza e lentidão próprias, curtas, enquanto um membro dói: se for mais forte,
// o jogo guarda a comprida por baixo (HiddenEffect), e é preciso olhar as duas
const BTQ_Nbt = Java.loadClass('net.minecraft.nbt.CompoundTag')
function btqDura(e) { var t = String(e.save(new BTQ_Nbt())), m, r = [], x = /Duration:(-?\d+)/g; while ((m = x.exec(t)) != null) r.push(Number(m[1])); return r }
function btqTem(p) { var l = []; p.getActiveEffects().forEach(e => { if (btqDura(e).some(d => d > 6000)) l.push(String(e.getEffect().getDescriptionId()).split('.').pop()) }); return l }
function btqTudo(p) { var l = []; p.getActiveEffects().forEach(e => { l.push(String(e.getEffect().getDescriptionId()).split('.').pop() + ' ' + Number(e.getAmplifier()) + ' ' + btqDura(e).join('+')) }); return l.join(', ') }
intSuite('botiquins', c => {
  var P = () => INT.bots[N], S = c.server, v = c.v, p = [], cmd = t => S.runCommandSilent(t), N = 'BotKit'
  p.push([0, () => { intPlataforma(S, BTQ.x, BTQ.y, BTQ.z, 8); intBot(S, N, BTQ.x, BTQ.y, BTQ.z) }])
  // [nome, objeto, tics de uso, vida que dá, a infecção fica?]
  ;[['CAR First Aid Kit', btqKit('carfak'), 121, 12, true], ['CMS Surgical Kit', btqKit('cms'), 259, 4, true], ['Surv12', btqKit('surv12'), 160, 6, true], ['Ibuprofen', btqKit('ibuprofen'), 50, 2, true], ['Blood Pack', btqKit('blood_pack'), 93, 6, true], ['Golden Apple', Item.of('minecraft:golden_apple'), 32, 0, false]].forEach(q => {
    p.push([2, () => { cmd('effect clear ' + N); btqSara(P()) }])
    p.push([40, () => { btqSara(P()) }])
    p.push([2, () => {
      var t = P(); btqSara(t); cmd('effect clear ' + N); t.getAttribute(BTQ.At.MAX_HEALTH).setBaseValue(200); t.setHealth(100)
      cmd('effect give ' + N + ' hordes:infected 600 1 true'); BTQ.MALES.forEach(m => cmd('effect give ' + N + ' minecraft:' + m + ' 600 0 true')); cmd('effect give ' + N + ' minecraft:speed 600 0 true')
      t.setItemSlot(BTQ.S.MAINHAND, q[1].copy()); t.getCooldowns().removeCooldown(t.getMainHandItem().getItem())
    }])
    p.push([3, () => {
      var t = P(), l = btqTem(t); console.info('[BOTIQUIM] antes ' + q[0] + ': ' + btqTudo(t)); c.igual(q[0] + ': antes, infectado e com os cinco males', ['infected'].concat(BTQ.MALES).filter(m => l.indexOf(m) < 0).join(), '')
      t.startUsingItem('main_hand'); c.ok(q[0] + ': começa a usar', t.isUsingItem())
    }])
    p.push([q[2] + 15, () => {
      var t = P(), l = btqTem(t), m = BTQ.MALES.filter(x => l.indexOf(x) >= 0).join(); console.info('[BOTIQUIM] depois ' + q[0] + ': ' + btqTudo(t)); c.ok(q[0] + ': terminou de usar', !t.isUsingItem())
      c.igual(q[0] + ': a infecção ' + (q[4] ? 'fica' : 'sai'), l.indexOf('infected') >= 0, q[4]); if (q[4]) c.igual(q[0] + ': os cinco males saem', m, '')
      c.ok(q[0] + ': o efeito bom fica', l.indexOf('speed') >= 0, l.join()); cmd('effect clear ' + N); cmd('effect give ' + N + ' hordes:infected 600 1 true'); t.setHealth(100)
      if (q[3]) { var h = Number(t.getHealth()); btqAcaba(t, q[1].copy()); c.igual(q[0] + ': vida que dá', Math.round(Number(t.getHealth()) - h), q[3]) }
    }])
  })
  p.push([5, () => { cmd('effect clear ' + N); cmd('effect give ' + N + ' hordes:infected 600 1 true') }])
  p.push([3, () => { var t = P(), s = Item.of('kubejs:vacina_prototipo'); c.ok('vacina: antes, infectado', btqTem(t).indexOf('infected') >= 0); t.setItemSlot(BTQ.S.MAINHAND, s); t.gameMode.useItem(t, c.level, t.getMainHandItem(), 'main_hand') }])
  p.push([3, () => { c.ok('a vacina cura como antes', btqTem(P()).indexOf('infected') < 0, btqTem(P()).join()); cmd('effect clear ' + N) }])
  // ---------- Baseball Bat ----------
  p.push([5, () => {
    intSai(S, N); N = 'BotTaco'; intBot(S, N, BTQ.x, BTQ.y, BTQ.z); var t = P(); clsInst(t, 'attributeslib:crit_chance').setBaseValue(-10); t.setItemSlot(BTQ.S.MAINHAND, Item.of('lrtactical:melee', '{MeleeWeaponId:"lrtactical:baseball_bat"}'))
    var e = v.e = intMob(c.level, 'minecraft:cow', BTQ.x, BTQ.y, BTQ.z + 2, { PersistenceRequired: true, Silent: true, NoAI: true }); e.getAttribute(BTQ.At.MAX_HEALTH).setBaseValue(1000); e.setHealth(1000); v.d = []
  }])
  ;['LEFT', 'LEFT', 'RIGHT'].forEach(a => {
    p.push([45, () => { var t = P(), g = t.getMainHandItem(), l = new BTQ.Lista(); l.add(v.e); v.e.invulnerableTime = 0; v.e.setHealth(1000); g.getItem()[BTQ.GOLPE](t, g, BTQ.Ac[a], l, 0) }])
    p.push([4, () => { v.d.push((1000 - Number(v.e.getHealth())).toFixed(1)) }])
  })
  p.push([1, () => { console.info('[BOTIQUIM] taco: ' + v.d.join(' / ') + ', atributo ' + Number(P().getAttributeValue(BTQ.At.ATTACK_DAMAGE))); c.igual('Baseball Bat: 9 de dano', Number(P().getAttributeValue(BTQ.At.ATTACK_DAMAGE)), 9); c.igual('o golpe normal tira 9 e o forte 13,5', v.d[1] + '/' + v.d[2], '9.0/13.5'); v.e.discard() }])
  // ---------- granadas ----------
  p.push([1, () => {
    var G = S.getRecipeManager(), M = new (Java.loadClass('com.tacz.guns.inventory.GunSmithTableMenu'))(1, P().inventory, new BTQ.RL('lrtactical:smith_table')), R = eqcReceitas(S)
    ;[['m67', 'minecraft:quartz', 1], ['rgn', 'minecraft:tripwire_hook', 2]].forEach(q => {
      var id = new BTQ.RL('lrtactical:throwable/' + q[0]), r = G.byKey(id).get(), t = P(), conta = () => { var n = 0, i, s; for (i = 0; i < 41; i++) { s = t.inventory.getItem(i); if (String(s.id) == 'lrtactical:throwable') n += Number(s.count) } return n }
      c.igual(q[0] + ': quatro materiais', r.getInputs().size(), 4)
      var faz = chapa => { t.inventory.clearContent(); t.give(Item.of('minecraft:iron_ingot', 3)); t.give(Item.of('minecraft:gunpowder', 6)); t.give(Item.of(q[1], q[2])); if (chapa) t.give(Item.of(chapa)); M.doCraft(id, t); c.level.getEntitiesWithin(t.getBoundingBox().inflate(3)).forEach(e => { if (String(e.type) == 'minecraft:item') { t.give(e.item); e.discard() } }); return conta() }
      c.igual(q[0] + ': sem a chapa não sai', faz(null), 0); c.igual(q[0] + ': com uma chapa da Create saem três', faz('create:iron_sheet'), 3); c.igual(q[0] + ': a chapa foi gasta', t.inventory.countItem('create:iron_sheet'), 0)
    })
    // Blood Pack: o que custa, feita de verdade na mesma bancada
    var bp = new BTQ.RL('lrtactical:consumable/blood_pack'), t = P(); t.inventory.clearContent(); t.give(Item.of('minecraft:nether_wart', 2)); t.give(Item.of('minecraft:sugar')); t.give(Item.of('minecraft:glass_bottle')); M.doCraft(bp, t)
    var feita = []; for (var k = 0; k < 41; k++) { var w = t.inventory.getItem(k); if (!w.isEmpty()) feita.push(String(w.id) + ' ' + Number(w.count) + ' ' + String(w.nbt)) }
    c.level.getEntitiesWithin(t.getBoundingBox().inflate(3)).forEach(e => { if (String(e.type) == 'minecraft:item') { feita.push(String(e.item.id) + ' ' + Number(e.item.count) + ' ' + String(e.item.nbt)); e.discard() } })
    console.info('[BOTIQUIM] Blood Pack na bancada: ' + feita.join(' | ')); c.ok('Blood Pack: 2 Nether Wart, 1 açúcar e 1 garrafa dão uma', feita.length == 1 && /blood_pack/.test(feita[0]) && / 1 /.test(feita[0]), feita.join(' | '))
    c.igual('a chapa sai das mesmas receitas', (R['create:iron_sheet'] || []).length > 0, true); intSai(S, N)
  }])
  return p
})
// o fim do uso, sem esperar a barra: só para ler a vida sem o veneno e a fome no meio
function btqAcaba(t, s) { t.setItemSlot(BTQ.S.MAINHAND, s); s = t.getMainHandItem(); s.getItem().finishUsingItem(s, t.level, t) }
