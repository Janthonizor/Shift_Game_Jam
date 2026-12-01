export function createResultsPreviewShaderConfig(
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
            u_viewRadius: { type: "1f" },
            u_timerProgress: { type: "1f" },
            u_completionStarState: { type: "1i" },
            u_orbMasteryStarState: { type: "1i" },
            u_speedStarState: { type: "1i" }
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