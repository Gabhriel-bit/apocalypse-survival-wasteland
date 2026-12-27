// Integração: gestos do jogador. Porta, portão, móvel e bloco comum tocados por um jogador de verdade, com o aviso que sai para os clientes.
const IG_Mao = Java.loadClass('net.minecraft.world.InteractionHand')
const IG_Toque = Java.loadClass('net.minecraft.world.phys.BlockHitResult')
const IG_Vec3 = Java.loadClass('net.minecraft.world.phys.Vec3')
const IG_Dir = Java.loadClass('net.minecraft.core.Direction')
const IG = { visto: [], original: null }

function igToca(c, x, z) {
  var p = c.v.p
  p.gameMode.useItemOn(p, c.level, p.getMainHandItem(), IG_Mao.MAIN_HAND, new IG_Toque(new IG_Vec3(x + 0.5, 200.5, z + 0.5), IG_Dir.NORTH, new INT_BlockPos(x, 200, z), false))
}
function igViu(c) { var r = IG.visto.join(','); IG.visto = []; return r }
function igAberto(c, x, z) { return String(c.level.getBlock(x, 200, z).properties.get('open')) }

intSuite('gestos', c => [
  [0, () => {
    c.ok('Player Animator carregado', Platform.isLoaded('playeranimator'))
    c.ok('avisos ligados', GJS_LIGADO)
    intPlataforma(c.server, 0, 200, 0, 12)
    c.v.p = intBot(c.server, 'BotGesto', 0, 200, 0)
    c.v.q = intBot(c.server, 'BotOlha', 4, 200, 0)
    c.server.runCommandSilent('setblock 0 200 2 oak_door[half=lower]')
    c.server.runCommandSilent('setblock 0 201 2 oak_door[half=upper]')
    c.server.runCommandSilent('setblock 2 200 2 oak_fence_gate')
    c.server.runCommandSilent('setblock -2 200 2 chest')
    c.server.runCommandSilent('setblock -2 200 0 crafting_table')
    // anota o gesto e manda o pacote do mesmo jeito
    IG.original = gjsAvisa
    gjsAvisa = (p, g, t) => { IG.visto.push(g == '' ? 'fim' : g); IG.original(p, g, t) }
  }],
  [10, () => { igToca(c, 0, 2); c.igual('porta avisa', igViu(c), 'open_door'); c.igual('e a porta abre', igAberto(c, 0, 2), 'true') }],
  [10, () => { igToca(c, 2, 2); c.igual('portão avisa', igViu(c), 'open_door'); c.igual('e o portão abre', igAberto(c, 2, 2), 'true') }],
  [10, () => { igToca(c, -2, 2) }],
  [5, () => { c.igual('baú avisa que está revistando', igViu(c), 'search'); c.v.p.closeContainer() }],
  [5, () => { c.igual('fechar o baú avisa o fim', igViu(c), 'fim') }],
  [10, () => { igToca(c, -2, 0) }],
  [5, () => { c.v.p.closeContainer() }],
  [5, () => { c.igual('bancada não é móvel com itens', igViu(c), '') }],
  [0, () => { global.herramientaMano(c.v.p, 'palanca', 100); c.igual('desmontar avisa quem olha', igViu(c), 'work_palanca'); global.herramientaMano(c.v.p, 'palanca', 0); c.igual('parar no meio avisa o fim', igViu(c), 'fim') }],
  [0, () => { igToca(c, -2, 2) }],
  [5, () => { c.igual('revista de novo', igViu(c), 'search'); c.v.n = intRenasce(c.server, 'BotGesto') }],
  [10, () => { c.igual('morrer com o baú aberto avisa o fim', igViu(c), 'fim') }],
  [0, () => {
    gjsAvisa = IG.original
    intSai(c.server, 'BotGesto'); intSai(c.server, 'BotOlha')
    c.ok('sair do servidor não deixa resto', Object.keys(GJS.toco).length == 0 && Object.keys(GJS.revisa).length == 0, JSON.stringify(GJS))
    c.server.runCommandSilent('fill -3 200 0 3 201 3 air')
  }]
])
