#version 300 es

precision highp float;

in vec2 v_texCoord;

uniform vec2 u_resolution;
uniform float u_starAnimationTimer;

uniform float u_completionStar;
uniform float u_orbMasteryStar;
uniform float u_speedStar;

out vec4 outColor;


float sdStar5(vec2 p, float radius, float innerRadius) {

    const float TAU = 6.28318530718;

    float angle = atan(p.y, p.x);
    float r = length(p);

    float sector = TAU / 5.0;

    angle = mod(angle + 1.57079632679 + sector / 2.0, sector)
          - sector / 2.0;

    float edgeAngle = abs(angle);

    float edgeRadius = radius * innerRadius /
        (innerRadius * cos(edgeAngle) +
         radius * sin(sector / 2.0 - edgeAngle));

    return r - edgeRadius;
}

void main() {

    vec2 screenPosition = gl_FragCoord.xy;

    float screenScale = min(
        u_resolution.x,
        u_resolution.y
    );

    vec3 backgroundColor = vec3(0.025, 0.025, 0.05);

    vec3 color = backgroundColor;

    float starSize = screenScale * 0.075;
    float starSpacing = screenScale * 0.22;

    float gradientWidth = 0.2;

    for (int i = 0; i < 3; i++) {

        float offset = (float(i) - 1.0) * starSpacing;

        vec2 starCenter =
            u_resolution * 0.5 +
            vec2(offset, 0.0);

        vec2 p = (screenPosition - starCenter) / starSize;

        // Outer star boundary.
        float distance = sdStar5(
            p,
            1.0,
            0.45
        );

        // Gradient on both sides of the boundary.
        float gradient = 1.0 - smoothstep(
            0.0,
            gradientWidth,
            abs(distance)
        );

        float boundaryValue = pow(gradient, 1.5) * 0.4;


        // Select the result associated with this star.
        float starResult = 0.0;

        if (i == 0) {
            starResult = u_completionStar;
        }
        else if (i == 1) {
            starResult = u_orbMasteryStar;
        }
        else {
            starResult = u_speedStar;
        }


        // Sequential animation.
        float starStart = float(i) * 0.5;

        float fillProgress = smoothstep(
            starStart,
            starStart + 0.5,
            u_starAnimationTimer
        );

        // Grow from zero to 50% of the outer star.
        float innerScale = 0.75 * fillProgress * starResult;


        // Calculate the outer star's radial boundary.
        float sector = 6.28318530718 / 5.0;

        float angle = atan(p.y, p.x);

        angle = mod(
            angle + 1.57079632679 + sector / 2.0,
            sector
        ) - sector / 2.0;

        float edgeAngle = abs(angle);

        float boundaryRadius = 0.45 /
            (
                0.45 * cos(edgeAngle) +
                sin(sector / 2.0 - edgeAngle)
            );

        float radialPosition = length(p) / boundaryRadius;


        // Internal star fades from 0.3 at center to 0.0 at edge.
        float innerValue = 0.0;

        if (innerScale > 0.001) {

            float innerGradient = 1.0 - smoothstep(
                0.0,
                innerScale,
                radialPosition
            );

            innerValue = innerGradient * 0.4;
        }


        // Combine boundary and internal star.
        float starValue = max(
            boundaryValue,
            innerValue
        );

        color = max(
            color,
            vec3(starValue)
        );
    }

    outColor = vec4(color, 1.0);
}
