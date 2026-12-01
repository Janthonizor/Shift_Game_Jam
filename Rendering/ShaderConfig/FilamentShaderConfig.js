
export function createFilamentShaderConfig(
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
            u_resolution:       { type: "2fv" },

            u_playerPosition:   { type: "2fv" },
            u_orbPosition:      { type: "2fv" },

            u_cameraPosition:   { type: "2fv" },
            u_zoom:             { type: "1f" },
            u_compression:      { type: "1f" },
            u_viewRadius:       { type: "1f" },

            u_time:             { type: "1f" },
            u_color:            { type: "4fv" }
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
