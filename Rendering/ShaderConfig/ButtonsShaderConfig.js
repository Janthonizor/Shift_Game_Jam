export function createGameplayButtonsShaderConfig(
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
            u_center: { type: "2fv" },

            u_boundaryRadius: { type: "1f" },
            u_horizontalOffset: { type: "1f" },
            u_verticalOffset: { type: "1f" },

            u_iconCircleRadius: { type: "1f" },

            "u_enabled[0]": { type: "1iv" },
            "u_hovered[0]": { type: "1iv" },
            "u_pressed[0]": { type: "1iv" },
            "u_icons[0]": { type: "1iv" },

            "u_iconPositions[0]": { type: "2fv" }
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