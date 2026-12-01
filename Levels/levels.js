import { BoundsBehavior } from "./Bounds/BoundsBehavior.js";
export const Levels = [

    {
        name: "oneOrb",
        difficulty: 1,
        bounds: [
            {
                x: 1000,
                y: 1000,
                width: 1800,
                height: 1800,
                edge_radius: 100,
                external: true,
                behavior: BoundsBehavior.REFLECT
            }
        ],

        start: {
            position: { x: 50, y: 50 },
            speed: { x: 100, y: 700 }
        },

        orbs: [
            { x: 400, y: 900, radius: 80 }
        ],

        checkpoint_position: [1500, 350],
        checkpoint_radius: 300,
        starTime: 2.4,
    },

    {
        name: "twoOrb",
        difficulty: 1,
        bounds: [
            {
                x: 1000,
                y: 1000,
                width: 2000,
                height: 2000,
                edge_radius: 100,
                external: true,
                behavior: BoundsBehavior.REFLECT
            }
        ],

        start: {
            position: { x: 32, y: 32 },
            speed: { x: 100, y: 500 }
        },

        orbs: [
            { x: 400, y: 700, radius: 80 },
            { x: 1200, y: 700, radius: 80 }
        ],

        checkpoint_position: [1500, 1500],
        checkpoint_radius: 300,
        starTime: 2.8,
    },

    {
        name: "threeOrb",
        bounds: [
            {
                x: 1000,
                y: 1000,
                width: 2000,
                height: 2000,
                edge_radius: 100,
                external: true,
                behavior: BoundsBehavior.REFLECT
            }
        ],

        start: {
            position: { x: 32, y: 32 },
            speed: { x: 100, y: 600 }
        },

        orbs: [
            { x: 400, y: 600, radius: 80 },
            { x: 1100, y: 400, radius: 80 },
            { x: 600, y: 1300, radius: 80 }
        ],

        checkpoint_position: [1500, 1500],
        checkpoint_radius: 300,
        starTime: 4.1,
    },

    {
        name: "fourOrb",
        bounds: [
            {
                x: 1000,
                y: 1000,
                width: 2000,
                height: 2000,
                edge_radius: 100,
                external: true,
                behavior: BoundsBehavior.REFLECT
            }
        ],

        start: {
            position: { x: 32, y: 32 },
            speed: { x: 100, y: 650 }
        },

        orbs: [
            { x: 400, y: 500, radius: 80 },
            { x: 1100, y: 350, radius: 80 },
            { x: 600, y: 1100, radius: 80 },
            { x: 1200, y: 1200, radius: 80 }
        ],

        checkpoint_position: [1700, 1600],
        checkpoint_radius: 300,
        starTime: 4.1,
    },

    {
        bounds: [
            {
                x: 1000,
                y: 1000,
                width: 2000,
                height: 2000,
                edge_radius: 100,
                external: true,
                behavior: BoundsBehavior.REFLECT
            }
        ],

        start: {
            position: { x: 32, y: 32 },
            speed: { x: 100, y: 700 }
        },

        orbs: [
            { x: 350, y: 500, radius: 80 },
            { x: 1000, y: 350, radius: 80 },
            { x: 1600, y: 500, radius: 80 },
            { x: 500, y: 1200, radius: 80 },
            { x: 1200, y: 1400, radius: 80 }
        ],

        checkpoint_position: [1700, 1700],
        checkpoint_radius: 300,
        starTime: 5.1,
    },

    {
        bounds: [
            {
                x: 1250,
                y: 1250,
                width: 2300,
                height: 2300,
                edge_radius: 100,
                external: true,
                behavior: BoundsBehavior.REFLECT
            }
        ],

        start: {
            position: { x: 100, y: 100 },
            speed: { x: 700, y: 500 }
        },

        orbs: [
            { x: 500, y: 700, radius: 80 },
            { x: 800, y: 1300, radius: 80 },
            { x: 1300, y: 900, radius: 80 },
            { x: 1200, y: 1800, radius: 80 },
            { x: 1700, y: 2200, radius: 80 }
        ],

        checkpoint_position: [1700, 1700],
        checkpoint_radius: 300,
        starTime: 4.4,
    },

    {
        bounds: [
            {
                x: 1650,
                y: 500,
                width: 3300,
                height: 1000,
                edge_radius: 0,
                external: true,
                behavior: BoundsBehavior.REFLECT
            }
        ],

        start: {
            position: { x: 70, y: 400 },
            speed: { x: 900, y: -300 }
        },

        orbs: [
            { x: 600, y: 500, radius: 80 },
            { x: 1100, y: 600, radius: 80 },
            { x: 1600, y: 400, radius: 80 },
            { x: 2100, y: 700, radius: 80 },
            { x: 2600, y: 300, radius: 80 }
        ],

        checkpoint_position: [3200, 500],
        checkpoint_radius: 100,
        starTime: 4.0,
    },

    {
        bounds: [
            {
                x: 1650,
                y: 1000,
                width: 3200,
                height: 2000,
                edge_radius: 100,
                external: true,
                behavior: BoundsBehavior.REFLECT
            }
        ],

        start: {
            position: { x: 3000, y: 1800 },
            speed: { x: -500, y: -200 }
        },

        orbs: [
            { x: 2400, y: 1900, radius: 80 },
            { x: 2000, y: 1200, radius: 80 },
            { x: 1100, y: 1600, radius: 80 },
            { x: 300, y: 800, radius: 80 },
            { x: 800, y: 200, radius: 80 },
            { x: 1500, y: 400, radius: 80 }
        ],

        checkpoint_position: [2200, 700],
        checkpoint_radius: 200,
        starTime: 6.9,
    },

    {
        bounds: [
            {
                x: 1300,
                y: 1300,
                width: 1400,
                height: 1400,
                edge_radius: 600,
                external: true,
                behavior: BoundsBehavior.REFLECT
            },
            {
                x: 1420,
                y: 1600,
                width: 300,
                height: 600,
                edge_radius: 50,
                angle: 0,
                external:false,
                behavior: BoundsBehavior.CAPTURE

            },
            {
                x: 1000,
                y: 1000,
                width: 100,
                height: 1200,
                edge_radius: 50,
                angle: 0,
                external:false,
                behavior: BoundsBehavior.REFLECT

            },
            {
                x: 2000,
                y: 1700,
                width: 0,
                height: 500,
                edge_radius: 80,
                angle: 0,
                external:false,
                behavior: BoundsBehavior.REFLECT

            }
        ],

        start: {
            position: { x: 600, y: 600 },
            speed: { x: 0, y: 1000 }
        },

        orbs: [
            { x: 800, y: 1900, radius: 80 },
            { x: 1200, y: 1000, radius: 80 },

        ],

        checkpoint_position: [1800, 1800],
        checkpoint_radius: 120,
        starTime: 4.5,
    },

    {
        bounds: [
            {
                x: 1500,
                y: 750,
                width: 3000,
                height: 1500,
                edge_radius: 0,
                external: true,
                behavior: BoundsBehavior.REFLECT
            },
            
            {
                x: 1000,
                y: 1000,
                width: 0,
                height: 900,
                edge_radius: 50,
                angle: 0,
                external:false,
                behavior: BoundsBehavior.REFLECT

            },
            {
                x: 2000,
                y: 500,
                width: 0,
                height: 900,
                edge_radius: 50,
                angle: 0,
                external:false,
                behavior: BoundsBehavior.REFLECT

            },
            
        ],

        start: {
            position: { x: 250, y: 250 },
            speed: { x: 0 , y: 1000 }
        },

        orbs: [
            { x: 500, y: 500, radius: 80 },
            { x: 500, y: 1000, radius: 80 },
            { x: 1500, y: 500, radius: 80 },
            { x: 1500, y: 1000, radius: 80 },
            { x: 2500, y: 1000, radius: 80 },
            

        ],

        checkpoint_position: [2750, 500],
        checkpoint_radius: 250,
        starTime: 5.4,
    },

    {
        bounds: [
            {
                x: 650,
                y: 650,
                width: 1200,
                height: 1200,
                edge_radius: 50,
                external: true,
                behavior: BoundsBehavior.REFLECT
            },
            
            {
                x: 800,
                y: 300,
                width: 0,
                height: 500,
                edge_radius: 50,
                angle: 0,
                external:false,
                behavior: BoundsBehavior.REFLECT

            },
            {
                x: 530,
                y: 900,
                width: 50,
                height: 200,
                edge_radius: 0,
                angle: to_radians(45),
                external:false,
                behavior: BoundsBehavior.REFLECT

            },

            {
                x: 1100,
                y: 900,
                width: 50,
                height: 200,
                edge_radius: 0,
                angle: to_radians(-45),
                external:false,
                behavior: BoundsBehavior.REFLECT

            },
            
        ],

        start: {
            position: { x: 200, y: 1000 },
            speed: { x: 0 , y: -1000 }
        },

        orbs: [
            { x: 400, y: 400, radius: 80 },
            
            

        ],

        checkpoint_position: [1100, 100],
        checkpoint_radius: 60,
        starTime: 2.7,
    },

    {
        bounds: [
            {
                x: 900,
                y: 900,
                width: 1200,
                height: 1200,
                edge_radius: 300,
                external: true,
                behavior: BoundsBehavior.REFLECT
            },
            {
                x: 400,
                y: 900,
                width: 0,
                height: 700,
                edge_radius: 50,
                external: false,
                behavior: BoundsBehavior.REFLECT
            },
            {
                x: 900,
                y: 1400,
                width: 700,
                height: 0,
                edge_radius: 50,
                external: false,
                behavior: BoundsBehavior.REFLECT
            },
            {
                x: 1400,
                y: 900,
                width: 0,
                height: 700,
                edge_radius: 50,
                external: false,
                behavior: BoundsBehavior.REFLECT
            },
            {
                x: 900,
                y: 400,
                width: 700,
                height: 0,
                edge_radius: 50,
                external: false,
                behavior: BoundsBehavior.REFLECT
            },
            
            
            
        ],

        start: {
            position: { x: 200, y: 900 },
            speed: { x: 0 , y: 1000 }
        },

        orbs: [
            { x: 400, y: 400, radius: 80 },
            { x: 1400, y: 400, radius: 80 },
            { x: 400, y: 1400, radius: 80 },
            { x: 1400, y: 1400, radius: 80 },
            
            

        ],

        checkpoint_position: [400, 900],
        checkpoint_radius: 100,
        starTime: 4.7,
    }, 

    {
        bounds: [
            {
                x: 1500,
                y: 1000,
                width: 2400,
                height: 1400,
                edge_radius: 300,
                external: true,
                behavior: BoundsBehavior.REFLECT
            },
            {
                x: 1500,
                y: 600,
                width: 800,
                height: 0,
                edge_radius: 50,
                angle: to_radians(-50),
                external: false,
                behavior: BoundsBehavior.CAPTURE
            },
            {
                x: 1100,
                y: 800,
                width: 0,
                height: 500,
                edge_radius: 50,
                angle: 0.0,
                external: false,
                behavior: BoundsBehavior.REFLECT
            },

            
            
            
            
            
        ],

        start: {
            position: { x: 200, y: 1700 },
            speed: { x: 800 , y: 0 }
        },

        orbs: [
            { x: 800, y: 1400, radius: 80 },
            { x: 600, y: 400, radius: 80 },
            { x: 2000, y: 1400, radius: 80}
            
            
            

        ],

        checkpoint_position: [1700, 400],
        checkpoint_radius: 100,
        starTime: 5.5,
    },

];

function to_radians(angle) {
    return -angle * (Math.PI / 180);
}