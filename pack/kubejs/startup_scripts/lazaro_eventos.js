// Apocalypse Survival - eventos do Forge para o Projeto Lázaro e os gates da 26.12.5.0.
// (ForgeEvents só existe no startup; a lógica fica nos server_scripts, ligada por funções em global.)

// Dano depois da armadura: vida virtual do Paciente Zero (teto por golpe e por segundo) e a infecção da fase 3.
// global.apocLazaroDano é definido em server_scripts/lazaro.js.
ForgeEvents.onEvent('net.minecraftforge.event.entity.living.LivingDamageEvent', event => {
  try {
    if (global.apocLazaroDano == null) return
    if (event.getEntity().getLevel().isClientSide()) return
    global.apocLazaroDano(event)
  } catch (e) {
    console.error('[Apocalypse] lázaro: dano: ' + e)
  }
})

// Escavadeira do Immersive Engineering: só monta com o Projeto: Escavadeira no inventário (não é gasto).
ForgeEvents.onEvent('blusunrize.immersiveengineering.api.multiblocks.MultiblockHandler$MultiblockFormEvent', event => {
  try {
    let nome = String(event.getMultiblock().getUniqueName())
    if (nome != 'immersiveengineering:multiblocks/excavator') return
    let player = event.getEntity()
    if (player == null) return
    let inv = player.getInventory()
    for (let i = 0; i < inv.getContainerSize(); i++) {
      let s = inv.getItem(i)
      if (!s.isEmpty() && String(s.getItem().id) == 'kubejs:projeto_escavadeira') {
        player.stages.add('escavadeira')
        return
      }
    }
    event.setCanceled(true)
    player.tell(Text.of('§cThe Excavator needs the Blueprint: Excavator in your inventory (not consumed).'))
  } catch (e) {
    console.error('[Apocalypse] gate da escavadeira: ' + e)
  }
})
