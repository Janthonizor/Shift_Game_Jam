
import { BoundsObject } from "./BoundsObject.js";
import { BoundsBehavior } from "./BoundsBehavior.js";
import { BoundTraversal } from "./BoundsTraversal.js";
import { BoundCollisionManager } from "./BoundsCollisionManager.js";



const canvas = document.getElementById("canvas");
const ctx = canvas.getContext("2d");

// ====================================================
// CANVAS
// ====================================================

let width = 0;
let height = 0;

function resize() {
    width = canvas.width = window.innerWidth;
    height = canvas.height = window.innerHeight;
}

window.addEventListener("resize", resize);
resize();


// ====================================================
// BOUNDS
// ====================================================

const boundsObjects = [

    // ====================================================
    // OUTER REFLECT BOUND
    // ====================================================

    new BoundsObject({
        x: 0,
        y: 0,
        width: 500,
        height: 500,
        edge_radius: 50,
        external: true,
        behavior: BoundsBehavior.REFLECT
    }),


    // ====================================================
    // TOP CAPTURE BOX
    // ====================================================

    new BoundsObject({
        x: 0,
        y: -100,
        width: 0,
        height: 200,
        edge_radius: 25,
        angle: 0,
        behavior: BoundsBehavior.CAPTURE,

        acceleration: 500,
        maxSpeed: 500,
        releaseSpeed: 1000
    }),


    // ====================================================
    // RIGHT CAPTURE BOX
    // ====================================================

    new BoundsObject({
        x: 100,
        y: 0,
        width: 0,
        height: 200,
        edge_radius: 25,
        angle: Math.PI / 2,
        behavior: BoundsBehavior.CAPTURE,

        acceleration: 500,
        maxSpeed: 500,
        releaseSpeed: 3000
    }),


];


const collisionManager = new BoundCollisionManager(
    boundsObjects,
    {
        interactionRadius: 40
    }
);


// ====================================================
// PLAYER
// ====================================================

const player = {
    x: -250,
    y: -110,
    radius: 14,
    vx: 0,
    vy: 0
};

const traversal = new BoundTraversal(collisionManager);



// ====================================================
// INPUT
// ====================================================

const keys = {};

window.addEventListener("keydown", event => {

    keys[event.code] = true;

    if (event.repeat) return;

    if (event.code === "ShiftLeft" || event.code === "ShiftRight") {
        if (traversal.active) {
            traversal.release(player);
        }
    }

    if (event.code === "KeyR") {
        reset();
    }

});

window.addEventListener("keyup", event => {
    keys[event.code] = false;
});

window.addEventListener("blur", () => {
    for (const key in keys) {
        keys[key] = false;
    }
});


// ====================================================
// RESET
// ====================================================

function reset() {

    traversal.release(player);
    traversal.active = false;
    traversal.speed = 0;
    traversal.direction = 1;

    player.x = -250;
    player.y = -110;

    player.vx = 0;
    player.vy = 0;

}


// ====================================================
// WORLD TRANSFORM
// ====================================================

function beginWorld() {

    ctx.save();
    ctx.translate(width / 2, height / 2);

}


// ====================================================
// DRAW BOUNDS
// ====================================================

function drawBounds() {

    for (const boundsObject of boundsObjects) {

        const geometry = boundsObject.geometry;
        ctx.save();

        ctx.translate(geometry.x, geometry.y);
        ctx.rotate(geometry.angle);

        ctx.beginPath();

        ctx.roundRect(
            -geometry.width / 2,
            -geometry.height / 2,
            geometry.width,
            geometry.height,
            geometry.radius
        );

        ctx.fillStyle = boundsObject.active
            ? "rgba(101, 230, 165, 0.5)"
            : "#292929";

        ctx.fill();

        ctx.strokeStyle = "#777";
        ctx.lineWidth = 2;
        ctx.stroke();

        ctx.restore();

    }

}


// ====================================================
// DRAW PLAYER
// ====================================================

function drawPlayer() {

    ctx.beginPath();

    ctx.arc(
        player.x,
        player.y,
        player.radius,
        0,
        Math.PI * 2
    );

    ctx.fillStyle = traversal.active
        ? "#65e6a5"
        : "#f0f0f0";

    ctx.fill();

    ctx.strokeStyle = "#111";
    ctx.lineWidth = 2;
    ctx.stroke();

}


// ====================================================
// DRAW NORMAL AND TANGENT
// ====================================================

function drawDebugVectors() {

    if (!traversal.active) return;

    const normal = collisionManager.getNormal(
        player.x,
        player.y
    );

    if (!normal) return;

    const tangent = {
        x: -normal.y * traversal.direction,
        y: normal.x * traversal.direction
    };

    const length = 45;

    // Normal
    ctx.beginPath();
    ctx.moveTo(player.x, player.y);
    ctx.lineTo(
        player.x + normal.x * length,
        player.y + normal.y * length
    );

    ctx.strokeStyle = "#ff6969";
    ctx.lineWidth = 3;
    ctx.stroke();

    // Direction of travel
    ctx.beginPath();
    ctx.moveTo(player.x, player.y);
    ctx.lineTo(
        player.x + tangent.x * length,
        player.y + tangent.y * length
    );

    ctx.strokeStyle = "#69aaff";
    ctx.lineWidth = 3;
    ctx.stroke();

}


// ====================================================
// UI
// ====================================================

function drawUI() {

    ctx.save();

    ctx.setTransform(1, 0, 0, 1, 0, 0);

    ctx.fillStyle = "#eee";
    ctx.font = "15px monospace";

    ctx.fillText(
        `Traversal: ${traversal.active ? "ACTIVE" : "INACTIVE"}`,
        20,
        30
    );

    ctx.fillText(
        `Traversal Speed: ${traversal.speed.toFixed(1)}`,
        20,
        52
    );

    ctx.fillText(
        `Player Velocity: ${Math.hypot(player.vx, player.vy).toFixed(1)}`,
        20,
        74
    );


    ctx.fillText(
        "R: Reset",
        20,
        height - 16
    );

    ctx.restore();

}


// ====================================================
// FREE MOVEMENT
// ====================================================

function updateFreeMovement(deltaTime) {

    const acceleration = 900;
    const friction = 100;
    const maxSpeed = 1000;

    let dx = 0;
    let dy = 0;

    if (keys["KeyA"]) dx--;
    if (keys["KeyD"]) dx++;
    if (keys["KeyW"]) dy--;
    if (keys["KeyS"]) dy++;

    const length = Math.hypot(dx, dy);

    if (length > 0) {

        player.vx += dx / length * acceleration * deltaTime;
        player.vy += dy / length * acceleration * deltaTime;

    } else {

        const speed = Math.hypot(player.vx, player.vy);

        if (speed > 0) {

            const newSpeed = Math.max(
                0,
                speed - friction * deltaTime
            );

            const scale = newSpeed / speed;

            player.vx *= scale;
            player.vy *= scale;

        }

    }

    const speed = Math.hypot(player.vx, player.vy);

    if (speed > maxSpeed) {

        player.vx = player.vx / speed * maxSpeed;
        player.vy = player.vy / speed * maxSpeed;

    }

    player.x += player.vx * deltaTime;
    player.y += player.vy * deltaTime;

}


// ====================================================
// UPDATE
// ====================================================

function update(deltaTime) {

    if (traversal.active) {

        const previousPosition = {
            x: player.x,
            y: player.y
        };

        traversal.update(player, deltaTime);

        collisionManager.handleTraversalCollision(
            player,
            traversal,
            previousPosition
        );


        // Existing free movement and collision handling.
    } else {

        updateFreeMovement(deltaTime);

        const collision = collisionManager.resolve(player);

        if (collision) {

            switch (collision.boundsObject.behavior) {

                case BoundsBehavior.CAPTURE:
                    traversal.attach(player, collision.boundsObject);
                    break;

                case BoundsBehavior.REFLECT:
                    collisionManager.reflect(player, collision.normal);
                    break;

            }

        }

    }

}

// ====================================================
// RENDER
// ====================================================

function render() {

    ctx.clearRect(0, 0, width, height);

    beginWorld();

    drawBounds();
    drawDebugVectors();
    drawPlayer();

    ctx.restore();

    drawUI();

}


// ====================================================
// MAIN LOOP
// ====================================================

let previousTime = 0;

function loop(timestamp) {

    const deltaTime = previousTime
        ? Math.min((timestamp - previousTime) / 1000, 1 / 30)
        : 0;

    previousTime = timestamp;

    update(deltaTime);
    render();

    requestAnimationFrame(loop);

}

requestAnimationFrame(loop);
