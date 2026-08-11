# Three.js 3D GTA-Inspired Game Exploration Starter Template

A complete, working development setup guide and template for building 3D open-world on-foot exploration mechanics using **Three.js**—no backend, complex build configurations, or heavy dependencies required.

## Features Included
- **Scene, Camera, & Lights Configuration**: Clean, optimal initialization configurations with adaptive window resize support.
- **60 FPS Game Loop**: Built using `requestAnimationFrame` with precise calculation of delta-time (dt) to keep movement framerate-independent.
- **Pointer Lock Mouse Look**: Smooth look-around mouse tracking (Pitch/Yaw) with clamping constraints to prevent gimbal lock.
- **Momentum Physics**: WASD controls with smooth acceleration, deceleration (damping), and diagonal movement vector normalization.
- **Terminal Diagnostic HUD**: Real-time render loop performance monitoring, coordinate reporting, and keyboard input tracker.

---

## Fast-Start Setup Instructions

### Option 1: Zero-Install Standalone Hosting (Easiest)
You can launch this template directly using built-in command line features of Python or Node.js.

#### A. Running with Python 3:
```bash
# From this directory:
python3 -m http.server 8000
```

#### B. Running with Node.js `npx`:
```bash
# From this directory:
npx http-server -p 8000
```

Once running, navigate to **`http://localhost:8000`** in any web browser!

---

### Option 2: Running with Node.js Package Scripts
If you prefer managing local project environments, use the provided `package.json` setup:

1. Install local server dependencies:
   ```bash
   npm install
   ```
2. Launch the script:
   ```bash
   npm start
   ```
3. Open your browser to **`http://localhost:8000`**.

---

## Directory/File Structure Reference
```
threejs-gta-starter/
├── index.html       # Immediately runnable, self-contained single-page template
├── package.json     # Optional configuration for dev server environment
└── README.md        # This installation instructions guide
```
