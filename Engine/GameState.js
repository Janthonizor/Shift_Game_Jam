

export const GameState = Object.freeze({

    MAIN_MENU: "MAIN_MENU",
    LOADING: "LOADING",

    PLAYING: "PLAYING",
    PAUSED: "PAUSED",

    SETTINGS: "SETTINGS",

    LEVEL_COMPLETED: "LEVEL_COMPLETED",
    GAME_OVERVIEW: "GAME_OVERVIEW"

});


export class GameStateManager {

    constructor() {
        this.previous = GameState.MAIN_MENU;
        this.current = GameState.MAIN_MENU;
    }

    change(nextState) {

        if (!Object.values(GameState).includes(nextState)) {
            console.warn(`Invalid game state: ${nextState}`);
            return;
        }

        if (this.current === nextState) return;

        this.previous = this.current;
        this.current = nextState;

    }

    is(state) {
        return this.current === state;
    }

    get isPlaying() {
        return this.current === GameState.PLAYING;
    }

    get inSettings(){
        return this.current === GameState.SETTINGS;
    }

    get inMenu(){
        return this.current === GameState.MAIN_MENU;
    }

    get hasActiveLevel() {
        return [
            GameState.PLAYING,
            GameState.PAUSED,
            GameState.SETTINGS,
            GameState.LEVEL_COMPLETED,
            GameState.GAME_OVERVIEW,
            GameState.LOADING
        ].includes(this.current);
    }

}