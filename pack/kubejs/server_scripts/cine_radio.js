// Apocalypse Survival - Cinemáticas: o despertar junto ao rádio. A morte pede com global.cineSolo(player, 'radio')
CINES.SOLO.radio = 7
// o nome da cidade em que ele acorda, com até CRADS.PERTO blocos do centro dela. São nomes próprios: não se traduzem
const CRADS = { PERTO: 200, NOMES: { haven: 'Larkin', mills: 'Vandermark', landing: "Cutler's Landing", gap: 'Cinder Gap', ridge: 'Stonebrook' } }
function cradLugar(p) {
  if (typeof VD == 'undefined' || !VD.r || !VD.r.pueblos || String(p.level.dimension) != 'minecraft:overworld') return ''
  var x = Number(p.getX()), z = Number(p.getZ()), m = CRADS.PERTO * CRADS.PERTO, r = ''
  Object.keys(CRADS.NOMES).forEach(k => { var c = VD.r.pueblos[k]; if (!c || !c.length) return; var d = (x - c[0]) * (x - c[0]) + (z - c[1]) * (z - c[1]); if (d <= m) { m = d; r = CRADS.NOMES[k] } })
  return r
}
CINES.ABRE.radio = p => { var l = ''; try { l = cradLugar(p) } catch (e) { console.warn('[Cine] radio: ' + e) } p.sendData(global.CINE.CANAL, { a: 'radio', l: l }) }
