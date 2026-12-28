// Gestos do jogador em terceira pessoa: enfaixar o braço, abrir uma porta, revistar um móvel e desmontar com cada ferramenta.
// O curativo sai do item que cada jogador está usando; os outros o servidor avisa (gestos_jogador.js em server_scripts).
// Movimentos: assets/apocalypse/player_animation/gestos.json. Sem o Player Animator não faz nada e fica a pose de sempre.
const GJ_CURATIVO = { 'legendarysurvivaloverhaul:bandage': 'bandage_30', 'legendarysurvivaloverhaul:medkit': 'bandage_50' }
// Os três do LRTactical que tratam feridas levam de 6 a 13 segundos: gesto em ciclo. Comprimidos e pomadas ficam com a pose do mod.
const GJ_LONGO = { 'item.lrtactical.carfak': 'bandage_loop', 'item.lrtactical.cms': 'bandage_loop', 'item.lrtactical.surv12': 'bandage_loop' }
const GJ = Platform.isLoaded('playeranimator') ? {
  Acceso: Java.loadClass('dev.kosmx.playerAnim.minecraftApi.PlayerAnimationAccess'),
  Lista: Java.loadClass('dev.kosmx.playerAnim.minecraftApi.PlayerAnimationRegistry'),
  Capa: Java.loadClass('dev.kosmx.playerAnim.api.layered.ModifierLayer'),
  Toca: Java.loadClass('dev.kosmx.playerAnim.api.layered.KeyframeAnimationPlayer'),
  Funde: Java.loadClass('dev.kosmx.playerAnim.api.layered.modifier.AbstractFadeModifier'),
  Ease: Java.loadClass('dev.kosmx.playerAnim.core.util.Ease'),
  RL: Java.loadClass('net.minecraft.resources.ResourceLocation'),
  de: {}, gesto: {}
} : null

function gjCurativo(it) {
  var i = String(it.getId())
  return i == 'lrtactical:consumable' ? GJ_LONGO[String(it.getDescriptionId())] : GJ_CURATIVO[i]
}

function gjPoe(d, nombre) {
  var m = null
  if (nombre != null) {
    var a = GJ.Lista.getAnimation(new GJ.RL('apocalypse', nombre))
    if (a == null) return
    m = new GJ.Toca(a)
  }
  d.capa.replaceAnimationWithFade(GJ.Funde.standardFadeIn(3, GJ.Ease.INOUTSINE), m, true)   // true: sem ele o gesto começa de golpe quando antes não havia nada
}

if (GJ != null) ClientEvents.tick(event => {
  if (Client.level == null) { GJ.de = {}; GJ.gesto = {}; return }
  Client.level.players.forEach(p => {
    var id = String(p.uuid), d = GJ.de[id], quiere = p.isUsingItem() ? gjCurativo(p.getUseItem()) : null
    if (quiere === undefined) quiere = null
    if (quiere == null && GJ.gesto[id]) {
      var o = GJ.gesto[id]
      quiere = o.g
      if (o.dura > 0 && p.age - o.t > o.dura || p.age < o.t) { delete GJ.gesto[id]; quiere = null }
      else if (quiere.indexOf('work_') == 0 && p.isCrouching()) quiere = null   // agachado o quadril fica em outro lugar: vale a pose do jogo
    }
    if (d == null || d.p != p) {
      if (quiere == null) return
      d = { p: p, capa: new GJ.Capa(), ahora: null }
      GJ.Acceso.getPlayerAnimLayer(p).addAnimLayer(900, d.capa)
      GJ.de[id] = d
    }
    if (d.ahora != quiere) { d.ahora = quiere; gjPoe(d, quiere) }
  })
})

if (GJ != null) NetworkEvents.dataReceived('apoc_gesto', event => {
  var q = String(event.data.getString('q')), g = String(event.data.getString('g')), dura = g == 'open_door' ? 14 : event.data.getInt('t')   // 0: até o aviso de fim
  if (g == '') { delete GJ.gesto[q]; return }
  Client.level.players.forEach(p => {
    if (String(p.uuid) != q) return
    GJ.gesto[q] = { g: g, t: p.age, dura: dura }
    if (g == 'open_door' && GJ.de[q] && GJ.de[q].ahora == g) GJ.de[q].ahora = null
  })
})
