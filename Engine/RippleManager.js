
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

        for (const ripple of this.ripples) {
            ripple.age += dt;
        }

        this.ripples = this.ripples.filter(
            ripple => ripple.age < ripple.duration
        );
    }


    getActiveRipples() {
        return this.ripples;
    }


    clear() {
        this.ripples = [];
    }

}
