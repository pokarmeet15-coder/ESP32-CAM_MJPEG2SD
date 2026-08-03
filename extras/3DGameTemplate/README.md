# 3D Game Quickstart Development Guide

This guide provides a comprehensive, production-ready, zero-config template and walkthrough for establishing a high-performance web-based 3D exploration and movement prototype. It leverages **Three.js** via browser-native ES Modules and a standard dev server to get you coding instantly without dealing with complex build pipelines, bundlers, or heavy node modules.

---

## 1. Project Initialization & Folder Layout

For an agile prototyping workflow, keeping folders modular but flat minimizes complexity while permitting seamless scaling as assets are introduced.

### Recommended Directory Structure

```text
my-3d-game/
│
├── index.html              # Main game HTML entry point (Starter Template)
│
├── assets/                 # Static game assets
│   ├── models/             # 3D models (GLTF/GLB formats recommended)
│   ├── textures/           # Ground, skybox, and material textures
│   └── audio/              # Sound effects and ambient soundtracks
│
├── css/
│   └── styles.css          # Core UI layout and viewport styling (overlay HUD, menus)
│
└── js/                     # Scaled-up modular architecture (optional splits)
    ├── main.js             # Game orchestrator
    ├── Engine.js           # Three.js renderer, camera, lights
    ├── Controls.js         # Input listeners and Pointer Lock control
    └── Loop.js             # requestAnimationFrame ticker & simulation steps
```

### Running the Dev Server

Browser security models restrict loading external textures and 3D modules via `file://` protocols. You **must** run a local development server. Choose any of these zero-installation commands from your project root:

* **Node.js (Recommended):**
  ```bash
  npx http-server -p 8080
  ```
* **Python 3:**
  ```bash
  python -m http.server 8080
  ```
* **Python 2:**
  ```bash
  python -m SimpleHTTPServer 8080
  ```
* **PHP:**
  ```bash
  php -S localhost:8080
  ```

Open your web browser and navigate to `http://localhost:8080`.

---

## 2. 3D Engine Configuration

### Importing Three.js
This template utilizes the modern **importmap** standard to define the mapping of imports. This lets us write clean module imports identical to an npm environment, but directly inside the browser:

```html
<script type="importmap">
  {
    "imports": {
      "three": "https://unpkg.com/three@0.160.0/build/three.module.js",
      "three/addons/": "https://unpkg.com/three@0.160.0/examples/jsm/"
    }
  }
</script>
```

### Scene, Camera, & Renderer Settings
* **Scene Background:** Set to a soft sky blue (`0x87CEEB`) or dark slate to make object boundaries highly visible.
* **Camera:** Perspective camera using standard field-of-view ($60^\circ$–$75^\circ$) with near/far clipping planes ($0.1$ to $1000$ units).
* **Renderer:** WebGLRenderer with antialiasing enabled (`antialias: true`), configured to match the hardware device pixel ratio capped at 2 to avoid rendering bottleneck on 4K/retina displays.
* **Dynamic Resize Handling:** Standardized viewport updates matching aspect ratio with a debounced listener to prevent layout breaking on window resizing.

---

## 3. Game Loop Architecture

A stable frame loop is critical for simulation consistency across different hardware profiles.

### Physics & Input Scheduling Order
In a production game loop, systems must follow a strict, linear pipeline per tick:
1. **Time Delta Calculation:** Capture elapsed seconds since the last frame.
2. **Poll Inputs:** Query keyboard states and pointer movements.
3. **Execute Physics Simulation:** Translate state inputs into physical forces, adjust velocities, apply damping/friction, and resolve collisions.
4. **Update Entities & Camera:** Interpolate position coordinates and adjust the camera matrix.
5. **Render Frame:** Pass the fully updated scene graph to the WebGL renderer.

### Throttling & Precision Delta
To prevent physics "glitches" (e.g., clipping through walls) when window focus is lost or if the framerate briefly spikes/drops, we clamp the time delta to a maximum value (e.g., `0.1s`).

---

## 4. First-Person Input Handling

A high-fidelity feel relies heavily on smooth player controls rather than instant snapping.

### Velocity-Based Movement
Instead of directly modifying position coordinates upon pressing keys, we apply **acceleration** to a velocity vector. When keys are released, we apply **friction/damping** to smoothly decelerate the player to a halt.

* **Friction Multiplier:** `1.0 - (damping * delta)` ensures deceleration scales independently of the frame rate.
* **Movement Keys:** `W` (Forward), `S` (Backward), `A` (Strafe Left), `D` (Strafe Right).

### Mouse Camera Control & Gimbal Lock Prevention
Using the raw mouse movement delta (`movementX`, `movementY`), we manipulate the camera's orientation:
1. **Yaw (Horizontal rotation):** Rotate around the global Y-axis.
2. **Pitch (Vertical rotation):** Rotate around the camera's local X-axis.
3. **Gimbal Lock Clamp:** Limit the Pitch angle between $-85^\circ$ and $+85^\circ$ ($-1.48$ and $+1.48$ radians) to prevent the camera from flipping upside down when looking directly up or down.

---

## 5. Starter Template Features

Our `index.html` starter file is a standalone, immediately runnable game. Key features include:
* **Interactive HUD Overlays:** An elegant UI exhibiting active keys, absolute coordinate metrics, instantaneous velocity vectors, and live FPS logging.
* **Pointer Lock API:** Full viewport lock on mouse click, giving the player an immersive experience.
* **Visual Reference Grid:** Ground plane texturing using a grid helper to immediately convey depth, movement scale, and spatial direction.
