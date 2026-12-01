export function createPlayer2ShaderConfig(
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
            u_resolution:          { type: "2fv" },
            u_screenPosition:      { type: "2fv" },
            u_size:                { type: "2fv" },
            u_cameraPosition:      { type: "2fv" },
            u_zoom:                { type: "1f" },
            u_compression:         { type: "1f" },
            u_viewRadius:          { type: "1f" },
            u_pointCount:          { type: "1i" },
            "u_pointPositions[0]": { type: "2fv" },
            u_playerRadius:        { type: "1f" },
            u_smoothness:          { type: "1f" },
            u_previewClipEnabled:  { type: "1i" },
            u_previewClipCenter:   { type: "2fv" },
            u_previewClipRadius:   { type: "1f" }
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
