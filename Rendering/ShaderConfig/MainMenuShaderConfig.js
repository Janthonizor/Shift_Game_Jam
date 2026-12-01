export function createMainMenuShaderConfig(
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
            u_levelCount: { type: "1i" },
            u_levelUnlocked: { type: "1iv" },
            u_levelCompleted: { type: "1iv" },
            u_levelRecord: { type: "1iv" },

            u_cameraPosition: { type: "2fv" },
            u_zoom: { type: "1f" },
            u_compression: { type: "1f" },
            u_viewRadius: { type: "1f" },

            u_levelSpacing: { type: "1f" }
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