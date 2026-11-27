
import { BoundsBehavior } from "./BoundsBehavior.js";
import { RoundedBox } from "./RoundedBox.js";

export class BoundsObject {

    constructor({
        x = 0,
        y = 0,
        width,
        height,
        edge_radius = 0,
        angle = 0,
        external = false,
        behavior = BoundsBehavior.CAPTURE,

        acceleration = 600,
        maxSpeed = 1100,
        releaseSpeed = 1000
    }) {

        this.external = external;
        this.behavior = behavior;
        this.active = false;

        this.geometry = new RoundedBox({
            x,
            y,
            width: width + edge_radius * 2,
            height: height + edge_radius * 2,
            radius: edge_radius,
            angle
        });

        this.traversal = {

            // Capture transition
            normalDamping: 12,
            tangentialDamping: 8,
            positionCorrection: 8,

            // Control point movement
            acceleration,
            maxSpeed,
            releaseSpeed

        };

    }


    getAABB() {
        return this.geometry.getAABB();
    }

}
