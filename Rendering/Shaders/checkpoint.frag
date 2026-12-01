#version 300 es

precision highp float;

in vec2 v_texCoord;

uniform vec2 u_resolution;
uniform vec2 u_size;

uniform vec2 u_screenPosition;
uniform vec2 u_cameraPosition;
uniform vec2 u_checkpointPosition;

uniform float u_viewRadius;
uniform float u_compression;
uniform float u_zoom;
uniform float u_checkpointRadius;

uniform float u_playerDistance;
uniform float u_time;
uniform float u_rotation;
uniform vec2 u_screenCenter;
uniform bool u_checkpointUnlocked;

out vec4 outColor;


// ============================================================
// COLORS
// ============================================================

const vec3 light_color = vec3(0.45);
const vec3 dark_color  = vec3(0.20);


// ============================================================
// SOFT CIRCLE
// ============================================================

float softCircle(float distance, float radius) {

    float edge = max(fwidth(distance), 0.1);

    return 1.0 - smoothstep(
        radius - edge,
        radius + edge,
        distance
    );
}

// ============================================================
// MAIN
// ============================================================

void main() {

    // SCREEN POSITION

    vec2 screenPosition = u_screenPosition + vec2(
        (v_texCoord.x - 0.5) * u_size.x,
        (0.5 - v_texCoord.y) * u_size.y
    );

    vec2 screenDelta = screenPosition - u_screenCenter;

    float screenRadius = length(screenDelta);
    float normalizedRadius = screenRadius / u_viewRadius;

    if (normalizedRadius >= 1.0) {
        discard;
    }


    // ========================================================
    // INVERSE CAMERA PROJECTION
    // ========================================================

    float worldDistance =
        u_compression * normalizedRadius /
        (u_zoom * (1.0 - normalizedRadius));

    vec2 worldPosition = u_cameraPosition;

    if (screenRadius > 0.0001) {
        worldPosition +=
            screenDelta / screenRadius * worldDistance;
    }

    vec2 p = worldPosition - u_checkpointPosition;

    float distance = length(p);


    // ========================================================
    // RADIAL GRADIENT
    // ========================================================

    float gradient_radius = u_checkpointRadius;
    float gradient_fade = 1.0 - smoothstep(
        0.0,
        gradient_radius,
        distance
    );
    float radial_gradient = 1.0 * pow(gradient_fade, 1.5);


    // ========================================================
    // CENTER CIRCLE
    // ========================================================

    float orbit_radius = u_checkpointRadius;
    float dot_radius = u_checkpointRadius * 0.05;
    float outline_radius = orbit_radius - dot_radius * 1.4;
    float outline_half_width = dot_radius * 0.25;
    float outline_edge = max(fwidth(distance), 0.1);
    float inner_outline = 0.5 * (
        1.0 - smoothstep(
            outline_half_width - outline_edge,
            outline_half_width + outline_edge,
            abs(distance - outline_radius)
        )
    );

    float center_radius = u_checkpointRadius * 0.2;

    float center_circle = 1.0 * softCircle(distance, center_radius);


    // ========================================================
    // ORBITING DOTS
    // ========================================================

    float rotation = u_rotation;

    float dots = 0.0;
    int dot_count = 6;

    for (int i = 0; i < dot_count; i++) {

        float angle =
            float(i) * 6.28318530718 / float(dot_count) +
            rotation +
            1.57079632679;

        vec2 dot_position = vec2(
            cos(angle),
            sin(angle)
        ) * orbit_radius;

        float dot_distance = length(p - dot_position);

        float dot_edge = max(fwidth(dot_distance) * 2.0, 0.1);
        float dot = 1.0 - smoothstep(
            dot_radius - dot_edge,
            dot_radius + dot_edge,
            dot_distance
        );

        dots = max(dots, dot);
    }


    // ============================================================
    // OUTPUT
    // ============================================================

    float inner_alpha = 0.0;

    if (u_checkpointUnlocked) {
        inner_alpha = max(max(center_circle, inner_outline), dots);
    }

    float shape_alpha = max(
        max(radial_gradient, inner_alpha),
        inner_outline
    );

    vec3 color = mix(
        dark_color,
        light_color,
        shape_alpha
    );

    float dot_highlight = u_checkpointUnlocked ? dots : 0.0;
    color = mix(color, vec3(0.4), dot_highlight );

    outColor = vec4(color, shape_alpha);
}