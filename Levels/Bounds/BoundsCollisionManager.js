import { BoundsBehavior } from "./BoundsBehavior.js";
export class BoundCollisionManager {

    constructor() {

        this.bounds = null;
        this.iterations = 1;
        this.tolerance = 0;
        this.interactionRadius = 0;

    }

    setValues(bounds, {
        iterations = 4,
        tolerance = 0.01,
        interactionRadius = 0
    } = {}){
        this.bounds = bounds;
        this.iterations = iterations;
        this.tolerance = tolerance;
        this.interactionRadius = interactionRadius;
    }

    // ====================================================
    // GET PHYSICAL DISTANCE
    // ====================================================


    getPhysical(x, y) {

        let closestDistance = Infinity;
        let closestBound = null;
        let closestNormalX = 0;
        let closestNormalY = 0;

        for (const bound of this.bounds) {

            const surface = bound.geometry.getSignedDistance(x, y);

            const direction = bound.external ? -1 : 1;
            const distance = surface.distance * direction;

            if (distance < closestDistance) {

                closestDistance = distance;
                closestBound = bound;

                closestNormalX = surface.normalX * direction;
                closestNormalY = surface.normalY * direction;

            }

        }

        if (!closestBound) return null;

        return {
            distance: closestDistance,
            normal: {
                x: closestNormalX,
                y: closestNormalY
            },
            boundsObject: closestBound
        };

    }



    // ====================================================
    // GET COMBINED SURFACE NORMAL
    // ====================================================

    getNormal(x, y, gradientStep = 2) {

        const h = gradientStep;

        const right = this.getDistance(x + h, y);
        const left = this.getDistance(x - h, y);
        const down = this.getDistance(x, y + h);
        const up = this.getDistance(x, y - h);

        if (![right, left, down, up].every(Number.isFinite)) {
            return null;
        }

        const dx = right - left;
        const dy = down - up;

        const length = Math.hypot(dx, dy);

        if (!Number.isFinite(length) || length < 0.000001) {
            return null;
        }

        return {
            x: dx / length,
            y: dy / length
        };

    }

    reflect(player, normal) {

        const reflected = reflectVelocity(
            player.vx,
            player.vy,
            normal
        );

        player.vx = reflected.x;
        player.vy = reflected.y;
    }


    // ====================================================
    // GET INDIVIDUAL BOUND CONTACT
    // ====================================================

    getFirstContact(player, previousPosition, filter = null) {

        const dx = player.x - previousPosition.x;
        const dy = player.y - previousPosition.y;

        const movementLength = Math.hypot(dx, dy);

        const spacing = Math.max(0.5, player.radius * 0.25);

        const steps = Math.max(
            1,
            Math.ceil(movementLength / spacing)
        );

        let earliest = null;

        for (const bound of this.bounds) {

            if (filter && !filter(bound)) continue;

            const distanceAt = t => {

                const x = previousPosition.x + dx * t;
                const y = previousPosition.y + dy * t;

                return this.getBoundDistance(x, y, bound);

            };

            let previousT = 0;
            let contactT = null;

            if (distanceAt(0) <= player.radius + this.tolerance) {

                contactT = 0;

            } else {

                for (let i = 1; i <= steps; i++) {

                    const t = i / steps;

                    if (distanceAt(t) <= player.radius + this.tolerance) {

                        let low = previousT;
                        let high = t;

                        for (let j = 0; j < 12; j++) {

                            const mid = (low + high) * 0.5;

                            if (distanceAt(mid) <= player.radius) {
                                high = mid;
                            } else {
                                low = mid;
                            }

                        }

                        contactT = high;
                        break;

                    }

                    previousT = t;

                }

            }

            if (contactT === null) continue;

            if (earliest && contactT >= earliest.t) continue;

            const x = previousPosition.x + dx * contactT;
            const y = previousPosition.y + dy * contactT;

            earliest = {
                t: contactT,
                x,
                y,
                normal: this.getBoundNormal(x, y, bound),
                boundsObject: bound
            };

        }

        return earliest;

    }

    getReflectContact(player, previousPosition) {

        return this.getFirstContact(
            player,
            previousPosition,
            bound => bound.behavior & BoundsBehavior.REFLECT
        );

    }

    getTraversalContact(player, previousPosition, traversal) {

        return this.getFirstContact(
            player,
            previousPosition,
            bound =>
                bound !== traversal.boundsObject &&
                bound !== traversal.handoffBlockedBound
        );

    }

    // ====================================================
    // GET INDIVIDUAL BOUND DISTANCE
    // ====================================================

    getBoundDistance(x, y, boundsObject) {

        const surface = boundsObject.geometry.getSignedDistance(x, y);

        return boundsObject.external
            ? -surface.distance
            : surface.distance;

    }


    // ====================================================
    // GET INDIVIDUAL BOUND NORMAL
    // ====================================================

    getBoundNormal(x, y, boundsObject) {

        const surface = boundsObject.geometry.getSignedDistance(x, y);

        const direction = boundsObject.external ? -1 : 1;

        return {
            x: surface.normalX * direction,
            y: surface.normalY * direction
        };

    }


    getDistance(x, y) {

        return this.getPhysical(x, y)?.distance ?? Infinity;

    }

    projectPosition(x, y, radius, iterations = 4) {

        for (let i = 0; i < iterations; i++) {

            const distance = this.getDistance(x, y);

            if (!Number.isFinite(distance)) {
                return null;
            }

            const normal = this.getNormal(x, y);

            if (!normal) {
                return null;
            }

            const error = radius - distance;

            x += normal.x * error;
            y += normal.y * error;

            if (Math.abs(error) < 0.01) {
                break;
            }

        }

        return { x, y };

    }


    // ====================================================
    // HANDLE TRAVERSAL TRANSITION
    // ====================================================

    handleTraversalCollision(player, traversal, previousPosition) {

        if (!traversal.active) return false;

        traversal.updateHandoffLock(player);

        const contact = this.getTraversalContact(
            player,
            previousPosition,
            traversal
        );

        if (!contact) return false;

        player.x = contact.x;
        player.y = contact.y;

        const behavior = contact.boundsObject.behavior;

        if (behavior & BoundsBehavior.CAPTURE) {

            traversal.setBound(contact.boundsObject);

        } else if (behavior & BoundsBehavior.REFLECT) {

            traversal.release(player, contact.normal);

        }

        return true;

    }

    
    // ====================================================
    // RESOLVE PLAYER PENETRATION
    // ====================================================

    resolve(player) {

        let collision = null;

        for (let i = 0; i < this.iterations; i++) {

            const physical = this.getPhysical(
                player.x,
                player.y
            );

            if (!physical) break;

            const penetration = player.radius - physical.distance;

            if (penetration <= this.tolerance) break;

            // Use the normal belonging to this specific bound.
            const normal = physical.normal;

            if (!normal) break;

            if (!collision) {
                collision = {
                    boundsObject: physical.boundsObject,
                    normal
                };
            }

            player.x += normal.x * penetration;
            player.y += normal.y * penetration;

        }

        return collision;
    }




}


export function reflectVelocity(vx, vy, normal) {

    const dot =
        vx * normal.x +
        vy * normal.y;

    // Only reflect velocity moving into the surface.
    if (dot >= 0) {
        return { x: vx, y: vy };
    }

    return {
        x: vx - 2 * dot * normal.x,
        y: vy - 2 * dot * normal.y
    };

}
