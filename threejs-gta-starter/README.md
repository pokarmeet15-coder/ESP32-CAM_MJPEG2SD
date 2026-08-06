# Three.js 3D GTA-Inspired Game Starter Guide

Welcome! This guide is designed to help you build a high-performance, web-based 3D game starting from absolutely nothing. We focus on a GTA-inspired, first-person exploration framework using **Three.js** and vanilla JavaScript.

No bundlers, no complex Webpack/Vite config, and no external physics engine setup are required. You can run this directly in your browser.

---

## 1. Project Initialization

### Folder Layout & Organization
To keep development tidy, organize your files like this:
```text
threejs-gta-starter/
├── index.html        # Main entry point (the playable template)
├── README.md         # This setup guide
└── assets/           # Optional: place textures, audio, and models here
```

### Running the Project
Since Three.js uses ES6 modules to load textures or extra libraries safely, browsers require a local HTTP server (running directly via `file://` will trigger CORS errors).

Here are the simplest ways to start a local server from the root of your project:

#### Option A: Python (Pre-installed on most macOS/Linux machines)
Open your terminal inside `threejs-gta-starter/` and run:
* **Python 3:** `python -m http.server 8000`
* **Python 2:** `python -m SimpleHTTPServer 8000`

Then open [http://localhost:8000](http://localhost:8000) in your web browser.

#### Option B: Node.js (npx)
If you have Node.js installed, run:
`npx http-server -p 8000`

Then open [http://localhost:8000](http://localhost:8000) in your web browser.

---

## 2. Engine Configuration

Building a 3D game requires initializing three fundamental objects from Three.js:

1. **The Scene (`THREE.Scene`)**: The 3D container holding all objects, grids, meshes, and lights.
2. **The Camera (`THREE.PerspectiveCamera`)**: The eyes of the player. We configure a perspective camera with a Field of View (FOV) of $75^\circ$, an aspect ratio matching the browser window size, and clipping planes ($0.1$ to $1000$ units) to optimize rendering depth.
3. **The Renderer (`THREE.WebGLRenderer`)**: The engine that draws the 3D scene onto your 2D HTML `<canvas>`.

### Critical Renderer Optimizations
To ensure 60 FPS on mid-range hardware, we configure:
* **Antialiasing (`antialias: true`)**: Enabled for smoother object edges on high-DPI screens.
* **Pixel Ratio (`setPixelRatio`)**: Capped at `Math.min(window.devicePixelRatio, 2)` to prevent mobile/4K screens from lagging due to rendering unnecessary millions of pixels.
* **Shadow Map (`shadowMap.enabled = true`)**: Set to `THREE.PCFSoftShadowMap` for realistic, soft shadows.
* **Auto Resize**: Listening to window resizing events to dynamically adjust the camera's aspect ratio and update the renderer size.

### Default Lighting Configuration
To avoid a pitch-black scene, we configure:
* **Ambient Light (`THREE.AmbientLight`)**: Soft white light to gently illuminate all objects from all sides (intensity `0.4`).
* **Directional Light (`THREE.DirectionalLight`)**: Simulates the sun. Positioned highly above the ground, it casts soft shadows over the map (intensity `0.8`).

---

## 3. Game Loop Architecture

A standard game loop must process logic in a precise, deterministic order to avoid visual stuttering and input lag:

$$\text{Read Input} \longrightarrow \text{Update Game State (Physics/Movement)} \longrightarrow \text{Render Frame}$$

### Frame-rate Throttling and Delta Time (`dt`)
Different computers run at different refresh rates (60Hz, 144Hz, etc.). If we move the player by a fixed speed per frame, they will run over twice as fast on a 144Hz monitor!

To fix this:
1. We use a **`THREE.Clock`** to measure the time elapsed since the last frame (**Delta Time**, or `dt`).
2. All movement calculations are multiplied by `dt` (e.g., `position += velocity * dt`).
3. We implement a **safety cap** (e.g., maximum `dt = 0.1` seconds) so if the browser tabs out or freezes, the player doesn't instantly teleport through walls when returning.

---

## 4. Input Handling & Movement Physics

For an immersive, GTA-inspired feel, we want smooth movement and realistic, standard FPS look controls.

### Keyboard State Tracking
Using simple browser event listeners (`keydown` and `keyup`), we maintain an active state object:
```javascript
const keys = { w: false, a: false, s: false, d: false };
```
This allows us to handle simultaneous keypresses seamlessly (e.g., strafing diagonally while running forward).

### Velocity-Based Movement (Smooth Acceleration/Deceleration)
Instead of snapping the camera instantly to a speed (which looks artificial), we simulate inertia:
* **Acceleration**: When a direction key is pressed, we add speed to our velocity vector.
* **Friction/Deceleration**: When keys are released, we multiply the velocity vector by a friction coefficient (e.g., `0.9` or `0.85` every frame) to smoothly slide the player to a halt.

### Mouse Pointer Lock & Gimbal Lock Prevention
We utilize the browser's **Pointer Lock API** so that moving the mouse rotates the camera infinitely without the cursor leaving the game window.
* **Yaw (Left/Right)**: Rotates the camera around the global Y-axis.
* **Pitch (Up/Down)**: Rotates the camera around its local X-axis.
* **Gimbal Lock Prevention**: To prevent the player's camera from flipping upside down when looking straight up or down, we clamp the pitch rotation between $-85^\circ$ (looking almost straight down) and $+85^\circ$ (looking almost straight up).

---

## 5. Next Steps for Exploration & Movement

Once you have this starter running, you have a solid platform to immediately implement:
* **Collision Detection**: Cast downward raycasts (`THREE.Raycaster`) to check the player's height relative to the ground for stairs, slopes, and jumping.
* **Vehicle System**: Spawn 3D car models, decouple the camera to follow the car, and steer with physics torque and acceleration.
* **City Map Construction**: Generate procedural buildings or load `.gltf` scenes.
