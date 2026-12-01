#version 300 es

precision highp float;

in vec2 v_texCoord;

uniform vec2 u_resolution;
uniform vec2 u_screenPosition;
uniform vec2 u_size;
uniform vec2 u_cameraPosition;

uniform float u_zoom;
uniform float u_compression;
uniform float u_viewRadius;
uniform int u_pointCount;
uniform vec2 u_pointPositions[32];
uniform float u_playerRadius;
uniform float u_smoothness;
uniform int u_previewClipEnabled;
uniform vec2 u_previewClipCenter;
uniform float u_previewClipRadius;

out vec4 outColor;

float smoothMin(float a, float b, float k) {
    float h = max(k - abs(a - b), 0.0) / k;
    return min(a, b) - h * h * k * 0.25;
}

vec2 screenToWorld(vec2 screenPosition) {
    vec2 screenDelta = screenPosition - u_resolution * 0.5;
    float screenRadius = length(screenDelta);
    float normalizedRadius = screenRadius / u_viewRadius;

    if (normalizedRadius >= 1.0) {
        return vec2(1e20);
    }

    float worldDistance =
        u_compression * normalizedRadius /
        (u_zoom * (1.0 - normalizedRadius));

    vec2 worldPosition = u_cameraPosition;

    if (screenRadius > 0.0001) {
        worldPosition += screenDelta / screenRadius * worldDistance;
    }

    return worldPosition;
}

void main() {
    vec2 screenPosition = u_screenPosition + vec2(
        v_texCoord.x,
        1.0 - v_texCoord.y
    ) * u_size;

    if (
        u_previewClipEnabled == 1 &&
        length(screenPosition - u_previewClipCenter) > u_previewClipRadius
    ) {
        discard;
    }

    vec2 worldPosition = screenToWorld(screenPosition);

    if (worldPosition.x > 1e19) {
        discard;
    }

    float pathSDF = 1e20;
    float closestSegmentSDF = 1e20;
    float pathRadius = u_playerRadius;
    bool hasSegment = false;

    for (int i = 0; i < 31; i++) {
        if (i + 1 >= u_pointCount) {
            break;
        }

        vec2 start = u_pointPositions[i];
        vec2 segment = u_pointPositions[i + 1] - start;
        float segmentLengthSquared = dot(segment, segment);

        if (segmentLengthSquared <= 0.000001) {
            continue;
        }

        float alongSegment = clamp(
            dot(worldPosition - start, segment) / segmentLengthSquared,
            0.0,
            1.0
        );
        vec2 closestPoint = start + segment * alongSegment;

        float startRadius =
            u_playerRadius *
            (1.0 - float(i) / float(u_pointCount - 1));
        float endRadius =
            u_playerRadius *
            (1.0 - float(i + 1) / float(u_pointCount - 1));
        float radius = mix(startRadius, endRadius, alongSegment);

        float segmentSDF =
            length(worldPosition - closestPoint) - radius;

        if (segmentSDF < closestSegmentSDF) {
            closestSegmentSDF = segmentSDF;
            pathRadius = radius;
        }

        pathSDF = hasSegment
            ? smoothMin(pathSDF, segmentSDF, u_smoothness)
            : segmentSDF;
        hasSegment = true;
    }

    if (!hasSegment) {
        pathSDF =
            length(worldPosition - u_pointPositions[0]) -
            u_playerRadius;
    }

    if (pathSDF >= 0.0) {
        discard;
    }

    float gradient = clamp(
        -pathSDF / max(pathRadius, 0.0001),
        0.0,
        1.0
    );
    float intensity = 0.4 * smoothstep(0.0, 1.0, gradient);

    outColor = vec4(vec3(intensity), 1.0);
}
