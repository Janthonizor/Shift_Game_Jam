import { ditheringSettings } from "./Dithering.js";

import {
    createFramebuffer,
    resizeFramebuffer,
    beginScene
} from "./Framebuffer.js";

import {
    calculateTangentPoints,
    createQuadVertices,
    createFullscreenQuad
} from "./Geometry.js";

import {
    loadShader,
    createProgram,
    uploadShaderSettings,
    uploadUniforms,
    createShaderVAO
} from "./Shader.js";


const [
    vertexShaderSource,
    ditheringVertexShaderSource,
    ditheringShaderSource,
    backgroundShaderSource,
    playerShaderSource,
    orbShaderSource,
    checkpointShaderSource,
    filamentShaderSource,
    gameplayButtonsShaderSource,
    mainMenuShaderSource,
    levelCompletedShaderSource,
    settingsShaderSource,
    resultsPreviewShaderSource,
] = await Promise.all([
    loadShader(new URL("./Shaders/vertex.vert", import.meta.url)),
    loadShader(new URL("./Shaders/dithering.vert", import.meta.url)),
    loadShader(new URL("./Shaders/dithering.frag", import.meta.url)),
    loadShader(new URL("./Shaders/background.frag", import.meta.url)),
    loadShader(new URL("./Shaders/player.frag", import.meta.url)),
    loadShader(new URL("./Shaders/orb.frag", import.meta.url)),
    loadShader(new URL("./Shaders/checkpoint.frag", import.meta.url)),
    loadShader(new URL("./Shaders/filament.frag", import.meta.url)),
    loadShader(new URL("./Shaders/gameplayButtons.frag", import.meta.url)),
    loadShader(new URL("./Shaders/mainMenu.frag", import.meta.url)),
    loadShader(new URL("./Shaders/levelCompleted.frag", import.meta.url)),
    loadShader(new URL("./Shaders/settings.frag", import.meta.url)),
    loadShader(new URL("./Shaders/resultsPreview.frag", import.meta.url)),
]);

export class Renderer {


    constructor(canvas) {

        this.ditherObject = ditheringSettings;

        this.canvas = canvas;

        this.gl = canvas.getContext("webgl2");

        if (!this.gl) {
            throw new Error("WebGL 2 initialization failed.");
        }

        const gl = this.gl;

        this.vertexBuffer = gl.createBuffer();

        gl.bindBuffer(gl.ARRAY_BUFFER, this.vertexBuffer);

        gl.bufferData(
            gl.ARRAY_BUFFER,
            24 * Float32Array.BYTES_PER_ELEMENT,
            gl.DYNAMIC_DRAW
        );
   
        
        this.programs = [
            this.ditheringProgram = createProgram(
                gl,
                ditheringVertexShaderSource,
                ditheringShaderSource
            ),

            this.backgroundProgram = createProgram(
                gl,
                vertexShaderSource,
                backgroundShaderSource
            ),

            this.playerProgram = createProgram(
                gl,
                vertexShaderSource,
                playerShaderSource
            ),

            this.orbProgram = createProgram(
                gl,
                vertexShaderSource,
                orbShaderSource
            ),

            this.checkpointProgram = createProgram(
                gl,
                vertexShaderSource,
                checkpointShaderSource
            ),

            this.filamentProgram = createProgram(
                gl,
                vertexShaderSource,
                filamentShaderSource
            ),

            this.gameplayButtonsProgram = createProgram(
                gl,
                vertexShaderSource,
                gameplayButtonsShaderSource
            ),

            this.mainMenuProgram = createProgram(
                gl,
                vertexShaderSource,
                mainMenuShaderSource
            ),

            this.levelCompletedProgram = createProgram(
                gl,
                vertexShaderSource,
                levelCompletedShaderSource
            ),

            this.settingsProgram = createProgram(
                gl,
                vertexShaderSource,
                settingsShaderSource
            ),

            this.resultsPreviewProgram = createProgram(
                gl,
                vertexShaderSource,
                resultsPreviewShaderSource
            )
        ]
        this.programSettings = [   
            this.ditheringSettings = {

                attributes: [
                    "a_position",
                    "a_texCoord"
                ],

                uniforms: {
                    u_texture: {
                        type: "1i"
                    },

                    u_ditheringEnabled: {
                        type: "1i"
                    },

                    "u_bayerMatrix[0]": {
                        type: "1fv",
                        value: new Float32Array(
                            this.ditherObject.bayerMatrix
                        )
                    },

                    "u_backgroundPalette[0]": {
                        type: "3fv",
                        value: new Float32Array(
                            this.ditherObject.backgroundPalette
                                .flat()
                                .map(value => value / 255)
                        )
                    },

                    "u_foregroundPalette[0]": {
                        type: "3fv",
                        value: new Float32Array(
                            this.ditherObject.foregroundPalette
                                .flat()
                                .map(value => value / 255)
                        )
                    },

                    u_cutoffStrength: {
                        type: "1f",
                        value: this.ditherObject.cutoffStrength
                    },

                    u_ditherScale: {
                        type: "1f"
                    },
                    u_resolution: {
                        type: "2fv"
                    }
                }
            },

            this.backgroundSettings = {

                attributes: [
                    "a_position",
                    "a_texCoord"
                ],

                uniforms: {
                    u_resolution:           { type: "2fv" },

                    u_cameraPosition:       { type: "2fv" },
                    u_zoom:                 { type: "1f" },
                    u_compression:          { type: "1f" },
                    u_viewRadius:           { type: "1f" },

                    u_gridSize:             { type: "1f" },

                    u_rippleCount:          { type: "1i" },

                    "u_ripplePositions[0]":   { type: "2fv" },
                    "u_rippleAges[0]":       { type: "1fv" },
                    "u_rippleSpeeds[0]":     { type: "1fv" },
                    "u_rippleAmplitudes[0]": { type: "1fv" },
                    "u_rippleFrequencies[0]":{ type: "1fv" },
                    "u_rippleDurations[0]":  { type: "1fv" },
                    "u_rippleWidth[0]":      { type: "1fv" },

                    u_boundCount:            { type: "1i" },

                    "u_boundPositions[0]":   { type: "2fv" },
                    "u_boundSizes[0]":       { type: "2fv" },
                    "u_boundRadii[0]":       { type: "1fv" },
                    "u_boundAngles[0]":      { type: "1fv" },
                    "u_boundExternal[0]":    { type: "1iv" },
                    "u_boundBehavior[0]":    { type: "1iv" } 
                }
            },

            this.playerSettings = {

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

                    u_hasTail:          { type: "1i" }
                }
            },

            this.orbSettings = {

                attributes: [
                    "a_position",
                    "a_texCoord"
                ],

                uniforms: {
                    u_resolution:      { type: "2fv" },
                    u_size:            { type: "2fv" },
                    u_color:           { type: "4fv" },
                    u_time:            { type: "1f" },
                    u_zoom:            { type: "1f" },
                    u_active:          { type: "1i" },
                    u_alignment:       { type: "1f" },
                    u_spinAngle:       { type: "1f" },
                    u_screenPosition:  { type: "2fv" },
                    u_screenCenter:    { type: "2fv" },
                    u_orbPosition:     { type: "2fv" },

                    u_cameraPosition:  { type: "2fv" },

                    u_viewRadius:      { type: "1f" },
                    u_compression:     { type: "1f" },
                    u_orbRadius:       { type: "1f" },
                    u_interactionCount:{ type: "1i" },
                }
            },

            this.checkpointSettings = {

                attributes: [
                    "a_position",
                    "a_texCoord"
                ],

                uniforms: {
                    u_resolution:          { type: "2fv" },
                    u_size:                { type: "2fv" },
                    u_color:               { type: "4fv" },

                    u_screenPosition:      { type: "2fv" },
                    u_cameraPosition:      { type: "2fv" },
                    u_checkpointPosition:  { type: "2fv" },

                    u_viewRadius:          { type: "1f"  },
                    u_compression:         { type: "1f"  },
                    u_zoom:                { type: "1f"  },
                    u_checkpointRadius:    { type: "1f"  },

                    u_playerDistance:      { type: "1f"  },
                    u_time:                { type: "1f"  },
                    u_rotation:            { type: "1f"  },
                    u_screenCenter:        { type: "2fv" },
                    u_checkpointUnlocked:  { type: "1i"  },
                }
            },

            this.filamentSettings = {

                attributes: [
                    "a_position",
                    "a_texCoord"
                ],

                uniforms: {
                    u_resolution:       { type: "2fv" },
                    u_size:             { type: "2fv" },

                    u_playerPosition:   { type: "2fv" },
                    u_orbPosition:      { type: "2fv" },

                    u_cameraPosition:   { type: "2fv" },
                    u_zoom:             { type: "1f" },
                    u_compression:      { type: "1f" },
                    u_viewRadius:       { type: "1f" },
                    
                    u_time:             { type: "1f" },
                    u_color:            { type: "4fv" }
                }
            },

            this.gameplayButtonsSettings = {

                attributes: [
                    "a_position",
                    "a_texCoord"
                ],

                uniforms: {
                    u_resolution:           { type: "2fv" },
                    u_center:               { type: "2fv" },

                    u_boundaryRadius:       { type: "1f" },
                    u_horizontalOffset:     { type: "1f" },
                    u_verticalOffset:       { type: "1f" },

                    u_iconCircleRadius:     { type: "1f" },

                    "u_enabled[0]":         { type: "1iv" },
                    "u_hovered[0]":         { type: "1iv" },
                    "u_pressed[0]":         { type: "1iv" },
                    "u_icons[0]":           { type: "1iv" },

                    "u_iconPositions[0]":   { type: "2fv" }
                }

            },

            this.mainMenuSettings = {
                attributes: [
                    "a_position",
                    "a_texCoord"
                ],

                uniforms: {
                    u_resolution:       { type: "2fv" },
                    u_levelCount:       { type: "1i" },
                    u_levelUnlocked:    { type: "1iv" },
                    u_levelCompleted:   { type: "1iv" },
                    u_levelRecord:      { type: "1iv" },

                    u_cameraPosition:   { type: "2fv" },
                    u_zoom:             { type: "1f" },
                    u_compression:      { type: "1f" },
                    u_viewRadius:       { type: "1f" },

                    u_levelSpacing:     { type: "1f" }
                }
            },

            this.levelCompletedSettings = {
                attributes: ["a_position", "a_texCoord"],
                uniforms: {
                    u_resolution: { type: "2fv" },

                    u_starAnimationTimer: { type: "1f" },

                    u_completionStar: { type: "1f" },
                    u_orbMasteryStar: { type: "1f" },
                    u_speedStar: { type: "1f" }
                }
            },

            this.settingsShaderSettings = {
                attributes: [
                    "a_position",
                    "a_texCoord"
                ],

                uniforms: {
                    u_resolution:       { type: "2fv" },

                    u_cameraPosition:   { type: "2fv" },
                    u_zoom:             { type: "1f" },
                    u_compression:      { type: "1f" },
                    u_viewRadius:       { type: "1f" },

                    // Sliders
                    u_sliderCount:      { type: "1i" },
                    "u_sliderPositions[0]": { type: "2fv" },
                    "u_sliderValues[0]":    { type: "1fv" },
                    "u_sliderLengths[0]":   { type: "1fv" },
                    u_sliderThickness:      { type: "1f" },

                    // Toggles
                    u_toggleCount:      { type: "1i" },
                    "u_togglePositions[0]": { type: "2fv" },
                    "u_toggleValues[0]":    { type: "1fv" },
                    "u_toggleSizes[0]":     { type: "1fv" },

                    // Selection and interaction
                    u_selectedSetting:  { type: "1i" },
                    u_iconOpacity:      { type: "1f" },
                    u_hoveredSlider:    { type: "1i" }
                }
            },

            this.resultsPreviewSettings = {
                attributes: ["a_position", "a_texCoord"],
                uniforms: {
                    u_resolution: { type: "2fv" },
                    u_viewRadius: { type: "1f" },
                    u_timerProgress: { type: "1f" },
                    u_completionStarState: { type: "1i" },
                    u_orbMasteryStarState: { type: "1i" },
                    u_speedStarState: { type: "1i" }
                }
            },
        ]

        if (this.programs.length!== this.programSettings.length){
            throw("Program and Settings Mismatch")
        }


        for (let i = 0; i < this.programs.length; i++){
            uploadShaderSettings(
                gl,
                this.programSettings[i],
                this.programs[i]
            )
        }

        
        for (const program of this.programs) {
            createShaderVAO(gl, program, this.vertexBuffer);
        }


        this.ditheringEnabled = true;

        this.framebuffer = createFramebuffer(gl, canvas);

        this.sceneTexture = this.framebuffer.texture;
        


        // shader vertices

        this.fullscreenVertices = new Float32Array(24);
        this.ditherVertices = new Float32Array(24);

        this.orbVertices = new Float32Array(24);
        this.checkpointVertices = new Float32Array(24);




        createQuadVertices({
            left: -1,
            top: -1,
            right: 1,
            bottom: 1
        }, this.fullscreenVertices);

        createQuadVertices({
            left: -1,
            top: -1,
            right: 1,
            bottom: 1
        }, this.ditherVertices);



        //player uniforms
        this.tailPoints = null;


        //orb uniforms/ construction variables
        this.orbBounds = {
            left: Infinity,
            right: -Infinity,
            top: Infinity,
            bottom: -Infinity,
            width: 0,
            height: 0,
            center: {
                x: 0.0,
                y: 0.0
            }
        }

        this.orbBoundAngle = 0.0;

        this.orbBoundWorldPosition = {
            x: 0.0,
            y: 0.0
        }

        this.orbScreenPosition = {
            x: 0.0,
            y: 0.0
        }

        this.orbBoundSegments = 12;

        this.orbBoundPadding = 20;


        //checkpoint uniforms
        this.checkpointRotation = 0;

        this.checkpointBounds = {
            left: Infinity,
            right: -Infinity,
            top: Infinity,
            bottom: -Infinity,
            width: 0,
            height: 0,
            center: {
                x: 0,
                y: 0
            }
        };

        this.checkpointBoundAngle = 0;

        this.checkpointBoundWorldPosition = {
            x: 0,
            y: 0
        };

        this.checkpointScreenPosition = {
            x: 0,
            y: 0
        };

        this.checkpointSegments = 24;

        this.checkpointPadding = 20;


        //filament uniforms

        // Background uniforms

        this.maxBounds = 32;

        this.rippleVariables = {
            ripplePositions: new Float32Array(16),
            rippleAges: new Float32Array(8),
            rippleSpeeds: new Float32Array(8),
            rippleAmplitudes: new Float32Array(8),
            rippleFrequencies: new Float32Array(8),
            rippleDurations: new Float32Array(8),
            rippleWidths: new Float32Array(8),
        };

        this.boundVariables = {
            boundPositions: new Float32Array(this.maxBounds * 2),
            boundSizes: new Float32Array(this.maxBounds * 2),
            boundRadii: new Float32Array(this.maxBounds),
            boundAngles: new Float32Array(this.maxBounds),
            boundExternal: new Int32Array(this.maxBounds),
            boundBehavior: new Int32Array(this.maxBounds),
        };

        this.backgroundResolution = new Float32Array(2);
        this.backgroundCameraPosition = new Float32Array(2);
        this.backgroundQuadBounds = {
            left: 0,
            top: 0,
            right: 0,
            bottom: 0
        };


        //button uniforms
        this.buttonInteractions = {
            u_enabled: new Int32Array(4),
            u_hovered: new Int32Array(4),
            u_pressed: new Int32Array(4),
            u_icons: new Int32Array(4),
            u_positions: new Float32Array(8),
        }

        
        //menu uniforms
        this.levelUnlocked = new Int32Array(32);
        this.levelCompleted = new Int32Array(32);
        this.levelRecord = new Int32Array(32);

        //level complete uniforms

        //settings uniforms
        this.sliderPositions = new Float32Array(16);
        this.sliderValues = new Float32Array(8);
        this.sliderLengths = new Float32Array(8);

        this.togglePositions = new Float32Array(16);
        this.toggleValues = new Float32Array(8);
        this.toggleSizes = new Float32Array(8);
    }


    renderQuad(shader, vertices) {

        const gl = this.gl;

        gl.useProgram(shader.program);
        gl.bindVertexArray(shader.vao);

        gl.bindBuffer(gl.ARRAY_BUFFER, this.vertexBuffer);

        gl.bufferSubData(
            gl.ARRAY_BUFFER,
            0,
            vertices
        );

        gl.drawArrays(
            gl.TRIANGLES,
            0,
            6
        );
    }

    renderDithering() {

        this.gl.bindFramebuffer(
            this.gl.FRAMEBUFFER,
            null
        );

        this.gl.viewport(
            0,
            0,
            this.gl.drawingBufferWidth,
            this.gl.drawingBufferHeight
        );

        this.gl.disable(this.gl.BLEND);

        this.gl.clearColor(0, 0, 0, 1);

        this.gl.clear(this.gl.COLOR_BUFFER_BIT);



        this.gl.activeTexture(this.gl.TEXTURE0);

        this.gl.bindTexture(
            this.gl.TEXTURE_2D,
            this.sceneTexture
        );
 
        uploadUniforms(this.gl, this.ditheringProgram, {

            u_texture: 0,

            u_ditheringEnabled: this.ditheringEnabled ? 1 : 0,

            u_ditherScale: 1.0,

            u_resolution: [
                this.gl.drawingBufferWidth,
                this.gl.drawingBufferHeight
            ]

        });


        this.renderQuad(this.ditheringProgram, this.ditherVertices);

    }

    renderBackground(camera = null, ripples = [], bounds = []) {

        const gl = this.gl;
        const shader = this.backgroundProgram;


        this.backgroundQuadBounds.right = gl.drawingBufferWidth;
        this.backgroundQuadBounds.bottom = gl.drawingBufferHeight;

        createQuadVertices(
            this.backgroundQuadBounds,
            this.fullscreenVertices
        );

        // ========================================================
        // RIPPLES
        // ========================================================

        const rippleCount = Math.min(ripples.length, 8);
        const u_ripple = this.rippleVariables;

        for (let i = 0; i < rippleCount; i++) {

            const ripple = ripples[i];
            

            u_ripple.ripplePositions[i * 2] = ripple.position.x;
            u_ripple.ripplePositions[i * 2 + 1] = ripple.position.y;

            u_ripple.rippleAges[i] = ripple.age;
            u_ripple.rippleSpeeds[i] = ripple.speed;
            u_ripple.rippleAmplitudes[i] = ripple.amplitude;
            u_ripple.rippleFrequencies[i] = ripple.frequency;
            u_ripple.rippleDurations[i] = ripple.duration;
            u_ripple.rippleWidths[i] = ripple.width;
        }

        // ========================================================
        // BOUNDS
        // ========================================================

        const boundCount = Math.min(bounds.length, this.maxBounds);
        const u_bound = this.boundVariables;

        for (let i = 0; i < boundCount; i++) {

            const geometry = bounds[i].geometry;


            u_bound.boundPositions[i * 2] = geometry.x;
            u_bound.boundPositions[i * 2 + 1] = geometry.y;

            u_bound.boundSizes[i * 2] = geometry.width;
            u_bound.boundSizes[i * 2 + 1] = geometry.height;

            u_bound.boundRadii[i] = geometry.radius;
            u_bound.boundAngles[i] = geometry.angle;
            u_bound.boundExternal[i] = bounds[i].external ? 1 : 0;
            u_bound.boundBehavior[i] = bounds[i].behavior;
        }

        // ========================================================
        // CAMERA
        // ========================================================

        this.backgroundResolution[0] = gl.drawingBufferWidth;
        this.backgroundResolution[1] = gl.drawingBufferHeight;

        this.backgroundCameraPosition[0] = camera ? camera.x : 0;
        this.backgroundCameraPosition[1] = camera ? camera.y : 0;

        // ========================================================
        // UNIFORMS
        // ========================================================

        uploadUniforms(gl, shader, {

            u_resolution: this.backgroundResolution,

            u_cameraPosition: this.backgroundCameraPosition,

            u_zoom: camera ? camera.zoom : 1,
            u_compression: camera ? camera.compression : 1,
            u_viewRadius: camera ? camera.viewRadius : 1,

            u_gridSize: 200.0,

            u_rippleCount: rippleCount,

            "u_ripplePositions[0]": u_ripple.ripplePositions,
            "u_rippleAges[0]": u_ripple.rippleAges,
            "u_rippleSpeeds[0]": u_ripple.rippleSpeeds,
            "u_rippleAmplitudes[0]": u_ripple.rippleAmplitudes,
            "u_rippleFrequencies[0]": u_ripple.rippleFrequencies,
            "u_rippleDurations[0]": u_ripple.rippleDurations,
            "u_rippleWidth[0]": u_ripple.rippleWidths,

            u_boundCount: boundCount,

            "u_boundPositions[0]": u_bound.boundPositions,
            "u_boundSizes[0]": u_bound.boundSizes,
            "u_boundRadii[0]": u_bound.boundRadii,
            "u_boundAngles[0]": u_bound.boundAngles,
            "u_boundExternal[0]": u_bound.boundExternal,
            "u_boundBehavior[0]": u_bound.boundBehavior
        });

        this.renderQuad(shader, this.fullscreenVertices);
    }
    
    renderPlayer(player, camera) {

        this.tailPoints = calculateTangentPoints(
            player
        );

        createQuadVertices(
            {
                left: 0,
                top: 0,
                right: this.gl.drawingBufferWidth,
                bottom: this.gl.drawingBufferHeight
            },
            this.fullscreenVertices
        )


        uploadUniforms(this.gl, this.playerProgram, {

            u_resolution: [
                this.gl.drawingBufferWidth,
                this.gl.drawingBufferHeight
            ],

            u_cameraPosition: [
                camera.x,
                camera.y
            ],

            u_playerPosition: [
                player.x,
                player.y
            ],

            u_tailA: this.tailPoints.a,
            u_tailB: this.tailPoints.b,
            u_tailC: [
                camera.x,
                camera.y
            ],

            u_zoom: camera.zoom,
            u_compression: camera.compression,
            u_viewRadius: camera.viewRadius,

            u_playerRadius: player.radius,
            u_rippleDistance: player.rippleDistance,

            u_hasTail: this.tailPoints.hasTail
        });


        this.renderQuad(this.playerProgram, this.fullscreenVertices);
    }
     
    renderOrb(orb, camera) {

        this.orbBounds.left = Infinity;
        this.orbBounds.right = -Infinity;
        this.orbBounds.top = Infinity;
        this.orbBounds.bottom = -Infinity;

        for (let i = 0; i < this.orbBoundSegments; i++) {

            this.orbBoundAngle =
                (i / this.orbBoundSegments) * Math.PI * 2;

            this.orbBoundWorldPosition.x =
                orb.x + Math.cos(this.orbBoundAngle) * orb.radius;

            this.orbBoundWorldPosition.y =
                orb.y + Math.sin(this.orbBoundAngle) * orb.radius;

            const screenPosition = camera.worldToScreen(
                this.orbBoundWorldPosition.x,
                this.orbBoundWorldPosition.y
            );

            this.orbScreenPosition.x = screenPosition.x;
            this.orbScreenPosition.y = screenPosition.y;

            this.orbBounds.left = Math.min(
                this.orbBounds.left,
                this.orbScreenPosition.x
            );

            this.orbBounds.right = Math.max(
                this.orbBounds.right,
                this.orbScreenPosition.x
            );

            this.orbBounds.top = Math.min(
                this.orbBounds.top,
                this.orbScreenPosition.y
            );

            this.orbBounds.bottom = Math.max(
                this.orbBounds.bottom,
                this.orbScreenPosition.y
            );
        }

        this.orbBounds.left -= this.orbBoundPadding;
        this.orbBounds.right += this.orbBoundPadding;
        this.orbBounds.top -= this.orbBoundPadding;
        this.orbBounds.bottom += this.orbBoundPadding;

        this.orbBounds.width =
            this.orbBounds.right - this.orbBounds.left;

        this.orbBounds.height =
            this.orbBounds.bottom - this.orbBounds.top;

        this.orbBounds.center.x =
            (this.orbBounds.left + this.orbBounds.right) * 0.5;

        this.orbBounds.center.y =
            (this.orbBounds.top + this.orbBounds.bottom) * 0.5;

        const vertices = createQuadVertices(
            this.orbBounds,
            this.orbVertices
        );

        uploadUniforms(this.gl, this.orbProgram, {

            u_resolution: [
                this.gl.drawingBufferWidth,
                this.gl.drawingBufferHeight
            ],

            u_size: [
                this.orbBounds.width,
                this.orbBounds.height
            ],

            u_color: [0.3, 0.3, 0.3, 1.0],

            u_screenPosition: [
                this.orbBounds.center.x,
                this.orbBounds.center.y
            ],

            u_screenCenter: [
                this.gl.drawingBufferWidth * 0.5,
                this.gl.drawingBufferHeight * 0.5
            ],

            u_cameraPosition: [camera.x, camera.y],

            u_viewRadius: camera.viewRadius,
            u_compression: camera.compression,
            u_zoom: camera.zoom,

            u_orbRadius: orb.radius,
            u_time: performance.now() * 0.001,

            u_active: orb.inRange ? 1 : 0,
            u_alignment: orb.alignment,
            u_spinAngle: orb.spinAngle,

            u_orbPosition: [orb.x, orb.y],

            u_interactionCount: orb.interactionCount

        });

        this.renderQuad(
            this.orbProgram,
            vertices
        );
    }

    renderCheckpoint(position, radius, player, camera, checkpointRotation, checkpointUnlocked) {
        
        this.checkpointBounds.left = Infinity;
        this.checkpointBounds.right = -Infinity;
        this.checkpointBounds.top = Infinity;
        this.checkpointBounds.bottom = -Infinity;

        // Calculate projected checkpoint perimeter

        for (let i = 0; i < this.checkpointSegments; i++) {

            this.checkpointBoundAngle =
                (i / this.checkpointSegments) * Math.PI * 2;

            this.checkpointBoundWorldPosition.x =
                position[0] +
                Math.cos(this.checkpointBoundAngle) * radius;

            this.checkpointBoundWorldPosition.y =
                position[1] +
                Math.sin(this.checkpointBoundAngle) * radius;

            this.checkpointScreenPosition = camera.worldToScreen(
                this.checkpointBoundWorldPosition.x,
                this.checkpointBoundWorldPosition.y
            );

            this.checkpointBounds.left = Math.min(
                this.checkpointBounds.left,
                this.checkpointScreenPosition.x
            );

            this.checkpointBounds.right = Math.max(
                this.checkpointBounds.right,
                this.checkpointScreenPosition.x
            );

            this.checkpointBounds.top = Math.min(
                this.checkpointBounds.top,
                this.checkpointScreenPosition.y
            );

            this.checkpointBounds.bottom = Math.max(
                this.checkpointBounds.bottom,
                this.checkpointScreenPosition.y
            );
        }

        // Padding

        this.checkpointBounds.left -= this.checkpointPadding;
        this.checkpointBounds.right += this.checkpointPadding;
        this.checkpointBounds.top -= this.checkpointPadding;
        this.checkpointBounds.bottom += this.checkpointPadding;

        // Dimensions

        this.checkpointBounds.width =
            this.checkpointBounds.right - this.checkpointBounds.left;

        this.checkpointBounds.height =
            this.checkpointBounds.bottom - this.checkpointBounds.top;

        this.checkpointBounds.center.x =
            (this.checkpointBounds.left + this.checkpointBounds.right) * 0.5;

        this.checkpointBounds.center.y =
            (this.checkpointBounds.top + this.checkpointBounds.bottom) * 0.5;

        // Vertices

        createQuadVertices(
            this.checkpointBounds,
            this.checkpointVertices
        );

        // Player distance

        this.checkpointPlayerDistance = Math.hypot(
            player.x - position[0],
            player.y - position[1]
        );

        // Uniforms

        uploadUniforms(this.gl, this.checkpointProgram, {

            u_resolution: [
                this.gl.drawingBufferWidth,
                this.gl.drawingBufferHeight
            ],

            u_size: [
                this.checkpointBounds.width,
                this.checkpointBounds.height
            ],

            u_color: [1.0, 1.0, 1.0, 1.0],

            u_screenPosition: [
                this.checkpointBounds.center.x,
                this.checkpointBounds.center.y
            ],

            u_cameraPosition: [
                camera.x,
                camera.y
            ],

            u_checkpointPosition: position,

            u_viewRadius: camera.viewRadius,
            u_compression: camera.compression,
            u_zoom: camera.zoom,

            u_checkpointRadius: radius,
            u_playerDistance: this.checkpointPlayerDistance,

            u_time: performance.now() * 0.001,
            u_rotation: checkpointRotation,

            u_screenCenter: [
                this.gl.drawingBufferWidth * 0.5,
                this.gl.drawingBufferHeight * 0.5
            ],

            u_checkpointUnlocked: checkpointUnlocked ? 1 : 0
        });

        this.renderQuad(
            this.checkpointProgram,
            this.checkpointVertices
        );
    }

    renderFilament(player, orb, camera) {

       createQuadVertices(
            {
                left: 0,
                top: 0,
                right: this.gl.drawingBufferWidth,
                bottom: this.gl.drawingBufferHeight
            },
            this.fullscreenVertices
        );


        uploadUniforms(this.gl, this.filamentProgram, {

            u_resolution: [
                this.gl.drawingBufferWidth,
                this.gl.drawingBufferHeight
            ],

            u_size: [
                this.gl.drawingBufferWidth,
                this.gl.drawingBufferHeight
            ],

            u_playerPosition: [player.x, player.y],
            u_orbPosition: [orb.x, orb.y],

            u_cameraPosition: [camera.x, camera.y],

            u_zoom: camera.zoom,
            u_compression: camera.compression,
            u_viewRadius: camera.viewRadius,


            u_time: performance.now() * 0.001,

            u_color: [0.45, 0.75, 1.0, 1.0]
        });


        this.renderQuad(this.filamentProgram, this.fullscreenVertices);
    }

    renderGameplayButtons(gameplayButtons) {

        createQuadVertices(
            {
                left: 0,
                top: 0,
                right: this.gl.drawingBufferWidth,
                bottom: this.gl.drawingBufferHeight
            },
            this.fullscreenVertices
        );


        let button, circle, i = 0;
        const buttonInteractions = this.buttonInteractions

        for (const id of Object.keys(gameplayButtons.buttons)) {

            button = gameplayButtons.buttons[id];
            circle = gameplayButtons.circles[id];
            

            buttonInteractions.u_enabled[i] = button.enabled ? 1 : 0;
            buttonInteractions.u_hovered[i] = button.hovered ? 1 : 0;
            buttonInteractions.u_pressed[i] = button.pressed ? 1 : 0;

            buttonInteractions.u_icons[i] =
                gameplayButtons.iconIDs[button.icon] ?? 0;

            buttonInteractions.u_positions[i * 2] = circle.x;
            buttonInteractions.u_positions[i * 2 + 1] = circle.y;

            i++;
        }

        uploadUniforms(this.gl, this.gameplayButtonsProgram, {

            u_resolution: [
                this.gl.drawingBufferWidth,
                this.gl.drawingBufferHeight
            ],

            u_center: [
                this.gl.drawingBufferWidth * 0.5,
                this.gl.drawingBufferHeight * 0.5
            ],

            u_boundaryRadius: gameplayButtons.boundaryRadius,
            u_horizontalOffset: gameplayButtons.horizontalOffset,
            u_verticalOffset: gameplayButtons.verticalOffset,

            u_iconCircleRadius: gameplayButtons.circles.topLeft.radius,

            "u_enabled[0]": buttonInteractions.u_enabled,
            "u_hovered[0]": buttonInteractions.u_hovered,
            "u_pressed[0]": buttonInteractions.u_pressed,
            "u_icons[0]": buttonInteractions.u_icons,
            "u_iconPositions[0]": buttonInteractions.u_positions

        });


        this.renderQuad(this.gameplayButtonsProgram, this.fullscreenVertices);

    }
    
    renderMainMenu(game) {

        const levels = game.levelManager.levels;

        for (let i = 0; i < levels.length; i++) {

            this.levelUnlocked[i] =
                game.levelManager.isUnlocked(i) ? 1 : 0;

            this.levelCompleted[i] =
                game.levelManager.isCompleted(i) ? 1 : 0;

            this.levelRecord[i] =
                game.saveManager.getLevelRecord(i);
        }

        uploadUniforms(this.gl, this.mainMenuProgram, {

            u_resolution: [
                this.gl.drawingBufferWidth,
                this.gl.drawingBufferHeight
            ],

            u_levelCount: levels.length,
            u_levelUnlocked: this.levelUnlocked,
            u_levelCompleted: this.levelCompleted,
            u_levelRecord: this.levelRecord,

            u_cameraPosition: [
                game.camera.x,
                game.camera.y
            ],

            u_zoom: game.camera.zoom,
            u_compression: game.camera.compression,
            u_viewRadius: game.camera.viewRadius,

            u_levelSpacing: game.menuLevelSpacing
        });

        createQuadVertices(
            {
                left: 0,
                top: 0,
                right: this.gl.drawingBufferWidth,
                bottom: this.gl.drawingBufferHeight
            },
            this.fullscreenVertices
        );

        this.renderQuad(this.mainMenuProgram, this.fullscreenVertices);

        this.renderGameplayButtons(game.gameplayButtons);
    }

    renderLevelCompleted(game) {

        const gl = this.gl;
        const shader = this.levelCompletedProgram;

        const vertices = createQuadVertices(
            {
                left: 0,
                top: 0,
                right: this.gl.drawingBufferWidth,
                bottom: this.gl.drawingBufferHeight
            },
            this.fullscreenVertices
        );

        const results = game.levelResults;


        uploadUniforms(gl, shader, {
            u_resolution: [
                gl.drawingBufferWidth,
                gl.drawingBufferHeight
            ],

            u_starAnimationTimer: game.starAnimationTimer,

            u_completionStar: Number(results.stars.completion),
            u_orbMasteryStar: Number(results.stars.orbMastery),
            u_speedStar: Number(results.stars.speed)
        });

        this.renderQuad(shader, vertices);

        this.renderGameplayButtons(
            game.gameplayButtons
        );
    }
    
    renderSettings(game) {

        const gl = this.gl;
        const shader = this.settingsProgram;

        createQuadVertices(
            {
                left: 0,
                top: 0,
                right: gl.drawingBufferWidth,
                bottom: gl.drawingBufferHeight
            },
            this.fullscreenVertices
        );

        const sliders = game.settingsLayout.sliders;
        const toggles = game.settingsLayout.toggles;

        let i = 0;

        // SLIDERS

        for (const setting in sliders) {

            const slider = sliders[setting];

            this.sliderPositions[i * 2] = slider.position[0];
            this.sliderPositions[i * 2 + 1] = slider.position[1];

            this.sliderValues[i] = slider.value;
            this.sliderLengths[i] = slider.length;

            i++;
        }

        const sliderCount = i;

        // TOGGLES

        i = 0;

        for (const setting in toggles) {

            const toggle = toggles[setting];

            this.togglePositions[i * 2] = toggle.position[0];
            this.togglePositions[i * 2 + 1] = toggle.position[1];

            this.toggleValues[i] =
                game.settings.get(setting) ? 1.0 : 0.0;

            this.toggleSizes[i] = toggle.size;

            i++;
        }

        const toggleCount = i;

        // UNIFORMS

        uploadUniforms(gl, shader, {

            u_resolution: [
                gl.drawingBufferWidth,
                gl.drawingBufferHeight
            ],

            u_cameraPosition: [
                game.camera.x,
                game.camera.y
            ],

            u_zoom: game.camera.zoom,
            u_compression: game.camera.compression,
            u_viewRadius: game.camera.viewRadius,

            u_sliderCount: sliderCount,

            "u_sliderPositions[0]": this.sliderPositions,
            "u_sliderValues[0]": this.sliderValues,
            "u_sliderLengths[0]": this.sliderLengths,

            u_sliderThickness: game.sliderThickness,
            u_selectedSetting: game.selectedSettingIndex,
            u_iconOpacity: game.settingsTransition.opacity,
            u_hoveredSlider: game.hoveredSettingSliderIndex,

            u_toggleCount: toggleCount,

            "u_togglePositions[0]": this.togglePositions,
            "u_toggleValues[0]": this.toggleValues,
            "u_toggleSizes[0]": this.toggleSizes

        });

        this.renderQuad(shader, this.fullscreenVertices);

        this.renderGameplayButtons(game.gameplayButtons);
    }

    renderResultsPreview(game) {

        const gl = this.gl;

        createQuadVertices({
            left: 0,
            top: 0,
            right: gl.drawingBufferWidth,
            bottom: gl.drawingBufferHeight
        }, this.fullscreenVertices);

        const results = game.levelResults;

        // --------------------------------------------
        // LIVE STAR ELIGIBILITY
        // --------------------------------------------

        let orbMastery = true;

        for (const orb of game.level.orbs) {
            if (orb.interactionCount > 1) {
                orbMastery = false;
                break;
            }
        }

        const starTime = game.level.starTime;

        const speedEligible =
            Number.isFinite(starTime) &&
            game.levelTimer <= starTime &&
            orbMastery;

        // --------------------------------------------
        // STAR STATES
        // 0 = disabled
        // 1 = available
        // 2 = earned
        // --------------------------------------------

        const completionStarState = results === null
            ? 1
            : 2;

        const orbMasteryStarState = results === null
            ? (orbMastery ? 1 : 0)
            : (results.stars.orbMastery ? 2 : 0);

        const speedStarState = results === null
            ? (speedEligible ? 1 : 0)
            : (results.stars.speed ? 2 : 0);

        // --------------------------------------------
        // TIMER
        // --------------------------------------------

        const timerProgress = Number.isFinite(starTime) && starTime > 0
            ? game.levelTimer / starTime
            : 0;

        const shader = this.resultsPreviewProgram;

        gl.useProgram(shader.program);

        uploadUniforms(
            gl,
            shader,
            {
                u_resolution: [
                    gl.drawingBufferWidth,
                    gl.drawingBufferHeight
                ],
                u_viewRadius: game.camera.viewRadius,
                u_timerProgress: timerProgress,
                u_completionStarState: completionStarState,
                u_orbMasteryStarState: orbMasteryStarState,
                u_speedStarState: speedStarState
            }
        );

        this.renderQuad(shader, this.fullscreenVertices);
    } 

    renderGameplay(game) {
        
        this.renderBackground(game.camera, game.rippleManager.getActiveRipples(), game.level.bounds);
 
        for (const orb of game.level.orbs) {
            this.renderOrb(orb, game.camera);
        }

        this.renderCheckpoint(
            game.level.checkpoint_position,
            game.level.checkpoint_radius,
            game.player,
            game.camera,
            game.checkpointRotation,
            game.level.orbs.every(orb => orb.engagedOnce)
        );

        this.renderPlayer(game.player, game.camera);

        if (game.player.engaged && game.player.engagedOrb) {
            this.renderFilament(
                game.player,
                game.player.engagedOrb,
                game.camera
            );
        }
        
    }

    renderPlaying(game) {

        this.renderGameplay(game);
        this.renderResultsPreview(game);

        this.renderGameplayButtons(
            game.gameplayButtons
        );
        

    }

    renderPaused(game) {
        this.renderPlaying(game);

    }


    
    render(game) {
        
        if (
            resizeFramebuffer(this.gl, this.canvas, this.framebuffer)
        ) {
            game.gameplayButtons.updateLayout();
        }

        beginScene(this.gl, this.framebuffer);

        switch (game.stateManager.current) {

            case "PLAYING":
                this.renderPlaying(game);
                break;

            case "MAIN_MENU":
                this.renderMainMenu(game);
                break;

            case "LOADING":
                this.renderLoading(game);
                break;

            case "PAUSED":
                this.renderPaused(game);
                break;

            case "LEVEL_COMPLETED":
                this.renderLevelCompleted(game);
                break;

            case "SETTINGS":
                this.renderSettings(game);
                break;
        }

        this.renderDithering();
    }

}

