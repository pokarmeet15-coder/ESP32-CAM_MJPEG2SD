# Three.js 3D GTA-Inspired Game Starter Setup & Development Guide

This guide is designed to help you quickly initialize, configure, and develop a high-performance web-based 3D exploration and movement game using **Three.js**. It assumes you have intermediate JavaScript familiarity but may be new to 3D graphics concepts.

---

## 1. Project Initialization

A clean, modern web project does not require heavy build tools, bundling, or complex dev environments. We utilize a **standalone single-page module setup** which executes natively in any modern browser using native ES6 imports.

### Recommended Folder Layout
As your project grows, we recommend organizing assets and source files like this:
```text
threejs-gta-starter/
├── index.html        # Main entrypoint & self-contained template
├── README.md         # This setup and development guide
├── assets/           # Textures, 3D models (glTF/GLB), sounds
│   ├── models/
│   ├── textures/
│   └── audio/
└── src/              # Optional: For split module architecture
    ├── engine.js     # Three.js setup and window handling
    ├── input.js      # Key/Mouse event tracking
    └── loop.js       # Game loop and updates manager
```

### Running Your Project Local Web Server
Due to browser Security Policies (specifically CORS - Cross-Origin Resource Sharing), loading 3D models, textures, or ES modules directly via `file://` (double-clicking the `.html` file) will fail. You must run a local development server.

Choose **one** of the following options to start your dev server from the `threejs-gta-starter/` directory:

* **Option A: Node.js (npx)**
  ```bash
  npx http-server -p 8000
  ```
  Then open: `http://localhost:8000`

* **Option B: Python 3**
  ```bash
  python3 -m http.server 8000
  ```
  Then open: `http://localhost:8000`

* **Option C: VS Code extension**
  Install the **Live Server** extension, open the directory in VS Code, and click **"Go Live"** in the status bar.

---

## 2. Core 3D Graphics Engine Configuration

Three.js handles WebGL drawing for us, but we must construct the core virtual components. Here are the key 3D concepts used in the setup:

### A. The Scene (The Container)
The `THREE.Scene` is a virtual 3D container where all cameras, lights, meshes (3D objects), and particle systems live.
- **Good Practice:** Set a background color (e.g., sky blue) using `scene.background = new THREE.Color(0x7ec0ee)` to avoid a jarring empty black void.

### B. The Camera (The Perspective)
We use a `THREE.PerspectiveCamera`, which mimics the human eye (closer objects look larger, far objects look smaller).
- **Parameters:**
  - `FOV` (Field of View): Angle of vertical visibility. `75` degrees is ideal for responsive first-person or third-person action games.
  - `Aspect Ratio`: Screen width divided by height. Always update this on window resize to prevent stretching.
  - `Near/Far Clip Planes`: The rendering range limits. We set `near = 0.1` and `far = 1000` units. Any objects closer than `0.1` or further than `1000` are clipped (not rendered) to save processing power.

### C. Default Lighting
Without light, 3D materials will render completely black (unless they are self-illuminating).
- **Ambient Light (`THREE.AmbientLight`):** Casts a soft, non-directional light uniformly across the scene. This prevents pitch-black shadows.
- **Directional Light (`THREE.DirectionalLight`):** Mimics sunlight coming from an infinitely far source. It shines in a specific direction and helps highlight the depth and curves of 3D objects.
- **Positioning:** Position the directional light above and slightly to the side (`x: 10, y: 20, z: 10`) to cast natural illumination.

### D. The WebGL Renderer (The Painter)
The `THREE.WebGLRenderer` compiles your scene and camera settings into 2D pixels on an HTML `<canvas>`.
- **Anti-aliasing (`antialias: true`):** Smooths out jagged pixel borders along the edges of 3D models.
- **Pixel Ratio:** Set `renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))`. This ensures sharp renders on high-DPI (Retina) screens while capping it at 2 to avoid rendering bottlenecks.
- **Shadows:** Enabling shadow maps requires heavy calculations. It is disabled by default in our basic configuration for maximum frame rate.

---

## 3. High-Performance Game Loop Architecture

A modern game requires an active loop that renders frames smoothly. To target a stable 60 FPS on mid-range hardware:

1. **Use `requestAnimationFrame`:** This native browser API schedules the loop to run before the next screen repaint, syncing perfectly with the display's refresh rate (60Hz, 120Hz, etc.). It automatically pauses or slows down when the browser tab is inactive, saving battery power.
2. **Delta Time Calculations (`Clock`):** Monitors are not guaranteed to have consistent frame rates. If you update object positions by a fixed amount per frame, objects will move faster on a 140Hz screen and slower on a 30Hz screen.
   - **The Solution:** Use `THREE.Clock` to measure the **elapsed time delta** (in seconds) since the last frame. Multiply movement velocity by this `deltaTime` to ensure constant, uniform speed regardless of the device's framerate.
3. **Loop Update Order:** Inside the tick function, operations must be strictly structured:
   ```text
   Tick Loop -> Read Input -> Update Physics & Movement -> Position Camera -> Render Scene
   ```

---

## 4. First-Person Input & Movement Architecture

To build an engaging GTA-style exploration system, the user needs fluid controls.

### Keyboard Tracking
We listen to standard `keydown` and `keyup` event listeners. Instead of executing movement immediately inside the key event (which causes stuttering due to OS repeat delays), we track key states in a simple dictionary:
```javascript
const keys = { KeyW: false, KeyA: false, KeyS: false, KeyD: false };
```

### Velocity-Based Movement
Instant movement snapping looks artificial. We simulate momentum by maintaining velocity:
1. **Acceleration:** If a key is pressed, we add a force to the velocity vector.
2. **Deceleration (Friction):** If no keys are pressed (or continuously), we multiply velocity by a friction coefficient (e.g., `0.9` or `1 - (friction * dt)`) to smoothly slow the player to a halt.

### Custom Pointer Lock & Mouse Look-Around (Pitch/Yaw)
To look around in first-person, we request the **Pointer Lock API** on the browser, which hides the cursor and locks it to the game canvas. We then capture `mousemove` deltas (`event.movementX` and `event.movementY`).

* **Yaw (Horizontal rotation):** Rotates the player (or camera) around the **Y-axis** (left/right).
* **Pitch (Vertical rotation):** Rotates the camera around the **X-axis** (up/down).
* **Preventing Gimbal Lock:** If the camera rotates too far up or down, it can flip upside down, causing disorienting rotational snapping. We prevent this by clamping the Pitch angle between `-85` and `+85` degrees (approx. `-1.48` to `+1.48` radians).

---

## 5. Instant Starter Template Running

The file `index.html` in this folder is a ready-to-run template. Simply serve the folder using your dev server and navigate to it in your web browser.

Inside the template, you will find:
- A responsive, fullscreen WebGL canvas.
- A checkerboard ground grid to provide speed and distance references.
- Visual diagnostics displaying real-time FPS and current position.
- Beautiful, highly-commented code that is ready for custom modular split-ups.
