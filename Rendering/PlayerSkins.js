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
        unlocked: false,
        unlockCondition: "six-cumulative-stars",
        bounds: {
            type: "tail-history",
            pointCount: 32,
            padding: 80
        },
        blendMode: "replace",
        renderOnTop: true
    },
    {
        id: "player3",
        label: "Player 3",
        shader: "player3",
        shape: "tail-history",
        tailLength: 0.5,
        previewTailSpread: 1.5,
        unlocked: false,
        unlockCondition: "twenty-cumulative-stars",
        bounds: {
            type: "tail-history",
            pointCount: 32,
            padding: 80
        },
        blendMode: "alpha",
        renderOnTop: true
    }
];
