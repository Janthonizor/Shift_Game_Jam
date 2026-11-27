export class SettingsInputManager {

    constructor(canvas, game) {

        this.canvas = canvas;
        this.game = game;

        this.activeSlider = null;
        this.dragging = false;
        this.activeSettingSliderIndex = -1;
        this.mousePosition = null;
        this.activePointerId = null;
        this.sliderInteractionWidth = 50;

        this.setupInput();
    }

    setupInput() {

        this.canvas.addEventListener("pointerdown", (event) => {

            if (!this.isSettingsOpen()) return;

            // Ignore secondary mouse buttons.
            if (event.pointerType === "mouse" && event.button !== 0) {
                return;
            }

            event.preventDefault();

            const mouse = this.getMousePosition(event);

            this.mousePosition = mouse;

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

                // Keep receiving pointer events outside the canvas.
                this.canvas.setPointerCapture(event.pointerId);

                this.updateSlider(mouse);
            }
        });

        window.addEventListener("pointermove", (event) => {

            const mouse = this.getMousePosition(event);

            this.mousePosition = mouse;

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

            this.mousePosition = mouse;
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

            const center = camera.worldToScreen(
                toggle.position[0],
                toggle.position[1]
            );

            const halfWidth = toggle.size * 0.75;
            const halfHeight = toggle.size * 0.35;

            const left = camera.worldToScreen(
                toggle.position[0] - halfWidth,
                toggle.position[1]
            );

            const right = camera.worldToScreen(
                toggle.position[0] + halfWidth,
                toggle.position[1]
            );

            const top = camera.worldToScreen(
                toggle.position[0],
                toggle.position[1] - halfHeight
            );

            const bottom = camera.worldToScreen(
                toggle.position[0],
                toggle.position[1] + halfHeight
            );

            const screenWidth = Math.hypot(
                right.x - left.x,
                right.y - left.y
            );

            const screenHeight = Math.hypot(
                bottom.x - top.x,
                bottom.y - top.y
            );

            if (
                Math.abs(mouse.x - center.x) <= screenWidth * 0.5 &&
                Math.abs(mouse.y - center.y) <= screenHeight * 0.5
            ) {
                return setting;
            }
        }

        return null;
    }

    getSliderAt(mouse) {

        const camera = this.game.camera;
        const sliders = this.game.settingsLayout.sliders;

        for (const [setting, slider] of Object.entries(sliders)) {

            const halfLength = slider.length * 0.5;

            const top = camera.worldToScreen(
                slider.position[0],
                slider.position[1] - halfLength
            );

            const bottom = camera.worldToScreen(
                slider.position[0],
                slider.position[1] + halfLength
            );

            const center = camera.worldToScreen(
                slider.position[0],
                slider.position[1]
            );

            const screenLength = Math.hypot(
                bottom.x - top.x,
                bottom.y - top.y
            );

            const interactionWidth = Math.max(
                this.sliderInteractionWidth,
                this.game.sliderThickness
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

        const halfLength = slider.length * 0.5;
        const halfThickness = this.game.sliderThickness * 0.5;

        const top = this.game.camera.worldToScreen(
            slider.position[0],
            slider.position[1] - halfLength
        );

        const bottom = this.game.camera.worldToScreen(
            slider.position[0],
            slider.position[1] + halfLength
        );

        const left = this.game.camera.worldToScreen(
            slider.position[0] - halfThickness,
            slider.position[1]
        );

        const right = this.game.camera.worldToScreen(
            slider.position[0] + halfThickness,
            slider.position[1]
        );

        const screenLength = Math.hypot(
            bottom.x - top.x,
            bottom.y - top.y
        );

        const screenWidth = Math.hypot(
            right.x - left.x,
            right.y - left.y
        );

        // Match the handle radius used in the shader.
        const handleRadius = Math.max(
            screenWidth * 0.55,
            14.0
        );

        // Keep the handle center inside the slider endpoints.
        const usableLength = Math.max(
            screenLength - handleRadius * 2,
            0.001
        );

        const value = Math.max(
            0,
            Math.min(
                1,
                1 - (
                    (mouse.y - top.y - handleRadius) /
                    usableLength
                )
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
        if (!mouse) {
            this.game.hoveredSettingSliderIndex = -1;
            return;
        }

        // No hover interaction while the camera is moving.
        if (
            !this.isSettingsOpen() ||
            this.game.settingsCameraMoving
        ) {
            this.game.hoveredSettingSliderIndex = -1;
            return;
        }

        const hoveredSlider = this.getSliderAt(mouse);

        if (hoveredSlider === null) {
            this.game.hoveredSettingSliderIndex = -1;
            return;
        }

        this.game.hoveredSettingSliderIndex =
            this.game.settingsOrder.indexOf(hoveredSlider);
        //console.log(this.game.hoveredSettingSliderIndex);
    }
}
