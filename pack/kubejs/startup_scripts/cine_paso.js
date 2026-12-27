// Apocalypse Survival - Andar de verdade. Usado pelas figuras das cenas e pelas do mundo.
// Primeiro se põem as pegadas sobre o terreno e depois se calculam as pernas para chegar a elas: o pé apoiado
// nunca patina, nem ao arrancar, frear, virar ou subir. O corpo avança por "fase" (1 = um passo), não por segundos.
//
// var a = global.cineActor(plan, piso)   plan: lista de trechos (abaixo); piso(x, z, y) -> { y: altura, agua: true/false }
// var e = a.en(t)                        t em segundos -> { p: [x, y, z], giro, pose, pisa: [pegadas apoiadas], fase, fin }
// Trechos: { anda: [[x, z], ...], vel: 1 }      caminho; vel multiplica a cadência
//          { gira: graus }                      vira no lugar, dando passos
//          { espera: segundos, hace: 'puerta' } fica parado; 'puerta' = estica a mão direita
// a.mira({ p: [x, y, z], dur, fuerza, tapa })   algo soa ou ilumina: vira a cabeça e afrouxa o passo; tapa: cobre-se com o braço
// A frente da figura é -Z. giro em graus.

const CPASO = { L: 0.47, CAD: 1.74, ANCHO: 0.095, APOYO: 0.5, SUELTA: 0.74, ALTO: 0.662, CADERA: 0.675, PIERNA: 0.1125, MUSLO: 0.3375, CANILLA: 0.2531, TOBILLO: 0.0844, TALON: 0.1125, PUNTA: -0.1744, ESTIRA: 0.585, ENTERO: [0.30, 0.30, 0.846, 0.71, 0.45, 0.24], MEDIO: [0.23, 0.18, 0.55, 0.39, 0.60, 0.36], G: 0.0174532925 }
// L metros por passo, CAD passos por segundo (0,82 m/s). Medidas em metros do corpo de caixas: quadril a 12 pixels, joelho a 6, tornozelo a 1,5. Um pé se apoia quando o corpo está a APOYO passos da pegada e se solta a SUELTA passos.

// subir um bloco ou meio: [ar antes da borda, sobe desde, até, passa desde, distância do quadril à borda, quanto pode ficar atrás]
function cpS(a, b, t) { t = Math.min(1, Math.max(0, (t - a) / (b - a))); return t * t * (3 - 2 * t) }
function cpL(a, b, f) { return a + (b - a) * f }
// matrizes 3x3 por linhas; R(z)·R(y)·R(x), a mesma ordem que o desenho usa
function cpR(x, y, z) { var a = Math.cos(x), b = Math.sin(x), c = Math.cos(y), d = Math.sin(y), e = Math.cos(z), f = Math.sin(z); return [e * c, e * d * b - f * a, e * d * a + f * b, f * c, f * d * b + e * a, f * d * a - e * b, -d, c * b, c * a] }
function cpM(a, b) { var r = []; for (var i = 0; i < 9; i++) { var f = 3 * Math.floor(i / 3), c = i % 3; r.push(a[f] * b[c] + a[f + 1] * b[3 + c] + a[f + 2] * b[6 + c]) } return r }
function cpT(m) { return [m[0], m[3], m[6], m[1], m[4], m[7], m[2], m[5], m[8]] }
function cpV(m, v) { return [m[0] * v[0] + m[1] * v[1] + m[2] * v[2], m[3] * v[0] + m[4] * v[1] + m[5] * v[2], m[6] * v[0] + m[7] * v[1] + m[8] * v[2]] }
function cpAng(m) { return [Math.atan2(m[7], m[8]), Math.asin(Math.max(-1, Math.min(1, -m[6]))), Math.atan2(m[3], m[0])] }
function cpVuelta(d) { while (d > 180) d -= 360; while (d < -180) d += 360; return d }

// caminho suavizado: cantos arredondados e percurso por metros
function cpCamino(ps) {
  var q = ps
  for (var v = 0; v < 3 && ps.length > 2; v++) { var n = [q[0]]; for (var i = 0; i < q.length - 1; i++) { var a = q[i], b = q[i + 1]; if (i > 0) n.push([cpL(a[0], b[0], 0.25), cpL(a[1], b[1], 0.25)]); if (i < q.length - 2) n.push([cpL(a[0], b[0], 0.75), cpL(a[1], b[1], 0.75)]) } n.push(q[q.length - 1]); q = n }
  var s = [0]
  for (var j = 1; j < q.length; j++) s.push(s[j - 1] + Math.sqrt(Math.pow(q[j][0] - q[j - 1][0], 2) + Math.pow(q[j][1] - q[j - 1][1], 2)))
  return { largo: s[s.length - 1], en: function (d) { var k = 0; while (k < s.length - 2 && s[k + 1] < d) k++; var f = Math.min(1, Math.max(0, (d - s[k]) / Math.max(1e-6, s[k + 1] - s[k]))); return [cpL(q[k][0], q[k + 1][0], f), cpL(q[k][1], q[k + 1][1], f)] } }
}

global.cineActor = function (plan, piso) {
  var C = CPASO, F = [], B = [], ev = [], dir = 0, x = 0, z = 0, y0
  // ---- 1. pegadas (F) e lugar do corpo em cada passo (B). O pé n é esquerdo se n é par
  function huella(cx, cz, g) {
    var n = F.length, s = n % 2 == 0 ? 1 : -1, a = g * C.G, px = cx + Math.cos(a) * C.ANCHO * s, pz = cz - Math.sin(a) * C.ANCHO * s, h = piso(px, pz, y0), fx = -Math.sin(a), fz = -Math.cos(a)
    // se a ponta fica dentro do bloco que sobe, pisa mais atrás; se o calcanhar fica dentro do que desce, mais à frente
    for (var k = 0; k < 5; k++) {
      var pu = piso(px + fx * 0.22, pz + fz * 0.22, y0).y, ta = piso(px - fx * 0.13, pz - fz * 0.13, y0).y, q = pu > h.y + 0.12 ? -0.06 : ta > h.y + 0.12 ? 0.06 : 0
      if (q == 0) break
      px += fx * q; pz += fz * q; h = piso(px, pz, y0)
    }
    y0 = h.y
    F.push({ x: px, y: h.y, z: pz, g: g - 6 * s, agua: h.agua === true }); B.push({ x: cx, z: cz, g: g })
  }
  var pr = plan[0].anda || [[plan[0].x || 0, plan[0].z || 0], [plan[0].x || 0, (plan[0].z || 0) - 1]]
  x = pr[0][0]; z = pr[0][1]; dir = Math.atan2(-(pr[1][0] - x), -(pr[1][1] - z)) / C.G; y0 = plan[0].y
  huella(x, z, dir); huella(x, z, dir)
  plan.forEach(function (tr) {
    if (tr.anda) {
      var c = cpCamino(tr.anda), n = Math.max(1, Math.round(c.largo / C.L)), L = c.largo / n
      for (var i = 1; i <= n; i++) {
        var p = c.en(i * L), a = c.en(i * L - 0.25), b = c.en(Math.min(c.largo, i * L + 0.25)), g = Math.atan2(-(b[0] - a[0]), -(b[1] - a[1])) / C.G
        dir += cpVuelta(g - dir); huella(p[0], p[1], dir); F[F.length - 1].vel = tr.vel || 1; x = p[0]; z = p[1]
      }
      huella(x, z, dir)
    } else if (tr.gira) { var m = Math.max(2, Math.ceil(Math.abs(tr.gira) / 38)); for (var j = 1; j <= m; j++) { dir += tr.gira / m; huella(x, z, dir) } huella(x, z, dir) } else ev.push({ n: F.length - 1, dur: tr.espera || 1, hace: tr.hace, fecho: false })
  })
  var N = F.length
  // bloco inteiro: onde está a borda entre a pegada anterior desse pé e esta (0 a 1), e o corpo um pouco atrás para o joelho subir
  for (var su = 1; su < N; su++) {
    var hu = F[su], an = F[Math.max(0, su - 2)], dh = hu.y - F[su - 1].y
    if (Math.abs(hu.y - an.y) > 0.45 || hu.y - an.y > 0.3) { var yy = an.y, m1 = 0; for (var m = 1; m <= 60 && m1 == 0; m++) if (Math.abs(piso(cpL(an.x, hu.x, m / 60), cpL(an.z, hu.z, m / 60), Math.max(an.y, hu.y)).y - an.y) > 0.25) m1 = m / 60; hu.borde = m1; hu.largo = Math.sqrt(Math.pow(hu.x - an.x, 2) + Math.pow(hu.z - an.z, 2)) }
    if (dh > 0.3) {
      var de = hu.largo * (1 - hu.borde), w = B[su - 1], g0 = w.g * C.G, falta = Math.max(0, Math.min((dh > 0.6 ? C.ENTERO : C.MEDIO)[5], (dh > 0.6 ? C.ENTERO : C.MEDIO)[4] - (-(hu.x - w.x) * Math.sin(g0) - (hu.z - w.z) * Math.cos(g0) - de)))
      w.x += Math.sin(g0) * falta; w.z += Math.cos(g0) * falta; B[su].x += Math.sin(g0) * falta; B[su].z += Math.cos(g0) * falta
    }
  }
  F[0].quieto = true; F[N - 2].quieto = true; ev.forEach(function (e) { F[e.n - 1].quieto = true })
  var miras = [], st = { t: 0, f: 0.53, v: 0, espera: null, te: 0, brazo: 0, yaw: 0, pit: 0, tapa: 0, freno: 1 }
  function f0(l, i) { return l[Math.min(N - 1, Math.max(0, i))] }
  // corpo entre passos: curva suave que em linha reta avança parelha e nas pontas arranca e freia sozinha
  function cuerpo(f) {
    var i = Math.round(f), u = f - i, a = f0(B, i - 1), b = f0(B, i), c = f0(B, i + 1), p = 0.5 * (0.5 - u) * (0.5 - u), q = 0.75 - u * u, r = 0.5 * (0.5 + u) * (0.5 + u)
    return { x: a.x * p + b.x * q + c.x * r, z: a.z * p + b.z * q + c.z * r, g: a.g * p + b.g * q + c.g * r }
  }
  // ---- 2. um pé na fase f: calcanhar, planta, ponta e voo até a pegada seguinte
  function gira(h, cab, piv) {            // tornozelo quando o pé gira cab radianos sobre o calcanhar (piv > 0) ou a ponta (piv < 0)
    var a = h.g * C.G, r = -piv, c = Math.cos(cab), s = Math.sin(cab), ay = C.TOBILLO, yy = c * ay - s * r, zz = piv + s * ay + c * r
    return [h.x + Math.sin(a) * zz, h.y + yy, h.z + Math.cos(a) * zz]
  }
  // um bloco inteiro se sobe e se desce de um salto: o pé de trás se solta antes de o outro chegar
  function salto(i) { var d = f0(F, i + 1).y - f0(F, i).y; return d > 0.6 || d < -0.45 ? d : 0 }
  function suelta(n) { var d = salto(n); return n + (d < 0 ? -0.08 : d > 0 ? 0.02 : C.SUELTA) }
  function pie(l, f) {                    // l: 0 esquerdo, 1 direito
    var n = Math.floor((f - C.SUELTA - l) / 2) * 2 + l, a, b, u, w
    if (n + 2 < N && f >= suelta(n + 2)) n += 2
    if (n + 2 < 0) n = l - 2
    // n: última pegada que já soltou; k: a que vai ou em que está
    var k = n + 2
    a = F[n < 0 ? k : n]; b = F[Math.min(k, k > N - 1 ? n : k)]
    var ini = suelta(n), fim = n + 2 - C.APOYO
    if (f >= fim || a === b) {
      u = (f - fim) / (suelta(n + 2) - fim); w = a === b ? 0 : 1
      var tal = 15 * C.G * w * (1 - cpS(0, 0.16, u)), pun = -31 * C.G * cpS(b.quieto ? 0.86 : 0.60, 1, u)      // antes de uma parada o calcanhar espera apoiado
        
      return { t: tal > 0.0005 ? gira(b, tal, C.TALON) : gira(b, pun, C.PUNTA), c: tal > 0.0005 ? tal : pun, g: b.g, apoya: true, n: k, w: 0 }
    }
    u = (f - ini) / (fim - ini)
    var A = gira(a, -31 * C.G, C.PUNTA), D = gira(b, 15 * C.G, C.TALON), dy = b.y - a.y
    // subir: primeiro para cima e depois para a frente; descer: ao contrário. A altura é medida na sola, assim a ponta não raspa
    var gr = Math.min(1, Math.max(0, Math.abs(dy) - 0.15) / 0.3), ad = cpS(0.03 + (dy > 0 ? 0.47 * gr : 0), 0.9 - (dy < 0 ? 0.38 * gr : 0), u), al = cpS(dy < 0 ? 0.5 * gr : 0, dy > 0 ? 1 - 0.45 * gr : 1, u), alto = dy > 0 ? cpS(0.25, 0.4, dy) : cpS(0.4, 0.55, -dy)
    // um bloco inteiro: para cima, o pé chega à borda, sobe à frente do quadril e só então passa; para baixo, passa a borda e cai
    if (alto > 0 && b.borde > 0) {
      if (dy > 0 && f0(F, n + 1).y - a.y > 0.3) { al = cpS(0, 0.42, u); ad = cpS(dy > 0.75 ? 0.36 : 0.29, 0.95, u) }      // o segundo pé sobe atrás do corpo, que já está em cima
      else if (dy > 0) { var z = dy > 0.75 ? C.ENTERO : C.MEDIO, q = Math.max(0.02, b.borde - z[0] / b.largo); ad = q * cpS(0, 0.40, u) + (1 - q) * cpS(z[3], 0.97, u); al = cpS(z[1], z[2], u) }
      else {
        // o primeiro desce esticando até o final; o segundo passa rápido e cai atrás do quadril
        var pri = f0(F, n + 1).y - b.y > 0.45, fa = pri ? 0.6 : 0.38, u0 = 0; ad = cpS(0, fa, u)
        while (u0 < fa && cpS(0, fa, u0) < Math.min(0.98, b.borde + 0.13 / b.largo)) u0 += 0.02
        al = cpS(u0, pri ? 1 : Math.max(0.75, u0 + 0.4), u)
      }
    }
    var cab = cpL(-31, 15, cpS(0.12, 0.9, u)) * C.G, sen = Math.sin(cab), sue = Math.cos(cab) * C.TOBILLO + (sen < 0 ? sen * C.PUNTA : sen * C.TALON), arco = Math.pow(Math.max(0, Math.sin(3.14159265 * u)), 0.6) * (0.068 + (a.agua || b.agua ? 0.09 : 0) + 0.06 * gr)
    return { t: [cpL(A[0], D[0], ad), cpL(a.y, b.y, al) + sue + arco, cpL(A[2], D[2], ad)], c: cab, g: a.g + cpVuelta(b.g - a.g) * cpS(0.1, 0.95, u), aire: dy > 0.6 ? 1.2 * Math.sin(3.14159265 * u) * (1 - cpS(0.5, 0.97, u)) : 0, apoya: false, n: n + 2 }
  }
  // quanto mais devagar vai conforme o terreno que vem
  function cuesta(f) { var i = Math.floor(f), d = f0(F, i + 1).y - f0(F, i).y, e = f0(F, i + 2).y - f0(F, i + 1).y; return cpL(d, e, cpS(0.65, 1, f - i)) }

  // ---- 3. o tempo: avança a fase, atende esperas e olhares
  function avanza(dt) {
    var i = Math.floor(st.f), ob = 1
    st.t += dt
    if (st.espera == null) ev.forEach(function (e) { if (!e.fecho && st.espera == null && st.f >= e.n - C.APOYO + 0.02) { st.espera = e; st.te = 0 } })
    if (st.espera != null) { ob = 0; st.te += dt; if (st.te > st.espera.dur) { st.espera.fecho = true; st.espera = null } }
    var pu = st.espera != null && st.espera.hace == 'puerta' ? cpS(0.15, 0.7, st.te) * (1 - cpS(st.espera.dur - 0.5, st.espera.dur, st.te)) : 0
    st.brazo += (pu - st.brazo) * Math.min(1, dt * 14)
    // olha o que soa ou ilumina: o mais recente ganha
    var m = null, b = cuerpo(st.f), ty = 0, tp = 0, ta = 0, fr = 1
    miras.forEach(function (q) { if (st.t >= q.t && st.t < q.t + q.dur) m = q })
    if (m != null) {
      var dx = m.p[0] - b.x, dz = m.p[2] - b.z, dd = Math.sqrt(dx * dx + dz * dz), e = st.t - m.t
      ty = cpVuelta(Math.atan2(-dx, -dz) / C.G - b.g); if (Math.abs(ty) > 150) ty = ty > 0 ? 95 : -95; ty = Math.max(-95, Math.min(95, ty))
      tp = Math.max(-35, Math.min(40, Math.atan2(m.p[1] - (f0(F, i).y + 1.6), Math.max(0.6, dd)) / C.G)); fr = e < 0.12 ? 1 : 1 - (m.fuerza === undefined ? 0.7 : m.fuerza); ta = m.tapa ? 1 : 0
    }
    var ve = Math.min(1, dt * (m != null ? 7.5 : 3.2)); st.yaw += (ty - st.yaw) * ve; st.pit += (tp - st.pit) * ve; st.tapa += (ta - st.tapa) * Math.min(1, dt * 7)
    st.freno += (fr - st.freno) * Math.min(1, dt * 5)
    var cu = cuesta(st.f), ag = f0(F, i + 1).agua ? 0.62 : 1, meta = ob * C.CAD * (f0(F, i + 1).vel || 1) * ag * st.freno / (1 + (Math.abs(cu) > 0.6 ? 0.55 : cu > 0 ? 1.7 : 0.9) * Math.abs(cu))
    // antes de uma espera freia, e no final também
    var alto = N - 1 - C.APOYO + 0.02; ev.forEach(function (e) { if (!e.fecho) alto = Math.min(alto, e.n - C.APOYO + 0.03) })
    meta = Math.min(meta, 0.55 + 1.6 * Math.max(0, alto - st.f)); if (st.f >= alto && st.espera == null) meta = 0
    st.v += (meta - st.v) * Math.min(1, dt * (meta > st.v ? 4 : 8)); if (ob == 0 && st.f >= alto - 0.01) st.v = 0
    st.f = Math.min(Math.max(st.f, alto), st.f + st.v * dt)
  }

  // ---- 4. a pose
  function pose() {
    var f = st.f, b = cuerpo(f), l = pie(0, f), r = pie(1, f), K = C.G, dos = 3.14159265, r0 = {}
    var v0 = cuerpo(f + 0.1), va = Math.min(1.1, Math.sqrt(Math.pow(v0.x - b.x, 2) + Math.pow(v0.z - b.z, 2)) / 0.1 / C.L) * Math.min(1, st.v / 0.7 + 0.15), giro = b.g, a = giro * K, ca = Math.cos(a), sa = Math.sin(a)
    // fase do balanço: em f par o corpo está em cima do pé esquerdo
    var s = Math.cos(dos * f), c = Math.sin(dos * f), cu = cuesta(f), sube = Math.max(0, Math.min(1, cu)), baja = Math.max(0, Math.min(1, -cu)), respira = Math.sin(st.t * 1.75)
    // peso: o quadril vai para o pé que carrega; parado reparte e mal balança
    var lado = 0.026 * s * va + 0.010 * Math.sin(st.t * 0.6) * (1 - va), bx = b.x + ca * lado, bz = b.z - sa * lado
    // altura: o chão sob o corpo, mas nunca mais alto do que as pernas alcançam
    var i = Math.floor(f), suelo = f0(F, i).y + (f0(F, i + 1).y - f0(F, i).y) * (salto(i) > 0 ? cpS(-0.07, 0.56, f - i) : (f0(F, i + 1).y - f0(F, i).y > 0.3 ? cpS(0.18, 0.63, f - i) : cpS(0.45, 1, f - i))), alt = suelo + C.ALTO - 0.004 * (1 - va) * respira + (0.017 * Math.cos(dos * 2 * f - 0.35) - 0.012) * va
    // toma impulso antes de saltar e ao cair se agacha: o corpo pesa
    for (var k = i - 2; k <= i + 1; k++) { var sa1 = salto(k), g3 = f - k; if (sa1 > 0) alt -= 0.13 * cpS(-0.45, -0.05, g3) * (1 - cpS(0, 0.25, g3)) + 0.09 * cpS(0.5, 0.8, g3) * (1 - cpS(0.85, 1.5, g3)); else if (sa1 < 0) alt -= 0.15 * cpS(0.45, 0.75, g3) * (1 - cpS(0.8, 1.6, g3)) }
    ;[l, r].forEach(function (q) { var dx = q.t[0] - bx, dz = q.t[2] - bz, lim = q.t[1] + (q.aire || 0) + Math.sqrt(Math.max(0.02, C.ESTIRA * C.ESTIRA - dx * dx - dz * dz)), h = Math.max(0, 0.5 + 0.5 * (alt - lim) / 0.03); h = Math.min(1, h); alt = cpL(alt, lim, h) - 0.03 * h * (1 - h) })
    st.alto = alt
    var ag = cpL(f0(F, i).agua ? 1 : 0, f0(F, i + 1).agua ? 1 : 0, f - i)
    var hx = (-2 - 9 * sube) * K, hy = -5.5 * c * va * K, hz = 2.6 * s * va * K, R = cpR(hx, hy, hz), Ri = cpT(R)
    r0.hips = [hx, hy, hz, lado, alt - C.CADERA - suelo, 0]
    // pernas: ângulos para o tornozelo chegar exatamente ao lugar
    ;[['l', l, 1], ['r', r, -1]].forEach(function (w) {
      var q = w[1], dx = q.t[0] - bx, dz = q.t[2] - bz, loc = [ca * dx - sa * dz, q.t[1] - alt, sa * dx + ca * dz], v = cpV(Ri, loc)
      v = [v[0] - C.PIERNA * w[2], v[1], v[2]]
      var D = Math.sqrt(v[0] * v[0] + v[1] * v[1] + v[2] * v[2]), DM = C.MUSLO + C.CANILLA - 0.0005, so = q.apoya ? 0.0001 : 0.05, hh = Math.min(1, Math.max(0, 0.5 + 0.5 * (D - DM) / so)), A = C.MUSLO, E = C.CANILLA
      D = Math.min(DM, cpL(D, DM, hh) - so * hh * (1 - hh))      // no ar o joelho vai esticando aos poucos, sem tranco
      // com o pé mais alto que o quadril (subir um bloco) a perna quase não se abre
      var abre = Math.max(-0.35, Math.min(0.35, Math.atan2(v[0], Math.max(0.12, -v[1])))), fi = Math.atan2(-v[2], Math.sin(abre) * v[0] - Math.cos(abre) * v[1]), al = Math.acos(Math.max(-1, Math.min(1, (A * A + D * D - E * E) / (2 * A * D)))), ga = dos - Math.acos(Math.max(-1, Math.min(1, (A * A + E * E - D * D) / (2 * A * E))))
      r0['leg_' + w[0]] = [fi + al, 0, abre, 0, 0, 0]; r0['shin_' + w[0]] = [-ga, 0, 0, 0, 0, 0]
      var P = cpAng(cpM(cpT(cpM(cpM(R, cpR(fi + al, 0, abre)), cpR(-ga, 0, 0))), cpM(cpR(0, cpVuelta(q.g - giro) * K, 0), cpR(q.c, 0, 0))))
      r0['foot_' + w[0]] = [P[0], P[1], P[2], 0, 0, 0]
      r0['tail_' + w[0]] = [-(5 + 12 * va * Math.max(0, -(fi + al) * 1.6) + 2.5 * Math.sin(dos * 2 * f + 0.8) * va) * K, 0, 0, 0, 0, 0]
    })
    // tronco: carrega a mochila, compensa o quadril; se adianta à curva e a cabeça olha ainda antes
    var g1 = cpVuelta(cuerpo(f + 0.5).g - giro), g2 = cpVuelta(cuerpo(f + 1.3).g - giro), tx = Math.max(-22, Math.min(22, st.yaw * 0.28)), t2 = Math.cos(dos * 2 * f - 0.5)
    var px = -(4.5 + 2.2 * va + 13 * sube - 3 * baja + 5 * ag) + 1.1 * t2 * va + 0.9 * respira * (1 - va * 0.6), py = 11 * c * va + g1 * 0.45 + tx, pz = -3.4 * s * va - g1 * 0.10
    r0.chest = [px * K, py * K, pz * K, 0, 0, 0]
    var cy = Math.max(-68, Math.min(68, st.yaw - tx + g2 * 0.5 - 3 * c * va))
    r0.head = [(-px * 0.75 - 3.5 + st.pit * 0.85 - 5 * baja - 1.2 * Math.cos(dos * 2 * f - 1.1) * va) * K, cy * K, (-pz * 0.6 + cy * 0.05) * K, 0, 0, 0]
    r0.pack = [1.8 * Math.sin(dos * 2 * f - 0.6) * va * K, 0, -1.6 * Math.cos(dos * f - 0.5) * va * K, 0, 0, 0]
    // braços: pêndulo oposto à perna, um pouco atrasado; na água se levantam
    var br = Math.sin(dos * f - 0.35)
    ;[['l', 1], ['r', -1]].forEach(function (w) {
      var b1 = br * w[1] * va, h = 3 + 17 * b1 + 16 * sube + 20 * ag, co = 12 + 7 * b1 + 6 * va + 26 * sube + 34 * ag, ab = (4 + 14 * ag + 3 * baja) * w[1], gy = 0
      if (w[0] == 'r') { h = cpL(h, 62, st.brazo); co = cpL(co, 16, st.brazo); ab = cpL(ab, 3, st.brazo) } else { h = cpL(h, 78, st.tapa); co = cpL(co, 88, st.tapa); gy = 34 * st.tapa }
      r0['arm_' + w[0]] = [h * K, gy * K, ab * K, 0, 0, 0]; r0['fore_' + w[0]] = [co * K, 0, 0, 0, 0, 0]
    })
    return { p: [b.x, suelo, b.z], giro: giro, pose: r0, fase: f, vel: st.v, pisa: [l.apoya ? l.n : -1, r.apoya ? r.n : -1], fin: st.f >= N - 1 - C.APOYO && st.espera == null }
  }
  var base = JSON.stringify(st)
  return {
    huellas: F, pasos: N,
    mira: function (q) { miras.push({ t: q.t === undefined ? st.t : q.t, p: q.p, dur: q.dur || 1.6, fuerza: q.fuerza, tapa: q.tapa }); if (miras.length > 8) miras.shift() },
    en: function (t) {
      if (t < st.t - 0.0001) { st = JSON.parse(base); ev.forEach(function (e) { e.fecho = false }) }
      if (t - st.t > 30) t = st.t + 30
      while (st.t < t - 1e-6) avanza(Math.min(1 / 60, t - st.t))
      return pose()
    }
  }
}
