#version 300 es

precision highp float;

uniform vec2 u_resolution;

uniform int u_levelCount;
uniform int u_levelUnlocked[32];
uniform int u_levelCompleted[32];
uniform int u_levelRecord[32];

uniform vec2 u_cameraPosition;
uniform float u_zoom;
uniform float u_compression;
uniform float u_viewRadius;

uniform float u_levelSpacing;

out vec4 fragColor;

float smin(float a, float b, float k) {
    float h = max(k - abs(a - b), 0.0) / k;
    return min(a, b) - h * h * k * 0.25;
}

float drawDot(vec2 p, vec2 center, float radius) {

    return 1.0 - smoothstep(
        radius - 0.002,
        radius + 0.002,
        length(p - center)
    );

}


// Circle

float sdCircle(vec2 p, float r) {
    return length(p) - r;
}


// Box

float sdBox(vec2 p, vec2 b) {
    vec2 d = abs(p) - b;

    return length(max(d, 0.0))
         + min(max(d.x, d.y), 0.0);
}


// Rounded box

float sdRoundedBox(vec2 p, vec2 b, float r) {
    vec2 q = abs(p) - b + r;

    return length(max(q, 0.0))
         + min(max(q.x, q.y), 0.0) - r;
}


// Line segment

float sdSegment(vec2 p, vec2 a, vec2 b, float r) {
    vec2 pa = p - a;
    vec2 ba = b - a;

    float h = clamp(
        dot(pa, ba) / dot(ba, ba),
        0.0,
        1.0
    );

    return length(pa - ba * h) - r;
}


// Padlock body and shackle

float sdLock(vec2 p) {

    // Semicircular shackle
    float outer = sdCircle(
        p - vec2(0.0, -0.3),
        0.35
    );

    float inner = sdCircle(
        p - vec2(0.0, -0.3),
        0.2
    );

    float ring = max(outer, -inner);

    // Clip the bottom half
    float shackle = max(ring, 0.4 + p.y);

    // Vertical connecting lines
    float leftSide = sdSegment(
        p,
        vec2(-0.28, -0.4),
        vec2(-0.28, 0.4),
        0.08
    );

    float rightSide = sdSegment(
        p,
        vec2(0.28, -0.4),
        vec2(0.28, 0.4),
        0.08
    );

    // Lock body
    float body = sdRoundedBox(
        p - vec2(0.0, 0.25),
        vec2(0.5, 0.35),
        0.08
    );

    float sides = smin(leftSide, rightSide, 0.04);
    float upper = smin(shackle, sides, 0.04);

    return smin(body, upper, 0.04);
}


// Draw a gradient-filled circle

float drawCircle(vec2 position, vec2 center, float radius) {

    float distanceFromCenter = length(position - center);

    return 1.0 - smoothstep(
        0.0,
        radius,
        distanceFromCenter
    );
}

//star

float sdStar5(vec2 p, float radius, float innerRadius) {

    const float PI = 3.14159265359;
    const float TAU = 6.28318530718;

    float angle = atan(-p.y, p.x);
    float r = length(p);

    float sector = TAU / 5.0;

    angle = mod(angle + PI / 2.0 + sector / 2.0, sector)
          - sector / 2.0;

    float outer = radius;
    float inner = innerRadius;

    float boundaryAngle = atan(
        outer * sin(sector / 2.0),
        outer * cos(sector / 2.0) - inner
    );

    float edgeAngle = abs(angle);

    float edgeRadius = outer * inner /
        (inner * cos(edgeAngle) + outer * sin(sector / 2.0 - edgeAngle));

    return r - edgeRadius;
}


void main() {

    // Circular menu boundary

    vec2 screenCenter = u_resolution * 0.5;

    vec2 screenPosition = vec2(
        gl_FragCoord.x,
        u_resolution.y - gl_FragCoord.y
    );

    float distanceFromCenter = length(
        screenPosition - screenCenter
    );

    if (distanceFromCenter > u_viewRadius) {
        discard;
    }


    // Background gradient

    float distanceFromEdge =
        u_viewRadius - distanceFromCenter;

    float gradient = smoothstep(
        0.0,
        20.0,
        distanceFromEdge
    );

    float shade = mix(
        0.0,
        0.1,
        gradient
    );


    // Level masks
    vec3 scoreColor = vec3(0.0);

    float levelMask = 0.0;
    float lockMask = 0.0;
    float starMask = 0.0;
    float scoreMask = 0.0;


    // Level circles


    for (int i = 0; i < u_levelCount; i++) {

        // World position
        vec2 worldPosition = vec2(
            float(i) * u_levelSpacing,
            0.0
        );

        // Camera-relative position
        vec2 delta = worldPosition - u_cameraPosition;
        float distance = length(delta);

        // Radial camera projection
        float scaledDistance = distance * u_zoom;

        float denominator =
            scaledDistance + u_compression;

        float screenRadius =
            u_viewRadius *
            scaledDistance /
            denominator;

        float projectionScale =
            screenRadius / max(distance, 0.0001);

        vec2 projectedPosition =
            screenCenter + delta * projectionScale;

        // Radial projection scale
        float radialScale =
            u_viewRadius *
            u_zoom *
            u_compression /
            (denominator * denominator);

        // Circle size
        float circleRadius = 300.0 * radialScale;

        // Fade near projection boundary
        float visibility = 1.0 - smoothstep(
            u_viewRadius * 0.95,
            u_viewRadius,
            screenRadius
        );

        // Draw circle
        float circle = drawCircle(
            screenPosition,
            projectedPosition,
            circleRadius
        );

        levelMask = max(
            levelMask,
            circle * visibility
        );

        // Normalize icon coordinates
        vec2 iconPosition =
            (screenPosition - projectedPosition) /
            max(circleRadius * 0.75, 0.001);

        // Check whether this level is locked
        if (u_levelUnlocked[i] == 0) {

            float lockDistance = sdLock(iconPosition);

            float edgeWidth = 8.0 / 112.5;

            float lock = 1.0 - smoothstep(
                0.0,
                edgeWidth,
                lockDistance
            );

            lockMask = max(
                lockMask,
                lock * visibility
            );
        }

        // ========================================================
        // COMPLETION STAR
        // ========================================================

        if (u_levelCompleted[i] == 1) {

            float starDistance = sdStar5(
                iconPosition,
                0.375,
                0.18
            );

            float edgeWidth = max(fwidth(starDistance), 0.002);

            float star = 1.0 - smoothstep(
                0.0,
                edgeWidth,
                starDistance
            );

            starMask = max(
                starMask,
                star * visibility
            );
        }

        // ========================================================
        // LEVEL SCORE DOTS
        // ========================================================

        // Only display when camera is focused on this level.
        if (distance * u_zoom < u_viewRadius * 0.4 &&
            u_levelRecord[i] > 0) {

            float dotRadius = 0.035;
            float dotSpacing = 0.11;

            for (int j = 0; j < 3; j++) {

                if (j >= u_levelRecord[i]) {
                    break;
                }

                // Center the dots horizontally.
                float y = (
                    float(j) -
                    (float(u_levelRecord[i]) - 1.0) * 0.5
                ) * dotSpacing;

                vec2 dotCenter = vec2(0.0, y);
                float dotDistance = length(iconPosition - dotCenter);

                float dot = 1.0 - smoothstep(
                    dotRadius - 0.002,
                    dotRadius + 0.002,
                    dotDistance
                );

                // Identical radial gradient for every dot.
                float brightness = mix(
                    0.5,
                    0.16,
                    smoothstep(0.0, dotRadius, dotDistance)
                );

                scoreColor = mix(
                    scoreColor,
                    vec3(brightness),
                    dot
                );

                float fade = 1.0 - smoothstep(
                    0.0,
                    u_viewRadius * 0.4,
                    distance * u_zoom
                );

                scoreMask = max(scoreMask, dot * fade);
            }
        }
    }


    // Final color

    vec3 backgroundColor = vec3(shade);
    vec3 iconColor = vec3(0.4);

    vec3 finalColor = mix(
        backgroundColor,
        iconColor,
        levelMask
    );


    // Lock color

    vec3 lockColor = vec3(0.16);
    vec3 starColor = vec3(0.16);


    finalColor = mix(
        finalColor,
        lockColor,
        lockMask
    );

    finalColor = mix(
        finalColor,
        starColor,
        starMask
    );


    // Level score dots

    finalColor = mix(
        finalColor,
        scoreColor,
        scoreMask
    );


    fragColor = vec4(finalColor, 1.0);
}
