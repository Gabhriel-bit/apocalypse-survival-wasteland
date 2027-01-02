// Apocalypse Survival - Escolha de personagem no ônibus: o que se vê em cada instante.
// Só contas: não toca no Minecraft, por isso pode ser testado fora do jogo (testes/unit/cine.test.js).
// A frente do ônibus olha para -Z. Fila r: z = -3.2 + 0.82 (r - 1). Lado A = -X, lado B = +X.

const BUSG = {
  ids: ['marksman', 'medic', 'miner', 'scavenger', 'athlete', 'ex_con', 'carpenter', 'electrician', 'diner_cook'],
  lado: [-1, 1, -1, 1, -1, 1, -1, 1, -1],
  asiento: [0.70, 0.70, 0.70, 0.60, 0.70, 0.70, 0.70, 0.70, 0.70],     // no meio do assento duplo: com os braços ocupam quase um metro. A mecânica fica do lado do corredor: escuta o motor
  APARTA: [0.13, 0.20, 48],                                            // quem taparia a pessoa de trás se vira para a janela: metros para o lado, metros para a frente, graus
  LEJOS: 1.60, PRIMERO: 1.36, LADO: 0.15, CAMPO: 50,                   // ao escolher: metros até a pessoa (o primeiro, menos: atrás da câmera está o motorista), desvio para o lado dela e campo de visão
  PASEO: { alto: 0.34, campo: 10, frente: 0.8 },                       // ao andar entre assentos: sobe, abre o campo e olha para o fundo do corredor, assim ninguém fica colado na cara
  GESTO: 2.8, VUELVE: 0.9, PASO: 1.25                                  // segundos do gesto, de voltar ao que fazia, e metros por segundo ao andar
}
function busSuave(x) { x = Math.min(1, Math.max(0, x)); return x * x * x * (x * (6 * x - 15) + 10) }
function busSilla(i) { return [BUSG.lado[i] * BUSG.asiento[i], 0, -3.2 + 0.82 * i] }
function busAzar(n) { var s = Math.sin(n * 127.1) * 43758.5453; return s - Math.floor(s) }
// ---------- o que se ouve na estrada ----------
// A hora sai de BUSV, a mesma tabela que move a imagem: se um carro muda de hora, o som vai com ele. Cada fila de saída é
// [segundo de estrada, som, volume, tom, lado de -1 esquerda a 1 direita, corte em segundos]. Volume até 1: o jogo não passa disso.
const BUSO = {
  MOTOR: 0.6,                                                          // com o resto soando, o motor baixa para deixar ouvir
  LLUVIA: [['bus_lluvia_1', 1, 0.8, -0.3], ['bus_lluvia_2', 1, 0.7, 0.3]],
  // por tipo de BUSV.pasa: som, volume, tom e quanto dura o arquivo. O carro está ao lado bem na metade
  PASA: { 1: ['bus_auto', 0.8, 1, 7], 2: ['bus_ambulancia', 0.7, 1, 13], 3: ['bus_auto', 0.8, 0.86, 7], 4: ['bus_camion', 0.9, 1, 8] },
  CHISPAS: [44.28, 49.65, 57.28, 64.56, 68.01],                           // o tubo do teto falha
  RADIO: [[19.2, 1.2], [36.4, 1.3], [61, 1.3]]                         // só chiado, e só o começo do arquivo: ninguém fala no rádio
}
var busHechos = null
// tudo o que soa numa volta: [hora do que se vê, adianto, som, volume, tom, lado, corte]
function busOidos() {
  if (busHechos != null) return busHechos
  var o = []
  BUSV.pasa.forEach((q, i) => { var s = BUSO.PASA[q[1]], k = s[2] * (q[1] == 3 ? 1 : 0.95 + 0.1 * busAzar(i + 41)); o.push([q[0], -s[3] / k / 2, s[0], s[1], k, -0.45, s[3] / k]) })
  BUSV.baches.forEach((b, i) => { o.push([b, 0.02, 'bus_golpe', 0.75, 0.62 + 0.08 * busAzar(i + 51), 0.1, 0]); o.push([b, 0.1, 'bus_valijas', 1, 0.72 + 0.1 * busAzar(i + 61), i % 2 == 0 ? 0.5 : -0.5, 0]) })
  BUSV.curvas.forEach(q => { [[0.22, 0.9, 0.62, -0.4], [0.36, 1, 0.7, 0.4], [0.8, 0.8, 0.58, 0]].forEach(c => { o.push([q[0], q[1] * c[0], 'bus_correa', c[1], c[2], c[3], 0]) }) })
  BUSO.CHISPAS.forEach(h => { o.push([h, 0, 'bus_chispa', 0.35, 0.9, 0.2, 0]) })
  BUSO.RADIO.forEach(q => { o.push([q[0], 0, 'bus_estatica', 0.22, 0.9, -0.35, q[1]]) })
  // o cervo corre ao lado: cresce, passa e se perde
  for (var i = 0; i < 11; i++) { var w = Math.sin(3.141592653589793 * (i + 0.6) / 11.2), h = BUSV.ciervo[0] + 2.3 + i * 0.34; o.push([h, 0, 'bus_galope', 0.3 * w, 1.12, 0.6, 0]); o.push([h, 0.05, 'bus_pasto', w, 0.9, 0.6, 0]) }
  busHechos = o
  return o
}
// o que começa depois do segundo de estrada a e até b. Passado LARGO o caminho se repete, e o som com ele
function busSuena(a, b) {
  var r = []
  busOidos().forEach(q => {
    var h = q[0] + q[1], n = q[0] >= BUSV.LARGO - BUSV.VUELVE ? Math.max(0, Math.floor((a - h) / BUSV.VUELVE)) : -1
    if (n < 0) { if (h > a && h <= b) r.push([h, q[2], q[3], q[4], q[5], q[6]]); return }
    for (; h + n * BUSV.VUELVE <= b; n++) if (h + n * BUSV.VUELVE > a) r.push([h + n * BUSV.VUELVE, q[2], q[3], q[4], q[5], q[6]])
  })
  return r.sort((x, y) => x[0] - y[0])
}
global.BUSO = BUSO; global.busSuena = busSuena
// onde a câmera para para olhar cada um. aire: quanto empurra a pessoa para um lado e deixa lugar para a ficha
function busPlano(i, aire) {
  var s = busSilla(i), l = BUSG.lado[i], cerca = BUSG.asiento[i] < 0.7
  return { cam: [BUSG.LADO * l * (cerca ? -0.6 : 1), 1.55, s[2] - (i == 0 ? BUSG.PRIMERO : BUSG.LEJOS)], mira: [s[0] * 0.98, 1.10, s[2] - 0.10], fov: BUSG.CAMPO, aire: aire * 0.36 }
}
// quanto se afasta quem passa pelo corredor de quem se senta desse lado
function busEsquiva(z) { var x = 0; BUSG.ids.forEach((id, i) => { if (BUSG.asiento[i] < 0.7) x -= BUSG.lado[i] * 0.24 * Math.exp(-Math.pow((z - busSilla(i)[2]) / 0.6, 2)) }); return x }
const BUS_ENTRADA = { cam: [0.16, 1.92, -4.75], mira: [-0.05, 1.12, 1.2], fov: 58, aire: 0 }       // alta e contra o para-brisa: mais perto, a primeira cabeça tapava meia imagem
// ---------- a vida da viagem ----------
// Segundos de estrada. pasa: [quando cruza com o ônibus, tipo, velocidade própria em m/s]. Tipos: 1 carro, 2 ambulância, 3 caminhonete com um colchão no teto, 4 caminhão.
// Começa tranquilo e se junta aos poucos: são cada vez mais os que saem do vale, e ninguém vem. Passado o fim, o último trecho se repete.
const BUSV = {
  RUTA: 13, LARGO: 124, VUELVE: 37.5, CARRIL: -3.8,
  pasa: [[9, 1, 14], [31, 3, 15], [52, 2, 24], [66, 1, 18], [74, 4, 15], [84, 1, 21], [90, 3, 20], [96, 1, 23], [101, 1, 24], [106, 4, 19], [112, 2, 27], [117, 1, 25], [121, 1, 26]],
  carteles: [[16, 0], [40, 2], [70, 3], [100, 1]],                     // quando passam e qual de omnibus_carteles.png
  garita: 61, ciervo: [22, 30],
  curvas: [[12, 5, 1], [26, 4, -0.8], [44, 6, 1.1], [57, 4, -1], [79, 5, 1.2], [93, 5, -1.2], [108, 5, 1]],      // quando, quanto dura e para onde
  baches: [6.2, 14.8, 21.4, 33.7, 38.1, 47.9, 55.5, 63.2, 71.8, 82.4, 87.6, 95.3, 99.9, 104.2, 110.7, 115.1, 119.6]
}
// Quem olha o quê e quando: [hora, quanto dura, quem, o quê]. Um número é outra pessoa; os demais, o que passa lá fora. Cada um chega com seu atraso.
// Nunca mais de quatro ao mesmo tempo: todos virarem a cabeça juntos é o gesto dos Standing.
const BUSM = [[9, 1.8, 6, 'auto'], [13.2, 2.2, 1, 0], [16.4, 1.9, 4, 'auto'], [23.6, 4.4, 5, 'ciervo'], [24.7, 3.0, 3, 'ciervo'], [29.4, 2.2, 5, 4], [30.6, 1.9, 6, 'auto'], [31.0, 1.7, 4, 'auto'], [35, 2.2, 7, 6], [40, 1.8, 2, 'auto'], [45.4, 2.2, 8, 7],
  [51.3, 2.2, 0, 'auto'], [51.6, 2.1, 2, 'auto'], [52.0, 3.0, 1, 'auto'], [52.1, 2.0, 6, 'auto'], [54.6, 2.2, 2, 1], [59.6, 2.6, 5, 'garita'], [60.0, 2.2, 3, 'garita'], [60.4, 2.0, 7, 'garita'], [65.6, 1.8, 4, 'auto'], [69.8, 2, 8, 'auto'], [70.4, 1.8, 0, 'auto'], [73.6, 2, 6, 'auto'], [74.0, 1.8, 2, 'auto'],
  [77, 2.2, 5, 4], [80.6, 2.2, 7, 6], [83.6, 1.8, 4, 'auto'], [87, 2.4, 2, 1], [91.4, 2.2, 8, 7], [94.4, 2.4, 4, 3], [98, 2.2, 6, 5], [100.6, 1.8, 0, 'auto'], [105.6, 2, 2, 'auto'], [106.1, 1.8, 6, 'auto'], [111.3, 2.2, 0, 'auto'], [111.6, 3.2, 1, 'auto'], [111.8, 2, 8, 'auto'], [112.2, 2, 4, 'auto'], [116.4, 2.4, 5, 4], [120.2, 2.2, 3, 2]]
const BUS_EXTRA = [-1, -1, -1, -1, 21, -1, 25, -1, -1]                  // o objeto que cada um leva na cabeça
function busTope(x, a, b) { return Math.min(b, Math.max(a, x)) }
// para onde vira a cabeça de i: [giro, altura, quanto]. No assento olham para -Z: a esquerda de cada um é -X e dá giro positivo
function busMira(i, h) {
  var r = [0, 0, 0]
  BUSM.forEach(q => {
    var u = (h - q[0]) / q[1]; if (q[2] != i || u <= 0 || u >= 1) return
    var w = busSuave(Math.min(u, 1 - u) * q[1] / 0.55), g, a = 0.02
    if (typeof q[3] == 'number') { var p = busSilla(i), o = busSilla(q[3]); g = busTope(Math.atan2(p[0] - o[0], p[2] - o[2]), -1.1, 1.1) }
    else if (q[3] == 'auto') g = 0.45 + 0.65 * busSuave(u); else if (q[3] == 'ciervo') g = -0.80 - 0.25 * Math.sin(u * 5); else g = -0.50 - 0.60 * busSuave(u)
    if (q[3] == 'ciervo') a = -0.12
    r = [g, a, w]
  })
  return r
}
// quanto se segura: um pouco antes de a curva empurrar, e solta depois
function busAgarra(i, h) { var d = 0.25 * busAzar(i + 31), m = Math.max(Math.abs(busCurva(h + 0.35 - d)), Math.abs(busCurva(h - d)), Math.abs(busCurva(h - 0.3 - d))); return busSuave((m - 0.30) / 0.45) }
// a enfermeira dorme: só a ambulância lhe abre os olhos
const BUS_DESPIERTA = [[51.9, 55.4], [111.5, 115.2]]
// A olhada pela janela: quem fica parado olhando alguém vê também o que acontece lá fora. A câmera vira para a janela e volta; no primeiro passo, solta.
// [quando, quanto dura, lado da estrada (-1 esquerda, o da outra pista; 1 direita), de e até que giro em relação ao que cabe a esse assento]
const BUS_VISTAZOS = [[15.0, 2.6, -1, 0.15, -0.25], [23.9, 4.2, 1, 0.05, -0.05], [39.0, 2.6, -1, 0.15, -0.25], [51.0, 3.0, -1, 0.25, -0.40], [59.6, 3.2, 1, 0.25, -0.35], [69.0, 2.6, -1, 0.15, -0.25], [88.6, 2.6, -1, 0.15, -0.35], [99.0, 2.6, -1, 0.15, -0.25], [111.0, 3.0, -1, 0.25, -0.40]]
const BUS_QUIETO = 4.2                                                  // segundos no assento antes da primeira olhada: primeiro o gesto e a ficha
// De onde olha cada assento, para a esquerda e para a direita: [para o lado da janela, para a frente ou para trás, giro].
// Medido com as figuras e os gestos de verdade (docs/CINEMATICAS.md): é o vão entre as pessoas onde nada fica colado na câmera e a janela aparece livre.
const BUS_JANELA = [
  [[0.25, 0.70, 1.40], [0.35, 0, 1.15]], [[0.25, 0.20, 1.90], [0.30, 0.45, 0.95]], [[0.25, 0.70, 1.20], [0.15, -0.70, 1.60]],
  [[0.15, -0.10, 1.90], [0.15, 0.60, 1.10]], [[0.15, 0.40, 1.00], [0.15, -0.30, 1.60]], [[0.25, -0.20, 1.90], [0.15, 0.80, 1.20]],
  [[0.35, 0.50, 1.00], [0.35, -0.10, 1.70]], [[0.15, -0.20, 1.90], [0.15, 0.70, 1.20]], [[0.15, 0.30, 1.00], [0.15, -0.20, 1.70]]]
function busVistazo(e, h) {
  var t = e.t, r = null; if (e.quieta || e.a < 0) return null
  if (e.elige !== undefined) { t = e.elige.t0; h = busHora(t) }      // a descida começa de onde estava olhando: fica fixo, e daí se vira
  BUS_VISTAZOS.forEach(q => { var u = (h - q[0]) / q[1]; if (u > 0 && u < 1) r = [q[2], q[3] + (q[4] - q[3]) * busSuave(u), busSuave(Math.min(u, 1 - u) * q[1] / 1.15)] })
  if (r == null) return null
  var llega = e.t0 + busDura(e.de, e.a), p = e.antes, w = busSuave((t - llega - BUS_QUIETO) / 0.9), i = e.a
  if (p && t < llega) { w = busSuave((e.t0 - p.t0 - busDura(p.de, p.a) - BUS_QUIETO) / 0.9) * (1 - busSuave((t - e.t0) / 0.8)); i = p.a }      // saiu no meio de uma olhada
  if (i < 0 || w * r[2] < 0.0005) return null
  var m = BUS_JANELA[i][r[0] < 0 ? 0 : 1]
  return { w: w * r[2], lado: r[0], x: r[0] * m[0], z: m[1], giro: r[0] * (m[2] + r[1]) }
}
function busHora(r) { return r < BUSV.LARGO ? r : BUSV.LARGO - BUSV.VUELVE + (r - BUSV.LARGO) % BUSV.VUELVE }
// para onde a curva empurra, de -1 a 1
function busCurva(h) { var c = 0; BUSV.curvas.forEach(q => { var u = (h - q[0]) / q[1]; if (u > 0 && u < 1) c += q[2] * Math.sin(3.141592653589793 * u) * Math.min(1, Math.min(u, 1 - u) * 4) }); return c }
// o golpe de um buraco e o que demora em se acalmar, em metros. Cada fila o recebe um pouco depois: primeiro o eixo da frente
function busBache(h, tarde) { var s = 0; BUSV.baches.forEach((b, i) => { var u = h - b - (tarde || 0); if (u > 0 && u < 1.2) s += (0.016 + 0.012 * busAzar(i + 3)) * Math.exp(-u * 4.2) * Math.sin(u * 21) }); return s }
// r: segundos de estrada; t: relógio; anda: 1 em marcha, 0 parado. O que se move sozinho segue andando quando o ônibus freia
function busVida(r, t, anda, calidad) {
  var h = busHora(r), o = { vida: [Math.min(1, Math.max(0, (h - 18) / 30)) * (0.75 + 0.25 * Math.sin(t * 0.13)), calidad === undefined ? 1 : calidad, t, busBache(h, 0) * anda], auto: [0, 999, BUSV.CARRIL, t], fuera: [-1, 999, 999, 999], curva: busCurva(h) * anda }
  BUSV.pasa.forEach(q => { var z = (h - q[0]) * (BUSV.RUTA + q[2]) + q[2] * Math.max(0, t - r); if (z > -190 && z < 60 && (o.auto[0] == 0 || Math.abs(z) < Math.abs(o.auto[1]))) { o.auto[0] = q[1]; o.auto[1] = z } })
  BUSV.carteles.forEach(q => { var z = (h - q[0]) * BUSV.RUTA; if (z > -60 && z < 90) { o.fuera[0] = q[1]; o.fuera[1] = z } })
  var g = (h - BUSV.garita) * BUSV.RUTA; if (g > -150 && g < 60) o.fuera[2] = g
  // o cervo aparece adiante, o ônibus o alcança, correm um tempo lado a lado e ele fica para trás
  var c = BUSV.ciervo, u = (h - c[0]) / (c[1] - c[0]); if (u > 0 && u < 1) o.fuera[3] = -31.5 + 35.6 * busSuave(u / 0.40) + 2.5 * Math.sin((u - 0.4) * 9) * busSuave((u - 0.4) / 0.2) + 46 * busSuave((u - 0.74) / 0.26) - 11 * Math.max(0, t - r)
  // os tubos falham mais à medida que a viagem avança, e um golpe do buraco os apaga um instante
  var falla = busAzar(Math.floor(t * 11)) < 0.02 + 0.10 * Math.max(0, h - 60) / 64 ? 0.35 : 0, golpe = Math.min(0.5, Math.abs(busBache(h, 0.05)) * 26 * Math.max(0, h - 40) / 84)
  o.tubos = 1 - Math.max(falla, golpe) * anda
  return o
}
// o motorista (9) se segura no volante e se inclina menos
// quanto cada pessoa se inclina à altura da cabeça: a curva, com seu atraso e seu peso, e o tremor do motor
function busInclina(i, r, t, anda) { var h = busHora(r), d = 0.10 + 0.22 * busAzar(i + 11); return (i == 9 ? 0.3 : 1) * (0.085 * (0.7 + 0.6 * busAzar(i + 5)) * busCurva(h - d) - 0.012 * busCurva(h - d - 0.55) + 0.55 * busBache(h, 0.06 * i) * (busAzar(i + 21) - 0.5)) * anda + 0.0028 * Math.sin(t * (0.7 + 0.3 * busAzar(i)) + i * 2) }
// o que pende: segue a curva com atraso, passa do ponto e volta. [para o lado, para a frente e para trás]
function busCuelga(r, anda) { var h = busHora(r); return [(1.25 * busCurva(h - 0.45) - 0.45 * busCurva(h - 1.05) + 0.2 * busCurva(h - 1.7) + 6 * busBache(h, 0.1)) * anda, 5 * busBache(h, 0.25) * anda + 0.5 * (1 - anda)] }
function busDura(a, b) { return a < 0 || b < 0 ? 2.8 : 0.9 + 0.82 * Math.abs(b - a) / BUSG.PASO }

// quanto cada um está livre para reagir à viagem (olhar para fora, segurar-se na curva): some e volta aos poucos quando a câmera chega, sai ou passa ao lado
function busLivre(e, i, t, giro) {
  var s = e.gestos[i], l = 1 - Math.abs(giro - 180) / BUSG.APARTA[2]
  if (e.a == i) l *= 1 - busSuave((t - e.t0) / 0.8)
  if (s) l *= s.fin === undefined ? 0 : busSuave((t - s.fin - BUSG.VUELVE) / 0.6)
  return l
}

// e: {t: relógio da viagem, de, a: índices (-1 = a entrada), t0: quando começou a andar, gestos: {i: {t0, fin}}, aire, sujetaLuz: segundo em que ficou fixa, elige: {i, t0}}
global.busEstado = e => {
  if (e.quieta) e = { t: e.t, de: e.a, a: e.a, t0: 0, gestos: e.gestos, aire: e.aire, sujetaLuz: 0, elige: e.elige, quieta: true, calidad: e.calidad, fija: e.fija }     // versão parada: sem caminhada
  var t = e.t, A = e.de < 0 ? BUS_ENTRADA : busPlano(e.de, e.aire), B = e.a < 0 ? BUS_ENTRADA : busPlano(e.a, e.aire), d = busDura(e.de, e.a), k = busSuave((t - e.t0) / d), v = k * (1 - k) * 4
  if (e.de == e.a) { k = 1; v = 0 }
  var mez = (x, y) => x + (y - x) * k, cam = [0, 1, 2].map(j => mez(A.cam[j], B.cam[j])), dir = (P) => { var x = P.mira[0] - P.cam[0], y = P.mira[1] - P.cam[1], z = P.mira[2] - P.cam[2], h = Math.sqrt(x * x + z * z); return [Math.atan2(x, z), Math.atan2(y, h)] }
  var a = dir(A), b = dir(B), g = mez(a[0] + A.aire * (e.de < 0 ? 0 : BUSG.lado[e.de]) * -1, b[0] + B.aire * (e.a < 0 ? 0 : BUSG.lado[e.a]) * -1), p = mez(a[1], b[1]) - 0.05 * v
  var paso = e.de < 0 ? 0 : v; g -= g * BUSG.PASEO.frente * paso; p -= 0.10 * paso; cam[0] -= cam[0] * paso; cam[1] += BUSG.PASEO.alto * paso
  // ao andar a câmera sobe e desce com os passos; parada, mal balança com o ônibus
  var cad = 3.141592653589793 * 2 * 1.75 * (t - e.t0), vib = Math.sin(t * 31) * 0.0011 + Math.sin(t * 17.3) * 0.0014, mece = Math.sin(t * 0.83) * 0.006 + Math.sin(t * 1.9 + 1) * 0.003
  cam[0] += mece + v * 0.016 * Math.sin(cad / 2); cam[1] += vib + v * 0.017 * Math.cos(cad); g += Math.sin(t * 0.47) * 0.006; p += Math.sin(t * 0.61 + 2) * 0.004 + vib * 0.6
  // ao passar por quem se senta do lado do corredor, a câmera se afasta: roçava a cabeça dela
  cam[0] += busEsquiva(cam[2]) * v
  if (e.elige !== undefined) v = 0
  var o = { t: t, vineta: 0.62, destello: 0.35, grano: 0.028, fundido: 1, cam: cam, mira: [cam[0] + Math.sin(g) * Math.cos(p), cam[1] + Math.sin(p), cam[2] + Math.cos(g) * Math.cos(p)], fov: mez(A.fov, B.fov) + BUSG.PASEO.campo * paso, gente: [], tubos: 0.86 + 0.05 * Math.sin(t * 43) * (busAzar(Math.floor(t * 1.7)) > 0.8 ? 1 : 0), expo: 1.3 }
  // a luz de leitura da fila 8 pisca até a eletricista dar uma batidinha
  var f = Math.floor(t * 14), n = busAzar(f), tanda = busAzar(Math.floor(t * 0.9) + 7) > 0.35
  o.lectura = e.sujetaLuz !== undefined && t >= e.sujetaLuz ? 1 : tanda ? (n > 0.5 ? 0.9 : 0.08) : 0.85
  // o poste passa quando o ex-presidiário o segue com o olhar (o ciclo dele dura 6 segundos)
  var q = (busRuta(t, e.elige === undefined ? undefined : e.elige.t0) + 5 * 0.7) % 6 - 2.6, z = busSilla(5)[2] + q * 13
  o.paso = [5.5, 3.6, z, Math.max(0, 1 - Math.pow(Math.abs(z) / 17, 4)) * 0.9]
  var fo = e.a < 0 ? null : busSilla(e.a), w = e.a < 0 ? 0 : busSuave((t - e.t0) / d * 1.4 - 0.4)
  o.foco = fo == null ? [0, 0, 0, 0] : [fo[0] * 0.25, 1.75, fo[2] - 0.75, 0.42 * w]
  // quem está logo à frente da pessoa olhada e se inclina para o corredor a taparia: vira para a janela enquanto a câmera passa
  var corre = i => i >= 0 && BUSG.asiento[i] < 0.7 ? 1 : 0, pasa = e.de == e.a ? 1 : busSuave((t - e.t0) / d * 1.5)
  BUSG.ids.forEach((id, i) => {
    var r = { id: id, p: busSilla(i), giro: 180, clip: 'espera', t: (t + i * 0.7) % 6 }, s = e.gestos[i]
    if (s) {
      var u = t - s.t0
      if (s.fin === undefined || t < s.fin) {
        if (u < BUSG.GESTO) { r.desde = ['espera', r.t]; r.clip = 'gesto'; r.t = Math.max(0, u); r.mezcla = busSuave(u / 0.4) } else { r.clip = 'queda'; r.t = (u - BUSG.GESTO) % 6 }
      } else if (t - s.fin < BUSG.VUELVE) {      // volta de onde estava: se saiu no meio do gesto, o gesto segue enquanto se desfaz
        r.desde = u < BUSG.GESTO ? ['gesto', u] : ['queda', (u - BUSG.GESTO) % 6]; r.mezcla = 1 - (1 - busSuave((t - s.fin) / BUSG.VUELVE)) * busSuave(u / 0.4)
      }
    }
    var tapa = n => n == i + 1 || n == i + 2 ? 1 : 0, ap = corre(i) * (tapa(e.a) * pasa + tapa(e.de) * (1 - pasa))     // as duas filas de trás: na direção da segunda a câmera passa ao lado dela
    if (ap > 0) { r.p[0] += BUSG.lado[i] * BUSG.APARTA[0] * ap; r.p[2] -= BUSG.APARTA[1] * ap; r.giro += BUSG.lado[i] * BUSG.APARTA[2] * ap }
    o.gente.push(r)
  })
  o.gente.push({ id: 'odell', p: [-0.70, 0, -4.42], giro: 180, clip: 'espera', t: t % 6 })
  o.ruta = busRuta(t, e.elige === undefined ? undefined : e.elige.t0)
  // o que acontece na viagem. fija: hora posta à mão, para imagens e provas
  var tf = e.elige === undefined ? undefined : e.elige.t0, anda = tf === undefined || t < tf ? 1 : Math.max(0, 1 - (t - tf) / 4.5), hora = e.fija === undefined ? o.ruta : e.fija, V = busVida(hora, e.fija === undefined ? t : hora, anda, e.calidad)
  o.vida = V.vida; o.auto = V.auto; o.fuera = V.fuera; o.tubos *= V.tubos; o.curva = V.curva; o.cuelga = busCuelga(hora, anda)
  var hh = busHora(hora)
  o.gente.forEach((q, i) => {
    q.inclina = busInclina(i, hora, t, anda); q.cabe = [0, 0, 0, i < 9 ? BUS_EXTRA[i] : -1]
    if (i > 8 || q.clip != 'espera' || q.desde) return
    var li = busLivre(e, i, t, q.giro); if (li <= 0) return          // a quem se olha de perto, seu gesto próprio
    var m = busMira(i, hh), g = busAgarra(i, hh) * anda * li; q.cabe[0] = m[0]; q.cabe[1] = m[1]; q.cabe[2] = m[2] * anda * li
    if (i == 1) BUS_DESPIERTA.forEach(d => { var w = busSuave(Math.min(hh - d[0], d[1] - hh) / 0.45) * li; if (w > 0) { q.desde = ['espera', q.t]; q.clip = 'gesto'; q.t = 0.3; q.mezcla = w } })
    else if (g > 0.001) { q.desde = ['espera', q.t]; q.clip = 'curva'; q.mezcla = g }
  })
  // o cervo corre ao lado da câmera, seja qual for o assento
  if (o.fuera[3] < 400) o.fuera[3] += o.cam[2]
  var vi = busVistazo(e, busHora(hora))
  if (vi != null) {
    var W = vi.w, dx = o.mira[0] - o.cam[0], dy = o.mira[1] - o.cam[1], dz = o.mira[2] - o.cam[2], gg = Math.atan2(dx, dz), pp = Math.asin(Math.min(1, Math.max(-1, dy))); gg += (vi.giro - gg) * W; pp += (-0.10 - pp) * W
    o.cam[0] += (vi.x - o.cam[0]) * W * W; o.cam[1] += (1.44 - o.cam[1]) * W; o.cam[2] += vi.z * W * (2 - W); o.fov += (60 - o.fov) * W; o.mira = [o.cam[0] + Math.sin(gg) * Math.cos(pp), o.cam[1] + Math.sin(pp), o.cam[2] + Math.cos(gg) * Math.cos(pp)]; o.vistazo = W
  }
  // foco: na pessoa que se olha; ao andar e na entrada, quase tudo nítido
  var ca = i => { var s = busSilla(i); return Math.sqrt(Math.pow(s[0] - o.cam[0], 2) + Math.pow(1.2 - o.cam[1], 2) + Math.pow(s[2] - o.cam[2], 2)) }
  o.enfoque = [e.a < 0 ? 4.5 : ca(e.a), (e.calidad === 0 ? 0 : 1) * (e.a < 0 ? 1.5 : 1.5 + 5 * busSuave((t - e.t0 - d * 0.7) / 0.9)) * (e.elige === undefined ? 1 : 1 - busSuave((t - e.elige.t0) / 0.8))]
  if (o.vistazo) { o.enfoque[0] += (6 - o.enfoque[0]) * o.vistazo; o.enfoque[1] *= 1 - 0.6 * o.vistazo }
  if (e.elige === undefined) { var sube = busBache(busHora(hora), 0.1) * 0.7; o.cam[1] += sube; o.mira[1] += sube * 0.5; o.cam[0] += V.curva * 0.028; o.mira[0] += V.curva * 0.045 }
  return e.elige === undefined ? o : busBaja(o, e.elige.i, t - e.elige.t0, { cam: o.cam, mira: o.mira, fov: o.fov })
}
// A descida, vista dos olhos de quem foi escolhido. u: segundos desde que disse "desço aqui". O ônibus freia enquanto anda.
const BUSB = { OJOS: 1.1, PARA: 2.1, PUERTA: 5.6, FIN: 7.4 }
function busBaja(o, i, u, v0) {
  var s = busSilla(i), l = BUSG.lado[i], z1 = -4.05, a = busSuave(u / BUSB.OJOS), b = busSuave((u - BUSB.OJOS) / (BUSB.PARA - BUSB.OJOS)), c = Math.min(1, Math.max(0, (u - BUSB.PARA) / (BUSB.PUERTA - BUSB.PARA))), d = busSuave((u - BUSB.PUERTA + 0.5) / 1.6)
  c = c * c * (3 - 2 * c)
  var pasos = c * (s[2] - z1) / 0.68 * 3.141592653589793, anda = c > 0 && c < 1 ? 1 : 0
  var ojo = [s[0], 1.24, s[2] + 0.02], de = [0.02 * l, 1.62, s[2] - 0.42], x = ojo[0] + (de[0] - ojo[0]) * b, y = ojo[1] + (de[1] - ojo[1]) * b, z = ojo[2] + (de[2] - ojo[2]) * b
  z += (z1 - de[2]) * c; x += (0.10 - de[0]) * c; y += anda * 0.022 * Math.abs(Math.sin(pasos)) * -1; x += anda * 0.012 * Math.sin(pasos)
  x += busEsquiva(z) * Math.min(1, 6 * c * (1 - c)) * (i == 3 ? 0 : 1); x += 0.62 * d; y -= 0.46 * busSuave((u - BUSB.PUERTA) / 1.5); z -= 0.10 * d
  var cam = [v0.cam[0] + (x - v0.cam[0]) * a, v0.cam[1] + (y - v0.cam[1]) * a, v0.cam[2] + (z - v0.cam[2]) * a]
  // rumo: de olhar nos olhos a olhar para a frente (-Z), e ao chegar à porta vira à direita do motorista (+X)
  var g0 = Math.atan2(v0.mira[0] - v0.cam[0], v0.mira[2] - v0.cam[2]), g = g0 + (3.141592653589793 * (g0 < 0 ? -1 : 1) - g0) * busSuave((u - 0.25) / 1.5), p0 = Math.atan2(v0.mira[1] - v0.cam[1], Math.sqrt(Math.pow(v0.mira[0] - v0.cam[0], 2) + Math.pow(v0.mira[2] - v0.cam[2], 2))), p = p0 + (-0.06 - 0.10 * (1 - b) - p0) * a - 0.16 * d
  if (g < 0) g += 2 * 3.141592653589793
  g -= 1.45 * d
  o.cam = cam; o.mira = [cam[0] + Math.sin(g) * Math.cos(p), cam[1] + Math.sin(p), cam[2] + Math.cos(g) * Math.cos(p)]; o.fov = v0.fov + (62 - v0.fov) * a
  o.fundido = 1 - busSuave((u - BUSB.PUERTA - 0.5) / 1.1)
  if (u > BUSB.OJOS * (o.vistazo > 0.3 ? 0.25 : 0.47) || Math.sqrt(Math.pow(cam[0] - s[0], 2) + Math.pow(cam[2] - s[2], 2)) < 0.62) o.gente = o.gente.filter(q => q.id != BUSG.ids[i])
  return o
}
// Quanto o ônibus andou (em segundos na velocidade de estrada): freia desde tf e para 4,5 segundos depois
function busRuta(t, tf) { if (tf === undefined || t < tf) return t; var u = Math.min(4.5, t - tf); return tf + u - u * u / 9 }
global.busVida = busVida; global.BUSV = BUSV; global.busBaja = busBaja; global.busRuta = busRuta; global.BUSB = BUSB
global.busDura = busDura; global.BUS_VISTAZOS = BUS_VISTAZOS
global.BUSG = BUSG
