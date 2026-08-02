// App Entry Point and Animation Game Loop coordinator
// Sets up Three.js WebGL renderer, ambient lighting, clock,
// and triggers state machine swaps between driving/walking modes.

class App {
    constructor() {
        // Setup Three.js scene elements
        this.scene = new THREE.Scene();
        this.scene.background = new THREE.Color(0xa0c0e0); // Beautiful sky blue
        this.scene.fog = new THREE.FogExp2(0xa0c0e0, 0.003); // City atmospheric haze

        this.camera = new THREE.PerspectiveCamera(70, window.innerWidth / window.innerHeight, 0.1, 1000);
        this.renderer = new THREE.WebGLRenderer({ antialias: true });
        this.renderer.setSize(window.innerWidth, window.innerHeight);
        this.renderer.shadowMap.enabled = true;
        this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;

        document.getElementById('game-container').appendChild(this.renderer.domElement);

        this.clock = new THREE.Clock();
        this.inVehicle = false; // Player start mode (on foot)

        this.initLights();

        // Instantiate modular sub-systems in correct order
        this.worldManager = new WorldManager(this.scene);
        this.player = new Player(this.scene, this.camera, this.worldManager);
        this.vehicle = new Vehicle(this.scene, this.camera, this.worldManager, new THREE.Vector3(10, 0, 40));
        this.combatSystem = new CombatSystem(this.scene, this.camera, this.player, this.worldManager);
        this.missionManager = new MissionManager(this.scene, this.worldManager, this.player, this.vehicle, this.combatSystem);
        this.hud = new HUDManager(this.player, this.vehicle, this.missionManager, this.combatSystem);

        this.initEvents();

        // Start animation frame sequence
        this.animate();
    }

    initLights() {
        // Natural ambient sky light
        const ambientLight = new THREE.AmbientLight(0xffffff, 0.55);
        this.scene.add(ambientLight);

        // Directional sun light for casting shadows on roads
        const sunLight = new THREE.DirectionalLight(0xfffaed, 0.85);
        sunLight.position.set(100, 180, 50);
        sunLight.castShadow = true;

        // Tweak shadows for optimal hardware performance
        sunLight.shadow.mapSize.width = 1024;
        sunLight.shadow.mapSize.height = 1024;
        sunLight.shadow.camera.near = 0.5;
        sunLight.shadow.camera.far = 400;
        const size = 200;
        sunLight.shadow.camera.left = -size;
        sunLight.shadow.camera.right = size;
        sunLight.shadow.camera.top = size;
        sunLight.shadow.camera.bottom = -size;

        this.scene.add(sunLight);
    }

    initEvents() {
        // Resize layout handler
        window.addEventListener('resize', () => {
            this.camera.aspect = window.innerWidth / window.innerHeight;
            this.camera.updateProjectionMatrix();
            this.renderer.setSize(window.innerWidth, window.innerHeight);
        });

        // E key to toggle enter/exit vehicle states
        window.addEventListener('keydown', (e) => {
            if (e.code === 'KeyE') {
                this.toggleVehicleState();
            }
        });

        // Start Game Overlay Click listener
        document.getElementById('start-btn').addEventListener('click', () => {
            document.getElementById('instructions-overlay').classList.add('hidden');
            // Force focus lock
            document.getElementById('game-container').requestPointerLock();

            // Trigger audio context startup
            if (this.combatSystem && this.combatSystem.audioCtx) {
                this.combatSystem.audioCtx.resume();
            }
        });
    }

    toggleVehicleState() {
        const playerPos = this.player.position;
        const vehiclePos = this.vehicle.position;

        if (!this.inVehicle) {
            // Attempt to enter vehicle. Check proximity
            const dist = playerPos.distanceTo(vehiclePos);
            if (dist < 4.5) {
                this.inVehicle = true;
                // Switch camera immediately to vehicle track mode
                this.vehicle.angle = this.player.cameraYaw; // orient car camera with look heading
                this.vehicle.velocity = 0;

                // Keep player and vehicle bound together
                this.player.mesh.visible = false;
            }
        } else {
            // Attempt to exit vehicle. Spawn player next to driver side door
            this.inVehicle = false;

            // Calculate lateral offset relative to car orientation (to spawn on left side)
            const exitAngle = this.vehicle.angle;
            const exitOffset = new THREE.Vector3(
                -2.0 * Math.cos(exitAngle),
                0,
                2.0 * Math.sin(exitAngle)
            );

            this.player.position.copy(this.vehicle.position).add(exitOffset);
            this.player.position.y = 0; // place on floor
            this.player.velocity.set(0, 0, 0);
            this.player.cameraYaw = this.vehicle.angle; // align look yaw
            this.player.mesh.position.copy(this.player.position);
            this.player.updateBoundingBox();
        }
    }

    animate() {
        requestAnimationFrame(() => this.animate());

        const deltaTime = Math.min(this.clock.getDelta(), 0.1); // cap max frame delta to avoid collision slips

        // 1. Process active physics updates depending on game mode
        if (this.inVehicle) {
            // Drive active sports car mechanics
            this.vehicle.update(deltaTime, this.player.keys);

            // Bind player coordinates inside car center
            this.player.position.copy(this.vehicle.position);
            this.player.update(deltaTime, true);

            // Handle Context Prompt text
            this.hud.showPrompt("Press <span class='key'>E</span> to Exit Sports Car");
        } else {
            // Walk active player humanoid mechanics
            this.player.update(deltaTime, false);

            // Trigger combat systems only if holding Right Click to aim
            const isWeaponAiming = this.combatSystem.isAiming;
            this.player.updateCamera(deltaTime, isWeaponAiming);
            this.combatSystem.update(deltaTime);

            // Display enter car prompt if nearby
            const dist = playerPosToVehiclePos(this.player.position, this.vehicle.position);
            if (dist < 4.5) {
                this.hud.showPrompt("Press <span class='key'>E</span> to Enter Sports Car");
            } else {
                this.hud.hidePrompt();
            }
        }

        // 2. Process active mission and waypoints monitoring
        this.missionManager.update(deltaTime, this.inVehicle);

        // 3. Coordinate dynamic stats and render minimap HUD
        this.hud.update(deltaTime, this.inVehicle);

        // 4. Render the WebGL view
        this.renderer.render(this.scene, this.camera);
    }
}

// Helper proximity calculator
function playerPosToVehiclePos(pPos, vPos) {
    return pPos.distanceTo(vPos);
}

// Bootstrap application on window load
window.addEventListener('load', () => {
    new App();
});
