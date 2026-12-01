
export function createShaderInstance(name) {

    return {
        name,
        program: null,

        // Lifecycle
        initialized: false,
        active: false,

        // GPU resource requirements
        initialization: {

            attributes: [],
            uniforms: [],

            geometry: {
                type: "fullscreen",
                vertexCount: 6,
                mode: "TRIANGLES"
            },

            buffers: [],
            textures: [],
            framebuffer: null
        },

        // Actual WebGL resources
        resources: {

            vao: null,

            buffers: {},
            textures: {},

            uniformLocations: {},
            attributeLocations: {}
        },

        // All CPU-side shader data
        data: {

            uniforms: {},
            buffers: {},
            textures: {},

            draw: {
                mode: "TRIANGLES",
                vertexCount: 6,
                instanceCount: 0,
                firstVertex: 0
            }
        },

        // Rendering state
        state: {
            blend: false,
            blendFunction: null,
            depthTest: false,
            cullFace: false,
            viewport: null,
            framebuffer: null
        }
    };
}
