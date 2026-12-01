
export class OrbSpatialGrid {

    constructor() {

        this.orbs = [];

        this.closestOrb = null;
        this.closestOrbDistanceSquared = Infinity;

    }

    build(orbs) {

        this.orbs = orbs;

    }

    getClosest(x, y, radius, excludedOrb = null) {

        let closestOrb = null;
        let closestDistanceSquared = radius * radius;

        let finalDx = 0;
        let finalDy = 0;

        for (const orb of this.orbs) {

            if (orb === excludedOrb) continue;

            const dx = orb.x - x;
            const dy = orb.y - y;

            const distanceSquared = dx * dx + dy * dy;

            if (distanceSquared < closestDistanceSquared) {

                closestDistanceSquared = distanceSquared;
                closestOrb = orb;

                finalDx = dx;
                finalDy = dy;
            }
        }

        if (!closestOrb) {
            this.closestOrb = null;
            this.closestOrbDistanceSquared = Infinity;
            return null;
        }

        this.closestOrb = closestOrb;
        this.closestOrbDistanceSquared = closestDistanceSquared;

        return {
            orb: closestOrb,
            distanceSquared: closestDistanceSquared,
            dx: finalDx,
            dy: finalDy
        };
    }

}
