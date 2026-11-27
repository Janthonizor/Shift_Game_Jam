
export class RoundedBox {

    constructor({
        x = 0,
        y = 0,
        width,
        height,
        radius = 0,
        angle = 0
    }) {

        if (width <= 0 || height <= 0) {
            throw new Error("RoundedBox dimensions must be positive.");
        }

        const maxRadius = Math.min(width, height) / 2;

        if (radius < 0 || radius > maxRadius) {
            throw new Error(
                `RoundedBox radius must be between 0 and ${maxRadius}.`
            );
        }

        this.x = x;
        this.y = y;

        this.width = width;
        this.height = height;

        this.radius = radius;
        this.angle = angle;

        this.cos = Math.cos(angle);
        this.sin = Math.sin(angle);

        this.halfWidth = width / 2;
        this.halfHeight = height / 2;

        this.innerHalfWidth = this.halfWidth - radius;
        this.innerHalfHeight = this.halfHeight - radius;

    }


    // ====================================================
    // COORDINATE TRANSFORMS
    // ====================================================

    worldToLocal(x, y) {

        const dx = x - this.x;
        const dy = y - this.y;

        return {
            x: dx * this.cos + dy * this.sin,
            y: -dx * this.sin + dy * this.cos
        };

    }


    localToWorld(x, y) {

        return {
            x: this.x + x * this.cos - y * this.sin,
            y: this.y + x * this.sin + y * this.cos
        };

    }


    localVectorToWorld(x, y) {

        return {
            x: x * this.cos - y * this.sin,
            y: x * this.sin + y * this.cos
        };

    }


    // ====================================================
    // WORLD-SPACE AABB
    // ====================================================

    getAABB() {

        const extentX =
            Math.abs(this.cos) * this.halfWidth +
            Math.abs(this.sin) * this.halfHeight;

        const extentY =
            Math.abs(this.sin) * this.halfWidth +
            Math.abs(this.cos) * this.halfHeight;

        return {
            minX: this.x - extentX,
            maxX: this.x + extentX,
            minY: this.y - extentY,
            maxY: this.y + extentY
        };

    }


    // ====================================================
    // SIGNED DISTANCE
    // ====================================================

    getSignedDistance(x, y) {

        const local = this.worldToLocal(x, y);

        const qx = Math.abs(local.x) - this.innerHalfWidth;
        const qy = Math.abs(local.y) - this.innerHalfHeight;

        const outsideX = Math.max(qx, 0);
        const outsideY = Math.max(qy, 0);

        const outsideDistance = Math.hypot(outsideX, outsideY);

        const signedDistance =
            outsideDistance +
            Math.min(Math.max(qx, qy), 0) -
            this.radius;

        let normalX;
        let normalY;

        if (outsideDistance > 0.000001) {

            normalX =
                Math.sign(local.x || 1) *
                outsideX / outsideDistance;

            normalY =
                Math.sign(local.y || 1) *
                outsideY / outsideDistance;

        } else {

            if (qx > qy) {

                normalX = Math.sign(local.x || 1);
                normalY = 0;

            } else {

                normalX = 0;
                normalY = Math.sign(local.y || 1);

            }

        }

        const worldNormal = this.localVectorToWorld(
            normalX,
            normalY
        );

        return {
            distance: signedDistance,

            normalX: worldNormal.x,
            normalY: worldNormal.y,

            x: x - worldNormal.x * signedDistance,
            y: y - worldNormal.y * signedDistance
        };

    }


    // ====================================================
    // CLOSEST POINT ON BOUNDARY
    // ====================================================

    getClosestPoint(x, y) {

        const surface = this.getSignedDistance(x, y);

        return {
            x: surface.x,
            y: surface.y,

            normalX: surface.normalX,
            normalY: surface.normalY,

            distance: Math.abs(surface.distance)
        };

    }


    
    // ====================================================
    // PERIMETER
    // ====================================================

    getPerimeterLength() {

        return (
            4 * (this.innerHalfWidth + this.innerHalfHeight) +
            2 * Math.PI * this.radius
        );

    }


    // ====================================================
    // PERIMETER SEGMENT DATA
    // ====================================================

    getPerimeterSegments() {

        const a = this.innerHalfWidth;
        const b = this.innerHalfHeight;
        const r = this.radius;

        const topLength = 2 * a;
        const leftLength = 2 * b;
        const quarterArc = Math.PI * r / 2;

        const topStart = 0;
        const topLeftArcStart = topStart + topLength;
        const leftStart = topLeftArcStart + quarterArc;
        const bottomLeftArcStart = leftStart + leftLength;
        const bottomStart = bottomLeftArcStart + quarterArc;
        const bottomRightArcStart = bottomStart + topLength;
        const rightStart = bottomRightArcStart + quarterArc;
        const topRightArcStart = rightStart + leftLength;

        return {
            a, b, r,

            topLength,
            leftLength,
            quarterArc,

            topStart,
            topLeftArcStart,
            leftStart,
            bottomLeftArcStart,
            bottomStart,
            bottomRightArcStart,
            rightStart,
            topRightArcStart
        };

    }


    // ====================================================
    // DISTANCE AT WORLD-SPACE POINT
    // ====================================================

    getDistanceAtPoint(x, y) {

        const surface = this.getSignedDistance(x, y);

        const local = this.worldToLocal(
            surface.x,
            surface.y
        );

        const {
            a, b, r,
            topLength,
            topLeftArcStart,
            leftStart,
            bottomLeftArcStart,
            bottomStart,
            bottomRightArcStart,
            rightStart,
            topRightArcStart
        } = this.getPerimeterSegments();

        // Top straight.
        if (local.y >= b + r - 0.0001 && local.x >= -a && local.x <= a) {
            return a - local.x;
        }

        // Top-left arc.
        // Bottom-left arc.
        if (local.x < -a && local.y < -b) {

            let angle = Math.atan2(
                local.y + b,
                local.x + a
            );

            // atan2 returns negative angles here.
            // Convert them to the continuous PI -> 3PI/2 range.
            if (angle < 0) {
                angle += Math.PI * 2;
            }

            return bottomLeftArcStart +
                r * (angle - Math.PI);

        }

        // Left straight.
        if (local.x <= -a - r + 0.0001) {
            return leftStart + b - local.y;
        }

        // Bottom-left arc.
        if (local.x < -a && local.y < -b) {

            const angle = Math.atan2(
                local.y + b,
                local.x + a
            );

            return bottomLeftArcStart +
                r * (angle - Math.PI);

        }

        // Bottom straight.
        if (local.y <= -b - r + 0.0001) {
            return bottomStart + local.x + a;
        }

        // Bottom-right arc.
        if (local.x > a && local.y < -b) {

            const angle = Math.atan2(
                local.y + b,
                local.x - a
            );

            return bottomRightArcStart +
                r * (angle + Math.PI / 2);

        }

        // Right straight.
        if (local.x >= a + r - 0.0001) {
            return rightStart + local.y + b;
        }

        // Top-right arc.
        if (local.x > a && local.y > b) {

            const angle = Math.atan2(
                local.y - b,
                local.x - a
            );

            return topRightArcStart + r * angle;

        }

        return 0;

    }


    // ====================================================
    // POINT AT PERIMETER DISTANCE
    // ====================================================

    getPointAtDistance(distance) {

        const {
            a, b, r,
            topLength,
            leftLength,
            quarterArc,
            topLeftArcStart,
            leftStart,
            bottomLeftArcStart,
            bottomStart,
            bottomRightArcStart,
            rightStart,
            topRightArcStart
        } = this.getPerimeterSegments();

        const perimeter = this.getPerimeterLength();

        distance = (
            (distance % perimeter) + perimeter
        ) % perimeter;

        let x;
        let y;

        if (distance < topLength) {

            x = a - distance;
            y = b + r;

        } else if (distance < leftStart) {

            const angle =
                Math.PI / 2 +
                (distance - topLeftArcStart) / r;

            x = -a + Math.cos(angle) * r;
            y = b + Math.sin(angle) * r;

        } else if (distance < bottomLeftArcStart) {

            const d = distance - leftStart;

            x = -a - r;
            y = b - d;

        } else if (distance < bottomStart) {

            const angle =
                Math.PI +
                (distance - bottomLeftArcStart) / r;

            x = -a + Math.cos(angle) * r;
            y = -b + Math.sin(angle) * r;

        } else if (distance < bottomRightArcStart) {

            const d = distance - bottomStart;

            x = -a + d;
            y = -b - r;

        } else if (distance < rightStart) {

            const angle =
                Math.PI * 1.5 +
                (distance - bottomRightArcStart) / r;

            x = a + Math.cos(angle) * r;
            y = -b + Math.sin(angle) * r;

        } else if (distance < topRightArcStart) {

            const d = distance - rightStart;

            x = a + r;
            y = -b + d;

        } else {

            const angle =
                (distance - topRightArcStart) / r;

            x = a + Math.cos(angle) * r;
            y = b + Math.sin(angle) * r;

        }

        return this.localToWorld(x, y);

    }


    // ====================================================
    // TANGENT AT PERIMETER DISTANCE
    // ====================================================

    getTangentAtDistance(distance) {

        const {
            r,
            topLength,
            leftStart,
            bottomLeftArcStart,
            bottomStart,
            bottomRightArcStart,
            rightStart,
            topRightArcStart
        } = this.getPerimeterSegments();

        const perimeter = this.getPerimeterLength();

        distance = (
            (distance % perimeter) + perimeter
        ) % perimeter;

        let tangentX;
        let tangentY;

        if (distance < topLength) {

            tangentX = -1;
            tangentY = 0;

        } else if (distance < leftStart) {

            const angle =
                Math.PI / 2 +
                (distance - topLength) / r;

            tangentX = -Math.sin(angle);
            tangentY = Math.cos(angle);

        } else if (distance < bottomLeftArcStart) {

            tangentX = 0;
            tangentY = -1;

        } else if (distance < bottomStart) {

            const angle =
                Math.PI +
                (distance - bottomLeftArcStart) / r;

            tangentX = -Math.sin(angle);
            tangentY = Math.cos(angle);

        } else if (distance < bottomRightArcStart) {

            tangentX = 1;
            tangentY = 0;

        } else if (distance < rightStart) {

            const angle =
                Math.PI * 1.5 +
                (distance - bottomRightArcStart) / r;

            tangentX = -Math.sin(angle);
            tangentY = Math.cos(angle);

        } else if (distance < topRightArcStart) {

            tangentX = 0;
            tangentY = 1;

        } else {

            const angle =
                (distance - topRightArcStart) / r;

            tangentX = -Math.sin(angle);
            tangentY = Math.cos(angle);

        }

        return this.localVectorToWorld(
            tangentX,
            tangentY
        );

    }


    // ====================================================
    // NORMAL AT PERIMETER DISTANCE
    // ====================================================

    getNormalAtDistance(distance) {

        const point = this.getPointAtDistance(distance);

        const surface = this.getSignedDistance(
            point.x,
            point.y
        );

        return {
            x: surface.normalX,
            y: surface.normalY
        };

    }

}
