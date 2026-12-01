import { BoundsBehavior } from "../Levels/Bounds/BoundsBehavior.js";
export class Physics {

    constructor() {

        this.boundCollision = null;
        this.boundTraversal = null;

        this.boundInteractionSignal = false;

        this.boundInteractionPosition = {
            x: 0,
            y: 0
        };


        this.orb_capture_distance = null;
        this.engagedOrb = null;
        this.orbitDirection = 0;

        // Reusable calculation results.
        this.orbForceResult = {
            ax: 0,
            ay: 0
        };

        // Reusable traversal position.
        this.traversalPreviousPosition = {
            x: 0,
            y: 0
        };

        this.springCaptureMultiplier = 0.2;
        this.springStiffness = 100;
        this.orbTorque = 2000;
        this.orbTorqueRadius = 450;
        this.orbTorqueWidth = 150;
        this.springDamping = 20;

        this.checkpointDistance = Infinity;

        this.checkpointActive = false;
        this.checkpointComplete = false;
        this.checkpointEnterSignal = false;

        // Initial spring rest length = 10% of checkpoint radius
        this.checkpointSpringStart = 0.2;

        // How quickly the spring contracts toward zero
        this.checkpointContractionRate = 10.0;

        // Spring and damping
        this.checkpointSpringStiffness = 80;
        this.checkpointSpringDamping = 20;
        this.checkpointTangentialDamping = 30;

        // Completion conditions
        this.checkpointCompleteDistance = 1.0;
        this.checkpointCompleteSpeed = 2.0;

        this.checkpointSpringLength = 0;

        this.orbForceSpeedReference = 1000;
        this.orbForceMaxMultiplier = 3.0;
    }


    setBoundCollision(boundCollision){
        this.boundCollision = boundCollision;
    }

    setBoundTraversal(boundTraversal){
        this.boundTraversal = boundTraversal;
    }

    signalBoundInteraction(player) {

        this.boundInteractionSignal = true;

        this.boundInteractionPosition.x = player.x;
        this.boundInteractionPosition.y = player.y;
    }


    calculateOrbForce(player) {

        const orb = this.engagedOrb;

        const dx = orb.x - player.x;
        const dy = orb.y - player.y;

        const distance = Math.hypot(dx, dy);

        const result = this.orbForceResult;

        if (distance < 0.0001) {
            result.fx = 0;
            result.fy = 0;
            return result;
        }

        const forceDistance = Math.max(distance, orb.radius);
        const springCaptureDistance = Math.max(
            this.orb_capture_distance,
            orb.radius
        );

        const dirX = dx / distance;
        const dirY = dy / distance;

        const radialVelocity =
            player.vx * dirX + player.vy * dirY;

        // Radial spring acceleration
        const radialAcceleration =
            this.springStiffness *
                (forceDistance - springCaptureDistance) -
            this.springDamping * radialVelocity;

        // Tangential acceleration
        const rotationDirection =
            Math.sign(player.vy * dirX - player.vx * dirY);

        const radiusDifference =
            distance - this.orbTorqueRadius;

        const width = Math.max(this.orbTorqueWidth, 0.000001);

        const torqueMultiplier = Math.exp(
            -(radiusDifference * radiusDifference) /
            (2 * width * width)
        );

        const tangentialAcceleration =
            rotationDirection *
            (this.orbTorque) *
            torqueMultiplier;

        const powerMultiplier = [
            1.0, 1.0, 0.8, 0.6, 0.4, 0.2
        ][Math.min(orb.interactionCount, 5)];

        const speed = Math.hypot(player.vx, player.vy);

        const speedMultiplier =
            1.0 +
            (this.orbForceMaxMultiplier - 1.0) *
            (1.0 - Math.min(speed / this.orbForceSpeedReference, 1.0));

        result.ax = (
            dirX * radialAcceleration -
            dirY * tangentialAcceleration
        ) * powerMultiplier * speedMultiplier;

        result.ay = (
            dirY * radialAcceleration +
            dirX * tangentialAcceleration
        ) * powerMultiplier * speedMultiplier;

        return result;
    }


    captureOrb(player) {

        if (this.checkpointActive) return;
        if (this.engagedOrb !== null) return;

        const closest = player.closestOrb;

        if (!closest) return;

        const closestOrb = closest.orb;

        this.engagedOrb = closestOrb;

        player.engaged = true;

        closestOrb.interactionCount++;

        player.engagedOrb = closestOrb;
        player.closestOrb = null;

        const connectionDistance = Math.sqrt(closest.distanceSquared);

        const normalizedDistance = Math.max(
            0,
            Math.min(1, connectionDistance / player.orbRange)
        );

        const captureRatio = 0.5 + (0.2 - 0.5) * normalizedDistance;

        this.orb_capture_distance =
            connectionDistance * captureRatio;
    }


    disengageOrb(player) {

        this.engagedOrb = null;
        this.orb_capture_distance = null;
        this.orbitDirection = 0;

        player.engaged = false;
        player.engagedOrb = null;
    }


    beginCheckpoint(player, checkpointPosition, checkpointRadius, checkpointUnlocked) {

        if (this.checkpointActive) return;
        if (!checkpointPosition) return;
        if (!checkpointUnlocked) return;

        const dx = checkpointPosition[0] - player.x;
        const dy = checkpointPosition[1] - player.y;

        const centerDistance = Math.hypot(dx, dy);

        this.checkpointDistance = Math.max(
            0,
            centerDistance - player.radius
        );

        // Activate when the player's edge enters the radius
        if (this.checkpointDistance <= checkpointRadius) {

            this.checkpointActive = true;
            this.checkpointEnterSignal = true;


            // Initialize contracting spring
            this.checkpointSpringLength =
                checkpointRadius * this.checkpointSpringStart;

            // Immediately release any engaged orb
            this.disengageOrb(player);
        }
    }

    updatePlayerTail(player, dt){


        const desiredTailX =
           player.x - player.vx * player.tail_follow_ratio;

        const desiredTailY =
            player.y - player.vy * player.tail_follow_ratio;

        const alpha = 1 - Math.exp(-player.tail_follow_smoothing * dt);

        player.Tail.x +=
            (desiredTailX - player.Tail.x) * alpha;

        player.Tail.y +=
            (desiredTailY - player.Tail.y) * alpha;
    }

    updateCheckpointHoming(player, checkpointPosition, dt) {

        const dx = checkpointPosition[0] - player.x;
        const dy = checkpointPosition[1] - player.y;

        const distance = Math.hypot(dx, dy);

        if (distance > 0.0001) {

            const dirX = dx / distance;
            const dirY = dy / distance;

            // Contract spring rest length
            this.checkpointSpringLength *= Math.exp(
                -this.checkpointContractionRate * dt
            );

            // Spring extension
            const stretch = Math.max(
                0,
                distance - this.checkpointSpringLength
            );

            // Project velocity along spring direction
            const radialVelocity =
                player.vx * dirX + player.vy * dirY;

            const tangentX = -dirY;
            const tangentY = dirX;

            const tangentialVelocity =
                player.vx * tangentX + player.vy * tangentY;

            // Mass-independent spring acceleration
            const radialAcceleration =
                (this.checkpointSpringStiffness * stretch) -
                (this.checkpointSpringDamping * radialVelocity);

            const tangentialAcceleration =
                -this.checkpointTangentialDamping * tangentialVelocity;

            // Combine accelerations
            player.ax =
                dirX * radialAcceleration +
                tangentX * tangentialAcceleration;

            player.ay =
                dirY * radialAcceleration +
                tangentY * tangentialAcceleration;

        } else {

            player.ax = 0;
            player.ay = 0;
        }

        // Integrate velocity
        player.vx += player.ax * dt;
        player.vy += player.ay * dt;

        // Limit checkpoint capture speed
        const speed = Math.hypot(player.vx, player.vy);

        if (speed > player.maxSpeed) {

            const scale = player.maxSpeed / speed;

            player.vx *= scale;
            player.vy *= scale;
        }

        player.speed = Math.hypot(player.vx, player.vy);

        player.rippleDistance += player.speed / 20 * dt;

        if (player.speed > 0.001) {
            player.direction = Math.atan2(player.vy, player.vx);
        }

        // Integrate position
        player.x += player.vx * dt;
        player.y += player.vy * dt;

        this.checkpointDistance = Math.hypot(
            checkpointPosition[0] - player.x,
            checkpointPosition[1] - player.y
        );

        this.updatePlayerTail(player, dt);
    }

    applySpeedLimit(player, dt) {

        const speed = Math.hypot(player.vx, player.vy);

        if (speed <= player.maxSpeed) return;

        // Excess speed above the desired maximum.
        const excessSpeed = speed - player.maxSpeed;

        // Smoothly reduce excess speed.
        const deceleration = excessSpeed * 5.0;

        const newSpeed = Math.max(
            player.maxSpeed,
            speed - deceleration * dt
        );

        const scale = newSpeed / speed;

        player.vx *= scale;
        player.vy *= scale;
    }


    updatePlayer(player, input, dt) {

        // Checkpoint capture takes complete control of movement.
        if (this.checkpointActive) {
            return;
        }
        if (input.shift && this.engagedOrb == null) {
            this.captureOrb(player);
        }

        if (!input.shift && this.engagedOrb !== null) {
            this.disengageOrb(player);
        }

        const dragX = -player.vx * player.drag;
        const dragY = -player.vy * player.drag;
        

        player.ax = dragX / player.mass;
        player.ay = dragY / player.mass;

        if (this.engagedOrb !== null) {

            const acceleration = this.calculateOrbForce(
                player,
                this.engagedOrb
            );

            player.ax += acceleration.ax;
            player.ay += acceleration.ay;
        }

        player.vx += player.ax * dt;
        player.vy += player.ay * dt;

        // Clamp maximum speed.
        this.applySpeedLimit(player, dt);

        player.speed = Math.hypot(player.vx, player.vy);

        player.rippleDistance += player.speed * dt / 20;
        player.direction = Math.atan2(player.vy, player.vx);

        player.x += player.vx * dt;
        player.y += player.vy * dt;

        // calculate player tail here
        this.updatePlayerTail(player, dt);
    }
    

    checkCheckpointCompletion(player, checkpointPosition) {

        const dx = checkpointPosition[0] - player.x;
        const dy = checkpointPosition[1] - player.y;

        const distance = Math.hypot(dx, dy);
        const speed = Math.hypot(player.vx, player.vy);

        if (
            distance <= this.checkpointCompleteDistance &&
            speed <= this.checkpointCompleteSpeed
        ) {
            this.checkpointComplete = true;
            return true;
        }

        return false;
    }

    updateFreeMovement(player, input, dt) {

        this.updatePlayer(player, input, dt);

        const collision = this.boundCollision.resolve(player);

        if (!collision) return;

        switch (collision.boundsObject.behavior) {

           case BoundsBehavior.CAPTURE:

                this.disengageOrb(player);

                this.boundTraversal.attach(
                    player,
                    collision.boundsObject
                );

                if (this.boundTraversal.active) {
                    this.signalBoundInteraction(player);
                }

                break;

            case BoundsBehavior.REFLECT:

                const previousVx = player.vx;
                const previousVy = player.vy;

                this.boundCollision.reflect(
                    player,
                    collision.normal
                );

                if (
                    player.vx !== previousVx ||
                    player.vy !== previousVy
                ) {
                    this.signalBoundInteraction(player);
                }

                break;

            default:

                console.warn(
                    "UNKNOWN BOUND BEHAVIOR:",
                    collision.boundsObject.behavior
                );

                break;
        }
    }

    updateBoundTraversal(player, input, dt) {   

        if (!this.boundCollision || !this.boundTraversal) return;

        // Shift releases any active traversal.
        if (input.shift) {

            this.boundTraversal.release(player);

            if (!this.boundTraversal.active) {
                this.signalBoundInteraction(player);
            }

            return;
        }

        const previousPosition = this.traversalPreviousPosition;

        previousPosition.x = player.x;
        previousPosition.y = player.y;

        this.boundTraversal.update(player, dt);

        // Check for transitions into other bounds.
        this.boundCollision.handleTraversalCollision(
            player,
            this.boundTraversal,
            previousPosition
        );
        this.updatePlayerTail(player, dt);
    }

    resetCheckpoint() {

        this.checkpointActive = false;
        this.checkpointComplete = false;

        this.checkpointDistance = Infinity;
        this.checkpointSpringLength = 0;
    }

    update(
        player,
        input,
        dt,
        checkpointPosition,
        checkpointRadius,
        checkpointUnlocked
    ) {
        this.checkpointEnterSignal = false;
        this.boundInteractionSignal = false;

        if (this.checkpointComplete) {
            return true;
        }

        this.beginCheckpoint(
            player,
            checkpointPosition,
            checkpointRadius,
            checkpointUnlocked
        );

        // CHECKPOINT HAS PRIORITY OVER EVERYTHING.
        if (this.checkpointActive) {
            this.updateCheckpointHoming(
                player,
                checkpointPosition,
                dt
            );

            return this.checkCheckpointCompletion(
                player,
                checkpointPosition
            );
        }

        // BOUND TRAVERSAL OR NORMAL MOVEMENT.
        if (this.boundTraversal.active) {
            this.updateBoundTraversal(player, input, dt);
        } else {
            this.updateFreeMovement(player, input, dt);
        }

        return false;
    }

    reset() {

        // Orb engagement
        this.orb_capture_distance = null;
        this.engagedOrb = null;
        this.orbitDirection = 0;

        // Bound interaction state
        this.boundInteractionSignal = false;

        this.boundInteractionPosition.x = 0;
        this.boundInteractionPosition.y = 0;

        // Reusable calculation results
        this.orbForceResult.ax = 0;
        this.orbForceResult.ay = 0;

        this.traversalPreviousPosition.x = 0;
        this.traversalPreviousPosition.y = 0;

        // Checkpoint state
        this.checkpointDistance = Infinity;

        this.checkpointActive = false;
        this.checkpointComplete = false;
        this.checkpointEnterSignal = false;

        this.checkpointSpringLength = 0;

        // Reset traversal system state
        this.boundTraversal?.reset();
    }
    
}
