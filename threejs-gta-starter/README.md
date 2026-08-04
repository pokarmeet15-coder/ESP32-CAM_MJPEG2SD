# 3D GTA-Inspired Sandbox Starter Setup Guide

A production-ready, zero-configuration 3D web-based game starter template built with **Three.js** and modern vanilla JavaScript (ES Modules).

This project sets up a stable 3D camera system, first-person exploration, gravity-based mechanics, keyboard/mouse controls, and **two driveable vehicles (Car and Bike) with distinct handling characteristics**—all utilizing web standards. No Node.js bundling, complex toolchains, or heavy external downloads are required.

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

## 4. Vehicle Physics Architecture

Our starter template implements two highly distinct vehicle handling characteristics designed to teach arcade driving physics:

### A. Ackermann-Style Steering Physics
True car steering turns wheels on a circular path where the inner front wheel turns slightly sharper than the outer front wheel (Ackermann geometry).
To simulate this in our engine efficiently:
* We track the car's orientation yaw ($\psi$) and linear forward speed ($s$).
* Steering input alters the front wheel steering angle ($\theta$). When keys are released, the wheel returns to center at `reboundSteer` speed.
* On each physics tick, we update the car's yaw ($\psi$) proportional to its speed and wheel steering angle:
  $$\Delta \psi = \theta \times s \times c \times \Delta t$$
  *(where $c$ is a scaling multiplier to match realistic turning circles).*
* The car travels in its forward heading direction defined by the yaw angle:
  $$\vec{v} = [\sin(\psi) \cdot s, \ 0, \ \cos(\psi) \cdot s]$$

### B. Car Mode (Heavy & Progressive)
* **Massive Feel:** Heavy chassis with progressive acceleration (`accel = 25.0`) and solid top speeds (`maxSpeed = 40.0`).
* **Steering Rebound:** Returns to center slowly (`reboundSteer = 6.0`) simulating hydraulic friction.
* **Handbrake Drifting:** Pressing `Space` engages rear locking brakes (`brakes = 15.0`), allowing players to drift and pivot the vehicle's rear around tight corners.
* **Animate Rotating Wheels:**
  - Front wheels pivot left/right relative to the body to reflect the physical steering angle (`carFrontLeftWheel.rotation.y = steerAngle`).
  - All four wheels spin dynamically around their local X axes proportional to the speed and wheel circumference (`wheel.rotation.x -= speed * deltaTime / radius`).

### C. Bike Mode (Agile & Snappy)
* **Hyper-Acceleration:** Lightning-fast engine power (`accel = 45.0`) and tight turning capability (`maxSteer = 0.65`).
* **Interactive Leaning / Lean Tilt:** When steering sharply, the bike frame automatically tilts/rolls horizontally on its Z-axis into the turn (`tiltAngle`) to simulate centrifugal counter-balancing:
  $$\text{rollAngle} \propto \text{speed} \times \text{steerAngle}$$
* **Steerable Fork:** Rotating handlebars and front fork align dynamically with the steering yaw (`bikeHandlebars.rotation.y = steerAngle`).

### D. Third-Person Smooth Follow Camera
To give players a sense of speed and scale, the camera transitions to an elegant third-person follow perspective when driving:
* The camera sits a fixed distance behind (`distanceOffset = 8.5`) and above (`heightOffset = 4.2`) the vehicle's coordinates.
* Rather than snapping rigidly behind the car, we smoothly interpolate (**LERP**) the camera position over time:
  $$\vec{p}_{\text{camera}} = \text{Lerp}(\vec{p}_{\text{camera}}, \ \vec{p}_{\text{target}}, \ 8 \cdot \Delta t)$$
* This adds an organic trailing elasticity when accelerating, decelerating, or drifting around corners!
* **Free-Look System:** Players can still move the mouse to orbit the camera and view their vehicle from the front or sides while driving.

---

## 5. Switch Modes Dynamically

You can switch modes at any time using the keyboard keys:
* **`[1]` or `[F]`:** Walk around on foot (First-Person Perspective).
* **`[2]` or `[C]`:** Hop into the driveable **Car**.
* **`[3]` or `[B]`:** Hop onto the driveable **Sports Bike**.

When you switch modes, the template seamlessly relocates the active character and switches HUD diagnostic details, helping you test different exploration elements instantly.

---

## 6. How to Customize Handling Coefficients

At the top of the inline `<script type="module">` inside `index.html`, you will find the global `CONFIG` object. You can adjust these numbers to quickly balance the game:

* To make the car drift more, reduce `damping` (drift correction factor).
* To make the bike wheelie or jump, you can add vertical vertical velocity on spacebar press.
* To change the camera's spring tension, adjust the `lerpCoeff` multiplier inside `updateFollowCamera()`.
