export function createDitheringShaderConfig(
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
            u_texture: { type: "1i" },
            u_ditheringEnabled: { type: "1i" },
            u_fitTexture: { type: "1i" },
            u_resolution: { type: "2fv" },
            u_viewRadius: { type: "1f" },
            u_colorScale: { type: "1f" },

            "u_backgroundPalette[0]": { type: "3fv" },
            "u_foregroundPalette[0]": { type: "3fv" },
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