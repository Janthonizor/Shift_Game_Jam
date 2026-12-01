
import { reflectVelocity } from "./BoundsCollisionManager.js";


export class BoundTraversal {

    constructor() {

        this.collision = null;

        this.active = false;

        this.speed = 0;
        this.direction = 1;

        this.incomingNormalSpeed = 0;
        this.incomingTangentSpeed = 0;

        this.initialNormal = { x: 0, y: 0 };
        this.initialTangent = { x: 0, y: 0 };

        this.acceleration = 0;
        this.maxSpeed = 0;
        this.releaseSpeed = 0;

        this.boundsObject = null;
        this.handoffBlockedBound = null;

}
    setCollision(collision){
        this.collision = collision;
    }
    
    updateHandoffLock(player) {

        if (!this.handoffBlockedBound) return;

        const distance = this.collision.getBoundDistance(
            player.x,
            player.y,
            this.handoffBlockedBound
        );

        if (
            distance >
            player.radius + this.collision.interactionRadius
        ) {
            this.handoffBlockedBound = null;
        }

    }

    attach(player, boundsObject) {

        // Clear the active flag on every bound.
        for (const object of this.collision.bounds) {
            object.active = false;
        }

        const position = this.collision.projectPosition(
            player.x,
            player.y,
            player.radius
        );

        if (!position) return false;

        const normal = this.collision.getNormal(position.x, position.y);

        if (!normal) return false;

        // Preserve the identity of the selected bound.
        this.boundsObject = boundsObject;
        boundsObject.active = true;

        // Read traversal settings from the selected bound.
        this.acceleration = boundsObject.traversal.acceleration;
        this.maxSpeed = boundsObject.traversal.maxSpeed;
        this.releaseSpeed = boundsObject.traversal.releaseSpeed;

        const tangentX = -normal.y;
        const tangentY = normal.x;

        this.initialNormal = {
            x: normal.x,
            y: normal.y
        };

        this.initialTangent = {
            x: tangentX,
            y: tangentY
        };

        const vx = Number.isFinite(player.vx) ? player.vx : 0;
        const vy = Number.isFinite(player.vy) ? player.vy : 0;

        this.incomingNormalSpeed =
            vx * normal.x +
            vy * normal.y;

        this.incomingTangentSpeed =
            vx * tangentX +
            vy * tangentY;

        this.direction = Math.sign(this.incomingTangentSpeed) || 1;
        this.speed = Math.abs(this.incomingTangentSpeed);

        this.active = true;

        player.x = position.x;
        player.y = position.y;

        player.vx = 0;
        player.vy = 0;

        return true;
    }

    setBound(boundsObject) {

        if (!this.active || !boundsObject) return false;

        const previousBound = this.boundsObject;

        if (previousBound) {
            previousBound.active = false;
        }

        this.boundsObject = boundsObject;
        boundsObject.active = true;

        this.acceleration = boundsObject.traversal.acceleration;
        this.maxSpeed = boundsObject.traversal.maxSpeed;
        this.releaseSpeed = boundsObject.traversal.releaseSpeed;

        this.handoffBlockedBound = previousBound;

        return true;

    }

    release(player, normalOverride = null) {

        if (!this.active) return;

        const normal = normalOverride || this.collision.getNormal(
            player.x,
            player.y
        );

        if (normal) {

            const releaseSpeed = this.boundsObject
                ? this.boundsObject.traversal.releaseSpeed
                : this.releaseSpeed;

            const tangent = {
                x: -normal.y,
                y: normal.x
            };

            const transformedVx =
                normal.x * this.incomingNormalSpeed +
                tangent.x * this.incomingTangentSpeed;

            const transformedVy =
                normal.y * this.incomingNormalSpeed +
                tangent.y * this.incomingTangentSpeed;

            const reflected = reflectVelocity(
                transformedVx,
                transformedVy,
                normal
            );

            const normalSpeed =
                reflected.x * normal.x +
                reflected.y * normal.y;

            const tangentSpeed = this.speed * this.direction;

            let vx =
                normal.x * normalSpeed +
                tangent.x * tangentSpeed;

            let vy =
                normal.y * normalSpeed +
                tangent.y * tangentSpeed;

            const velocityMagnitude = Math.hypot(vx, vy);

            if (velocityMagnitude > 0) {

                const scale = releaseSpeed / velocityMagnitude;

                player.vx = vx * scale;
                player.vy = vy * scale;

            } else {

                player.vx = tangent.x * releaseSpeed * this.direction;
                player.vy = tangent.y * releaseSpeed * this.direction;

            }

        }

        if (this.boundsObject) {
            this.boundsObject.active = false;
            this.boundsObject = null;
        }

        this.active = false;

    }

    update(player, deltaTime) {

        if (!this.active) return;

        const dt = Math.min(deltaTime, 1 / 30);

        const previousX = player.x;
        const previousY = player.y;

        const normal = this.collision.getNormal(player.x, player.y);

        if (!normal) return;

        this.speed = Math.min(
            this.speed + this.acceleration * dt,
            this.maxSpeed
        );

        const tangentX = -normal.y * this.direction;
        const tangentY = normal.x * this.direction;

        const nextX = player.x + tangentX * this.speed * dt;
        const nextY = player.y + tangentY * this.speed * dt;

        const position = this.collision.projectPosition(
            nextX,
            nextY,
            player.radius
        );

        if (!position) return;

        player.vx = (position.x - previousX) / dt;
        player.vy = (position.y - previousY) / dt;

        player.x = position.x;
        player.y = position.y;
    }

    reset() {

        // Clear active traversal.
        this.active = false;

        // Clear traversal motion.
        this.speed = 0;
        this.direction = 1;

        // Clear incoming velocity.
        this.incomingNormalSpeed = 0;
        this.incomingTangentSpeed = 0;

        // Reset initial contact vectors.
        this.initialNormal.x = 0;
        this.initialNormal.y = 0;

        this.initialTangent.x = 0;
        this.initialTangent.y = 0;

        // Clear traversal configuration from the previous bound.
        this.acceleration = 0;
        this.maxSpeed = 0;
        this.releaseSpeed = 0;

        // Clear bound references.
        if (this.boundsObject) {
            this.boundsObject.active = false;
        }

        this.boundsObject = null;
        this.handoffBlockedBound = null;
    }

}
