# Web-Based 3D GTA Exploration Game Setup Guide (Three.js)

Yeh guide aapko aapki local environment mein ek highly-optimized, 60 FPS complete web-based 3D exploration starter template run karne ka step-by-step tareeqa batayegi.

Is setup mein Three.js engine ka direct CDN link integrated hai, jisse dynamic setup and package downloads ki bilkul zaroorat nahi padti.

---

## 1. Project Folder Layout
Aapko files ko is layout mein organize karna hai:
```text
extras/Web3DGame/
└── index.html             # Full-screen single-file Three.js gameplay code
└── Web3DGame_Setup.md     # Current comprehensive development setup guide
```

---

## 2. Running the Server
Kyunki pointer lock mechanics aur modules cross-origin blocks face kar sakte hain, is game ko directly `.html` open karne ke bajaye ek simple development server ke through run karna behad zaroori hai.

Apne favorite system platform par ye commands run karein:

### Option A: Python 3 (Installed by default on most systems)
Terminal/Command Prompt open karein, game folder mein direct cd karein, aur ye command run karein:
```bash
cd extras/Web3DGame/
python -m http.server 8000
```
Phir web browser mein kholien: **`http://localhost:8000`**

### Option B: Node.js / npm
Agar aap Node.js runtime environment use kar rahe hain:
```bash
cd extras/Web3DGame/
npx http-server -p 8000
```
Phir visit karein: **`http://localhost:8000`**

---

## 3. High Performance Core Architecture
Is game framework mein multiple advanced features dynamic development support ke sath predefined hain:

- **60 FPS Game Loop:** `requestAnimationFrame` and `THREE.Clock` delta-time calculations apply kiye gaye hain taaki speed computer speed ke relative stable rahe.
- **Euler PointerLock:** Camera pitch/yaw rotations quaternion matrices mein update hoti hain taaki zero gimbal lock structure achieve ho sake.
- **Smooth Friction Physics:** Instant movement stop hone ke bajaye velocity inertia deceleration apply hota hai for a high-quality console feels.
- **Atmospheric Lighting:** Ambient + Directional shadow-casters ka combo visually clear 3D space dynamic depth visual reference create karta hai.
- **Debug Diagnostic HUD:** Active keystates, real-time FPS counter, coordinates, aur exact current velocity speed tracking visually visible hain.
