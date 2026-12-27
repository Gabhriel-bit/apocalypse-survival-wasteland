#version 150
// Sampler1, luz pré-calculada: R tubos do teto, G luz de leitura da fila 8, B poste que passa pela direita, A preenchimento (raiz quadrada).
uniform sampler2D Sampler0;
uniform sampler2D Sampler1;
uniform vec4 Modo;    // x: 0 cenário, 1 pessoa, 2 noite lá fora, 4 vidro embaçado, 6 sombra no chão, 5 pessoa de dia ao ar livre (z a escurece e Paso é uma lâmpada próxima); y: tempo; z: luz de leitura (piscar); w: força dos tubos
uniform vec4 Camara;  // xyz posição, w exposição
uniform vec4 Paso;    // poste: xyz posição, w força
uniform vec4 Foco;    // luz suave sobre quem se olha: xyz posição, w força
in vec3 wp;
in float tinte;
in vec3 capa;
in vec2 uv;
in vec2 luz;
out vec4 fragColor;
const vec3 TUBO = vec3(1.00, 0.80, 0.50), LECTURA = vec3(1.0, 0.86, 0.62), FAROL = vec3(1.0, 0.56, 0.22), RELLENO = vec3(0.105, 0.120, 0.150);
const vec3 LEC = vec3(0.90, 1.70, 2.24);
vec3 aces(vec3 x) { return clamp((x * (2.51 * x + 0.03)) / (x * (2.43 * x + 0.59) + 0.14), 0.0, 1.0); }
// a curva sozinha esmaga os escuros: a roupa ficava preta e a pele, manchada. Abre as sombras e baixa um pouco a cor
vec3 tono(vec3 x) { vec3 c = pow(aces(x), vec3(0.72)); return mix(vec3(dot(c, vec3(0.3, 0.59, 0.11))), c, 0.86); }
float azar(float p) { return fract(sin(p * 127.1) * 43758.5453); }
float azar2(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float ruido(vec2 x) { vec2 i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f); return mix(mix(azar2(i), azar2(i + vec2(1, 0)), f.x), mix(azar2(i + vec2(0, 1)), azar2(i + vec2(1, 1)), f.x), f.y); }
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
    if (rd.y < -0.01) {
        float q = (-0.95 - Camara.y) / rd.y; vec3 p = Camara.xyz + rd * q; float z = p.z - av; vec2 u = floor(vec2(p.x, z) * 4.0);
        vec3 g = abs(p.x - 1.6) < 4.1 ? vec3(0.034, 0.034, 0.037) * (0.7 + 0.6 * azar2(u)) : vec3(0.034, 0.040, 0.020) * (0.5 + azar2(u));
        if (abs(abs(p.x - 1.6) - 3.7) < 0.07) g = vec3(0.30); if (abs(p.x + 1.9) < 0.07 && mod(z, 9.0) < 3.6) g = vec3(0.34, 0.26, 0.08);
        float faro = p.z < -5.6 ? 26.0 * exp(-pow((p.x - 0.1) / (1.2 + 0.20 * (-5.6 - p.z)), 2.0)) * exp(-(-5.6 - p.z) * 0.050) : 0.0;
        vec3 l = vec3(0.55) + vec3(1.0, 0.8, 0.5) * 0.9 * exp(-abs(abs(p.x) - 1.3) * 0.7) + faro + vec3(3.0, 0.12, 0.08) * exp(-abs(p.z - 7.0) * 0.05) * exp(-p.x * p.x * 0.25);
        for (int k = -2; k < 3; k++) { vec2 a = p.xz - vec2(Paso.x - 1.0, Paso.z + 78.0 * float(k)); l += FAROL * 9.0 / (1.0 + dot(a, a) * 0.12); }
        c = mix(g * l, c, 1.0 - exp(-q * 0.010));
    } else if (rd.z < -0.7) c += vec3(0.05, 0.055, 0.05) * exp(-rd.y * 26.0) * smoothstep(0.7, 1.0, -rd.z);
    // postes com refletor na beira da estrada: é o que mais se vê dos assentos, de onde se olha para baixo
    { float q = 4.8 / ax, z = Camara.z + rd.z * q - av, y = Camara.y + rd.y * q, d = abs(mod(z, 11.0) - 5.5);
      if (q < 90.0 && d < 0.09 && y > -0.95 && y < 0.35) c = y > 0.02 && y < 0.22 ? vec3(1.5, 0.72, 0.16) * (0.35 + 0.65 * exp(-q * 0.03)) : vec3(0.20, 0.20, 0.19); }
    // um poste a cada 78 metros: vem pela frente, passa pela janela e se afasta pelo vidro de trás
    for (int k = -2; k < 3; k++) {
        vec3 a = vec3(Paso.xy, Paso.z + 78.0 * float(k)) - Camara.xyz; float b = dot(a, rd); if (b <= 0.0) continue;
        vec3 r = abs(a - rd * b); c += FAROL * 0.022 / (dot(r, r) / (1.0 + b * 0.05) + 0.02);
        if (max(r.x, r.z) < 0.30 && r.y < 0.12) c = vec3(2.4, 1.6, 0.8);
        float q = a.x / rd.x; if (q > 0.0 && abs(rd.z * q - a.z) < 0.09 && rd.y * q < a.y) c = vec3(0.012, 0.011, 0.010);
    }
    return c * mix(1.0, 1.5, smoothstep(-0.7, 0.1, rd.z));      // dos lados e atrás não há faróis: clareia para dar leitura
}
void main() {
    int modo = int(Modo.x + 0.5);
    vec3 v = wp - Camara.xyz; float d = length(v); vec3 rd = v / d;
    if (modo == 2) { fragColor = vec4(tono(noche(rd) * Camara.w), 1.0); return; }
    if (modo == 4) {
        // vidro frio: embaçado embaixo e nos cantos, em pixels de 1/32, e o reflexo morno dos tubos
        vec2 m = (floor(wp.zy * 32.0) + 0.5) / 32.0, w = uv + (m - wp.zy) / vec2(0.82, 0.66);
        float n = ruido(m * 9.0) * 0.6 + azar2(m) * 0.4, e = (1.0 - smoothstep(0.05, 0.45, w.y + (n - 0.5) * 0.4)) * 0.50 + 0.30 * smoothstep(0.38, 0.54, abs(w.x - 0.5) + (n - 0.5) * 0.12);
        vec3 c = vec3(0.045, 0.054, 0.068) + TUBO * 0.022 * Modo.w + FAROL * Paso.w * 0.30 * exp(-pow((m.x - Paso.z) * 0.5, 2.0)) * step(0.0, wp.x);
        fragColor = vec4(tono(c * Camara.w), clamp(e * 0.85 + 0.05, 0.0, 0.8)); return;
    }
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
        c = alb * (L.r * TUBO * 2.3 * Modo.w + L.g * LECTURA * 2.4 * Modo.z + L.b * FAROL * 3.2 * Paso.w * pasa + L.a * RELLENO * 1.6);
        if (t.r > 0.97 && t.b > 0.70) c = vec3(2.6, 2.2, 1.55) * (wp.y > 2.0 ? Modo.w : wp.z > 1.8 && wp.x > 0.0 ? Modo.z : 0.25);     // tubos e luzes de leitura acesos
        else if (t.r > 0.97 && t.g < 0.75) c = vec3(2.0, 0.9, 0.20) * (t.g + 0.15);                              // letras do letreiro e do relógio
    } else {
        vec3 l = vec3(0.0);
        for (int i = 0; i < 5; i++) { vec3 a = vec3(0.0, 2.03, -3.6 + 1.64 * float(i)) - wp; float q = dot(a, a); l += TUBO * 0.92 * (max(dot(n, a), 0.0) + 0.10 * sqrt(q)) / sqrt(q) * a.y / sqrt(q) / (q + 0.35); }
        l *= Modo.w; vec3 a = LEC - wp; float q = dot(a, a); l += LECTURA * 0.55 * Modo.z * max(dot(n, a), 0.0) / sqrt(q) * max(a.y, 0.0) / sqrt(q) / (q + 0.10);
        a = Paso.xyz * vec3(1.0, 1.0, 1.0) - wp; l += FAROL * 1.7 * Paso.w * max(dot(n, normalize(a)), 0.0) * exp(-pow((wp.z - Paso.z * 0.9) / 1.15, 2.0)) * smoothstep(0.55, 0.95, wp.y);
        a = Foco.xyz - wp; q = dot(a, a); l += vec3(1.0, 0.88, 0.72) * Foco.w * max(dot(n, a), 0.0) / sqrt(q) / (q + 0.3);
        l += RELLENO * (1.25 + 0.55 * n.y) * 1.5; l *= mix(0.30, 1.0, smoothstep(0.25, 1.05, wp.y));
        l += vec3(0.10, 0.12, 0.17) * pow(1.0 - max(dot(n, -rd), 0.0), 3.0) * smoothstep(0.7, 1.2, wp.y);
        c = alb * l * 1.75;
    }
    fragColor = vec4(tono(c * Camara.w), 1.0);
}
