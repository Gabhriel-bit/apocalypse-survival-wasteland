// Integração: quebrar e desmontar móveis (desarme.js) com jogador conectado, blocos e ferramentas de verdade.
// Dentro de funções é var (Rhino).

const DSM = { x: 1200, y: 200, z: 0 }
function dsmId(c, i) { return String(c.level.getBlock(DSM.x + i, DSM.y, DSM.z).id) }
function dsmPoe(c, i, id) { c.server.runCommandSilent('setblock ' + (DSM.x + i) + ' ' + DSM.y + ' ' + DSM.z + ' ' + id) }
function dsmMao(p, id) { p.setItemInHand(INT_Mao.MAIN_HAND, Item.of(id)) }
function dsmPerto(p, i) { intLeva(p, DSM.x + i, DSM.y, DSM.z + 2) }
function dsmClica(c, p, i) {
  dsmPerto(p, i)
  p.gameMode.useItemOn(p, c.level, p.getMainHandItem(), INT_Mao.MAIN_HAND, new INT_Toque(new INT_Vec3(DSM.x + i + 0.5, DSM.y + 0.5, DSM.z + 1), INT_Dir.SOUTH, new INT_BlockPos(DSM.x + i, DSM.y, DSM.z), false))
}
function dsmQuebra(c, p, i) { dsmPerto(p, i); p.gameMode.destroyBlock(new INT_BlockPos(DSM.x + i, DSM.y, DSM.z)) }
function dsmChao(c, i) { return intItensNoChao(c.level, DSM.x + i, DSM.y, DSM.z, 3) }
function dsmSo(o, ids) { return Object.keys(o).filter(k => ids.indexOf(k) < 0).join(',') }

intSuite('desarme', c => [
  [0, () => {
    intPlataforma(c.server, DSM.x + 40, DSM.y, DSM.z, 60)
    c.v.p = intBot(c.server, 'BotDesmonta', DSM.x, DSM.y, DSM.z + 2)
    c.v.q = intBot(c.server, 'BotVizinho', DSM.x, DSM.y, DSM.z + 6)
    c.v.p.getInventory().clearContent()
    c.ok('o desmonte ligou', !!global.DES && !!global.DES_MUEBLE)
    var ids = Object.keys(global.DES_MUEBLE), ruins = ids.filter(k => String(Block.getBlock(k).idLocation) != k)
    c.igual('todo móvel da lista existe no jogo', ruins.join(','), '')
    var itens = {}
    for (var r in global.DESARME.DA) global.DESARME.DA[r].da.concat(global.DESARME.DA[r].golpe).forEach(q => { itens[q[0]] = 1 })
    for (var h in global.DESARME.HERR) itens[h] = 1
    for (var d in global.DESARME.PROPIO) global.DESARME.PROPIO[d].forEach(q => { itens[q[0]] = 1 })
    c.igual('todo material e toda ferramenta existem', Object.keys(itens).filter(k => Item.of(k).isEmpty()).join(','), '')
    c.igual('e todo móvel tem tabela', ids.filter(k => !global.DESARME.DA[global.DES.resto(k)]).join(','), '')
    // 0 geladeira aberta, 10 mesa na altura dos prédios, 20 mesa do mod, 30 e 40 vidro, 50 mesa de outro jogador
    dsmPoe(c, 0, 'doomsday_decoration:fridge_2[facing=east]')
    dsmPoe(c, 10, 'apocalypse:low_desk[facing=south]')
    dsmPoe(c, 20, 'doomsday_decoration:table')
    dsmPoe(c, 30, 'minecraft:glass_pane')
    dsmPoe(c, 40, 'minecraft:glass_pane')
    dsmPoe(c, 50, 'doomsday_decoration:table')
  }],
  [5, () => {
    // ferramenta errada só avisa
    dsmMao(c.v.p, 'minecraft:shears'); dsmClica(c, c.v.p, 0)
    c.igual('ferramenta errada não começa', Object.keys(global.DES.obras).length, 0)
    dsmMao(c.v.p, 'immersiveengineering:screwdriver'); dsmClica(c, c.v.p, 0)
    c.igual('com a chave de fenda começa', Object.keys(global.DES.obras).length, 1)
  }],
  [60, () => c.igual('no meio do trabalho a geladeira continua lá', dsmId(c, 0), 'doomsday_decoration:fridge_2')],
  [140, () => {
    c.igual('acabou e ficou o resto', dsmId(c, 0), 'apocalypse:wrecked_fridge')
    c.igual('virado para o mesmo lado', String(c.level.getBlock(DSM.x, DSM.y, DSM.z).properties.get('facing')), 'east')
    var o = dsmChao(c, 0)
    c.ok('caiu a chapa e o fio', o['create:iron_sheet'] >= 1 && o['createaddition:copper_wire'] >= 1, JSON.stringify(o))
    intLimpa(c.level, DSM.x, DSM.y, DSM.z, 5)
    dsmClica(c, c.v.p, 0)
    c.igual('o resto não se desmonta', Object.keys(global.DES.obras).length, 0)
    dsmQuebra(c, c.v.p, 0)
  }],
  [5, () => {
    c.igual('e quebrar o resto não dá nada', JSON.stringify(dsmChao(c, 0)), '{}')
    // sair de perto corta
    dsmClica(c, c.v.p, 10); c.igual('a mesa dos prédios começa', Object.keys(global.DES.obras).length, global.REGISTRO.TIPO['apocalypse:low_desk'] ? 0 : 1)
    dsmPerto(c.v.p, 18)
  }],
  [20, () => {
    c.igual('sair de perto corta o trabalho', Object.keys(global.DES.obras).length, 0)
    c.igual('e a mesa fica inteira', dsmId(c, 10), 'apocalypse:low_desk')
    // levar inteira
    dsmMao(c.v.p, 'minecraft:iron_axe'); c.v.p.setShiftKeyDown(true); dsmClica(c, c.v.p, 20)
  }],
  [160, () => {
    c.v.p.setShiftKeyDown(false)
    c.igual('agachado leva a mesa inteira', dsmId(c, 20), 'minecraft:air')
    // a chave de fenda do Immersive Engineering não tem durabilidade: o gasto se vê no machado
    c.ok('a ferramenta gastou', Number(c.v.p.getMainHandItem().getDamageValue()) > 0, c.v.p.getMainHandItem().getDamageValue())
    c.igual('e só ela', JSON.stringify(dsmChao(c, 20)), '{"doomsday_decoration:table":1}')
    intLimpa(c.level, DSM.x + 20, DSM.y, DSM.z, 5)
    // vidro: no golpe vira resto; com Toque Suave sai inteiro
    dsmMao(c.v.p, 'minecraft:iron_axe'); dsmQuebra(c, c.v.p, 30)
    c.v.p.setItemInHand(INT_Mao.MAIN_HAND, Item.of('minecraft:iron_pickaxe').enchant('minecraft:silk_touch', 1)); dsmQuebra(c, c.v.p, 40)
    // o que outro jogador pôs não se quebra
    regGuarda(c.server).putString('p' + regChave(c.level, DSM.x + 50, DSM.y, DSM.z), String(c.v.q.getUuid()))
    dsmMao(c.v.p, 'minecraft:iron_axe'); dsmQuebra(c, c.v.p, 50); dsmClica(c, c.v.p, 50)
  }],
  [10, () => {
    c.igual('a janela quebrada deixa o resto', dsmId(c, 30), 'apocalypse:broken_window')
    c.igual('com Toque Suave o vidro sai inteiro', dsmId(c, 40) + ' ' + (dsmChao(c, 40)['minecraft:glass_pane'] || 0), 'minecraft:air 1')
    c.igual('a mesa de outro jogador continua', dsmId(c, 50) + ' ' + Object.keys(global.DES.obras).length, 'doomsday_decoration:table 0')
    dsmQuebra(c, c.v.q, 50)
  }],
  [5, () => {
    c.igual('o dono quebra a dele', dsmId(c, 50), 'apocalypse:wrecked_table')
    c.ok('e a anotação de dono some', !regGuarda(c.server).contains('p' + regChave(c.level, DSM.x + 50, DSM.y, DSM.z)))
    // um golpe: material pobre e o que havia dentro
    intLimpa(c.level, DSM.x, DSM.y, DSM.z, 5)
    dsmPoe(c, 0, 'doomsday_decoration:fridge_2'); dsmMao(c.v.p, 'minecraft:iron_axe'); dsmQuebra(c, c.v.p, 0)
  }],
  [5, () => {
    var o = dsmChao(c, 0)
    c.ok('no golpe só caem pregos', o['minecraft:iron_nugget'] >= 1 && dsmSo(o, ['minecraft:iron_nugget']) == '', JSON.stringify(o))

    c.igual('nenhuma obra ficou presa', Object.keys(global.DES.obras).length, 0)
    intSai(c.server, 'BotDesmonta'); intSai(c.server, 'BotVizinho')
    intLimpa(c.level, DSM.x + 25, DSM.y, DSM.z, 40)
    c.server.runCommandSilent('fill ' + DSM.x + ' ' + DSM.y + ' ' + DSM.z + ' ' + (DSM.x + 60) + ' ' + DSM.y + ' ' + DSM.z + ' air')
  }]
])
