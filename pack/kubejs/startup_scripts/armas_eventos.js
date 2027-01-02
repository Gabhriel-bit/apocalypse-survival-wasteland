// Apocalypse Survival - itens próprios e eventos das armas (TaCZ)

// ---------- Núcleo Mutante: material raro do tier 4 das armas ----------
// Cai de mutantes (Mutant Monsters / Mutants and Zombies), dos chefes do Rotten Creatures e,
// com pouca chance, de qualquer zumbi morto por jogador numa noite de horda (server_scripts/drops.js).
StartupEvents.registry('item', event => {
  event.create('nucleo_mutante')
    .displayName('Mutant Core')
    .rarity('rare')
    .glow(true)
    .tooltip(Text.translate('apocalypse.objetos.mutant_tissue_still_pulsing'))
    .tooltip(Text.translate('apocalypse.objetos.material_for_tier_4_guns_and'))
})

// ---------- Eventos de acerto das armas TaCZ ----------
const PotionClass = Java.loadClass('net.minecraft.world.item.alchemy.Potion')
const MobEffectInstance = Java.loadClass('net.minecraft.world.effect.MobEffectInstance')
const ForgeRegistries = Java.loadClass('net.minecraftforge.registries.ForgeRegistries')
const ResourceLocation = Java.loadClass('net.minecraft.resources.ResourceLocation')
const StringTag = Java.loadClass('net.minecraft.nbt.StringTag')
const ListTag = Java.loadClass('net.minecraft.nbt.ListTag')

const COATING_MIN_TICKS = 40   // 2 s
const COATING_MAX_TICKS = 200  // 10 s
const COATING_DIVISOR = 8      // duração da poção / 8 por acerto

let projectileDamageAttr = null
function projectileDamage() {
  if (projectileDamageAttr == null) {
    projectileDamageAttr = ForgeRegistries.ATTRIBUTES.getValue(new ResourceLocation('attributeslib', 'projectile_damage'))
  }
  return projectileDamageAttr
}

// linha do objeto em JSON; a poção usa o nome do próprio jogo, com "II" na forte e "+" na longa
global.apocRevestida = (potionId, shots) => {
  var p = String(potionId).split(':'), nome = p[p.length - 1], base = nome.replace(/^(strong|long)_/, ''), fim = nome.indexOf('strong_') == 0 ? ' II' : nome.indexOf('long_') == 0 ? ' +' : ''
  return JSON.stringify({ translate: shots == 1 ? 'apocalypse.objetos.coated_round' : 'apocalypse.objetos.coated_rounds', color: 'dark_purple', italic: false,
    with: [{ translate: 'item.minecraft.potion.effect.' + base, fallback: base.replace(/_/g, ' '), extra: fim == '' ? [''] : [fim] }, String(shots)] })
}

function coatingLore(stack, potionId, shots) {
  const display = stack.getOrCreateTagElement('display')
  const lore = new ListTag()
  if (shots > 0) {
    lore.add(StringTag.valueOf(global.apocRevestida(potionId, shots)))
    display.put('Lore', lore)
  } else {
    display.remove('Lore')
  }
}

// Ponte Apotheosis -> balas: o atributo "Dano de projétil" (attributeslib:projectile_damage) multiplica o
// dano base do tiro. Crítico, roubo de vida, dano elemental, perfuração etc. já vêm do Apotheosis Modern Ragnarok.
// var (não const/let) dentro dos handlers: com const dentro do try o Rhino dava "redeclaration of var attacker"
// a partir do 2º acerto e a ponte/revestimento nunca rodavam (achado no teste da Torre, 26.12.6.0)
ForgeEvents.onEvent('com.tacz.guns.api.event.common.EntityHurtByGunEvent$Pre', event => {
  try {
    if (!event.getLogicalSide().isServer()) return
    var attacker = event.getAttacker()
    if (attacker == null || !attacker.isLiving()) return
    if (global.clsBala) global.clsBala(event, attacker)   // antes da multiplicação daqui de baixo
    var attr = projectileDamage()
    if (attr == null) return
    var inst = attacker.getAttribute(attr)
    if (inst == null) return
    var mult = inst.getValue()
    if (mult > 0 && Math.abs(mult - 1.0) > 0.001) event.setBaseAmount(event.getBaseAmount() * mult)
  } catch (e) {
    console.error('[Apocalypse] projectile_damage nas balas: ' + e)
  }
})

// Revestimento de poção: a arma revestida aplica o efeito da poção no alvo a cada acerto.
ForgeEvents.onEvent('com.tacz.guns.api.event.common.EntityHurtByGunEvent$Post', event => {
  try {
    if (!event.getLogicalSide().isServer()) return
    var attacker = event.getAttacker()
    var target = event.getHurtEntity()
    if (attacker == null || target == null || !attacker.isLiving() || !target.isLiving()) return
    var gun = attacker.getMainHandItem()
    if (gun == null || gun.isEmpty()) return
    // gun.hasTag() no KubeJS é o teste de tag de item (kjs$hasTag), não de NBT; o NBT é .nbt
    var tag = gun.nbt
    if (tag == null) return
    if (!tag.contains('ApocPotion')) return
    var coating = tag.getCompound('ApocPotion')
    var potionId = coating.getString('Potion')
    var shots = coating.getInt('Shots')
    var potion = PotionClass.byName(potionId)
    potion.getEffects().forEach(eff => {
      var type = eff.getEffect()
      if (type.isInstantenous()) {
        type.applyInstantenousEffect(attacker, attacker, target, eff.getAmplifier(), 0.5)
      } else {
        var ticks = Math.max(COATING_MIN_TICKS, Math.min(COATING_MAX_TICKS, Math.floor(eff.getDuration() / COATING_DIVISOR)))
        target.addEffect(new MobEffectInstance(type, ticks, eff.getAmplifier()), attacker)
      }
    })
    shots--
    if (shots <= 0) {
      tag.remove('ApocPotion')
    } else {
      coating.putInt('Shots', shots)
    }
    coatingLore(gun, potionId, shots)
  } catch (e) {
    console.error('[Apocalypse] revestimento de poção: ' + e)
  }
})
