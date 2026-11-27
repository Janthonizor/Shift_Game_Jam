#version 300 es

precision highp float;

in vec2 v_texCoord;

uniform vec2 u_cameraPosition;
uniform float u_zoom;
uniform vec2 u_resolution;
uniform float u_compression;
uniform float u_viewRadius;

uniform float u_gridSize;


// Ripple data
uniform int u_rippleCount;
uniform vec2 u_ripplePositions[8];
uniform float u_rippleAges[8];
uniform float u_rippleSpeeds[8];
uniform float u_rippleAmplitudes[8];
uniform float u_rippleFrequencies[8];
uniform float u_rippleWidth[8];
uniform float u_rippleDurations[8];

#define MAX_BOUNDS 16

uniform int u_boundCount;
uniform vec2 u_boundPositions[MAX_BOUNDS];
uniform vec2 u_boundSizes[MAX_BOUNDS];
uniform float u_boundRadii[MAX_BOUNDS];
uniform float u_boundAngles[MAX_BOUNDS];
uniform int u_boundExternal[MAX_BOUNDS];
uniform int u_boundBehavior[MAX_BOUNDS];

out vec4 outColor;


float generateGrid(vec2 worldPosition) {

    // Convert world position into grid coordinates
    vec2 gridPosition = worldPosition / u_gridSize;

    // Distance to nearest grid line
    vec2 gridDistance = abs(
        fract(gridPosition - 0.5) - 0.5
    );

    // Distance to the nearest vertical or horizontal line
    float distanceToLine = min(
        gridDistance.x,
        gridDistance.y
    );

    // Smoothly blend grid lines into square interiors
    float grid = smoothstep(
        1.0,
        0.0,
        distanceToLine
    );

    return (1.0 - grid) * 0.5;
}


// Calculate and accumulate all radial ripple displacements
vec2 distortWorldPosition(vec2 worldPosition) {

    vec2 totalDisplacement = vec2(0.0);

    for (int i = 0; i < 8; i++) {

        if (i >= u_rippleCount) {
            break;
        }

        float age = u_rippleAges[i];
        float duration = u_rippleDurations[i];

        if (age >= duration || duration <= 0.0) {
            continue;
        }

        vec2 radialOffset =
            worldPosition - u_ripplePositions[i];

        float distanceFromOrigin = length(radialOffset);

        if (distanceFromOrigin < 0.001) {
            continue;
        }

        vec2 radialDirection =
            radialOffset / distanceFromOrigin;

        // Position of the propagating wavefront.
        float waveRadius = u_rippleSpeeds[i] * age;

        // Distance behind the wavefront.
        float waveDistance = waveRadius - distanceFromOrigin;

        float width = max(u_rippleWidth[i], 0.001);

        // Oscillations travel outward with the wavefront.
        float phase =
            waveDistance * u_rippleFrequencies[i];

        float wave = sin(phase);

        // Keep the wave concentrated around its moving front.
        float envelope = exp(
            -pow(waveDistance / width, 2.0)
        );

        // Fade the wave as it ages.
        float life = clamp(
            1.0 - age / duration,
            0.0,
            1.0
        );

        float temporalEnvelope = life * life;

        float displacement =
            wave *
            envelope *
            temporalEnvelope *
            u_rippleAmplitudes[i];

        totalDisplacement +=
            radialDirection * displacement;
    }

    return worldPosition + totalDisplacement;
}

float roundedBoxDistance(
    vec2 worldPosition,
    vec2 center,
    vec2 size,
    float radius,
    float angle
){
    // Transform into the rounded box's local coordinate space.
    float c = cos(angle);
    float s = sin(angle);

    vec2 p = worldPosition - center;

    p = vec2(
        c * p.x + s * p.y,
       -s * p.x + c * p.y
    );

    vec2 halfSize = size * 0.5;

    vec2 q = abs(p) - (halfSize - radius);

    return length(max(q, 0.0))
        + min(max(q.x, q.y), 0.0)
        - radius;
}


// ====================================================
// INDIVIDUAL BOUND DISTANCE
// ====================================================

float getBoundDistance(int i, vec2 worldPosition) {

    return roundedBoxDistance(
        worldPosition,
        u_boundPositions[i],
        u_boundSizes[i],
        u_boundRadii[i],
        u_boundAngles[i]
    );
}



float getMasterBoundsMask(vec2 worldPosition) {

    if (u_boundCount <= 0) {
        return 0.0;
    }

    float sdf = getBoundDistance(0, worldPosition);

    float edgeWidth = max(fwidth(sdf), 0.001);

    if (u_boundExternal[0] == 1) {

        return 1.0 - smoothstep(
            -edgeWidth,
            edgeWidth,
            sdf
        );

    }

    return smoothstep(
        -edgeWidth,
        edgeWidth,
        sdf
    );
}


// ====================================================
// CAPTURE BOUND VISUAL
// ====================================================

float getCaptureLighting(vec2 worldPosition) {

    float lighting = 0.0;

    for (int i = 1; i < MAX_BOUNDS; i++) {

        if (i >= u_boundCount) {
            break;
        }

        if (u_boundBehavior[i] != 2) {
            continue;
        }

        float sdf = getBoundDistance(i, worldPosition);

        // Positive distance points toward the playable side.
        float playableDistance =
            u_boundExternal[i] == 1 ? -sdf : sdf;

        float edgeWidth = max(fwidth(sdf), 0.001);

        // Darken only a narrow region immediately inside the capture boundary.
        float interior = 1.0 - smoothstep(
            edgeWidth,
            100.0,
            playableDistance
        );

        float darkening = 0.05 * interior;

        // Bright, soft boundary on the playable side.
        float boundary = exp(
            -pow(playableDistance / 18.0, 2.0)
        );

        float brightness = 0.22 * boundary;

        lighting += brightness - darkening;
    }

    return lighting;
}

// ====================================================
// REFLECT BOUND VISUAL
// ====================================================

float getReflectLighting(vec2 worldPosition) {

    float lighting = 0.0;

    for (int i = 1; i < MAX_BOUNDS; i++) {

        if (i >= u_boundCount) break;

        if (u_boundBehavior[i] != 1 || u_boundExternal[i] == 1) {
            continue;
        }

        float sdf = getBoundDistance(i, worldPosition);

        // Interior brightening.
        float inside = 1.0 - smoothstep(-100.0, 0.0, sdf);

        // Boundary glow, restricted to the inside.
        float boundaryGlow = exp(-pow(sdf / 12.0, 2.0)) * step(sdf, 0.0);

        // Crisp inner edge.
        float hardBoundary = 1.0 - smoothstep(
            -3.0,
            0.0,
            sdf
        );

        lighting += 0.08 * inside;
        lighting += 0.12 * boundaryGlow;
        lighting += 0.12 * hardBoundary;
    }

    return lighting;
}

float getMasterBoundLighting(vec2 worldPosition) {

    float sdf = getBoundDistance(0, worldPosition);

    // Positive distance points outside the master bound.
    float playableDistance =
        u_boundExternal[0] == 1 ? -sdf : sdf;

    // Boundary glow on the playable side.
    float boundaryGlow =
        exp(-pow(playableDistance / 20.0, 2.0))
        * step(0.0, playableDistance);

    // Crisp boundary edge.
    float hardBoundary =
        1.0 - smoothstep(-3.0, 0.0, playableDistance);

    return 0.12 * boundaryGlow + 0.12 * hardBoundary;
}


void main() {

    vec2 screenCenter = u_resolution * 0.5;

    vec2 screenPosition = vec2(
        gl_FragCoord.x,
        u_resolution.y - gl_FragCoord.y
    );

    vec2 offset = screenPosition - screenCenter;
    float screenRadius = length(offset);

    float backgroundValue = 0.0;

    if (screenRadius < u_viewRadius) {

        float normalizedRadius = screenRadius / u_viewRadius;

        float worldDistance =
            u_compression * normalizedRadius /
            (u_zoom * (1.0 - normalizedRadius));

        vec2 worldPosition = u_cameraPosition;

        if (screenRadius > 0.0) {
            worldPosition += normalize(offset) * worldDistance;
        }

        

        // Distort the world coordinates before generating the grid.
        vec2 distortedPosition =
            distortWorldPosition(worldPosition);

        // Bound 0 clips everything.
        float masterMask =
            getMasterBoundsMask(worldPosition);

        // Capture bounds add their own visual effects.
        float captureLighting =
            getCaptureLighting(worldPosition);

        float reflectLighting =
            getReflectLighting(worldPosition);

        float masterLighting = 
            getMasterBoundLighting(worldPosition);

        float grid =
            generateGrid(distortedPosition);

        backgroundValue =
            (grid + captureLighting + reflectLighting + masterLighting)
            * masterMask;
    }

    // Projection boundary
    float boundaryThickness = 3.0;
    float boundarySoftness = 6.0;

    float boundary = 1.0 - smoothstep(
        boundaryThickness - boundarySoftness,
        boundaryThickness + boundarySoftness,
        abs(screenRadius - u_viewRadius)
    );

    float boundaryValue = 0.3;

    float finalValue = mix(
        backgroundValue,
        boundaryValue,
        boundary
    );

    outColor = vec4(
        vec3(finalValue),
        max(step(screenRadius, u_viewRadius), boundary)
    );
}
