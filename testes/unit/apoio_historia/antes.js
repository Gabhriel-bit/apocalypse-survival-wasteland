// lo que el juego da antes de cargar los scripts. Los eventos quedan en EV; todo corre en el Rhino del pack (Ciclo.java)
var EV = {}, ERR = [], global = { HISTC: {} }, ON = c => ({ tick: f => { EV[c + '.tick'] = f }, loaded: f => { EV[c + '.loaded'] = f }, unloaded: f => { }, commandRegistry: f => { }, loggedOut: f => { }, loggedIn: f => { }, rightClicked: (i, f) => { }, entityInteracted: f => { }, death: f => { }, spawned: f => { }, hurt: f => { } })
var ServerEvents = ON('server'), PlayerEvents = ON('player'), ItemEvents = ON('item'), BlockEvents = ON('block'), EntityEvents = ON('entity')
var console = { info: t => { }, log: t => { }, warn: t => { }, error: t => { ERR.push(String(t)) } }
var Java = { loadClass: n => ({ asLong: (x, z) => 0 }) }, NBT = { compoundTag: () => SERVIDOR.nbt() }
var Item = { of: (i, n) => ({ id: i, n: n }) }, Text = { of: t => t, translate: t => t }
function eqpTime(p) { return null }
function lzLab(s) { return [5000, 6000] }
function progStage(p, s, a) { p.stages.add(s) }
