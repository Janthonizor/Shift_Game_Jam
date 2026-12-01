#version 300 es

precision highp float;

uniform vec2 u_resolution;

uniform vec2 u_cameraPosition;
uniform float u_zoom;
uniform float u_compression;
uniform float u_viewRadius;

uniform int u_sliderCount;

uniform vec2 u_sliderPositions[8];
uniform float u_sliderValues[8];
uniform float u_sliderLengths[8];
uniform float u_sliderThickness;

uniform int u_selectedSetting;
uniform float u_iconOpacity;

uniform int u_hoveredSlider;
uniform int u_activeSlider;

uniform int u_toggleCount;
uniform vec2 u_togglePositions[8];
uniform float u_toggleValues[8];
uniform float u_toggleSizes[8];

uniform vec2 u_skinSelectorPosition;
uniform int u_skinSelectorActive;
uniform float u_skinSelectorButtonOffset;
uniform float u_skinSelectorButtonRadius;
uniform float u_skinSelectorPreviewRadius;
uniform int u_skinSelectorUnlocked;
uniform int u_skinSelectorEquipped;
uniform int u_skinTransitionActive;
uniform float u_skinTransitionFromOffset;
uniform float u_skinTransitionToOffset;
uniform int u_skinTransitionFromLocked;
uniform int u_skinTransitionToLocked;

out vec4 fragColor;


// ========================================================
// ICON DISTANCE FUNCTIONS
// ========================================================

float smin(float a, float b, float k) {
    float h = max(k - abs(a - b), 0.0) / k;
    return min(a, b) - h * h * k * 0.25;
}

float sdCircle(vec2 p, float radius) {
    return length(p) - radius;
}

float sdSegment(vec2 p, vec2 a, vec2 b, float radius) {
    vec2 pa = p - a;
    vec2 ba = b - a;

    float h = clamp(
        dot(pa, ba) / dot(ba, ba),
        0.0,
        1.0
    );

    return length(pa - ba * h) - radius;
}

float sdBox(vec2 p, vec2 halfSize) {
    vec2 d = abs(p) - halfSize;

    return length(max(d, 0.0))
         + min(max(d.x, d.y), 0.0);
}

float sdRoundedBox(vec2 p, vec2 halfSize, float radius) {
    vec2 q = abs(p) - halfSize + radius;

    return length(max(q, 0.0))
         + min(max(q.x, q.y), 0.0) - radius;
}

float sdEllipse(vec2 p, vec2 radius) {
    float k0 = length(p / radius);
    float k1 = length(p / (radius * radius));

    return k0 * (k0 - 1.0) / max(k1, 0.0001);
}

float sdLock(vec2 p) {
    float outer = sdCircle(
        p - vec2(0.0, -0.3),
        0.35
    );

    float inner = sdCircle(
        p - vec2(0.0, -0.3),
        0.2
    );

    float ring = max(outer, -inner);
    float shackle = max(ring, 0.4 + p.y);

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

    float body = sdRoundedBox(
        p - vec2(0.0, 0.25),
        vec2(0.5, 0.35),
        0.08
    );

    float sides = smin(leftSide, rightSide, 0.04);
    float upper = smin(shackle, sides, 0.04);

    return smin(body, upper, 0.04);
}


// ========================================================
// ICONS
// ========================================================

// Speaker / master volume

float sdSpeaker(vec2 p) {
    float smoothing = 0.06;
    float body = sdBox(
        p - vec2(-0.25, 0.0),
        vec2(0.12, 0.22)
    );

    float cone = sdSegment(
        p,
        vec2(-0.12, -0.22),
        vec2(0.20, -0.42),
        0.055
    );

    float cone2 = sdSegment(
        p,
        vec2(-0.12, 0.22),
        vec2(0.20, 0.42),
        0.055
    );

    float front = sdSegment(
        p,
        vec2(0.25, -0.42),
        vec2(0.25, 0.42),
        0.055
    );

    return smin(
        body,
        smin(cone, smin(cone2, front, smoothing), smoothing),
        smoothing
    );
}

// music note / music volume

float sdMusicNote(vec2 p) {
    float smoothing = 0.09;
    // --------------------------------
    // First note head
    // --------------------------------

    vec2 head1 = p - vec2(-0.28, 0.25);

    float angle = -0.35;

    head1 = vec2(
        cos(angle) * head1.x - sin(angle) * head1.y,
        sin(angle) * head1.x + cos(angle) * head1.y
    );

    float noteHead1 = sdEllipse(
        head1,
        vec2(0.18, 0.11)
    );

    // --------------------------------
    // Second note head
    // --------------------------------

    vec2 head2 = p - vec2(0.28, 0.25);

    head2 = vec2(
        cos(angle) * head2.x - sin(angle) * head2.y,
        sin(angle) * head2.x + cos(angle) * head2.y
    );

    float noteHead2 = sdEllipse(
        head2,
        vec2(0.18, 0.11)
    );

    // --------------------------------
    // Stems
    // --------------------------------

    float stem1 = sdSegment(
        p,
        vec2(-0.12, 0.20),
        vec2(-0.12, -0.40),
        0.045
    );

    float stem2 = sdSegment(
        p,
        vec2(0.44, 0.20),
        vec2(0.44, -0.40),
        0.045
    );

    // --------------------------------
    // Connecting beam
    // --------------------------------

    float beam = sdSegment(
        p,
        vec2(-0.12, -0.40),
        vec2(0.44, -0.40),
        0.065
    );

    return smin(
        smin(noteHead1, noteHead2, smoothing),
        smin(stem1, smin(stem2, beam, smoothing), smoothing),
        smoothing
    );
}

//SFX volume

float sdSoundWaves(vec2 p) {

    float point = sdCircle(p, 0.08);

    float wave1 = abs(
        length(p - vec2(-0.05, 0.0)) - 0.42
    ) - 0.045;

    float wave2 = abs(
        length(p - vec2(-0.05, 0.0)) - 0.62
    ) - 0.045;

    wave1 = max(wave1, -p.x + 0.05);
    wave2 = max(wave2, -p.x + 0.05);

    return min(point, min(wave1, wave2));
}





// ========================================================
// VISUAL SETTINGS
// ========================================================

const float EDGE_SOFTNESS = 6.0;
const float OUTLINE_THICKNESS = 3.0;


// ========================================================
// CAMERA PROJECTION
// ========================================================

vec2 projectWorld(vec2 worldPosition) {

    vec2 screenCenter = u_resolution * 0.5;

    vec2 delta = worldPosition - u_cameraPosition;

    float distanceFromCamera = length(delta);

    if (distanceFromCamera < 0.0001) {
        return screenCenter;
    }

    float scaledDistance = distanceFromCamera * u_zoom;

    float screenRadius =
        u_viewRadius *
        scaledDistance /
        (scaledDistance + u_compression);

    float scale = screenRadius / distanceFromCamera;

    return screenCenter + delta * scale;
}

float getRadialScale(vec2 worldPosition) {

    float distanceFromCamera = length(
        worldPosition - u_cameraPosition
    );

    float scaledDistance = distanceFromCamera * u_zoom;

    float denominator =
        scaledDistance + u_compression;

    return
        u_viewRadius *
        u_zoom *
        u_compression /
        (denominator * denominator);
}


// ========================================================
// SOFT EDGE
// ========================================================

float softEdge(float distance, float softness) {

    return 1.0 - smoothstep(
        -softness,
        softness,
        distance
    );
}

float drawLockedSkinPreview(
    vec2 screenPosition,
    vec2 skinCenter,
    float circleRadius,
    vec2 windowCenter,
    float windowRadius
) {
    float circle = softEdge(
        length(screenPosition - skinCenter) - circleRadius,
        EDGE_SOFTNESS
    );

    vec2 iconPosition = (screenPosition - skinCenter) /
        max(circleRadius * 0.75, 0.001);
    float iconDistance = sdLock(iconPosition);
    float lock = 1.0 - smoothstep(
        0.0,
        8.0 / 112.5,
        iconDistance
    );

    float window = softEdge(
        length(screenPosition - windowCenter) - windowRadius,
        1.0
    );

    return circle * (1.0 - lock) * window;
}


// ========================================================
// SHAPES
// ========================================================

float drawRoundedBox(
    vec2 p,
    vec2 center,
    vec2 halfSize,
    float cornerRadius,
    float softness
) {

    float distance = sdRoundedBox(
        p - center,
        halfSize,
        cornerRadius
    );

    return softEdge(distance, softness);
}


float drawRoundedBoxOutline(
    vec2 p,
    vec2 center,
    vec2 halfSize,
    float cornerRadius,
    float thickness,
    float softness
) {

    float distance = sdRoundedBox(
        p - center,
        halfSize,
        cornerRadius
    );

    float outer = softEdge(distance, softness);

    float inner = softEdge(
        distance + thickness,
        softness
    );

    return clamp(outer - inner, 0.0, 1.0);
}


float sdMobilePhone(vec2 p) {
    float body = sdRoundedBox(
        p,
        vec2(0.27, 0.45),
        0.07
    );

    float screen = sdRoundedBox(
        p,
        vec2(0.20, 0.32),
        0.025
    );

    float button = sdCircle(
        p - vec2(0.0, 0.38),
        0.025
    );

    return max(body, -screen);
}

float drawCircle(
    vec2 p,
    vec2 center,
    float radius,
    float softness
) {

    float distance = length(p - center) - radius;

    return softEdge(distance, softness);
}

float sdZoom(vec2 p) {
    vec2 offset = vec2(0.12, -0.18);

    float ring = abs(length(-(p-offset)) - 0.28) - 0.065;
    

    float handle = sdSegment(
        -(p-offset),
        vec2(0.20, -0.20),
        vec2(0.48, -0.48),
        0.065
    );

    return min(ring, handle);
}



// ========================================================
// SETTING ICON
// ========================================================

float drawSettingIcon(vec2 p, int setting) {

    if (setting == 0) return sdSpeaker(p);
    if (setting == 1) return sdMusicNote(p);
    if (setting == 2) return sdSoundWaves(p);
    if (setting == 3) return sdZoom(p);
    return sdMobilePhone(p);
}

float drawToggleTrack(vec2 p, vec2 center, vec2 halfSize) {
    float distance = sdRoundedBox(
        p - center,
        halfSize,
        halfSize.y
    );

    return softEdge(distance, EDGE_SOFTNESS);
}

float drawToggleKnob(
    vec2 p,
    vec2 center,
    float radius
) {
    return drawCircle(
        p,
        center,
        radius,
        EDGE_SOFTNESS
    );
}




// ========================================================
// MAIN
// ========================================================

void main() {

    vec2 screenPosition = vec2(
        gl_FragCoord.x,
        u_resolution.y - gl_FragCoord.y
    );

    vec2 screenCenter = u_resolution * 0.5;

    float distanceFromCenter = length(
        screenPosition - screenCenter
    );

    // ====================================================
    // BACKGROUND BOUNDARY
    // ====================================================

    float boundaryDistance =
        distanceFromCenter - u_viewRadius;

    float boundary = softEdge(
        boundaryDistance,
        EDGE_SOFTNESS
    );

    vec3 color = vec3(0.10) * boundary;

    // ====================================================
    // SLIDERS
    // ====================================================

    for (int i = 0; i < u_sliderCount; i++) {

        vec2 worldPosition = u_sliderPositions[i];

        float radialScale = getRadialScale(worldPosition);

        // Project slider center.
        vec2 center = projectWorld(worldPosition);

        // Scale dimensions linearly in screen space.
        float screenLength = u_sliderLengths[i] * radialScale;
        float screenWidth = u_sliderThickness * radialScale;

        float halfLength = screenLength * 0.5;


        // ------------------------------------------------
        // SLIDER OUTLINE
        // ------------------------------------------------

        float outlineRadius = screenWidth * 0.5;

        vec2 outlineHalfSize = vec2(
            outlineRadius,
            halfLength + outlineRadius
        );

        float outline = drawRoundedBoxOutline(
            screenPosition,
            center,
            outlineHalfSize,
            outlineRadius,
            OUTLINE_THICKNESS,
            EDGE_SOFTNESS
        );

        color = mix(color, vec3(0.85), outline);


        // ------------------------------------------------
        // SELECTED SLIDER HANDLE
        // ------------------------------------------------

        if (i + 1 == u_selectedSetting) {

            float value = clamp(u_sliderValues[i], 0.0, 1.0);

            float handleRadius = screenWidth * 0.25;

            // Logical endpoints in screen space.
            vec2 top = center + vec2(0.0, -halfLength);
            vec2 bottom = center + vec2(0.0, halfLength);

            vec2 handlePosition = mix(bottom, top, value);

            vec2 handleCenter = (bottom + handlePosition) * 0.5;

            float handleLength = length(handlePosition - bottom);

            vec2 handleHalfSize = vec2(
                handleRadius,
                handleLength * 0.5 + handleRadius
            );

            float handle = drawRoundedBox(
                screenPosition,
                handleCenter,
                handleHalfSize,
                handleRadius,
                EDGE_SOFTNESS
            );

            // Signed distance to the rounded handle.
            vec2 q = abs(screenPosition - handleCenter)
                - (handleHalfSize - handleRadius);

            float handleDistance = length(max(q, 0.0))
                + min(max(q.x, q.y), 0.0)
                - handleRadius;

            // Gradient follows the rounded-box shape.
            float gradient = clamp(
                1.0 - abs(handleDistance) / handleRadius,
                0.0,
                1.0
            );

            vec3 handleColor = mix(
                vec3(0.35),
                vec3(0.9),
                gradient
            );

            color = mix(color, handleColor, handle);
        }
    }

    // ====================================================
    // TOGGLES
    // ====================================================

    for (int i = 0; i < u_toggleCount; i++) {

        vec2 worldPosition = u_togglePositions[i];

        float radialScale = getRadialScale(worldPosition);

        float value = clamp(u_toggleValues[i], 0.0, 1.0);

        float size = u_toggleSizes[i];

        vec2 center = projectWorld(worldPosition);

        vec2 halfSize = size * vec2(
            0.85 * radialScale,0.35 * radialScale
        );


        // ------------------------------------------------
        // TOGGLE OUTLINE
        // ------------------------------------------------

        float outlineRadius = halfSize.y;
        
        float knobRadius = outlineRadius * 0.5;

        float outlineHalfLength = halfSize.x - outlineRadius / 2.0;

        vec2 outlineHalfSize = vec2(
            outlineHalfLength,
            outlineRadius
        );

        float outline = drawRoundedBoxOutline(
            screenPosition,
            center,
            outlineHalfSize,
            outlineRadius,
            OUTLINE_THICKNESS,
            EDGE_SOFTNESS
        );


        color = mix(color, vec3(0.85), outline);


        // ------------------------------------------------
        // SELECTED TOGGLE FILL
        // ------------------------------------------------

        if (u_selectedSetting == u_sliderCount + i + 1) {

            float travel = halfSize.x - knobRadius - outlineRadius;

            // Logical centerline endpoints.
            vec2 start = center + vec2(-travel, 0.0);

            vec2 end = center + vec2(
                mix(-travel, travel, value),
                0.0
            );

            // Capsule geometry derived from endpoint centers.
            vec2 fillCenter = (start + end) * 0.5;

            float fillLength = length(end - start);

            vec2 fillHalfSize = vec2(
                fillLength * 0.5 + knobRadius,
                knobRadius
            );

            float fill = drawRoundedBox(
                screenPosition,
                fillCenter,
                fillHalfSize,
                knobRadius,
                EDGE_SOFTNESS
            );

            // Same SDF-shaped brightness gradient as slider handle.
            vec2 q = abs(screenPosition - fillCenter)
                - (fillHalfSize - knobRadius);

            float fillDistance = length(max(q, 0.0))
                + min(max(q.x, q.y), 0.0)
                - knobRadius;

            float gradient = clamp(
                1.0 - abs(fillDistance) / knobRadius,
                0.0,
                1.0
            );

            vec3 fillColor = mix(
                vec3(0.35),
                vec3(0.9),
                gradient
            );

            color = mix(color, fillColor, fill);
        }
        
    }

    // ====================================================
    // PLAYER SKIN SELECTOR
    // ====================================================

    float previewScale = getRadialScale(u_skinSelectorPosition);
    vec2 previewCenter = projectWorld(u_skinSelectorPosition);
    float previewRadius = u_skinSelectorPreviewRadius * previewScale;
    float previewDistance =
        length(screenPosition - previewCenter) - previewRadius;

    if (u_skinSelectorActive == 1) {
        float windowRadius = max(
            previewRadius - OUTLINE_THICKNESS - EDGE_SOFTNESS,
            0.0
        );

        if (u_skinTransitionActive == 1) {
            if (u_skinTransitionFromLocked == 1) {
                vec2 fromWorldPosition = u_skinSelectorPosition
                    + vec2(0.0, u_skinTransitionFromOffset);
                vec2 fromCenter = projectWorld(fromWorldPosition);
                float fromScale = getRadialScale(fromWorldPosition);
                float fromMask = drawLockedSkinPreview(
                    screenPosition,
                    fromCenter,
                    u_skinSelectorPreviewRadius * fromScale * 0.5,
                    previewCenter,
                    windowRadius
                );

                color = mix(color, vec3(0.4), fromMask);
            }

            if (u_skinTransitionToLocked == 1) {
                vec2 toWorldPosition = u_skinSelectorPosition
                    + vec2(0.0, u_skinTransitionToOffset);
                vec2 toCenter = projectWorld(toWorldPosition);
                float toScale = getRadialScale(toWorldPosition);
                float toMask = drawLockedSkinPreview(
                    screenPosition,
                    toCenter,
                    u_skinSelectorPreviewRadius * toScale * 0.5,
                    previewCenter,
                    windowRadius
                );

                color = mix(color, vec3(0.4), toMask);
            }
        } else if (u_skinSelectorUnlocked == 0) {
            float placeholderMask = drawLockedSkinPreview(
                screenPosition,
                previewCenter,
                previewRadius * 0.5,
                previewCenter,
                windowRadius
            );

            color = mix(color, vec3(0.4), placeholderMask);
        }
    }

    float previewOutline = 1.0 - smoothstep(
        OUTLINE_THICKNESS,
        OUTLINE_THICKNESS + EDGE_SOFTNESS,
        abs(previewDistance)
    );

    float borderIntensity = mix(
        0.1,
        0.4,
        clamp(
            0.5 - previewDistance / (2.0 * OUTLINE_THICKNESS),
            0.0,
            1.0
        )
    );

    color = mix(color, vec3(borderIntensity), previewOutline);

    if (
        u_skinSelectorActive == 1 &&
        u_skinSelectorEquipped == 1 &&
        previewRadius > OUTLINE_THICKNESS * 5.0
    ) {
        float selectedRingRadius =
            previewRadius - OUTLINE_THICKNESS * 4.0;
        float selectedRingDistance = abs(
            length(screenPosition - previewCenter) - selectedRingRadius
        );
        float selectedRing = 1.0 - smoothstep(
            1.0,
            2.5,
            selectedRingDistance
        );

        color = mix(color, vec3(0.5), selectedRing);
    }

    if (u_skinSelectorActive == 1) {
        for (int direction = -1; direction <= 1; direction += 2) {

            vec2 buttonWorldPosition = u_skinSelectorPosition
                + vec2(0.0, float(direction) * u_skinSelectorButtonOffset);

            float buttonScale = getRadialScale(buttonWorldPosition);
            vec2 buttonCenter = projectWorld(buttonWorldPosition);
            float buttonRadius = u_skinSelectorButtonRadius * buttonScale;
            float buttonDistance =
                length(screenPosition - buttonCenter) - buttonRadius;

            float buttonFill = softEdge(
                buttonDistance,
                EDGE_SOFTNESS
            );

            float buttonOutline = 1.0 - smoothstep(
                OUTLINE_THICKNESS,
                OUTLINE_THICKNESS + EDGE_SOFTNESS,
                abs(buttonDistance)
            );

            float buttonBorderIntensity = mix(
                0.2,
                0.4,
                clamp(
                    0.5 - buttonDistance / (2.0 * OUTLINE_THICKNESS),
                    0.0,
                    1.0
                )
            );

            color = mix(color, vec3(0.2), buttonFill);
            color = mix(
                color,
                vec3(buttonBorderIntensity),
                buttonOutline
            );

            vec2 arrowPosition =
                (screenPosition - buttonCenter) / buttonRadius;

            float arrowDistance;

            if (direction < 0) {
                arrowDistance = min(
                    sdSegment(
                        arrowPosition,
                        vec2(-0.2, 0.1),
                        vec2(0.0, -0.1),
                        0.055
                    ),
                    sdSegment(
                        arrowPosition,
                        vec2(0.0, -0.1),
                        vec2(0.2, 0.1),
                        0.055
                    )
                );
            } else {
                arrowDistance = min(
                    sdSegment(
                        arrowPosition,
                        vec2(-0.2, -0.1),
                        vec2(0.0, 0.1),
                        0.055
                    ),
                    sdSegment(
                        arrowPosition,
                        vec2(0.0, 0.1),
                        vec2(0.2, -0.1),
                        0.055
                    )
                );
            }

            float arrow = softEdge(arrowDistance, 0.035);
            color = mix(color, vec3(0.9), arrow);
        }
    }

    // Keep the existing setting icon for every page except the skin selector.
    if (
        u_sliderCount + u_toggleCount > 0 &&
        u_skinSelectorActive == 0
    ) {

        float iconRadius = u_viewRadius * 0.14;

        vec2 iconCenter = screenCenter + vec2(
            0.0,
            -u_viewRadius * 0.50
        );

        vec2 iconPosition =
            (screenPosition - iconCenter) / iconRadius;

        float circleDistance = length(iconPosition) - 1.0;
        float circle = softEdge(
            circleDistance,
            20.0 / iconRadius
        );

        float iconDistance = drawSettingIcon(
            iconPosition,
            u_selectedSetting - 1
        );

        float icon = 1.0 - smoothstep(
            0.0,
            max(fwidth(iconDistance), 0.002),
            iconDistance
        );

        color = mix(
            color,
            vec3(0.35),
            circle * u_iconOpacity
        );

        color = mix(
            color,
            vec3(0.5),
            icon * u_iconOpacity
        );
    }


    // ====================================================
    // FINAL COLOR
    // ====================================================

    fragColor = vec4(color, 1.0);   

}
