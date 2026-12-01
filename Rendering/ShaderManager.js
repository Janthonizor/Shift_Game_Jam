
import {
    loadShader,
    createProgram
} from "./Shader.js";

import { Shader } from "./ShaderClass.js";

export class ShaderManager {

    constructor(gl, performanceManager) {

        this.gl = gl;
        this.performanceManager = performanceManager;
        this.performanceLogsEnabled = true;
        this.shaders = new Map();
        this.frameBuffer = null;
        this.boundFramebuffer = null;
        this.frameBufferTexture = null;
        this.frameBufferWidth = 0;
        this.frameBufferHeight = 0;
        this.activeShader = null;
    }

    async register(name, config) {

        if (this.shaders.has(name)) {
            throw new Error(`Shader "${name}" already registered.`);
        }

        const gl = this.gl;

        const [vertexSource, fragmentSource] = await Promise.all([
            loadShader(config.vertex),
            loadShader(config.fragment)
        ]);

        const programInfo = createProgram(
            gl,
            vertexSource,
            fragmentSource
        );

        const shader = new Shader(
            name,
            programInfo.program,
            config
        );

        try {
            shader.initialize(gl, config);
        } catch (error) {
            gl.deleteProgram(programInfo.program);
            throw error;
        }

        this.shaders.set(name, shader);

        return shader;
    }

    get(name) {

        const shader = this.shaders.get(name);

        if (!shader) {
            throw new Error(`Unknown shader: ${name}`);
        }

        return shader;
    }

    activate(name, target = "framebuffer") {

        return this.measureCpu(
            `shader.activate.${name}`,
            () => {
                const shader = this.get(name);

                if (this.activeShader !== shader) {

                    const gl = this.gl;

                    if (this.activeShader) {
                        this.activeShader.active = false;
                    }

                    gl.useProgram(shader.program);
                    gl.bindVertexArray(shader.vao);

                    this.activeShader = shader;
                    shader.active = true;
                }

                if (target === "canvas") {
                    this.useCanvas();
                } else {
                    this.useFramebuffer();
                }

                return shader;
            },
            { target }
        );
    }

    deactivate() {

        if (!this.activeShader) return;

        const gl = this.gl;

        this.activeShader.active = false;
        this.activeShader = null;

        gl.useProgram(null);
        gl.bindVertexArray(null);
    }

    upload(name, uniforms) {

        const shader = this.get(name);

        if (this.activeShader !== shader) {
            throw new Error(
                `Shader "${name}" must be active before uploading uniforms.`
            );
        }

        return this.measureCpu(
            `shader.uniforms.${name}`,
            () => shader.update(this.gl, uniforms),
            { uniformCount: Object.keys(uniforms).length }
        );
    }

    uploadInstanceData(buffer, data, count, capacity, components, usage) {

        const gl = this.gl;

        if (count > capacity) {
            capacity = Math.max(count, capacity * 2);

            data = new Float32Array(capacity * components);

            gl.bindBuffer(gl.ARRAY_BUFFER, buffer);

            this.measureCpu("gl.bufferData.instanceGrowth", () => {
                gl.bufferData(
                    gl.ARRAY_BUFFER,
                    data.byteLength,
                    usage
                );
            }, { capacity, byteLength: data.byteLength });
        }

        gl.bindBuffer(gl.ARRAY_BUFFER, buffer);

        this.measureCpu("gl.bufferSubData.instances", () => {
            gl.bufferSubData(
                gl.ARRAY_BUFFER,
                0,
                data.subarray(0, count * components)
            );
        }, {
            instanceCount: count,
            byteLength: count * components * Float32Array.BYTES_PER_ELEMENT,
            capacity
        });

        return { data, capacity };
    }

    uploadGeometry(name) {

        const shader = this.get(name);

        if (this.activeShader !== shader) {
            throw new Error(
                `Shader "${name}" must be active before uploading geometry.`
            );
        }

        const geometry = shader.geometry;

        if (!geometry?.data) return;
        if (geometry.static) return;

        if (!ArrayBuffer.isView(geometry.data)) {
            throw new Error(
                `Shader "${name}" geometry data must be a typed array.`
            );
        }

        const gl = this.gl;

        gl.bindBuffer(gl.ARRAY_BUFFER, geometry.buffer);

        this.measureCpu(`gl.bufferSubData.geometry.${name}`, () => {
            gl.bufferSubData(
                gl.ARRAY_BUFFER,
                0,
                geometry.data
            );
        }, { byteLength: geometry.data.byteLength });
    }

    uploadBuffer(buffer, data, byteOffset = 0) {

        const gl = this.gl;

        gl.bindBuffer(gl.ARRAY_BUFFER, buffer);

        this.measureCpu("gl.bufferSubData.resize", () => {
            gl.bufferSubData(
                gl.ARRAY_BUFFER,
                byteOffset,
                data
            );
        }, { byteLength: data.byteLength, byteOffset });
    }

    allocateBuffer(buffer, byteLength, usage) {

        const gl = this.gl;

        gl.bindBuffer(gl.ARRAY_BUFFER, buffer);

        this.measureCpu("gl.bufferData.allocate", () => {
            gl.bufferData(
                gl.ARRAY_BUFFER,
                byteLength,
                usage
            );
        }, { byteLength, usage });
    }

    draw(instanceCount = 0) {

        if (!this.activeShader) {
            throw new Error("No active shader to draw.");
        }

        const shader = this.activeShader;
        shader.draw.instanceCount = instanceCount;
        const details = {
            mode: shader.draw.mode,
            first: shader.draw.first,
            vertexCount: shader.draw.count,
            instanceCount
        };

        const draw = () => this.measureCpu(
            `shader.drawCpu.${shader.name}`,
            () => shader.drawGeometry(this.gl),
            details
        );

        return this.performanceLogsEnabled &&
            this.performanceManager.performanceLogsEnabled
            ? this.performanceManager.measureGpu(
                shader.name,
                draw,
                details
            )
            : draw();
    }

    measureCpu(name, callback, details = null) {

        return this.performanceLogsEnabled &&
            this.performanceManager.performanceLogsEnabled
            ? this.performanceManager.measure(name, callback, details)
            : callback();
    }

    dispose() {

        const gl = this.gl;

        this.deactivate();

        for (const shader of this.shaders.values()) {

            gl.deleteProgram(shader.program);

            if (shader.vao) {
                gl.deleteVertexArray(shader.vao);
            }

            shader.active = false;
        }

        this.shaders.clear();
    }

    createFramebuffer(canvas) {

        const gl = this.gl;

        this.frameBuffer = gl.createFramebuffer();
        this.frameBufferTexture = gl.createTexture();

        gl.bindTexture(gl.TEXTURE_2D, this.frameBufferTexture);

        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);

        gl.bindFramebuffer(gl.FRAMEBUFFER, this.frameBuffer);

        gl.framebufferTexture2D(
            gl.FRAMEBUFFER,
            gl.COLOR_ATTACHMENT0,
            gl.TEXTURE_2D,
            this.frameBufferTexture,
            0
        );

        this.boundFramebuffer = this.frameBuffer;

        this.resizeFramebuffer(canvas);

        this.useCanvas();
    }

    resizeFramebuffer(canvas) {

        const gl = this.gl;

        const rect = canvas.getBoundingClientRect();
        const dpr = window.devicePixelRatio || 1;

        const width = Math.round(rect.width * dpr);
        const height = Math.round(rect.height * dpr);

        if (width <= 0 || height <= 0) {
            return false;
        }

        if (
            this.frameBufferWidth === width &&
            this.frameBufferHeight === height
        ) {
            return false;
        }

        canvas.width = width;
        canvas.height = height;

        gl.bindTexture(gl.TEXTURE_2D, this.frameBufferTexture);

        gl.texImage2D(
            gl.TEXTURE_2D,
            0,
            gl.RGBA,
            width,
            height,
            0,
            gl.RGBA,
            gl.UNSIGNED_BYTE,
            null
        );

        if (this.boundFramebuffer !== this.frameBuffer) {
            gl.bindFramebuffer(gl.FRAMEBUFFER, this.frameBuffer);
            this.boundFramebuffer = this.frameBuffer;
        }

        if (
            gl.checkFramebufferStatus(gl.FRAMEBUFFER) !==
            gl.FRAMEBUFFER_COMPLETE
        ) {
            throw new Error("Framebuffer is incomplete");
        }

        this.frameBufferWidth = width;
        this.frameBufferHeight = height;

        return true;
    }

    beginScene() {

        this.deactivate();

        this.useFramebuffer();
        this.setBlending(true);
        this.clear();
    }

    useFramebuffer() {

        const gl = this.gl;

        if (this.boundFramebuffer !== this.frameBuffer) {
            gl.bindFramebuffer(gl.FRAMEBUFFER, this.frameBuffer);
            this.boundFramebuffer = this.frameBuffer;
        }

        gl.viewport(
            0,
            0,
            this.frameBufferWidth,
            this.frameBufferHeight
        );
    }

    useCanvas() {

        const gl = this.gl;

        if (this.boundFramebuffer !== null) {
            gl.bindFramebuffer(gl.FRAMEBUFFER, null);
            this.boundFramebuffer = null;
        }

        gl.viewport(
            0,
            0,
            gl.drawingBufferWidth,
            gl.drawingBufferHeight
        );
    }

    bindFramebufferTexture(texture = this.frameBufferTexture) {

        const gl = this.gl;

        gl.activeTexture(gl.TEXTURE0);

        gl.bindTexture(
            gl.TEXTURE_2D,
            texture
        );
    }

    unbindFramebufferTexture() {

        const gl = this.gl;

        gl.activeTexture(gl.TEXTURE0);
        gl.bindTexture(gl.TEXTURE_2D, null);
    }

    setBlending(enabled) {

        const gl = this.gl;

        if (enabled) {
            gl.enable(gl.BLEND);
            gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
        } else {
            gl.disable(gl.BLEND);
        }
    }

    clear() {

        const gl = this.gl;

        gl.clearColor(0, 0, 0, 1);
        gl.clear(gl.COLOR_BUFFER_BIT);
    }
}
