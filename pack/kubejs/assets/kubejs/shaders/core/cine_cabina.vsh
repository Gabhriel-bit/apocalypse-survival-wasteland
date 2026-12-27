#version 150
// Interior do ônibus. Modo.x = 1 (dentro) ou 5 (ao ar livre): pessoa com ossos (UV2 = os dois ossos, Color.r = peso do primeiro, o resto = tinta do objeto).
// A animação vem numa imagem: uma linha por quadro, quatro pontos por osso (quaternião e posição, 16 bits cada número).
in vec3 Position;
in vec4 Color;
in vec2 UV0;
in ivec2 UV2;
uniform mat4 ModelViewMat;
uniform mat4 ProjMat;
uniform vec4 Modo;
uniform sampler2D Sampler2;
uniform vec4 Anim;          // linha atual, linha de onde vem, quanto pesa a atual, e quanto a curva o inclina (metros à altura da cabeça)
uniform vec4 Cabe;          // para onde olha: giro e altura em radianos, quanto (0 a 1), e que objeto leva na cabeça
uniform vec4 Vida;          // x: chuva; y: qualidade (1 máxima); z: hora da viagem; w: buraco (metros)
out vec3 wp;
out float tinte;
out vec3 capa;
out vec2 uv;
out vec2 luz;
vec2 par(vec4 c) { c = floor(c * 255.0 + 0.5); return (vec2(c.r * 256.0 + c.g, c.b * 256.0 + c.a) - 32768.0) / 32767.0; }
void lee(int b, int f, out vec4 q, out vec3 p) {
    q = vec4(par(texelFetch(Sampler2, ivec2(b * 4, f), 0)), par(texelFetch(Sampler2, ivec2(b * 4 + 1, f), 0)));
    p = vec3(par(texelFetch(Sampler2, ivec2(b * 4 + 2, f), 0)), par(texelFetch(Sampler2, ivec2(b * 4 + 3, f), 0)).x) * 3.2767;
}
void clip(int b, float t, out vec4 q, out vec3 p) {
    int f = int(floor(t)); vec4 r; vec3 o;
    lee(b, f, q, p);
    if (fract(t) > 0.001) { lee(b, f + 1, r, o); q = mix(q, r, fract(t)); p = mix(p, o, fract(t)); }
}
vec3 hueso(int b, vec3 v) {
    vec4 q; vec3 p;
    clip(b, Anim.x, q, p);
    if (Anim.z < 0.999) { vec4 r; vec3 o; clip(b, Anim.y, r, o); q = mix(dot(q, r) < 0.0 ? -r : r, q, Anim.z); p = mix(o, p, Anim.z); }
    q = normalize(q);
    return v + 2.0 * cross(q.xyz, cross(q.xyz, v) + q.w * v) + p;
}
void main() {
    vec4 p = vec4(Position, 1.0);
    tinte = Color.r; capa = vec3(1.0);
    if ((Modo.x > 0.5 && Modo.x < 1.5) || (Modo.x > 4.5 && Modo.x < 5.5)) { p.xyz = mix(hueso(UV2.y, Position), hueso(UV2.x, Position), Color.r); tinte = 0.9; capa = Color.gba; }
    if (Modo.x > 0.5 && Modo.x < 1.5) {      // a cabeça gira sobre o pescoço: parte de onde a animação a deixou e vai para o que olha. O buraco a faz balançar
        bool c0 = UV2.x == 4 || (UV2.x > 16 && UV2.x < 21) || float(UV2.x) == Cabe.w; float k = c0 ? Color.r : UV2.y == 4 ? 1.0 - Color.r : 0.0; if (c0 && UV2.y == 4) k = 1.0;
        if (k > 0.0) {
            const vec3 J = vec3(0.00000, 1.40625, 0.00000); vec3 o = hueso(4, J), f = hueso(4, J + vec3(0.0, 0.0, 1.0)) - o, v = p.xyz - o; float g0 = atan(f.x, f.z), a0 = asin(clamp(f.y, -1.0, 1.0));
            float g = (Cabe.x - g0) * Cabe.z * k, a = ((Cabe.y - a0) * Cabe.z + Vida.w * 2.2) * k, s = sin(-g0), c = cos(-g0);
            v = vec3(v.x * c + v.z * s, v.y, v.z * c - v.x * s); s = sin(a); c = cos(a); v = vec3(v.x, v.y * c + v.z * s, v.z * c - v.y * s); s = sin(g0 + g); c = cos(g0 + g); p.xyz = o + vec3(v.x * c + v.z * s, v.y, v.z * c - v.x * s);
        }
        if (UV2.x > 20 && float(UV2.x) != Cabe.w) p.y += Vida.w * 0.9;      // o que levam no colo pula com o buraco
    }
    if (Modo.x > 7.5) {        // o que está solto: Color.r diz quanto pende ou desliza. Vai para fora na curva e segue tremendo um pouco
        float f = Position.z * 1.7; tinte = 0.9; p.x += Color.r * (Anim.w * 0.34 + 0.030 * sin(Vida.z * 3.1 + f)); p.z += Color.r * (Anim.y + 0.022 * sin(Vida.z * 2.3 + f * 1.3)); p.y += abs(Anim.w) * Color.r * Color.r * 0.2;
    } else if (Modo.x > 6.5) {        // poeira na luz dos tubos: cada grão deriva devagar e dá a volta
        vec3 b = vec3(UV0, Color.r);
        b = fract(b + vec3(0.011, -0.006, 0.017) * Vida.z * (0.5 + Color.r) + 0.012 * sin(Vida.z * vec3(0.7, 0.5, 0.6) + Color.r * 40.0));
        p.xyz = vec3((b.x - 0.5) * 2.0, 0.55 + b.y * 1.45, -4.0 + b.z * 7.9) + Position; tinte = Color.r;
    }
    p = ModelViewMat * p;
    if (Modo.x > 0.5 && Modo.x < 1.5) { float k = max(p.y - 0.42, 0.0); p.x += Anim.w * k * (0.6 + 0.6 * k); p.y += Vida.w * smoothstep(0.2, 0.6, p.y); }      // sentados: o quadril fica no assento
    wp = p.xyz;
    uv = UV0;
    luz = vec2(UV2) / 8192.0;
    gl_Position = ProjMat * p;
}
