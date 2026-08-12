/**
 * THREEJS ENGINE CONFIGURATION
 * Responsible for Scene, Camera, Lighting, Renderer and Viewport Resizing.
 */

class GameEngine {
    constructor(containerId) {
        this.container = document.getElementById(containerId);
        this.scene = null;
        this.camera = null;
        this.renderer = null;
        this.clock = null;

        this.init();
    }

    init() {
        // 1. Clock
        this.clock = new THREE.Clock();

        // 2. Scene setup with background matching Slate theme and subtle Fog
        this.scene = new THREE.Scene();
        this.scene.background = new THREE.Color(0x0c111d);
        this.scene.fog = new THREE.FogExp2(0x0c111d, 0.015);

        // 3. Camera (FOV: 75 degrees, near: 0.1, far: 1000)
        const width = this.container.clientWidth;
        const height = this.container.clientHeight;
        this.camera = new THREE.PerspectiveCamera(75, width / height, 0.1, 1000);

        // 4. Optimized WebGL Renderer
        this.renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: "high-performance" });
        this.renderer.setSize(width, height);
        this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
        this.container.appendChild(this.renderer.domElement);

        // 5. Default Lighting Configuration
        const ambientLight = new THREE.AmbientLight(0xffffff, 0.4);
        this.scene.add(ambientLight);

        const directionalLight = new THREE.DirectionalLight(0xffffff, 0.8);
        directionalLight.position.set(10, 20, 15);
        this.scene.add(directionalLight);

        // 6. Build Simple Environment (Ground Plane + Helper Grid + Obstacles)
        this.buildEnvironment();

        // 7. Watch for window resizes
        window.addEventListener('resize', () => this.onWindowResize(), false);
        console.log("Three.js Engine fully initialized.");
    }

    buildEnvironment() {
        // Flat Ground
        const groundGeo = new THREE.PlaneGeometry(200, 200);
        const groundMat = new THREE.MeshStandardMaterial({ color: 0x1f2937, roughness: 0.8, metalness: 0.1 });
        const ground = new THREE.Mesh(groundGeo, groundMat);
        ground.rotation.x = -Math.PI / 2;
        this.scene.add(ground);

        // Grid helper overlay to clearly see velocity translation
        const gridHelper = new THREE.GridHelper(200, 100, 0x3b82f6, 0x374151);
        gridHelper.position.y = 0.01; // Tiny offset to avoid Z-fighting
        this.scene.add(gridHelper);

        // Obstacles (Colored Boxes) scattered
        const boxGeo = new THREE.BoxGeometry(2, 2, 2);
        const colors = [0xef4444, 0x10b981, 0x3b82f6, 0xf59e0b, 0x8b5cf6];

        for (let i = 0; i < 40; i++) {
            const material = new THREE.MeshStandardMaterial({
                color: colors[Math.floor(Math.random() * colors.length)],
                roughness: 0.5,
                metalness: 0.1
            });
            const box = new THREE.Mesh(boxGeo, material);
            const radius = 15 + Math.random() * 50;
            const theta = Math.random() * Math.PI * 2;
            box.position.x = Math.cos(theta) * radius;
            box.position.z = Math.sin(theta) * radius;
            box.position.y = 1.0;
            this.scene.add(box);
        }
    }

    onWindowResize() {
        const width = this.container.clientWidth;
        const height = this.container.clientHeight;

        this.camera.aspect = width / height;
        this.camera.updateProjectionMatrix();

        this.renderer.setSize(width, height);
    }

    render() {
        this.renderer.render(this.scene, this.camera);
    }
}
