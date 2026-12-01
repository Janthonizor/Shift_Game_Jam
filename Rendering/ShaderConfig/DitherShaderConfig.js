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

            "u_bayerMatrix[0]": { type: "1fv" },
            "u_backgroundPalette[0]": { type: "3fv" },
            "u_foregroundPalette[0]": { type: "3fv" },

            u_cutoffStrength: { type: "1f" },
            u_ditherScale: { type: "1f" },
            u_resolution: { type: "2fv" }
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