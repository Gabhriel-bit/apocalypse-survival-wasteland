// Drone de reconocimiento, cálculo puro: dirección y velocidad.   node --test testes/unit/drone_recon.test.js
const { test } = require('node:test'), assert = require('node:assert/strict'), vm = require('vm'), fs = require('fs'), path = require('path')
const K = path.join(__dirname, '../../pack/kubejs'), nada = () => {}, ev = new Proxy({}, { get: () => nada })
const c = vm.createContext({ console, Java: { loadClass: () => ({}) }, ServerEvents: ev, BlockEvents: ev, StartupEvents: ev, ItemEvents: ev, EntityEvents: ev, NetworkEvents: ev, Platform: { isClientEnvironment: () => false } })
c.global = c
for (const f of ['startup_scripts/drone_recon.js', 'server_scripts/drone_recon.js']) vm.runInContext(fs.readFileSync(path.join(K, f), 'utf8'), c, { filename: f })

test('el drone va hacia donde se mira, a 8 m por segundo también en diagonal', () => {
  const v = (...a) => [...c.drQuiere(...a)].map(n => +n.toFixed(3) + 0)
  assert.deepEqual(v(1, 0, 0, 0), [0, 0, 0.4]); assert.deepEqual(v(1, 0, 0, 90), [-0.4, 0, 0]); assert.deepEqual(v(0, 1, 0, 0), [0.4, 0, 0])
  const d = v(1, 1, 1, 37); assert.ok(Math.abs(Math.hypot(d[0], d[2]) - 0.4) < 0.002); assert.equal(d[1], 0.25)
})

// Los dobles son estrictos: solo tienen los nombres que el juego muestra a los scripts. KubeJS cambia getYRot/getXRot/setYRot/setXRot de las entidades
// por getYaw/getPitch/setYaw/setPitch (setYHeadRot queda igual); con el nombre viejo el juego da "Cannot find function" recién al usar el drone.
const pide = (n, o) => new Proxy(o, {
  get: (t, k) => { if (!(k in t)) throw new TypeError('Cannot find function ' + String(k) + ' in ' + n); return t[k] },
  set: (t, k, v) => { if (!(k in t)) throw new TypeError(n + ' no tiene ' + String(k)); t[k] = v; return true }
})
const giro = (yaw, pitch) => ({ yaw, pitch, getYaw() { return this.yaw }, getPitch() { return this.pitch }, setYaw(v) { this.yaw = v }, setPitch(v) { this.pitch = v } })
function carga(archivos, mas) {
  const oye = {}, errores = [], ev = g => new Proxy({}, { get: (t, n) => (...a) => { oye[g + '.' + n + (a.length > 1 ? ' ' + a[0] : '')] = a[a.length - 1] } })
  const s = vm.createContext({ console: { error: x => errores.push(x) }, Platform: { isClientEnvironment: () => true }, defAviso: nada, defSuena: nada, Java: { loadClass: () => ({}) }, ...mas })
  for (const g of ['ServerEvents', 'BlockEvents', 'StartupEvents', 'ItemEvents', 'EntityEvents', 'NetworkEvents', 'ClientEvents', 'ForgeEvents']) s[g] = ev(g)
  s.global = s
  for (const f of archivos) vm.runInContext(fs.readFileSync(path.join(K, f), 'utf8'), s, { filename: f })
  return { s, oye, errores }
}

test('servidor: el drone despega mirando como el jugador y después gira con su mirada', () => {
  const cola = [], clases = { MoverType: { SELF: 0 }, EquipmentSlot: { HEAD: 0 }, GameEvent: { BLOCK_DESTROY: 0 }, Vec3: function (x, y, z) { this.v = [x, y, z] }, ClientboundSetCameraPacket: function () {},
    ClientboundSetEntityDataPacket: function (id, l) { this.id = id; this.l = l }, SynchedEntityData$DataValue: function (n, t, v) { this.d = [n, t, v] }, EntityDataSerializers: { BOOLEAN: 'bool' }, ClientboundSoundEntityPacket: function (...a) { this.son = a }, BuiltInRegistries: { SOUND_EVENT: { wrapAsHolder: x => x } }, SoundEvents: { BEE_LOOP: 'zumbido' }, SoundSource: { NEUTRAL: 'neutral' } }
  const { oye, errores } = carga(['startup_scripts/drone_recon.js', 'server_scripts/drone_recon.js'], { Java: { loadClass: n => clases[n.split('.').pop()] || {} }, Utils: { newList: () => ({ v: [], add(x) { this.v.push(x) } }) } })
  const sons = [], zumba = [], datos = [], server = pide('server', { getTickCount: () => 9, runCommandSilent: c => { sons.push(c) }, scheduleInTicks: (n, f) => cola.push(f), getPlayers: () => ({ size: () => 1, get: () => jugador }) })
  const lugar = (x, y, z) => ({ pos: [x, y, z], getX() { return this.pos[0] }, getY() { return this.pos[1] }, getZ() { return this.pos[2] } })
  const soporte = pide('ArmorStand', {
    ...giro(0, 0), ...lugar(0, 0, 0), cabeza: 0, setYHeadRot(v) { this.cabeza = v }, noPhysics: true, mergeNbt: nada, setPos(x, y, z) { this.pos = [x, y, z] }, setItemSlot: nada, vivo: false, spawn() { this.vivo = true },
    move(t, m) { this.pos = this.pos.map((n, i) => n + m.v[i]) }, blockPosition: nada, isInWater: () => false, isRemoved: () => false, gameEvent: nada, getId: () => 7, level: null
  })
  const level = pide('level', { isThundering: () => false, createEntity: () => soporte, getServer: () => server, isRainingAt: () => false, dimension: 'minecraft:overworld' })
  soporte.level = level
  const jugador = pide('ServerPlayer', { ...giro(30, 10), ...lugar(0, 64, 0), getUuid: () => 'u', isFake: () => false, shiftKeyDown: false, getHealth: () => 20, isAlive: () => true, level, connection: { send: x => { if (x && x.l) datos.push([x.id, x.l.v[0].d]); if (x && x.son) zumba.push([x.son, datos.length]) } }, sendData: nada })
  const item = pide('ItemStack', { getDamageValue: () => 0, copy: () => item, shrink: nada })

  oye['ItemEvents.rightClicked apocalypse:recon_drone']({ player: jugador, level, item })
  cola.forEach(f => f())
  assert.equal(soporte.vivo, true); assert.equal(soporte.yaw, 30)

  const tecla = { f: 1, l: 0, u: 0, y: 90, x: -20 }
  oye['NetworkEvents.dataReceived apoc_drone_r']({ player: jugador, data: { getInt: k => tecla[k], getFloat: k => tecla[k], getBoolean: () => false } })
  for (let i = 0; i < 5; i++) oye['ServerEvents.tick']({ server })
  assert.deepEqual(errores, [])          // el tick atrapa el error y suelta el drone: sin esto la falla no se ve
  assert.deepEqual([soporte.yaw, soporte.cabeza, soporte.pitch], [90, 90, -20])
  assert.ok(soporte.pos[0] < -0.2, 'avanza hacia donde se mira')
  assert.ok(sons.length > 0); sons.forEach(c => assert.match(c, /^execute in minecraft:overworld run playsound \S+ neutral @a /))      // por el servidor: sin trucos también suena

  // zumbido: pegado al drone, una copia cada 40 ticks. La copia más larga dura 5,94 s / 1,8 = 66 ticks: nunca más de dos a la vez
  for (let i = 5; i < 200; i++) oye['ServerEvents.tick']({ server })
  assert.deepEqual(errores, []); assert.equal(zumba.length, 5)
  zumba.forEach(([a, n], i) => { assert.deepEqual([a[0], a[1], a[3], a[4]], ['zumbido', 'neutral', 0.35, 1.8]); assert.ok(a[2] === soporte); assert.equal(n, i + 1) })      // el dato va antes que el sonido
  datos.forEach(d => assert.deepEqual(d, [7, [4, 'bool', false]]))
  assert.ok(!sons.some(x => /bee/.test(x)), 'sin copias sueltas por orden')
})

test('cliente: manda la mirada en cada tick, también con una pantalla abierta', () => {
  const mandado = [], tecla = b => ({ isDown: () => b })
  const mc = pide('Minecraft', { screen: null, player: pide('LocalPlayer', { ...giro(45, -12), sendData: (canal, d) => mandado.push(d) }), options: pide('Options', { keyUp: tecla(true), keyDown: tecla(false), keyLeft: tecla(false), keyRight: tecla(false), keyJump: tecla(false), keySprint: tecla(false), keyShift: tecla(false) }) })
  const { s, oye } = carga(['startup_scripts/drone_recon.js', 'client_scripts/drone_recon.js'], { Client: mc })
  s.DRONE_R.id = 7
  oye['ClientEvents.tick']({}); mc.screen = {}; oye['ClientEvents.tick']({})
  assert.deepEqual(mandado.map(d => [d.f, d.y, d.x]), [[1, 45, -12], [0, 45, -12]])
})

test('cliente: la cámara del drone gira con el mouse', () => {
  const { s, oye } = carga(['startup_scripts/drone_recon.js'], { Java: { loadClass: () => ({ getInstance: () => ({ player: pide('LocalPlayer', giro(45, -12)) }) }) } })
  const camara = giro(0, 0), f = oye['ForgeEvents.onEvent net.minecraftforge.client.event.ViewportEvent$ComputeCameraAngles']
  f(camara); assert.equal(camara.yaw, 0)          // sin drone no toca la vista
  s.DRONE_R.id = 7; f(camara)
  assert.deepEqual([camara.yaw, camara.pitch], [45, -12])
})
