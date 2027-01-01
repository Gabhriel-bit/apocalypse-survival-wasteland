// Integração do teto de corações (startup_scripts/teto_de_coracoes.js) e do fragmento de coração fora do saque.
//   roda.py --raiz NOVO --suites eq_coracoes,eq_fragmento
//   roda.py --raiz NOVO --antes-com ANTERIOR --suites eq_antes,eq_depois      quem já joga não perde nada
const IEQ = { x: 5600, y: 200, z: 0, nome: 'BotEquil' }, IEQ_V = Java.loadClass('net.yrit.simplehearts.network.SimpleHeartsModVariables'), IEQ_M = Java.loadClass('net.minecraft.world.InteractionHand')
function ieqVar(p) { return p.getCapability(IEQ_V.PLAYER_VARIABLES_CAPABILITY).orElse(null) }
function ieqTem(p) { var v = ieqVar(p); return Number(v.HeartPieceCount) + '/' + Number(v.EternalHeartCount) + '/' + Number(p.getMaxHealth()) }
// usa de verdade, como o pacote do cliente: passa pelo evento do clique. Devolve quantos sobram na mão
function ieqUsa(p, L, id, n) { for (var i = 0; i < n; i++) { if (i == 0) p.setItemInHand(IEQ_M.MAIN_HAND, Item.of(id, n)); p.getCooldowns().removeCooldown(Item.of(id).getItem()); p.gameMode.useItem(p, L, p.getMainHandItem(), IEQ_M.MAIN_HAND) } n = Number(p.getMainHandItem().getCount()); p.setItemInHand(IEQ_M.MAIN_HAND, Item.of('minecraft:air')); return n }
function ieqPalco(c) { intDia(c.server, 3, 6000); c.server.runCommandSilent('gamerule doMobSpawning false'); intPlataforma(c.server, IEQ.x, IEQ.y, IEQ.z, 16) }
function ieqBot(c, nome) { var p = intBot(c.server, nome || IEQ.nome, IEQ.x, IEQ.y, IEQ.z + 8); c.level.getChunkSource().move(p); return p }
function ieqCaidos(L, x, z, r) { var o = {}; intPerto(L, x, IEQ.y, z, r).filter(e => String(e.type) == 'minecraft:item').forEach(e => { var s = e.getItem(), k = String(s.getId()); o[k] = (o[k] || 0) + Number(s.getCount()); e.discard() }); return o }
const IEQ_P = 'simple_hearts:heart_piece', IEQ_E = 'simple_hearts:eternal_heart', IEQ_C = 'simple_hearts:heart_container', IEQ_R = 'simple_hearts:rotten_heart', IEQ_T = 'simple_hearts:rotten_heart_piece', IEQ_N = 'kubejs:nucleo_mutante'

intSuite('eq_coracoes', c => {
  var L = c.level
  return [
    [0, () => ieqPalco(c)], [20, () => { c.v.p = ieqBot(c) }],
    [20, () => {
      var p = c.v.p, b = c.v.b = Number(p.getMaxHealth())
      c.igual('de 8 Heart Piece sobram 3', ieqUsa(p, L, IEQ_P, 8), 3); c.igual('cinco corações a mais', ieqTem(p), '5/0/' + (b + 10))
      c.igual('de 3 Eternal Heart sobram 2', ieqUsa(p, L, IEQ_E, 3), 2); c.igual('e soma um só', ieqTem(p), '5/1/' + (b + 20))
      c.igual('dois Heart Container entram', ieqUsa(p, L, IEQ_C, 2), 0); c.igual('e somam dois', ieqTem(p), '5/1/' + (b + 24))
      c.v.p = intRenasce(c.server, IEQ.nome)
    }],
    [10, () => {
      var p = c.v.p; c.igual('ao morrer caem os cinco; ficam o Eternal e os dois Container, como diz o guia', ieqTem(p), '0/1/' + (c.v.b + 14))
      c.igual('depois de morrer valem outra vez cinco', ieqUsa(p, L, IEQ_P, 7), 2); c.igual('e o Eternal segue sendo um', ieqUsa(p, L, IEQ_E, 1), 1); c.igual('total', ieqTem(p), '5/1/' + (c.v.b + 24)); intSai(c.server, IEQ.nome)
    }]
  ]
})

intSuite('eq_fragmento', c => [
  [0, () => ieqPalco(c)],
  [5, () => {
    var q = {}, F = 'legendarysurvivaloverhaul:heart_fragment'
    ;['minecraft:chests/abandoned_mineshaft', 'minecraft:chests/jungle_temple', 'minecraft:chests/buried_treasure', 'minecraft:chests/bastion_treasure', 'apocalypse:chests/militar', 'apocalypse:chests/cofre', 'apocalypse:chests/casa', 'apocalypse:pools/raro'].forEach(t => {
      var f = 0, r = 0, i; for (i = 0; i < 1000; i++) Utils.rollChestLoot(t).forEach(s => { var k = String(s.getId()); if (k == F) f++; if (k == IEQ_R) r += Number(s.getCount()) })
      q[t] = [f, r]
    })
    console.info('[EQUIL] em 1000 cofres, [fragmento, Rotten Heart]: ' + JSON.stringify(q)); c.ok('o fragmento não sai de nenhum cofre', Object.keys(q).every(k => q[k][0] == 0), JSON.stringify(q)); c.ok('no lugar dele, Rotten Heart', q['apocalypse:pools/raro'][1] > 200)
  }]
])

// ---------- mundo antigo ----------
intSuite('eq_antes', c => {
  var L = c.level, X = IEQ.x, Y = IEQ.y, Z = IEQ.z
  return [
    [0, () => ieqPalco(c)],
    [20, () => {
      var p = c.v.p = ieqBot(c), b = Number(p.getMaxHealth()); intLimpa(L, X, Y, Z, 24)
      c.igual('no pack anterior entram 9 Heart Piece', ieqUsa(p, L, IEQ_P, 9), 0); c.igual('e dois Eternal Heart', ieqUsa(p, L, IEQ_E, 2), 0); c.igual('vida', ieqTem(p), '9/2/' + (b + 38))
      p.getInventory().add(Item.of(IEQ_E)); p.getInventory().add(Item.of('legendarysurvivaloverhaul:heart_fragment', 3))
      c.server.persistentData.putInt('int_eq_base', b)
    }],
    [20, () => intSai(c.server, IEQ.nome)]
  ]
})
intSuite('eq_depois', c => {
  var L = c.level, X = IEQ.x, Y = IEQ.y, Z = IEQ.z, b = () => Number(c.server.persistentData.getInt('int_eq_base')), leva = id => { var n = 0; c.v.p.getInventory().items.forEach(s => { if (String(s.getId()) == id) n += Number(s.getCount()) }); return n }
  return [
    [60, () => { c.v.p = ieqBot(c) }],
    [40, () => {
      var p = c.v.p
      c.igual('quem tinha 9 e 2 entra com tudo', ieqTem(p), '9/2/' + (b() + 38)); c.igual('e com o que levava', [leva(IEQ_E), leva('legendarysurvivaloverhaul:heart_fragment')].join(), '1,3')
      c.igual('não soma outro Heart Piece nem o gasta', ieqUsa(p, L, IEQ_P, 1), 1); c.igual('nem outro Eternal', ieqUsa(p, L, IEQ_E, 1), 1); c.igual('nada mudou', ieqTem(p), '9/2/' + (b() + 38))
      c.v.p = intRenasce(c.server, IEQ.nome)
    }],
    [10, () => { c.igual('ao morrer caem os 9, como sempre, e ficam os DOIS Eternal', ieqTem(c.v.p), '0/2/' + (b() + 20)); intSai(c.server, IEQ.nome); c.v.p = ieqBot(c) }],
    [20, () => { c.igual('e seguem ao sair e voltar', ieqTem(c.v.p), '0/2/' + (b() + 20)); intSai(c.server, IEQ.nome) }]
  ]
})
