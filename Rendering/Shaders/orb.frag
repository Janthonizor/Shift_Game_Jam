#version 300 es
precision highp float;
precision highp int;

in vec2 v_texCoord;
in vec2 v_screenPosition;

flat in vec2 v_orbPosition;
flat in float v_orbRadius;
flat in float v_orbActive;
flat in float v_orbSpinAngle;
flat in float v_orbInteractionCount;

uniform vec4 u_color;

uniform vec2 u_cameraPosition;
uniform vec2 u_screenCenter;

uniform float u_viewRadius;
uniform float u_compression;
uniform float u_zoom;

out vec4 outColor;

void main() {

    // ============================================================
    // SCREEN POSITION
    // ============================================================

    vec2 screenPosition = v_screenPosition;

    vec2 screenDelta = screenPosition - u_screenCenter;

    float screenRadius = length(screenDelta);
    float normalizedRadius = screenRadius / u_viewRadius;

    if (normalizedRadius >= 1.0) {
        discard;
    }

    // ============================================================
    // INVERSE CAMERA PROJECTION
    // ============================================================

    float worldDistance =
        u_compression * normalizedRadius /
        (u_zoom * (1.0 - normalizedRadius));

    vec2 worldPosition = u_cameraPosition;

    if (screenRadius > 0.0001) {
        worldPosition +=
            screenDelta / screenRadius * worldDistance;
    }

    vec2 p = worldPosition - v_orbPosition;

    float distance = length(p);

    // ============================================================
    // ORB OUTLINE
    // ============================================================

    float thickness = 20.0;

    float outer = 1.0 - smoothstep(
        v_orbRadius - thickness,
        v_orbRadius + thickness,
        distance
    );

    float inner = 1.0 - smoothstep(
        v_orbRadius - thickness * 2.0,
        v_orbRadius,
        distance
    );

    float outline = outer * (1.0 - inner);

    // ============================================================
    // SPINNING PATTERN
    // ============================================================

    float angle = atan(p.y, p.x);

    angle -= v_orbSpinAngle;

    float normalizedDistance = distance / v_orbRadius;

    float pattern = cos(
        angle * 5.0 + normalizedDistance * 3.0
    );

    float patternLine = smoothstep(
        -0.3,
        0.7,
        pattern
    );

    patternLine = pow(patternLine, 1.5);

    float inside = 1.0 - smoothstep(
        v_orbRadius - 2.0,
        v_orbRadius,
        distance
    );

    float patternAlpha =
        patternLine *
        inside *
        (v_orbActive > 0.5 ? 1.0 : 0.0);

    // ============================================================
    // OUTPUT
    // ============================================================

    float alpha = max(
        outline,
        patternAlpha
    );

    float outlineBrightness = 0.75;
    float bladeBrightness = 0.9;

    float brightness = mix(
        outlineBrightness,
        bladeBrightness,
        patternAlpha
    );

    if (v_orbInteractionCount > 1.0) {
        brightness *= 0.3;
    }

    vec3 color = vec3(brightness);

    outColor = vec4(
        color,
        u_color.a * alpha
    );
}
