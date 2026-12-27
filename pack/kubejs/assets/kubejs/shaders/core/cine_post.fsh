#version 150
// Une o mundo real com a cena e dá aos dois o mesmo acabamento: brilho, vinheta, grão, faixas, pálpebras e desfoque.
// Com Mezc = (0, 1, 0, 0) e Acab = 0 devolve a imagem do jogo sem tocar num pixel: assim a entrada não tem corte.
uniform sampler2D Escena;   // a cena
uniform sampler2D Mundo;   // o mundo sem interface
uniform sampler2D Hud;   // o mundo com interface
uniform vec4 Mezc;    // x peso da cena, y peso da interface, z escurecimento do mundo, w quanto entraram as faixas (0..1)
uniform vec4 Pant;    // xy tamanho, z tempo, w fade (0 preto)
uniform vec4 Acab;    // x brilho, y vinheta, z grão, w proporção das faixas (0 = sem faixas)
uniform vec4 Ojos;    // x abertura das pálpebras (1 = sem pálpebras), y desfoque em pixels, z dessaturação, w quanto se desfoca o que não se olha (pixels; só se a cena guarda a distância na transparência)
uniform vec4 Papel;   // x quanto ficam os objetos da cena sobre o mundo, y desfoque do mundo em pixels, z quanto escurece, w distância focada (10 m = 1)
in vec2 uv;
out vec4 fragColor;
float azar(vec2 p) { vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
vec3 im(vec2 p) {
    if (Mezc.x > 0.999) return texture(Escena, p).rgb;
    vec3 m = texture(Mundo, p).rgb;
    if (Papel.y > 0.05) {
        float n = 1.0;
        for (int i = 0; i < 24; i++) { float a = float(i) * 2.39996, r = sqrt((float(i) + 0.5) / 24.0) * Papel.y; m += texture(Mundo, p + vec2(cos(a), sin(a)) * r / Pant.xy).rgb; n += 1.0; }
        m /= n;
    }
    m *= 1.0 - Papel.z;
    if (Mezc.y > 0.001) m = mix(m, texture(Hud, p).rgb, Mezc.y);
    if (Mezc.z > 0.001) m = mix(m, vec3(dot(m, vec3(0.30, 0.59, 0.11))) * vec3(0.50, 0.62, 0.80) * 0.55, Mezc.z);
    if (Mezc.x < 0.001 && Papel.x < 0.001) return m;
    vec4 e = texture(Escena, p);
    return mix(m, e.rgb, max(Mezc.x, Papel.x * e.a));
}
void main() {
    vec2 px = 1.0 / Pant.xy;
    vec3 c = im(uv);
    if (Ojos.y > 0.05) {
        vec3 s = c; float n = 1.0;
        for (int i = 0; i < 40; i++) { float a = float(i) * 2.39996, r = sqrt((float(i) + 0.5) / 40.0) * Ojos.y; s += im(uv + vec2(cos(a), sin(a)) * r * px).rgb; n += 1.0; }
        c = s / n;
    }
    if (Ojos.w > 0.05) {       // foco: cada ponto junta os vizinhos que estão tão fora de foco que chegam até ele; assim o nítido não se derrama
        float d0 = texture(Escena, uv).a, c0 = clamp(abs(d0 - Papel.w) / max(d0, 0.06) * 1.25 - 0.18, 0.0, 1.0); vec3 s = c; float n = 1.0;
        for (int i = 0; i < 32; i++) { float a = float(i) * 2.39996, r = sqrt((float(i) + 0.5) / 32.0); vec4 q = texture(Escena, uv + vec2(cos(a), sin(a)) * r * Ojos.w * px); float k = clamp(abs(q.a - Papel.w) / max(q.a, 0.06) * 1.25 - 0.18, 0.0, 1.0); if (q.a > d0 + 0.01) k = min(k, c0); k = smoothstep(r - 0.15, r + 0.05, k); s += q.rgb * k; n += k; }
        c = s / n;
    }
    if (Acab.x > 0.0) {
        vec3 b = vec3(0.0); float w = 0.0;
        for (int i = 0; i < 36; i++) {
            float a = float(i) * 2.39996, r = (float(i) + 1.0) / 36.0; vec3 q = im(uv + vec2(cos(a), sin(a)) * r * r * 0.055 * vec2(Pant.y / Pant.x, 1.0)).rgb;
            float k = 1.0 - r * 0.8; b += max(q - 0.62, 0.0) * k; w += k;
        }
        c += b / w * Acab.x;
    }
    vec2 q = uv - 0.5;
    c *= 1.0 - Acab.y * smoothstep(0.18, 0.95, dot(q, q) * 2.4);
    c = mix(c, vec3(dot(c, vec3(0.30, 0.59, 0.11))), Ojos.z);
    if (Acab.z > 0.0) c += (azar(gl_FragCoord.xy + fract(Pant.z * 7.13) * 911.0) - 0.5) * Acab.z * (1.0 - 0.6 * c);
    if (Ojos.x < 0.999) {
        // duas pálpebras curvas com borda suave
        float ab = Ojos.x, cur = 0.16 * (1.0 - q.x * q.x * 3.2);
        float medio = ab * (0.62 + cur * 1.4) - 0.02;
        c *= smoothstep(-0.012, 0.055 + 0.11 * ab, medio - abs(q.y + 0.03 * (1.0 - ab)));
    }
    c *= Pant.w;
    if (Acab.w > 0.0 && Mezc.w > 0.0) { float m = (1.0 - Pant.x / Pant.y / Acab.w) * 0.5 * Mezc.w; if (uv.y < m || uv.y > 1.0 - m) c = vec3(0.0); }
    fragColor = vec4(c, 1.0);
}
