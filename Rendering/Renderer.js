import { ditheringSettings } from "./Dithering.js";
import { createBackgroundShaderConfig } from "./ShaderConfig/BackgroundShaderConfig.js";
import { createOrbShaderConfig } from "./ShaderConfig/OrbShaderConfig.js";
import { createCheckpointShaderConfig } from "./ShaderConfig/CheckpointShaderConfig.js";
import { createFilamentShaderConfig } from "./ShaderConfig/FilamentShaderConfig.js";
import { createPlayerShaderConfig } from "./ShaderConfig/PlayerShaderConfig.js";
import { createPlayer2ShaderConfig } from "./ShaderConfig/Player2ShaderConfig.js";
import { createPlayer3ShaderConfig } from "./ShaderConfig/Player3ShaderConfig.js";
import { createGameplayButtonsShaderConfig } from "./ShaderConfig/ButtonsShaderConfig.js";
import { createMainMenuShaderConfig } from "./ShaderConfig/MainMenuShaderConfig.js";
import { createLevelCompletedShaderConfig } from "./ShaderConfig/LevelCompletedShaderConfig.js";
import { createSettingsShaderConfig } from "./ShaderConfig/SettingsShaderConfig.js";
import { createResultsPreviewShaderConfig } from "./ShaderConfig/ResultsPreviewShaderConfig.js";
import { createDitheringShaderConfig } from "./ShaderConfig/DitherShaderConfig.js";
import { loadTexture } from "./Texture.js";
import { PLAYER_SKINS } from "./PlayerSkins.js";


import {
    calculateTangentPoints,

} from "./Geometry.js";


import{
    ShaderManager
} from "./ShaderManager.js"

import { RenderPerformanceManager } from "./RenderPerformanceManager.js";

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

        
        this.performanceLogsEnabled = true;
        this.performanceManager = new RenderPerformanceManager(gl);
        this.shaderManager = new ShaderManager(
            gl,
            this.performanceManager
        );
        this.shaderManager.createFramebuffer(canvas);
        this.gameOverviewTexture = null;



        this.updateFullscreenQuad();
        this.updateDitheringQuad();


        this.fullscreenBuffer = gl.createBuffer();

        gl.bindBuffer(gl.ARRAY_BUFFER, this.fullscreenBuffer);

        gl.bufferData(
            gl.ARRAY_BUFFER,
            this.fullscreenVertices,
            gl.STATIC_DRAW
        );

        this.ditherVertexBuffer = gl.createBuffer();

        gl.bindBuffer(gl.ARRAY_BUFFER, this.ditherVertexBuffer);

        gl.bufferData(
            gl.ARRAY_BUFFER,
            this.ditherVertices,
            gl.STATIC_DRAW
        );

        this.vertexBuffer = gl.createBuffer();

        gl.bindBuffer(gl.ARRAY_BUFFER, this.vertexBuffer);

        gl.bufferData(
            gl.ARRAY_BUFFER,
            this.fullscreenVertices.byteLength,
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
            u_fitTexture: 0,
            u_viewRadius: 0,
            u_colorScale: 1,

            "u_backgroundPalette[0]": new Float32Array(
                this.ditherObject.backgroundPalette
                    .flat()
                    .map(value => value / 255)
            ),

            "u_foregroundPalette[0]": new Float32Array(
                this.ditherObject.foregroundPalette
                    .flat()
                    .map(value => value / 255)
            )
        };


        this.fullscreenResolution = new Float32Array(2);
        this.frameCameraPosition = new Float32Array(2);
        this.frameCenterPosition = new Float32Array(2);
        this.framePlayerPosition = new Float32Array(2);
        this.player2PointPositions = new Float32Array(64);
        this.framePlayer2ScreenPosition = new Float32Array(2);
        this.framePlayer2Size = new Float32Array(2);
        this.frameActiveOrbPosition = new Float32Array(2);
        this.frameSkinPreviewClipCenter = new Float32Array(2);
        this.skinPreviewClipEnabled = 0;
        this.skinPreviewClipRadius = 0;

        //player uniforms

        this.tailPoints = null;
        this.playerBounds = {
            left:0,
            top: 0,
            right: 0,
            bottom: 0
        };
        this.skinPreviewPlayer = {
            x: 0,
            y: 0,
            radius: 0,
            Tail: { x: 0, y: 0 },
            rippleDistance: 0,
            tailPositions: {
                x: new Array(32).fill(0),
                y: new Array(32).fill(0)
            }
        };

        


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
                this.ditherVertexBuffer,
                this.ditherVertices
            )
        );

        await this.shaderManager.register(
            "background",
            createBackgroundShaderConfig(
                vertex,
                new URL("./Shaders/background.frag", import.meta.url),
                this.fullscreenBuffer,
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
            "player2",
            createPlayer2ShaderConfig(
                vertex,
                new URL("./Shaders/player2.frag", import.meta.url),
                this.vertexBuffer,
                this.playerVertices
            )
        );

        await this.shaderManager.register(
            "player3",
            createPlayer3ShaderConfig(
                vertex,
                new URL("./Shaders/player3.frag", import.meta.url),
                this.vertexBuffer,
                this.playerVertices
            )
        );

        await this.shaderManager.register(
            "gameplayButtons",
            createGameplayButtonsShaderConfig(
                vertex,
                new URL("./Shaders/gameplayButtons.frag", import.meta.url),
                this.fullscreenBuffer,
                this.fullscreenVertices
            )
        );

        await this.shaderManager.register(
            "mainMenu",
            createMainMenuShaderConfig(
                vertex,
                new URL("./Shaders/mainMenu.frag", import.meta.url),
                this.fullscreenBuffer,
                this.fullscreenVertices
            )
        );

        await this.shaderManager.register(
            "levelCompleted",
            createLevelCompletedShaderConfig(
                vertex,
                new URL("./Shaders/levelCompleted.frag", import.meta.url),
                this.fullscreenBuffer,
                this.fullscreenVertices
            )
        );

        await this.shaderManager.register(
            "settings",
            createSettingsShaderConfig(
                vertex,
                new URL("./Shaders/settings.frag", import.meta.url),
                this.fullscreenBuffer,
                this.fullscreenVertices
            )
        );

        await this.shaderManager.register(
            "resultsPreview",
            createResultsPreviewShaderConfig(
                vertex,
                new URL("./Shaders/resultsPreview.frag", import.meta.url),
                this.fullscreenBuffer,
                this.fullscreenVertices
            )
        );

        this.gameOverviewTexture = await loadTexture(
            this.gl,
            new URL("../Assets/game_overview_01.png", import.meta.url)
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

        this.measurePerformance("data.levelBounds", () => {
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
        });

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

    renderDithering(
        texture = null,
        target = "canvas",
        ditheringEnabled = this.ditheringEnabled,
        viewRadius = 0,
        colorScale = 1
    ) {

        const sm = this.shaderManager;
        const uniforms = this.ditheringUniforms;

        sm.activate("dithering", target);

        sm.setBlending(false);
        if (target === "canvas") {
            sm.clear();
        }
        sm.bindFramebufferTexture(texture ?? sm.frameBufferTexture);

        uniforms.u_ditheringEnabled = ditheringEnabled ? 1 : 0;
        uniforms.u_fitTexture = viewRadius > 0 ? 1 : 0;
        uniforms.u_resolution = this.fullscreenResolution;
        uniforms.u_viewRadius = viewRadius;
        uniforms.u_colorScale = colorScale;

        sm.upload("dithering", uniforms);
        sm.uploadGeometry("dithering");
        sm.draw();
        sm.unbindFramebufferTexture();
    }

    renderBackground(camera, ripples) {

        this.measurePerformance("data.ripples", () => {
            this.prepareRippleData(ripples);
        });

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

    renderPlayer(player, camera, skin) {

        this.tailPoints = calculateTangentPoints(player);

        const screenPosition = camera.worldToScreen(
            player.x,
            player.y
        );
        const tailScreenPosition = camera.worldToScreen(
            player.Tail.x,
            player.Tail.y
        );

        const padding =
            player.radius * camera.zoom + skin.bounds.padding;

        const bounds = {
            left: Math.max(
                0,
                Math.min(screenPosition.x, tailScreenPosition.x) - padding
            ),
            right: Math.min(
                this.canvas.width,
                Math.max(screenPosition.x, tailScreenPosition.x) + padding
            ),
            top: Math.max(
                0,
                Math.min(screenPosition.y, tailScreenPosition.y) - padding
            ),
            bottom: Math.min(
                this.canvas.height,
                Math.max(screenPosition.y, tailScreenPosition.y) + padding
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

            u_previewClipEnabled: this.skinPreviewClipEnabled,
            u_previewClipCenter: this.frameSkinPreviewClipCenter,
            u_previewClipRadius: this.skinPreviewClipRadius,

            u_hasTail: this.tailPoints.hasTail ? 1 : 0

        });

        sm.uploadGeometry("player");
        sm.draw();
    }

    renderPlayerHistory(player, camera, skin) {
        const tailPositions = player.tailPositions;
        const historyPointCount = tailPositions.x.length;

        if (
            historyPointCount !== skin.bounds.pointCount ||
            tailPositions.y.length !== historyPointCount
        ) {
            throw new Error(
                `Skin '${skin.id}' requires ${skin.bounds.pointCount} paired tail-history positions.`
            );
        }

        const tailLength = skin.tailLength === undefined
            ? 1
            : skin.tailLength;
        const pointCount = Math.max(
            2,
            Math.floor(historyPointCount * tailLength)
        );
        const bounds = this.playerBounds;
        bounds.left = Infinity;
        bounds.right = -Infinity;
        bounds.top = Infinity;
        bounds.bottom = -Infinity;

        for (let i = 0; i < pointCount; i++) {
            const x = tailPositions.x[i];
            const y = tailPositions.y[i];
            const radius = player.radius * (1 - i / (pointCount - 1));
            const screenPosition = camera.worldToScreen(x, y);
            const padding = radius * camera.zoom + skin.bounds.padding;

            this.player2PointPositions[i * 2] = x;
            this.player2PointPositions[i * 2 + 1] = y;

            bounds.left = Math.min(bounds.left, screenPosition.x - padding);
            bounds.right = Math.max(bounds.right, screenPosition.x + padding);
            bounds.top = Math.min(bounds.top, screenPosition.y - padding);
            bounds.bottom = Math.max(bounds.bottom, screenPosition.y + padding);
        }

        bounds.left = Math.max(0, bounds.left);
        bounds.right = Math.min(this.canvas.width, bounds.right);
        bounds.top = Math.max(0, bounds.top);
        bounds.bottom = Math.min(this.canvas.height, bounds.bottom);

        if (
            bounds.right <= bounds.left ||
            bounds.bottom <= bounds.top
        ) {
            return;
        }

        this.framePlayer2ScreenPosition[0] = bounds.left;
        this.framePlayer2ScreenPosition[1] = bounds.top;
        this.framePlayer2Size[0] = bounds.right - bounds.left;
        this.framePlayer2Size[1] = bounds.bottom - bounds.top;

        this.createQuadVertices(bounds, this.playerVertices);

        const sm = this.shaderManager;
        sm.activate(skin.shader, "framebuffer");
        sm.upload(skin.shader, {
            u_resolution: this.fullscreenResolution,
            u_screenPosition: this.framePlayer2ScreenPosition,
            u_size: this.framePlayer2Size,
            u_cameraPosition: this.frameCameraPosition,
            u_zoom: camera.zoom,
            u_compression: camera.compression,
            u_viewRadius: camera.viewRadius,
            u_pointCount: pointCount,
            "u_pointPositions[0]": this.player2PointPositions,
            u_playerRadius: player.radius,
            u_smoothness: player.radius * 0.08,
            u_previewClipEnabled: this.skinPreviewClipEnabled,
            u_previewClipCenter: this.frameSkinPreviewClipCenter,
            u_previewClipRadius: this.skinPreviewClipRadius
        });

        sm.uploadGeometry(skin.shader);
        sm.draw();
    }

    renderPlayerSkin(player, camera, skin, previewClip = null) {

        this.skinPreviewClipEnabled = previewClip ? 1 : 0;
        this.frameSkinPreviewClipCenter[0] =
            previewClip ? previewClip.center.x : 0;
        this.frameSkinPreviewClipCenter[1] =
            previewClip ? previewClip.center.y : 0;
        this.skinPreviewClipRadius = previewClip
            ? previewClip.radius
            : 0;

        const drawSkin = () => {
            if (skin.shader === "player") {
                const renderPlayer = skin.shape === "circle"
                    ? {
                        ...player,
                        Tail: {
                            x: player.x,
                            y: player.y
                        }
                    }
                    : player;

                this.renderPlayer(renderPlayer, camera, skin);
            } else if (
                skin.shader === "player2" ||
                skin.shader === "player3"
            ) {
                this.renderPlayerHistory(player, camera, skin);
            } else {
                throw new Error(`Unsupported player skin shader: ${skin.shader}`);
            }
        };

        if (skin.blendMode === "replace") {
            this.shaderManager.setBlending(false);
            try {
                drawSkin();
            } finally {
                this.shaderManager.setBlending(true);
            }
        } else if (skin.blendMode === "alpha") {
            this.shaderManager.setBlending(true);
            drawSkin();
        } else {
            throw new Error(`Unsupported blend mode for player skin '${skin.id}'.`);
        }
    }

    getPlayerSkinTransitionOffsets(game) {

        const transition = game.playerSkinTransition;
        if (!transition) return null;

        const normalizedProgress = Math.min(
            1,
            transition.elapsed / transition.duration
        );
        const progress =
            normalizedProgress * normalizedProgress *
            (3.0 - 2.0 * normalizedProgress);
        const slideDistance =
            game.settingsLayout.selectors.playerSkin.previewRadius * 2.0;

        return {
            fromOffset: -transition.direction * slideDistance * progress,
            toOffset:
                transition.direction * slideDistance * (1.0 - progress)
        };
    }

    renderPlayerSkinPreviewAt(game, skinIndex, yOffset, previewClip) {

        const skin = PLAYER_SKINS[skinIndex];
        if (!skin || !game.isPlayerSkinUnlocked(skin)) return;

        const selector = game.settingsLayout.selectors.playerSkin;
        const preview = this.skinPreviewPlayer;
        const x = selector.position[0];
        const y = selector.position[1] + yOffset;

        preview.x = x;
        preview.y = y;
        preview.radius = selector.previewPlayerRadius;
        preview.Tail.x = skin.shape === "circle"
            ? x
            : x - preview.radius * 2.1;
        preview.Tail.y = y;

        if (skin.bounds.type === "tail-history") {
            const previewTailSpread =
                skin.previewTailSpread === undefined
                    ? 1
                    : skin.previewTailSpread;

            for (let i = 0; i < skin.bounds.pointCount; i++) {
                const progress = i / (skin.bounds.pointCount - 1);
                preview.tailPositions.x[i] =
                    x - progress * preview.radius * 2.1 * previewTailSpread;
                preview.tailPositions.y[i] =
                    y +
                    Math.sin(progress * Math.PI) *
                    preview.radius * 0.45 * previewTailSpread;
            }
        }

        this.renderPlayerSkin(preview, game.camera, skin, previewClip);
    }

    renderPlayerSkinPreview(game) {

        const selector = game.settingsLayout.selectors.playerSkin;
        const center = game.camera.worldToScreen(
            selector.position[0],
            selector.position[1]
        );
        const projection = game.camera.getProjectionScale(
            selector.position[0],
            selector.position[1]
        );
        const previewClip = {
            center,
            radius: Math.max(
                0,
                selector.previewRadius * projection.radial -
                    selector.previewClipInset
            )
        };
        const transitionOffsets = this.getPlayerSkinTransitionOffsets(game);

        if (transitionOffsets) {
            const transition = game.playerSkinTransition;

            this.renderPlayerSkinPreviewAt(
                game,
                transition.fromIndex,
                transitionOffsets.fromOffset,
                previewClip
            );
            this.renderPlayerSkinPreviewAt(
                game,
                transition.toIndex,
                transitionOffsets.toOffset,
                previewClip
            );
        } else {
            this.renderPlayerSkinPreviewAt(
                game,
                game.playerSkinPreviewIndex,
                0,
                previewClip
            );
        }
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

        this.measurePerformance("data.checkpoint", () => {
            this.prepareCheckpointData(position, radius, camera, player);
        });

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

        const shouldRender = this.measurePerformance(
            "data.filament",
            () => this.prepareFilamentData(player, orb, camera)
        );
        if (!shouldRender) {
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

        this.measurePerformance("data.gameplayButtons", () => {
            this.prepareGameplayButtonsData(gameplayButtons);
        });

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

        this.measurePerformance("data.mainMenu", () => {
            this.prepareMainMenuData(game);
        });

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

        const sliders = game.settingsLayout.sliders;
        const toggles = game.settingsLayout.toggles;
        const skinSelector = game.settingsLayout.selectors.playerSkin;
        const skinSelectorActive =
            game.settingsOrder[game.selectedSettingIndex] === "playerSkin";
        const previewSkin = PLAYER_SKINS[game.playerSkinPreviewIndex];
        const skinTransition = game.playerSkinTransition;
        const skinTransitionOffsets =
            this.getPlayerSkinTransitionOffsets(game);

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
            "u_toggleSizes[0]": this.toggleSizes,

            u_skinSelectorPosition: skinSelector.position,
            u_skinSelectorActive: skinSelectorActive ? 1 : 0,
            u_skinSelectorButtonOffset: skinSelector.buttonOffset,
            u_skinSelectorButtonRadius: skinSelector.buttonRadius,
            u_skinSelectorPreviewRadius: skinSelector.previewRadius,
            u_skinSelectorUnlocked:
                game.isPlayerSkinUnlocked(previewSkin) ? 1 : 0,
            u_skinSelectorEquipped:
                !skinTransition &&
                previewSkin.id === game.settings.get("playerSkin") ? 1 : 0,
            u_skinTransitionActive: skinTransition ? 1 : 0,
            u_skinTransitionFromOffset:
                skinTransitionOffsets ? skinTransitionOffsets.fromOffset : 0,
            u_skinTransitionToOffset:
                skinTransitionOffsets ? skinTransitionOffsets.toOffset : 0,
            u_skinTransitionFromLocked: skinTransition &&
                !game.isPlayerSkinUnlocked(
                    PLAYER_SKINS[skinTransition.fromIndex]
                ) ? 1 : 0,
            u_skinTransitionToLocked: skinTransition &&
                !game.isPlayerSkinUnlocked(
                    PLAYER_SKINS[skinTransition.toIndex]
                ) ? 1 : 0

        });

        sm.uploadGeometry("settings");

        sm.draw();

        if (skinSelectorActive) {
            this.renderPlayerSkinPreview(game);
        }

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

        this.measurePerformance("data.resultsPreview", () => {
            this.prepareResultsPreviewData(game);
        });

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
        const ripples = this.measurePerformance(
            "gameplay.collectRipples",
            () => game.rippleManager.getActiveRipples()
        );

        this.measurePerformance("gameplay.background", () => {
            this.renderBackground(game.camera, ripples);
        });

        this.measurePerformance("gameplay.orbs", () => {
            this.renderOrbs(game.level.orbs, game.camera);
        });


        const checkpointUnlocked = this.measurePerformance(
            "gameplay.checkpointStatus",
            () => game.level.orbs.every(orb => orb.interactionCount > 0)
        );


        this.measurePerformance("gameplay.checkpoint", () => {
            this.renderCheckpoint(
                game.level.checkpoint_position,
                game.level.checkpoint_radius,
                game.player,
                game.camera,
                game.checkpointRotation,
                checkpointUnlocked,
                render_time
            );
        });

        const skin = PLAYER_SKINS.find(
            candidate => candidate.id === game.settings.get("playerSkin")
        );

        if (!skin || !game.isPlayerSkinUnlocked(skin)) {
            throw new Error("The equipped player skin is missing or locked.");
        }

        const drawPlayer = () => {
            this.measurePerformance(`gameplay.player.${skin.id}`, () => {
                this.renderPlayerSkin(game.player, game.camera, skin);
            });
        };

        const drawFilament = () => {
            if (game.player.engaged && game.player.engagedOrb) {
                this.measurePerformance("gameplay.filament", () => {
                    this.renderFilament(
                        render_time,
                        game.player,
                        game.player.engagedOrb,
                        game.camera
                    );
                });
            }
        };

        if (skin.renderOnTop) {
            drawFilament();
            drawPlayer();
        } else {
            drawPlayer();
            drawFilament();
        }


    }

    renderPlaying(game, render_time) {
        if (game.new_level){
            this.uploadLevelBoundsData(game.level.bounds);
        }

        this.measurePerformance("playing.gameplay", () => {
            this.renderGameplay(game, render_time);
        });

        this.measurePerformance("playing.resultsPreview", () => {
            this.renderResultsPreview(game);
        });


        this.measurePerformance("playing.buttons", () => {
            this.renderGameplayButtons(game.gameplayButtons);
        });

    }

    renderPaused(game, render_time) {
        this.renderPlaying(game, render_time);

    }

    renderCredits(game) {
        if (!this.gameOverviewTexture) {
            throw new Error("Game overview texture has not been loaded.");
        }

        const gl = this.gl;
        gl.clearColor(0, 0, 0, 0);
        gl.clear(gl.COLOR_BUFFER_BIT);

        this.renderDithering(
            this.gameOverviewTexture,
            "framebuffer",
            false,
            game.camera.viewRadius,
            0.5
        );

        this.renderGameplayButtons(game.gameplayButtons);
    }

    measurePerformance(name, callback, details = null) {
        if (
            !this.performanceLogsEnabled ||
            !this.performanceManager.performanceLogsEnabled
        ) {
            return callback();
        }

        return this.performanceManager.measure(name, callback, details);
    }

    render(game, frameTimestamp) {

        const performanceManager = this.performanceManager;
        const measurePerformance =
            this.performanceLogsEnabled &&
            performanceManager.performanceLogsEnabled;

        if (measurePerformance) {
            performanceManager.beginFrame(
                game.stateManager.current,
                frameTimestamp
            );
        }

        let frameTiming = null;

        try {
            this.measurePerformance("frame.resize", () => {
                if (
                    this.shaderManager.resizeFramebuffer(this.canvas)
                ) {
                    this.updateFullscreenQuad();
                    this.updateDitheringQuad();
                    this.shaderManager.uploadBuffer(
                        this.fullscreenBuffer,
                        this.fullscreenVertices
                    );
                    this.shaderManager.uploadBuffer(
                        this.ditherVertexBuffer,
                        this.ditherVertices
                    );
                    game.gameplayButtons.updateLayout();
                }
            });

            this.measurePerformance("frame.prepareData", () => {
                this.measurePerformance("data.camera", () => {
                    this.prepareCameraData(game.camera);
                });
                this.measurePerformance("data.player", () => {
                    this.preparePlayerData(game.player);
                });
            });

            this.measurePerformance("frame.beginScene", () => {
                this.shaderManager.beginScene();
            });

            const render_time = performance.now() * 0.001;

            this.measurePerformance(
                `state.${game.stateManager.current}`,
                () => {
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

                        case "GAME_OVERVIEW":
                            this.renderCredits(game);
                            break;
                    }
                }
            );

            this.measurePerformance("frame.dithering", () => {
                this.renderDithering();
            });

        } finally {
            if (measurePerformance) {
                frameTiming = performanceManager.endFrame();
            }
        }

        return frameTiming;
    }

}

