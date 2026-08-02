class Game {
    constructor() {
        this.scene = null;
        this.camera = null;
        this.renderer = null;

        this.world = null;
        this.player = null;
        this.car = null;
        this.combat = null;
        this.hud = null;
        this.missionManager = null;

        this.clock = new THREE.Clock();
        this.elapsedTime = 0;
        this.isGameRunning = false;

        this.initEngine();
        this.initGameObjects();
        this.setupEventListeners();
        this.animate();
    }

    initEngine() {
        // Create Scene
        this.scene = new THREE.Scene();
        // Set beautiful city sky mist/sunset color
        this.scene.background = new THREE.Color(0xf1a9a0); // Sunset orange-rose sky tint
        this.scene.fog = new THREE.FogExp2(0xf1a9a0, 0.007);

        // Perspective Camera
        this.camera = new THREE.PerspectiveCamera(65, window.innerWidth / window.innerHeight, 0.1, 1000);

        // WebGL Shadow Renderer
        this.renderer = new THREE.WebGLRenderer({ antialias: true });
        this.renderer.setSize(window.innerWidth, window.innerHeight);
        this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
        this.renderer.shadowMap.enabled = true;
        this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;

        // Inject into canvas container
        const container = document.getElementById('game-container');
        container.insertBefore(this.renderer.domElement, container.firstChild);

        // Setup atmospheric lighting
        const ambientLight = new THREE.AmbientLight(0xffd1a4, 0.45); // Soft sunset ambient light
        this.scene.add(ambientLight);

        // Sun Directional Light with shadows
        const sun = new THREE.DirectionalLight(0xff9f43, 1.2); // Warm sun
        sun.position.set(40, 80, 50);
        sun.castShadow = true;
        // Shadow resolutions
        sun.shadow.mapSize.width = 1024;
        sun.shadow.mapSize.height = 1024;
        sun.shadow.camera.near = 0.5;
        sun.shadow.camera.far = 250;
        const d = 120;
        sun.shadow.camera.left = -d;
        sun.shadow.camera.right = d;
        sun.shadow.camera.top = d;
        sun.shadow.camera.bottom = -d;
        sun.shadow.bias = -0.0005;

        this.scene.add(sun);
    }

    initGameObjects() {
        const container = document.getElementById('game-container');

        // Create modular instances
        this.world = new GameWorld(this.scene);
        this.player = new Player(this.scene, this.camera, container);
        // Spawn car parked on the street loop (x: 15, z: 30)
        this.car = new Vehicle(this.scene, this.camera, this.player, new THREE.Vector3(15, 0.25, 30));
        this.combat = new CombatSystem(this.scene);
        this.hud = new GameHUD(this.player, this.world);
        this.missionManager = new MissionManager(this);

        // Coordinate player weapon reference for shooting recoil effect
        this.player.combatSystem = this.combat;
    }

    setupEventListeners() {
        // Window Resize
        window.addEventListener('resize', () => {
            this.camera.aspect = window.innerWidth / window.innerHeight;
            this.camera.updateProjectionMatrix();
            this.renderer.setSize(window.innerWidth, window.innerHeight);
        });

        // Click menu triggers start
        const startBtn = document.getElementById('start-btn');
        if (startBtn) {
            startBtn.addEventListener('click', () => {
                this.startGame();
            });
        }

        // Restart buttons
        const restartVBtn = document.getElementById('restart-victory-btn');
        if (restartVBtn) {
            restartVBtn.addEventListener('click', () => {
                this.restartGame();
            });
        }

        const restartGameOverBtn = document.getElementById('restart-gameover-btn');
        if (restartGameOverBtn) {
            restartGameOverBtn.addEventListener('click', () => {
                this.restartGame();
            });
        }

        // Interaction Debounce Keydowns ('E')
        window.addEventListener('keydown', (e) => {
            if (e.code === 'KeyE') {
                if (this.isGameRunning && this.player.health > 0) {
                    const feedback = this.hud.handleInteraction();
                    if (feedback) {
                        console.log(feedback);
                    }
                }
            }
        });
    }

    startGame() {
        // Audio engine initialization gesture
        if (typeof GameSound !== 'undefined') {
            GameSound.play('quest_complete');
        }

        document.getElementById('menu-screen').style.display = 'none';
        this.isGameRunning = true;
        this.clock.getDelta(); // Reset clock

        // Lock pointer
        const container = document.getElementById('game-container');
        container.requestPointerLock();
    }

    restartGame() {
        // Reset full state
        this.elapsedTime = 0;
        this.isGameRunning = true;

        // Reset overlays
        document.getElementById('victory-screen').style.display = 'none';
        document.getElementById('gameover-screen').style.display = 'none';

        // Clear targets and regenerate drones
        this.world.targets.forEach(t => this.scene.remove(t.group));
        this.world.targets = [];

        // Close warehouse gate if opened
        if (this.world.warehouseGate) {
            this.world.warehouseGate.isOpen = false;
            this.world.warehouseGate.group.position.set(-42.5, 1.5, 38);
            // Restore Gate collider
            this.world.colliders[this.world.warehouseGate.colliderIndex] = this.world.warehouseGate.box;
        }

        // Respawn player
        this.player.respawn(new THREE.Vector3(0, 1.0, 30));
        this.player.hasWeapon = false;
        this.player.rifle.visible = false;
        this.player.ammoInClip = 30;
        this.player.ammoReserve = 120;
        document.getElementById('weapon-hud').style.display = 'none';

        // Restore weapons cache
        this.world.removeInteractive('weapons_cache');
        this.world.createWeaponsCache();

        // Re-spawn Briefcase interactive if needed
        this.world.removeInteractive('data_core');
        if (this.world.dataCore) {
            this.scene.remove(this.world.dataCore);
            this.world.dataCore = null;
        }

        // Reset car coordinates
        this.car.position.set(15, 0.25, 30);
        this.car.rotation = 0;
        this.car.speed = 0;
        this.car.group.position.copy(this.car.position);
        this.car.group.rotation.set(0, 0, 0);

        // Reset mission stages
        this.missionManager.currentStage = 0;
        this.missionManager.destroyedDrones = 0;
        this.missionManager.stages[3].current = 0;
        this.missionManager.updateWaypointVisuals();

        // Focus lock
        const container = document.getElementById('game-container');
        container.requestPointerLock();
    }

    animate() {
        requestAnimationFrame(() => this.animate());

        // Get delta time
        let delta = this.clock.getDelta();
        // Cap delta to avoid giant physics steps when tabbing out
        if (delta > 0.1) delta = 0.1;

        if (this.isGameRunning && this.player.health > 0) {
            this.elapsedTime += delta;

            // Update Game Systems
            this.world.update(delta);
            this.player.update(delta, this.world, this);
            this.car.update(delta, this.world);
            this.combat.update(delta);
            this.player.updateParticles(delta);

            // Update Quest System
            this.missionManager.update(delta);

            // Update HUD UI
            this.hud.update(delta, this.missionManager, this.elapsedTime);
        }

        // Render Frame
        this.renderer.render(this.scene, this.camera);
    }
}

// Instantiate on window load
window.addEventListener('load', () => {
    window.gameInstance = new Game();
});
