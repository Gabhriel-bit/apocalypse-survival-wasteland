#version 150
// Cenário de cinemática. ModelViewMat = matriz do objeto; ProjMat = projeção * câmera (assim wp fica no mundo).
in vec3 Position;
in vec4 Color;
in vec2 UV0;
in ivec2 UV2;
uniform mat4 ModelViewMat;
uniform mat4 ProjMat;
out vec3 wp;
out vec4 tinte;
out vec2 uv;
out vec2 luz;
out vec4 celda;     // modo 5: lua, foco, sol e céu no ponto
void main() {
    vec4 p = ModelViewMat * vec4(Position, 1.0);
    wp = p.xyz;
    tinte = Color;
    uv = UV0;
    luz = vec2(UV2) / 8192.0;
    celda = vec4(float(UV2.x >> 8) / 127.0, float(UV2.x & 255) / 255.0, float(UV2.y >> 8) / 127.0, float(UV2.y & 255) / 255.0);
    gl_Position = ProjMat * p;
}
