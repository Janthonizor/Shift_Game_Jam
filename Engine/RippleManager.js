
export class RippleManager {

    constructor(maxRipples = 8) {

        this.maxRipples = maxRipples;
        this.ripples = [];
        this.defaultSettings = {
            speed: 300,
            amplitude: 80,
            frequency: 0.09,
            width: 100,
            duration: 3.0
        };
    }


    create(position, settings = {}) {

        const ripple = {

            position: {
                x: position.x,
                y: position.y
            },

            age: 0,

            ...this.defaultSettings,
            ...settings
        };

        // Replace the oldest ripple when capacity is reached
        if (this.ripples.length >= this.maxRipples) {
            this.ripples.shift();
        }

        this.ripples.push(ripple);
    }


    update(dt) {

        for (let i = this.ripples.length - 1; i >= 0; i--) {

            const ripple = this.ripples[i];

            ripple.age += dt;

            if (ripple.age >= ripple.duration) {
                this.ripples.splice(i, 1);
            }
        }
    }


    getActiveRipples() {
        return this.ripples;
    }


    clear() {
        this.ripples = [];
    }

}
