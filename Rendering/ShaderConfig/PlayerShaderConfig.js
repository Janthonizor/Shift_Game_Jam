
export function createPlayerShaderConfig(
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

            u_cameraPosition:   { type: "2fv" },
            u_playerPosition:   { type: "2fv" },

            u_tailA:            { type: "2fv" },
            u_tailB:            { type: "2fv" },
            u_tailC:            { type: "2fv" },

            u_zoom:             { type: "1f" },
            u_compression:      { type: "1f" },
            u_viewRadius:       { type: "1f" },

            u_playerRadius:     { type: "1f" },
            u_rippleDistance:   { type: "1f" },

            u_previewClipEnabled: { type: "1i" },
            u_previewClipCenter:  { type: "2fv" },
            u_previewClipRadius:  { type: "1f" },

            u_hasTail:          { type: "1i" }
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
