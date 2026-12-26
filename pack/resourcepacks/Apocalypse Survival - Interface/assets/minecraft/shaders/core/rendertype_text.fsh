#version 150

#moj_import <fog.glsl>

uniform sampler2D Sampler0;

uniform vec4 ColorModulator;
uniform float FogStart;
uniform float FogEnd;
uniform vec4 FogColor;

in float vertexDistance;
in vec4 vertexColor;
in vec4 rawColor;
in vec2 texCoord0;

out vec4 fragColor;

void main() {
    vec4 tint = vertexColor;
    // Screen titles are 0x404040 in the game code and would vanish on the dark rust panels: turn that one color into
    // bone. GUI only (the GUI is drawn far from the camera plane). The tolerance is half a color step, because the
    // drop shadow of white text is 0x3F3F3F and must stay dark.
    if (vertexDistance > 800.0 && all(lessThan(abs(rawColor.rgb - vec3(64.0 / 255.0)), vec3(0.5 / 255.0)))) {
        tint.rgb = vec3(0.910, 0.855, 0.745);
    }
    vec4 color = texture(Sampler0, texCoord0) * tint * ColorModulator;
    if (color.a < 0.1) {
        discard;
    }
    fragColor = linear_fog(color, vertexDistance, FogStart, FogEnd, FogColor);
}
