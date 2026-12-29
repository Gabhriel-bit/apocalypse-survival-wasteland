// priority: 24
// R1 · Smoke Off Route 9: lo que pasa en el mundo. Los pasos y los textos están en historia_sec_smoke.js.
var SMOKE_HASTA = 28
// se fueron: la historia lo sabe y cierra lo que quedó abierto. Vale también para un mundo de antes, donde ya no estaban
function smokeIda(s) { var m = global.HIST.mundo(hwCtxMundo(s)); if (m.d.smoke_ida) return; m.d.smoke_ida = 1; hwGuarda(s, 'm', JSON.stringify(m)) }
if (global.HIST) {
  // el humo: solo partículas, sin tocar la casa. Se ve de lejos porque es del tipo de las fogatas de señal
  SC.tick.smoke = (s, n) => {
    if (typeof VD != 'undefined' && !VD.r && !PS.finge) return
    var q = PS.dato(s, 'ruth'), k = PS.dato(s, 'caleb'), dia = PS.dia(s), h = PS.hora(s), l = global.histLugar(s, 'smoke_casa'), lv = s.overworld(), listo = !!q.hogar || SC.mundo(s, 'smoke_fix'), lark
    if (q.ida) { smokeIda(s); return }
    if (!l) return
    if (dia >= SMOKE_HASTA && !SC.mundo(s, 'smoke_ruth') && !q.m) { q.ida = 1; q.m = dia + 1; q.por = 'se fueron'; k.m = dia + 1; PS.quita(s, 'ruth'); PS.quita(s, 'caleb'); PS.guarda(s); return }      // nadie vino: se fueron con otro. Sin castigo y sin aviso
    if (!listo && !q.m && !q.sigue && h < 12500) s.players.forEach(p => {
      if (String(p.level.dimension) != 'minecraft:overworld') return
      var d = SC.dist(p, l), y; if (d > 190) return
      if (d < 130 && !SC.hecho(p, 'smoke_see') && !p.isSpectator()) SC.evento(p, 'smoke_visto')
      if (n % 20 == 3 && psCargado(lv, l.x, l.z)) { y = Number(lv.getHeight(PS_Alto.MOTION_BLOCKING_NO_LEAVES, l.x, l.z)); lv.spawnParticles('minecraft:campfire_signal_smoke', true, l.x + 0.5, y + 1, l.z + 0.5, 0, 0.07, 0, 0, 1) }
    })
    if (n % 20 != 3) return
    lark = global.histLugar(s, 'parada')
    s.players.forEach(p => {
      if (listo || q.m || !SC.hecho(p, 'smoke_pick') || String(SC.dato(p, 'smoke')) != 'larkin' || SC.hecho(p, 'smoke_walk')) return
      if (!q.casa) { q.casa = q.c.slice(); delete q.herida; q.coja = 1 }
      if (!q.sigue && !q.cansada) { PS.sigue(s, 'ruth', p); q.partio = dia; PS.sigue(s, 'caleb', p) }
      if (q.sigue && dia > q.partio + 2) {                    // tres días esperando: vuelven solos. Se les puede volver a hablar
        q.cansada = 1; delete q.sigue; delete k.sigue; PS.quita(s, 'ruth'); PS.quita(s, 'caleb'); q.c = q.casa.slice(); q.l = 'casa'; PS.guarda(s); PS.dice(s, p, 'ruth', [SF + 'lost']); return
      }
      var v = PS.vivos.ruth, c, b
      if (!q.sigue || !v || !lark || Math.sqrt(Math.pow(Number(v.e.x) - lark.x, 2) + Math.pow(Number(v.e.z) - lark.z, 2)) > 30) return
      c = PS.piso(lv, lark.x, lark.z, 24, true) || { x: Math.floor(v.e.x), y: Math.floor(v.e.y), z: Math.floor(v.e.z) }
      b = SC.camas(s, c, 2); delete q.coja
      PS.vive(s, 'ruth', c.x, c.y, c.z); q.pueblo = 'larkin'; if (!k.m) { PS.vive(s, 'caleb', c.x + 1, c.y, c.z); k.pueblo = 'larkin' }
      s.players.forEach(o => { if (SC.hecho(o, 'smoke_pick') && SC.dist(o, lark) < 64) SC.evento(o, 'smoke_llego') })
      console.info('[Sec] smoke: Ruth y Caleb en Larkin, ' + b.length + ' camas')
    })
    // Caleb solo
    if (q.m && !q.ida && !k.m && !k.hogar) s.players.forEach(p => {
      if (k.hogar || k.sigue != String(p.uuid)) return
      var v = PS.vivos.caleb, c; if (!v || !lark || Math.sqrt(Math.pow(Number(v.e.x) - lark.x, 2) + Math.pow(Number(v.e.z) - lark.z, 2)) > 30) return
      c = PS.piso(lv, lark.x, lark.z, 24, true) || { x: Math.floor(v.e.x), y: Math.floor(v.e.y), z: Math.floor(v.e.z) }
      SC.camas(s, c, 1); PS.vive(s, 'caleb', c.x, c.y, c.z); k.pueblo = 'larkin'; PS.dice(s, p, 'caleb', [SF + 'alone_caleb_1'])
    })
  }
  // si Ruth muere, Caleb habla primero y después va con quien le habló. No es una misión del libro
  SC.alHablar('caleb', (s, p) => {
    var q = PS.dato(s, 'ruth'), k = PS.dato(s, 'caleb'); if (!q.m || q.ida || k.hogar) return false
    PS.dice(s, p, 'caleb', k.sigue ? ['apocalypse.side.caleb.a2'] : [SF + 'dead_caleb_1', SF + 'dead_caleb_2']); PS.sigue(s, 'caleb', p); return true
  })
  SC.alHablar('ruth', (s, p, agachado) => {
    var q = PS.dato(s, 'ruth'), c
    if (q.cansada && String(SC.dato(p, 'smoke')) == 'larkin' && !SC.hecho(p, 'smoke_walk')) { delete q.cansada; PS.dice(s, p, 'ruth', [SF + 'go_ruth_1']); return true }
    if (String(SC.dato(p, 'smoke')) != 'casa' || !SC.hecho(p, 'smoke_pick') || SC.hecho(p, 'smoke_fix')) return false
    if (SC.mundo(s, 'smoke_fix')) { SC.evento(p, 'smoke_tablas'); return true }
    if (!SC.saca(p, 'minecraft:planks', 12)) { PS.dice(s, p, 'ruth', [SF + 'need_ruth_1']); return true }
    c = { x: q.c[0], y: q.c[1], z: q.c[2] }; delete q.herida; q.casa = q.c.slice()
    console.info('[Sec] smoke: casa asegurada, ' + SC.tapia(s, c, 9, 8) + ' ventanas'); SC.evento(p, 'smoke_tablas'); return true
  })
}
