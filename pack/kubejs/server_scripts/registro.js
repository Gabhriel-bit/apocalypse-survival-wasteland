// Todo móvel do mapa pode ser revistado. O que cada um guarda sai de registro_datos.js (gerado por scripts/gen_botin.py).
//
// - O conteúdo é decidido no fim da busca. Antes disso o móvel é um bloco comum: sem dados e sem trabalho por tick.
// - Revistado, o bloco vira a versão aberta (REGISTRO.ABRE), e essa é a única marca. Os que ainda não têm versão aberta
//   ficam no lugar: o jogo guarda que já foram revistados e toca um som. Se o bloco do mod tem uma pose aberta (parts=1), usa.
// - Compartilhado: quem revista primeiro leva o que havia. Baús bons (Lootr) e a mochila pronta (pista) são de cada jogador.
// - server.persistentData.registro guarda pouco: o que alguém deixou dentro (<chave>), os móveis postos por jogador
//   (p<chave>), os revistados que não mudam de aspecto (v<chave>) e quem já abriu cada mochila (v<chave>#<uuid>).
// Dentro de função chamada várias vezes é var, não const/let (Rhino).

global.REG = { buscas: {}, vivos: {}, fin: {}, conta: { abre: 0, vacio: 0, celdas: 0 } }
const REG_Menu = Java.loadClass('net.minecraft.world.inventory.ChestMenu')
const REG_Tipo = Java.loadClass('net.minecraft.world.inventory.MenuType')
const REG_Prov = Java.loadClass('net.minecraft.world.SimpleMenuProvider')
const REG_Caja = Java.loadClass('net.minecraft.world.SimpleContainer')
const REG_PASO = 5, REG_LEJOS = 3.6
const REG_CUARTOS = ['cocina', 'garaje', 'dormitorio', 'living', 'bano', 'estudio']   // os que regCuarto reconhece
const REG_VELHO_TICKS = 72000                                                         // uma hora de alguém por perto
const REG_VACIO = { heladera: 1, basura: 1, biblioteca: 1, botiquin: 1, ropero: 1, valija: 1 }   // móveis com frase própria quando vazios
// tipos que chegaram depois da 26.12.8.0: num mundo que já existia, os de uma base não têm a anotação de quem os pôs
const REG_NOVOS = { inodoro: 1, lavabo: 1, banera: 1, cartelera: 1, diario: 1, colchon: 1, camilla: 1, balde: 1, peluche: 1, maniqui: 1, parrilla: 1, cortadora: 1 }
const REG_CAMA = /^minecraft:.*_bed$/, REG_LADO = { north: [0, -1], south: [0, 1], west: [-1, 0], east: [1, 0] }
function regTx(k) { return Text.translate('apocalypse.search.' + k) }                 // textos: assets/apocalypse_botin/lang

function regChave(level, x, y, z) { return String(level.getDimension()) + '|' + x + ',' + y + ',' + z }
function regGuarda(server) {
  var d = server.persistentData
  if (!d.contains('registro')) d.put('registro', {})
  return d.getCompound('registro')
}
// Carros e móveis grandes: o mod põe o bloco num lugar só e enche o resto do desenho com celdas invisíveis, que são o que se toca quase sempre.
// O próprio mod diz de quem é a celda (onde dois se encostam, o que a pessoa está mirando); o que se revista, se anota e se quebra é sempre o dono.
const REG_CELDA = 'doomsday_decoration:vehicle_collision'
var REG_DONOS = null
try { REG_DONOS = Java.loadClass('com.raiiiden.doomsday_decoration.block.CollisionHelpers') } catch (e) { console.warn('[registro] sem as celdas dos móveis grandes: ' + e) }
// a cama do jogo são dois blocos: a cabeceira vale pelo pé, que é o bloco que fica anotado
function regPe(b, quem) {
  if (String(b.id) == REG_CELDA) {
    var o = null
    try { if (REG_DONOS) o = REG_DONOS.pickOwner(b.level, b.pos, quem || null) } catch (e) { console.error('[registro] celda: ' + e) }
    return o ? b.level.getBlock(o.getX(), o.getY(), o.getZ()) : b
  }
  if (!REG_CAMA.test(String(b.id)) || String(b.properties.get('part')) != 'head') return b
  var l = REG_LADO[String(b.properties.get('facing'))], pe = b.level.getBlock(b.x - l[0], b.y, b.z - l[1])
  return String(pe.id) == String(b.id) ? pe : b
}
// de noite ou com trovoada a cama só serve para dormir
function regHoraDeDormir(level) { var h = Number(level.getLevelData().getDayTime()) % 24000; return h >= 12000 && h < 23500 || !!level.isThundering() }
// a chave que diz "já revistado", ou null se o próprio bloco muda de aspecto
function regMarca(tipo, id, k, uuid) { return tipo == 'pista' ? 'v' + k + '#' + uuid : global.REGISTRO.ABRE[id] ? null : 'v' + k }

// --- decidir: só cálculo, testado sem o jogo (testes/unit/registro.test.js)
// peso de cada grupo conforme como a casa terminou
function regFactor(R, fin, g) {
  var f = R.FINAL[fin] || {}
  return (R.BUENO.indexOf(g) >= 0 ? f.todo || 1 : 1) * (f[g] || 1)
}
// tabela de um móvel, da mais precisa à mais geral. `lugar` vazio = uma casa
function regTabla(R, tipo, lugar, cuarto) {
  lugar = lugar || 'casa'
  return R.TABLA[tipo + '|' + lugar + '.' + cuarto] || R.TABLA[tipo + '|' + lugar] || R.TABLA[tipo + '|' + cuarto] || R.TABLA[tipo]
}
function regElige(R, tipo, cuarto, fin, azar, lugar) {
  var t = regTabla(R, tipo, lugar, cuarto), x = azar() * 1000
  for (var g in t) { x -= t[g] * regFactor(R, fin, g); if (x < 0) return g }
  return null
}
function regFin(R, tem) {
  for (var i = 0; i < R.SENAL.length; i++) {
    for (var j = 0; j < R.SENAL[i][1].length; j++) if (tem(R.SENAL[i][1][j])) return R.SENAL[i][0]
  }
  return 'caminaron'
}
// percorre o cômodo a partir do móvel sem atravessar parede nem porta; o que está perto pesa mais. nome(x,y,z) -> id do bloco
function regCuarto(R, x0, y0, z0, nome) {
  var visto = {}, q = [[x0, y0, z0, 0]], voto = {}, i = 0, D = [[1, 0, 0], [-1, 0, 0], [0, 0, 1], [0, 0, -1], [0, 1, 0], [0, -1, 0]]
  visto[x0 + ',' + y0 + ',' + z0] = 1
  while (i < q.length && i < 220) {
    var p = q[i++]
    for (var k = 0; k < 6; k++) {
      var x = p[0] + D[k][0], y = p[1] + D[k][1], z = p[2] + D[k][2], c = x + ',' + y + ',' + z
      if (visto[c] || Math.abs(x - x0) > 6 || Math.abs(z - z0) > 6 || Math.abs(y - y0) > 2) continue
      visto[c] = 1
      var n = nome(x, y, z), s = n.split(':')[1], r = s.endsWith('_bed') ? 'dormitorio' : R.PISTA[s]
      if (r) voto[r] = (voto[r] || 0) + 1 / (1 + p[3])
      if (n == 'minecraft:air' || s.endsWith('_bed') || s.indexOf('carpet') >= 0 || n.startsWith('doomsday') && !/planking|wallpaper|cement|brick|marble|tiles|door/.test(s)) q.push([x, y, z, p[3] + 1])
    }
  }
  global.REG.conta.celdas += i
  var melhor = 'paso', v = 0
  for (var a in voto) if (voto[a] > v) { v = voto[a]; melhor = a }
  return melhor
}

// --- o jogo
// como a casa terminou: olha uma vez por pedaço de mapa e lembra enquanto o servidor está ligado
function regFinDe(level, x, y, z) {
  var k = String(level.getDimension()) + '|' + (x >> 4) + ',' + (y >> 4) + ',' + (z >> 4)
  if (global.REG.fin[k]) return global.REG.fin[k]
  var ids = {}, bx = (x >> 4) << 4, bz = (z >> 4) << 4, by = Math.max(level.getMinBuildHeight(), y - 5)
  for (var i = 0; i < 16; i++) for (var j = 0; j < 16; j++) for (var h = 0; h < 11; h++) {
    var n = String(level.getBlock(bx + i, by + h, bz + j).id)
    if (n.startsWith('doomsday')) ids[n.split(':')[1]] = 1
  }
  return global.REG.fin[k] = regFin(global.REGISTRO, n => ids[n] === 1)
}
// Mundo criado antes desta versão: não há registro de quem pôs cada móvel. A estante de livros fica de fora, e também tudo o que
// está num chunk com mais de uma hora de alguém por perto, que é uma base. Decide uma vez, na primeira vez que o mundo abre.
ServerEvents.loaded(e => {
  var d = regGuarda(e.server)
  ;['mundo', 'mundo2'].forEach(k => { if (!d.contains(k)) d.putString(k, Number(e.server.overworld().getLevelData().getGameTime()) > 200 ? 'velho' : 'novo') })
})
function regEhDeJogador(level, x, y, z, id) {
  var d = regGuarda(level.getServer())
  if (d.contains('p' + regChave(level, x, y, z))) return true
  if (String(d.getString(REG_NOVOS[global.REGISTRO.TIPO[id]] ? 'mundo2' : 'mundo')) != 'velho') return false
  return id == 'minecraft:bookshelf' || Number(level.getChunk(x >> 4, z >> 4).getInhabitedTime()) > REG_VELHO_TICKS
}
// o que sai de um móvel: lista de ItemStack. O jogador vai sempre: sem ele, os portões de capítulo das tabelas nunca abrem
function regSaca(level, x, y, z, tipo, player) {
  var R = global.REGISTRO, r = []
  if (tipo == 'pista') { Utils.rollChestLoot('apocalypse:registro/cofre_pista', player).forEach(s => { if (!s.isEmpty()) r.push(s) }); return r }
  // prédio público: quem diz lugar e cômodo é global.cuartoDe, dos edifícios. 'hogar' (casas e apartamentos) ou sem essa função: o de sempre
  var q = global.cuartoDe ? global.cuartoDe(level, x, y, z) : null, lugar = q && q.lugar != 'hogar' && q.lugar != 'casa' ? String(q.lugar) : ''
  var local = q && !lugar && q.cuarto == 'local'                       // salão de um comércio pequeno com moradia em cima
  var cuarto = lugar || local ? String(q.cuarto) : REG_CUARTOS.some(c => R.TABLA[tipo + '|' + c])
    ? regCuarto(R, x, y, z, (a, b, c) => String(level.getBlock(a, b, c).id)) : ''
  var fin = lugar || local || tipo == 'armero' ? '' : regFinDe(level, x, y, z)
  for (var i = 0; i < (R.TIRADAS[tipo] || 1); i++) {
    var g = regElige(R, tipo, cuarto, fin, () => Math.random(), lugar)
    if (g) Utils.rollChestLoot('apocalypse:registro/grupo_' + g, player).forEach(s => { if (!s.isEmpty()) r.push(s) })
  }
  // o suporte com armas à mostra dá sempre uma: se a sorteada ainda espera um capítulo, sai uma da polícia, que não espera nenhum
  if (tipo == 'armero' && !r.length) Utils.rollChestLoot('apocalypse:registro/grupo_arma_policia', player).forEach(s => { if (!s.isEmpty()) r.push(s) })
  global.REG.conta.abre++
  if (!r.length) global.REG.conta.vacio++
  // o papel de quem viveu ali (notas_lugares.js): soma ao saque, e um erro nele não corta o resto.
  // A caixa do móvel tem 9 lugares: cheia, o papel espera o móvel seguinte em vez de tirar um item
  var nota = null
  try { if (r.length < 9 && global.notaDoLugar) nota = global.notaDoLugar(level, x, y, z, player) } catch (e) { console.error('[registro] papel: ' + e) }
  if (nota != null) r.unshift(nota)
  return r
}
// o bloco passa à versão aberta sem avisar os vizinhos (18): os móveis encostados não mudam de forma
function regAbre(level, block) {
  var novo = global.REGISTRO.ABRE[String(block.id)], p = block.properties, q = {}
  if (novo) { if (p && p.containsKey('facing')) q.facing = String(p.get('facing')); block.set(novo, q, 18); return }
  if (!p || !p.containsKey('parts')) return                            // sem versão aberta: fica igual
  p.forEach((a, b) => { q[String(a)] = String(b) })
  q.parts = '1'
  block.set(String(block.id), q, 18)
}
// com new REG_Caja(9) o KubeJS toma o 9 por UM item e faz uma caixa de um lugar: vão nove pilhas vazias
function regNuevaCaja() { return new REG_Caja([0, 0, 0, 0, 0, 0, 0, 0, 0].map(() => Item.empty)) }
function regCaja(level, x, y, z, itens, de) {
  var k = regChave(level, x, y, z) + (de || ''), c = global.REG.vivos[k], srv = level.getServer(), salvo = regGuarda(srv)
  if (c) return c
  if (!itens && !salvo.contains(k)) return null
  c = regNuevaCaja()
  if (itens) itens.forEach((s, i) => { if (i < 9) c.setItem(i, s) })
  else {                                                              // índice à mão: o forEach de uma lista do Java não passa o segundo dado
    var l = salvo.getList(k, 10)
    for (var i = 0; i < l.size() && i < 9; i++) { var t = l.getCompound(i), s = Item.of(String(t.getString('id')), t.getInt('n')); c.setItem(i, t.contains('t') ? s.withNBT(t.get('t')) : s) }
  }
  c.addListener(q => regSalva(srv, k, q))
  regSalva(srv, k, c)
  return global.REG.vivos[k] = c
}
function regSalva(srv, k, c) {
  var l = [], d = regGuarda(srv)
  for (var i = 0; i < 9; i++) {
    var s = c.getItem(i)
    if (!s.isEmpty()) { var t = { id: String(s.id), n: NBT.i(s.count) }; if (s.nbt) t.t = s.nbt; l.push(t) }
  }
  if (l.length) d.put(k, l)
  else { d.remove(k); delete global.REG.vivos[k] }
}
function regMostra(player, c, titulo) {
  player.openMenu(new REG_Prov((id, inv, p) => new REG_Menu(REG_Tipo.GENERIC_9x1, id, inv, c, 1), titulo))
}
function regSom(level, x, y, z, som, vol, tom) { level.getServer().runCommandSilent('execute in ' + level.dimension + ' run playsound minecraft:' + som + ' block @a ' + x + ' ' + y + ' ' + z + ' ' + vol + ' ' + tom) }
// quem espalha o barulho é o Mob Senses, que já escuta os eventos do jogo e desconta parede, chuva e andar agachado.
// Alcances em config/mobsenses-server.properties: comer 8, abrir um recipiente 12, quebrar um bloco 18
const REG_GE = Java.loadClass('net.minecraft.world.level.gameevent.GameEvent')
const REG_RUIDO = { bajo: REG_GE.EAT, medio: REG_GE.CONTAINER_OPEN, alto: REG_GE.BLOCK_DESTROY }
// As formas de level.gameEvent com posição são ambíguas para o KubeJS (BlockPos ou Vec3). A do jogador leva um dado só: o barulho sai dele, a menos de 4 blocos.
// Um erro aqui nunca corta o resto: o saque vale mais que o barulho.
function regRuido(player, x, y, z, qual) { if (REG_RUIDO[qual]) try { player.gameEvent(REG_RUIDO[qual]) } catch (e) { console.error('[registro] barulho: ' + e) } }
function regTermina(player, b, tipo) {
  var level = b.level, x = b.x, y = b.y, z = b.z, id = String(b.id), itens = regSaca(level, x, y, z, tipo, player)
  var de = tipo == 'pista' ? '#' + player.uuid : '', marca = regMarca(tipo, id, regChave(level, x, y, z), player.uuid)
  if (marca) regGuarda(level.getServer()).putBoolean(marca, true)
  if (!de) regAbre(level, b)
  var raio = global.REGISTRO.MODO[tipo].r
  var caja = itens.length ? regCaja(level, x, y, z, itens, de) : null     // guardado antes de qualquer outra coisa
  if (marca) regSom(level, x, y, z, 'block.barrel.close', 0.7, 0.8)       // o bloco não muda: o som diz que acabou
  regRuido(player, x, y, z, raio < 5 ? '' : raio < 8 ? 'bajo' : 'medio')
  if (!caja) return player.displayClientMessage(regTx('empty.' + (REG_VACIO[tipo] ? tipo : 'any')).gray(), true)
  player.displayClientMessage(Text.of(''), true)
  regMostra(player, caja, regTx('done'))
}
function regPasso(server, uuid) {
  var s = global.REG.buscas[uuid]
  if (!s) return
  var p = s.player, b = s.level.getBlock(s.x, s.y, s.z), m = global.REGISTRO.MODO[s.tipo]
  var dx = p.x - s.cx - 0.5, dy = p.y + 1 - s.cy, dz = p.z - s.cz - 0.5      // da celda tocada: a outra ponta de um carro fica longe
  // a marca é olhada de novo: se dois revistam o mesmo carro, o segundo a terminar não leva outra vez
  var marca = regMarca(s.tipo, s.id, regChave(s.level, s.x, s.y, s.z), uuid)
  if (!p.isAlive() || p.getLevel() != s.level || dx * dx + dy * dy + dz * dz > REG_LEJOS * REG_LEJOS || p.hurtTime > 0 || String(b.id) != s.id || marca && regGuarda(server).contains(marca)) {
    delete global.REG.buscas[uuid]
    if (p.isAlive()) p.displayClientMessage(regTx('stopped').gray(), true)
    return
  }
  s.t += REG_PASO
  if (s.t >= m.t) { delete global.REG.buscas[uuid]; return regTermina(p, b, s.tipo) }
  if (s.t % 10 == 0) regSom(s.level, s.x, s.y, s.z, m.s, 0.35, (0.7 + Math.random() * 0.3).toFixed(2))
  regBarra(p, s.t / m.t)
  server.scheduleInTicks(REG_PASO, () => regPasso(server, uuid))
}
function regBarra(p, f) { var n = Math.round(f * 10); p.displayClientMessage(regTx('doing').gray().append(Text.of(' ')).append(Text.yellow('|'.repeat(n))).append(Text.darkGray('|'.repeat(10 - n))), true) }

BlockEvents.rightClicked(e => {
  if (String(e.hand) != 'MAIN_HAND' || e.player.isFake()) return
  var b = regPe(e.block, e.player), id = String(b.id), tipo = global.REGISTRO.TIPO[id], u = String(e.player.uuid), cama = REG_CAMA.test(id)
  if (cama && regHoraDeDormir(b.level)) return
  if (!tipo) {                                                        // já aberto: só responde se alguém deixou algo
    if (global.REG_ABIERTO[id] && !e.player.shiftKeyDown) {
      var c = regCaja(b.level, b.x, b.y, b.z, null)
      if (c) { regMostra(e.player, c, regTx('done')); e.cancel() }
    }
    return
  }
  if (e.player.shiftKeyDown && tipo != 'pista') return
  var k = regChave(b.level, b.x, b.y, b.z)
  if (global.REGISTRO.ABRE[id] && regGuarda(e.server).contains('v' + k)) {   // revistado numa versão em que ainda não tinha a forma aberta: ganha a forma, não dá outra vez
    regGuarda(e.server).remove('v' + k); regAbre(b.level, b)
    var resto = regCaja(b.level, b.x, b.y, b.z, null)
    if (resto) regMostra(e.player, resto, regTx('done')); else e.player.displayClientMessage(regTx('again').gray(), true)
    return e.cancel()
  }
  var marca = regMarca(tipo, id, regChave(b.level, b.x, b.y, b.z), u)
  if (marca && regGuarda(e.server).contains(marca)) {                 // já revistado, com o mesmo aspecto
    var sobra = regCaja(b.level, b.x, b.y, b.z, null, tipo == 'pista' ? '#' + u : '')
    if (sobra) regMostra(e.player, sobra, regTx('done'))
    else if (tipo == 'pista' || !cama && e.player.mainHandItem.isEmpty()) e.player.displayClientMessage(regTx('again').gray(), true)
    if ((sobra || tipo == 'pista') && !cama) e.cancel()                          // sem nada dentro o bloco volta a ser do mod: dá para deitar na cama ou construir encostado
    return
  }
  if (e.player.shiftKeyDown || regEhDeJogador(b.level, b.x, b.y, b.z, id)) return
  if (!global.REG.buscas[u]) {
    global.REG.buscas[u] = { player: e.player, level: b.level, x: b.x, y: b.y, z: b.z, cx: e.block.x, cy: e.block.y, cz: e.block.z, id: id, tipo: tipo, t: 0 }
    regSom(b.level, b.x, b.y, b.z, global.REGISTRO.MODO[tipo].s, 0.6, 0.85)
    regBarra(e.player, 0)
    e.server.scheduleInTicks(REG_PASO, () => regPasso(e.server, u))
  }
  if (!cama) e.cancel()                                               // a cama também marca o ponto de volta, como sempre
})
// carro que o arranque não conseguiu registrar (startup_scripts/registro_autos.js): sem versão aberta, o jogo guarda que já foi revistado
if (global.AUTOS_REVISADOS) global.AUTOS_REVISADOS.forEach(n => { if (!global.AUTOS_OK[n]) delete global.REGISTRO.ABRE['doomsday_decoration:' + n] })
global.REG_ABIERTO = {}
for (var regId in global.REGISTRO.ABRE) global.REG_ABIERTO[global.REGISTRO.ABRE[regId]] = 1

// móvel posto por um jogador é decoração: não dá saque, e fica anotado quem pôs
BlockEvents.placed(e => {
  var b = regPe(e.block), id = String(b.id)
  if (e.entity && e.entity.isPlayer() && (global.REGISTRO.TIPO[id] || global.DES_MUEBLE && global.DES_MUEBLE[id])) regGuarda(e.server).putString('p' + regChave(e.level, b.x, b.y, b.z), String(e.entity.uuid))
})
// o que há dentro de um móvel que vai embora: sem revistar, o saque dele; já revistado, o que alguém deixou. Apaga o que estava guardado
function regVacia(b, server, player) {
  var id = String(b.id), tipo = global.REGISTRO.TIPO[id], k = regChave(b.level, b.x, b.y, b.z), d = regGuarda(server), l = []
  if (tipo == 'pista') { if (!d.contains('v' + k + '#' + player.uuid)) l = regSaca(b.level, b.x, b.y, b.z, tipo, player) }
  else if (tipo && !d.contains('v' + k) && !regEhDeJogador(b.level, b.x, b.y, b.z, id)) l = regSaca(b.level, b.x, b.y, b.z, tipo, player)
  else { var c = regCaja(b.level, b.x, b.y, b.z, null); if (c) for (var i = 0; i < 9; i++) if (!c.getItem(i).isEmpty()) l.push(c.getItem(i).copy()) }
  d.remove('p' + k); d.remove('v' + k); d.remove(k); delete global.REG.vivos[k]
  l.forEach(s => b.popItem(s))
}
BlockEvents.broken(e => {
  var b = regPe(e.block, e.player), id = String(b.id)
  if (global.REGISTRO.TIPO[id] || global.REG_ABIERTO[id] || global.DES_MUEBLE && global.DES_MUEBLE[id]) regVacia(b, e.server, e.player)
})
PlayerEvents.loggedOut(e => { delete global.REG.buscas[String(e.player.uuid)] })
