#version 150
// Sampler1, luz pré-calculada: R tubos do teto, G luz de leitura da fila 8, B poste que passa pela direita, A preenchimento (raiz quadrada).
uniform sampler2D Sampler0;
uniform sampler2D Sampler1;
uniform vec4 Modo;    // x: 0 cenário, 1 pessoa, 2 noite lá fora, 4 vidro embaçado, 6 sombra no chão, 5 pessoa de dia ao ar livre (z a escurece e Paso é uma lâmpada próxima); y: tempo; z: luz de leitura (piscar); w: força dos tubos
uniform vec4 Camara;  // xyz posição, w exposição
uniform vec4 Paso;    // poste: xyz posição, w força
uniform vec4 Foco;    // luz suave sobre quem se olha: xyz posição, w força
uniform vec4 Vida;    // x: chuva; y: qualidade (1 máxima, 0 leve); z: hora da viagem; w: buraco
uniform vec4 Auto;    // um veículo da outra pista: tipo, onde está, pista, tempo do pisca
uniform vec4 Fuera;   // placa (qual e onde), a guarita (onde) e o cervo (onde). 999 = não está
uniform sampler2D Sampler2;
in vec3 wp;
in float tinte;
in vec3 capa;
in vec2 uv;
in vec2 luz;
out vec4 fragColor;       // a transparência guarda a distância até a câmera (10 m = 1), para o foco
const vec3 TUBO = vec3(1.00, 0.80, 0.50), LECTURA = vec3(1.0, 0.86, 0.62), FAROL = vec3(1.0, 0.56, 0.22), RELLENO = vec3(0.105, 0.120, 0.150);
const vec3 LEC = vec3(0.90, 1.70, 2.24);
vec3 aces(vec3 x) { return clamp((x * (2.51 * x + 0.03)) / (x * (2.43 * x + 0.59) + 0.14), 0.0, 1.0); }
// a curva sozinha esmaga os escuros: a roupa ficava preta e a pele, manchada. Abre as sombras e baixa um pouco a cor
vec3 tono(vec3 x) { vec3 c = pow(aces(x), vec3(0.72)); return mix(vec3(dot(c, vec3(0.3, 0.59, 0.11))), c, 0.86); }
float azar(float p) { return fract(sin(p * 127.1) * 43758.5453); }
float azar2(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float ruido(vec2 x) { vec2 i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f); return mix(mix(azar2(i), azar2(i + vec2(1, 0)), f.x), mix(azar2(i + vec2(0, 1)), azar2(i + vec2(1, 1)), f.x), f.y); }
// ---------- o que acontece lá fora ----------
// caja: corte de um raio com uma caixa. Devolve a distância (ou 999) e a face
float caja(vec3 o, vec3 r, vec3 c, vec3 h, out vec3 n) {
    vec3 i = 1.0 / r, a = (c - o) * i, k = abs(i) * h, t0 = a - k, t1 = a + k; float e = max(max(t0.x, t0.y), t0.z), s = min(min(t1.x, t1.y), t1.z);
    n = -sign(r) * step(t0.yzx, t0.xyz) * step(t0.zxy, t0.xyz);
    return e > s || s < 0.0 || e < 0.0 ? 999.0 : e;
}
// uma caixa com sua cor; m.w diz quanto brilha sozinha
void pone(vec3 o, vec3 r, vec3 c, vec3 h, vec4 m, inout float t, inout vec3 col, inout vec3 nor, inout float bri) { vec3 n; float d = caja(o, r, c, h, n); if (d < t) { t = d; col = m.rgb; nor = n; bri = m.w; } }
// a mesma caixa, girada ao redor de um ponto: ang levanta para a frente (-Z) o que está embaixo
void gira(vec3 o, vec3 r, vec3 piv, float ang, vec3 c, vec3 h, vec4 m, inout float t, inout vec3 col, inout vec3 nor, inout float bri) {
    float s = -sin(ang), k = cos(ang); vec3 n, a = o - piv; a.yz = vec2(a.y * k - a.z * s, a.y * s + a.z * k); vec3 b = r; b.yz = vec2(r.y * k - r.z * s, r.y * s + r.z * k); if (abs(b.x) < 1e-5) b.x = 1e-5;
    float d = caja(a, b, c, h, n); if (d < t) { t = d; col = m.rgb; bri = m.w; nor = vec3(n.x, n.y * k + n.z * s, -n.y * s + n.z * k); }
}
// uma pata de dois trechos desde o quadril; não devolve nada, só a desenha
void pata(vec3 o, vec3 r, vec3 cad, float a, float dobla, float l1, float l2, vec2 g1, vec2 g2, vec4 m, vec4 m2, inout float t, inout vec3 col, inout vec3 nor, inout float bri) {
    gira(o, r, cad, a, vec3(0.0, -l1 * 0.5, 0.0), vec3(g1.x, l1 * 0.5 + 0.02, g1.y), m, t, col, nor, bri);
    vec3 ro = cad + vec3(0.0, -cos(a), -sin(a)) * l1; gira(o, r, ro, a + dobla, vec3(0.0, -l2 * 0.5, 0.0), vec3(g2.x, l2 * 0.5, g2.y), m2, t, col, nor, bri);
}
// Auto.x: 1 carro, 2 ambulância, 3 caminhonete com um colchão no teto, 4 caminhão baú; Auto.y: onde está; Auto.z: sua pista; Auto.w: tempo do pisca
void auto_(vec3 o, vec3 r, inout float t, inout vec3 col, inout vec3 nor, inout float bri) {
    if (Auto.x < 0.5 || Auto.y > 400.0) return;
    vec3 p = vec3(Auto.z, -0.95, Auto.y); int q = int(Auto.x + 0.5); float L = q == 4 ? 3.4 : q == 2 ? 2.7 : 2.2; vec3 n;
    if (caja(o, r, p + vec3(0.0, 1.4, 0.0), vec3(1.4, 1.6, L + 0.3), n) > 900.0 && length(vec2(p.x - o.x, p.z - o.z)) > 4.0) return;
    vec3 pin = q == 1 ? vec3(0.10, 0.022, 0.020) : q == 2 ? vec3(0.42, 0.42, 0.40) : q == 3 ? vec3(0.035, 0.065, 0.070) : vec3(0.16, 0.15, 0.13);
    pone(o, r, p + vec3(0.0, 0.62, 0.0), vec3(0.88, 0.30, L), vec4(pin, 0.0), t, col, nor, bri);
    if (q == 2 || q == 4) { pone(o, r, p + vec3(0.0, q == 4 ? 1.75 : 1.50, -0.75), vec3(0.94, q == 4 ? 1.05 : 0.75, L - 0.95), vec4(pin * 1.05, 0.0), t, col, nor, bri); pone(o, r, p + vec3(0.0, 1.20, L - 0.95), vec3(0.84, 0.40, 0.62), vec4(0.012, 0.016, 0.020, 0.0), t, col, nor, bri); }
    else { pone(o, r, p + vec3(0.0, 1.18, -0.2), vec3(0.76, 0.28, q == 3 ? 0.7 : 1.15), vec4(0.012, 0.016, 0.020, 0.0), t, col, nor, bri); pone(o, r, p + vec3(0.0, 1.49, -0.2), vec3(0.74, 0.04, q == 3 ? 0.68 : 1.1), vec4(pin, 0.0), t, col, nor, bri); }
    if (q == 2) { pone(o, r, p + vec3(0.0, 1.35, -0.75), vec3(0.955, 0.09, L - 0.95), vec4(0.45, 0.03, 0.02, 0.0), t, col, nor, bri);       // a faixa, e as duas luzes que alternam
        float k = step(0.5, fract(Auto.w * 1.6)); pone(o, r, p + vec3(-0.42, 2.36, 1.0), vec3(0.32, 0.10, 0.16), vec4(vec3(3.2, 0.10, 0.06) * (0.12 + k), 1.0), t, col, nor, bri); pone(o, r, p + vec3(0.42, 2.36, 1.0), vec3(0.32, 0.10, 0.16), vec4(vec3(0.10, 0.25, 3.4) * (1.12 - k), 1.0), t, col, nor, bri); }
    if (q == 3) { pone(o, r, p + vec3(0.0, 1.64, -0.25), vec3(0.70, 0.11, 0.95), vec4(0.30, 0.28, 0.24, 0.0), t, col, nor, bri); pone(o, r, p + vec3(0.25, 1.12, -1.45), vec3(0.45, 0.22, 0.5), vec4(0.10, 0.07, 0.04, 0.0), t, col, nor, bri); }
    for (int k = -1; k < 2; k += 2) {
        pone(o, r, p + vec3(0.62 * float(k), 0.66, L), vec3(0.16, 0.10, 0.04), vec4(5.0, 4.4, 3.2, 1.0), t, col, nor, bri); pone(o, r, p + vec3(0.68 * float(k), 0.72, -L), vec3(0.13, 0.09, 0.04), vec4(1.7, 0.05, 0.03, 1.0), t, col, nor, bri);
        pone(o, r, p + vec3(0.80 * float(k), 0.30, L * 0.62), vec3(0.11, 0.30, 0.32), vec4(0.010, 0.010, 0.011, 0.0), t, col, nor, bri); pone(o, r, p + vec3(0.80 * float(k), 0.30, -L * 0.62), vec3(0.11, 0.30, 0.32), vec4(0.010, 0.010, 0.011, 0.0), t, col, nor, bri);
    }
}
// uma entrada com cancela e guarita, sem nenhuma placa. Dentro alguém anda e acena com a lanterna
void garita(vec3 o, vec3 r, inout float t, inout vec3 col, inout vec3 nor, inout float bri) {
    if (Fuera.z > 400.0) return; vec3 p = vec3(8.6, -0.95, Fuera.z); float w = Vida.z; vec3 oliva = vec3(0.045, 0.052, 0.028);
    pone(o, r, p + vec3(0.6, 1.15, 0.0), vec3(1.0, 1.15, 1.1), vec4(0.10, 0.095, 0.075, 0.0), t, col, nor, bri); pone(o, r, p + vec3(0.6, 2.42, 0.0), vec3(1.25, 0.10, 1.35), vec4(0.05, 0.05, 0.045, 0.0), t, col, nor, bri);
    pone(o, r, p + vec3(-0.41, 1.45, 0.0), vec3(0.03, 0.42, 0.72), vec4(0.80, 0.56, 0.26, 1.0), t, col, nor, bri);
    for (int k = 0; k < 7; k++) pone(o, r, p + vec3(-1.6, 1.02, 1.9 + 0.8 * float(k)), vec3(0.06, 0.07, 0.40), k % 2 == 0 ? vec4(0.42, 0.40, 0.36, 0.0) : vec4(0.42, 0.030, 0.022, 0.0), t, col, nor, bri);
    pone(o, r, p + vec3(-1.6, 0.55, 1.5), vec3(0.12, 0.55, 0.12), vec4(0.10, 0.10, 0.09, 0.0), t, col, nor, bri);
    vec3 j = p + vec3(2.6, 0.0, 5.2); pone(o, r, j + vec3(0.0, 0.72, 0.0), vec3(0.85, 0.32, 1.75), vec4(oliva, 0.0), t, col, nor, bri); pone(o, r, j + vec3(0.0, 1.35, -0.45), vec3(0.80, 0.34, 0.95), vec4(oliva * 0.8, 0.0), t, col, nor, bri);
    // o poste da entrada, num cano à beira da estrada: ilumina o rosto de quem anda
    pone(o, r, vec3(5.5, 0.65, p.z - 1.9), vec3(0.05, 1.60, 0.05), vec4(0.06, 0.06, 0.055, 0.0), t, col, nor, bri); pone(o, r, vec3(5.62, 2.28, p.z - 1.9), vec3(0.22, 0.05, 0.12), vec4(2.4, 1.9, 1.1, 1.0), t, col, nor, bri);
    // vai e vem a um metro e meio da guarita, 1,80 de altura, e olha o ônibus passar
    float a = w * 0.62, z = 1.7 * sin(a), va = cos(a) > 0.0 ? 1.0 : -1.0, an = 0.62 * sin(z * 4.2) * smoothstep(0.0, 0.5, abs(cos(a))); vec3 s = vec3(6.3, -0.95, p.z + 0.2 + z), n; vec4 ropa = vec4(oliva * 1.5, 0.0), pan = vec4(oliva * 1.0, 0.0), piel = vec4(0.42, 0.24, 0.15, 0.0), negro = vec4(0.012, 0.011, 0.010, 0.0), bota = vec4(0.055, 0.038, 0.024, 0.0);
    if (caja(o, r, s + vec3(0.0, 1.0, 0.0), vec3(0.6, 1.2, 0.9), n) > 900.0 && length(o.xz - s.xz) > 1.2) return;
    pata(o, r, s + vec3(-0.115, 0.68, 0.0), an, 0.0, 0.52, 0.16, vec2(0.11, 0.11), vec2(0.115, 0.13), pan, bota, t, col, nor, bri); pata(o, r, s + vec3(0.115, 0.68, 0.0), -an, 0.0, 0.52, 0.16, vec2(0.11, 0.11), vec2(0.115, 0.13), pan, bota, t, col, nor, bri);
    pone(o, r, s + vec3(0.0, 1.02, 0.0), vec3(0.225, 0.34, 0.113), ropa, t, col, nor, bri); pone(o, r, s + vec3(0.0, 0.72, 0.0), vec3(0.23, 0.035, 0.118), negro, t, col, nor, bri);
    vec3 c = s + vec3(0.0, 1.58, 0.0); pone(o, r, c, vec3(0.215, 0.215, 0.215), piel, t, col, nor, bri); pone(o, r, c + vec3(0.0, 0.17, 0.0), vec3(0.235, 0.075, 0.235), vec4(oliva * 1.9, 0.0), t, col, nor, bri); pone(o, r, c + vec3(-0.29, 0.11, 0.0), vec3(0.075, 0.014, 0.20), vec4(oliva * 1.9, 0.0), t, col, nor, bri);
    for (int k = -1; k < 2; k += 2) { float e = float(k); pone(o, r, c + vec3(-0.217, 0.015, 0.105 * e), vec3(0.004, 0.028, 0.055), vec4(0.62, 0.60, 0.56, 0.0), t, col, nor, bri); pone(o, r, c + vec3(-0.220, 0.015, 0.078 * e), vec3(0.004, 0.028, 0.028), negro, t, col, nor, bri); pone(o, r, c + vec3(-0.220, 0.063, 0.105 * e), vec3(0.004, 0.014, 0.060), vec4(0.05, 0.03, 0.02, 0.0), t, col, nor, bri); }
    pone(o, r, c + vec3(-0.235, -0.045, 0.0), vec3(0.030, 0.040, 0.027), piel, t, col, nor, bri); pone(o, r, c + vec3(-0.217, -0.130, 0.0), vec3(0.004, 0.014, 0.075), vec4(0.13, 0.055, 0.04, 0.0), t, col, nor, bri);
    float b = sin(w * 4.0) * 0.30; pata(o, r, s + vec3(0.335, 1.34, 0.0), -an * 0.8, 0.0, 0.46, 0.18, vec2(0.10, 0.10), vec2(0.095, 0.095), ropa, piel, t, col, nor, bri);
    vec3 h = s + vec3(-0.335, 1.32, 0.0); float g = va * (1.75 + b); pata(o, r, h, g, 0.0, 0.46, 0.16, vec2(0.10, 0.10), vec2(0.095, 0.095), ropa, piel, t, col, nor, bri); h += vec3(0.0, -cos(g), -sin(g)) * 0.68; pone(o, r, h, vec3(0.05, 0.05, 0.05), vec4(3.0, 2.7, 2.0, 1.0), t, col, nor, bri);
}
// um cervo de cauda branca corre ao lado da estrada: 0,95 m na cernelha, 1,7 de comprimento. Estica e se junta em cada salto
void ciervo(vec3 o, vec3 r, inout float t, inout vec3 col, inout vec3 nor, inout float bri) {
    if (Fuera.w > 400.0) return; float w = Vida.z * 13.0, f = sin(w), sal = max(0.0, sin(w + 0.9)); vec3 n, p = vec3(6.9 + 0.4 * sin(Vida.z * 0.6), -0.95 + 0.20 * sal, Fuera.w);
    if (caja(o, r, p + vec3(0.0, 1.0, -0.1), vec3(0.6, 1.2, 1.7), n) > 900.0) return;
    vec4 m = vec4(0.150, 0.088, 0.046, 0.0), m2 = vec4(0.105, 0.062, 0.034, 0.0), cl = vec4(0.42, 0.39, 0.33, 0.0), as = vec4(0.30, 0.25, 0.18, 0.0), ne = vec4(0.012, 0.010, 0.010, 0.0); float cab = -0.05 * f;
    pone(o, r, p + vec3(0.0, 0.83, -0.02), vec3(0.110, 0.130, 0.40 + 0.03 * f), m, t, col, nor, bri); pone(o, r, p + vec3(0.0, 0.78, -0.33 - 0.03 * f), vec3(0.125, 0.190, 0.17), m, t, col, nor, bri); pone(o, r, p + vec3(0.0, 0.84, 0.34 + 0.03 * f), vec3(0.125, 0.140, 0.17), m, t, col, nor, bri);
    pone(o, r, p + vec3(0.0, 0.695, 0.02), vec3(0.085, 0.012, 0.28), cl, t, col, nor, bri);
    // pescoço inclinado para a frente, cabeça curta e focinho fino
    vec3 cu = p + vec3(0.0, 0.88, -0.42); gira(o, r, cu, 0.0, vec3(0.0), vec3(0.085, 0.11, 0.09), m, t, col, nor, bri); gira(o, r, cu, 2.22, vec3(0.0, -0.24, 0.0), vec3(0.060, 0.25, 0.080), m, t, col, nor, bri); gira(o, r, cu, 2.22, vec3(0.0, -0.34, 0.072), vec3(0.045, 0.10, 0.014), cl, t, col, nor, bri); gira(o, r, cu, 2.22, vec3(0.0, -0.10, 0.0), vec3(0.080, 0.13, 0.11), m, t, col, nor, bri);
    vec3 c = cu + vec3(0.0, 0.345 + cab, -0.46); gira(o, r, c, -0.20, vec3(0.0, 0.0, 0.02), vec3(0.068, 0.070, 0.105), m, t, col, nor, bri); gira(o, r, c, -0.20, vec3(0.0, -0.018, -0.145), vec3(0.036, 0.045, 0.07), m2, t, col, nor, bri); gira(o, r, c, -0.20, vec3(0.0, -0.006, -0.222), vec3(0.037, 0.022, 0.012), ne, t, col, nor, bri); gira(o, r, c, -0.20, vec3(0.0, -0.062, -0.11), vec3(0.030, 0.010, 0.09), cl, t, col, nor, bri);
    gira(o, r, p + vec3(0.0, 0.93, 0.48), 0.5 + 0.2 * f, vec3(0.0, 0.10, 0.0), vec3(0.045, 0.11, 0.022), cl, t, col, nor, bri);
    for (int k = -1; k < 2; k += 2) { float s = float(k), q = 0.35 * s;
        gira(o, r, c, -0.20, vec3(0.072 * s, 0.018, -0.035), vec3(0.006, 0.015, 0.018), vec4(1.3, 1.2, 0.7, 1.0), t, col, nor, bri); gira(o, r, c, 0.35, vec3(0.115 * s, 0.075, 0.085), vec3(0.055, 0.022, 0.012), m2, t, col, nor, bri);
        // galhada: o ramo principal sobe para trás, se abre e volta para a frente; dele saem as pontas
        gira(o, r, c, 0.40, vec3(0.055 * s, 0.13, 0.05), vec3(0.013, 0.075, 0.013), as, t, col, nor, bri); gira(o, r, c, 0.40, vec3(0.105 * s, 0.205, 0.05), vec3(0.060, 0.013, 0.013), as, t, col, nor, bri); gira(o, r, c, -0.25, vec3(0.160 * s, 0.200, 0.164), vec3(0.013, 0.075, 0.013), as, t, col, nor, bri);
        gira(o, r, c, -0.18, vec3(0.160 * s, 0.290, 0.03), vec3(0.012, 0.012, 0.14), as, t, col, nor, bri); gira(o, r, c, -0.18, vec3(0.160 * s, 0.350, 0.10), vec3(0.010, 0.070, 0.010), as, t, col, nor, bri); gira(o, r, c, -0.18, vec3(0.160 * s, 0.340, 0.0), vec3(0.010, 0.060, 0.010), as, t, col, nor, bri); gira(o, r, c, -0.18, vec3(0.160 * s, 0.320, -0.09), vec3(0.010, 0.042, 0.010), as, t, col, nor, bri); gira(o, r, c, -0.64, vec3(0.055 * s, 0.071, 0.122), vec3(0.009, 0.050, 0.009), as, t, col, nor, bri);
        float d = 0.10 + 1.00 * sin(w + q), e = -0.05 - 0.95 * sin(w + q - 0.25);
        pata(o, r, p + vec3(0.085 * s, 0.70, -0.38), d, -1.25 * max(0.0, -sin(w + q + 0.5)), 0.40, 0.30, vec2(0.036, 0.052), vec2(0.021, 0.024), m, m2, t, col, nor, bri);
        // atrás, três trechos: coxa para a frente, perna para trás até o jarrete, e a canela
        float e1 = 0.35 + 0.75 * e, e2 = -0.70 + 0.50 * e, e3 = 0.05 + 0.90 * e - 0.60 * max(0.0, sin(w + q + 1.9)); vec3 h = p + vec3(0.085 * s, 0.77, 0.36);
        gira(o, r, h, e1, vec3(0.0, -0.10, 0.0), vec3(0.050, 0.15, 0.085), m, t, col, nor, bri); h += vec3(0.0, -cos(e1), -sin(e1)) * 0.24; pata(o, r, h, e2, e3 - e2, 0.24, 0.36, vec2(0.032, 0.046), vec2(0.021, 0.025), m, m2, t, col, nor, bri); }
}
// Fuera.x: qual placa de omnibus_carteles.png (4 linhas); Fuera.y: onde. À esquerda, para quem vem pela outra pista: nesta cena se olha para trás e assim se lê
void letrero(vec3 o, vec3 r, inout float t, inout vec3 col, inout vec3 nor, inout float bri) {
    if (Fuera.x < -0.5 || Fuera.y > 400.0) return; vec3 p = vec3(-7.3, 0.95, Fuera.y), n; vec3 h = vec3(1.9, 0.95, 0.05);
    for (int k = -1; k < 2; k += 2) pone(o, r, p + vec3(1.2 * float(k), -1.2, 0.0), vec3(0.06, 0.75, 0.06), vec4(0.10, 0.10, 0.095, 0.0), t, col, nor, bri);
    // virada para a estrada para que também se leia dos assentos
    float a = -0.50, s = sin(a), c = cos(a); vec3 o2 = o - p, r2 = r; o2 = vec3(o2.x * c - o2.z * s, o2.y, o2.x * s + o2.z * c); r2 = vec3(r.x * c - r.z * s, r.y, r.x * s + r.z * c); float d = caja(o2, r2, vec3(0.0), h, n);
    if (d < t) { t = d; nor = vec3(n.x * c + n.z * s, n.y, -n.x * s + n.z * c); vec3 q = o2 + r2 * d; vec2 u = vec2(0.5 - q.x / 3.8, 0.5 - q.y / 1.9); vec3 k = abs(n.z) > 0.5 && n.z < 0.0 ? texture(Sampler2, vec2(u.x, (u.y + Fuera.x) / 4.0)).rgb : vec3(0.35); col = pow(k, vec3(2.2)) * 0.9; bri = 0.55; }
}
vec3 luzAuto() { return Auto.x > 1.5 && Auto.x < 2.5 ? (fract(Auto.w * 1.6) > 0.5 ? vec3(3.4, 0.16, 0.10) : vec3(0.14, 0.30, 3.6)) : vec3(0.0); }
vec3 sucesos(vec3 o, vec3 r, vec3 fondo, float tf) {
    float t = tf, bri = 0.0; vec3 col = fondo, nor = vec3(0.0); auto_(o, r, t, col, nor, bri); garita(o, r, t, col, nor, bri); ciervo(o, r, t, col, nor, bri); letrero(o, r, t, col, nor, bri);
    if (t >= tf) return fondo;
    if (bri > 0.9) return col;
    vec3 p = o + r * t, l = vec3(0.50) + vec3(0.35) * max(nor.y, 0.0); l += vec3(1.0, 0.8, 0.5) * 1.6 * exp(-abs(abs(p.x) - 1.3) * 0.20) * exp(-abs(p.z) * 0.07);          // a luz que sai pelas janelas
    l += p.z < -4.0 ? vec3(5.0, 4.4, 3.4) * exp(-abs(p.x) * 0.20) * exp(p.z * 0.045) * max(nor.z, 0.15) : vec3(0.0);
    for (int k = -2; k < 3; k++) { vec3 a = vec3(Paso.xy, Paso.z + 78.0 * float(k)) - p; l += FAROL * 26.0 * max(dot(nor, normalize(a)), 0.05) / (4.0 + dot(a, a)); }
    if (Fuera.z < 400.0) { vec3 a = vec3(5.4, 2.1, Fuera.z - 1.6) - p; l += vec3(1.0, 0.78, 0.46) * 16.0 * max(dot(nor, normalize(a)), 0.1) / (1.0 + dot(a, a)); }
    float g = 0.82 + 0.36 * azar2(floor((abs(nor.x) > 0.5 ? p.zy : abs(nor.y) > 0.5 ? p.xz : p.xy) * 16.0 + 0.01));
    return mix(max(col * l * g, col * bri * 1.6), fondo, 1.0 - exp(-t * 0.010));
}
// brilho de uma luz no asfalto molhado: a mesma luz, espelhada embaixo da estrada e esticada
vec3 brilla(vec3 rd, vec3 a, vec3 col, float mancha) { a.y = -1.9 - a.y; a -= Camara.xyz; float b = dot(a, rd); if (b <= 0.0) return vec3(0.0); vec3 r = (a - rd * b) / (1.0 + b * 0.04); return col * exp(-dot(r.xz, r.xz) * 1.6) * exp(-abs(r.y) * 0.55) * mancha; }
// gotas que caem, em traços quadrados, em três distâncias; o vento da marcha as deita
vec3 llueve(vec3 rd) {
    float s = 0.0;
    for (int k = 0; k < 3; k++) { float q = (3.0 + 4.0 * float(k)) / max(length(rd.xz), 0.15), n = 26.0 - 6.0 * float(k); vec2 u = vec2(atan(rd.x, -rd.z) * n * 2.0, rd.y * q); u.x += u.y * (rd.x > 0.0 ? 1.0 : -1.0) * abs(rd.x) * 2.2; float c = floor(u.x), y = u.y * 0.8 + Vida.z * (7.0 + 3.0 * azar(c + float(k) * 31.0)) + azar(c * 1.7) * 9.0; if (abs(fract(u.x) - 0.5) < 0.10 && fract(y) < 0.30 && azar2(vec2(c, floor(y) + float(k) * 9.0)) < 0.55 * Vida.x) s += 0.5 - 0.12 * float(k); }
    return vec3(0.070, 0.080, 0.095) * s;
}
// a estrada de noite, feita de blocos: céu, morros, pinheiros, árvores ao lado, grama e os postes que passam. Tudo corre para trás com o tempo
vec3 noche(vec3 rd) {
    float av = Modo.y * 13.0;
    vec3 c = mix(vec3(0.056, 0.076, 0.120), vec3(0.014, 0.022, 0.050), pow(max(rd.y, 0.0), 0.5));
    float st = azar2(floor(rd.xy * 170.0) + floor(rd.zz * 170.0)); c += smoothstep(0.996, 1.0, st) * smoothstep(0.12, 0.4, rd.y) * 0.35;
    if (rd.y < 0.035 + 0.045 * floor(5.0 * ruido(vec2(floor(atan(rd.x, rd.z) * 70.0) * 0.23, 2.0))) / 5.0) c = vec3(0.020, 0.027, 0.041);
    float ax = max(abs(rd.x), 0.001), s = sign(rd.x);
    for (int k = 0; k < 3; k++) {
        float dx = k == 0 ? 70.0 : k == 1 ? 22.0 : 9.0, q = dx / ax, b = k == 0 ? 2.0 : k == 1 ? 1.0 : 0.5;
        if (q > 200.0) continue;
        float z = Camara.z + rd.z * q - av, y = Camara.y + rd.y * q, zb = (floor(z / b) + 0.5) * b, yb = (floor(y / b) + 0.5) * b, h = -9.0;
        if (k == 0) h = 7.0 + 9.0 * ruido(vec2(zb * 0.018, 3.0 + s));
        else if (k == 1) { float g = floor(zb / 5.0), p = abs(zb - (g + 0.5) * 5.0); h = 3.0 + 6.0 * azar(g + s * 3.0) - p * 1.6; }
        else { float g = floor(zb / 5.5), cz = (g + 0.3 + 0.4 * azar(g + s * 9.0)) * 5.5; if (azar(g * 3.1 + s) > 0.45 && ((abs(zb - cz) < 0.26 && yb < 3.0) || (yb > 2.4 && yb < 6.0 && abs(zb - cz) < (yb > 5.0 ? 0.9 : 1.6)))) h = 99.0; }
        if (yb < h) c = k == 0 ? vec3(0.024, 0.032, 0.048) : k == 1 ? vec3(0.010, 0.015, 0.020) : vec3(0.026, 0.025, 0.018);
        if (k == 0) { float g = floor(z / 46.0); vec2 p = abs(vec2(z - (g + 0.5) * 46.0, y - 1.6 - 3.0 * azar(g + 5.0))); if (azar(g + 40.0 * s) > 0.62) c += vec3(1.0, 0.62, 0.25) * (max(p.x, p.y) < 0.6 ? 0.9 : 0.10 * exp(-dot(p, p) * 0.25)); }
    }
    float tf = 400.0;
    if (rd.y < -0.01) {
        float q = (-0.95 - Camara.y) / rd.y; vec3 p = Camara.xyz + rd * q; float z = p.z - av; tf = q; vec2 u = floor(vec2(p.x, z) * 4.0);
        vec3 g = abs(p.x + 1.9) < 4.1 ? vec3(0.034, 0.034, 0.037) * (0.7 + 0.6 * azar2(u)) : vec3(0.034, 0.040, 0.020) * (0.5 + azar2(u));
        if (abs(abs(p.x + 1.9) - 3.7) < 0.07) g = vec3(0.30); if (abs(p.x + 1.9) < 0.07 && mod(z, 9.0) < 3.6) g = vec3(0.34, 0.26, 0.08);
        float faro = p.z < -5.6 ? 26.0 * exp(-pow((p.x - 0.1) / (1.2 + 0.20 * (-5.6 - p.z)), 2.0)) * exp(-(-5.6 - p.z) * 0.050) : 0.0;
        vec3 l = vec3(0.55) + vec3(1.0, 0.8, 0.5) * 0.9 * exp(-abs(abs(p.x) - 1.3) * 0.7) + faro + vec3(3.0, 0.12, 0.08) * exp(-abs(p.z - 7.0) * 0.05) * exp(-p.x * p.x * 0.25);
        for (int k = -2; k < 3; k++) { vec2 a = p.xz - vec2(Paso.x - 1.0, Paso.z + 78.0 * float(k)); l += FAROL * 9.0 / (1.0 + dot(a, a) * 0.12); }
        if (Auto.x > 0.5 && Auto.y < 400.0) { vec2 a = p.xz - vec2(Auto.z, Auto.y + 3.0); l += vec3(8.0, 7.0, 5.2) * exp(-a.x * a.x * 0.22) * exp(-max(a.y, 0.0) * 0.06) * step(0.0, a.y) + luzAuto() * 1.3 / (1.0 + dot(a, a) * 0.10); }
        c = mix(g * l * (1.0 - 0.45 * Vida.x), c, 1.0 - exp(-q * 0.010));
        if (Vida.x > 0.02 && abs(p.x + 1.9) < 4.1) {      // molhada: poças em quadros que devolvem cada luz
            float m = Vida.x * (0.35 + 0.65 * step(0.42, ruido(vec2(p.x, z) * 0.55))) * (0.75 + 0.5 * azar2(u));
            for (int k = -2; k < 3; k++) c += brilla(rd, vec3(Paso.xy, Paso.z + 78.0 * float(k)), FAROL * 0.55, m);
            if (Auto.x > 0.5 && Auto.y < 400.0) c += brilla(rd, vec3(Auto.z, -0.3, Auto.y + 2.0), vec3(1.6, 1.4, 1.0) * step(0.0, -Auto.y + 4.0), m) + brilla(rd, vec3(Auto.z, 1.4, Auto.y), luzAuto() * 0.30, m);
        }
    } else if (rd.z < -0.7) c += vec3(0.05, 0.055, 0.05) * exp(-rd.y * 26.0) * smoothstep(0.7, 1.0, -rd.z);
    // postes com refletor na beira da estrada: é o que mais se vê dos assentos, de onde se olha para baixo
    { float q = (rd.x < 0.0 ? 6.9 : 4.8) / ax, z = Camara.z + rd.z * q - av, y = Camara.y + rd.y * q, d = abs(mod(z, 11.0) - 5.5);
      if (q < 90.0 && d < 0.09 && y > -0.95 && y < 0.35) { tf = q; c = y > 0.02 && y < 0.22 ? vec3(1.5, 0.72, 0.16) * (0.35 + 0.65 * exp(-q * 0.03)) : vec3(0.20, 0.20, 0.19); } }
    // um poste a cada 78 metros: vem pela frente, passa pela janela e se afasta pelo vidro de trás
    for (int k = -2; k < 3; k++) {
        vec3 a = vec3(Paso.xy, Paso.z + 78.0 * float(k)) - Camara.xyz; float b = dot(a, rd); if (b <= 0.0) continue;
        vec3 r = abs(a - rd * b); c += FAROL * 0.022 / (dot(r, r) / (1.0 + b * 0.05) + 0.02);
        if (b < tf && max(r.x, r.z) < 0.30 && r.y < 0.12) { tf = b; c = vec3(2.4, 1.6, 0.8); }
        float q = a.x / rd.x; if (q > 0.0 && q < tf && abs(rd.z * q - a.z) < 0.09 && rd.y * q < a.y) { tf = q; c = vec3(0.012, 0.011, 0.010); }
    }
    c = sucesos(Camara.xyz, rd, c, tf);
    if (Auto.x > 0.5 && Auto.y < 400.0) { vec3 a = vec3(Auto.z, -0.3, Auto.y + 2.4) - Camara.xyz; float b = dot(a, rd); if (b > 0.0) { vec3 r = abs(a - rd * b); c += vec3(1.0, 0.86, 0.62) * step(Auto.y, 2.0) * 0.030 / (dot(r, r) / (1.0 + b * 0.05) + 0.03); a.y += 1.7; r = abs(a - rd * dot(a, rd)); c += luzAuto() * 0.010 / (dot(r, r) * 0.9 + 0.05); } }
    if (Vida.x > 0.02) c += llueve(rd) * (1.0 + 3.0 * Paso.w * step(0.0, rd.x));
    return c * mix(1.0, 1.5, smoothstep(-0.7, 0.1, rd.z));      // dos lados e atrás não há faróis: clareia para dar leitura
}
// ---------- a luz de fora entra pelas janelas ----------
// quanto a parede deixa passar entre um ponto de dentro e uma luz de fora: o vão do vidro menos as colunas, a cada 82 cm. As sombras varrem o corredor sozinhas
float hueco(vec3 p, vec3 L) {
    vec3 d = L - p; float r = 0.0;
    if (abs(L.x) > 1.2) { vec3 q = p + d * ((sign(L.x) * 1.17 - p.x) / d.x); float z = mod(q.z + 4.16, 0.82) - 0.41; r = smoothstep(0.93, 0.95, q.y) * (1.0 - smoothstep(1.59, 1.61, q.y)) * smoothstep(0.040, 0.055, abs(z)) * step(-4.0, q.z) * step(q.z, 4.1); }
    if (L.z < -5.5) { vec3 q = p + d * ((-5.3 - p.z) / d.z); r = max(r, smoothstep(0.95, 1.0, q.y) * (1.0 - smoothstep(1.90, 1.95, q.y)) * step(abs(q.x), 1.05) * smoothstep(0.02, 0.035, abs(q.x)) * 0.8); }
    return r;
}
vec3 entra(vec3 p, vec3 n) {
    if (Vida.y < 0.5) return vec3(0.0);
    vec3 s = vec3(0.0), d; float q;
    d = Paso.xyz - p; q = dot(d, d); s += FAROL * 34.0 * Paso.w * (max(dot(n, d) / sqrt(q), 0.0) + 0.06) / (8.0 + q) * hueco(p, Paso.xyz);
    if (Auto.x > 0.5 && Auto.y < 400.0) {
        vec3 L = vec3(Auto.z, -0.30, Auto.y + 2.4); d = L - p; q = dot(d, d); float a = max(-d.z / sqrt(q), 0.0);
        s += vec3(1.0, 0.88, 0.66) * 330.0 * pow(a, 3.0) * (max(dot(n, d) / sqrt(q), 0.0) + 0.10) / (14.0 + q) * hueco(p, L);
        if (Auto.x > 1.5 && Auto.x < 2.5) { L = vec3(Auto.z, 1.45, Auto.y + 1.0); d = L - p; q = dot(d, d); s += luzAuto() * 26.0 * (max(dot(n, d) / sqrt(q), 0.0) + 0.12) / (5.0 + q) * hueco(p, L); }
    }
    if (Fuera.z < 400.0) { vec3 L = vec3(5.6, 2.2, Fuera.z - 1.9); d = L - p; q = dot(d, d); s += vec3(1.0, 0.70, 0.34) * 9.0 * (max(dot(n, d) / sqrt(q), 0.0) + 0.08) / (12.0 + q) * hueco(p, L); }
    return s;
}
// gotas no vidro, em pixels de 1/64: paradas e as que correm, empurradas para trás pela marcha. x: brilho; y: quanto tapa
vec2 gotas(vec2 m) {
    vec2 g = floor(m * 64.0), r = vec2(0.0); if (azar2(g + floor(Vida.z * 0.35 + azar2(g) * 9.0)) > 1.0 - 0.045 * Vida.x) r = vec2(0.42, 0.40);
    for (int k = 0; k < 2; k++) { float c = floor(g.x - g.y * (0.55 + 0.25 * float(k))) , v = 8.0 + 20.0 * azar(c * 3.1 + float(k)), y = mod(g.y + Vida.z * v + 60.0 * azar(c + float(k) * 7.0), 62.0); if (azar(c * 1.3 + float(k) * 17.0) < 0.16 * Vida.x) { if (y < 2.0) r = vec2(0.80, 0.65); else if (y < 14.0) r = max(r, vec2(0.22, 0.26) * (1.0 - y / 14.0)); } }
    return r;
}
// o que alguém desenhou com o dedo no vapor: um ponto com três arcos em cima, e uma carinha mais atrás
float dedo(vec3 p) {
    float r = 0.0; vec2 q = floor((p.zy - vec2(-0.86, 1.14)) * 48.0) + 0.5; float d = length(q);
    if (p.x < 0.0 && abs(p.z + 0.86) < 0.4) { if (d < 1.8) r = 1.0; if (q.y > abs(q.x) * 0.75) for (int k = 1; k < 4; k++) if (abs(d - 4.5 * float(k)) < 0.75) r = 1.0; if (abs(q.x - 9.5) < 0.6 && q.y < 5.0 && q.y > -4.0) r = 0.7; }
    q = floor((p.zy - vec2(3.22, 1.20)) * 48.0) + 0.5; d = length(q);
    if (p.x > 0.0 && abs(p.z - 3.22) < 0.35) { if (abs(d - 7.0) < 0.75) r = 1.0; if (abs(abs(q.x) - 2.5) < 0.6 && abs(q.y - 2.0) < 1.1) r = 1.0; if (abs(d - 3.6) < 0.7 && q.y < -1.4) r = 1.0; }
    return r;
}
void main() {
    int modo = int(Modo.x + 0.5);
    vec3 v = wp - Camara.xyz; float d = length(v); vec3 rd = v / d;
    float lejos = clamp(d / 10.0, 0.0, 1.0);
    if (modo == 2) { fragColor = vec4(tono(noche(rd) * Camara.w), 1.0); return; }
    if (modo == 4) {
        // vidro frio: embaçado embaixo e nos cantos, em pixels de 1/32, e o reflexo morno dos tubos
        vec2 m = (floor(wp.zy * 32.0) + 0.5) / 32.0, w = uv + (m - wp.zy) / vec2(0.82, 0.66);
        float n = ruido(m * 9.0) * 0.6 + azar2(m) * 0.4, e = (1.0 - smoothstep(0.05, 0.45, w.y + (n - 0.5) * 0.4)) * 0.50 + 0.30 * smoothstep(0.38, 0.54, abs(w.x - 0.5) + (n - 0.5) * 0.12);
        vec3 c = vec3(0.045, 0.054, 0.068) + TUBO * 0.022 * Modo.w + FAROL * Paso.w * 0.30 * exp(-pow((m.x - Paso.z) * 0.5, 2.0)) * step(0.0, wp.x);
        float a = e * 0.85 + 0.05; vec3 nv = vec3(-sign(wp.x), 0.0, 0.0);
        float f = dedo(wp), va = max(1.0 - length((wp.zy - vec2(-0.86, 1.24)) * vec2(1.0, 1.15)) / 0.44 - step(0.0, wp.x), 1.0 - length((wp.zy - vec2(3.22, 1.20)) * vec2(1.0, 1.2)) / 0.38 - step(wp.x, 0.0)); if (va > 0.0) { va = min(1.0, va * 2.5) * (0.80 + 0.35 * n); c += (vec3(0.05, 0.06, 0.07) + TUBO * 0.045 * Modo.w) * va; a = max(a, 0.62 * va); a = mix(a, 0.04, f); }       // ao redor, o vapor que ficou
        if (Vida.y > 0.5) {
            c += entra(wp + nv * 0.02, -nv) * a * 0.30;                                       // o vapor se acende quando passa uma luz
            vec3 r = vec3(-rd.x, rd.yz); if (r.y > 0.0) { vec3 h = wp + r * ((2.03 - wp.y) / r.y); float z = mod(h.z + 4.42, 1.64) - 0.82; if (abs(h.x) < 0.13 && abs(z) < 0.43 && h.z > -4.1 && h.z < 3.5) { c += TUBO * 0.42 * Modo.w; a = max(a, 0.34); } }      // os tubos, refletidos
        }
        if (Vida.x > 0.02) { vec2 g = gotas(vec2(m.x * -1.0, m.y)); c += (vec3(0.20, 0.22, 0.26) + entra(wp + nv * 0.02, -nv) * 0.5 + FAROL * Paso.w * 0.4 * step(0.0, wp.x)) * g.x; a = max(a, g.y); }
        fragColor = vec4(tono(c * Camara.w), clamp(a, 0.0, 0.85)); return;
    }
    if (modo == 7) { vec3 l = TUBO * 0.055 * Modo.w * smoothstep(0.4, 1.9, wp.y) + entra(wp, vec3(0.0, 1.0, 0.0)) * 0.30; fragColor = vec4(l * Camara.w * (0.35 + 0.65 * tinte) * smoothstep(0.25, 0.8, d), 1.0); return; }      // um grão de poeira
    if (modo == 6) { vec2 q = (floor(uv * 12.0) + 0.5) / 12.0; fragColor = vec4(0.0, 0.0, 0.0, 0.42 * (1.0 - smoothstep(0.25, 1.0, length(q)))); return; }      // sombra no chão
    // o vidro de trás está pintado no cenário: ali também se vê a estrada
    if (modo == 0 && wp.z > 4.13 && wp.z < 4.145 && abs(wp.x) < 0.52 && wp.y > 1.15 && wp.y < 1.59) { fragColor = vec4(tono((noche(rd) * 0.9 + vec3(0.006, 0.006, 0.005) * Modo.w) * Camara.w), 1.0); return; }
    vec4 t = texture(Sampler0, uv);
    if (t.a < 0.4) discard;
    vec3 alb = pow(t.rgb * capa * tinte * 1.11, vec3(2.2)), n = normalize(cross(dFdx(wp), dFdy(wp))), c;
    if (modo == 5) {          // a mesma luz de dia cinza de cine_stage, com um pouco de sombra própria perto do chão
        vec3 l = vec3(1.02, 1.08, 1.16) * (0.60 + 0.34 * n.y) + vec3(0.34, 0.33, 0.31) * max(dot(n, vec3(-0.42, 0.62, 0.66)), 0.0);
        l *= mix(0.55, 1.0, smoothstep(0.0, 0.55, wp.y)) * (1.0 - Modo.z); vec3 a = Paso.xyz - wp; float q = dot(a, a); l += vec3(1.0, 0.50, 0.15) * Paso.w * (max(dot(n, a), 0.0) / sqrt(q) + 0.12) / (q + 0.12);
        fragColor = vec4(aces(alb * l * Camara.w), 1.0); return;
    }
    if (modo == 0) {
        vec4 L = texture(Sampler1, luz); L *= L;
        float pasa = exp(-pow((wp.z - Paso.z * 0.9) / 1.15, 2.0));
        c = alb * (L.r * TUBO * 2.3 * Modo.w + L.g * LECTURA * 2.4 * Modo.z + L.b * FAROL * 3.2 * Paso.w * pasa + L.a * RELLENO * 1.6 + entra(wp + n * 0.01, n) * (0.30 + 0.70 * L.a));
        if (t.r > 0.97 && t.b > 0.70) c = vec3(2.6, 2.2, 1.55) * (wp.y > 2.0 ? Modo.w : wp.z > 1.8 && wp.x > 0.0 ? Modo.z : 0.25);     // tubos e luzes de leitura acesos
        else if (t.r > 0.97 && t.g < 0.75) c = vec3(2.0, 0.9, 0.20) * (t.g + 0.15);                              // letras do letreiro e do relógio
    } else {
        vec3 l = vec3(0.0);
        for (int i = 0; i < 5; i++) { vec3 a = vec3(0.0, 2.03, -3.6 + 1.64 * float(i)) - wp; float q = dot(a, a); l += TUBO * 0.92 * (max(dot(n, a), 0.0) + 0.10 * sqrt(q)) / sqrt(q) * a.y / sqrt(q) / (q + 0.35); }
        l *= Modo.w; vec3 a = LEC - wp; float q = dot(a, a); l += LECTURA * 0.55 * Modo.z * max(dot(n, a), 0.0) / sqrt(q) * max(a.y, 0.0) / sqrt(q) / (q + 0.10);
        a = Paso.xyz * vec3(1.0, 1.0, 1.0) - wp; l += FAROL * 1.7 * Paso.w * max(dot(n, normalize(a)), 0.0) * exp(-pow((wp.z - Paso.z * 0.9) / 1.15, 2.0)) * smoothstep(0.55, 0.95, wp.y);
        a = Foco.xyz - wp; q = dot(a, a); l += vec3(1.0, 0.88, 0.72) * Foco.w * max(dot(n, a), 0.0) / sqrt(q) / (q + 0.3);
        l += entra(wp, n) * 0.9;
        l += RELLENO * (1.25 + 0.55 * n.y) * 1.5; l *= mix(0.30, 1.0, smoothstep(0.25, 1.05, wp.y));
        l += vec3(0.10, 0.12, 0.17) * pow(1.0 - max(dot(n, -rd), 0.0), 3.0) * smoothstep(0.7, 1.2, wp.y);
        c = alb * l * 1.75;
    }
    fragColor = vec4(tono(c * Camara.w), lejos);
}
