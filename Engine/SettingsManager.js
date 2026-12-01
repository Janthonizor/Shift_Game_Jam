import { DefaultSettings } from "../Settings/DefaultSettings.js";

export class SettingsManager {

    constructor() {

        this.settings = structuredClone(DefaultSettings);

        this.load();

    }


    
    get(setting) {

        for (const section of Object.values(this.settings)) {
            if (setting in section) {
                return section[setting];
            }
        }

        return undefined;
    }

    set(setting, value) {

        for (const section of Object.values(this.settings)) {

            if (!(setting in section)) continue;

            if (Array.isArray(section[setting])) {

                if (
                    !Array.isArray(value) ||
                    !value.every(item => typeof item === "string")
                ) {
                    return false;
                }

                section[setting] = [...new Set(value)];

            } else if (typeof section[setting] === "number") {

                if (typeof value !== "number") return false;

                section[setting] = Math.max(0, Math.min(1, value));

            } else if (typeof section[setting] === "boolean") {

                if (typeof value !== "boolean") return false;

                section[setting] = value;

            } else if (typeof section[setting] === "string") {

                if (typeof value !== "string") return false;

                section[setting] = value;

            } else {
                return false;
            }

            this.save();
            return true;
        }

        return false;
    }


    save() {

        localStorage.setItem(
            "slingshift_settings",
            JSON.stringify(this.settings)
        );

    }


    load() {

        const saved = localStorage.getItem("slingshift_settings");

        if (!saved) return;

        try {

            const parsed = JSON.parse(saved);

            for (const section of Object.keys(this.settings)) {

                if (!parsed[section]) continue;

                for (const setting of Object.keys(this.settings[section])) {

                    const savedValue = parsed[section][setting];
                    const defaultValue = this.settings[section][setting];

                    if (Array.isArray(defaultValue)) {

                        if (
                            !Array.isArray(savedValue) ||
                            !savedValue.every(item => typeof item === "string")
                        ) {
                            continue;
                        }

                        this.settings[section][setting] = [
                            ...new Set(savedValue)
                        ];

                        continue;
                    }

                    if (typeof savedValue !== typeof defaultValue) continue;

                    if (typeof defaultValue === "number") {
                        this.settings[section][setting] = Math.max(
                            0,
                            Math.min(1, savedValue)
                        );
                    } else {
                        this.settings[section][setting] = savedValue;
                    }
                }
            }

        } catch (error) {

            console.error("Failed to load audio settings:", error);

        }

    }


    reset() {

        this.settings = structuredClone(DefaultSettings);

        this.save();

    }

}