#version 300 es
precision highp float;

out vec4 outColor;

uniform vec2 u_resolution;
uniform float u_viewRadius;
uniform float u_timerProgress;

uniform int u_completionStarState;
uniform int u_orbMasteryStarState;
uniform int u_speedStarState;

const float PI = 3.14159265359;
const float TAU = 6.28318530718;

float starShape(vec2 p, float outerRadius, float innerRadius) {

    float angle = atan(p.y, p.x);
    float r = length(p);

    float sector = TAU / 5.0;

    angle = mod(
        angle + PI / 2.0 + sector / 2.0,
        sector
    ) - sector / 2.0;

    float boundaryAngle = atan(
        outerRadius * sin(sector / 2.0),
        outerRadius * cos(sector / 2.0) - innerRadius
    );

    float edgeAngle = abs(angle);

    float edgeRadius = outerRadius * innerRadius /
        (
            innerRadius * cos(edgeAngle) +
            outerRadius * sin(sector / 2.0 - edgeAngle)
        );

    return r - edgeRadius;
}

void main() {
    vec2 center = u_resolution * 0.5;
    vec2 p = gl_FragCoord.xy - center;

    float alpha = 0.0;
    vec3 color = vec3(0.0);

    // --------------------------------------------
    // TIMER RING
    // --------------------------------------------

    float radius = u_viewRadius - 18.0;
    float distanceFromCenter = length(p);
    float ringDistance = abs(distanceFromCenter - radius);

    // Thin background ring.
    float ringThickness = 1.5;

    float ringAlpha = 1.0 - smoothstep(
        ringThickness - 0.5,
        ringThickness + 0.5,
        ringDistance
    );

    color = vec3(0.22);
    alpha = ringAlpha * 0.45;

    // Angle starts at the top and increases clockwise.
    float angle = mod(atan(p.x, p.y) + TAU, TAU);

    float progress = clamp(u_timerProgress, 0.0, 1.0);
    float timerFinished = step(1.0, u_timerProgress);
    float progressAngle = progress * TAU;

    // Subtle gradient around the active progress boundary.
    float gradientWidth = 0.18;

    float angleDistance = abs(angle - progressAngle);
    angleDistance = min(angleDistance, TAU - angleDistance);

    float gradient = 1.0 - smoothstep(
        0.0,
        gradientWidth,
        angleDistance
    );

    // Thin progress line.
    float progressThickness = 1.5;

    float progressAlpha = 1.0 - smoothstep(
        progressThickness - 0.5,
        progressThickness + 0.5,
        ringDistance
    );

    // Combine the progress arc and its gradient.
    float activeAlpha = progressAlpha * 0.9;

    float glowAlpha = gradient * ringAlpha * 0.35;

    float timerAlpha = max(activeAlpha, glowAlpha);

    if (angle <= progressAngle) {
        float arcAlpha = progressAlpha * 0.9;

        if (arcAlpha > alpha) {
            color = vec3(0.95, 0.72, 0.24);
            alpha = arcAlpha;
        }
    }

    // Progress arc.
    if (angle <= progressAngle && progressAlpha > alpha) {
        color = vec3(0.95, 0.72, 0.24);
        alpha = progressAlpha * 0.9;
    }

    color *= mix(1.0, 0.65, timerFinished);

    

    // --------------------------------------------
    // THREE RESULT STARS
    // --------------------------------------------

    float starScale = u_viewRadius / 400.0;
    float starY = u_viewRadius - 18.0 - 47.0 * starScale;

    for (int i = 0; i < 3; i++) {
        float starX = float(i - 1) * 42.0 * starScale;

        vec2 starPosition = vec2(starX, starY);

        float d = starShape(
            p - starPosition,
            14.0 * starScale,
            6.0 * starScale
        );

        int state = 0;

        if (i == 0) state = u_completionStarState;
        if (i == 1) state = u_orbMasteryStarState;
        if (i == 2) state = u_speedStarState;

        // Soft edge width.
        float edgeWidth = 2.5 * starScale;
        float aa = max(fwidth(d), 0.75);

        // Thick outline with soft inner and outer edges.
        float outlineAlpha =
            1.0 - smoothstep(
                edgeWidth - aa,
                edgeWidth + aa,
                abs(d)
            );

        // Filled star with a soft perimeter.
        float fillAlpha =
            1.0 - smoothstep(-aa, aa, d);

        vec3 starColor = state == 0
            ? vec3(0.30)
            : vec3(1.0, 0.78, 0.25);

        float starAlpha = 0.0;

        if (state == 0) {
            starAlpha = outlineAlpha * 0.45;
        }
        else if (state == 1) {
            starAlpha = outlineAlpha * 0.95;
        }
        else if (state == 2) {
            starAlpha = fillAlpha * 0.95;
        }

        if (starAlpha > alpha) {
            color = starColor;
            alpha = starAlpha;
        }
    }

    outColor = vec4(color * 0.5, alpha);
}
