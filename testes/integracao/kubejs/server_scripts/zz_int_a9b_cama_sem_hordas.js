// SÓ NO SERVIDOR DE TESTE. Depois de apagar as hordas na história dá para dormir, e ao acendê-las não salta uma horda atrasada.
// cama_velha_antes corre com o pack anterior (roda.py --antes-com) e deixa o mundo com as hordas apagadas e a cama recusando; cama_velha_depois segue nele.
const CSH = { X: 340, Y: 200, Z: 1300, Dados: Java.loadClass('net.smileycorp.hordes.hordeevent.capability.HordeSavedData') }

function cshHorda(n) { var p = INT.bots[n]; return CSH.Dados.getData(p.server.overworld())['getEvent(net.minecraft.server.level.ServerPlayer)'](p) }
function cshDeita(n, i) { var p = INT.bots[n], r = String(p.startSleepInBed(new INT_BlockPos(CSH.X + 3 * i, CSH.Y, CSH.Z + 2))); return p.isSleeping() ? 'dorme' : r }
function cshJueves(s, x) { var k = hwCtxMundo(s); HWM.mundo(k).d.jueves = x; hmGuarda(k, 'm') }      // guardado no mundo, como a história faz
function cshEntra(s, n) { var p = intBot(s, n, CSH.X, CSH.Y, CSH.Z); p.setGameMode('creative'); return p }
function cshMonta(s) {
  intPlataforma(s, CSH.X, CSH.Y, CSH.Z, 12)
  ;[0, 1].forEach(i => {
    s.runCommandSilent('setblock ' + (CSH.X + 3 * i) + ' ' + CSH.Y + ' ' + (CSH.Z + 2) + ' minecraft:red_bed[facing=south,part=foot]')
    s.runCommandSilent('setblock ' + (CSH.X + 3 * i) + ' ' + CSH.Y + ' ' + (CSH.Z + 3) + ' minecraft:red_bed[facing=south,part=head]')
  })
}
function cshDia(L) { return Math.floor(Number(L.getDayTime()) / 24000) }

intSuite('cama_sem_hordas', c => {
  var s = c.server, L = c.level, v = c.v
  return [
    [0, () => { cshMonta(s); v.dt = Number(L.getDayTime()); v.jueves = HWM.mundo(hwCtxMundo(s)).d.jueves; intDia(s, 8, 13000); cshEntra(s, 'CamaA') }],
    [40, () => {
      c.igual('acesas e nunca apagadas: nada muda', cshHorda('CamaA').getNextDay(), 7)
      v.r = cshDeita('CamaA', 0); c.ok('acesas: na noite da horda a cama recusa', v.r != 'dorme', v.r)
      intSai(s, 'CamaA'); cshJueves(s, 'off'); intDia(s, 16, 13000)
    }],
    [70, () => { cshEntra(s, 'CamaA'); cshEntra(s, 'CamaB') }],
    [40, () => { c.igual('apagadas: um só deitado', cshDeita('CamaA', 0), 'dorme'); c.igual('e o outro também', cshDeita('CamaB', 1), 'dorme') }],
    [160, () => { c.igual('os dois dormem e amanhece', cshDia(L), 17); intDia(s, 21, 13000) }],
    [40, () => { c.igual('também na noite que seria de horda', cshDeita('CamaA', 0), 'dorme'); INT.bots.CamaA.stopSleeping(); intSai(s, 'CamaA') }],
    [20, () => { cshEntra(s, 'CamaA'); c.igual('quem sai e volta dorme logo', cshDeita('CamaA', 0), 'dorme'); INT.bots.CamaA.stopSleeping(); intDia(s, 21, 17990) }],
    [60, () => { c.ok('e a horda não sai', !cshHorda('CamaA').isActive() && !cshHorda('CamaB').isActive()); intSai(s, 'CamaB'); intDia(s, 23, 1000) }],
    // de novo acesas no dia 23, com B fora desde o dia 21
    [40, () => { cshJueves(s, 'on') }],
    [70, () => { intDia(s, 24, 17990); cshEntra(s, 'CamaB') }],
    [60, () => {
      c.ok('acesas de novo, não salta uma horda atrasada', !cshHorda('CamaA').isActive() && !cshHorda('CamaB').isActive())
      c.igual('a próxima conta desde esse dia', cshHorda('CamaA').getNextDay(), 28); c.igual('também para quem estava fora', cshHorda('CamaB').getNextDay(), 28); intSai(s, 'CamaA')
    }],
    [20, () => { cshEntra(s, 'CamaA'); intDia(s, 28, 17990) }],
    [60, () => {
      c.ok('e no dia 28 a horda sai para os dois', cshHorda('CamaA').isActive() && cshHorda('CamaB').isActive())
      ;['CamaA', 'CamaB'].forEach(n => { if (cshHorda(n).isActive()) cshHorda(n).stopEvent(INT.bots[n], true); intSai(s, n) })
      cshJueves(s, v.jueves)      // undefined não entra no JSON
      s.persistentData.remove('apoc_horda_minima'); intLimpa(L, CSH.X, 64, CSH.Z, 200); L.setDayTime(v.dt)
    }]
  ]
})

intSuite('cama_velha_antes', c => {
  var s = c.server
  return [
    [0, () => { cshMonta(s); cshJueves(s, 'off'); intDia(s, 14, 17990); cshEntra(s, 'CamaVelha') }],
    [80, () => { c.ok('apagadas: a horda do dia 14 não sai', !cshHorda('CamaVelha').isActive()); intDia(s, 30, 13000) }],
    [40, () => { var r = cshDeita('CamaVelha', 0); c.ok('com o pack anterior a cama recusa', r != 'dorme', r); intSai(s, 'CamaVelha') }]
  ]
})
intSuite('cama_velha_depois', c => {
  var s = c.server, L = c.level
  return [
    [60, () => { c.igual('o mundo continua com as hordas apagadas', HWM.mundo(hwCtxMundo(s)).d.jueves, 'off'); cshMonta(s); intDia(s, 30, 13000); cshEntra(s, 'CamaVelha') }],
    [70, () => { c.igual('com o arranjo dorme nesse mesmo mundo', cshDeita('CamaVelha', 0), 'dorme') }],
    [160, () => { c.igual('e amanhece', cshDia(L), 31); cshJueves(s, 'on') }],
    [70, () => { intDia(s, 32, 17990) }],
    [60, () => { c.ok('ao acendê-las não salta a horda atrasada', !cshHorda('CamaVelha').isActive()); c.igual('a próxima', cshHorda('CamaVelha').getNextDay(), 35); intSai(s, 'CamaVelha') }]
  ]
})
