// SÓ NO SERVIDOR DE TESTE. Leitor de cartões, cartão e porta da SecurityCraft: os três se fabricam com o que o pack tem e funcionam juntos.
const CRT = { x: 2680, y: 200, z: 0, Hit: Java.loadClass('net.minecraft.world.phys.BlockHitResult'), V: Java.loadClass('net.minecraft.world.phys.Vec3'), D: Java.loadClass('net.minecraft.core.Direction') }
function crtClica(c, p, item, x, y, z, lado) {
  if (item) p.setItemSlot(EQC.Vaga.MAINHAND, item)
  return String(p.gameMode.useItemOn(p, c.level, p.getMainHandItem(), 'main_hand', new CRT.Hit(new CRT.V(x + 0.5, y + 0.5, z + 0.5), lado, new INT_BlockPos(x, y, z), false)))
}
function crtPorta(c) { return String(c.level.getBlock(CRT.x + 1, CRT.y, CRT.z + 3).properties.get('open')) }
function crtCartao(c, item) { c.v.p.setItemSlot(EQC.Vaga.MAINHAND, item); c.v.p.getCooldowns().removeCooldown(item.getItem()); return crtClica(c, c.v.p, null, CRT.x, CRT.y, CRT.z + 3, CRT.D.NORTH) }
intSuite('cartoes', c => [[0, () => { intPlataforma(c.server, CRT.x, CRT.y, CRT.z, 8); c.v.p = intBot(c.server, 'BotCard', CRT.x, CRT.y, CRT.z) }], [40, () => {
  var g = 'minecraft:cobblestone', R = 'minecraft:redstone', H = 'minecraft:hopper', L = 'minecraft:blackstone_slab', I = 'minecraft:iron_ingot', K = 'securitycraft:keycard_reader'
  ;[g, 'minecraft:cobbled_deepslate', 'minecraft:blackstone'].forEach(q => c.igual('leitor com ' + q, eqcMesa(c, [q, q, q, R, H, L, q, q, q]), K))
  c.igual('sem a tremonha não sai', eqcMesa(c, [g, g, g, R, 0, L, g, g, g]), 'nada')
  c.igual('uma receita só', eqcReceitas(c.server)[K].join(), K)
  var ouro = 'minecraft:gold_ingot', barro = 'minecraft:brick'
  c.igual('cartão de nível 1', eqcMesa(c, [I, I, I, ouro, ouro, ouro]), 'securitycraft:keycard_lv1'); c.igual('cartão de nível 2', eqcMesa(c, [I, I, I, barro, barro, barro]), 'securitycraft:keycard_lv2')
  c.igual('porta', (eqcReceitas(c.server)['securitycraft:door_indestructible_iron_item'] || []).length > 0, true)
  // põe os dois com a mão: assim a dona é a jogadora de teste
  crtClica(c, c.v.p, Item.of(K), CRT.x, CRT.y - 1, CRT.z + 3, CRT.D.UP); crtClica(c, c.v.p, Item.of('securitycraft:door_indestructible_iron_item'), CRT.x + 1, CRT.y - 1, CRT.z + 3, CRT.D.UP)
}], [5, () => {
  var b = c.level.getBlock(CRT.x, CRT.y, CRT.z + 3); c.igual('o leitor ficou no chão', String(b.id), 'securitycraft:keycard_reader'); console.info('[CARTAO] porta ' + c.level.getBlock(CRT.x + 1, CRT.y, CRT.z + 3).id); c.igual('a porta fechada', crtPorta(c), 'false')
  // quem é dono abre a tela com a mão vazia; lá escolhe os níveis e liga o cartão (o que o pacote SyncKeycardSettings faz)
  crtClica(c, c.v.p, Item.of('minecraft:air'), CRT.x, CRT.y, CRT.z + 3, CRT.D.NORTH); var m = c.v.p.containerMenu; c.ok('abre a tela do leitor', /KeycardReaderMenu/.test(String(m.getClass().getName())), String(m.getClass().getName()))
  var n = [false, true, false, false, false]; b.entity.setAcceptedLevels(n); b.entity.setSignature(1234)
  c.v.lig = [1, 2].map(k => { m.keycardSlot.set(Item.of('securitycraft:keycard_lv' + k)); m.link(''); var s = m.keycardSlot.getItem().copy(); m.keycardSlot.set(Item.of('minecraft:air')); return s }); c.v.p.doCloseContainer()
  c.igual('o cartão fica ligado ao leitor', c.v.lig.map(s => Number(s.nbt.getInt('signature'))).join(), '1234,1234'); crtCartao(c, Item.of('securitycraft:keycard_lv2'))
}], [5, () => { c.igual('cartão sem ligar não abre', crtPorta(c), 'false'); crtCartao(c, c.v.lig[0].copy()) }], [5, () => { c.igual('cartão ligado de outro nível não abre', crtPorta(c), 'false'); crtCartao(c, c.v.lig[1].copy()) }],
[5, () => { c.igual('o cartão certo abre a porta', crtPorta(c), 'true') }], [80, () => { c.igual('e ela fecha sozinha', crtPorta(c), 'false'); intSai(c.server, 'BotCard') }]])
