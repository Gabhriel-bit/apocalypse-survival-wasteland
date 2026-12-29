// Apocalypse Survival - sons de quebrar e desmontar móveis. Só trabalham quando alguém chama:
//   global.roturaSonido(level, x, y, z, paso, material, ruido)         ruina_quebra.js; paso 1 = batida, 2 = racha, 3 = quebra (e, meio segundo depois, os restos caem)
//   global.herramientaSonido(level, x, y, z, herramienta, ruido)       o desmonte de móveis
// `ruido` (opcional) = blocos em que atrai zumbis: 8, 12 ou 18. O som se ouve até essa mesma distância: no sounds.json o alcance é 8
// e o jogo o multiplica pelo volume quando passa de 1.
global.ROTURA_SOM = {
  MATERIAL: { madera: 'wood', vidrio: 'glass', tela: 'cloth', chapa: 'metal', aparato: 'device', loza: 'ceramic', carton: 'cardboard' },
  PASO: { 1: 'hit', 2: 'crack', 3: 'break' },
  HERRAMIENTA: { palanca: 'crowbar', martillo: 'hammer', sierra: 'saw', destornillador: 'screwdriver', llave: 'wrench', tijera: 'scissors' },
  RUIDO: { palanca: 12, martillo: 12, sierra: 12, destornillador: 8, llave: 8, tijera: 8 },
  RUIDO_PASO: { 1: 12, 2: 12, 3: 18 },
  CAIDA: 10,                       // ticks entre a quebra e os restos no chão
  TOPE: 8, JANELA: 5, desde: -99, n: 0   // no máximo 8 sons a cada 5 ticks no servidor inteiro
}
// dá para tocar mais um? Conta por janela de ticks, sem relógio rodando
function rotCabe(S, tick) {
  if (tick < S.desde || tick - S.desde >= S.JANELA) { S.desde = tick; S.n = 0 }
  if (S.n >= S.TOPE) return false
  S.n++
  return true
}
function rotToca(level, x, y, z, evento, ruido) {
  if (!rotCabe(global.ROTURA_SOM, Number(level.server.getTickCount()))) return
  var tono = (0.94 + Math.random() * 0.12).toFixed(2)
  level.server.runCommandSilent('execute in ' + level.dimension + ' run playsound apocalypse_sons:' + evento + ' block @a[x=' + x + ',y=' + y + ',z=' + z + ',distance=..' + ruido + '] ' + x + ' ' + y + ' ' + z + ' ' + (ruido / 8) + ' ' + tono)
}
global.roturaSonido = (level, x, y, z, paso, material, ruido) => {
  var S = global.ROTURA_SOM, n = Math.round(Number(paso)), m = S.MATERIAL[String(material)], p = S.PASO[n]
  if (!m || !p || level.isClientSide()) return false
  var r = Number(ruido) > 0 ? Number(ruido) : S.RUIDO_PASO[n]
  rotToca(level, Number(x), Number(y), Number(z), 'breaking.' + m + '.' + p, r)
  if (p == 'break') level.server.scheduleInTicks(S.CAIDA, () => { rotToca(level, Number(x), Number(y), Number(z), 'breaking.' + m + '.fall', Math.min(r, 12)) })
  return true
}
// a mão ('mano') não soa: a batida do material já se ouve
global.herramientaSonido = (level, x, y, z, herramienta, ruido) => {
  var S = global.ROTURA_SOM, h = S.HERRAMIENTA[String(herramienta)]
  if (!h || level.isClientSide()) return false
  rotToca(level, Number(x), Number(y), Number(z), 'tool.' + h, Number(ruido) > 0 ? Number(ruido) : S.RUIDO[String(herramienta)])
  return true
}
