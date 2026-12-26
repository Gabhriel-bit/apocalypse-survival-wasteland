// Apocalypse Survival - infecção: avisa todos os jogadores da fase de infecção de cada um (26.12.7.0).
// O vanilla só manda os efeitos de um jogador para ele mesmo; sem isto ninguém veria a infecção nos outros.
// Só lê o efeito hordes:infected (fase = nível + 1); regras, tempos e cura continuam com o The Hordes.
// A lista vai inteira, só quando muda ou quando alguém entra. Documentação: docs/INFECCAO.md.

const INFS = { efeito: null, ultima: null, tick: 0, reenvia: false }

function infsFase(p) {
  if (!p.isAlive() || p.isSpectator()) return 0
  var e = p.getEffect(INFS.efeito)
  return e == null ? 0 : Math.min(4, Number(e.getAmplifier()) + 1)
}

ServerEvents.tick(event => {
  INFS.tick++
  if (INFS.tick % 5 != 0) return
  if (INFS.efeito == null) {
    INFS.efeito = Java.loadClass('net.minecraftforge.registries.ForgeRegistries').MOB_EFFECTS.getValue(new ResourceLocation('hordes', 'infected'))
  }
  var lista = []
  event.server.players.forEach(p => {
    var f = infsFase(p)
    if (f > 0) lista.push({ u: String(p.getStringUuid()), i: NBT.i(Number(p.getId())), f: NBT.i(f) })
  })
  var assinatura = lista.map(a => a.u + a.i + '/' + a.f).join()
  if (assinatura == INFS.ultima && !INFS.reenvia) return
  INFS.ultima = assinatura
  INFS.reenvia = false
  event.server.players.forEach(p => { p.sendData('apoc_infeccao', { l: lista }) })
})

PlayerEvents.loggedIn(event => { INFS.reenvia = true })
