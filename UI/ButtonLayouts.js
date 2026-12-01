
import { GameState } from "../Engine/GameState.js";

export const ButtonLayouts = {

    [GameState.MAIN_MENU]: {

        topLeft: {
            icon: "play",
            action: "startLevel"
        },

        topRight: {
            icon: "settings",
            action: "toggleSettings"
        },

        bottomLeft: {
            icon: "previous",
            action: "previousMenu"
        },

        bottomRight: {
            icon: "next",
            action: "nextMenu"
        }

    },

    [GameState.PLAYING]: {

        topLeft: {
            icon: "menu",
            action: "openMenu"
        },

        topRight: {
            icon: "settings",
            action: "toggleSettings"
        },

        bottomLeft: {
            icon: "restart",
            action: "restartLevel"
        },

        bottomRight: {
            icon: "pause",
            action: "pause"
        },

        mobile: {
            bottomRight: {
                icon: "shift",
                action: "shift"
            }
        }

    },

    [GameState.PAUSED]: {

        topLeft: {
            icon: "menu",
            action: "openMenu"
        },

        topRight: {
            icon: "settings",
            action: "toggleSettings"
        },

        bottomLeft: {
            icon: "restart",
            action: "restartLevel"
        },

        bottomRight: {
            icon: "play",
            action: "resume"
        }

    },

    [GameState.LEVEL_COMPLETED]: {

        topLeft: {
            icon: "menu",
            action: "openMenu"
        },

        topRight: {
            icon: "settings",
            action: "toggleSettings"
        },

        bottomLeft: {
            icon: "restart",
            action: "restartLevel"
        },

        bottomRight: {
            icon: "next",
            action: "nextLevel"
        }

    },

    [GameState.GAME_OVERVIEW]: {

        topLeft: {
            icon: "star",
            action: null,
            enabled: false
        },

        topRight: {
            icon: "settings",
            action: "toggleSettings"
        },

        bottomLeft: {
            icon: "star",
            action: null,
            enabled: false
        },

        bottomRight: {
            icon: "star",
            action: null,
            enabled: false
        }

    },

    [GameState.SETTINGS]: {

        topLeft: {
            icon: "Ouroboros",
            action: "resetProgress"
        },
        

        topRight: {
            icon: "settings",
            action: "toggleSettings"
        },

        bottomLeft: {
            icon: "previous",
            action: "previousMenu"
        },

        bottomRight: {
            icon: "next",
            action: "nextMenu"
        },
    },

    [GameState.LOADING]: {

    },

};

