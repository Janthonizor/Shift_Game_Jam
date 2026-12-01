export function createCheckpointShaderConfig(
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
            u_resolution:         { type: "2fv" },
            u_size:               { type: "2fv" },
            u_color:              { type: "4fv" },

            u_screenPosition:     { type: "2fv" },
            u_cameraPosition:     { type: "2fv" },
            u_checkpointPosition: { type: "2fv" },

            u_viewRadius:         { type: "1f" },
            u_compression:        { type: "1f" },
            u_zoom:               { type: "1f" },
            u_checkpointRadius:   { type: "1f" },

            u_playerDistance:     { type: "1f" },
            u_time:               { type: "1f" },
            u_rotation:           { type: "1f" },
            u_screenCenter:       { type: "2fv" },
            u_checkpointUnlocked: { type: "1i" }
        },

        geometry: {
            buffer: vertexBuffer,
            data: vertices
        },

        draw: {
            mode: "TRIANGLES",
            first: 0,
            count: 6,
            instanceCount: 0
        }
    };
}