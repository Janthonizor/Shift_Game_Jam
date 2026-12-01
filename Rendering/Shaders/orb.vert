#version 300 es
precision highp float;

in vec2 a_position;
in vec2 a_texCoord;

// Per-instance attributes
in vec2 a_orbPosition;
in float a_orbRadius;
in float a_orbActive;
in float a_orbSpinAngle;
in float a_orbInteractionCount;

// Camera uniforms
uniform vec2 u_resolution;
uniform vec2 u_cameraPosition;
uniform vec2 u_screenCenter;

uniform float u_viewRadius;
uniform float u_compression;
uniform float u_zoom;
uniform float u_orbBoundPadding;

// Fragment inputs
out vec2 v_texCoord;
out vec2 v_screenPosition;

flat out vec2 v_orbPosition;
flat out float v_orbRadius;
flat out float v_orbActive;
flat out float v_orbAlignment;
flat out float v_orbSpinAngle;
flat out float v_orbInteractionCount;

void main() {

    // Distance from camera to orb
    vec2 delta = a_orbPosition - u_cameraPosition;
    float distance = length(delta);

    // Radial camera projection
    float projectedDistance =
        u_viewRadius * distance * u_zoom /
        (distance * u_zoom + u_compression);

    vec2 screenPosition = u_screenCenter;

    if (distance > 0.0001) {
        screenPosition +=
            delta / distance * projectedDistance;
    }

    // Conservative screen-space orb bounds
    float minDistance = max(0.0, distance - a_orbRadius);

    float screenScale =
        u_viewRadius * u_zoom /
        (minDistance * u_zoom + u_compression);

    float screenRadius =
        a_orbRadius * screenScale + u_orbBoundPadding;

    // Shared quad coordinates are -0.5 to +0.5
    vec2 pixelPosition = screenPosition +
        vec2(a_position.x, -a_position.y) *
        (screenRadius * 2.0);

    // Convert to clip space
    vec2 clipSpace =
        (pixelPosition / u_resolution) * 2.0 - 1.0;

    gl_Position = vec4(
        clipSpace.x,
        -clipSpace.y,
        0.0,
        1.0
    );

    // Pass data to fragment shader
    v_texCoord = a_texCoord;
    v_screenPosition = pixelPosition;

    v_orbPosition = a_orbPosition;
    v_orbRadius = a_orbRadius;
    v_orbActive = a_orbActive;
    v_orbSpinAngle = a_orbSpinAngle;
    v_orbInteractionCount = a_orbInteractionCount;
}
