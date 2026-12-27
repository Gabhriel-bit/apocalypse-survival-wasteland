// Apocalypse Survival: a altura do chão nas cidades.
// O Lost Cities troca o terreno inteiro de um chunk de cidade sem avisar o mapa de alturas do jogo, que segue dizendo onde o chão ficava
// antes: até uns dez blocos acima ou abaixo do real. Quem pergunta a altura recebe um lugar no ar ou enterrado (o ponto de início, a parada
// do ônibus, as pessoas da história, a chuva). Aqui o chunk que termina de carregar mede de novo o próprio chão.
// Só lê e grava dentro do próprio chunk: não muda bloco nenhum, não olha vizinhos e não marca o chunk para salvar.

const ADC_LevelChunk = Java.loadClass('net.minecraft.world.level.chunk.LevelChunk')
const ADC_Heightmap = Java.loadClass('net.minecraft.world.level.levelgen.Heightmap')
const ADC_TIPOS = Java.loadClass('net.minecraft.world.level.chunk.ChunkStatus').FULL.heightmapsAfter()
let adcErro = false

function adcMede(chunk) { ADC_Heightmap.primeHeightmaps(chunk, ADC_TIPOS) }
global.alturaDoChao = { mede: adcMede }

ForgeEvents.onEvent('net.minecraftforge.event.level.ChunkEvent$Load', event => {
  if (adcErro) return
  try {
    var level = event.getLevel()
    if (level == null || level.isClientSide()) return
    var chunk = event.getChunk()
    if (chunk instanceof ADC_LevelChunk) adcMede(chunk)
  } catch (e) {
    adcErro = true
    console.error('[Apocalypse] altura do chão: ' + e)
  }
})
