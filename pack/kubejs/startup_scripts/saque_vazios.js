// Barris e baús que o mapa põe vazios (casas do Big Lost City, aldeias, prédios da cidade): ao gerar o chunk ganham
// umas coisas de pouco valor. Só chunk novo: o baú de um jogador, ou o que alguém já esvaziou, nunca passa por aqui.
// Fica fora: o que já tem tabela, item, nome ou tranca, e as estruturas do próprio pack (quem fez decidiu deixar vazio).
// Enche na hora, sem deixar tabela: assim o Lootr não transforma em baú por jogador, e quem chega primeiro leva.
// Escreve no NBT: unpackLootTable e setChanged consultam os chunks vizinhos, esperam que sejam gerados e travam o mundo novo.
// As tabelas saem de scripts/botin/matriz.txt (linhas barril|...).

const SQV_LevelChunk = Java.loadClass('net.minecraft.world.level.chunk.LevelChunk')
const SQV_HashMap = Java.loadClass('java.util.HashMap')
const SQV_Registros = Java.loadClass('net.minecraft.core.registries.Registries')
const SQV_CompoundTag = Java.loadClass('net.minecraft.nbt.CompoundTag')
const SQV_ListTag = Java.loadClass('net.minecraft.nbt.ListTag')
const SQV_BLOCOS = { 'block.minecraft.barrel': 1, 'block.minecraft.chest': 1, 'block.minecraft.trapped_chest': 1 }
global.SAQUE_VAZIOS = { cheios: 0, erro: false, por: {} }

// ids das estruturas do chunk -> tabela, ou null para não mexer. Sem estrutura é prédio do Lost Cities
function sqvLugar(ids) {
  var t = ids.join(' ')
  if (/(^| )apocalypse/.test(t)) return null
  if (/village|outcast|boat|shipwreck/.test(t)) return 'aldeia'
  if (/store|market|shop/.test(t)) return 'loja'
  if (/warehouse|container|factory|mineshaft|stronghold|ancient_city|radiotower|shootingrange/.test(t)) return 'deposito'
  return 'casa'
}
function sqvVazio(nbt) {
  return !nbt.contains('LootTable') && !nbt.contains('CustomName') && !nbt.contains('Lock') && nbt.getList('Items', 10).size() == 0
}
// põe cada coisa num espaço diferente, ao acaso
function sqvPoe(nbt, coisas, espacos, azar) {
  var livres = [], lista = new SQV_ListTag()
  for (var i = 0; i < espacos; i++) livres.push(i)
  coisas.forEach(s => {
    if (s.isEmpty() || !livres.length) return
    var t = s.save(new SQV_CompoundTag())
    t.putByte('Slot', livres.splice(Math.floor(azar() * livres.length), 1)[0])
    lista.add(t)
  })
  nbt.put('Items', lista)
  return nbt
}
function sqvEstruturas(level, chunk) {
  var reg = level.registryAccess().registryOrThrow(SQV_Registros.STRUCTURE), ids = []
  new SQV_HashMap(chunk.getAllReferences()).forEach((estrutura, onde) => { if (onde.size() > 0) ids.push(String(reg.getKey(estrutura))) })
  return ids
}
function sqvEnche(level, chunk) {
  var lugar
  chunk.getBlockEntitiesPos().forEach(pos => {
    if (!SQV_BLOCOS[String(chunk.getBlockState(pos).getBlock().getDescriptionId())]) return
    var be = chunk.getBlockEntity(pos)
    if (be == null || !sqvVazio(be.saveWithoutMetadata())) return
    if (lugar === undefined) lugar = sqvLugar(sqvEstruturas(level, chunk))
    if (lugar === null) return
    be.load(sqvPoe(be.saveWithoutMetadata(), Utils.rollChestLoot('apocalypse:registro/barril_' + lugar), be.getContainerSize(), Math.random))
    chunk.setUnsaved(true)
    global.SAQUE_VAZIOS.cheios++
    global.SAQUE_VAZIOS.por[lugar] = (global.SAQUE_VAZIOS.por[lugar] || 0) + 1
  })
}

ForgeEvents.onEvent('net.minecraftforge.event.level.ChunkEvent$Load', event => {
  if (global.SAQUE_VAZIOS.erro || !event.isNewChunk()) return
  try {
    var level = event.getLevel()
    if (level == null || level.isClientSide()) return
    var chunk = event.getChunk()
    if (chunk instanceof SQV_LevelChunk) sqvEnche(level, chunk)
  } catch (e) {
    global.SAQUE_VAZIOS.erro = true
    console.warn('[Apocalypse] saque dos baús vazios: ' + e)
  }
})
