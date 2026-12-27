// Apocalypse Survival: fios entre os postes de rua.
// As peças de rua do Lost Cities trazem o poste e os isoladores do Immersive Engineering, mas não guardam ligações.
// Quando um chunk NOVO carrega, cada isolador de baixa tensão procura outro na mesma altura, a 16 blocos em linha reta,
// e estende o fio de cobre. Só olha as block entities do chunk e só na primeira vez: o que o jogador monta não muda.
// Alguns vãos ficam sem fio de propósito, como numa cidade abandonada. Sem energia ligada, o fio não machuca.
// Em alguns postes vai também a sirene do Weather2, que toca quando um tornado se forma a menos de 256 blocos. É só aviso.

const FDR_LevelChunk = Java.loadClass('net.minecraft.world.level.chunk.LevelChunk')
const FDR_BlockPos = Java.loadClass('net.minecraft.core.BlockPos')
const FDR_Rede = Java.loadClass('blusunrize.immersiveengineering.api.wires.GlobalWireNetwork')
const FDR_Ligacao = Java.loadClass('blusunrize.immersiveengineering.api.wires.Connection')
const FDR_Ponta = Java.loadClass('blusunrize.immersiveengineering.api.wires.ConnectionPoint')
const FDR_Fio = Java.loadClass('blusunrize.immersiveengineering.api.wires.WireType')
const FDR_VAO = 16
const FDR_ISOLADOR = 'immersiveengineering:connector_lv'
const FDR_POSTE = ['immersiveengineering:treated_wallmount']
const FDR_POR_TICK = 24
const FDR_SIRENE = 'weather2:tornado_siren'
const FDR_ENTRE_SIRENES = 160
const FDR_GUARDA = 'apoc_sirenes'       // "x,z;x,z" de cada sirene posta, na memória do servidor
let fdrFila = []
let fdrEstendidos = 0
let fdrErro = false

const FDR_REDE_DE = 'getLocalNet(blusunrize.immersiveengineering.api.wires.ConnectionPoint)'
const FDR_FIOS_DE = 'getConnections(blusunrize.immersiveengineering.api.wires.ConnectionPoint)'

function fdrId(level, pos) {
  return String(level.getBlock(pos.getX(), pos.getY(), pos.getZ()).id)
}

// isolador em cima do braço de um poste nosso
function fdrServe(level, pos) {
  return fdrId(level, pos) == FDR_ISOLADOR && FDR_POSTE.indexOf(fdrId(level, pos.below())) >= 0
}

// 1 vão em cada 7 fica sem fio; a conta sai da posição, então não muda se o chunk recarregar
function fdrCortado(x, z) {
  return Math.abs((x >> 4) * 31 + (z >> 4) * 17) % 7 == 0
}

function fdrEstende(level, a) {
  if (!fdrServe(level, a)) return 0
  var rede = FDR_Rede.getNetwork(level)
  var feitos = 0
  var lados = [[FDR_VAO, 0], [-FDR_VAO, 0], [0, FDR_VAO], [0, -FDR_VAO]]
  for (var i = 0; i < 4; i++) {
    var b = new FDR_BlockPos(a.getX() + lados[i][0], a.getY(), a.getZ() + lados[i][1])
    if (!level.hasChunkAt(b) || !fdrServe(level, b)) continue
    if (fdrCortado(Math.min(a.getX(), b.getX()), Math.min(a.getZ(), b.getZ()))) continue
    var pa = new FDR_Ponta(a, 0)
    var pb = new FDR_Ponta(b, 0)
    var ja = false
    var jaTem = rede[FDR_REDE_DE](pa)[FDR_FIOS_DE](pa).iterator()
    while (jaTem.hasNext()) { if (jaTem.next().isEnd(pb)) ja = true }
    if (ja) continue
    rede.addConnection(new FDR_Ligacao(FDR_Fio.COPPER, pa, pb, rede))
    feitos++
  }
  fdrEstendidos += feitos
  return feitos
}
// uma sirene no alto do poste, se não houver outra a menos de 160 blocos
function fdrPoeSirene(level, a) {
  if (!fdrServe(level, a)) return false
  var guarda = level.getServer().persistentData
  var texto = String(guarda.getString(FDR_GUARDA))
  var ja = texto == '' ? [] : texto.split(';')
  for (var i = 0; i < ja.length; i++) {
    var c = ja[i].split(',')
    if (Math.abs(Number(c[0]) - a.getX()) < FDR_ENTRE_SIRENES && Math.abs(Number(c[1]) - a.getZ()) < FDR_ENTRE_SIRENES) return false
  }
  var lados = [[1, 0], [-1, 0], [0, 1], [0, -1]]
  for (var k = 0; k < 4; k++) {
    var x = a.getX() + lados[k][0], z = a.getZ() + lados[k][1], y = a.getY() - 1
    if (String(level.getBlock(x, y, z).id) != 'immersiveengineering:treated_post') continue
    while (y < a.getY() + 8 && String(level.getBlock(x, y, z).id) == 'immersiveengineering:treated_post') y++
    if (String(level.getBlock(x, y, z).id) != 'minecraft:air') return false
    level.getBlock(x, y, z).set(FDR_SIRENE)
    ja.push(x + ',' + z)
    guarda.putString(FDR_GUARDA, ja.join(';'))
    return true
  }
  return false
}
global.fiosDasRuas = { estende: fdrEstende, sirene: fdrPoeSirene, total: () => fdrEstendidos, fila: () => fdrFila.length }

function fdrFalhou(e) {
  if (!fdrErro) console.error('[Apocalypse] fios das ruas: ' + e)
  fdrErro = true
}

ForgeEvents.onEvent('net.minecraftforge.event.level.ChunkEvent$Load', event => {
  if (fdrErro || !event.isNewChunk()) return
  try {
    var level = event.getLevel()
    if (level == null || level.isClientSide()) return
    var chunk = event.getChunk()
    if (!(chunk instanceof FDR_LevelChunk)) return
    chunk.getBlockEntitiesPos().forEach(pos => {
      if (String(chunk.getBlockState(pos).getBlock().getDescriptionId()) == 'block.immersiveengineering.connector_lv') fdrFila.push([level, pos.immutable(), 40])
    })
  } catch (e) { fdrFalhou(e) }
})

function fdrTick() {
  var n = Math.min(FDR_POR_TICK, fdrFila.length)
  while (n-- > 0) {
    var q = fdrFila.shift()
    if (q[2]-- > 0) fdrFila.push(q)
    else if (q[0].hasChunkAt(q[1])) { fdrEstende(q[0], q[1]); fdrPoeSirene(q[0], q[1]) }
  }
}

ForgeEvents.onEvent('net.minecraftforge.event.TickEvent$ServerTickEvent', event => {
  if (fdrErro || fdrFila.length == 0 || String(event.phase) != 'END') return
  try { fdrTick() } catch (e) { fdrFalhou(e) }
})
