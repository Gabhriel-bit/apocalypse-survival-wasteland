// Integração: agarrão com mordida, com dois jogadores conectados e zumbis de verdade. O que importa: ninguém fica preso, aconteça o que acontecer.
const IGA = { x: 0, y: 200, z: 0 }
const IGA_Atr = Java.loadClass('net.minecraft.world.entity.ai.attributes.Attributes'), IGA_Lso = Java.loadClass('sfiomn.legendarysurvivaloverhaul.util.CapabilityUtil'), IGA_Parte = Java.loadClass('sfiomn.legendarysurvivaloverhaul.api.bodydamage.BodyPartEnum'), IGA_Regras = Java.loadClass('net.minecraft.world.level.GameRules')
const IGA_CORPO = ['HEAD', 'RIGHT_ARM', 'LEFT_ARM', 'CHEST', 'RIGHT_LEG', 'RIGHT_FOOT', 'LEFT_LEG', 'LEFT_FOOT']
function igaVel(p) { return Number(p.getAttributeValue(IGA_Atr.MOVEMENT_SPEED)) }
// quem mexe na velocidade: nome e conta de cada modificador
function igaQuem(p) { var t = []; p.getAttribute(IGA_Atr.MOVEMENT_SPEED).getModifiers().forEach(m => { t.push(String(m.getName()) + ' ' + Number(m.getAmount()).toFixed(3)) }); return t }
// o pé mais ferido, de 0 a 1: com 0,2 ou menos o Legendary Survival põe Lentidão, venha o golpe de onde vier
function igaPe(p) { var b = IGA_Lso.getBodyDamageCapability(p); return Math.min(Number(b.getBodyPartHealthRatio(IGA_Parte.RIGHT_FOOT)), Number(b.getBodyPartHealthRatio(IGA_Parte.LEFT_FOOT))) }
function igaCorpo(p) { var b = IGA_Lso.getBodyDamageCapability(p); IGA_CORPO.forEach(n => { b.setBodyPartDamage(IGA_Parte.valueOf(n), 0) }) }
function igaDiz(p) { return igaVel(p).toFixed(4) + ', pé ' + igaPe(p).toFixed(2) + ', modificadores: ' + (igaQuem(p).join(' + ') || 'nenhum') }
// O que a suíte troca no mundo e nos scripts. Volta quando ela deixa de ser a atual: acabou, um passo quebrou ou passou do tempo. O da base corre antes, no mesmo tick
var IGA_ANTES = null
function igaNascem(l) { try { return l.getGameRules().getBoolean(IGA_Regras.RULE_DOMOBSPAWNING) == true } catch (e) { console.warn('[INT] agarre: doMobSpawning ilegível, fica ligado: ' + e); return true } }
function igaGuarda(c) {
  if (IGA_ANTES != null) return
  IGA_ANTES = { level: c.level, server: c.server, hora: Number(c.level.getDayTime()), nascem: igaNascem(c.level), azar: AGA.azar, cena: global.cineProtegido, pen: typeof penFalta == 'function' ? penFalta : null }
}
function igaDevolve() {
  var g = IGA_ANTES
  IGA_ANTES = null
  // cada coisa na sua vez: se uma falhar, as outras voltam igual
  ;[() => { if (g.pen != null) penFalta = g.pen },
    () => { if (g.cena) global.cineProtegido = g.cena; else delete global.cineProtegido },
    () => { Object.keys(AGA.de).forEach(u => agaFin(u, 'corta')); AGA.azar = g.azar; AGA.morde = false; AGA.de = {}; AGA.zombi = {}; AGA.sale = []; AGA.libre = {}; AGA.prot = {}; AGA.pantalla = {} },
    () => { g.server.runCommandSilent('gamerule doMobSpawning ' + g.nascem) },
    () => { g.level.setDayTime(g.hora) },
    () => { intLimpa(g.level, IGA.x, IGA.y, IGA.z, 20) }
  ].forEach(f => { try { f() } catch (e) { console.error('[INT] agarre não devolveu: ' + e) } })
}
ServerEvents.tick(event => { if (IGA_ANTES != null && (INT.atual == null || INT.atual.nome != 'agarre')) igaDevolve() })
// o jogador de prova é gravado ao sair: sem isto entraria na suíte seguinte mordido e com o pé ferido
PlayerEvents.loggedOut(event => { if (IGA_ANTES == null || !event.player.isAlive()) return; try { igaCorpo(event.player); event.player.removeAllEffects(); event.player.setHealth(event.player.getMaxHealth()) } catch (e) { console.error('[INT] agarre: ' + e) } })
function igaZ(c, x, z) { var e = intMob(c.level, 'minecraft:zombie', IGA.x + x, IGA.y, IGA.z + z, { PersistenceRequired: true, NoAI: true, HandItems: [{}, {}], ArmorItems: [{}, {}, {}, {}] }); e.setBaby(false); return e }
function igaPronto(p) {        // de pé, no lugar, olhando para +Z, sem descanso nem proteção
  var u = agaU(p)
  delete AGA.libre[u]; delete AGA.prot[u]; delete AGA.pantalla[u]
  if (AGA.de[u]) agaFin(u, 'corta')
  delete AGA.libre[u]
  if (String(p.level.getDimension()) == 'minecraft:overworld') p.teleportTo(IGA.x + 0.5, IGA.y, IGA.z + 0.5)
  p.setDeltaMovement(new AGA_Vec(0, 0, 0))        // o jogador de prova não tem cliente: o empurrão do golpe anterior o arrastaria
  igaCorpo(p); p.setYaw(0); p.setOnGround(true); p.setHealth(p.getMaxHealth()); p.invulnerableTime = 0; p.removeAllEffects(); p.setGameMode('survival')
}
// um golpe corpo a corpo de verdade, com a sorte a favor do agarrão
function igaPega(c, p) {
  igaPronto(p); if (c.v.z) c.v.z.discard()
  c.v.z = igaZ(c, 0, 1.3); AGA.azar = () => 0
  c.v.z.doHurtTarget(p); AGA.azar = () => 1
  return global.agaDe(p)
}
function igaLivre(c, p, nome) {
  var u = agaU(p)
  c.ok(nome + ': livre', !global.agaDe(p) && AGA.de[u] === undefined)
  c.igual(nome + ': sem resto', Object.keys(AGA.de).length + '/' + Object.keys(AGA.zombi).length, '0/0')
  // só um pé ferido pela mordida pode deixá-lo mais lento, como com qualquer golpe; o agarrão em si não põe nada
  var pe = igaPe(p) <= 0.2 && igaQuem(p).every(m => m.indexOf('slowness') >= 0)
  c.ok(nome + ': anda na velocidade de sempre', Math.abs(igaVel(p) - c.v.vel) < 0.001 || (c.v.mordeu && pe), igaDiz(p))
}
function igaToques(c, p) { for (var i = 0; i < 12; i++) { AGA.de[agaU(p)].ult = -9; AGR.tecla(AGA.de[agaU(p)], true, AGA.tick) } }

intSuite('agarre', c => [
  [0, () => {
    igaGuarda(c); intPlataforma(c.server, IGA.x, IGA.y, IGA.z, 12); intDia(c.server, 5, 6000); c.server.runCommandSilent('gamerule doMobSpawning false')
    c.v.a = intBot(c.server, 'BotAna', IGA.x, IGA.y, IGA.z); c.v.b = intBot(c.server, 'BotBeto', IGA.x + 6, IGA.y, IGA.z)
    if (typeof penFalta == 'function') penFalta = () => false       // o primeiro encontro tem a prova dele
  }],
  // quem acaba de aparecer não recebe dano durante 60 ticks
  [70, () => {
    igaPronto(c.v.a); c.v.vel = igaVel(c.v.a); c.v.z = igaZ(c, 0, 1.3); var n = 0
    AGA.azar = () => Math.random(); for (var i = 0; i < 6000; i++) if (agaPuede(c.v.a, c.v.z)) n++
    c.ok('6 % dos golpes', n > 6000 * 0.047 && n < 6000 * 0.073, (n / 60).toFixed(2) + ' %')
    intDia(c.server, 1, 6000); AGA.azar = () => 0; c.ok('no dia 1 não', !agaPuede(c.v.a, c.v.z)); intDia(c.server, 2, 0); c.ok('no dia 2 sim', agaPuede(c.v.a, c.v.z)); intDia(c.server, 5, 6000)
    // a tirada de infecção é a do golpe de sempre
    var pega = f => { var k = 0; for (var j = 0; j < 400; j++) { c.v.a.removeAllEffects(); c.v.a.setHealth(c.v.a.getMaxHealth()); c.v.a.invulnerableTime = 0; f(); if (c.v.a.hasEffect('hordes:infected')) k++ } return k / 4 }
    AGA.azar = () => 1; var g = pega(() => c.v.z.doHurtTarget(c.v.a)), m = pega(() => { AGA.morde = true; c.v.a.attack(c.v.a.damageSources().mobAttack(c.v.z), AGR.MORDIDA); AGA.morde = false })
    c.ok('infecta igual a um golpe comum', Math.abs(g - m) < 12, 'golpe ' + g + ' %, mordida ' + m + ' %'); c.v.a.removeAllEffects()
  }],
  // 800 golpes ferem o corpo: a lentidão que sobra é do pé, não do agarrão, e some quando o corpo sara
  [45, () => { c.igual('nenhum agarrão até aqui', Object.keys(AGA.de).length + Object.keys(AGA.libre).length, 0); c.ok('lento sem agarrão nenhum, só com o pé ferido', igaPe(c.v.a) > 0.2 || igaVel(c.v.a) < c.v.vel - 0.001, igaDiz(c.v.a)); igaPronto(c.v.a) }],
  [45, () => { c.ok('com o corpo são, a velocidade volta', Math.abs(igaVel(c.v.a) - c.v.vel) < 0.001, igaDiz(c.v.a)) }],
  // ---- 12 toques
  [5, () => { c.ok('um golpe vira agarrão', igaPega(c, c.v.a)); c.igual('agarrar não tira vida', c.v.a.getHealth(), c.v.a.getMaxHealth()); c.v.a.setYaw(20) }],
  [12, () => {
    c.ok('o zumbi encosta', Math.abs(Number(c.v.z.getZ()) - Number(c.v.a.getZ()) - AGR.DIST) < 0.02, Number(c.v.z.getZ()) - Number(c.v.a.getZ()))
    var h = Number(c.v.z.getHealth()); c.v.z.invulnerableTime = 0; c.v.z.attack(c.level.damageSources().playerAttack(c.v.a), 5); c.igual('o agarrado não bate', c.v.z.getHealth(), h)
    c.v.a.teleportTo(IGA.x + 1.2, IGA.y, IGA.z + 0.5)
  }],
  [2, () => { c.ok('e não sai andando', Math.abs(Number(c.v.a.getX()) - IGA.x - 0.5) < 0.31, c.v.a.getX()); igaToques(c, c.v.a) }],
  [12, () => {
    igaLivre(c, c.v.a, '12 toques'); c.igual('sem dano', c.v.a.getHealth(), c.v.a.getMaxHealth()); var d = Number(c.v.z.getZ()) - IGA.z - 0.5
    c.ok('o zumbi sai empurrado', d > 0.95 && d < 1.2, d); c.ok('e fica tonto', c.v.z.hasEffect('minecraft:slowness')); AGA.azar = () => 0; c.v.z.doHurtTarget(c.v.a); c.ok('20 s sem outro agarrão', !global.agaDe(c.v.a)); AGA.azar = () => 1
  }],
  // ---- mordida
  [25, () => {
    // o mesmo golpe, com e sem a mordida: só o golpe comum empurra
    var emp = m => { var a = c.v.a, v; igaPronto(a); a.setDeltaMovement(new AGA_Vec(0, 0, 0)); AGA.morde = m; try { a.attack(a.damageSources().mobAttack(c.v.z), 1) } finally { AGA.morde = false }; v = a.getDeltaMovement(); a.setDeltaMovement(new AGA_Vec(0, 0, 0)); return Math.abs(Number(v.x())) + Math.abs(Number(v.z())) }
    AGA.azar = () => 1; var solto = emp(false); c.v.empurra = emp(true); c.ok('um golpe comum empurra', solto > 0.05, solto)
    c.ok('agarra de novo', igaPega(c, c.v.a)); c.v.h = Number(c.v.a.getHealth()) }],
  [58, () => { c.igual('até os 3 s não há dano', c.v.a.getHealth(), c.v.h) }],
  [10, () => { var q = c.v.h - Number(c.v.a.getHealth()), dif = String(c.level.getDifficulty()), quer = { EASY: 4, NORMAL: 6, HARD: 9 }[dif]; c.ok('perdeu: mordida', Math.abs(q - quer) <= 0.1, q + ' de vida, esperado ' + quer + ', dificuldade ' + dif); c.ok('a mordida não o joga para trás', c.v.empurra !== undefined && c.v.empurra < 0.01, c.v.empurra); c.v.h = Number(c.v.a.getHealth()) }],
  [16, () => { c.v.mordeu = true; igaLivre(c, c.v.a, 'mordido'); c.v.mordeu = false; c.ok('morde uma vez só', Number(c.v.a.getHealth()) >= c.v.h - 0.01, c.v.a.getHealth()) }],
  // ---- manter a tecla
  [5, () => { igaPega(c, c.v.a); AGR.tecla(AGA.de[agaU(c.v.a)], true, AGA.tick); AGA.azar = () => 0.5 }],
  [64, () => { igaLivre(c, c.v.a, 'manter a tecla'); c.igual('sem dano', c.v.a.getHealth(), c.v.a.getMaxHealth()) }],
  // ---- o companheiro mata o zumbi
  [25, () => { igaPega(c, c.v.a); igaLivre({ ok: () => {}, igual: () => {}, v: c.v }, c.v.a, '') }],
  [10, () => { c.ok('o companheiro segue livre', !global.agaDe(c.v.b)); c.v.z.invulnerableTime = 0; c.v.z.attack(c.level.damageSources().playerAttack(c.v.b), 9999) }],
  [3, () => { igaLivre(c, c.v.a, 'zumbi morto'); c.igual('sem dano', c.v.a.getHealth(), c.v.a.getMaxHealth()) }],
  [25, () => { igaPega(c, c.v.a) }],
  [10, () => { c.v.z.discard() }],
  [3, () => { igaLivre(c, c.v.a, 'zumbi sumiu') }],
  // ---- outro mundo, longe, morte, espectador, cena
  [25, () => { c.ok('agarra', igaPega(c, c.v.a)) }],
  [10, () => { c.server.runCommandSilent('execute in minecraft:the_nether run tp BotAna 0 120 0') }],
  [3, () => { c.igual('está no Nether', c.v.a.level.getDimension(), 'minecraft:the_nether'); igaLivre(c, c.v.a, 'mudou de mundo'); c.server.runCommandSilent('execute in minecraft:overworld run tp BotAna ' + (IGA.x + 0.5) + ' ' + IGA.y + ' ' + (IGA.z + 0.5)) }],
  [70, () => { c.ok('agarra', igaPega(c, c.v.a)) }],
  [10, () => { c.v.a.teleportTo(IGA.x + 9.5, IGA.y, IGA.z + 0.5) }],
  [3, () => { igaLivre(c, c.v.a, 'teleportado'); c.ok('e fica onde o levaram', Number(c.v.a.getX()) > IGA.x + 9) }],
  [25, () => { c.ok('agarra', igaPega(c, c.v.a)) }],
  [10, () => { c.v.a.setGameMode('spectator') }],
  [3, () => { igaLivre(c, c.v.a, 'espectador') }],
  [25, () => { c.ok('agarra', igaPega(c, c.v.a)) }],
  [10, () => { global.cineProtegido = p => true }],
  [3, () => { igaLivre(c, c.v.a, 'começou uma cena'); delete AGA.libre[agaU(c.v.a)]; AGA.azar = () => 0; c.ok('em cena não agarra', !agaPuede(c.v.a, c.v.z)); global.cineProtegido = IGA_ANTES.cena; AGA.azar = () => 1 }],
  [25, () => { c.ok('agarra', igaPega(c, c.v.a)) }],
  [10, () => { c.v.a = intRenasce(c.server, 'BotAna') }],
  [3, () => { igaLivre(c, c.v.a, 'morreu'); intLeva(c.v.a, IGA.x, IGA.y, IGA.z) }],
  // ---- a mordida mata: sem a queda de 45 s (muerte.js), é a morte de sempre, com o cadáver e o renascer de sempre
  [70, () => { c.ok('agarra', igaPega(c, c.v.a)); c.v.queda = !!global.mtCaido; c.v.a.give('minecraft:iron_ingot') }],
  [50, () => { c.v.a.setHealth(1) }],
  [20, () => {
    if (c.v.queda) return
    c.ok('a mordida mata', !c.v.a.isAlive(), c.v.a.getHealth()); c.igual('morto: sem resto', Object.keys(AGA.de).length + '/' + Object.keys(AGA.zombi).length, '0/0')
    var q = 0; c.level.getEntities().forEach(e => { if (String(e.type) == 'corpse:corpse' && Math.abs(Number(e.getX()) - IGA.x) < 4 && Math.abs(Number(e.getZ()) - IGA.z) < 4) q++ }); c.ok('deixa o cadáver de sempre', q > 0, q)
  }],
  [5, () => { c.v.a = intRenasce(c.server, 'BotAna'); intLeva(c.v.a, IGA.x, IGA.y, IGA.z) }],
  [5, () => { igaLivre(c, c.v.a, 'renasceu'); c.ok('vivo e inteiro', c.v.a.isAlive() && Number(c.v.a.getHealth()) > 1, c.v.a.getHealth()) }],
  // ---- cai a conexão
  [70, () => { c.ok('agarra', igaPega(c, c.v.a)) }],
  [10, () => { intSai(c.server, 'BotAna') }],
  [3, () => { c.igual('saiu: sem resto', Object.keys(AGA.de).length + '/' + Object.keys(AGA.zombi).length, '0/0'); c.v.a = intBot(c.server, 'BotAna', IGA.x, IGA.y, IGA.z) }],
  [70, () => { igaLivre(c, c.v.a, 'voltou') }],
  // ---- os dois ao mesmo tempo, cada um com o seu
  [5, () => { igaPega(c, c.v.a); var z = igaZ(c, 6, 1.3), b = c.v.b; b.setYaw(0); b.setOnGround(true); b.invulnerableTime = 0; b.teleportTo(IGA.x + 6.5, IGA.y, IGA.z + 0.5); AGA.azar = () => 0; z.doHurtTarget(b); AGA.azar = () => 1; c.v.z2 = z; c.igual('dois jogadores, dois zumbis', Object.keys(AGA.de).length, 2) }],
  [10, () => { igaToques(c, c.v.a) }],
  [5, () => { c.ok('um se solta e o outro continua', !global.agaDe(c.v.a) && global.agaDe(c.v.b)) }],
  [75, () => { c.v.mordeu = true; igaLivre(c, c.v.b, 'o outro'); c.v.mordeu = false }],
  [0, () => {
    // quanto custa sem ninguém agarrado
    var U = Java.loadClass('net.minecraft.Util'), t = Number(U.getNanos()), i;        // java.lang.System é proibido pelo KubeJS
    for (i = 0; i < 20000; i++) agaPuede(c.v.a, c.v.z2); c.ok('custo por golpe', true, ((Number(U.getNanos()) - t) / 20000000).toFixed(2) + ' µs')
    intSai(c.server, 'BotAna'); intSai(c.server, 'BotBeto')        // o resto quem devolve é igaDevolve
  }]
])
