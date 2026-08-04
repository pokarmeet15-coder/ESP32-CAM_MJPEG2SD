# 3D GTA-Inspired Sandbox Starter Setup Guide

A production-ready, zero-configuration 3D web-based game starter template built with **Three.js** and modern vanilla JavaScript (ES Modules).

This project sets up a stable 3D camera system, first-person exploration, gravity-based mechanics, and keyboard/mouse controls using web standards. No Node.js bundling, complex toolchains, or heavy external downloads are required.

---

## 1. Project Folder Hierarchy

Maintain the following basic layout inside your project directory to scale your 3D game codebase cleanly:

```text
threejs-gta-starter/
│
├── index.html          # Main HTML entry-point (Starter Template with engine & UI)
└── README.md           # This comprehensive development setup guide
```

For larger production-ready modular architectures, you can eventually reorganize into:

```text
threejs-gta-starter/
│
├── index.html          # Entry-point HTML loading main module
├── assets/             # 3D models (glTF/GLB), textures, and audio files
│   ├── models/
│   ├── textures/
│   └── audio/
│
└── js/                 # Modular modular engine script files
    ├── main.js         # Entry module coordinating managers
    ├── Engine.js       # Core Scene, Camera, Renderer, & Lighting configurations
    ├── Input.js        # Keyboard listeners and Pointer Lock handling
    ├── Physics.js      # Player movement kinematics and collision logic
    └── World.js        # Level generation, static meshes, and obstacle generation
```

---

## 2. Quick-Start Setup

To load external ES modules and assets correctly, browsers require the files to be served via a local web server (instead of double-clicking `index.html` to open it as a local file, which triggers CORS security blocks).

### Run with Python 3 (Installed by default on macOS/Linux)
1. Open your terminal or command prompt.
2. Navigate into the folder containing your project:
   ```bash
   cd path/to/threejs-gta-starter
   ```
3. Run the built-in HTTP server module:
   ```bash
   python -m http.server 8000
   ```
4. Open your browser and navigate to **[http://localhost:8000](http://localhost:8000)**.

### Run with Node.js / npm
If you have Node.js installed, you can start a dev server instantly without installing global dependencies:
```bash
npx http-server -p 8000
# OR
npx serve
```
Open the output local address printed in the terminal.

---

## 3. Core 3D Concepts Explained (For Beginners)

If you are new to 3D computer graphics, here is how the core systems work together behind the scenes:

### A. The 3D Coordinate System
* **X-Axis:** Horizontal side-to-side coordinate. Moving Left decreases X; moving Right increases X.
* **Y-Axis:** Vertical elevation coordinate. Ground level is at $Y = 0$. Moving Up increases Y; gravity decreases Y.
* **Z-Axis:** Depth coordinate. Moving forward/backward translates along the Z plane.

### B. Scene, Camera, Renderer, and Lighting
* **Scene (virtual space):** Think of this as an empty 3D stage. Every light, mesh, camera, and particle system must be explicitly added to this stage (`scene.add(object)`) to exist in the world.
* **Camera (the eyes):** A viewpoint that defines how the stage is captured. We use a **Perspective Camera** (`THREE.PerspectiveCamera`), which mimics human eyes by scaling objects smaller the further they are from the viewport.
* **Renderer (the painter):** A high-performance WebGL context that continuously draws the scene onto the HTML canvas element at up to 60+ frames per second. It performs millions of matrix math operations to convert 3D coordinates into a 2D image.
* **Lighting:** Without light, 3D materials appear flat or pitch-black.
  * **Ambient Light:** Evenly floods the entire scene with flat, soft light from every angle to ensure shadows aren't pitch black.
  * **Directional Light:** Mimics sunlight by projecting parallel rays of light from a specific direction, casting realistic shadows onto surfaces.

### C. The Game Loop & Delta Time ($\Delta t$)
Computers run at varying speeds under different hardware loads. If you write movement code like `position.z += 1` inside a render loop, a fast computer running at 144 FPS will move the player over twice as fast as a computer running at 60 FPS!

To ensure **frame-rate independent movement**, we calculate **Delta Time ($\Delta t$)** — the fractional duration of a second that elapsed between the current and previous frames (usually around $0.0166$ seconds at 60 FPS).
* **Physics Equation:** $\text{displacement} = \text{velocity} \times \Delta t$
* By multiplying all movement vectors by `deltaTime`, the player travels at the exact same physical speed (meters/units per second) regardless of frame rate.

### D. Gimbal Lock & Camera Rotations
* When rotating a camera around multiple axes, rotating one axis can align it with another, causing a loss of a rotational degree of freedom (known as **gimbal lock**).
* To prevent this in First-Person perspective:
  1. We track raw horizontal rotation (**yaw**) and vertical rotation (**pitch**) in radians using independent numbers.
  2. We clamp the vertical **pitch** to a maximum of $\approx \pm 85^\circ$ ($\pm 1.48$ radians). This prevents looking too far up or down, which flips the camera upside down.
  3. We apply these Euler angles to the camera using the `'YXZ'` order. This resolves yaw (Y) before pitch (X), keeping the camera upright and preventing gimbal lock.

### E. Velocity-Based Input & Damping
* Snapping a player's position immediately on a keystroke feels rigid and unnatural.
* To create smooth, responsive GTA-inspired movement, we use **velocity-based movement**:
  1. Pressing WASD keys applies acceleration to the player's horizontal velocity vectors (`velocity.x` and `velocity.z`).
  2. On each frame, we apply **damping/friction** to multiply the velocity by a value slightly less than 1.0 (e.g., using exponential decay `Math.exp(-friction * deltaTime)`). This causes the player to smoothly slide to a stop when keys are released instead of snapping instantly.
  3. Continuous gravity constantly subtracts from `velocity.y` until the player collides with the ground plane ($Y = 0$).

---

## 4. Key Starter Code Breakdown

### Responsive WebGL Canvas
The renderer is configured to scale with the browser window dynamically:
```javascript
function onWindowResize() {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
}
```

### Locking and Capturing the Mouse
We use the browser's native **Pointer Lock API** to capture mouse control. This lets the user look around infinitely without the mouse cursor sliding off the screen or clicking outside the window:
```javascript
blocker.addEventListener('click', () => {
    document.body.requestPointerLock();
});
```

### Delta-Time Physics Integration
```javascript
// Damping (friction) slows the player down gradually
const frictionFactor = Math.exp(-CONFIG.friction * deltaTime);
gameState.player.velocity.x *= frictionFactor;
gameState.player.velocity.z *= frictionFactor;

// Apply continuous gravity
gameState.player.velocity.y -= CONFIG.gravity * deltaTime;

// Move player based on calculated velocity and delta-time
gameState.player.position.addScaledVector(gameState.player.velocity, deltaTime);
```

---

## 5. Next Steps for Customization

Once the template is running, you can immediately expand it:
1. **Change the Ground Grid size:** Modify `groundSize` in `createEnvironment` to scale the sandbox.
2. **Increase Acceleration:** Tweak `CONFIG.playerSpeed` and `CONFIG.friction` in the `CONFIG` object to change movement physics from arcade-fast to heavy-realistic.
3. **Add 3D Models:** Replace the simple box obstacles with actual glTF/GLB models using Three.js's `GLTFLoader` module.
4. **Build Driving Mechanics:** Create a custom car chassis mesh, listen to arrow keys, and write simple steering math affecting the car's position/yaw to implement driving!
