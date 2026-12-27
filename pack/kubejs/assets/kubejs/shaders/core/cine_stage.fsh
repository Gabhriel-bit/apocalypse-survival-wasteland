#version 150
// Sampler0 textura, Sampler1 mapa de luz pré-calculado: R lua, G âmbar, B sol, A céu (raiz quadrada da luz).
uniform sampler2D Sampler0;
uniform sampler2D Sampler1;
uniform vec4 Modo;    // x: 0 cenário, 1 objeto móvel, 2 céu, 3 brilho próprio, 5 blocos do pack; y: tempo; z: 0 noite .. 1 amanhecer .. 2 dia cinza; w: intensidade âmbar
uniform vec4 Camara;  // xyz posição, w densidade da névoa
uniform vec4 Lampara; // xyz posição, w força do halo
uniform vec4 Extra;   // x exposição, y altura da névoa, z brilho próprio, w luz fria de preenchimento
in vec3 wp;
in vec4 tinte;
in vec2 uv;
in vec2 luz;
in vec4 celda;
out vec4 fragColor;

const vec3 LUNA = vec3(0.4700, 0.3000, -0.8301);
const vec3 SOL = vec3(-0.3613, 0.1305, -0.9233);
const vec3 AMBAR = vec3(1.0, 0.50, 0.15);

vec3 aces(vec3 x) { return clamp((x * (2.51 * x + 0.03)) / (x * (2.43 * x + 0.59) + 0.14), 0.0, 1.0); }
float azar(vec3 p) { p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
float ruido(vec3 x) {
    vec3 i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f);
    return mix(mix(mix(azar(i), azar(i + vec3(1, 0, 0)), f.x), mix(azar(i + vec3(0, 1, 0)), azar(i + vec3(1, 1, 0)), f.x), f.y),
               mix(mix(azar(i + vec3(0, 0, 1)), azar(i + vec3(1, 0, 1)), f.x), mix(azar(i + vec3(0, 1, 1)), azar(i + vec3(1, 1, 1)), f.x), f.y), f.z);
}
// luz âmbar espalhada na névoa entre a câmera e o ponto: integral exata de uma luz pontual
float halo(vec3 ro, vec3 rd, float d) {
    vec3 q = ro - Lampara.xyz; float b = dot(rd, q), c = dot(q, q), s = 1.0 / sqrt(max(c - b * b, 0.004));
    return s * (atan((d + b) * s) - atan(b * s));
}
vec3 cieloDe(vec3 rd) {
    float h = max(rd.y, 0.0);
    vec3 noche = mix(vec3(0.085, 0.125, 0.190), vec3(0.010, 0.019, 0.042), pow(h, 0.42));
    float ml = max(dot(rd, LUNA), 0.0);
    noche += vec3(0.30, 0.40, 0.58) * (0.16 * pow(ml, 14.0) + 0.55 * pow(ml, 600.0));
    float sl = max(dot(rd, SOL), 0.0);
    vec3 alba = mix(vec3(0.80, 0.50, 0.33), vec3(0.17, 0.25, 0.38), pow(h, 0.50));
    alba += vec3(1.5, 0.66, 0.22) * (0.42 * pow(sl, 7.0) + 0.95 * pow(sl, 70.0));
    float n = ruido(vec3(rd.xz / (h + 0.13) * 1.3, Modo.y * 0.02)) * 0.6 + ruido(vec3(rd.xz / (h + 0.13) * 3.4, 4.0)) * 0.4;
    float nubes = smoothstep(0.46, 0.86, n) * smoothstep(0.015, 0.16, h);
    noche = mix(noche, noche * 0.45 + vec3(0.010, 0.013, 0.020) + vec3(0.05, 0.065, 0.09) * pow(ml, 9.0), nubes * 0.85);
    alba = mix(alba, vec3(0.42, 0.33, 0.33) + vec3(1.05, 0.46, 0.20) * pow(sl, 5.0), nubes * 0.65);
    vec3 gris = mix(vec3(0.50, 0.54, 0.58), vec3(0.30, 0.34, 0.39), pow(h, 0.55)) * (0.82 + 0.36 * n);
    return mix(mix(noche, alba, min(Modo.z, 1.0)), gris, max(Modo.z - 1.0, 0.0));
}
void main() {
    int modo = int(Modo.x + 0.5);
    float dia = min(Modo.z, 1.0), gris = max(Modo.z - 1.0, 0.0);
    vec3 v = wp - Camara.xyz; float d = length(v); vec3 rd = v / d;
    if (modo == 2) {
        vec3 c = cieloDe(rd);
        vec3 g = rd * 190.0; float e = azar(floor(g)); vec3 r = fract(g) - 0.5;
        c += (1.0 - dia) * smoothstep(0.9955, 1.0, e) * smoothstep(0.30, 0.0, length(r)) * smoothstep(0.05, 0.35, rd.y) * vec3(0.55, 0.62, 0.75);
        c += vec3(1.0, 0.97, 0.9) * (1.0 - dia) * smoothstep(0.99972, 0.99980, dot(rd, LUNA)) * 1.6;
        c += AMBAR * halo(Camara.xyz, rd, 160.0) * Lampara.w * Modo.w;
        fragColor = vec4(aces(c * Extra.x), 0.0); return;
    }
    vec4 t = texture(Sampler0, uv);
    if (t.a < 0.4) discard;
    vec3 alb = pow(t.rgb * tinte.rgb * 1.11, vec3(2.2));
    vec3 c;
    if (modo == 3) c = alb * Extra.z;
    else {
        vec4 L;
        vec3 n = normalize(cross(dFdx(wp), dFdy(wp)));
        if (modo == 0) { L = texture(Sampler1, luz); L *= L; }
        else {
            vec3 al = Lampara.xyz - wp;
            L = vec4(max(dot(n, LUNA), 0.0), max(dot(n, normalize(al)), 0.0) * 200.0 / (dot(al, al) + 12.0), max(dot(n, SOL), 0.0), 0.62 + 0.38 * n.y);
            if (modo == 5) L *= celda;
        }
        vec3 cl = mix(vec3(0.075, 0.105, 0.165), mix(vec3(0.42, 0.44, 0.52), vec3(1.02, 1.08, 1.16), gris), dia);
        c = alb * (L.r * vec3(0.62, 0.86, 1.30) * (1.0 - dia) * Extra.w + L.g * AMBAR * 2.6 * Modo.w + L.b * mix(vec3(3.1, 1.55, 0.72), vec3(0.34, 0.33, 0.31), gris) * dia + L.a * cl);
        // contraluz: recorta as silhuetas contra a névoa
        if (modo == 1) c += pow(1.0 - max(dot(n, -rd), 0.0), 3.0) * (0.35 + 0.65 * max(dot(n, mix(LUNA, SOL, dia)), 0.0)) * mix(vec3(0.16, 0.23, 0.36), mix(vec3(0.50, 0.25, 0.11), vec3(0.10, 0.11, 0.12), gris), dia);
        if (Extra.z > 0.0 && t.r > 0.93 && t.b < 0.6 && t.g > 0.6) c += AMBAR * Extra.z * Modo.w;
    }
    // névoa baixa com textura, mais densa perto do chão
    float k = Camara.w, hh = Extra.y;
    float od = k * d * exp(-max(Camara.y, 0.0) / hh);
    if (abs(v.y) > 0.05) od = k * d * (exp(-max(Camara.y, 0.0) / hh) - exp(-max(wp.y, 0.0) / hh)) / (max(wp.y, 0.0) - Camara.y) * hh;
    od += k * 0.16 * d;
    if (od > 0.0) od *= 0.62 + 0.76 * ruido(vec3(wp.xz * 0.16 + Modo.y * 0.05, wp.y * 0.35 - Modo.y * 0.03));
    float f = 1.0 - exp(-max(od, 0.0));
    vec3 cn = cieloDe(normalize(vec3(rd.x, max(rd.y, 0.0) * 0.35 + 0.015, rd.z)));
    c = mix(c, cn, f) + AMBAR * halo(Camara.xyz, rd, d) * Lampara.w * Modo.w;
    fragColor = vec4(aces(c * Extra.x), modo == 0 || modo == 5 ? 0.0 : 1.0);    // a transparência separa os objetos do cenário: ver Papel em cine_post
}
