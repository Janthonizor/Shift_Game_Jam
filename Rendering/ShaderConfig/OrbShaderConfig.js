export function createOrbShaderConfig(vertex, fragment, quadBuffer, instanceBuffer) {

    return {
        vertex,
        fragment,

        attributes: [
            "a_position",
            "a_texCoord",
            "a_orbPosition",
            "a_orbRadius",
            "a_orbActive",
            "a_orbSpinAngle",
            "a_orbInteractionCount"
        ],

        uniforms: {
            u_resolution: { type: "2fv" },
            u_color: { type: "4fv" },
            u_screenCenter: { type: "2fv" },
            u_cameraPosition: { type: "2fv" },
            u_viewRadius: { type: "1f" },
            u_compression: { type: "1f" },
            u_zoom: { type: "1f" },
            u_orbBoundPadding: { type: "1f" }
        },

        geometry: {
            buffer: quadBuffer
        },

        instanceGeometry: {
            buffer: instanceBuffer,
            stride: 6,
            attributes: [
                ["a_orbPosition", 2, 0],
                ["a_orbRadius", 1, 2],
                ["a_orbActive", 1, 3],
                ["a_orbSpinAngle", 1, 4],
                ["a_orbInteractionCount", 1, 5]
            ]
        },

        draw: {
            mode: "TRIANGLES",
            first: 0,
            count: 6,
            instanceCount: 0
        }
    };
}