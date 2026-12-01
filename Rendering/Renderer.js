import { ditheringSettings } from "./Dithering.js";
import { createBackgroundShaderConfig } from "./ShaderConfig/BackgroundShaderConfig.js";
import { createOrbShaderConfig } from "./ShaderConfig/OrbShaderConfig.js";
import { createCheckpointShaderConfig } from "./ShaderConfig/CheckpointShaderConfig.js";
import { createFilamentShaderConfig } from "./ShaderConfig/FilamentShaderConfig.js";
import { createPlayerShaderConfig } from "./ShaderConfig/PlayerShaderConfig.js";
import { createGameplayButtonsShaderConfig } from "./ShaderConfig/ButtonsShaderConfig.js";
import { createMainMenuShaderConfig } from "./ShaderConfig/MainMenuShaderConfig.js";
import { createLevelCompletedShaderConfig } from "./ShaderConfig/LevelCompletedShaderConfig.js";
import { createSettingsShaderConfig } from "./ShaderConfig/SettingsShaderConfig.js";
import { createResultsPreviewShaderConfig } from "./ShaderConfig/ResultsPreviewShaderConfig.js";
import { createDitheringShaderConfig } from "./ShaderConfig/DitherShaderConfig.js";


import {
    calculateTangentPoints,

} from "./Geometry.js";


import{
    ShaderManager
} from "./ShaderManager.js"



export class Renderer {


    constructor(canvas) {

        

        this.canvas = canvas;

        this.gl = canvas.getContext("webgl2");

        
        if (!this.gl) {
            throw new Error("WebGL 2 initialization failed.");
        }

        const gl = this.gl;

        // quad vertex storage
        this.fullscreenVertices = new Float32Array(24);
        this.ditherVertices = new Float32Array(24);

        this.orbVertices = new Float32Array(24);
        
        this.checkpointVertices = new Float32Array(24);
        this.filamentVertices = new Float32Array(24);

        this.playerVertices = new Float32Array(24);


        this.orbquadVertices = new Float32Array([
            -0.5, -0.5, 0, 0,
            0.5, -0.5, 1, 0,
            -0.5,  0.5, 0, 1,

            -0.5,  0.5, 0, 1,
            0.5, -0.5, 1, 0,
            0.5,  0.5, 1, 1
        ]);

        
        this.shaderManager = new ShaderManager(gl, canvas);
        this.shaderManager.createFramebuffer(canvas);



        this.updateFullscreenQuad();
        this.updateDitheringQuad();


        // fullscreen vertex buffer
        this.vertexBuffer = gl.createBuffer();

        gl.bindBuffer(gl.ARRAY_BUFFER, this.vertexBuffer);

        gl.bufferData(
            gl.ARRAY_BUFFER,
            this.fullscreenVertices,
            gl.DYNAMIC_DRAW
        );

        //orb quad buffer

        this.orbQuadBuffer = gl.createBuffer();

        gl.bindBuffer(gl.ARRAY_BUFFER, this.orbQuadBuffer);

        gl.bufferData(
            gl.ARRAY_BUFFER,
            this.orbquadVertices,
            gl.STATIC_DRAW
        );

        //orb instance buffer

        this.orbInstanceCapacity = 64;
        this.orbInstanceData = new Float32Array(
            this.orbInstanceCapacity * 6
        );

        this.orbInstanceBuffer = gl.createBuffer();

        gl.bindBuffer(gl.ARRAY_BUFFER, this.orbInstanceBuffer);

        gl.bufferData(
            gl.ARRAY_BUFFER,
            this.orbInstanceData.byteLength,
            gl.DYNAMIC_DRAW
        );

        gl.bindBuffer(gl.ARRAY_BUFFER, null);


  
        this.ditheringEnabled = true;

        this.ditherObject = ditheringSettings;

        this.ditheringUniforms = {
            u_texture: 0,
            u_ditheringEnabled: 1,
            u_ditherScale: 1.0,

            u_resolution: new Float32Array(2),

            "u_bayerMatrix[0]": new Float32Array(
                this.ditherObject.bayerMatrix
            ),

            "u_backgroundPalette[0]": new Float32Array(
                this.ditherObject.backgroundPalette
                    .flat()
                    .map(value => value / 255)
            ),

            "u_foregroundPalette[0]": new Float32Array(
                this.ditherObject.foregroundPalette
                    .flat()
                    .map(value => value / 255)
            ),

            u_cutoffStrength: this.ditherObject.cutoffStrength
        };


        this.fullscreenResolution = new Float32Array(2);
        this.frameCameraPosition = new Float32Array(2);
        this.frameCenterPosition = new Float32Array(2);
        this.framePlayerPosition = new Float32Array(2);
        this.frameActiveOrbPosition = new Float32Array(2);

        //player uniforms

        this.tailPoints = null;
        this.playerBounds = {
            left:0,
            top: 0,
            right: 0,
            bottom: 0
        };
        this.playerPadding = 80;

        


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
        this.orbPadding = 30;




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
        this.checkpointSegments = 12;

        this.checkpointUniforms = {
            u_resolution: new Float32Array(2),
            u_size: new Float32Array(2),
            u_color: new Float32Array([1, 1, 1, 1]),
            u_screenPosition: new Float32Array(2),
            u_cameraPosition: new Float32Array(2),
            u_screenCenter: new Float32Array(2)
        };
        
        this.checkpointPadding = 30;



        
        // Background uniforms

        this.maxBounds = 32;
        this.rippleCount = 8;
        this.rippleVariables = {
            rippleCount: 8,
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
            boundBehavior: new Int32Array(this.maxBounds)
        };

        // filament
        this.filamentPadding = 80;
        this.filamentBounds = {
            left: 0,
            right: 0,
            top: 0,
            bottom: 0,
            width: 0,
            height: 0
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
        this.levelUnlocked = new Float32Array(32);
        this.levelCompleted = new Float32Array(32);
        this.levelRecord = new Float32Array(32);

        //settings uniforms
        this.sliderPositions = new Float32Array(16);
        this.sliderValues = new Float32Array(8);
        this.sliderLengths = new Float32Array(8);

        this.togglePositions = new Float32Array(16);
        this.toggleValues = new Float32Array(8);
        this.toggleSizes = new Float32Array(8);
        //
        this.resultsPreviewUniforms = {
            u_timerProgress: 0,
            u_completionStarState: 0,
            u_orbMasteryStarState: 0,
            u_speedStarState: 0
        };



    }

    async registerShaders() {

        const vertex = new URL("./Shaders/vertex.vert", import.meta.url);

        await this.shaderManager.register(
            "dithering",
            createDitheringShaderConfig(
                new URL("./Shaders/dithering.vert", import.meta.url),
                new URL("./Shaders/dithering.frag", import.meta.url),
                this.vertexBuffer,
                this.ditherVertices
            )
        );

        await this.shaderManager.register(
            "background",
            createBackgroundShaderConfig(
                vertex,
                new URL("./Shaders/background.frag", import.meta.url),
                this.vertexBuffer,
                this.fullscreenVertices
            )
        );

        await this.shaderManager.register(
            "orb",
            createOrbShaderConfig(
                new URL("./Shaders/orb.vert", import.meta.url),
                new URL("./Shaders/orb.frag", import.meta.url),
                this.orbQuadBuffer,
                this.orbInstanceBuffer
            )
        );

        await this.shaderManager.register(
            "checkpoint",
            createCheckpointShaderConfig(
                vertex,
                new URL("./Shaders/checkpoint.frag", import.meta.url),
                this.vertexBuffer,
                this.checkpointVertices
            )
        );
        await this.shaderManager.register(
            "filament",
            createFilamentShaderConfig(
                vertex,
                new URL("./Shaders/filament.frag", import.meta.url),
                this.vertexBuffer,
                this.filamentVertices
            )
        );
        await this.shaderManager.register(
            "player",
            createPlayerShaderConfig(
                vertex,
                new URL("./Shaders/player.frag", import.meta.url),
                this.vertexBuffer,
                this.playerVertices
            )
        );

        await this.shaderManager.register(
            "gameplayButtons",
            createGameplayButtonsShaderConfig(
                vertex,
                new URL("./Shaders/gameplayButtons.frag", import.meta.url),
                this.vertexBuffer,
                this.fullscreenVertices
            )
        );

        await this.shaderManager.register(
            "mainMenu",
            createMainMenuShaderConfig(
                vertex,
                new URL("./Shaders/mainMenu.frag", import.meta.url),
                this.vertexBuffer,
                this.fullscreenVertices
            )
        );

        await this.shaderManager.register(
            "levelCompleted",
            createLevelCompletedShaderConfig(
                vertex,
                new URL("./Shaders/levelCompleted.frag", import.meta.url),
                this.vertexBuffer,
                this.fullscreenVertices
            )
        );

        await this.shaderManager.register(
            "settings",
            createSettingsShaderConfig(
                vertex,
                new URL("./Shaders/settings.frag", import.meta.url),
                this.vertexBuffer,
                this.fullscreenVertices
            )
        );

        await this.shaderManager.register(
            "resultsPreview",
            createResultsPreviewShaderConfig(
                vertex,
                new URL("./Shaders/resultsPreview.frag", import.meta.url),
                this.vertexBuffer,
                this.fullscreenVertices
            )
        );
    }

    createQuadVertices(bounds, oldVertices) {

        oldVertices[0]  = bounds.left;
        oldVertices[1]  = bounds.top;
        oldVertices[2]  = 0;
        oldVertices[3]  = 1;

        oldVertices[4]  = bounds.right;
        oldVertices[5]  = bounds.top;
        oldVertices[6]  = 1; 
        oldVertices[7]  = 1;

        oldVertices[8]  = bounds.left;
        oldVertices[9]  = bounds.bottom;
        oldVertices[10] = 0;
        oldVertices[11] = 0;

        oldVertices[12] = bounds.left;
        oldVertices[13] = bounds.bottom;
        oldVertices[14] = 0;
        oldVertices[15] = 0;

        oldVertices[16] = bounds.right;
        oldVertices[17] = bounds.top;
        oldVertices[18] = 1;
        oldVertices[19] = 1;

        oldVertices[20] = bounds.right;
        oldVertices[21] = bounds.bottom;
        oldVertices[22] = 1;
        oldVertices[23] = 0;

        return oldVertices;
    }

    updateFullscreenQuad() {

        this.createQuadVertices(
            {
                left: 0,
                top: 0,
                right: this.gl.drawingBufferWidth,
                bottom: this.gl.drawingBufferHeight
            },
            this.fullscreenVertices
        );

    }

    prepareCameraData(camera) {

        this.fullscreenResolution[0] = this.canvas.width;
        this.fullscreenResolution[1] = this.canvas.height;

        this.frameCameraPosition[0] = camera.x;
        this.frameCameraPosition[1] = camera.y;

        this.frameCenterPosition[0] = this.canvas.width * 0.5;
        this.frameCenterPosition[1] = this.canvas.height * 0.5;
    }

    preparePlayerData(player){
        this.framePlayerPosition[0] = player.x;
        this.framePlayerPosition[1] = player.y;
    }

    uploadLevelBoundsData(bounds) {

        const count = Math.min(bounds.length, this.maxBounds);
        const u = this.boundVariables;

        for (let i = 0; i < count; i++) {
            const geometry = bounds[i].geometry;

            u.boundPositions[i * 2] = geometry.x;
            u.boundPositions[i * 2 + 1] = geometry.y;

            u.boundSizes[i * 2] = geometry.width;
            u.boundSizes[i * 2 + 1] = geometry.height;

            u.boundRadii[i] = geometry.radius;
            u.boundAngles[i] = geometry.angle;
            u.boundExternal[i] = bounds[i].external ? 1 : 0;
            u.boundBehavior[i] = bounds[i].behavior;
        }

        this.boundCount = count;

        this.shaderManager.activate("background", "framebuffer");

        this.shaderManager.upload("background", {
            u_gridSize: 200.0,
            u_boundCount: count,
            "u_boundPositions[0]": u.boundPositions,
            "u_boundSizes[0]": u.boundSizes,
            "u_boundRadii[0]": u.boundRadii,
            "u_boundAngles[0]": u.boundAngles,
            "u_boundExternal[0]": u.boundExternal,
            "u_boundBehavior[0]": u.boundBehavior
        });
    }

    prepareRippleData(ripples) {

        const rippleCount = Math.min(ripples.length, 8);
        const u_ripple = this.rippleVariables;

        u_ripple.rippleCount = rippleCount;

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
    }

    updateDitheringQuad(){
        this.createQuadVertices(
            {
                left: -1,
                top: -1,
                right: 1,
                bottom: 1
            }, 
            this.ditherVertices
        );
    }

    renderDithering() {

        const sm = this.shaderManager;
        const uniforms = this.ditheringUniforms;

        sm.activate("dithering", "canvas");

        sm.setBlending(false);
        sm.clear();
        sm.bindFramebufferTexture();

        uniforms.u_ditheringEnabled =
            this.ditheringEnabled ? 1 : 0;

        uniforms.u_resolution[0] = this.fullscreenResolution[0];
        uniforms.u_resolution[1] = this.fullscreenResolution[1];

        sm.upload("dithering", uniforms);
        sm.uploadGeometry("dithering");
        sm.draw();
    }

    renderBackground(camera, ripples) {

        this.prepareRippleData(ripples);

        const rippleData = this.rippleVariables;
        const sm = this.shaderManager;

        sm.activate("background", "framebuffer");

        sm.upload("background", {

            u_resolution: this.fullscreenResolution,
            u_cameraPosition: this.frameCameraPosition,

            u_zoom: camera.zoom,
            u_compression: camera.compression,
            u_viewRadius: camera.viewRadius,

            u_rippleCount: rippleData.rippleCount,

            "u_ripplePositions[0]": rippleData.ripplePositions,
            "u_rippleAges[0]": rippleData.rippleAges,
            "u_rippleSpeeds[0]": rippleData.rippleSpeeds,
            "u_rippleAmplitudes[0]": rippleData.rippleAmplitudes,
            "u_rippleFrequencies[0]": rippleData.rippleFrequencies,
            "u_rippleDurations[0]": rippleData.rippleDurations,
            "u_rippleWidth[0]": rippleData.rippleWidths

        });
        sm.uploadGeometry("background");

        sm.draw();
    }

    renderPlayer(player, camera) {

        this.tailPoints = calculateTangentPoints(player);

        const screenPosition = camera.worldToScreen(
            player.x,
            player.y
        );

        const padding =
            player.radius * camera.zoom + this.playerPadding;

        const bounds = {
            left: Math.max(0, screenPosition.x - padding),
            right: Math.min(
                this.canvas.width,
                screenPosition.x + padding
            ),
            top: Math.max(0, screenPosition.y - padding),
            bottom: Math.min(
                this.canvas.height,
                screenPosition.y + padding
            )
        };

        if (
            bounds.right <= bounds.left ||
            bounds.bottom <= bounds.top
        ) {
            return;
        }

        bounds.width = bounds.right - bounds.left;
        bounds.height = bounds.bottom - bounds.top;

        this.createQuadVertices(
            bounds,
            this.playerVertices
        );

        this.framePlayerPosition[0] = player.x;
        this.framePlayerPosition[1] = player.y;

        const sm = this.shaderManager;

        sm.activate("player", "framebuffer");

        sm.upload("player", {

            u_resolution: this.fullscreenResolution,

            u_cameraPosition: this.frameCameraPosition,
            u_playerPosition: this.framePlayerPosition,

            u_tailA: this.tailPoints.a,
            u_tailB: this.tailPoints.b,
            u_tailC: [
                player.Tail.x,
                player.Tail.y
            ],

            u_zoom: camera.zoom,
            u_compression: camera.compression,
            u_viewRadius: camera.viewRadius,

            u_playerRadius: player.radius,
            u_rippleDistance: player.rippleDistance,

            u_hasTail: this.tailPoints.hasTail ? 1 : 0

        });

        sm.uploadGeometry("player");
        sm.draw();
    }

    renderOrbs(orbs, camera) {

        const count = orbs.length;

        if (count === 0) return;

        let offset = 0;

        for (const orb of orbs) {

            this.orbInstanceData[offset++] = orb.x;
            this.orbInstanceData[offset++] = orb.y;
            this.orbInstanceData[offset++] = orb.radius;
            this.orbInstanceData[offset++] = orb.inRange ? 1 : 0;
            this.orbInstanceData[offset++] = orb.spinAngle;
            this.orbInstanceData[offset++] = orb.interactionCount;
        }

        const sm = this.shaderManager;

        const result = sm.uploadInstanceData(
            this.orbInstanceBuffer,
            this.orbInstanceData,
            count,
            this.orbInstanceCapacity,
            6,
            this.gl.DYNAMIC_DRAW
        );

        this.orbInstanceData = result.data;
        this.orbInstanceCapacity = result.capacity;

        sm.activate("orb", "framebuffer");

        sm.upload("orb", {

            u_resolution: this.fullscreenResolution,

            u_color: [0.3, 0.3, 0.3, 1.0],

            u_screenCenter: this.frameCenterPosition,

            u_cameraPosition: this.frameCameraPosition,

            u_viewRadius: camera.viewRadius,
            u_compression: camera.compression,
            u_zoom: camera.zoom,

            u_orbBoundPadding: this.orbPadding

        });

        sm.uploadGeometry("orb");

        sm.draw(count);
    }

    prepareCheckpointData(position, radius, camera, player) {

        this.checkpointBounds.left = 10000;
        this.checkpointBounds.right = -10000;
        this.checkpointBounds.top = 10000;
        this.checkpointBounds.bottom = -10000;

        // Project checkpoint perimeter.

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

        const bounds = this.checkpointBounds;

        // Padding.

        bounds.left -= this.checkpointPadding;
        bounds.right += this.checkpointPadding;
        bounds.top -= this.checkpointPadding;
        bounds.bottom += this.checkpointPadding;

        // Dimensions and center.

        bounds.width = bounds.right - bounds.left;
        bounds.height = bounds.bottom - bounds.top;

        bounds.center.x = (bounds.left + bounds.right) * 0.5;
        bounds.center.y = (bounds.top + bounds.bottom) * 0.5;

        // Vertices.

        this.createQuadVertices(bounds, this.checkpointVertices);

        // Player distance.

        this.checkpointPlayerDistance = Math.hypot(
            player.x - position[0],
            player.y - position[1]
        );

        // Uniforms.

        const uniforms = this.checkpointUniforms;

        uniforms.u_resolution[0] = this.canvas.width;
        uniforms.u_resolution[1] = this.canvas.height;

        uniforms.u_size[0] = bounds.width;
        uniforms.u_size[1] = bounds.height;

        uniforms.u_screenPosition[0] = bounds.center.x;
        uniforms.u_screenPosition[1] = bounds.center.y;

        uniforms.u_screenCenter[0] = this.canvas.width * 0.5;
        uniforms.u_screenCenter[1] = this.canvas.height * 0.5;
    }

    renderCheckpoint(position, radius, player, camera, checkpointRotation, checkpointUnlocked, render_time) {

        this.prepareCheckpointData(position, radius, camera, player);

        const uniforms = this.checkpointUniforms;
        const sm = this.shaderManager;

        sm.activate("checkpoint", "framebuffer");

        sm.upload("checkpoint", {

            u_resolution: this.fullscreenResolution,
            u_size: uniforms.u_size,
            u_color: uniforms.u_color,

            u_screenPosition: uniforms.u_screenPosition,
            u_cameraPosition: this.frameCameraPosition,
            u_checkpointPosition: position,

            u_viewRadius: camera.viewRadius,
            u_compression: camera.compression,
            u_zoom: camera.zoom,

            u_checkpointRadius: radius,
            u_playerDistance: this.checkpointPlayerDistance,

            u_time: render_time,
            u_rotation: checkpointRotation,

            u_screenCenter: uniforms.u_screenCenter,

            u_checkpointUnlocked: checkpointUnlocked ? 1 : 0

        });

        sm.uploadGeometry("checkpoint");
        sm.draw();
    }


    prepareFilamentData(player, orb, camera) {

        const playerScreen = camera.worldToScreen(
            player.x,
            player.y
        );

        const orbScreen = camera.worldToScreen(
            orb.x,
            orb.y
        );

        const padding = this.filamentPadding;

        const bounds = this.filamentBounds;

        bounds.left = Math.max(
            0,
            Math.min(playerScreen.x, orbScreen.x) - padding
        );

        bounds.right = Math.min(
            this.canvas.width,
            Math.max(playerScreen.x, orbScreen.x) + padding
        );

        bounds.top = Math.max(
            0,
            Math.min(playerScreen.y, orbScreen.y) - padding
        );

        bounds.bottom = Math.min(
            this.canvas.height,
            Math.max(playerScreen.y, orbScreen.y) + padding
        );

        if (
            bounds.right <= bounds.left ||
            bounds.bottom <= bounds.top
        ) {
            return false;
        }

        bounds.width = bounds.right - bounds.left;
        bounds.height = bounds.bottom - bounds.top;

        this.frameActiveOrbPosition[0] = orb.x;
        this.frameActiveOrbPosition[1] = orb.y;

        this.createQuadVertices(
            bounds,
            this.filamentVertices
        );

        return true;
    }

    renderFilament(render_time, player, orb, camera) {

        if (!this.prepareFilamentData(player, orb, camera)) {
            return;
        }

        const sm = this.shaderManager;

        sm.activate("filament", "framebuffer");

        sm.upload("filament", {

            u_resolution: this.fullscreenResolution,

            u_playerPosition: this.framePlayerPosition,

            u_orbPosition: this.frameActiveOrbPosition,

            u_cameraPosition: this.frameCameraPosition,

            u_zoom: camera.zoom,

            u_compression: camera.compression,

            u_viewRadius: camera.viewRadius,

            u_time: render_time,

            u_color: [0.45, 0.75, 1.0, 1.0]

        });

        sm.uploadGeometry("filament");

        sm.draw();
    }

    prepareGameplayButtonsData(gameplayButtons) {

        let i = 0;

        const buttonInteractions = this.buttonInteractions;

        for (const id of Object.keys(gameplayButtons.buttons)) {

            const button = gameplayButtons.buttons[id];
            const circle = gameplayButtons.circles[id];

            buttonInteractions.u_enabled[i] = button.enabled ? 1 : 0;
            buttonInteractions.u_hovered[i] = button.hovered ? 1 : 0;
            buttonInteractions.u_pressed[i] = button.pressed ? 1 : 0;

            buttonInteractions.u_icons[i] =
                gameplayButtons.iconIDs[button.icon] ?? 0;

            buttonInteractions.u_positions[i * 2] = circle.x;
            buttonInteractions.u_positions[i * 2 + 1] = circle.y;

            i++;
        }
    }

    renderGameplayButtons(gameplayButtons) {

        this.prepareGameplayButtonsData(gameplayButtons);

        const sm = this.shaderManager;
        const buttonInteractions = this.buttonInteractions;

        sm.activate("gameplayButtons", "framebuffer");

        sm.upload("gameplayButtons", {

            u_resolution: this.fullscreenResolution,
            u_center: this.frameCenterPosition,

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
        sm.uploadGeometry("gameplayButtons");

        sm.draw();
    }

    prepareMainMenuData(game) {

        const levels = game.levelManager.levels;

        for (let i = 0; i < levels.length; i++) {

            this.levelUnlocked[i] =
                game.levelManager.isUnlocked(i) ? 1 : 0;

            this.levelCompleted[i] =
                game.levelManager.isCompleted(i) ? 1 : 0;

            this.levelRecord[i] =
                game.saveManager.getLevelRecord(i);
        }
    }  

    renderMainMenu(game) {

        this.prepareMainMenuData(game);

        const sm = this.shaderManager;
        const camera = game.camera;

        sm.activate("mainMenu");

        sm.upload("mainMenu", {

            u_resolution: this.fullscreenResolution,

            u_levelCount: game.levelManager.levels.length,
            u_levelUnlocked: this.levelUnlocked,
            u_levelCompleted: this.levelCompleted,
            u_levelRecord: this.levelRecord,

            u_cameraPosition: this.frameCameraPosition,

            u_zoom: camera.zoom,
            u_compression: camera.compression,
            u_viewRadius: camera.viewRadius,

            u_levelSpacing: game.menuLevelSpacing

        });

        sm.uploadGeometry("mainMenu");
        sm.draw();

        this.renderGameplayButtons(game.gameplayButtons);
    }

    renderLevelCompleted(game) {

        const sm = this.shaderManager;
        const results = game.levelResults;

        sm.activate("levelCompleted");

        sm.upload("levelCompleted", {

            u_resolution: this.fullscreenResolution,

            u_starAnimationTimer: game.starAnimationTimer,

            u_completionStar: Number(results.stars.completion),
            u_orbMasteryStar: Number(results.stars.orbMastery),
            u_speedStar: Number(results.stars.speed)

        });

        sm.uploadGeometry("levelCompleted");

        sm.draw();

        this.renderGameplayButtons(game.gameplayButtons);
    }

    renderSettings(game) {

        const gl = this.gl;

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

        const sm = this.shaderManager;

        sm.activate("settings", "framebuffer");

        sm.upload("settings", {

            u_resolution: this.fullscreenResolution,

            u_cameraPosition: this.frameCameraPosition,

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

        sm.uploadGeometry("settings");

        sm.draw();

        this.renderGameplayButtons(game.gameplayButtons);
    }

    prepareResultsPreviewData(game) {

        const results = game.levelResults;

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

        this.resultsPreviewUniforms.u_completionStarState =
            results === null ? 1 : 2;

        this.resultsPreviewUniforms.u_orbMasteryStarState =
            results === null
                ? (orbMastery ? 1 : 0)
                : (results.stars.orbMastery ? 2 : 0);

        this.resultsPreviewUniforms.u_speedStarState =
            results === null
                ? (speedEligible ? 1 : 0)
                : (results.stars.speed ? 2 : 0);

        this.resultsPreviewUniforms.u_timerProgress =
            Number.isFinite(starTime) && starTime > 0
                ? game.levelTimer / starTime
                : 0;
    }

    renderResultsPreview(game) {

        this.prepareResultsPreviewData(game);

        const uniforms = this.resultsPreviewUniforms;
        const sm = this.shaderManager;

        sm.activate("resultsPreview", "framebuffer");

        sm.upload("resultsPreview", {

            u_resolution: this.fullscreenResolution,

            u_viewRadius: game.camera.viewRadius,
            u_timerProgress: uniforms.u_timerProgress,

            u_completionStarState: uniforms.u_completionStarState,
            u_orbMasteryStarState: uniforms.u_orbMasteryStarState,
            u_speedStarState: uniforms.u_speedStarState

        });

        sm.uploadGeometry("resultsPreview");
        sm.draw();
    }

    renderGameplay(game, render_time) {
        const ripples = game.rippleManager.getActiveRipples();
    

        this.renderBackground(game.camera, ripples);

        this.renderOrbs(game.level.orbs, game.camera);


        const checkpointUnlocked =
            game.level.orbs.every(orb => orb.interactionCount > 0);


        this.renderCheckpoint(
            game.level.checkpoint_position,
            game.level.checkpoint_radius,
            game.player,
            game.camera,
            game.checkpointRotation,
            checkpointUnlocked,
            render_time
        );

        this.renderPlayer(game.player, game.camera);

        if (game.player.engaged && game.player.engagedOrb) {
            this.renderFilament(
                render_time,
                game.player,
                game.player.engagedOrb,
                game.camera
            );
        }


    }

    renderPlaying(game, render_time) {
        if (game.new_level){
            this.uploadLevelBoundsData(game.level.bounds);
        }

        this.renderGameplay(game, render_time);

        this.renderResultsPreview(game);


        this.renderGameplayButtons(game.gameplayButtons);

    }

    renderPaused(game, render_time) {
        this.renderPlaying(game, render_time);

    }

    render(game) {

        if (
            this.shaderManager.resizeFramebuffer(this.canvas)
        ) {
            this.updateFullscreenQuad();
            this.updateDitheringQuad();
            game.gameplayButtons.updateLayout();
        }

        this.prepareCameraData(game.camera);
        this.preparePlayerData(game.player);


        this.shaderManager.beginScene();

        const render_time = performance.now() * 0.001;

        switch (game.stateManager.current) {

            case "PLAYING":
                this.renderPlaying(game, render_time);
                break;

            case "MAIN_MENU":
                this.renderMainMenu(game);
                break;

            case "LOADING":
                
                break;

            case "PAUSED":
                this.renderPaused(game, render_time);
                break;

            case "LEVEL_COMPLETED":
                this.renderLevelCompleted(game, render_time);
                break;

            case "SETTINGS":
                this.renderSettings(game, render_time);
                break;
        }


        this.renderDithering();

    }

}

