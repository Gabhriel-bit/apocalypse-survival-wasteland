// Apocalypse Survival - guarda contra um crash do The Hordes 1.6.3j (26.12.4.1).
//
// Quando um mob de horda se converte (zumbi -> afogado na água, Immortal -> Zap do Rotten Creatures, husk -> zumbi),
// o mixin do The Hordes em Mob.convertTo procura o dono da horda na lista de jogadores e chama
// HordeEvent.registerEntity(mob, dono). Se a horda do dono ainda está ativa e ele está offline (saiu no meio da
// horda, ou o servidor reiniciou e ele ainda não entrou), o dono é null e o servidor cai (NPE em
// HordeEvent.java:358, "Ticking entity"). Visto no servidor de teste no boot, com um Immortal salvo no mundo.
//
// Guarda: mob de horda cujo dono não está online perde a ligação com a horda (vira zumbi comum) ao entrar no
// mundo (inclui carregar do disco) e, quando um jogador sai, os mobs carregados da horda dele também.
//
// Ao sair, o mob também perde a tarefa de perseguir o dono. Quando o dono volta, o The Hordes troca essa tarefa em cada mob
// (HordeEvent.fixGoals) tirando-a da lista enquanto a percorre: se outro mod pôs uma tarefa depois dela, dá
// ConcurrentModificationException dentro do login e o servidor recusa o jogador ("Invalid player data") até os mobs sumirem.
// Sem a tarefa antiga não há o que tirar, e o The Hordes põe a nova como sempre.

const HG_Caps = Java.loadClass('net.smileycorp.hordes.common.capability.HordesCapabilities')
const HG_Persegue = Java.loadClass('net.smileycorp.hordes.common.ai.HordeTrackPlayerGoal')

function hgCap(e) {
  try {
    let opt = e.getCapability(HG_Caps.HORDESPAWN).resolve()
    return opt.isPresent() ? opt.get() : null
  } catch (x) {
    return null
  }
}

// UUID do jogador em texto (o Rhino deste KubeJS não acha getUUID(); o GameProfile do KubeJS resolve)
function hgId(p) {
  try { return String(p.getProfile().getId()) } catch (x) { }
  try { return String(p.getGameProfile().getId()) } catch (x) { }
  return String(p.uuid)
}

function hgOnline(server) {
  let s = {}
  server.players.forEach(p => { s[hgId(p)] = true })
  return s
}

// removeGoal e não removeAllGoals: só ele para a tarefa em curso, que senão deixaria o mob preso nela
function hgDesiste(e) {
  let l = []
  e.goalSelector.getAvailableGoals().forEach(w => { if (w.getGoal() instanceof HG_Persegue) l.push(w.getGoal()) })
  l.forEach(g => e.goalSelector.removeGoal(g))
}

// solta o mob da horda se o dono não estiver em `online` (ou for `sair`). Devolve true se soltou.
function hgSolta(e, online, sair) {
  let cap = hgCap(e)
  if (cap == null) return false
  let uuid = String(cap.getPlayerUUID())
  if (uuid == '') return false
  if (sair == null && online[uuid]) return false
  if (sair != null && uuid != sair) return false
  cap.setPlayerUUID('')
  if (sair != null) hgDesiste(e)
  return true
}

EntityEvents.spawned(event => {
  let e = event.entity
  if (e.level.isClientSide() || !e.isLiving() || e.isPlayer()) return
  try { hgSolta(e, hgOnline(event.server), null) } catch (x) { console.error('[Apocalypse] guarda das hordas: ' + x) }
})

PlayerEvents.loggedOut(event => {
  try {
    let sair = hgId(event.player)
    let n = 0
    event.server.getAllLevels().forEach(level => {
      level.getEntities().forEach(e => {
        if (e.isLiving() && !e.isPlayer() && hgSolta(e, null, sair)) n++
      })
    })
    if (n > 0) console.info('[Apocalypse] guarda das hordas: ' + n + ' mobs da horda de ' + event.player.username + ' soltos (saiu)')
  } catch (x) { console.error('[Apocalypse] guarda das hordas: ' + x) }
})
