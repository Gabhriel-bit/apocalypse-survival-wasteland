// Apocalypse Survival - Reforçador do SecurityCraft só para portas, alçapões, portões e grades (item 231, fase B).
//
// O SecurityCraft não tem config para isso: as três rotas de reforço (o reforçador batendo no bloco, a GUI do
// reforçador e a receita de reforço na bancada) consultam o mesmo mapa estático
// IReinforcedBlock.VANILLA_TO_SECURITYCRAFT (LinkedHashMap, preenchido no InterModProcessEvent). Aqui o mapa perde
// tudo que não for porta, alçapão, portão de cerca ou grade de ferro. O caminho inverso (SECURITYCRAFT_TO_VANILLA,
// "desreforçar" com o reforçador nível 2+) continua inteiro.
// Muralha contra horda agora é barricada (Just Barricades): os zumbis quebram uma camada por vez.
// O server_scripts/securitycraft_receitas.js repete a poda no servidor (garantia) e troca os blocos reforçados das
// receitas de outros itens do SecurityCraft (sentinela, câmera, teclado...) pelos blocos comuns.

global.SC_REFORCO_PERMITIDO = /(_door|_trapdoor|_fence_gate)$|^minecraft:iron_bars$/

global.scPodaReforcador = function (origem) {
  var IRB = Java.loadClass('net.geforcemods.securitycraft.api.IReinforcedBlock')
  var REG = Java.loadClass('net.minecraftforge.registries.ForgeRegistries')
  var mapa = IRB.VANILLA_TO_SECURITYCRAFT
  var antes = mapa.size()
  var it = mapa.keySet().iterator()
  while (it.hasNext()) {
    var b = it.next()
    var id = String(REG.BLOCKS.getKey(b))
    if (!global.SC_REFORCO_PERMITIDO.test(id)) it.remove()
  }
  console.info('[Apocalypse] reforçador (' + origem + '): ' + antes + ' -> ' + mapa.size() + ' blocos reforçáveis')
  return mapa.size()
}

StartupEvents.postInit(event => {
  global.scPodaReforcador('startup')
})
