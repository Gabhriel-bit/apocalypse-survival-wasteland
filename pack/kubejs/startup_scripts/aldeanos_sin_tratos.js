// Nenhum aldeão vende nem compra: os ofícios do Minecraft e os dos mods ficam sem trocas (decisão do Gabriel sobre o saque).
// O Forge monta a lista de cada ofício de novo ao carregar os dados e em cada /reload, e avisa com este evento. Por último (LOWEST),
// depois que os mods puseram as deles. O vendedor ambulante usa outro evento (WandererTradesEvent) e não muda.
// Sem trocas o jogo já sabe o que fazer: no clique o aldeão balança a cabeça e nenhuma tela abre.
// Aldeão de mundo antigo guarda a lista dele no próprio NBT: esta regra só vale para quem ainda não tem uma.
// O mapa do Forge (Int2ObjectMap) só aceita chave inteira: pedir `.values` direto nele derruba o servidor ao abrir. A cópia guarda as mesmas listas.
const TratosHashMap = Java.loadClass('java.util.HashMap')
global.aldeanoSinTratos = event => {
  var niveis = new TratosHashMap(event.getTrades()).values().iterator()
  while (niveis.hasNext()) niveis.next().clear()
}
Java.loadClass('net.minecraftforge.common.MinecraftForge').EVENT_BUS.addListener(Java.loadClass('net.minecraftforge.eventbus.api.EventPriority').LOWEST, false,
  Java.loadClass('net.minecraftforge.event.village.VillagerTradesEvent'), event => global.aldeanoSinTratos(event))
