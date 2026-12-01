export class SettingsInputManager {

    constructor(canvas, game) {

        this.canvas = canvas;
        this.game = game;

        this.activeSlider = null;
        this.dragging = false;
        this.activeSettingSliderIndex = -1;
        this.activePointerId = null;
        this.sliderInteractionWidth = 100;

        this.setupInput();
    }

    setupInput() {

        this.canvas.addEventListener("pointerdown", (event) => {

            if (!this.isSettingsOpen()) return;

            if (event.pointerType === "mouse" && event.button !== 0) {
                return;
            }

            event.preventDefault();

            const mouse = this.getMousePosition(event);

            const skinDirection = this.getPlayerSkinButtonAt(mouse);

            if (skinDirection !== 0) {
                this.game.cyclePlayerSkin(skinDirection);
                return;
            }

            if (this.isPlayerSkinCircleAt(mouse)) {
                this.game.activatePlayerSkin();
                return;
            }

            // Check toggles first.
            const toggle = this.getToggleAt(mouse);

            if (toggle !== null) {
                this.game.toggleSetting(toggle);
                return;
            }

            // Otherwise, check sliders.
            this.activeSlider = this.getSliderAt(mouse);

            if (this.activeSlider !== null) {

                this.dragging = true;
                this.activePointerId = event.pointerId;

                this.game.activeSettingSliderIndex =
                    this.game.settingsOrder.indexOf(this.activeSlider);

                this.canvas.setPointerCapture(event.pointerId);

                this.updateSlider(mouse);
            }
        });

        window.addEventListener("pointermove", (event) => {

            const mouse = this.getMousePosition(event);

            if (
                this.dragging &&
                event.pointerId === this.activePointerId
            ) {
                this.updateSlider(mouse);
            }

            this.updateHover(mouse);
        });

        window.addEventListener("pointerup", (event) => {

            if (event.pointerId === this.activePointerId) {
                this.endDrag();
            }
        });

        window.addEventListener("pointercancel", (event) => {

            if (event.pointerId === this.activePointerId) {
                this.endDrag();
            }
        });

        this.canvas.addEventListener("lostpointercapture", (event) => {

            if (event.pointerId === this.activePointerId) {
                this.endDrag();
            }
        });

        window.addEventListener("blur", () => {
            this.endDrag();
        });

        this.canvas.addEventListener("pointerenter", (event) => {

            if (event.pointerType === "touch") return;

            const mouse = this.getMousePosition(event);

            this.updateHover(mouse);
        });
    }

    endDrag() {

        this.dragging = false;
        this.activeSlider = null;
        this.activePointerId = null;

        this.game.activeSettingSliderIndex = -1;
    }

    isSettingsOpen() {
        return this.game.stateManager.is("SETTINGS");
    }

    getMousePosition(event) {

        const rect = this.canvas.getBoundingClientRect();

        return {
            x: (event.clientX - rect.left) *
                this.canvas.width / rect.width,

            y: (event.clientY - rect.top) *
                this.canvas.height / rect.height
        };
    }

    getToggleAt(mouse) {

        const camera = this.game.camera;
        const toggles = this.game.settingsLayout.toggles;

        for (const [setting, toggle] of Object.entries(toggles)) {

            const projection = camera.getProjectionScale(
                toggle.position[0],
                toggle.position[1]
            );

            const center = camera.worldToScreen(
                toggle.position[0],
                toggle.position[1]
            );

            const halfWidth = toggle.size * 0.75 * projection.tangential;
            const halfHeight = toggle.size * 0.35 * projection.radial;

            if (
                Math.abs(mouse.x - center.x) <= halfWidth &&
                Math.abs(mouse.y - center.y) <= halfHeight
            ) {
                return setting;
            }
        }

        return null;
    }

    getPlayerSkinButtonAt(mouse) {

        if (
            this.game.settingsCameraMoving ||
            this.game.settingsOrder[this.game.selectedSettingIndex] !==
                "playerSkin"
        ) {
            return 0;
        }

        const camera = this.game.camera;
        const selector = this.game.settingsLayout.selectors.playerSkin;

        for (const direction of [-1, 1]) {
            const worldX = selector.position[0];
            const worldY = selector.position[1] +
                direction * selector.buttonOffset;
            const projection = camera.getProjectionScale(worldX, worldY);
            const center = camera.worldToScreen(worldX, worldY);
            const radius = selector.buttonRadius * projection.radial;

            if (
                Math.hypot(mouse.x - center.x, mouse.y - center.y) <= radius
            ) {
                return direction;
            }
        }

        return 0;
    }

    isPlayerSkinCircleAt(mouse) {

        if (
            this.game.settingsCameraMoving ||
            this.game.settingsOrder[this.game.selectedSettingIndex] !==
                "playerSkin"
        ) {
            return false;
        }

        const camera = this.game.camera;
        const selector = this.game.settingsLayout.selectors.playerSkin;
        const center = camera.worldToScreen(
            selector.position[0],
            selector.position[1]
        );
        const projection = camera.getProjectionScale(
            selector.position[0],
            selector.position[1]
        );
        const radius = selector.previewRadius * projection.radial + 8;

        return Math.hypot(mouse.x - center.x, mouse.y - center.y) <= radius;
    }

    getSliderAt(mouse) {

        const camera = this.game.camera;
        const sliders = this.game.settingsLayout.sliders;

        for (const [setting, slider] of Object.entries(sliders)) {

            const projection = camera.getProjectionScale(
                slider.position[0],
                slider.position[1]
            );

            const center = camera.worldToScreen(
                slider.position[0],
                slider.position[1]
            );

            const screenLength = slider.length * projection.radial;

            const interactionWidth = Math.max(
                this.sliderInteractionWidth,
                this.game.sliderThickness * projection.tangential
            );

            if (
                Math.abs(mouse.y - center.y) <= screenLength * 0.5 &&
                Math.abs(mouse.x - center.x) <= interactionWidth * 0.5
            ) {
                return setting;
            }
        }

        return null;
    }

    updateSlider(mouse) {

        const slider = this.game.settingsLayout.sliders[
            this.activeSlider
        ];

        if (!slider) return;

        const projection = this.game.camera.getProjectionScale(
            slider.position[0],
            slider.position[1]
        );

        const screenLength = slider.length * projection.radial;

        const center = this.game.camera.worldToScreen(
            slider.position[0],
            slider.position[1]
        );

        const halfLength = screenLength * 0.5;

        const top = center.y - halfLength;
        const bottom = center.y + halfLength;

        const usableLength = Math.max(bottom - top, 0.001);

        const value = Math.max(
            0,
            Math.min(
                1,
                1 - (mouse.y - top) / usableLength
            )
        );

        if (this.activeSlider === "gameZoom") {
            this.game.setGameZoom(value);
        } else {
            this.game.setAudioSetting(
                this.activeSlider,
                value
            );
        }

        slider.value = value;
    }

    updateHover(mouse) {

        if (
            !this.isSettingsOpen() ||
            this.game.settingsCameraMoving
        ) {
            this.game.hoveredSettingSliderIndex = -1;
            return;
        }

        const hoveredSlider = this.getSliderAt(mouse);

        this.game.hoveredSettingSliderIndex =
            hoveredSlider === null
                ? -1
                : this.game.settingsOrder.indexOf(hoveredSlider);
    }
}
