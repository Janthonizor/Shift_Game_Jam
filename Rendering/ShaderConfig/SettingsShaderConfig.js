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

            // Selection and interaction
            u_selectedSetting: { type: "1i" },
            u_iconOpacity: { type: "1f" },
            u_hoveredSlider: { type: "1i" }
        },

        geometry: {
            buffer: vertexBuffer,
            data: vertices
        },

        draw: {
            mode: "TRIANGLES",
            first: 0,
            count: 6
        }
    };
}