export function calculateTangentPoints(player) {

    const dx = player.cameraTail.x - player.x;
    const dy = player.cameraTail.y - player.y;

    const distance = Math.hypot(dx, dy);

    if (distance <= player.radius) {
        return {
            a: [player.x, player.y],
            b: [player.x, player.y],
            hasTail: 0
        };
    }

    const dirX = dx / distance;
    const dirY = dy / distance;

    const normalX = -dirY;
    const normalY = dirX;

    const h = player.radius * player.radius / distance;

    const v = player.radius * Math.sqrt(
        1.0 - (player.radius * player.radius) / (distance * distance)
    );

    return {
        a: [
            player.x + dirX * h + normalX * v,
            player.y + dirY * h + normalY * v
        ],

        b: [
            player.x + dirX * h - normalX * v,
            player.y + dirY * h - normalY * v
        ],

        hasTail: 1
    };
}


export function createQuadVertices(bounds, oldVertices) {

    oldVertices[0]  = bounds.left;
    oldVertices[1]  = bounds.top;
    oldVertices[2]  = 0;
    oldVertices[3]  = 1;

    oldVertices[4]  = bounds.right;
    oldVertices[5]  = bounds.top;
    oldVertices[6]  = 1; 
    oldVertices[7]  = 1;

    oldVertices[8]  = bounds.left;
    oldVertices[9]  = bounds.bottom;
    oldVertices[10] = 0;
    oldVertices[11] = 0;

    oldVertices[12] = bounds.left;
    oldVertices[13] = bounds.bottom;
    oldVertices[14] = 0;
    oldVertices[15] = 0;

    oldVertices[16] = bounds.right;
    oldVertices[17] = bounds.top;
    oldVertices[18] = 1;
    oldVertices[19] = 1;

    oldVertices[20] = bounds.right;
    oldVertices[21] = bounds.bottom;
    oldVertices[22] = 1;
    oldVertices[23] = 0;

    return oldVertices;
}


export function createFullscreenQuad() {

    return new Float32Array([

        -1,  1,  0, 1,
            1,  1,  1, 1,
        -1, -1,  0, 0,

        -1, -1,  0, 0,
            1,  1,  1, 1,
            1, -1,  1, 0

    ]);
}


export function calculateButtonCircleRadius(
    width, 
    height, 
    offsetMultiplierX, 
    offsetMultiplierY, 
    boundaryMultiplier
) 
{

    const R =
        Math.min(width, height) *
        0.5 *
        boundaryMultiplier;

    const b = -(width + height + 2 * R);

    const c =
        (width * width + height * height) * 0.25 -
        R * R;

    const discriminant = b * b - 4 * c;

    if (discriminant < 0) return 0;

    const geometricRadius = (
        -b - Math.sqrt(discriminant)
    ) * 0.5;

    const maxRadius = Math.min(
        width * 0.25 * (1 - offsetMultiplierX),
        height * 0.25 * (1 - offsetMultiplierY)
    );

    return Math.min(geometricRadius, maxRadius);
}

