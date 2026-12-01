import { Camera } from "../Rendering/Camera.js";
import { Physics } from "./Physics.js";
import { OrbSpatialGrid } from "./OrbSpatialGrid.js";
import { GameState, GameStateManager } from "./GameState.js";
import { GameplayButtons } from "../UI/GameplayButtons.js";
import { ButtonLayouts } from "../UI/ButtonLayouts.js";
import { LevelManager } from "../Levels/LevelManager.js";
import { Levels } from "../Levels/levels.js";
import { AudioManager } from "../Audio/AudioManager.js";
import { RippleManager } from "./RippleManager.js";
import {
    GAME_OVER_FLAG_KEY,
    SaveManager
} from "../Save/SaveManager.js";
import { SettingsManager } from "./SettingsManager.js"; 
import { PLAYER_SKINS } from "../Rendering/PlayerSkins.js";
import { SettingsInputManager } from "./SettingsInputManager.js";
import { BoundCollisionManager } from "../Levels/Bounds/BoundsCollisionManager.js";
import { BoundTraversal } from "../Levels/Bounds/BoundsTraversal.js";


export class Game {

    constructor(renderer) {
        this.performanceLogsEnabled = true;
        this.new_level = false;
        this.input = {
            w: false,
            a: false,
            s: false,
            d: false,
            shift: false,
        };

        this.keys = {
            shiftPressed: false,
            gPressed: false,
        };
        this.mobileControls = false;
        this.mobileShiftPressed = false;

        this.audio = new AudioManager();



        this.fps = 0;

        this.frameCount = 0;

        this.fpsTimer = 0;

        this.renderer = renderer;

        this.stateManager = new GameStateManager();

        this.settings = new SettingsManager();
        this.applyAudioSettings();
        this.settingSpacing = 700;
        this.sliderLength = 400;
        this.sliderThickness = 70;
        this.settingsLayout = {
            sliders: {
                masterVolume: {
                    position: [this.settingSpacing, 0],
                    length: this.sliderLength
                },
                musicVolume: {
                    position: [2 * this.settingSpacing, 0],
                    length: this.sliderLength
                },
                sfxVolume: {
                    position: [3 * this.settingSpacing, 0],
                    length: this.sliderLength
                },
                gameZoom: {
                    position: [4 * this.settingSpacing, 0],
                    length: this.sliderLength
                }
            },

            toggles: {
                mobileControls: {
                    position: [5 * this.settingSpacing, 0],
                    size: 220
                }
            },

            selectors: {
                playerSkin: {
                    position: [0, 0],
                    buttonOffset: 500,
                    buttonRadius: 100,
                    previewRadius: 220,
                    previewClipInset: 9,
                    previewPlayerRadius: 95
                }
            }
        };
        for (const [setting, slider] of Object.entries(
            this.settingsLayout.sliders
        )) {
            slider.value = this.settings.get(setting);
        }
        this.selectedSettingIndex = 0;
        this.settingsTransition = {
            phase: "idle",
            opacity: 1.0,
            fadeSpeed: 10.0,
            targetIndex: null
        };

        this.activeSettingSliderIndex = -1;
        this.hoveredSettingSliderIndex = -1;
        this.settingsCameraMoving = false;

        this.settingsOrder = [
            ...Object.keys(this.settingsLayout.selectors),
            ...Object.keys(this.settingsLayout.sliders),
            ...Object.keys(this.settingsLayout.toggles)
        ];
        this.playerSkinPreviewIndex = PLAYER_SKINS.findIndex(
            skin =>
                skin.id === this.settings.get("playerSkin") &&
                this.isPlayerSkinUnlocked(skin)
        );
        if (this.playerSkinPreviewIndex < 0) {
            this.playerSkinPreviewIndex = PLAYER_SKINS.findIndex(
                skin => skin.unlocked
            );

            if (this.playerSkinPreviewIndex < 0) {
                throw new Error("No default player skin is available.");
            }

            this.settings.set(
                "playerSkin",
                PLAYER_SKINS[this.playerSkinPreviewIndex].id
            );
        }
        this.playerSkinTransition = null;

        this.settingsInput = new SettingsInputManager(
            renderer.canvas,
            this
        );

        this.gameplayButtons = new GameplayButtons(renderer.canvas);

        this.gameplayButtons.mobileMode = this.mobileControls;

        this.gameplayButtons.onShiftPress = () => {
            if (this.stateManager.isPlaying) {
                this.mobileShiftPressed = true;
                this.updateShiftInput();
            }
        };

        this.gameplayButtons.onShiftRelease = () => {
            this.mobileShiftPressed = false;
            this.updateShiftInput();
        };

        this.checkpointRotation = 0

        this.gameplayButtons.onButtonClick = (id, action) => {
            this.handleGameplayButtonClick(id, action);

        };
        this.updateButtonConfig();

        this.setMobileControls(
            this.settings.get("mobileControls")
        );
        this.physics = new Physics();
        this.boundCollision = new BoundCollisionManager();
        this.boundTraversal = new BoundTraversal();

        this.boundTraversal.setCollision(this.boundCollision);

        this.physics.setBoundCollision(this.boundCollision);
        this.physics.setBoundTraversal(this.boundTraversal);
        this.orbGrid = new OrbSpatialGrid(256);
        


        

        this.orb_texture = null;

        this.checkpoint_texture = null;

        this.player = {
            x: null,
            y: null,
            Tail: {
                x: null,
                y: null
            },
            tailPositions: {
                x: [],
                y: []
            },

            radius: 50,

            mass: 100,
            drag: 10,
            bounciness: 0.9,
            maxSpeed: 1000,

            vx: null,
            vy: null,

            speed: null,
            direction: null,

            ax: null,
            ay: null,

            prevVx: null,
            prevVy: null,

            orbRange: 400,
            engaged: false,
            engagedOrb: null,

            rippleDistance: 0,
            showBorder: true,

            closestOrb: null,
            tail_follow_ratio: 0.15,
            tail_follow_smoothing: 30.0,
        };

        this.camera = new Camera(
            renderer.canvas.width,
            renderer.canvas.height
        );
        this.camera.setNormalizedZoom(this.settings.get("gameZoom"));
        this.gameZoom = this.camera.zoom;


        this.saveManager = new SaveManager();

        this.levelManager = new LevelManager(Levels);

        this.levelManager.restoreProgress(
            this.saveManager.data.unlockedLevels,
            this.saveManager.data.completedLevels
        );
        
        this.rippleManager = new RippleManager();

        this.levelTimer = 0;

        this.orbEngagementCounts = new Map();

        this.levelResults = null;

        this.starAnimationTimer = 0;

        // Default main-menu selection.
        this.selectedLevelId = Levels.length > 0 ? 0 : null;

        this.menuLevelSpacing = 700

        // No level is loaded until one is selected.
        this.level = null;
        this.levelId = null;

        this.orbGrid = null;

        this.renderer.ditheringEnabled = true;

        this.setupInput();

        this.running = false;

        document.addEventListener("visibilitychange", () => {

            this.lastFrameTime = null;

            if (document.hidden) {
                this.clearGameplayInput();
                this.audio.suspend();
                return;
            }

            this.audio.resume();

        });

        window.addEventListener("pagehide", () => {
            this.audio.suspend();
        });

        document.addEventListener("visibilitychange", () => {
            //console.log("Document hidden:", document.hidden);
        });

        document.addEventListener("contextmenu", (event) => {
            event.preventDefault();
        });
        const canvas = document.querySelector("canvas");

        canvas.addEventListener("dblclick",(event) => {
            event.preventDefault();

        },{passive:false});

        const resumeAudio = () => {
            if (!document.hidden) {
                this.initializeAudio();
            }
        };

        window.addEventListener("pointerdown", resumeAudio);
        window.addEventListener("keydown", resumeAudio);
    }

    updateShiftInput() {
        this.input.shift =
            this.keys.shiftPressed ||
            this.mobileShiftPressed;
    }
    
    updateFPS(dt) {

        this.frameCount++;
        this.fpsTimer += dt;

        if (this.fpsTimer >= 1) {

            this.fps = this.frameCount / this.fpsTimer;

            //console.log(`FPS: ${this.fps.toFixed(1)}`);

            this.frameCount = 0;
            this.fpsTimer = 0;
        }

    }

    changeSelectedSetting(direction) {
        const count = this.settingsOrder.length;

        this.selectedSettingIndex =
            (this.selectedSettingIndex + direction + count) % count;

        this.settingsTransition.phase = "idle";
        this.settingsTransition.opacity = 1.0;
        this.settingsTransition.targetIndex = null;

        this.settingsCameraMoving = true;
    }

    getSettingsControl(setting) {
        return this.settingsLayout.sliders[setting] ??
            this.settingsLayout.toggles[setting] ??
            this.settingsLayout.selectors[setting];
    }

    cyclePlayerSkin(direction) {
        if (this.playerSkinTransition) return;

        const skinCount = PLAYER_SKINS.length;
        const fromIndex = this.playerSkinPreviewIndex;
        const normalizedDirection = direction < 0 ? -1 : 1;
        const toIndex =
            (fromIndex + normalizedDirection + skinCount) % skinCount;

        this.playerSkinPreviewIndex = toIndex;
        this.playerSkinTransition = {
            fromIndex,
            toIndex,
            direction: normalizedDirection,
            elapsed: 0,
            duration: 0.24
        };
    }

    updatePlayerSkinTransition(dt) {
        const transition = this.playerSkinTransition;
        if (!transition) return;

        transition.elapsed = Math.min(
            transition.duration,
            transition.elapsed + dt
        );

        if (transition.elapsed >= transition.duration) {
            this.playerSkinTransition = null;
        }
    }

    isPlayerSkinUnlocked(skin) {
        return skin.unlocked ||
            this.settings.get("unlockedPlayerSkins").includes(skin.id);
    }

    activatePlayerSkin() {
        if (this.playerSkinTransition) return false;

        const skin = PLAYER_SKINS[this.playerSkinPreviewIndex];

        if (!skin || !this.isPlayerSkinUnlocked(skin)) {
            return false;
        }

        return this.settings.set("playerSkin", skin.id);
    }

    unlockPlayerSkin(skinId) {
        const skin = PLAYER_SKINS.find(candidate => candidate.id === skinId);

        if (!skin) {
            throw new Error(`Unknown player skin: ${skinId}`);
        }

        if (this.isPlayerSkinUnlocked(skin)) {
            return false;
        }

        const unlockedSkins = this.settings.get("unlockedPlayerSkins");

        if (!this.settings.set(
            "unlockedPlayerSkins",
            [...unlockedSkins, skin.id]
        )) {
            throw new Error(`Failed to unlock player skin: ${skinId}`);
        }

        return true;
    }

    toggleSetting(setting) {

        const value = !this.settings.get(setting);

        if (!this.settings.set(setting, value)) return;

        if (setting === "mobileControls") {
            this.setMobileControls(value);
        }
    }

    updateSettingsTransition(dt) {

        this.updatePlayerSkinTransition(dt);

        const transition = this.settingsTransition;

        switch (transition.phase) {

            case "idle":
                transition.opacity = 1.0;
                break;

            case "fadeOut":

                transition.opacity = Math.max(
                    0.0,
                    transition.opacity - transition.fadeSpeed * dt
                );

                if (transition.opacity <= 0.0) {

                    this.selectedSettingIndex = transition.targetIndex;

                    transition.targetIndex = null;
                    transition.phase = "waitForCamera";
                }

                break;

            case "waitForCamera": {

                const setting = this.settingsOrder[
                    this.selectedSettingIndex
                ];

                const control = this.getSettingsControl(setting);

                const target = control.position;

                const dx = this.camera.x - target[0];
                const dy = this.camera.y - target[1];

                const distance = Math.hypot(dx, dy);

                if (distance < 5.0) {
                    transition.phase = "fadeIn";
                }

                break;
            }

            case "fadeIn":

                transition.opacity = Math.min(
                    1.0,
                    transition.opacity + transition.fadeSpeed * dt
                );

                if (transition.opacity >= 1.0) {
                    transition.phase = "idle";
                }

                break;
        }
    }

    handleGameplayButtonClick(id, action) {

        this.initializeAudio();

        const sound = "buttonPress";

        this.playSFX(sound);

        //console.log("Button clicked:", id, action);
        switch (action) {

            case "openSettings":
                this.changeState(GameState.SETTINGS)
                break;

            case "toggleSettings":
                this.changeState(
                    this.stateManager.inSettings
                        ? this.stateManager.previous
                        : GameState.SETTINGS
                );
                break;

            case "openMenu":
                this.changeState(GameState.MAIN_MENU);
                break;

            case "pause":
                this.changeState(GameState.PAUSED);
                break;

            case "resume":
                this.changeState(GameState.PLAYING);
                break;

            case "startLevel":
                this.startLevel(this.selectedLevelId);
                break;

            case "restartLevel":
                this.startLevel(this.levelManager.currentLevelId);
                break;

            case "nextLevel": {

                const nextLevelId = this.levelManager.getNextLevelId();

                if (nextLevelId !== null) {
                    this.startLevel(nextLevelId);
                } else if (
                    this.levelManager.currentLevelId ===
                    this.levelManager.levels.length - 1
                ) {
                    this.changeState(GameState.GAME_OVERVIEW);
                }
                

                break;
            }

            case "previousMenu":

                if (this.stateManager.is(GameState.SETTINGS)) {
                    this.changeSelectedSetting(-1);
                } else {
                    this.changeSelectedLevel(-1);
                }

                break;


            case "nextMenu":

                if (this.stateManager.is(GameState.SETTINGS)) {
                    this.changeSelectedSetting(1);
                } else {
                    this.changeSelectedLevel(1);
                }

                break;
            
            case "resetProgress":
                this.resetProgress();
                break;

        }

    }

    resetProgress() {

        const firstLevelId = this.levelManager.levels.length > 0 ? 0 : undefined;

        if (firstLevelId === undefined) return;

        // Reset all saved settings to their defaults.
        this.settings.reset();

        // Reset all saved progression.
        this.saveManager.resetProgress(firstLevelId);

        // Reload the game from a completely clean state.
        window.location.reload();
    }

    setAudioSetting(setting, value) {

        //console.log("Setting volume:", setting, value);

        if (!this.settings.set(setting, value)) {
            //console.log("SettingsManager rejected setting:", setting);
            return;
        }

        this.applyAudioSettings();
    }

    setGameZoom(value) {

        value = Math.max(0, Math.min(1, value));

        if (!this.settings.set("gameZoom", value)) return;

        this.gameZoom = this.camera.minZoom *
            Math.pow(this.camera.maxZoom / this.camera.minZoom, value);

        this.settingsLayout.sliders.gameZoom.value = value;

    }

    playSFX(sound) {

        this.audio.playSound(sound);

    }

    applyAudioSettings() {

        this.audio.setMasterVolume(
            this.settings.get("masterVolume")
        );

        this.audio.setMusicVolume(
            this.settings.get("musicVolume")
        );

        this.audio.setSFXVolume(
            this.settings.get("sfxVolume")
        );

    }
    
    setupInput() {

        const ditheringKeyToggleEnabled = false;

        window.addEventListener("keydown", (event) => {

            const key = event.key.toLowerCase();

            if (key === "g" && ditheringKeyToggleEnabled) {

                if (!this.keys.gPressed) {
                    this.renderer.ditheringEnabled =
                        !this.renderer.ditheringEnabled;

                    this.keys.gPressed = true;
                }

                event.preventDefault();
                return;
            }

            if (key === "shift") {
                this.keys.shiftPressed = true;
                this.updateShiftInput();

                event.preventDefault();
                return;
            }

            if (key in this.input) {
                this.input[key] = true;
                event.preventDefault();
            }

        });


        window.addEventListener("keyup", (event) => {

            const key = event.key.toLowerCase();

            if (key === "shift") {
                this.keys.shiftPressed = false;
                this.updateShiftInput();

                event.preventDefault();
                return;
            }

            if (key === "g") {

                this.keys.gPressed = false;

                event.preventDefault();
                return;
            }

            if (key in this.input) {
                this.input[key] = false;
                event.preventDefault();
            }

        });


        this.renderer.canvas.addEventListener("wheel", (event) => {

            event.preventDefault();
            
            if (this.stateManager.current === GameState.MAIN_MENU ||
                this.stateManager.current === GameState.SETTINGS ||
                this.stateManager.current === GameState.GAME_OVERVIEW
            ){
                
                return;
            }
            //console.log("mouse Wheel")
            this.camera.adjust_zoom(event.deltaY);
            this.gameZoom = this.camera.zoom;

            const normalized = this.camera.getNormalizedZoom();

            this.settings.set("gameZoom", normalized);
            this.settingsLayout.sliders.gameZoom.value = normalized;

        }, { passive: false });

    }


    clearGameplayInput() {

        for (const key of Object.keys(this.input)) {
            this.input[key] = false;
        }

        this.keys.shiftPressed = false;
        this.mobileShiftPressed = false;

        for (const button of Object.values(this.gameplayButtons.buttons)) {
            button.pressed = false;
        }

    }

    changeState(nextState) {

        if (
            this.saveManager.data[GAME_OVER_FLAG_KEY] &&
            ![
                GameState.GAME_OVERVIEW,
                GameState.SETTINGS
            ].includes(nextState)
        ) {
            nextState = GameState.GAME_OVERVIEW;
        }

        this.clearGameplayInput();
        if (nextState === GameState.PAUSED && this.mobileControls) {
            nextState = GameState.PLAYING;
        }

        this.stateManager.change(nextState);

        if (
            nextState === GameState.GAME_OVERVIEW &&
            !this.saveManager.data[GAME_OVER_FLAG_KEY]
        ) {
            this.saveManager.data[GAME_OVER_FLAG_KEY] = true;
            this.saveManager.save();
        }

        switch (nextState) {

            case GameState.MAIN_MENU:

                this.camera.zoom = 1.0;

                if (this.levelManager.currentLevelId !== null) {
                    this.selectedLevelId = this.levelManager.currentLevelId;
                }

                this.camera.set_position(
                    this.selectedLevelId * this.menuLevelSpacing,
                    0
                );

                this.audio.playMusic("menu", 1.5);
                break;

            case GameState.SETTINGS:

                this.camera.zoom = 1.0;
                this.camera.set_position(0, 0);
                this.selectedSettingIndex = 0;
                break;

            case GameState.PLAYING:

                this.camera.set_target_position(
                    this.player.x - this.player.vx * this.camera.look_behind,
                    this.player.y - this.player.vy * this.camera.look_behind
                )
                this.camera.set_position(
                    this.player.x - this.player.vx * this.camera.look_behind,
                    this.player.y - this.player.vy * this.camera.look_behind
                );

                this.camera.zoom = this.gameZoom;

                this.audio.playMusic("gameplay", 1.5);
                break;

            case GameState.PAUSED:
                if (this.stateManager.previous === GameState.PLAYING){
                    this.camera.set_target_position(
                        this.camera.x,
                        this.camera.y
                    )
                }
                else{
                    this.camera.set_target_position(
                        this.player.x - this.player.vx * this.camera.look_behind,
                        this.player.y - this.player.vy * this.camera.look_behind
                    )
                    this.camera.set_position(
                        this.player.x - this.player.vx * this.camera.look_behind,
                        this.player.y - this.player.vy * this.camera.look_behind
                    );
                        
                }
                this.camera.zoom = this.gameZoom;

                
                break;

            default:
                break;
        }

        this.updateButtonConfig();

        if (this.stateManager.isPlaying) {
            this.updateShiftInput();
        }
    }

    setMobileControls(enabled) {

        this.mobileControls = enabled;
        this.gameplayButtons.mobileMode = enabled;

        this.mobileShiftPressed = false;
        this.updateShiftInput();

        this.updateButtonConfig();

        for (const button of Object.values(this.gameplayButtons.buttons)) {
            button.pressed = false;
        }

    }

    resetLevelTracker() {

        this.levelTimer = 0;

        this.levelResults = null;

    }

    startLevel(levelId) {

        if (!this.levelManager.isUnlocked(levelId)) {
            return;
        }
        const level = this.levelManager.createLevel(levelId);

        if (!level) return;

        this.level = level;
        this.new_level = true;

        this.physics.reset(level);

        this.boundCollision.setValues(
            this.level.bounds,
            {
                iterations: 2,
                interactionRadius: 40
            }
        );


        this.physics.setBoundCollision(this.boundCollision);

        this.boundTraversal.setCollision(this.boundCollision);

        this.physics.setBoundTraversal(this.boundTraversal);
        

        this.resetLevelTracker();

        this.levelManager.setCurrentLevel(levelId);
        this.selectedLevelId = levelId;

        this.physics.reset();

        this.checkpointRotation = 0
        this.rippleManager.clear();

        // Ending checkpoint
        this.checkpointPosition = this.level.checkpoint_position;
        this.checkpointRadius = this.level.checkpoint_radius ?? 150;

        this.physics.checkpointDistance = Infinity;

        // Rebuild the orb spatial grid
        this.orbGrid = new OrbSpatialGrid(256);
        this.orbGrid.build(this.level.orbs);

        const start = this.level.start;

        this.player.x = start.position.x;
        this.player.y = start.position.y;

        this.player.Tail.x = this.player.x;
        this.player.Tail.y = this.player.y;
        this.player.tailFollow =   

        this.player.vx = start.speed.x;
        this.player.vy = start.speed.y;

        this.player.speed = Math.hypot(
            this.player.vx,
            this.player.vy
        );

        this.player.ax = 0;
        this.player.ay = 0;

        this.player.prevVx = this.player.vx;
        this.player.prevVy = this.player.vy;

        this.player.tailPositions.x = Array(32).fill(this.player.x);
        this.player.tailPositions.y = Array(32).fill(this.player.y);

        this.player.engaged = false;
        this.player.engagedOrb = null;
        this.player.rippleDistance = 0;

        this.physics.engagedOrb = null;

        // Reset nearby orb tracking
        this.updateClosestOrb();

        // Reset camera
        this.camera.set_position(
            this.player.x,
            this.player.y
        );

        this.clearGameplayInput();


        this.changeState(GameState.PLAYING);
    }

    async initializeAudio() {

        await this.audio.resume();

        if (this.stateManager.is(GameState.MAIN_MENU)) {
            this.audio.playMusic("menu", 0.7);
        }

    }

    async start() {

        await this.audio.load().catch(error => {
            console.error("Audio loading failed:", error);
        });
        await this.renderer.registerShaders();
        this.initializeAudio();
        this.changeState(
            this.saveManager.data[GAME_OVER_FLAG_KEY]
                ? GameState.GAME_OVERVIEW
                : GameState.MAIN_MENU
        );
        this.running = true;
        this.lastFrameTime = null;


        requestAnimationFrame(this.loop);
    }


    loop = (timestamp) => {

        if (!this.running) return;

        if (this.lastFrameTime === null) {
            this.lastFrameTime = timestamp;
            requestAnimationFrame(this.loop);
            return;
        }

        const measurePerformance =
            this.performanceLogsEnabled &&
            this.renderer.performanceManager.performanceLogsEnabled;
        const frameStart = measurePerformance
            ? performance.now()
            : null;

        const elapsed = timestamp - this.lastFrameTime;
        this.lastFrameTime = timestamp;

        const dt = elapsed / 1000;
        const frameState = this.stateManager.current;

        const timings = measurePerformance ? {} : null;

        const measure = measurePerformance
            ? (name, callback) => {
                const start = performance.now();
                callback();
                timings[name] = performance.now() - start;
            }
            : (_name, callback) => callback();

        measure("updateFPS", () => {
            this.updateFPS(dt);
        });

        if (this.stateManager.isPlaying) {

            measure("rippleManager.update", () => {
                this.rippleManager.update(dt);
            });

            measure("update", () => {
                this.update(dt);
            });

        }

        if (this.stateManager.current === GameState.LEVEL_COMPLETED) {

            measure("starAnimationTimer", () => {
                this.starAnimationTimer += dt;
            });

        }

        measure("updateCamera", () => {
            this.updateCamera(dt);
        });

        if (this.stateManager.current === GameState.SETTINGS) {

            measure("updateSettingsTransition", () => {
                this.updateSettingsTransition(dt);
            });

        }

        let renderFrameTiming = null;
        measure("renderer.render", () => {
            renderFrameTiming = this.renderer.render(this, timestamp);
        });

        this.new_level = false;

        // Total JavaScript execution time.
        if (measurePerformance) {
            timings.total = performance.now() - frameStart;

            this.renderer.performanceManager.recordLoopTimings(
                renderFrameTiming?.state ?? frameState,
                timings,
                renderFrameTiming?.frame
            );
        }

        requestAnimationFrame(this.loop);
    };


    updateClosestOrb() {

        const previous = this.player.closestOrb;

        const closest = this.orbGrid.getClosest(
            this.player.x,
            this.player.y,
            this.player.orbRange,
            this.player.engagedOrb
        );

        if (previous && previous.orb !== closest?.orb) {
            previous.orb.inRange = false;
        }

        this.player.closestOrb = closest;

        if (closest) {
            closest.orb.inRange = true;
        }

        if (this.player.engagedOrb) {
            this.player.engagedOrb.inRange = true;
        }
    }

    updateOrbInteractions(dt) {

        const player = this.player;

        if (player.engagedOrb) {
            this.updateOrbInteraction(player.engagedOrb, player.x, player.y, dt);
        }

        const closest = player.closestOrb;

        if (closest && closest.orb !== player.engagedOrb) {
            this.updateOrbInteraction(
                closest.orb,
                player.x,
                player.y,
                dt,
                closest.dx,
                closest.dy,
                closest.distanceSquared
            );
        }
    }


    updateOrbInteraction(orb, playerX, playerY, dt, dx, dy, distanceSquared) {

        dx ??= orb.x - playerX;
        dy ??= orb.y - playerY;

        distanceSquared ??= dx * dx + dy * dy;

        if (distanceSquared < 0.000001) return;

        const distance = Math.sqrt(distanceSquared);
        const player = this.player;

        const speed = Math.hypot(player.vx, player.vy);

        const tangentialVelocity =
            player.vx * -dy / distance +
            player.vy * dx / distance;

        orb.alignment = speed > 0.001
            ? Math.abs(tangentialVelocity) / speed
            : 0;

        orb.spinAngle -= (tangentialVelocity / distance) * dt;

        orb.inRange = true;
    }

    updateCamera(dt) {
        this.settingsCameraMoving = false;
        this.camera.reset_size(
            this.renderer.canvas.width,
            this.renderer.canvas.height
        );

        if (this.stateManager.current === GameState.PLAYING) {

            this.camera.set_target_position(
                this.player.x - this.player.vx * this.camera.look_behind,
                this.player.y - this.player.vy * this.camera.look_behind
            )
               
            this.camera.move_toward_target_position(dt, 10.0 );

            //this.camera.move_toward_target_position(dt);
        } else if (this.stateManager.current === GameState.MAIN_MENU) {

            const selectedIndex = this.selectedLevelId;

            if (
                Number.isInteger(selectedIndex) &&
                selectedIndex >= 0 &&
                selectedIndex < this.levelManager.levels.length
            ) {

                this.camera.set_target_position(
                    selectedIndex * this.menuLevelSpacing,
                    0
                );

                this.camera.move_toward_target_position(dt, 20.0);
            }
        } else if (this.stateManager.current === GameState.SETTINGS) {

            const setting = this.settingsOrder[
                this.selectedSettingIndex
            ];

            const control = this.getSettingsControl(setting);

            const position = control.position;

            this.camera.set_target_position(
                position[0],
                position[1]
            );

            this.camera.move_toward_target_position(dt, 20.0);

            const dx = this.camera.x - position[0];
            const dy = this.camera.y - position[1];

            this.settingsCameraMoving =
                Math.hypot(dx, dy) > 1.0;
        } else {
            return;
        }

        

    }

    updateButtonConfig() {

        const layout = ButtonLayouts[this.stateManager.current];

        if (!layout) return;

        const { mobile, ...baseLayout } = layout;

        this.gameplayButtons.configureButtons(
            this.mobileControls && mobile
                ? { ...baseLayout, ...mobile }
                : baseLayout
        );

    }

    changeSelectedLevel(direction) {

        const count = this.levelManager.levels.length;

        if (count === 0 || direction === 0) return;

        const step = Math.sign(direction);

        for (let offset = 1; offset <= count; offset++) {

            const index =
                (this.selectedLevelId + step * offset + count) % count;

            if (this.levelManager.isUnlocked(index)) {
                this.selectedLevelId = index;
                return;
            }
        }
    }

    calculateLevelResults() {

        const completionTime = this.levelTimer;

        const orbMastery = this.level.orbs.every(
            orb => orb.interactionCount <= 1
        );

        const starTime = this.level.starTime;
        //console.log(this.levelTimer)

        const speed = Number.isFinite(starTime)
            && completionTime <= starTime 
            && orbMastery;

        const stars = {
            completion: true,
            orbMastery,
            speed
        };

        return {
            completionTime,
            orbMastery,
            starTime,
            speed,
            stars,
            starCount: Object.values(stars).filter(Boolean).length
        };

    }

    updatePlayerTailHistory() {
        const player = this.player;

        for (let i = player.tailPositions.x.length - 1; i > 0; i--) {
            player.tailPositions.x[i] = player.tailPositions.x[i - 1];
            player.tailPositions.y[i] = player.tailPositions.y[i - 1];
        }

        player.tailPositions.x[0] = player.x;
        player.tailPositions.y[0] = player.y;
    }

    update(dt) {
        if (this.levelResults === null){   
            this.levelTimer += dt;
        }



        const eventPosition = {
            x: this.player.x,
            y: this.player.y
        };

        const previousEngagedOrb = this.physics.engagedOrb;


        const checkpointReached = this.physics.update(
            this.player,
            this.input,
            dt,
            this.checkpointPosition,
            this.checkpointRadius,
            this.level.orbs.every(orb => orb.interactionCount > 0),
            this.audio
        );

        this.updatePlayerTailHistory();






        const currentEngagedOrb = this.physics.engagedOrb;
        const checkpointEntered = this.physics.checkpointEnterSignal;

        // Orb captured.
        if (previousEngagedOrb === null && currentEngagedOrb !== null) {
            this.rippleManager.create(eventPosition);
            this.audio.playSound("orbInteraction");
        }

        // Orb released.
        if (previousEngagedOrb !== null && currentEngagedOrb === null) {
            this.rippleManager.create(eventPosition);
            this.audio.playSound("orbInteraction");
        }

        if (this.physics.boundInteractionSignal) {

            this.rippleManager.create(
                this.physics.boundInteractionPosition
            );

            this.audio.playSound("orbInteraction");
        }

        this.updateClosestOrb();
        this.updateOrbInteractions(dt);

        this.updateCheckpointRotation();

        // Check for level completion.
        // Check for checkpoint contact.
        if (checkpointEntered) {

            this.rippleManager.create(eventPosition);
            this.audio.playSound("checkpointContact");

            if (this.levelResults === null) {
                this.levelResults = this.calculateLevelResults();
            }
        }

        if (checkpointReached) {
            
            const levelId = this.levelManager.currentLevelId;

            // Update the level's best star score.
            this.saveManager.updateLevelRecord(
                levelId,
                this.levelResults.starCount
            );

            const totalStars = Object.values(
                this.saveManager.data.levelRecords
            ).reduce((total, starCount) => total + starCount, 0);

            if (totalStars >= 6) {
                this.unlockPlayerSkin("player2");
            }

            if (totalStars >= 20) {
                this.unlockPlayerSkin("player3");
            }

            // Update progression.
            this.levelManager.completeLevel(levelId);

            // Persist unlocked and completed levels.
            this.saveManager.data.unlockedLevels = [
                ...this.levelManager.unlockedLevelIds
            ];

            this.saveManager.data.completedLevels = [
                ...this.levelManager.completedLevelIds
            ];

            this.saveManager.save();

            this.playSFX("checkpointReached");

            this.starAnimationTimer = 0;

            this.changeState(GameState.LEVEL_COMPLETED);

            return;
        }
    }

    updateCheckpointRotation() {

        const dx = this.player.x - this.checkpointPosition[0];
        const dy = this.player.y - this.checkpointPosition[1];

        const distance = Math.hypot(dx, dy);

        // Normalize distance relative to checkpoint radius.
        // Normalize distance relative to checkpoint radius.
        // Normalize distance relative to checkpoint radius.
        const t = Math.max(
            0,
            Math.min(1, distance / this.checkpointRadius)
        );

        // Spread the curve toward the final rotation.
        const curvePower = 0.5;
        const adjustedT = Math.pow(t, curvePower);

        // Smooth acceleration and deceleration.
        const curve = adjustedT * adjustedT * adjustedT * (
            adjustedT * (adjustedT * 6.0 - 15.0) + 10.0
        );

        const maxRotation = Math.PI;

        this.checkpointRotation = maxRotation * (1.0 - curve);
    }

}
 