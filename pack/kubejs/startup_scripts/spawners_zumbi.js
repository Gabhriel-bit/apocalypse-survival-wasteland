// Apocalypse Survival (26.12.5.1, item 231 fase A): só zumbis também nos spawners.
// Os spawners das estruturas do Lost Cities/Structory foram trocados por datapack, mas sobram os do vanilla e de
// outros mods embaixo da terra (masmorra = esqueleto/aranha, mina abandonada = aranha das cavernas, e spawners de
// pillager). O In Control já barra esses mobs, então o spawner ficava morto. Aqui, quando o chunk carrega, todo
// spawner de mob que não é zumbi vira spawner de zumbi (as masmorras continuam, com o baú). Só olha as block
// entities do chunk (barato) e só muda uma vez: depois de trocado o spawner já é de zumbi.

const SPZ_SpawnerBE = Java.loadClass('net.minecraft.world.level.block.entity.SpawnerBlockEntity')
const SPZ_LevelChunk = Java.loadClass('net.minecraft.world.level.chunk.LevelChunk')
const SPZ_CompoundTag = Java.loadClass('net.minecraft.nbt.CompoundTag')
// partes do id que contam como zumbi (zombie, husk, drowned, crawler, zombie_villager, mutantes de zumbi...)
const SPZ_ZUMBI = ['zombie', 'husk', 'drowned', 'crawler', 'blister', 'split_head', 'spitter', 'zombie_brute']
let spzTrocados = 0
let spzErro = false

function spzEhZumbi(id) {
  if (!id) return true // spawner vazio: deixa como está
  for (var i = 0; i < SPZ_ZUMBI.length; i++) {
    if (id.indexOf(SPZ_ZUMBI[i]) >= 0) return true
  }
  return false
}

ForgeEvents.onEvent('net.minecraftforge.event.level.ChunkEvent$Load', event => {
  try {
    var level = event.getLevel()
    if (level == null || level.isClientSide()) return
    var chunk = event.getChunk()
    if (!(chunk instanceof SPZ_LevelChunk)) return
    chunk.getBlockEntitiesPos().forEach(pos => {
      var be = chunk.getBlockEntity(pos)
      if (be == null || !(be instanceof SPZ_SpawnerBE)) return
      var spawner = be.getSpawner()
      var nbt = spawner.save(new SPZ_CompoundTag())
      var id = String(nbt.getCompound('SpawnData').getCompound('entity').getString('id'))
      if (spzEhZumbi(id)) return
      var ent = new SPZ_CompoundTag()
      ent.putString('id', 'minecraft:zombie')
      var dados = new SPZ_CompoundTag()
      dados.put('entity', ent)
      nbt.put('SpawnData', dados)
      nbt.remove('SpawnPotentials')
      spawner.load(level, pos, nbt)
      chunk.setUnsaved(true) // não be.setChanged(): ele consulta os blocos dos chunks vizinhos e espera que sejam gerados
      spzTrocados++
      if (spzTrocados <= 20 || spzTrocados % 100 == 0) {
        console.info('[Apocalypse] spawner de ' + id + ' virou de zumbi em ' + pos.getX() + ',' + pos.getY() + ',' + pos.getZ() + ' (total ' + spzTrocados + ')')
      }
    })
  } catch (e) {
    if (!spzErro) {
      console.error('[Apocalypse] spawners_zumbi: falha ao trocar spawner: ' + e)
      spzErro = true
    }
  }
})
