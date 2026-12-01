export function createSettingsShaderConfig(
    vertex,
    fragment,
    vertexBuffer,
    vertices
) {
    return {
        vertex,
        fragment,

        attributes: [
            "a_position",
            "a_texCoord"
        ],

        uniforms: {
            u_resolution: { type: "2fv" },

            u_cameraPosition: { type: "2fv" },
            u_zoom: { type: "1f" },
            u_compression: { type: "1f" },
            u_viewRadius: { type: "1f" },

            // Sliders
            u_sliderCount: { type: "1i" },
            "u_sliderPositions[0]": { type: "2fv" },
            "u_sliderValues[0]": { type: "1fv" },
            "u_sliderLengths[0]": { type: "1fv" },
            u_sliderThickness: { type: "1f" },

            // Toggles
            u_toggleCount: { type: "1i" },
            "u_togglePositions[0]": { type: "2fv" },
            "u_toggleValues[0]": { type: "1fv" },
            "u_toggleSizes[0]": { type: "1fv" },

            // Player skin selector
            u_skinSelectorPosition: { type: "2fv" },
            u_skinSelectorActive: { type: "1i" },
            u_skinSelectorButtonOffset: { type: "1f" },
            u_skinSelectorButtonRadius: { type: "1f" },
            u_skinSelectorPreviewRadius: { type: "1f" },
            u_skinSelectorUnlocked: { type: "1i" },
            u_skinSelectorEquipped: { type: "1i" },
            u_skinTransitionActive: { type: "1i" },
            u_skinTransitionFromOffset: { type: "1f" },
            u_skinTransitionToOffset: { type: "1f" },
            u_skinTransitionFromLocked: { type: "1i" },
            u_skinTransitionToLocked: { type: "1i" },

            // Selection and interaction
            u_selectedSetting: { type: "1i" },
            u_iconOpacity: { type: "1f" },
            u_hoveredSlider: { type: "1i" }
        },

        geometry: {
            buffer: vertexBuffer,
            data: vertices,
            static: true
        },

        draw: {
            mode: "TRIANGLES",
            first: 0,
            count: 6
        }
    };
}