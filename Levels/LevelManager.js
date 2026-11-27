import { BoundsObject } from "./Bounds/BoundsObject.js";
import { BoundsBehavior } from "./Bounds/BoundsBehavior.js";

export class LevelManager {

    constructor(levels) {

        this.levels = levels;
        this.currentLevelId = null;

        this.unlockedLevelIds = new Set(
            levels.length > 0 ? [0] : []
        );

        this.completedLevelIds = new Set();
    }

    createLevel(id) {

        const level = this.getLevel(id);

        if (!level) return null;

        return {
            id,
            name: level.name,

            bounds: (level.bounds ?? []).map(config =>
                new BoundsObject(config)
            ),

            start: {
                position: { ...level.start.position },
                speed: { ...level.start.speed }
            },

            orbs: level.orbs.map(orb => ({
                ...orb,
                interactionCount: 0,
                engaged: false,
                spinAngle: 0,
                inRange: false,
                alignment: 0
            })),

            checkpoint_position: [...level.checkpoint_position],
            checkpoint_radius: level.checkpoint_radius,
            starTime: level.starTime
        };
    }

    getLevel(id) {

        if (!Number.isInteger(id) || id < 0) {
            return null;
        }

        return this.levels[id] ?? null;
    }

    isUnlocked(id) {
        return this.unlockedLevelIds.has(id);
    }

    isCompleted(id) {
        return this.completedLevelIds.has(id);
    }

    completeLevel(id) {

        if (!this.getLevel(id)) return false;
        if (this.isCompleted(id)) return false;

        this.completedLevelIds.add(id);

        const nextLevelId = this.getNextLevelId();

        if (nextLevelId !== null) {
            this.unlockLevel(nextLevelId);
        }

        return true;
    }

    unlockLevel(id) {

        if (!this.getLevel(id)) return false;

        this.unlockedLevelIds.add(id);
        return true;
    }

    setCurrentLevel(id) {

        if (!this.getLevel(id) || !this.isUnlocked(id)) {
            return false;
        }

        this.currentLevelId = id;
        return true;
    }

    getNextLevelId() {

        if (this.currentLevelId === null) {
            return null;
        }

        const nextIndex = this.currentLevelId + 1;

        return this.getLevel(nextIndex) ? nextIndex : null;
    }

    areAllOrbsEngaged(level) {
        return level.orbs.every(orb => orb.engagedOnce);
    }

    restoreProgress(unlockedLevels = [], completedLevels = []) {

        this.unlockedLevelIds = new Set(
            this.levels.length > 0 ? [0] : []
        );

        this.completedLevelIds = new Set();

        for (const id of unlockedLevels) {
            this.unlockLevel(id);
        }

        for (const id of completedLevels) {

            if (this.getLevel(id)) {
                this.completedLevelIds.add(id);
            }
        }

        for (const id of this.completedLevelIds) {

            const nextLevel = this.getLevel(id + 1);

            if (nextLevel) {
                this.unlockLevel(id + 1);
            }
        }
    }
}
