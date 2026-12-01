import { 
    createShaderVAO,
    createInstancedShaderVAO

} from "./Shader.js";
export class Shader {

    constructor(name, program, config) {

        this.name = name;
        this.program = program;

        this.uniforms = {};
        this.attributes = {};

        this.vao = null;

        this.geometry = config.geometry ?? null;

        this.draw = {
            mode: "TRIANGLES",
            first: 0,
            count: 6,
            instanceCount: 0,
            ...config.draw
        };

        this.initialized = false;
        this.active = false;
    }

    initialize(gl, config) {

        // Resolve uniforms
        for (const [name, definition] of Object.entries(config.uniforms ?? {})) {

            this.uniforms[name] = {
                type: definition.type,
                location: gl.getUniformLocation(this.program, name)
            };
        }

        // Resolve attributes
        for (const name of config.attributes ?? []) {

            this.attributes[name] = gl.getAttribLocation(
                this.program,
                name
            );
        }

        // Create VAO
        if (config.instanceGeometry) {

            this.vao = createInstancedShaderVAO(
                gl,
                this.attributes,
                this.geometry.buffer,
                config.instanceGeometry.buffer,
                config.instanceGeometry
            );

        } else {

            this.vao = createShaderVAO(
                gl,
                this.attributes,
                this.geometry.buffer
            );
        }

        this.initialized = true;
    }

    update(gl, values) {

        for (const [name, value] of Object.entries(values)) {

            const uniform = this.uniforms[name];

            if (!uniform || uniform.location === null) continue;

            const uploadFunction = gl[`uniform${uniform.type}`];

            if (typeof uploadFunction !== "function") {
                throw new Error(
                    `Invalid uniform type "${uniform.type}" for "${name}".`
                );
            }

            uploadFunction.call(gl, uniform.location, value);
        }
    }

    drawGeometry(gl) {

        const draw = this.draw;
        const mode = gl[draw.mode];

        if (draw.instanceCount > 0) {

            gl.drawArraysInstanced(
                mode,
                draw.first,
                draw.count,
                draw.instanceCount
            );

        } else {

            gl.drawArrays(
                mode,
                draw.first,
                draw.count
            );
        }
    }

    dispose(gl) {

        if (this.vao) {
            gl.deleteVertexArray(this.vao);
        }

        if (this.program) {
            gl.deleteProgram(this.program);
        }

        this.initialized = false;
        this.active = false;
    }
}