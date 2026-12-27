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
uniform vec4 Anim;          // linha atual, linha de onde vem, quanto pesa a atual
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
    if ((Modo.x > 0.5 && Modo.x < 1.5) || Modo.x > 4.5) { p.xyz = mix(hueso(UV2.y, Position), hueso(UV2.x, Position), Color.r); tinte = 0.9; capa = Color.gba; }
    p = ModelViewMat * p;
    wp = p.xyz;
    uv = UV0;
    luz = vec2(UV2) / 8192.0;
    gl_Position = ProjMat * p;
}
