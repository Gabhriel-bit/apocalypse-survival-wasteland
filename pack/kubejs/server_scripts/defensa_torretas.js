// Apocalypse Survival - torretas que ya trae el pack: que gasten munición y que avisen. Ninguna arma nueva.
//
// - Centinela (SecurityCraft): su bala era gratis. Ahora cada tiro saca una bala de TaCZ del contenedor de abajo; sin balas, no dispara.
// - Puesto de ametralladora: con una ametralladora de TaCZ en la mano junto a la Browning de Doomsday Decoration, la cinta sale del contenedor de al lado.
// - Torretas de Immersive Engineering: avisan una vez al quedarse sin balas, sin líquido o sin energía.
// Usa tmsArmaInfo y tmsMunicaoServe de torre_monitoramento.js. Dentro de funciones es var (Rhino).

const DEFT_Cap = Java.loadClass('net.minecraftforge.common.capabilities.ForgeCapabilities'), DEFT_Dir = Java.loadClass('net.minecraft.core.Direction'), DEFT_Pos = Java.loadClass('net.minecraft.core.BlockPos')
const DEFT_Ammo = Java.loadClass('com.tacz.guns.api.item.IAmmo'), DEFT_Caja = Java.loadClass('com.tacz.guns.api.item.IAmmoBox'), DEFT_IGun = Java.loadClass('com.tacz.guns.api.item.IGun'), DEFT_API = Java.loadClass('com.tacz.guns.api.TimelessAPI')
const DEFT_SC = Java.loadClass('net.geforcemods.securitycraft.entity.sentry.ISentryBulletContainer')
const DEFT_Bala = Java.loadClass('blusunrize.immersiveengineering.common.blocks.metal.TurretGunBlockEntity'), DEFT_Quim = Java.loadClass('blusunrize.immersiveengineering.common.blocks.metal.TurretChemBlockEntity')
const DEFT_CINTA = 2, DEFT_CADA = 5      // 8 balas por segundo: menos de lo que gasta una ametralladora, así que hay que cortar ráfagas
const DEFT_estado = {}, DEFT_puesto = {}

function deftHandler(be, centinela) {
  if (!be) return null
  return (centinela && be instanceof DEFT_SC ? be.getHandlerForSentry(centinela) : be.getCapability(DEFT_Cap.ITEM_HANDLER, DEFT_Dir.UP)).orElse(null)
}
// saca hasta n balas que sirvan; sirve(stack) decide. Devuelve cuántas salieron
function deftSaca(be, h, n, sirve) {
  var i, s, q, hay, van = 0
  for (i = 0; h && i < h.getSlots() && van < n; i++) {
    s = h.getStackInSlot(i)
    if (s.isEmpty() || !sirve(s)) continue
    q = s.getItem()
    if (q instanceof DEFT_Caja) {
      if (q.isCreative(s) || q.isAllTypeCreative(s)) return n
      hay = Math.min(n - van, q.getAmmoCount(s))
      if (hay > 0) { q.setAmmoCount(s, q.getAmmoCount(s) - hay); be.setChanged(); van += hay }
    } else van += h.extractItem(i, n - van, false).getCount()
  }
  return van
}
function deftEsBala(s) { var q = s.getItem(); return q instanceof DEFT_Ammo || q instanceof DEFT_Caja }
function deftCerca(level, x, y, z, r, clave, args) {
  var ps = level.getServer().getPlayers(), i, p
  for (i = 0; i < ps.size(); i++) { p = ps.get(i); if (p.level == level && Math.abs(p.getX() - x) < r && Math.abs(p.getZ() - z) < r && Math.abs(p.getY() - y) < r) defAviso(p, clave, args) }
}

// ---------- centinela
EntityEvents.spawned('securitycraft:bullet', e => {
  var s = e.entity.getOwner(), L = e.level, be, t, pd
  if (!s || String(s.type) != 'securitycraft:sentry') return
  be = L.getBlockEntity(new DEFT_Pos(Math.floor(s.getX()), Math.floor(s.getY() + 0.01) - 1, Math.floor(s.getZ())))
  if (deftSaca(be, deftHandler(be, s), 1, deftEsBala) > 0) return
  pd = s.persistentData; t = e.server.getTickCount()
  if (t - pd.getInt('apocSinBalas') > 600 || t < pd.getInt('apocSinBalas') || !pd.contains('apocSinBalas')) {
    pd.putInt('apocSinBalas', t)
    e.server.runCommandSilent('execute in ' + L.dimension + ' run playsound minecraft:block.dispenser.fail block @a ' + s.getX() + ' ' + s.getY() + ' ' + s.getZ() + ' 1 1.4')
    deftCerca(L, s.getX(), s.getY(), s.getZ(), 32, 'sentry_empty')
  }
  e.cancel()
})

// ---------- puesto de ametralladora
function deftPuesto(p) {
  var gun = p.getMainHandItem(), ig = DEFT_IGun.getIGunOrNull(gun), k = String(p.getUuid()), idx, info, x, y, z, b = null, c, l, i, be, falta, van
  if (!ig) { delete DEFT_puesto[k]; return }
  idx = DEFT_API.getCommonGunIndex(ig.getGunId(gun))
  if (!idx.isPresent() || String(idx.get().getType()) != 'mg') { delete DEFT_puesto[k]; return }
  for (x = -2; x <= 2 && !b; x++) for (z = -2; z <= 2 && !b; z++) for (y = 0; y <= 1 && !b; y++) {
    c = p.level.getBlock(Math.floor(p.getX()) + x, Math.floor(p.getY() + 0.01) + y, Math.floor(p.getZ()) + z)
    if (String(c.id) == 'doomsday_decoration:browning_m_2') b = c
  }
  if (!b) { delete DEFT_puesto[k]; return }
  info = tmsArmaInfo(gun)
  if (!info || info.invAmmo) return
  falta = Math.min(DEFT_CINTA, info.cap - info.ig.getCurrentAmmoCount(gun))
  l = [[0, -1, 0], [1, 0, 0], [-1, 0, 0], [0, 0, 1], [0, 0, -1], [2, 0, 0], [-2, 0, 0], [0, 0, 2], [0, 0, -2]]; van = 0
  for (i = 0; i < l.length && van < falta; i++) {
    be = p.level.getBlockEntity(new DEFT_Pos(b.x + l[i][0], b.y + l[i][1], b.z + l[i][2]))
    van += deftSaca(be, deftHandler(be, null), falta - van, s => tmsMunicaoServe(gun, s) > 0)
  }
  if (van > 0) info.ig.setCurrentAmmoCount(gun, info.ig.getCurrentAmmoCount(gun) + van)
  i = falta > 0 && van == 0 ? 'post_empty' : 'post_ready'
  if (DEFT_puesto[k] != i && (falta > 0 || !DEFT_puesto[k])) { DEFT_puesto[k] = i; defAviso(p, i) }
}

// ---------- torretas de Immersive Engineering
function deftMira(level, be) {
  var bala = be instanceof DEFT_Bala, k, p, falta
  if (!bala && !(be instanceof DEFT_Quim) || be.isDummy()) return
  p = be.getBlockPos(); k = String(level.dimension) + p.toShortString()
  falta = be.energyStorage.getEnergyStored() < 64 ? 'turret_power' : (bala ? be.getInventory().get(0).isEmpty() : be.tank.isEmpty()) ? 'turret_empty' : ''
  if (falta && DEFT_estado[k] === '') {
    level.getServer().runCommandSilent('execute in ' + level.dimension + ' run playsound minecraft:block.note_block.bit block @a ' + p.getX() + ' ' + p.getY() + ' ' + p.getZ() + ' 1.5 0.6')
    deftCerca(level, p.getX(), p.getY(), p.getZ(), 48, falta, [String(p.getX()), String(p.getZ())])
  }
  DEFT_estado[k] = falta
}
function deftTorretas(server) {
  var ps = server.getPlayers(), vistos = {}, i, p, cx, cz, x, z, ch, it, k
  for (i = 0; i < ps.size(); i++) {
    p = ps.get(i); cx = Math.floor(p.getX() / 16); cz = Math.floor(p.getZ() / 16)
    for (x = cx - 3; x <= cx + 3; x++) for (z = cz - 3; z <= cz + 3; z++) {
      k = String(p.level.dimension) + x + ',' + z
      if (vistos[k]) continue
      vistos[k] = 1
      ch = p.level.getChunkSource().getChunkNow(x, z)
      if (!ch) continue
      for (it = ch.getBlockEntities().values().iterator(); it.hasNext();) deftMira(p.level, it.next())
    }
  }
}

ServerEvents.tick(event => {
  var t = event.server.getTickCount(), ps, i
  try {
    if (t % DEFT_CADA == 1) { ps = event.server.getPlayers(); for (i = 0; i < ps.size(); i++) if (ps.get(i).isAlive()) deftPuesto(ps.get(i)) }
    if (t % 60 == 7) deftTorretas(event.server)
  } catch (err) { if (t % 600 < 60) console.error('[defensa] torretas: ' + err) }
})
