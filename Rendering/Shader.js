
export async function loadShader(path) {

    const response = await fetch(path);

    if (!response.ok) {
        throw new Error(`Failed to load shader: ${path}`);
    }

    return response.text();
}


export function createShader(gl, type, source) {

    const shader = gl.createShader(type);

    gl.shaderSource(shader, source);
    gl.compileShader(shader);

    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {

        const error = gl.getShaderInfoLog(shader);

        gl.deleteShader(shader);

        throw new Error(error);
    }

    return shader;
}


export function createProgram(gl, vertexSource, fragmentSource) {

    const vertexShader = createShader(
        gl,
        gl.VERTEX_SHADER,
        vertexSource
    );

    const fragmentShader = createShader(
        gl,
        gl.FRAGMENT_SHADER,
        fragmentSource
    );

    const program = gl.createProgram();

    gl.attachShader(program, vertexShader);
    gl.attachShader(program, fragmentShader);

    gl.linkProgram(program);

    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {

        const error = gl.getProgramInfoLog(program);

        gl.deleteProgram(program);
        gl.deleteShader(vertexShader);
        gl.deleteShader(fragmentShader);

        throw new Error(error);
    }

    gl.deleteShader(vertexShader);
    gl.deleteShader(fragmentShader);

    return {
        program,
        attributes: {},
        uniforms: {}
    };
}


export function uploadShaderSettings(gl, settings, shader) {

    for (const attribute of settings.attributes) {

        shader.attributes[attribute] =
            gl.getAttribLocation(
                shader.program,
                attribute
            );
    }

    for (const [name, config] of Object.entries(settings.uniforms)) {

        shader.uniforms[name] = {

            location: gl.getUniformLocation(
                shader.program,
                name
            ),

            type: config.type
        };

        if (config.value !== undefined) {

            uploadUniforms(gl, shader, {
                [name]: config.value
            });
        }
    }
}

export function createShaderVAO(gl, attributes, vertexBuffer) {

    const vao = gl.createVertexArray();

    gl.bindVertexArray(vao);
    gl.bindBuffer(gl.ARRAY_BUFFER, vertexBuffer);

    const position = attributes.a_position;
    const texCoord = attributes.a_texCoord;

    gl.enableVertexAttribArray(position);
    gl.vertexAttribPointer(
        position,
        2,
        gl.FLOAT,
        false,
        16,
        0
    );

    gl.enableVertexAttribArray(texCoord);
    gl.vertexAttribPointer(
        texCoord,
        2,
        gl.FLOAT,
        false,
        16,
        8
    );

    gl.bindVertexArray(null);

    return vao;
}

export function createInstancedShaderVAO(
    gl,
    attributes,
    vertexBuffer,
    instanceBuffer,
    instanceAttributes
) {

    const vao = gl.createVertexArray();

    gl.bindVertexArray(vao);

    // Standard vertex attributes
    gl.bindBuffer(gl.ARRAY_BUFFER, vertexBuffer);

    const position = attributes.a_position;
    const texCoord = attributes.a_texCoord;

    gl.enableVertexAttribArray(position);
    gl.vertexAttribPointer(
        position,
        2,
        gl.FLOAT,
        false,
        16,
        0
    );

    gl.enableVertexAttribArray(texCoord);
    gl.vertexAttribPointer(
        texCoord,
        2,
        gl.FLOAT,
        false,
        16,
        8
    );

    // Instance attributes
    gl.bindBuffer(gl.ARRAY_BUFFER, instanceBuffer);

    const stride = instanceAttributes.stride * Float32Array.BYTES_PER_ELEMENT;

    for (const [name, size, offset] of instanceAttributes.attributes) {

        const location = attributes[name];

        if (location === undefined || location < 0) {
            throw new Error(`Missing instance attribute: ${name}`);
        }

        gl.enableVertexAttribArray(location);

        gl.vertexAttribPointer(
            location,
            size,
            gl.FLOAT,
            false,
            stride,
            offset * Float32Array.BYTES_PER_ELEMENT
        );

        gl.vertexAttribDivisor(location, 1);
    }

    gl.bindVertexArray(null);
    gl.bindBuffer(gl.ARRAY_BUFFER, null);

    return vao;
}

