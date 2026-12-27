#version 150
// Imprenta en la gráfica: tres hojas a tintas planas y trama, dibujadas desde los datos del mundo. Se multiplica sobre el papel, como la tinta.
uniform sampler2D Sampler0;   // la hoja: papel, márgenes, tapa y desgaste, con la ventana del mapa en blanco
uniform sampler2D Sampler1;   // el mundo: agua, bosque, ciudad, altura
uniform sampler2D Sampler2;   // distancia en bloques x4 a la ruta 9, a caminos estatales, a caminos de tierra; alfa: edificio de verdad
uniform sampler2D Sampler3;   // dibujitos: pinos, árboles, casas, lomas (alfa = tinta)
uniform sampler2D Sampler4;   // trazos sobre el papel, distancia en bloques x4: cordón, evacuación, repaso azul de Odell
uniform sampler2D Sampler5;   // lo impreso en los márgenes, en el idioma de la persona
uniform sampler2D Sampler6;   // mugre: sangre, desde qué nivel, tierra (scripts/mugre.py)
in vec2 uv; in vec4 col;      // col: r = hoja + 3 x tierra + 15 x sangre + 75 x seca (0 a 2) · g = luz del pliegue, 7 bits, y bit alto: mojada · b = medio byte de abajo: hacia dónde queda The Ridge; bit alto: Odell ya repasó la ruta · a = opacidad
out vec4 fragColor;
const vec2 HOJA = vec2(1840.0, 1070.0), MUNDO = vec2(9600.0, 6400.0);

float azar(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float ruido(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(azar(i), azar(i + vec2(1, 0)), f.x), mix(azar(i + vec2(0, 1)), azar(i + vec2(1, 1)), f.x), f.y); }
// lectura suave: de una grilla gruesa salen curvas y no rombos
vec4 suave(sampler2D s, vec2 q) {
  vec2 t = vec2(textureSize(s, 0)), p = q * t - 0.5, f = fract(p); p -= f;
  vec2 a = (1.0 - f) * (1.0 - f) * (1.0 - f) / 6.0, d = f * f * f / 6.0, b = 2.0 / 3.0 - 0.5 * f * f * (2.0 - f), c = 1.0 - a - b - d, g0 = a + b, g1 = c + d, h0 = p - 0.5 + b / g0, h1 = p + 1.5 + d / g1;
  return g0.y * (g0.x * texture(s, (vec2(h0.x, h0.y)) / t) + g1.x * texture(s, (vec2(h1.x, h0.y)) / t)) + g1.y * (g0.x * texture(s, (vec2(h0.x, h1.y)) / t) + g1.x * texture(s, (vec2(h1.x, h1.y)) / t));
}
float aa;                     // cuántos píxeles de hoja mide un píxel de pantalla
float trama(vec2 P, float g, float v) { float c = cos(g), s = sin(g); vec2 q = vec2(P.x * c + P.y * s, -P.x * s + P.y * c) * 6.2832 / 4.6; float o = (cos(q.x) * cos(q.y) + 1.0) * 0.5, d = 0.5 * clamp(aa * 1.6, 0.18, 1.0); return aa > 1.5 ? v : smoothstep(-d, d, v - (1.0 - o) * 0.96); }
float raya(float d, float m) { return 1.0 - smoothstep(m - aa * 0.6, m + aa * 0.6, d); }
// punteado que sigue al camino: la dirección sale del propio campo de distancia
float puntos(float d, vec2 P, float largo, float lleno) { vec2 g = vec2(dFdx(d), dFdy(d)); g = length(g) < 1e-5 ? vec2(0, 1) : normalize(g); vec2 t = abs(g.x) > abs(g.y) ? vec2(0, 1) : vec2(1, 0); return step(fract(dot(P, t) / largo), lleno); }
void tinta(inout vec3 c, vec3 t, float k) { c *= mix(vec3(1.0), t, k); }
vec3 rgb(float r, float g, float b) { return vec3(r, g, b) / 255.0; }

void main() {
  vec4 h = texture(Sampler0, uv); vec2 P = uv * HOJA; aa = max(fwidth(P.x), 0.02);
  vec4 le = texture(Sampler5, uv); h.rgb = mix(h.rgb, le.rgb, le.a);
  if (h.a < 0.01) discard;
  float cb = floor(col.b * 255.0 + 0.5), rumbo = mod(cb, 128.0) / 127.0; bool azul = cb > 127.5;
  int cr = int(col.r * 255.0 + 0.5), e = cr % 3, tie = cr / 3 % 5, san = cr / 15 % 5, sec = cr / 75; float cg = floor(col.g * 255.0 + 0.5), luz = mod(cg, 128.0) / 127.0; bool moja = cg > 127.5; vec4 V = e == 0 ? vec4(0, 0, 1420, 1070) : e == 1 ? vec4(38, 86, 1456, 1032) : vec4(44, 56, 1466, 1004);
  float k = e == 0 ? 0.1690 : e == 1 ? 0.1478 : 0.1482; vec2 ce = (V.xy + V.zw) * 0.5; vec3 m = vec3(1.0);
  if (P.x > V.x && P.x < V.z && P.y > V.y && P.y < V.w) {
    vec2 w = (P - ce) / k, q = w / MUNDO + 0.5; vec4 d = suave(Sampler1, q), D = suave(Sampler2, q) * 63.75, D2 = suave(Sampler1, q + vec2(1.1, -0.8) / k / MUNDO); vec3 r = D.rgb * k; float gr = 0.86 + 0.16 * ruido(P * 0.7);
    float ed = texture(Sampler2, q).a, fd = max(fwidth(d.r), 1e-4), costa = abs(d.r - 0.5) / max(length(vec2(dFdx(d.r), dFdy(d.r))), 1e-4) * aa, agua = smoothstep(0.5 - fd, 0.5 + fd, D2.r), tierra = 1.0 - step(0.5, d.r), alt = d.a * 255.0;
    float fuera = max(max(abs(w.x) - 4800.0, abs(w.y) - 3200.0), 0.0);
    if (e == 2) {                                                                    // hoja del ejército: curvas de nivel, monte, poblado y edificios de verdad
      vec3 K = rgb(44, 44, 46), M = rgb(166, 102, 58), A = rgb(72, 138, 172), R = rgb(190, 84, 62); float po = smoothstep(0.29, 0.31, D2.b) * (1.0 - agua), bo = smoothstep(0.48, 0.52, D2.g) * (1.0 - agua) * (1.0 - po);
      tinta(m, rgb(188, 211, 164), bo * gr); tinta(m, rgb(222, 196, 182), po * gr); tinta(m, rgb(196, 222, 226), agua * gr);
      float g = length(vec2(dFdx(alt), dFdy(alt))) / aa, f5 = abs(fract(alt / 5.0) - 0.5), f25 = abs(fract(alt / 25.0) - 0.5), c5 = (0.5 - f5) * 5.0 / max(g, 0.02), c25 = (0.5 - f25) * 25.0 / max(g, 0.004), hay = tierra * step(66.0, alt) * step(0.012, g);
      tinta(m, M, max(raya(c5, 0.42) * 0.85, raya(c25, 0.95)) * hay * gr); tinta(m, A, raya(costa, 0.8) * gr);
      tinta(m, A, (1.0 - tierra) * step(fract(P.y / 6.0), 0.15) * step(fract((P.x + floor(P.y / 6.0) * 31.0) / 52.0), 0.6) * 0.45);
      tinta(m, K, ed * tierra * 0.92);
      if (r.b < 3.0 || r.g < 3.0 || r.r < 5.0) {
        m = mix(m, K * gr, raya(r.b, 1.6) * puntos(r.b, P, 7.0, 0.62)); m = mix(m, K * gr, raya(r.g, 2.3)); m = mix(m, vec3(1.0), raya(r.g, 1.25)); m = mix(m, R, raya(r.g, 1.25) * puntos(r.g, P, 9.0, 0.55));
        m = mix(m, K * gr, raya(r.r, 3.7)); m = mix(m, vec3(0.99, 0.97, 0.93), raya(r.r, 2.7)); m = mix(m, R * gr, raya(r.r, 2.3)); }
      vec3 T3 = suave(Sampler4, q).rgb * 63.75 * k, PU = rgb(122, 58, 140); if (T3.r < 8.0) { tinta(m, PU, raya(T3.r, 1.7) * gr); tinta(m, PU, raya(T3.r, 5.4) * puntos(T3.r, P, 14.0, 0.17) * gr); }
      if (T3.g < 4.0) { m = mix(m, PU * gr, raya(T3.g, 3.0)); m = mix(m, vec3(0.99, 0.97, 0.93), raya(T3.g, 1.5)); }
      vec2 gq = abs(fract(w / 800.0 + 0.5) - 0.5) * 800.0 * k; tinta(m, K, raya(min(gq.x, gq.y), 0.45) * 0.75);
    } else if (e == 1) {                                                             // mapa de ruta: regiones al pastel, pueblos en amarillo
      vec3 K = rgb(46, 44, 50), R = rgb(204, 54, 44), A = rgb(58, 118, 172), Y = rgb(250, 206, 84); vec2 z = w + 230.0 * vec2(sin(w.y / 610.0), sin(w.x / 690.0)); float an = atan(z.y, z.x) - rumbo * 6.2832, s4 = fract((an - 0.7854) / 6.2832) * 4.0; int s = int(s4);
      if (s == 0) tinta(m, R, trama(P, 0.785, 0.13)); if (s == 1) tinta(m, A, trama(P, 0.26, 0.12)); if (s == 2) tinta(m, Y, trama(P, 0.0, 0.30)); if (s == 3) { tinta(m, Y, trama(P, 0.0, 0.16)); tinta(m, A, trama(P, 0.26, 0.10)); }
      float li = abs(fract(s4 + 0.5) - 0.5) * 1.5708 * length(z) * k; tinta(m, K, raya(li, 0.6) * step(fract((P.x + P.y * 1.3) / 15.0), 0.6) * 0.8);
      float po = smoothstep(0.41, 0.43, D2.b), bp = abs(d.b - 0.42) / max(length(vec2(dFdx(d.b), dFdy(d.b))), 1e-4) * aa; m = mix(m, vec3(1.0), po); tinta(m, Y, po * trama(P, 0.0, 0.88) * gr); tinta(m, K, raya(bp, 0.55) * 0.5);
      m = mix(m, vec3(1.0), smoothstep(0.5 - fd, 0.5 + fd, d.r)); tinta(m, rgb(176, 208, 220), agua * gr); tinta(m, A, raya(costa, 0.85));
      m = mix(m, K * gr, raya(r.b, 1.5)); m = mix(m, K * gr, raya(r.g, 2.5)); m = mix(m, R, raya(r.g, 1.35)); m = mix(m, K * gr, raya(r.r, 4.1)); m = mix(m, vec3(1.0), raya(r.r, 3.1)); m = mix(m, R * gr, raya(r.r, 2.6));
      if (azul) { float lz = suave(Sampler4, q).b * 63.75 * k; tinta(m, rgb(34, 78, 190), raya(lz, 1.5) * (0.62 + 0.38 * ruido(P * 1.9))); }
    } else {                                                                         // folleto: cuatro tintas de feria, pero cada pino y cada casa están donde el mundo los tiene
      vec3 K = rgb(52, 44, 42), R = rgb(216, 74, 46), A = rgb(52, 148, 160), Y = rgb(243, 188, 62); float o = P.y + 26.0 * sin(P.x / 118.0 + floor(P.y / 118.0) * 2.1) + 11.0 * sin(P.x / 41.0), b = fract(o / 118.0), i = mod(floor(o / 118.0), 2.0);
      tinta(m, Y, trama(P, 0.0, b < 0.52 ? (i > 0.5 ? 0.34 : 0.20) : 0.0)); m = mix(m, vec3(1.0), smoothstep(0.5 - fd, 0.5 + fd, d.r)); tinta(m, A, trama(P, 0.785, 0.64) * agua * gr); tinta(m, A, raya(costa, 1.5) * gr);
      for (int fila = -1; fila <= 1; fila++) {                                       // de atrás para adelante, para que se tapen bien
        vec2 T = vec2(23.0, 21.0), c = floor(P / T) + vec2(0, fila); for (int l = 0; l <= 1; l++) {
          vec2 C = c + vec2(l == 0 ? 0.0 : (fract(P.x / T.x) > 0.5 ? 1.0 : -1.0), 0); float a1 = azar(C + 3.7), a2 = azar(C + 9.1), a3 = azar(C + 17.3); vec2 pc = (C + vec2(0.5 + (a1 - 0.5) * 0.6, 0.6 + (a2 - 0.5) * 0.5)) * T, qc = (pc - ce) / k / MUNDO + 0.5; vec4 dc = texture(Sampler1, qc), Dc = texture(Sampler2, qc);
          if (dc.r > 0.22 || min(Dc.r, min(Dc.g, Dc.b)) * 63.75 * k < 9.0) continue;
          if (dc.b > 0.3 || dc.g < 0.5 || a3 > 0.86) continue; float t = a1 < 0.8 ? floor(a2 * 1.99) : 2.0 + floor(a2 * 1.99);   // árboles solo donde el mundo tiene monte; casas y lomas las pone la pantalla, una por una
          vec2 z = (P - pc) / vec2(24.0, 28.0) + vec2(0.5, 0.82); if (z.x < 0.0 || z.x > 1.0 || z.y < 0.0 || z.y > 1.0) continue;
          vec4 sp = texture(Sampler3, vec2((t + 0.02 + z.x * 0.96) / 10.0, z.y)); m = mix(m, sp.rgb, sp.a); } }
      m = mix(m, K * gr, raya(r.b, 2.0) * puntos(r.b, P, 8.0, 0.6)); m = mix(m, K * gr, raya(r.g, 3.0)); m = mix(m, Y, raya(r.g, 1.8));
      m = mix(m, K * gr, raya(r.r, 6.6)); m = mix(m, vec3(1.0), raya(r.r, 5.4)); m = mix(m, R * gr, raya(r.r, 5.0)); m = mix(m, vec3(1.0), raya(r.r, 0.9) * puntos(r.r, P, 13.0, 0.5));
    }
    if (fuera > 0.0 || (e == 0 && P.x < 462.0 && P.y > 1008.0) || (e == 2 && P.x > 1196.0 && P.y > 1012.0)) m = vec3(1.0);
  }
  vec3 c = h.rgb * m;
  if (tie + san > 0) {                                                               // la mugre se multiplica, como la tinta: tiñe el papel y lo impreso se sigue leyendo. Solo en el canto llega a tapar
    vec2 z = e == 1 ? vec2(1.0 - uv.x, uv.y) : e == 2 ? vec2(uv.x, 1.0 - uv.y) : uv; vec3 M = texture(Sampler6, z).rgb; vec2 b = min(P, HOJA - P); float n = ruido(P * 0.55), canto = 1.0 - smoothstep(8.0, 34.0, min(b.x, b.y) + 10.0 * n), t = float(tie) / 4.0;
    c *= mix(vec3(1.0), mix(rgb(202, 180, 146), rgb(104, 82, 58), canto), clamp(M.b * (0.35 + 1.75 * t) * (0.8 + 0.4 * n) - 0.16 * (1.0 - t), 0.0, 1.0) * step(0.5, float(tie)));
    float ori = max(fwidth(M.r), 0.10), s = step(M.g * 5.0, float(san) + 0.1) * smoothstep(0.10, 0.10 + ori, M.r + (n - 0.5) * 0.12), aro = s * (1.0 - smoothstep(0.22, 0.52, M.r));
    vec3 cs = sec == 0 ? rgb(226, 124, 106) : sec == 1 ? rgb(206, 132, 108) : rgb(190, 146, 118), cc = sec == 0 ? rgb(142, 26, 18) : sec == 1 ? rgb(92, 22, 14) : rgb(66, 26, 16);
    c *= mix(vec3(1.0), mix(cs, cc, canto * 0.85), s * (0.55 + 0.45 * M.r)); c *= mix(vec3(1.0), vec3(0.80, 0.74, 0.72), aro * (sec == 0 ? 0.35 : 0.9));
  }
  if (moja) c *= mix(vec3(1.0), vec3(0.80, 0.84, 0.88), smoothstep(0.35, 0.75, ruido(P / 130.0) * 0.7 + ruido(P / 31.0) * 0.3));   // recién lavada: el papel húmedo oscurece a manchas
  fragColor = vec4(c * luz, h.a * col.a);
}
