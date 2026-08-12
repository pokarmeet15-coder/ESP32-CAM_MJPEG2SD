/**
 * GAME PLAY & LOOP ARCHITECTURE
 * Initiates the Engine and updates Input & Player Movement physics in decoupled steps.
 */

class Game {
    constructor() {
        this.engine = new GameEngine('canvas-container');
        this.input = new InputHandler(
            this.engine.container,
            document.getElementById('blocker'),
            document.getElementById('p-lock')
        );

        // Player physics states
        this.PLAYER_HEIGHT = 1.6;
        this.MOVEMENT_SPEED = 30.0;
        this.FRICTION = 10.0;

        this.position = new THREE.Vector3(0, this.PLAYER_HEIGHT, 0);
        this.velocity = new THREE.Vector3();
        this.direction = new THREE.Vector3();

        this.engine.camera.position.copy(this.position);

        // Performance tracking
        this.lastTime = performance.now();
        this.frameCount = 0;
        this.fpsTimer = 0;

        // DOM Elements
        this.hudFps = document.getElementById('fps-val');
        this.hudX = document.getElementById('pos-x');
        this.hudY = document.getElementById('pos-y');
        this.hudZ = document.getElementById('pos-z');
        this.hudVel = document.getElementById('vel-z');

        this.animate();
    }

    updatePhysics(delta) {
        // Horizontal friction dampening
        this.velocity.x -= this.velocity.x * this.FRICTION * delta;
        this.velocity.z -= this.velocity.z * this.FRICTION * delta;

        // Polling WASD values
        this.direction.z = Number(this.input.keys.KeyW) - Number(this.input.keys.KeyS);
        this.direction.x = Number(this.input.keys.KeyD) - Number(this.input.keys.KeyA);
        this.direction.normalize();

        // Directional walking vectors relative to camera look angle
        if (this.input.keys.KeyW || this.input.keys.KeyS) {
            const forward = new THREE.Vector3(0, 0, -1).applyQuaternion(this.engine.camera.quaternion);
            forward.y = 0;
            forward.normalize();
            this.velocity.addScaledVector(forward, this.direction.z * this.MOVEMENT_SPEED * delta);
        }

        if (this.input.keys.KeyA || this.input.keys.KeyD) {
            const right = new THREE.Vector3(1, 0, 0).applyQuaternion(this.engine.camera.quaternion);
            right.y = 0;
            right.normalize();
            this.velocity.addScaledVector(right, this.direction.x * this.MOVEMENT_SPEED * delta);
        }

        // Apply velocities to camera instance
        this.engine.camera.position.addScaledVector(this.velocity, delta);

        // Clamping floor boundary level
        if (this.engine.camera.position.y < this.PLAYER_HEIGHT) {
            this.velocity.y = 0;
            this.engine.camera.position.y = this.PLAYER_HEIGHT;
        }

        // Update HUD elements
        this.hudX.innerText = this.engine.camera.position.x.toFixed(2);
        this.hudY.innerText = this.engine.camera.position.y.toFixed(2);
        this.hudZ.innerText = this.engine.camera.position.z.toFixed(2);
        this.hudVel.innerText = this.velocity.length().toFixed(2);
    }

    animate() {
        requestAnimationFrame(() => this.animate());

        const time = performance.now();
        let delta = (time - this.lastTime) / 1000;
        this.lastTime = time;

        // Clip maximum lag frames
        if (delta > 0.1) delta = 0.1;

        // FPS calculation
        this.frameCount++;
        this.fpsTimer += delta;
        if (this.fpsTimer >= 1.0) {
            if (this.hudFps) this.hudFps.innerText = this.frameCount;
            this.frameCount = 0;
            this.fpsTimer = 0;
        }

        // Run sequential logic only if pointer lock is active
        if (this.input.isLocked) {
            this.input.applyRotation(this.engine.camera);
            this.updatePhysics(delta);
        }

        // Render Frame
        this.engine.render();
    }
}

// Start Game Instance
window.addEventListener('load', () => {
    new Game();
});
