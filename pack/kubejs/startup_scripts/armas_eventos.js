// Apocalypse Survival - itens próprios e eventos das armas (TaCZ)

// ---------- Núcleo Mutante: material raro do tier 4 das armas ----------
// Cai de mutantes (Mutant Monsters / Mutants and Zombies), dos chefes do Rotten Creatures e,
// com pouca chance, de qualquer zumbi morto por jogador numa noite de horda (server_scripts/drops.js).
StartupEvents.registry('item', event => {
  event.create('nucleo_mutante')
    .displayName('Núcleo Mutante')
    .rarity('rare')
    .glow(true)
    .tooltip('§7Tecido mutante ainda pulsando.')
    .tooltip('§8Material das armas e miras de tier 4.')

  // ---------- Matriz de Munição: munição na bancada comum / autocraft do AE2 ----------
  // Ferramenta que não é gasta (as receitas usam keepIngredient, ver server_scripts/municao_ae2.js).
  event.create('matriz_municao')
    .displayName('Matriz de Munição')
    .rarity('uncommon')
    .maxStackSize(1)
    .tooltip('§7Molde programável de cartuchos.')
    .tooltip('§8Matriz + materiais da Gun Smith Table na bancada = lote de munição.')
    .tooltip('§8Não é gasta: funciona em padrão de crafting do AE2 (Molecular Assembler).')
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

function coatingLore(stack, potionId, shots) {
  const display = stack.getOrCreateTagElement('display')
  const lore = new ListTag()
  if (shots > 0) {
    const name = String(potionId).replace('minecraft:', '').replace(/_/g, ' ')
    lore.add(StringTag.valueOf(JSON.stringify({ text: 'Revestida: ' + name + ' (' + shots + ' tiros)', color: 'dark_purple', italic: false })))
    display.put('Lore', lore)
  } else {
    display.remove('Lore')
  }
}

// Ponte Apotheosis -> balas: o atributo "Dano de projétil" (attributeslib:projectile_damage) multiplica o
// dano base do tiro. Crítico, roubo de vida, dano elemental, perfuração etc. já vêm do Apotheosis Modern Ragnarok.
ForgeEvents.onEvent('com.tacz.guns.api.event.common.EntityHurtByGunEvent$Pre', event => {
  try {
    if (!event.getLogicalSide().isServer()) return
    const attacker = event.getAttacker()
    if (attacker == null || !attacker.isLiving()) return
    const attr = projectileDamage()
    if (attr == null) return
    const inst = attacker.getAttribute(attr)
    if (inst == null) return
    const mult = inst.getValue()
    if (mult > 0 && Math.abs(mult - 1.0) > 0.001) event.setBaseAmount(event.getBaseAmount() * mult)
  } catch (e) {
    console.error('[Apocalypse] projectile_damage nas balas: ' + e)
  }
})

// Revestimento de poção: a arma revestida aplica o efeito da poção no alvo a cada acerto.
ForgeEvents.onEvent('com.tacz.guns.api.event.common.EntityHurtByGunEvent$Post', event => {
  try {
    if (!event.getLogicalSide().isServer()) return
    const attacker = event.getAttacker()
    const target = event.getHurtEntity()
    if (attacker == null || target == null || !attacker.isLiving() || !target.isLiving()) return
    const gun = attacker.getMainHandItem()
    if (gun == null || gun.isEmpty()) return
    // gun.hasTag() no KubeJS é o teste de tag de item (kjs$hasTag), não de NBT; o NBT é .nbt
    const tag = gun.nbt
    if (tag == null) return
    if (!tag.contains('ApocPotion')) return
    const coating = tag.getCompound('ApocPotion')
    const potionId = coating.getString('Potion')
    let shots = coating.getInt('Shots')
    const potion = PotionClass.byName(potionId)
    potion.getEffects().forEach(eff => {
      const type = eff.getEffect()
      if (type.isInstantenous()) {
        type.applyInstantenousEffect(attacker, attacker, target, eff.getAmplifier(), 0.5)
      } else {
        const ticks = Math.max(COATING_MIN_TICKS, Math.min(COATING_MAX_TICKS, Math.floor(eff.getDuration() / COATING_DIVISOR)))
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
