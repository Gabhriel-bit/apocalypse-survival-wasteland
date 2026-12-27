// Apocalypse Survival - cada forno soa como o que é: acende, trabalha em volta contínua e apaga. No lugar do estalo do jogo, nunca junto com ele.
//
// Só no cliente e sem procurar blocos: um forno passa a ser conhecido quando o jogador o abre ou quando o jogo faz o estalo dele.
// Enquanto há fornos conhecidos por perto, olha se estão acesos a cada meio segundo. Sem forno por perto, nada roda.
// No máximo três trabalhando ao mesmo tempo, os mais próximos. O quarto fica com o estalo do jogo.
var SFO = { MAX: 3, PERTO: 14, LARGA: 28, CONHECE: 16, PASSO: 10, v: {}, roda: false, dim: '', erros: 0, ger: (global.SFO_GER = Number(global.SFO_GER || 0) + 1) }
var SFO_TIPO = {
  'minecraft:furnace': 'firebrick',
  'ironfurnaces:copper_furnace': 'foundry', 'ironfurnaces:iron_furnace': 'foundry', 'ironfurnaces:silver_furnace': 'foundry',
  'ironfurnaces:gold_furnace': 'gas',
  'ironfurnaces:diamond_furnace': 'resistance', 'ironfurnaces:emerald_furnace': 'resistance', 'ironfurnaces:crystal_furnace': 'resistance',
  'ironfurnaces:obsidian_furnace': 'arc', 'ironfurnaces:netherite_furnace': 'arc'
}
// o que fazer com cada forno, do mais próximo ao mais longe. Pura.
// f = { tipo, aceso, antes (aceso na última vez; undefined = primeira), soando, d2 }  ->  { acende, apaga, toca, para, esquece }
function sfoDecide(lista, S) {
  var n = 0, l2 = S.LARGA * S.LARGA, p2 = S.PERTO * S.PERTO
  return lista.map((f, i) => [f, i]).sort((a, b) => a[0].d2 - b[0].d2).map(q => {
    var f = q[0], perto = f.d2 <= p2, r = { i: q[1], acende: false, apaga: false, toca: false, para: false, esquece: !f.tipo || f.d2 > l2 }
    var soa = !r.esquece && f.aceso && perto && n < S.MAX
    if (soa) n++
    r.acende = soa && f.antes === false
    r.apaga = !r.esquece && !f.aceso && f.antes === true && perto && f.soando
    r.toca = soa && !f.soando
    r.para = f.soando && !soa
    return r
  })
}
function sfoToca(f, que, volta) {
  var tom = volta ? 0.96 + ((f.x * 7 + f.z * 13 + f.y) & 7) / 100 : 0.95 + Math.random() * 0.1     // cada forno tem o seu tom, para dois iguais não soarem como um
  var s = global.somCliente('furnace.' + f.tipo + '.' + que, 'BLOCKS', 1, tom, volta, f.x + 0.5, f.y + 0.5, f.z + 0.5)
  Client.soundManager.play(s)
  return s
}
function sfoCala(f) { if (f.som) Client.soundManager.stop(f.som); f.som = false }
function sfoLimpa() { for (var k in SFO.v) sfoCala(SFO.v[k]); SFO.v = {}; SFO.roda = false }
function sfoVe(x, y, z) {
  if (SFO.erros > 2 || !Client.level) return false
  var k = x + ' ' + y + ' ' + z
  if (SFO.v[k]) return SFO.v[k]
  var tipo = SFO_TIPO[String(Client.level.getBlock(x, y, z).id)]
  if (!tipo || Object.keys(SFO.v).length >= SFO.CONHECE) return false
  SFO.v[k] = { x: x, y: y, z: z, tipo: tipo, antes: undefined, som: false }
  if (!SFO.roda) { SFO.roda = true; SFO.dim = String(Client.level.dimension); sfoAgenda() }
  return SFO.v[k]
}
function sfoAgenda() { var g = SFO.ger; Client.scheduleInTicks(SFO.PASSO, () => { if (g == global.SFO_GER && SFO.roda) sfoPasso() }) }
function sfoPasso() {
  try {
    if (!Client.player || !Client.level || String(Client.level.dimension) != SFO.dim) { sfoLimpa(); return }
    var px = Number(Client.player.getX()), py = Number(Client.player.getY()), pz = Number(Client.player.getZ()), chaves = Object.keys(SFO.v)
    var lista = chaves.map(k => {
      var f = SFO.v[k], b = Client.level.getBlock(f.x, f.y, f.z), dx = f.x + 0.5 - px, dy = f.y + 0.5 - py, dz = f.z + 0.5 - pz
      if (f.som && !Client.soundManager.isActive(f.som)) f.som = false       // F3+T ou outro som tomou o lugar
      return { tipo: SFO_TIPO[String(b.id)] == f.tipo ? f.tipo : false, aceso: String(b.properties.get('lit')) == 'true', antes: f.antes, soando: !!f.som, d2: dx * dx + dy * dy + dz * dz }
    })
    sfoDecide(lista, SFO).forEach(r => {
      var k = chaves[r.i], f = SFO.v[k]
      if (r.para || r.esquece) sfoCala(f)
      if (r.esquece) { delete SFO.v[k]; return }
      if (r.apaga) sfoToca(f, 'shutdown', false)
      if (r.acende) sfoToca(f, 'ignite', false)
      if (r.toca) f.som = sfoToca(f, 'work', true)
      f.antes = lista[r.i].aceso
    })
    if (Object.keys(SFO.v).length == 0) { SFO.roda = false; return }
    sfoAgenda()
  } catch (e) { SFO.erros++; sfoLimpa(); console.error('[Apocalypse] som dos fornos: ' + e) }
}
if (typeof module === 'undefined') {
  global.somFornoVe = sfoVe
  // o jogo quer fazer o estalo neste ponto: true = calar, porque o som novo já está tocando
  global.somFornoChia = (x, y, z) => { var f = sfoVe(Math.floor(x), Math.floor(y), Math.floor(z)); return !!(f && f.som) }
  ClientEvents.loggedIn(event => { sfoLimpa(); if (Platform.isLoaded('lrtactical')) for (var id in global.SONS_ARMA.LR) { try { global.somArmaLR(id) } catch (e) { console.error('[Apocalypse] sons do LesRaisins: ' + e) } } })
  ClientEvents.loggedOut(event => sfoLimpa())
} else module.exports = { sfoDecide: sfoDecide, SFO: SFO, SFO_TIPO: SFO_TIPO }
