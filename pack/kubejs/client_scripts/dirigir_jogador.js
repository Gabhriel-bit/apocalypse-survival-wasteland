// Quem dirige um carro do Ultimate Car Mod põe as mãos no volante e o acompanha nas curvas; subir e descer de qualquer veículo leva cinco ticks no desenho.
// Movimentos: assets/apocalypse/player_animation/dirigir.json. Sem o Player Animator não faz nada. A moto e o que tiver postura própria mandam depois e ficam como estão.
const DJ = Platform.isLoaded('playeranimator') ? {
  Acceso: Java.loadClass('dev.kosmx.playerAnim.minecraftApi.PlayerAnimationAccess'),
  Lista: Java.loadClass('dev.kosmx.playerAnim.minecraftApi.PlayerAnimationRegistry'),
  Capa: Java.loadClass('dev.kosmx.playerAnim.api.layered.ModifierLayer'),
  Toca: Java.loadClass('dev.kosmx.playerAnim.api.layered.KeyframeAnimationPlayer'),
  Funde: Java.loadClass('dev.kosmx.playerAnim.api.layered.modifier.AbstractFadeModifier'),
  Ease: Java.loadClass('dev.kosmx.playerAnim.core.util.Ease'),
  RL: Java.loadClass('net.minecraft.resources.ResourceLocation'),
  de: {}, erro: false
} : null

function djToca(nome) { var a = DJ.Lista.getAnimation(new DJ.RL('apocalypse', nome)); return a == null ? null : new DJ.Toca(a, 0) }
function djMistura(capa, ticks, m) { capa.replaceAnimationWithFade(DJ.Funde.standardFadeIn(ticks, DJ.Ease.INOUTSINE), m, true) }
function djCapa(d, nivel) { var c = new DJ.Capa(); DJ.Acceso.getPlayerAnimLayer(d.p).addAnimLayer(nivel, c); return c }

function djMaos(p, v) {
  if (v == null || String(v.type).indexOf('car:') != 0 || v.getDriver() != p) return ''
  var i = String(p.mainHandItem.id)
  if (i.indexOf('tacz:') == 0 || i.indexOf('lrtactical:') == 0 || p.isUsingItem()) return ''
  return v.isLeft() && !v.isRight() ? 'volante_izq' : v.isRight() && !v.isLeft() ? 'volante_der' : 'volante_centro'
}

if (DJ != null) ClientEvents.tick(event => {
  if (DJ.erro) return
  if (Client.level == null) { DJ.de = {}; return }
  try {
    var agora = {}
    Client.level.players.forEach(p => {
      var id = String(p.uuid), d = DJ.de[id], v = p.getVehicle(), vai = v != null
      if (d == null || d.p != p) d = { p: p, vai: vai, maos: '', capa: null, pernas: null }
      agora[id] = d
      if (vai != d.vai) {
        d.vai = vai
        if (d.pernas == null) d.pernas = djCapa(d, 53)
        d.pernas.setAnimation(djToca(vai ? 'sube' : 'baja')); djMistura(d.pernas, 5, null)
      }
      var m = djMaos(p, v)
      if (m == d.maos) return
      if (d.capa == null) d.capa = djCapa(d, 54)
      djMistura(d.capa, d.maos == '' || m == '' ? 5 : 4, m == '' ? null : djToca(m)); d.maos = m
    })
    DJ.de = agora
  } catch (e) { DJ.erro = true; console.error('dirigir desligado: ' + e) }
})
