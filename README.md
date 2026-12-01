# Shift_Game_Jam

Next time I swear ill just use a game engine

## Major Classes

### Engine
- `Game` coordinates the game loop, player, levels, input, and state changes.
- `GameStateManager` tracks the current and previous game states.
- `Physics` updates player movement and gameplay interactions.
- `OrbSpatialGrid` finds nearby orbs efficiently.
- `RippleManager` creates and updates ripple effects.
- `SettingsManager` loads, validates, and saves player settings.
- `SettingsInputManager` handles interaction with the settings interface.
- `PerformanceDiagnostics` collects optional frame and execution-time metrics.

### Rendering
- `Renderer` draws the game, menus, and interface using WebGL.
- `Camera` handles the view, projection, and zoom.
- `ShaderManager` registers shaders and manages their programs, uniforms, and framebuffers.
- `Shader` holds a shader program's geometry and draw configuration.
- `RenderPerformanceManager` measures rendering CPU and GPU performance.

### Levels and Bounds
- `LevelManager` creates levels and tracks unlocked and completed levels.
- `BoundsObject` stores a level boundary's geometry and traversal settings.
- `RoundedBox` provides rounded-rectangle geometry, distance, and perimeter calculations.
- `BoundSpatialGrid` indexes boundaries to find nearby objects.
- `BoundCollisionManager` detects and resolves player-boundary collisions.
- `BoundTraversal` manages movement along and release from boundaries.

### Other Systems
- `AudioManager` loads and plays music and sound effects.
- `GameplayButtons` manages the on-screen gameplay controls.
- `SaveManager` loads, saves, imports, and exports game progress.
