// Apocalypse Survival - Ammo Matrix (máquina do Multiblocked2)
// A máquina em si (bloco, traits de itens/energia, GUI) está no projeto do MBD2 ldlib/assets/mbd2/machine/ammo_matrix.sm,
// gerado por scripts/gen_ammo_matrix_sm.py. Aqui só o tipo de receita; as receitas ficam em
// server_scripts/ammo_matrix_receitas.js (geradas) e os upgrades em server_scripts/ammo_matrix_maquina.js.
// Os itens Ammo Matrix Recipe estão em ammo_matrix_itens.js (gerado por scripts/gen_ammo_matrix.py).
const AM_RecipeType = Java.loadClass('com.lowdragmc.mbd2.api.recipe.MBDRecipeType')
const AM_TypeRegistrar = Java.loadClass('com.lowdragmc.mbd2.common.event.MBDRegistryEvent$MBDRecipeType')
const AM_RL = Java.loadClass('net.minecraft.resources.ResourceLocation')

MBDRegistryEvents.recipeType(event => {
  // No MBD2 1.0.40 o event.createRecipeType do KubeJS só registra no registro interno do MBD2; sem o registro no Forge
  // (tipo + serializer) as receitas não carregam ("Serializer for type kubejs:ammo_matrix is not found").
  // O registrador que o MBD2 usa para os arquivos .rt faz os três registros de uma vez.
  new AM_TypeRegistrar().register(new AM_RecipeType(new AM_RL('kubejs', 'ammo_matrix')))
})
