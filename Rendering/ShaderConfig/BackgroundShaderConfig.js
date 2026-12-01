export function createBackgroundShaderConfig(vertex, fragment, vertexBuffer, vertices) {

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

            u_gridSize: { type: "1f" },

            u_rippleCount: { type: "1i" },
            "u_ripplePositions[0]": { type: "2fv" },
            "u_rippleAges[0]": { type: "1fv" },
            "u_rippleSpeeds[0]": { type: "1fv" },
            "u_rippleAmplitudes[0]": { type: "1fv" },
            "u_rippleFrequencies[0]": { type: "1fv" },
            "u_rippleDurations[0]": { type: "1fv" },
            "u_rippleWidth[0]": { type: "1fv" },

            u_boundCount: { type: "1i" },
            "u_boundPositions[0]": { type: "2fv" },
            "u_boundSizes[0]": { type: "2fv" },
            "u_boundRadii[0]": { type: "1fv" },
            "u_boundAngles[0]": { type: "1fv" },
            "u_boundExternal[0]": { type: "1iv" },
            "u_boundBehavior[0]": { type: "1iv" }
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