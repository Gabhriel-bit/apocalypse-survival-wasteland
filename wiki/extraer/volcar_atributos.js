// Script de servidor SOLO PARA PRUEBAS (no va en pack/). Se copia a kubejs/server_scripts de un servidor de prueba,
// se arranca, y al cargar escribe kubejs/wiki_atributos.json con lo que el juego tiene en código y no en archivos:
// atributos base de cada criatura, armadura, daño cuerpo a cuerpo, durabilidad y comida. No cambia nada del mundo.
var WV_FR = Java.loadClass('net.minecraftforge.registries.ForgeRegistries')
var WV_DA = Java.loadClass('net.minecraft.world.entity.ai.attributes.DefaultAttributes')
var WV_AT = Java.loadClass('net.minecraft.world.entity.ai.attributes.Attributes')
var WV_SLOT = Java.loadClass('net.minecraft.world.entity.EquipmentSlot')
var WV_RL = Java.loadClass('net.minecraft.resources.ResourceLocation')

function wvMod(stack, slot, atributo) {
  var total = 0
  stack.getAttributeModifiers(slot).get(atributo).forEach(function (m) { if (String(m.getOperation()) == 'ADDITION') total += Number(m.getAmount()) })
  return total
}

ServerEvents.loaded(function (event) {
  var sale = { mobs: {}, items: {}, errores: [] }
  Object.keys(DIF_ZUMBIS).concat(['minecraft:zombie_horse', 'minecraft:wither']).forEach(function (id) {
    try {
      if (!WV_FR.ENTITY_TYPES.containsKey(new WV_RL(id))) { sale.errores.push(id + ': no existe'); return } // sin esto el juego devuelve un cerdo
      var s = WV_DA.getSupplier(WV_FR.ENTITY_TYPES.getValue(new WV_RL(id)))
      var v = {}
      ;[['vida', WV_AT.MAX_HEALTH], ['dano', WV_AT.ATTACK_DAMAGE], ['armadura', WV_AT.ARMOR], ['velocidad', WV_AT.MOVEMENT_SPEED], ['vista', WV_AT.FOLLOW_RANGE], ['empuje', WV_AT.KNOCKBACK_RESISTANCE]].forEach(function (p) {
        if (s.hasAttribute(p[1])) v[p[0]] = Number(s.getBaseValue(p[1]))
      })
      sale.mobs[id] = v
    } catch (e) { sale.errores.push(id + ': ' + e) }
  })
  WV_FR.ITEMS.getKeys().forEach(function (k) {
    var id = String(k)
    try {
      var st = Item.of(id)
      var v = {}
      var hay = false
      ;[['cabeza', WV_SLOT.HEAD], ['pecho', WV_SLOT.CHEST], ['piernas', WV_SLOT.LEGS], ['pies', WV_SLOT.FEET]].forEach(function (p) {
        var a = wvMod(st, p[1], WV_AT.ARMOR)
        if (a > 0) { v.parte = p[0]; v.armadura = a; v.dureza = wvMod(st, p[1], WV_AT.ARMOR_TOUGHNESS); v.empuje = wvMod(st, p[1], WV_AT.KNOCKBACK_RESISTANCE); hay = true }
      })
      var d = wvMod(st, WV_SLOT.MAINHAND, WV_AT.ATTACK_DAMAGE)
      if (d > 0) { v.dano = 1 + d; v.golpes_por_segundo = 4 + wvMod(st, WV_SLOT.MAINHAND, WV_AT.ATTACK_SPEED); hay = true }
      var f = st.getItem().getFoodProperties()
      if (f != null) { v.hambre = Number(f.getNutrition()); v.saturacion = Number(f.getSaturationModifier()); hay = true }
      if (String(st.getItem().getUseAnimation(st)) == 'BLOCK') { v.escudo = true; hay = true }
      if (hay) { if (st.getMaxDamage() > 0) v.durabilidad = Number(st.getMaxDamage()); sale.items[id] = v }
    } catch (e) { sale.errores.push(id + ': ' + e) }
  })
  JsonIO.write('kubejs/wiki_atributos.json', sale)
  console.info('[wiki] atributos: ' + Object.keys(sale.mobs).length + ' criaturas, ' + Object.keys(sale.items).length + ' objetos, ' + sale.errores.length + ' errores')
})
