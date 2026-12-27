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
// onde a câmera para para olhar cada um. aire: quanto empurra a pessoa para um lado e deixa lugar para a ficha
function busPlano(i, aire) {
  var s = busSilla(i), l = BUSG.lado[i], cerca = BUSG.asiento[i] < 0.7
  return { cam: [BUSG.LADO * l * (cerca ? -0.6 : 1), 1.55, s[2] - (i == 0 ? BUSG.PRIMERO : BUSG.LEJOS)], mira: [s[0] * 0.98, 1.10, s[2] - 0.10], fov: BUSG.CAMPO, aire: aire * 0.36 }
}
const BUS_ENTRADA = { cam: [0.08, 1.80, -4.50], mira: [0.0, 1.02, 0.4], fov: 66, aire: 0 }
function busDura(a, b) { return a < 0 || b < 0 ? 2.8 : 0.9 + 0.82 * Math.abs(b - a) / BUSG.PASO }

// e: {t: relógio da viagem, de, a: índices (-1 = a entrada), t0: quando começou a andar, gestos: {i: {t0, fin}}, aire, sujetaLuz: segundo em que ficou fixa, elige: {i, t0}}
global.busEstado = e => {
  if (e.quieta) e = { t: e.t, de: e.a, a: e.a, t0: 0, gestos: e.gestos, aire: e.aire, sujetaLuz: 0, elige: e.elige }     // versão parada: sem caminhada
  var t = e.t, A = e.de < 0 ? BUS_ENTRADA : busPlano(e.de, e.aire), B = e.a < 0 ? BUS_ENTRADA : busPlano(e.a, e.aire), d = busDura(e.de, e.a), k = busSuave((t - e.t0) / d), v = k * (1 - k) * 4
  if (e.de == e.a) { k = 1; v = 0 }
  var mez = (x, y) => x + (y - x) * k, cam = [0, 1, 2].map(j => mez(A.cam[j], B.cam[j])), dir = (P) => { var x = P.mira[0] - P.cam[0], y = P.mira[1] - P.cam[1], z = P.mira[2] - P.cam[2], h = Math.sqrt(x * x + z * z); return [Math.atan2(x, z), Math.atan2(y, h)] }
  var a = dir(A), b = dir(B), g = mez(a[0] + A.aire * (e.de < 0 ? 0 : BUSG.lado[e.de]) * -1, b[0] + B.aire * (e.a < 0 ? 0 : BUSG.lado[e.a]) * -1), p = mez(a[1], b[1]) - 0.05 * v
  var paso = e.de < 0 ? 0 : v; g -= g * BUSG.PASEO.frente * paso; p -= 0.10 * paso; cam[0] -= cam[0] * paso; cam[1] += BUSG.PASEO.alto * paso
  // ao andar a câmera sobe e desce com os passos; parada, mal balança com o ônibus
  var cad = 3.141592653589793 * 2 * 1.75 * (t - e.t0), vib = Math.sin(t * 31) * 0.0011 + Math.sin(t * 17.3) * 0.0014, mece = Math.sin(t * 0.83) * 0.006 + Math.sin(t * 1.9 + 1) * 0.003
  cam[0] += mece + v * 0.016 * Math.sin(cad / 2); cam[1] += vib + v * 0.017 * Math.cos(cad); g += Math.sin(t * 0.47) * 0.006; p += Math.sin(t * 0.61 + 2) * 0.004 + vib * 0.6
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
      } else if (t - s.fin < BUSG.VUELVE) { r.desde = ['queda', Math.max(0, u - BUSG.GESTO) % 6]; r.mezcla = busSuave((t - s.fin) / BUSG.VUELVE) }
    }
    var tapa = n => n == i + 1 || n == i + 2 ? 1 : 0, ap = corre(i) * (tapa(e.a) * pasa + tapa(e.de) * (1 - pasa))     // as duas filas de trás: na direção da segunda a câmera passa ao lado dela
    if (ap > 0) { r.p[0] += BUSG.lado[i] * BUSG.APARTA[0] * ap; r.p[2] -= BUSG.APARTA[1] * ap; r.giro += BUSG.lado[i] * BUSG.APARTA[2] * ap }
    o.gente.push(r)
  })
  o.gente.push({ id: 'odell', p: [-0.70, 0, -4.42], giro: 180, clip: 'espera', t: t % 6 })
  o.ruta = busRuta(t, e.elige === undefined ? undefined : e.elige.t0)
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
  x += 0.62 * d; y -= 0.46 * busSuave((u - BUSB.PUERTA) / 1.5); z -= 0.10 * d
  var cam = [v0.cam[0] + (x - v0.cam[0]) * a, v0.cam[1] + (y - v0.cam[1]) * a, v0.cam[2] + (z - v0.cam[2]) * a]
  // rumo: de olhar nos olhos a olhar para a frente (-Z), e ao chegar à porta vira à direita do motorista (+X)
  var g0 = Math.atan2(v0.mira[0] - v0.cam[0], v0.mira[2] - v0.cam[2]), g = g0 + (3.141592653589793 * (g0 < 0 ? -1 : 1) - g0) * busSuave((u - 0.25) / 1.5), p0 = Math.atan2(v0.mira[1] - v0.cam[1], Math.sqrt(Math.pow(v0.mira[0] - v0.cam[0], 2) + Math.pow(v0.mira[2] - v0.cam[2], 2))), p = p0 + (-0.06 - 0.10 * (1 - b) - p0) * a - 0.16 * d
  if (g < 0) g += 2 * 3.141592653589793
  g -= 1.45 * d
  o.cam = cam; o.mira = [cam[0] + Math.sin(g) * Math.cos(p), cam[1] + Math.sin(p), cam[2] + Math.cos(g) * Math.cos(p)]; o.fov = v0.fov + (62 - v0.fov) * a
  o.fundido = 1 - busSuave((u - BUSB.PUERTA - 0.5) / 1.1)
  if (u > BUSB.OJOS * 0.55) o.gente = o.gente.filter(q => q.id != BUSG.ids[i])
  return o
}
// Quanto o ônibus andou (em segundos na velocidade de estrada): freia desde tf e para 4,5 segundos depois
function busRuta(t, tf) { if (tf === undefined || t < tf) return t; var u = Math.min(4.5, t - tf); return tf + u - u * u / 9 }
global.busBaja = busBaja; global.busRuta = busRuta; global.BUSB = BUSB
global.busDura = busDura
global.BUSG = BUSG
