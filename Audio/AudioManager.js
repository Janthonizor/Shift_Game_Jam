
export class AudioManager {

    constructor() {

        // Audio context
        this.context = new AudioContext();
        this.destroyed = false;

        // Audio buses
        this.musicGain = this.context.createGain();
        this.sfxGain = this.context.createGain();
        this.masterGain = this.context.createGain();

        // Audio routing
        this.musicGain.connect(this.masterGain);
        this.sfxGain.connect(this.masterGain);
        this.masterGain.connect(this.context.destination);

        // Default volumes
        this.musicVolume = 1.0;
        this.sfxVolume = 1.0;
        this.masterVolume = 1.0;

        // Individual audio volume presets
        this.musicPresets = {
            menu: 0.2,
            gameplay: 0.2
        };

        this.sfxPresets = {
            orbInteraction: 0.4,
            checkpointContact: 0.6,
            checkpointReached: 0.1,
            buttonPress: 0.3
        };

        // Shared sound-effect preset gains.
        this.sfxPresetGains = new Map();

        for (const [name, volume] of Object.entries(this.sfxPresets)) {

            const gain = this.context.createGain();

            gain.gain.value = volume;
            gain.connect(this.sfxGain);

            this.sfxPresetGains.set(name, gain);
        }

        // Mute states
        this.musicMuted = false;
        this.sfxMuted = false;
        this.masterMuted = false;

        this.updateVolumes();

        // Audio asset registries
        this.musicFiles = {
            menu: "./Music/SomberMenu.mp3",
            gameplay: [
                "./Music/GameplayMusic.mp3",
                "./Music/MenuMusic.mp3"
            ]
        };

        this.sfxFiles = {
            orbInteraction: [
                "./SFX/drip.mp3",
                "./SFX/drip2.mp3",
                "./SFX/drip4.mp3"
            ],
            checkpointContact: "./SFX/checkpointSplash.mp3",
            checkpointReached: "./SFX/Ding2.mp3",
            buttonPress: [
                "./SFX/MetallicClick.mp3",
                "./SFX/SoftClick.mp3"
            ]
        };
        this.musicIndices = new Map();

        // Decoded audio buffers
        this.musicBuffers = new Map();
        this.sfxBuffers = new Map();

        // Active music sources
        this.activeMusic = new Set();
        this.currentMusic = null;

        // Active sound effects
        this.activeSFX = new Set();

        this.maxSFXVoices = 12;

        this.sfxVoices = Array.from(
            { length: this.maxSFXVoices },
            () => ({
                source: null,
                gain: null,
                active: false
            })
        );

        this.nextVoiceIndex = 0;
    }


    // --------------------------------------------------
    // INITIALIZATION
    // --------------------------------------------------

    async load() {

        const musicPromises = Object.entries(this.musicFiles)
            .map(([name, path]) => this.loadMusic(name, path));

        const sfxPromises = Object.entries(this.sfxFiles)
            .map(([name, path]) => this.loadSFX(name, path));

        await Promise.all([
            ...musicPromises,
            ...sfxPromises
        ]);
    }


    async loadMusic(name, paths = this.musicFiles[name]) {

        if (!Array.isArray(paths)) {
            paths = [paths];
        }

        const buffers = await Promise.all(
            paths.map(path => this.loadBuffer(path))
        );

        this.musicBuffers.set(name, buffers);
    }


    async loadSFX(name, paths = this.sfxFiles[name]) {

        if (!Array.isArray(paths)) {
            paths = [paths];
        }

        const buffers = await Promise.all(
            paths.map(path => this.loadBuffer(path))
        );

        this.sfxBuffers.set(name, buffers);
    }

    async loadBuffer(path) {

        const url = new URL(path, import.meta.url);

        const response = await fetch(url);

        if (!response.ok) {
            throw new Error(
                `Failed to load audio: ${url} (${response.status})`
            );
        }

        const data = await response.arrayBuffer();

        return await this.context.decodeAudioData(data);
    }


    // --------------------------------------------------
    // BACKGROUND MUSIC
    // --------------------------------------------------

    playMusic(name, fadeDuration = 2.0, fadeInDuration = 2.0) {

        const buffers = this.musicBuffers.get(name);

        if (!buffers || buffers.length === 0) {
            throw new Error(`Music not loaded: ${name}`);
        }

        // Don't restart the same playlist.
        if (this.currentMusic?.name === name) {
            return;
        }

        // Select the next song.
        const index = this.musicIndices.get(name) ?? 0;
        const buffer = buffers[index];

        // Advance the index for the next time this playlist is played.
        this.musicIndices.set(name, (index + 1) % buffers.length);

        const now = this.context.currentTime;

        const source = this.context.createBufferSource();
        source.buffer = buffer;

        // Single-track playlists loop normally.
        source.loop = buffers.length === 1;

        const gain = this.context.createGain();

        source.connect(gain);
        gain.connect(this.musicGain);

        const preset = this.musicPresets[name] ?? 1.0;

        const track = {
            name,
            index,
            source,
            gain
        };

        this.activeMusic.add(track);

        // Handle track completion.
        source.onended = () => {

            source.disconnect();
            gain.disconnect();

            this.activeMusic.delete(track);

            // Only advance if this is still the active music.
            if (this.currentMusic === track) {

                this.currentMusic = null;

                this.playMusic(name, 0, fadeInDuration);
            }
        };

        // Start silently.
        gain.gain.setValueAtTime(0, now);

        source.start();

        // Fade out existing music.
        for (const oldTrack of this.activeMusic) {

            if (oldTrack === track) continue;

            this.fadeTrack(oldTrack, 0, fadeDuration);
        }

        // Fade in the new track.
        gain.gain.setValueAtTime(0, now + fadeDuration);

        gain.gain.linearRampToValueAtTime(
            preset,
            now + fadeDuration + fadeInDuration
        );

        this.currentMusic = track;
    }


    fadeTrack(track, target, duration) {

        const now = this.context.currentTime;
        const param = track.gain.gain;

        param.cancelScheduledValues(now);

        param.setValueAtTime(param.value, now);

        param.linearRampToValueAtTime(
            target,
            now + duration
        );

        if (target === 0) {
            track.source.stop(
                duration <= 0 ? undefined : now + duration
            );
        }
    }


    stopMusic(fadeDuration = 1.0) {

        for (const track of this.activeMusic) {
            this.fadeTrack(track, 0, fadeDuration);
        }

        this.currentMusic = null;
    }


    // --------------------------------------------------
    // SOUND EFFECTS
    // --------------------------------------------------

    playSound(name) {

        const buffers = this.sfxBuffers.get(name);
        const presetGain = this.sfxPresetGains.get(name);

        if (!buffers || buffers.length === 0 || !presetGain) {
            return;
        }

        // FIFO voice selection.
        const voice = this.sfxVoices[this.nextVoiceIndex];

        this.nextVoiceIndex =
            (this.nextVoiceIndex + 1) % this.maxSFXVoices;

        // Stop the previous sound occupying this voice.
        if (voice.source) {

            voice.source.onended = null;

            try {
                voice.source.stop();
            } catch {}

            voice.source.disconnect();
            this.activeSFX.delete(voice.source);
        }

        const buffer = buffers[
            Math.floor(Math.random() * buffers.length)
        ];

        const source = this.context.createBufferSource();

        source.buffer = buffer;
        source.connect(presetGain);

        voice.source = source;
        voice.active = true;

        this.activeSFX.add(source);

        source.onended = () => {

            source.disconnect();

            this.activeSFX.delete(source);

            if (voice.source === source) {
                voice.source = null;
                voice.active = false;
            }
        };

        source.start();
    }

    stopAllSFX() {

        for (const voice of this.sfxVoices) {

            if (!voice.source) continue;

            voice.source.onended = null;

            try {
                voice.source.stop();
            } catch {}

            voice.source.disconnect();

            voice.source = null;
            voice.active = false;
        }

        this.activeSFX.clear();
        this.nextVoiceIndex = 0;
    }

    // --------------------------------------------------
    // VOLUME SETTINGS
    // --------------------------------------------------

    updateVolumes() {

        this.musicGain.gain.value =
            this.musicMuted ? 0 : this.musicVolume;

        this.sfxGain.gain.value =
            this.sfxMuted ? 0 : this.sfxVolume;

        this.masterGain.gain.value =
            this.masterMuted ? 0 : this.masterVolume;
    }


    setMusicVolume(value) {

        this.musicVolume = this.clamp(value);
        this.updateVolumes();
    }


    setSFXVolume(value) {

        this.sfxVolume = this.clamp(value);
        this.updateVolumes();
    }


    setMasterVolume(value) {

        this.masterVolume = this.clamp(value);
        this.updateVolumes();
    }


    muteMusic(muted = true) {

        this.musicMuted = muted;
        this.updateVolumes();
    }


    muteSFX(muted = true) {

        this.sfxMuted = muted;
        this.updateVolumes();
    }


    muteMaster(muted = true) {

        this.masterMuted = muted;
        this.updateVolumes();
    }


    toggleMusicMute() {

        this.muteMusic(!this.musicMuted);
    }


    toggleSFXMute() {

        this.muteSFX(!this.sfxMuted);
    }


    toggleMasterMute() {

        this.muteMaster(!this.masterMuted);
    }

    setMusicPreset(name, value) {

        if (!(name in this.musicPresets)) return;

        this.musicPresets[name] = this.clamp(value);
    }


    setSFXPreset(name, value) {

        if (!(name in this.sfxPresets)) return;

        value = this.clamp(value);

        this.sfxPresets[name] = value;

        const gain = this.sfxPresetGains.get(name);

        if (gain) {
            gain.gain.setTargetAtTime(
                value,
                this.context.currentTime,
                0.01
            );
        }
    }

    // --------------------------------------------------
    // AUDIO CONTEXT
    // --------------------------------------------------

    async resume() {

        if (this.context.state === "running") return;

        if (this.resumePromise) {
            return this.resumePromise;
        }

        this.resumePromise = this.context.resume();

        try {
            await this.resumePromise;
        } finally {
            this.resumePromise = null;
        }
    }

    async suspend() {

        if (this.context.state !== "running") return;

        if (this.suspendPromise) {
            return this.suspendPromise;
        }

        this.suspendPromise = this.context.suspend();

        try {
            await this.suspendPromise;
        } finally {
            this.suspendPromise = null;
        }
    }


    // --------------------------------------------------
    // UTILITIES
    // --------------------------------------------------

    clamp(value) {

        return Math.max(0, Math.min(1, value));
    }


    async destroy() {

        // Prevent duplicate cleanup.
        if (this.destroyed) return;
        this.destroyed = true;

        // Stop all music immediately.
        for (const track of this.activeMusic) {

            track.source.onended = null;

            try {
                track.source.stop();
            } catch {}

            track.source.disconnect();
            track.gain.disconnect();
        }

        this.activeMusic.clear();
        this.currentMusic = null;

        // Stop all pooled sound effects.
        this.stopAllSFX();

        // Disconnect shared SFX preset gains.
        for (const gain of this.sfxPresetGains.values()) {
            gain.disconnect();
        }

        this.sfxPresetGains.clear();

        // Shut down the audio system.
        if (this.context.state !== "closed") {
            await this.context.close();
        }
    }

}
