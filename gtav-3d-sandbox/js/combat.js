// Combat and shooting engine
// Coordinates weapons, over-the-shoulder raycasts, hit particles, trails, muzzle flash,
// and custom procedural gunshot Web Audio API synth!

class CombatSystem {
    constructor(scene, camera, player, worldManager) {
        this.scene = scene;
        this.camera = camera;
        this.player = player;
        this.worldManager = worldManager;

        // Weapon states
        this.isAiming = false;
        this.ammoClip = 12;
        this.ammoReserve = 120;
        this.clipSize = 12;
        this.isReloading = false;
        this.reloadTime = 1.2; // seconds
        this.reloadTimer = 0;
        this.fireRate = 0.25; // seconds per shot
        this.fireTimer = 0;

        // Create a stylized black pistol mesh attached to player
        this.pistolMesh = this.createPistolMesh();
        this.player.mesh.add(this.pistolMesh);

        // Hide pistol initially until aiming
        this.pistolMesh.visible = false;

        // Dynamic visual effects arrays
        this.particles = [];
        this.bulletTrails = [];
        this.muzzleFlash = null;
        this.flashTimer = 0;

        // Setup audio synthesizer context
        this.audioCtx = null;

        this.initEventListeners();
    }

    createPistolMesh() {
        const gunGroup = new THREE.Group();
        // Position pistol relative to player's right hand/arm
        gunGroup.position.set(0.65, 0.95, 0.2);

        // Slide/Barrel (black box)
        const barrelGeo = new THREE.BoxGeometry(0.12, 0.12, 0.45);
        const gunMat = new THREE.MeshStandardMaterial({ color: 0x222222, roughness: 0.6 });
        const barrel = new THREE.Mesh(barrelGeo, gunMat);
        barrel.position.z = 0.1;
        barrel.castShadow = true;
        gunGroup.add(barrel);

        // Handle/Grip
        const grip = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.25, 0.12), gunMat);
        grip.position.set(0, -0.15, -0.05);
        grip.rotation.x = Math.PI / 6;
        grip.castShadow = true;
        gunGroup.add(grip);

        return gunGroup;
    }

    initEventListeners() {
        // Weapon combat mouse listeners
        window.addEventListener('mousedown', (e) => {
            // Initiate Web Audio context on first click
            this.initAudioContext();

            if (!this.player.isPointerLocked) return;

            if (e.button === 2) { // Right Click
                this.isAiming = true;
                this.pistolMesh.visible = true;
                document.getElementById('crosshair').classList.remove('hidden');
            } else if (e.button === 0) { // Left Click
                if (this.isAiming && !this.isReloading && this.fireTimer <= 0) {
                    this.shootWeapon();
                }
            }
        });

        window.addEventListener('mouseup', (e) => {
            if (e.button === 2) { // Release Right Click
                this.isAiming = false;
                this.pistolMesh.visible = false;
                document.getElementById('crosshair').classList.add('hidden');
            }
        });

        // Press 'R' to reload manually
        window.addEventListener('keydown', (e) => {
            if (e.code === 'KeyR' && !this.isReloading && this.ammoClip < this.clipSize && this.ammoReserve > 0) {
                this.reloadWeapon();
            }
        });
    }

    initAudioContext() {
        if (!this.audioCtx) {
            this.audioCtx = new (window.AudioContext || window.webkitAudioContext)();
        }
    }

    playGunshotSound() {
        if (!this.audioCtx) return;

        // Synthesize dynamic explosions with a white noise buffer
        const bufferSize = this.audioCtx.sampleRate * 0.4; // 0.4s duration
        const buffer = this.audioCtx.createBuffer(1, bufferSize, this.audioCtx.sampleRate);
        const data = buffer.getChannelData(0);

        // Populate white noise buffer
        for (let i = 0; i < bufferSize; i++) {
            data[i] = Math.random() * 2 - 1;
        }

        const noiseNode = this.audioCtx.createBufferSource();
        noiseNode.buffer = buffer;

        // Custom filter to replicate heavy explosive snap
        const filterNode = this.audioCtx.createBiquadFilter();
        filterNode.type = 'lowpass';
        filterNode.frequency.setValueAtTime(1000, this.audioCtx.currentTime);
        filterNode.frequency.exponentialRampToValueAtTime(10, this.audioCtx.currentTime + 0.35);

        // Volume Gain Envelope
        const gainNode = this.audioCtx.createGain();
        gainNode.gain.setValueAtTime(1.0, this.audioCtx.currentTime);
        gainNode.gain.exponentialRampToValueAtTime(0.001, this.audioCtx.currentTime + 0.35);

        // Node routing connections
        noiseNode.connect(filterNode);
        filterNode.connect(gainNode);
        gainNode.connect(this.audioCtx.destination);

        // High frequency transient pop trigger
        const clickOsc = this.audioCtx.createOscillator();
        const clickGain = this.audioCtx.createGain();
        clickOsc.type = 'triangle';
        clickOsc.frequency.setValueAtTime(3000, this.audioCtx.currentTime);
        clickOsc.frequency.exponentialRampToValueAtTime(150, this.audioCtx.currentTime + 0.05);

        clickGain.gain.setValueAtTime(0.6, this.audioCtx.currentTime);
        clickGain.gain.exponentialRampToValueAtTime(0.01, this.audioCtx.currentTime + 0.05);

        clickOsc.connect(clickGain);
        clickGain.connect(this.audioCtx.destination);

        // Play synth triggers
        noiseNode.start();
        clickOsc.start();
        clickOsc.stop(this.audioCtx.currentTime + 0.05);
    }

    shootWeapon() {
        if (this.ammoClip <= 0) {
            this.reloadWeapon();
            return;
        }

        // Spend bullet
        this.ammoClip--;
        this.fireTimer = this.fireRate;

        // Trigger procedural synth gunshot
        this.playGunshotSound();

        // 1. Muzzle Flash visualization
        this.createMuzzleFlash();

        // 2. Perform camera centered raycast for combat hit detection (GTA-style screen space crosshair)
        const raycaster = new THREE.Raycaster();
        // Setup ray starting from screen center (0,0)
        raycaster.setFromCamera(new THREE.Vector2(0, 0), this.camera);

        // Bullet start coordinate at actual gun nozzle
        const muzzlePos = new THREE.Vector3();
        this.pistolMesh.getWorldPosition(muzzlePos);

        // Add small forward offset along nozzle direction
        const dir = new THREE.Vector3();
        this.camera.getWorldDirection(dir);
        muzzlePos.addScaledVector(dir, 0.4);

        let targetHitPos = muzzlePos.clone().addScaledVector(dir, 100); // default far coordinate

        // Intersect against scene colliders
        const listMeshes = this.worldManager.colliders.map(c => c.mesh).filter(m => m !== undefined);
        const intersects = raycaster.intersectObjects(listMeshes);

        let hitEntity = null;

        if (intersects.length > 0) {
            const hit = intersects[0];
            targetHitPos.copy(hit.point);

            // Spawn hit impact dust sparks particles
            this.createHitSparks(hit.point, hit.face.normal);

            // Locate matching world obstacles if damageable
            hitEntity = this.worldManager.colliders.find(c => c.mesh === hit.object);
        }

        // Also check intersections against active custom targets / mission objects
        const interactiveMeshes = this.worldManager.interactiveObjects;
        const targetIntersects = raycaster.intersectObjects(interactiveMeshes);
        if (targetIntersects.length > 0) {
            // Prioritize closer target hits
            const hit = targetIntersects[0];
            if (intersects.length === 0 || hit.distance < intersects[0].distance) {
                targetHitPos.copy(hit.point);
                this.createHitSparks(hit.point, new THREE.Vector3(0,1,0), 0xffff00); // yellow sparks
                hitEntity = { type: 'drone', mesh: hit.object };
            }
        }

        // Draw visual bullet tracer trail line
        this.createTracerTrail(muzzlePos, targetHitPos);

        // Invoke custom callback triggers if hits drone / target objects
        if (hitEntity && hitEntity.type === 'drone') {
            if (this.onTargetHit) {
                this.onTargetHit(hitEntity.mesh);
            }
        }

        // If weapon clip gets empty, force auto reload
        if (this.ammoClip === 0) {
            this.reloadWeapon();
        }
    }

    reloadWeapon() {
        if (this.isReloading || this.ammoReserve <= 0) return;
        this.isReloading = true;
        this.reloadTimer = this.reloadTime;

        // Perform reload synth sound (optional, click click)
        if (this.audioCtx) {
            const reloadOsc = this.audioCtx.createOscillator();
            const gain = this.audioCtx.createGain();
            reloadOsc.frequency.setValueAtTime(600, this.audioCtx.currentTime);
            gain.gain.setValueAtTime(0.2, this.audioCtx.currentTime);
            gain.gain.exponentialRampToValueAtTime(0.01, this.audioCtx.currentTime + 0.15);
            reloadOsc.connect(gain);
            gain.connect(this.audioCtx.destination);
            reloadOsc.start();
            reloadOsc.stop(this.audioCtx.currentTime + 0.15);
        }
    }

    createMuzzleFlash() {
        // Delete older flashes
        if (this.muzzleFlash) {
            this.scene.remove(this.muzzleFlash);
        }

        const flashGeo = new THREE.SphereGeometry(0.25, 8, 8);
        const flashMat = new THREE.MeshBasicMaterial({ color: 0xffaa00, transparent: true, opacity: 0.9 });
        this.muzzleFlash = new THREE.Mesh(flashGeo, flashMat);

        const pos = new THREE.Vector3();
        this.pistolMesh.getWorldPosition(pos);

        const dir = new THREE.Vector3();
        this.camera.getWorldDirection(dir);
        pos.addScaledVector(dir, 0.45); // move beyond nozzle

        this.muzzleFlash.position.copy(pos);
        this.scene.add(this.muzzleFlash);
        this.flashTimer = 0.05; // displays for 50ms
    }

    createTracerTrail(start, end) {
        // Glowing tracer line geometry
        const points = [start, end];
        const geo = new THREE.BufferGeometry().setFromPoints(points);
        const mat = new THREE.LineBasicMaterial({ color: 0xfffae0, linewidth: 2, transparent: true, opacity: 0.8 });
        const line = new THREE.Line(geo, mat);

        this.scene.add(line);
        this.bulletTrails.push({
            mesh: line,
            timer: 0.1 // decay duration
        });
    }

    createHitSparks(position, normal, color = 0xcccccc) {
        const count = 10;
        const size = 0.12;

        const particleGeo = new THREE.BoxGeometry(size, size, size);
        const particleMat = new THREE.MeshBasicMaterial({ color: color });

        for (let i = 0; i < count; i++) {
            const spark = new THREE.Mesh(particleGeo, particleMat);
            spark.position.copy(position);
            this.scene.add(spark);

            // Push randomized spark speed velocity along impact normal
            const speed = 2 + Math.random() * 5;
            const velocity = normal.clone().add(new THREE.Vector3(
                (Math.random() - 0.5) * 1.5,
                (Math.random() - 0.5) * 1.5,
                (Math.random() - 0.5) * 1.5
            )).normalize().multiplyScalar(speed * 0.15);

            this.particles.push({
                mesh: spark,
                velocity: velocity,
                gravity: -0.5,
                timer: 0.3 + Math.random() * 0.3
            });
        }
    }

    update(deltaTime) {
        // Decrease weapon timers
        if (this.fireTimer > 0) {
            this.fireTimer -= deltaTime;
        }

        // Process active weapon reloading
        if (this.isReloading) {
            this.reloadTimer -= deltaTime;
            if (this.reloadTimer <= 0) {
                const reloadAmount = Math.min(this.clipSize - this.ammoClip, this.ammoReserve);
                this.ammoClip += reloadAmount;
                this.ammoReserve -= reloadAmount;
                this.isReloading = false;
            }
        }

        // Fade muzzle flash
        if (this.muzzleFlash) {
            this.flashTimer -= deltaTime;
            if (this.flashTimer <= 0) {
                this.scene.remove(this.muzzleFlash);
                this.muzzleFlash = null;
            }
        }

        // Animate & update particles physics
        for (let i = this.particles.length - 1; i >= 0; i--) {
            const p = this.particles[i];
            p.timer -= deltaTime;
            if (p.timer <= 0) {
                this.scene.remove(p.mesh);
                this.particles.splice(i, 1);
            } else {
                p.velocity.y += p.gravity * deltaTime;
                p.mesh.position.add(p.velocity);
                p.mesh.scale.multiplyScalar(0.95); // shrink sparks
            }
        }

        // Fade bullet tracers
        for (let i = this.bulletTrails.length - 1; i >= 0; i--) {
            const trail = this.bulletTrails[i];
            trail.timer -= deltaTime;
            if (trail.timer <= 0) {
                this.scene.remove(trail.mesh);
                this.bulletTrails.splice(i, 1);
            } else {
                trail.mesh.material.opacity = (trail.timer / 0.1) * 0.8;
            }
        }
    }
}
