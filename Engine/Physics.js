import { BoundsBehavior } from "../Levels/Bounds/BoundsBehavior.js";
export class Physics {

    constructor(boundCollision, boundTraversal) {

        this.boundCollision = boundCollision;
        this.boundTraversal = boundTraversal;
        this.orb_capture_distance = null;
        this.engagedOrb = null;
        this.orbitDirection = 0;

        // Reusable calculation results.
        this.orbForceResult = {
            fx: 0,
            fy: 0
        };

        // Reusable traversal position.
        this.traversalPreviousPosition = {
            x: 0,
            y: 0
        };

        this.springCaptureMultiplier = 0.2;
        this.springStiffness = 8000;
        this.orbTorque = 20000000;
        this.springDamping = 2000;

        this.checkpointDistance = Infinity;

        this.checkpointActive = false;
        this.checkpointComplete = false;
        this.checkpointEnterSignal = false;

        // Initial spring rest length = 10% of checkpoint radius
        this.checkpointSpringStart = 0.1;

        // How quickly the spring contracts toward zero
        this.checkpointContractionRate = 5.0;

        // Spring and damping
        this.checkpointSpringStiffness = 20000;
        this.checkpointSpringDamping = 6000;
        this.checkpointTangentialDamping = 8000;

        // Completion conditions
        this.checkpointCompleteDistance = 1.0;
        this.checkpointCompleteSpeed = 2.0;

        this.checkpointSpringLength = 0;
    }


    calculateOrbForce(player, orb) {

        const dx = orb.x - player.x;
        const dy = orb.y - player.y;

        const distance = Math.hypot(dx, dy);

        const result = this.orbForceResult;

        if (distance === 0) {
            result.fx = 0;
            result.fy = 0;
            return result;
        }

        const dirX = dx / distance;
        const dirY = dy / distance;

        const radialVelocity =
            player.vx * dirX + player.vy * dirY;

        const radialForce =
            this.springStiffness * (distance - this.orb_capture_distance) -
            this.springDamping * radialVelocity;

        const tangentialForce =
            Math.sign(player.vy * dirX - player.vx * dirY) *
            this.orbTorque / distance;

        const powerMultiplier = [
            1.0,
            1.0,
            0.6,
            0.2
        ][Math.min(orb.interactionCount, 3)];

        result.fx = (
            dirX * radialForce - dirY * tangentialForce
        ) * powerMultiplier;

        result.fy = (
            dirY * radialForce + dirX * tangentialForce
        ) * powerMultiplier;

        return result;
    }


    captureOrb(player, orbs) {

        if (this.checkpointActive) return;

        if (this.engagedOrb !== null) return;

        if (orbs.length === 0) return;

        let closestOrb = null;
        let closestDistanceSquared = Infinity;

        for (const entry of orbs) {

            const distanceSquared = entry.distanceSquared;

            if (distanceSquared < closestDistanceSquared) {
                closestDistanceSquared = distanceSquared;
                closestOrb = entry.orb;
            }
        }

        if (closestOrb === null) return;

        this.engagedOrb = closestOrb;
        this.engagedOrb.engagedOnce = true;


        player.engaged = true;
        this.engagedOrb.interactionCount ++;
        player.engagedOrb = this.engagedOrb;
        

        this.orb_capture_distance =
            Math.sqrt(closestDistanceSquared) *
            this.springCaptureMultiplier;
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


    updateCheckpointHoming(player, checkpointPosition, dt) {

        const dx = checkpointPosition[0] - player.x;
        const dy = checkpointPosition[1] - player.y;

        const distance = Math.hypot(dx, dy);

        if (distance > 0.0001) {

            const dirX = dx / distance;
            const dirY = dy / distance;

            // Contract the spring rest length toward zero
            // Linear spring contraction.
            this.checkpointSpringLength = Math.max(
                0,
                this.checkpointSpringLength -
                    this.checkpointContractionRate * dt
            );

            // Spring extension
            const stretch = Math.max(
                0,
                distance - this.checkpointSpringLength
            );

            // Spring force
            const springForce =
                this.checkpointSpringStiffness * stretch;

            // Project velocity along the spring direction
            const radialVelocity =
                player.vx * dirX + player.vy * dirY;

            const tangentX = -dirY;
            const tangentY = dirX;

            const tangentialVelocity =
                player.vx * tangentX + player.vy * tangentY;

            // Contract spring rest length
            this.checkpointSpringLength *= Math.exp(
                -this.checkpointContractionRate * dt
            );

            const radialDamping =
                this.checkpointSpringDamping * radialVelocity;

            const radialForce = springForce - radialDamping;

            // Tangential damping
            const tangentialForce =
                -this.checkpointTangentialDamping * tangentialVelocity;

            // Combine forces
            const forceX =
                dirX * radialForce +
                tangentX * tangentialForce;

            const forceY =
                dirY * radialForce +
                tangentY * tangentialForce;

            player.ax = forceX / player.mass;
            player.ay = forceY / player.mass;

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


    updatePlayer(player, input, orbs, dt) {

        // Checkpoint capture takes complete control of movement.
        if (this.checkpointActive) {
            return;
        }

        if (input.shift && this.engagedOrb == null) {
            this.captureOrb(player, orbs);
        }

        if (!input.shift && this.engagedOrb !== null) {
            this.disengageOrb(player);
        }

        const dragX = -player.vx * player.drag;
        const dragY = -player.vy * player.drag;

        player.ax = dragX / player.mass;
        player.ay = dragY / player.mass;

        if (this.engagedOrb !== null) {

            const force = this.calculateOrbForce(
                player,
                this.engagedOrb
            );

            player.ax += force.fx / player.mass;
            player.ay += force.fy / player.mass;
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

    updateFreeMovement(player, input, orbs, dt) {

        this.updatePlayer(player, input, orbs, dt);

        const collision = this.boundCollision.resolve(player);

        if (!collision) return;

        switch (collision.boundsObject.behavior) {

            case BoundsBehavior.CAPTURE:

                this.disengageOrb(player);

                this.boundTraversal.attach(
                    player,
                    collision.boundsObject
                );

                break;

            case BoundsBehavior.REFLECT:

                this.boundCollision.reflect(
                    player,
                    collision.normal
                );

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

        // Shift releases any active traversal.
        if (input.shift) { 
            this.boundTraversal.release(player);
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
        orbs,
        dt,
        checkpointPosition,
        checkpointRadius,
        checkpointUnlocked
    ) {
        this.checkpointEnterSignal = false;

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
            this.updateFreeMovement(player, input, orbs, dt);
        }

        return false;
    }

    
}
