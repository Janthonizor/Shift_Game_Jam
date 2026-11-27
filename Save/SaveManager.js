export class SaveManager {

    constructor() {
        this.storageKey = "slingshift_save";

        this.data = {
            unlockedLevels: [0],
            completedLevels: [],
            levelRecords: {},
            settings: {}
        };

        this.load();
    }

    load() {

        try {

            const saved = localStorage.getItem(this.storageKey);

            if (!saved) return;

            const data = JSON.parse(saved);

            if (
                !Array.isArray(data.unlockedLevels) ||
                !Array.isArray(data.completedLevels)
            ) {
                throw new Error("Invalid save data");
            }

            this.data = {
                ...this.data,
                ...data,
                levelRecords: data.levelRecords ?? {},
                settings: data.settings ?? {}
            };

            if (
                typeof this.data.levelRecords !== "object" ||
                Array.isArray(this.data.levelRecords)
            ) {
                throw new Error("Invalid level records");
            }

        } catch (error) {

            console.error("Failed to load save:", error);

        }

    }

    save() {

        localStorage.setItem(
            this.storageKey,
            JSON.stringify(this.data)
        );

    }

    getLevelRecord(levelId) {

        return this.data.levelRecords[levelId] ?? 0;

    }

    updateLevelRecord(levelId, score) {

        const newRecord = Math.min(
            3,
            Math.max(1, Math.floor(score))
        );

        const currentRecord = this.getLevelRecord(levelId);

        if (newRecord <= currentRecord) {
            return false;
        }

        this.data.levelRecords[levelId] = newRecord;

        this.save();

        return true;

    }

    exportSave() {

        const saveData = JSON.stringify(
            this.data,
            null,
            4
        );

        const blob = new Blob(
            [saveData],
            { type: "application/json" }
        );

        const url = URL.createObjectURL(blob);

        const link = document.createElement("a");

        link.href = url;
        link.download = "slingshift_save.json";

        link.click();

        URL.revokeObjectURL(url);

    }

    resetProgress(firstLevelId) {

        this.data.unlockedLevels = [firstLevelId];
        this.data.completedLevels = [];
        this.data.levelRecords = {};

        this.save();
    }

    async importSave(file) {

        try {

            const text = await file.text();
            const data = JSON.parse(text);

            if (
                !Array.isArray(data.unlockedLevels) ||
                !Array.isArray(data.completedLevels)
            ) {
                throw new Error("Invalid save file");
            }

            data.levelRecords ??= {};
            data.settings ??= {};

            if (
                typeof data.levelRecords !== "object" ||
                Array.isArray(data.levelRecords)
            ) {
                throw new Error("Invalid level records");
            }

            this.data = data;

            this.save();

            return true;

        } catch (error) {

            console.error("Failed to import save:", error);

            return false;

        }

    }

}
