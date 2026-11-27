
export class BoundSpatialGrid {

    constructor(cellSize = 256) {

        this.cellSize = cellSize;
        this.cells = new Map();

    }


    // ====================================================
    // CELL KEY
    // ====================================================

    getCellKey(x, y) {

        const cellX = Math.floor(x / this.cellSize);
        const cellY = Math.floor(y / this.cellSize);

        return `${cellX},${cellY}`;

    }


    // ====================================================
    // BUILD GRID
    // ====================================================

    build(boundsObjects) {

        this.cells.clear();

        for (const boundsObject of boundsObjects) {

            const aabb = boundsObject.getAABB();

            const minX = Math.floor(aabb.minX / this.cellSize);
            const maxX = Math.floor(aabb.maxX / this.cellSize);

            const minY = Math.floor(aabb.minY / this.cellSize);
            const maxY = Math.floor(aabb.maxY / this.cellSize);

            for (let cy = minY; cy <= maxY; cy++) {

                for (let cx = minX; cx <= maxX; cx++) {

                    const key = `${cx},${cy}`;

                    if (!this.cells.has(key)) {
                        this.cells.set(key, []);
                    }

                    this.cells.get(key).push(boundsObject);

                }

            }

        }

    }


    // ====================================================
    // GET NEARBY BOUNDS
    // ====================================================

    getNearby(x, y, radius) {

        const nearby = new Set();

        const minX = Math.floor((x - radius) / this.cellSize);
        const maxX = Math.floor((x + radius) / this.cellSize);

        const minY = Math.floor((y - radius) / this.cellSize);
        const maxY = Math.floor((y + radius) / this.cellSize);

        for (let cy = minY; cy <= maxY; cy++) {

            for (let cx = minX; cx <= maxX; cx++) {

                const key = `${cx},${cy}`;
                const cell = this.cells.get(key);

                if (!cell) continue;

                for (const boundsObject of cell) {
                    nearby.add(boundsObject);
                }

            }

        }

        return [...nearby];

    }

}
