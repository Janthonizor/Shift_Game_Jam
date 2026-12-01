export const PLAYER_SKINS = [
    {
        id: "classic",
        label: "Classic",
        shader: "player",
        shape: "tail",
        unlocked: true,
        unlockCondition: null,
        bounds: {
            type: "head-and-tail",
            padding: 80
        },
        blendMode: "alpha",
        renderOnTop: false
    },
    {
        id: "player2",
        label: "Player 2",
        shader: "player2",
        shape: "tail-history",
        unlocked: true,
        unlockCondition: null,
        bounds: {
            type: "tail-history",
            pointCount: 32,
            padding: 80
        },
        blendMode: "replace",
        renderOnTop: true
    },
    {
        id: "dummy-circle-1",
        label: "Dummy Circle 1",
        shader: "player",
        shape: "circle",
        unlocked: false,
        unlockCondition: "player-skin-achievement-1",
        bounds: {
            type: "head-and-tail",
            padding: 80
        },
        blendMode: "alpha",
        renderOnTop: false
    },
    {
        id: "dummy-circle-2",
        label: "Dummy Circle 2",
        shader: "player",
        shape: "circle",
        unlocked: false,
        unlockCondition: "player-skin-achievement-2",
        bounds: {
            type: "head-and-tail",
            padding: 80
        },
        blendMode: "alpha",
        renderOnTop: false
    }
];
