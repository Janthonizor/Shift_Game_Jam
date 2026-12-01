#version 300 es

precision highp float;

in vec2 v_texCoord;

uniform sampler2D u_texture;

uniform bool u_ditheringEnabled;
uniform bool u_fitTexture;
uniform vec2 u_resolution;
uniform float u_viewRadius;
uniform float u_colorScale;

uniform vec3 u_backgroundPalette[8];
uniform vec3 u_foregroundPalette[8];

out vec4 outColor;

int bayer2(int x, int y) {
    return 2 * x + 3 * y - 4 * x * y;
}

void main()
{
    vec2 sampleCoord = vec2(v_texCoord.x, 1.0 - v_texCoord.y);

    if (u_fitTexture) {
        vec2 screenPosition = vec2(
            gl_FragCoord.x,
            u_resolution.y - gl_FragCoord.y
        );
        vec2 centeredPosition = screenPosition - u_resolution * 0.5;
        float imageAspect = float(textureSize(u_texture, 0).x) /
            float(textureSize(u_texture, 0).y);

        vec2 imageUV = vec2(
            centeredPosition.x / (2.0 * u_viewRadius * imageAspect),
            centeredPosition.y / (2.0 * u_viewRadius)
        ) + 0.5;

        if (
            imageUV.x < 0.0 || imageUV.x > 1.0 ||
            imageUV.y < 0.0 || imageUV.y > 1.0
        ) {
            outColor = vec4(0.0);
            return;
        }

        sampleCoord = vec2(imageUV.x, 1.0 - imageUV.y);
    }

    vec4 color = texture(u_texture, sampleCoord);
    color.rgb *= u_colorScale;

    if (!u_ditheringEnabled) {
        outColor = color;
        return;
    }

    // ========================================================
    // BAYER MATRIX
    // ========================================================

    ivec2 pixel = ivec2(gl_FragCoord.xy);
    int x = pixel.x & 3;
    int y = pixel.y & 3;
    int bayerValue =
        4 * bayer2(x & 1, y & 1) +
        bayer2((x >> 1) & 1, (y >> 1) & 1);
    float threshold = (float(bayerValue) + 0.5) / 16.0;

    // ========================================================
    // LUMINANCE
    // ========================================================

    float luminance = dot(
        color.rgb,
        vec3(0.299, 0.587, 0.114)
    );

    bool foreground = luminance >= 0.5;

    float localLuminance = foreground
        ? (luminance - 0.5) * 2.0
        : luminance * 2.0;

    // ========================================================
    // PALETTE SELECTION
    // ========================================================

    float palettePosition = localLuminance * 7.0;

    int lowerIndex = int(floor(palettePosition));
    int upperIndex = min(lowerIndex + 1, 7);

    float blend = fract(palettePosition);

    int paletteIndex = blend > threshold
        ? upperIndex
        : lowerIndex;

    vec3 result = foreground
        ? u_foregroundPalette[paletteIndex]
        : u_backgroundPalette[paletteIndex];

    outColor = vec4(result, color.a);
}
