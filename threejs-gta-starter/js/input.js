/**
 * INPUT & CONTROLS MANAGER
 * Handles Pointer Lock API and keyboard WASD state polling.
 */

class InputHandler {
    constructor(canvasContainer, blockerElement, hudStatusElement) {
        this.container = canvasContainer;
        this.blocker = blockerElement;
        this.hudStatus = hudStatusElement;

        // Configuration
        this.mouseSensitivity = 0.002;

        // Yaw / pitch look variables
        this.yaw = 0;
        this.pitch = 0;

        // Keyboard State Map
        this.keys = {
            KeyW: false,
            KeyA: false,
            KeyS: false,
            KeyD: false
        };

        this.isLocked = false;
        this.init();
    }

    init() {
        // Request pointer lock on click
        this.blocker.addEventListener('click', () => {
            this.container.requestPointerLock();
        });

        // Track Pointer Lock state changes
        document.addEventListener('pointerlockchange', () => {
            if (document.pointerLockElement === this.container) {
                this.blocker.style.display = 'none';
                this.isLocked = true;
                if (this.hudStatus) {
                    this.hudStatus.innerText = "Active";
                    this.hudStatus.style.color = "#10b981";
                }
            } else {
                this.blocker.style.display = 'flex';
                this.isLocked = false;
                if (this.hudStatus) {
                    this.hudStatus.innerText = "Paused";
                    this.hudStatus.style.color = "#ef4444";
                }
            }
        });

        // Mouse look around event handling
        document.addEventListener('mousemove', (event) => {
            if (!this.isLocked) return;

            this.yaw -= event.movementX * this.mouseSensitivity;
            this.pitch -= event.movementY * this.mouseSensitivity;

            // Clamp vertical rotation (pitch) between -85 and +85 degrees
            this.pitch = Math.max(-Math.PI / 2.1, Math.min(Math.PI / 2.1, this.pitch));
        });

        // Keyboard tracking
        window.addEventListener('keydown', (event) => {
            if (event.code in this.keys) {
                this.keys[event.code] = true;
            }
        });

        window.addEventListener('keyup', (event) => {
            if (event.code in this.keys) {
                this.keys[event.code] = false;
            }
        });
    }

    // Apply pitch and yaw rotations directly to camera instance
    applyRotation(camera) {
        camera.rotation.set(0, 0, 0);
        camera.rotation.y = this.yaw;
        camera.rotation.x = this.pitch;
    }
}
