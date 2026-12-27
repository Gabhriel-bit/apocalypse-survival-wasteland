// Passo do jogador em terceira pessoa: o pé apoiado não escorrega ao andar, correr, andar agachado, de costas ou de lado.
// Cada clipe é um ciclo (dois passos). Aqui só se decide, uma vez por tick, qual clipe e a que cadência: avanço / passada. Quem desenha é o Player Animator.
// Movimentos: assets/apocalypse/player_animation/paso.json. Sem o Player Animator não faz nada e ficam as pernas de sempre.
// Os braços continuam os do jogo (golpe, comida, arco): só vão no mesmo compasso. Com arma do TaCZ ou do LRTactical na mão nada muda.
const PJ_PASSADA = { lento: 0.95, medio: 1.45, camina: 2.05, corre: 2.55, agachado: 1.25 }   // metros por ciclo; os mesmos de paso.json
const PJ_MARCHA = ['lento', 'medio', 'camina', 'corre'], PJ_LIMITE = [1.7, 3, 5]              // m/s em que passa para a marcha seguinte
const PJ_VOLTA = 9.43139                                                                      // quanto anda a posição do jogo em um ciclo: 2 pi / 0,6662
const PJ_LADO = 0.35, PJ_LONGE = 64 * 64
const PJ = Platform.isLoaded('playeranimator') ? {
  Acceso: Java.loadClass('dev.kosmx.playerAnim.minecraftApi.PlayerAnimationAccess'),
  Lista: Java.loadClass('dev.kosmx.playerAnim.minecraftApi.PlayerAnimationRegistry'),
  Capa: Java.loadClass('dev.kosmx.playerAnim.api.layered.ModifierLayer'),
  Toca: Java.loadClass('dev.kosmx.playerAnim.api.layered.KeyframeAnimationPlayer'),
  Vel: Java.loadClass('dev.kosmx.playerAnim.api.layered.modifier.SpeedModifier'),
  Funde: Java.loadClass('dev.kosmx.playerAnim.api.layered.modifier.AbstractFadeModifier'),
  Ajuste: Java.loadClass('dev.kosmx.playerAnim.api.layered.modifier.AdjustmentModifier'),
  Parte: Java.loadClass('dev.kosmx.playerAnim.api.layered.modifier.AdjustmentModifier$PartModifier'),
  Vec: Java.loadClass('dev.kosmx.playerAnim.core.util.Vec3f'),
  Opc: Java.loadClass('java.util.Optional'),
  Ease: Java.loadClass('dev.kosmx.playerAnim.core.util.Ease'),
  RL: Java.loadClass('net.minecraft.resources.ResourceLocation'),
  de: {}, erro: false
} : null

// Quem está nadando, voando, montado, dormindo, numa escada ou com arma fica com as pernas de sempre.
function pjPode(p) {
  if (!p.isAlive() || p.isSpectator() || p.isPassenger() || p.isSleeping() || p.isFallFlying() || p.isVisuallySwimming()) return false
  if (!p.onGround() && (p.isInWater() || p.onClimbable())) return false
  var i = String(p.mainHandItem.id)
  return i.indexOf('tacz:') != 0 && i.indexOf('lrtactical:') != 0
}

// Troca de clipe na mesma fase. ticks: quanto dura a mistura em ticks do jogo; 0 troca na hora.
function pjPoe(d, nome, ticks) {
  var a = nome == '' ? null : PJ.Lista.getAnimation(new PJ.RL('apocalypse', 'paso_' + nome))
  if (d.capa == null) {
    if (a == null) return
    d.capa = new PJ.Capa(); d.vel = new PJ.Vel(1); d.capa.addModifierLast(d.vel)
    PJ.Acceso.getPlayerAnimLayer(d.p).addAnimLayer(50, d.capa)
  }
  var t = d.anda ? Math.floor(d.f * 20) % 20 : 0, m = a == null ? null : new PJ.Toca(a, t)
  d.vel.speed = Math.max(0.05, d.anda ? d.c : 1)
  if (ticks == 0) d.capa.setAnimation(m)
  else d.capa.replaceAnimationWithFade(PJ.Funde.standardFadeIn(Math.max(1, Math.round(ticks * d.vel.speed)), PJ.Ease.INOUTSINE), m, true)     // true: também mistura quando antes não havia nada
  d.nome = nome; d.troca = 0
}

// O jogo soma 0,4 rad aos dois braços de quem está agachado. Isto desfaz (ou repõe) essa soma sem mexer na pose do que vai na mão.
function pjBracos(giro) {
  var nada = PJ.Opc.empty(), soma = PJ.Opc.of(new PJ.Parte(new PJ.Vec(giro, 0, 0), new PJ.Vec(0, 0, 0)))
  return new PJ.Ajuste(function (parte) { return String(parte).indexOf('Arm') > 0 ? soma : nada })
}

// O jogo agacha e levanta em um quadro só. Aqui o corpo sai da postura anterior e chega à nova em três ticks.
function pjPostura(d, ag) {
  if (d.nome == '' && !ag) return
  if (d.nome == '') pjPoe(d, 'quieto', 0)
  if (d.post == null) { d.post = new PJ.Capa(); PJ.Acceso.getPlayerAnimLayer(d.p).addAnimLayer(51, d.post) }
  var a = PJ.Lista.getAnimation(new PJ.RL('apocalypse', ag ? 'paso_de_pie' : 'paso_de_cuclillas'))
  if (a == null) return
  var corpo = new PJ.Capa(), antes = new PJ.Capa()     // duas capas: o ajuste divide por zero se receber o clipe direto
  corpo.setAnimation(new PJ.Toca(a, 0)); antes.setAnimation(corpo); antes.addModifierLast(pjBracos(ag ? -0.4 : 0.4))
  d.post.setAnimation(antes)
  d.post.replaceAnimationWithFade(PJ.Funde.standardFadeIn(3, PJ.Ease.INOUTSINE), null)
}

// Ao levar um golpe o corpo quebra na cintura para onde foi empurrado. Vale para qualquer coisa na mão: não toca em braços nem em pernas.
function pjGolpe(d, frente, lado, av) {
  var q = av < 0.03 ? 'atras' : Math.abs(lado) > Math.abs(frente) ? (lado > 0 ? 'izq' : 'der') : frente > 0 ? 'frente' : 'atras', a = PJ.Lista.getAnimation(new PJ.RL('apocalypse', 'paso_golpe_' + q))
  if (a == null) return
  if (d.dor == null) { d.dor = new PJ.Capa(); PJ.Acceso.getPlayerAnimLayer(d.p).addAnimLayer(52, d.dor) }
  d.dor.replaceAnimationWithFade(PJ.Funde.standardFadeIn(2, PJ.Ease.INOUTSINE), new PJ.Toca(a, 0), true)
}

function pjMarcha(d, v) {
  var i = d.i
  while (i < 3 && v > PJ_LIMITE[i] + 0.15) i++
  while (i > 0 && v < PJ_LIMITE[i - 1] - 0.15) i--
  d.i = i
  return PJ_MARCHA[i]
}

// Troca o balanço que o jogo acabou de calcular neste tick: antes, posição de antes e quanto balança agora.
function pjBalanco(w, antes, de, r) {
  var falta = (de + r - Number(w.position())) % PJ_VOLTA
  if (falta > PJ_VOLTA / 2) falta -= PJ_VOLTA
  if (falta < -PJ_VOLTA / 2) falta += PJ_VOLTA
  w.setSpeed(antes); w.update(falta, 1); w.setSpeed(r)
}

function pjTick(p, d) {
  var x = Number(p.getX()), z = Number(p.getZ()), dx = x - d.x, dz = z - d.z, av = Math.sqrt(dx * dx + dz * dz), chao = p.onGround(), ag = p.isCrouching(), ferida = Number(p.hurtTime)
  d.x = x; d.z = z; d.troca++
  if (av > 2) av = 0                                                                          // teleporte
  // para onde vai o corpo em relação a onde ele olha: frente ou costas, e de que lado
  var g = Number(p.yBodyRot) * 0.01745329, frente = Math.cos(g) * dz - Math.sin(g) * dx, lado = Math.cos(g) * dx + Math.sin(g) * dz
  if (ferida > d.ferida) d.empurra = 2                                                        // o empurrão chega um tick depois do golpe
  if (d.empurra > 0 && --d.empurra == 0 && p.isAlive() && !p.isPassenger() && !p.isSleeping()) pjGolpe(d, frente, lado, av)
  d.ferida = ferida
  if (d.anda) d.f = (d.f + d.c / 20) % 1
  d.ar = chao ? 0 : d.ar + 1
  if (!pjPode(p) || d.ar > 15) { d.anda = false; d.ag = ag; if (d.nome != '') pjPoe(d, '', 4); return }
  var anda = d.anda ? av > 0.01 || d.ar > 0 : chao && av > 0.016
  if (ag != d.ag) pjPostura(d, ag)
  if (!anda) {
    var solto = !chao && av > 0.03, parado = ag ? 'agachado_quieto' : solto ? 'quieto' : d.nome == '' || d.nome == 'quieto' && d.troca > 6 ? '' : 'quieto'
    if (solto || ferida > 0) pjBalanco(p.walkAnimation, d.r, d.pos, Math.min(0.2, Number(p.walkAnimation.speed())))                     // empurrado: sem pedalar no ar
    if (ag != d.ag && d.capa != null) { d.capa.removeModifier(0); d.vel = new PJ.Vel(1); d.capa.addModifierBefore(d.vel) }     // o resto de tick do anterior adiantava as pernas e o pé entrava no chão
    if (d.nome != parado) { d.anda = false; pjPoe(d, parado, parado == '' ? 0 : ag != d.ag ? 3 : 4) }
    d.anda = false; d.ag = ag; d.v = 0
    return
  }
  var novo = !d.anda, v = av * 20
  if (d.ar == 0 && av > 0) {
    d.v = novo ? v : d.v + (v - d.v) * 0.4
    if (novo || d.troca > 3 || ag != d.ag) {
      var tras = frente < -0.09 * av, s = (tras ? -lado : lado) / av
      if (novo) d.i = 1
      var m = ag ? 'agachado' : pjMarcha(d, d.v)
      s = s > PJ_LADO ? '_izq' : s < -PJ_LADO ? '_der' : ''
      if (m == 'corre' && (tras || s != '')) m = 'camina'
      d.quer = m + (tras ? '_atras' : '') + s; d.passada = PJ_PASSADA[m]
    }
    d.c = Math.min(3.4, v / d.passada, novo ? 9 : d.c + 0.9)
  } else if (d.ar > 1) { var fa = 1 - d.f * 2 % 1; d.c = Math.max(d.c * 0.6, fa > 0.75 ? 0 : Math.min(d.c, fa * 3)) }   // no pulo as pernas terminam abertas e esperam o chão
  if (novo) { d.f = 0.24; d.anda = true }                                                     // sai com as pernas juntas
  if (d.nome != d.quer) pjPoe(d, d.quer, ag != d.ag ? 3 : novo ? 2 : 4)
  d.vel.speed = Math.max(0.02, d.c); d.ag = ag
  // braços no compasso das pernas: a posição do jogo segue a fase do clipe
  pjBalanco(p.walkAnimation, d.r, d.f * PJ_VOLTA, d.c / 20 * PJ_VOLTA)
}

if (PJ != null) ClientEvents.tick(event => {
  if (PJ.erro) return
  if (Client.level == null || Client.player == null) { PJ.de = {}; return }
  try {
    var agora = {}, eu = Client.player
    Client.level.players.forEach(p => {
      var id = String(p.uuid), d = PJ.de[id], ex = Number(p.getX()) - Number(eu.getX()), ez = Number(p.getZ()) - Number(eu.getZ())
      if (d == null || d.p != p) d = { p: p, capa: null, post: null, dor: null, ferida: 0, empurra: 0, vel: null, nome: '', quer: '', passada: 1, anda: false, f: 0, c: 0, r: 0, pos: 0, v: 0, i: 1, ar: 0, ag: false, troca: 0, idade: -1, x: Number(p.getX()), z: Number(p.getZ()) }
      agora[id] = d
      if (d.idade == p.age) return                                                            // jogo em pausa
      d.idade = p.age
      if (ex * ex + ez * ez < PJ_LONGE) { pjTick(p, d); d.r = Number(p.walkAnimation.speed()); d.pos = Number(p.walkAnimation.position()) }
      else if (d.nome != '') { d.anda = false; pjPoe(d, '', 0) }
    })
    PJ.de = agora
  } catch (e) { PJ.erro = true; console.error('passo do jogador desligado: ' + e) }
})
