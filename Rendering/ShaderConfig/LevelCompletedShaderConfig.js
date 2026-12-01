export function createLevelCompletedShaderConfig(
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

            u_starAnimationTimer: { type: "1f" },

            u_completionStar: { type: "1f" },
            u_orbMasteryStar: { type: "1f" },
            u_speedStar: { type: "1f" }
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