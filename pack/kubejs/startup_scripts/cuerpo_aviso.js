// Aviso ao renascer: a que distância e para que lado ficaram as coisas, com uma seta que acompanha o olhar. Sem coordenadas.
// Volta a aparecer enquanto se segura a tecla do cinto, até recuperar o corpo. Só cliente; usa a caixa e o texto de mochila_apoc.js.
var CAV = { c: null, falta: 0, visto: 0, erro: false }
const CAV_MS = 14000
const CAV_RUMBOS = ['n', 'ne', 'e', 'se', 's', 'sw', 'w', 'nw']
// seta para cima e na diagonal, em píxeis inteiros; as outras seis são giros de 90 graus
const CAV_SETA = [
  ['....#....', '...###...', '..#####..', '.#######.', '...###...', '...###...', '...###...', '...###...', '.........'],
  ['.........', '..######.', '...#####.', '....####.', '...#####.', '..###.##.', '.###...#.', '..#......', '.........']
]

function cavErro(e) { if (!CAV.erro) { CAV.erro = true; console.error('[Apocalypse] aviso do corpo: ' + e) } }
global.cuerpoRecibe = (d, avisa) => {
  CAV.c = d ? JSON.parse(d) : null
  CAV.falta = CAV.c != null && avisa ? CAV_MS : 0
  CAV.visto = 0
}

// dx, dz: do jogador ao corpo; giro: para onde ele olha. seta: 0 = em frente, 2 = à direita, 4 = atrás. Pura
function cavConta(dx, dz, giro) {
  var d = Math.sqrt(dx * dx + dz * dz), norte = Math.atan2(dx, -dz) * 57.29578
  return { d: d < 100 ? Math.round(d / 5) * 5 : Math.round(d / 10) * 10, perto: d < 15, rumbo: CAV_RUMBOS[(Math.round(norte / 45) % 8 + 8) % 8], seta: (Math.round((norte - giro - 180) / 45) % 8 + 8) % 8 }
}
// ponto (x, y) da seta n; devolve true se é pintado. Pura
function cavPonto(n, x, y) {
  var q = Math.floor(n / 2), t
  for (; q > 0; q--) { t = x; x = y; y = 8 - t }
  return CAV_SETA[n % 2][y].charAt(x) == '#'
}
function cavSeta(g, n, x, y, cor) {
  for (var j = 0; j < 9; j++) for (var i = 0; i < 9; i++) if (cavPonto(n, i, j)) g.fill(x + i * 2, y + j * 2, x + i * 2 + 2, y + j * 2 + 2, cor | 0)
}
function cavDesenha(g, J, W, H, tecla) {
  var p = J.mc.player, c = CAV.c, aqui = String(p.level.dimension) == c.d, m = cavConta(c.x + 0.5 - p.getX(), c.z + 0.5 - p.getZ(), Number(p.getYaw())), l, w, x, y
  l = [J.C.translatable('hud.apocalypse.body'), !aqui ? J.C.translatable('hud.apocalypse.body.other') : m.perto ? J.C.translatable('hud.apocalypse.body.near')
    : J.C.translatable('hud.apocalypse.body.far', String(m.d), J.C.translatable('hud.apocalypse.body.' + m.rumbo))]
  if (tecla != null) l.push(J.C.translatable('hud.apocalypse.body.key', tecla))
  w = 0
  l.forEach(t => { w = Math.max(w, mocLarg(J.mc.font, t)) })
  w += aqui ? 36 : 12
  x = Math.floor((W - w) / 2); y = Math.floor(H / 5)
  mocCaixa(g, x, y, w, 5 + 11 * l.length, 0xFFFF9A1E)
  if (aqui) cavSeta(g, m.seta, x + 8, y + Math.floor((11 * l.length - 13) / 2), 0xFFFFBE5A)
  l.forEach((t, i) => { mocTxt(g, J.mc.font, t, x + (aqui ? 30 : 6), y + 4 + 11 * i, [0xFFFFBE5A, 0xFFE2DCCE, 0xFFA8A296][i]) })
}

if (Platform.isClientEnvironment()) ForgeEvents.onEvent('net.minecraftforge.client.event.RenderGuiEvent$Post', event => {
  if (CAV.c == null) return
  try {
    var J = mocJ(), w = event.getWindow(), agora = Date.now(), segura = CIN.tecla != null && CIN.tecla.isDown() && J.mc.screen == null
    if (J.mc.player == null || J.mc.options.hideGui || J.mc.player.isSpectator()) return
    if (CAV.falta > 0) {      // o tempo só corre com o jogo à vista: tela aberta ou jogador morto não gastam o aviso
      if (J.mc.screen != null || !J.mc.player.isAlive()) { CAV.visto = 0; return }
      if (CAV.visto > 0) CAV.falta -= Math.min(250, agora - CAV.visto)
      CAV.visto = agora
    } else if (!segura) return
    global.cuerpoVisto = agora          // los carteles de la historia bajan mientras esto se ve (historia_cliente.js)
    J.RS.enableBlend(); J.RS.defaultBlendFunc()
    cavDesenha(event.getGuiGraphics(), J, Number(w.getGuiScaledWidth()), Number(w.getGuiScaledHeight()), segura || CIN.tecla == null ? null : CIN.tecla.getTranslatedKeyMessage())
  } catch (e) { cavErro(e) }
})
