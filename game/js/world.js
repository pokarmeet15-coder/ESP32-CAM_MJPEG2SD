class GameWorld {
    constructor(scene) {
        this.scene = scene;
        this.colliders = []; // Array of THREE.Box3 objects
        this.interactiveObjects = []; // Array of interactable elements
        this.targets = []; // Array of combat target drones
        this.lights = [];

        this.init();
    }

    init() {
        // Create ground plane (asphalt)
        const groundSize = 250;
        const groundGeo = new THREE.PlaneGeometry(groundSize, groundSize);
        const groundMat = new THREE.MeshStandardMaterial({
            color: 0x1e1e24,
            roughness: 0.8,
            metalness: 0.1
        });
        const ground = new THREE.Mesh(groundGeo, groundMat);
        ground.rotation.x = -Math.PI / 2;
        ground.receiveShadow = true;
        this.scene.add(ground);

        // Grid/Road helper to look like streets
        this.createStreets(groundSize);

        // Add boundary walls to keep player inside
        this.createBoundaryWalls(groundSize);

        // Build procedural buildings
        this.buildCityBlock();

        // Add environmental decorations (trees, lights)
        this.addDecorations();

        // Create the interactive Warehouse Gate
        this.createWarehouseGate();

        // Create the Weapons Cache
        this.createWeaponsCache();
    }

    createStreets(size) {
        // Main Loop Road styling via simple meshes
        // Central block is from -60 to 60 on X and Z.
        // Let's create roads running around it.
        const roadWidth = 24;
        const sidewalkWidth = 4;
        const roadColor = 0x2c2c35;
        const sidewalkColor = 0x7f8c8d;

        const roadMaterial = new THREE.MeshStandardMaterial({ color: roadColor, roughness: 0.7 });
        const sidewalkMaterial = new THREE.MeshStandardMaterial({ color: sidewalkColor, roughness: 0.9 });

        // Sidewalk heights
        const swHeight = 0.2;

        // Sidewalk for central block
        const centerSWGeo = new THREE.BoxGeometry(110, swHeight, 110);
        const centerSW = new THREE.Mesh(centerSWGeo, sidewalkMaterial);
        centerSW.position.set(0, swHeight/2, 0);
        this.scene.add(centerSW);
        // Central sidewalk acts as a collider so players/cars don't drive over central buildings,
        // but we'll let players step up and walk on it. We only add a collider for the buildings themselves.

        // Sidewalks for outer blocks
        const outerSWPositions = [
            { x: -100, z: -100, w: 40, d: 40 },
            { x: 100, z: -100, w: 40, d: 40 },
            { x: -100, z: 100, w: 40, d: 40 },
            { x: 100, z: 100, w: 40, d: 40 },
        ];
        outerSWPositions.forEach(pos => {
            const swGeo = new THREE.BoxGeometry(pos.w, swHeight, pos.d);
            const sw = new THREE.Mesh(swGeo, sidewalkMaterial);
            sw.position.set(pos.x, swHeight/2, pos.z);
            this.scene.add(sw);
            // Add outer sidewalk colliders
            const box = new THREE.Box3().setFromObject(sw);
            this.colliders.push(box);
        });

        // Add yellow/white painted lane markings
        const markerMaterial = new THREE.MeshBasicMaterial({ color: 0xf1c40f });
        const markerGeo = new THREE.BoxGeometry(3, 0.02, 0.4);

        // Horizontal and vertical dashed yellow lines along the streets
        for (let i = -100; i <= 100; i += 15) {
            if (Math.abs(i) > 55) {
                // Outer ring roads lane markings
                // Z = -67 road
                const m1 = new THREE.Mesh(markerGeo, markerMaterial);
                m1.position.set(i, 0.02, -67);
                m1.rotation.y = Math.PI / 2;
                this.scene.add(m1);

                // Z = 67 road
                const m2 = m1.clone();
                m2.position.set(i, 0.02, 67);
                this.scene.add(m2);

                // X = -67 road
                const m3 = new THREE.Mesh(markerGeo, markerMaterial);
                m3.position.set(-67, 0.02, i);
                this.scene.add(m3);

                // X = 67 road
                const m4 = m3.clone();
                m4.position.set(67, 0.02, i);
                this.scene.add(m4);
            }
        }
    }

    createBoundaryWalls(size) {
        const wallHeight = 12;
        const wallThickness = 2;
        const halfSize = size / 2;

        const wallMat = new THREE.MeshStandardMaterial({
            color: 0x34495e,
            roughness: 0.9
        });

        // North Wall
        const wallNGeo = new THREE.BoxGeometry(size, wallHeight, wallThickness);
        const wallN = new THREE.Mesh(wallNGeo, wallMat);
        wallN.position.set(0, wallHeight/2, -halfSize);
        this.scene.add(wallN);
        this.colliders.push(new THREE.Box3().setFromObject(wallN));

        // South Wall
        const wallSGeo = new THREE.BoxGeometry(size, wallHeight, wallThickness);
        const wallS = new THREE.Mesh(wallSGeo, wallMat);
        wallS.position.set(0, wallHeight/2, halfSize);
        this.scene.add(wallS);
        this.colliders.push(new THREE.Box3().setFromObject(wallS));

        // West Wall
        const wallWGeo = new THREE.BoxGeometry(wallThickness, wallHeight, size);
        const wallW = new THREE.Mesh(wallWGeo, wallMat);
        wallW.position.set(-halfSize, wallHeight/2, 0);
        this.scene.add(wallW);
        this.colliders.push(new THREE.Box3().setFromObject(wallW));

        // East Wall
        const wallEGeo = new THREE.BoxGeometry(wallThickness, wallHeight, size);
        const wallE = new THREE.Mesh(wallEGeo, wallMat);
        wallE.position.set(halfSize, wallHeight/2, 0);
        this.scene.add(wallE);
        this.colliders.push(new THREE.Box3().setFromObject(wallE));
    }

    buildCityBlock() {
        // Generate a set of unique buildings in the city layout
        // Let's place several buildings in the central block (from -45 to 45)
        // and some in the corner blocks to form a tight, structured environment.
        const buildingsInfo = [
            // --- Central Block Buildings ---
            // Skyscraper 1
            { x: -30, z: -30, w: 25, d: 25, h: 45, color: 0x2c3e50 },
            // Block building 2
            { x: 30, z: -30, w: 20, d: 25, h: 30, color: 0x7f8c8d },
            // Corporate Plaza 3
            { x: 30, z: 30, w: 28, d: 22, h: 38, color: 0x16a085 },
            // Heist Warehouse (Target location)
            { x: -30, z: 25, w: 25, d: 30, h: 16, color: 0xd35400, isWarehouse: true },

            // --- Outer Corners Buildings ---
            // North-West Office
            { x: -100, z: -100, w: 24, d: 24, h: 25, color: 0x34495e },
            // North-East Hotel
            { x: 100, z: -100, w: 24, d: 24, h: 40, color: 0x8e44ad },
            // South-West Apartment
            { x: -100, z: 100, w: 24, d: 24, h: 28, color: 0x27ae60 },
            // South-East Safehouse compound
            { x: 100, z: 100, w: 24, d: 24, h: 15, color: 0x2980b9 }
        ];

        buildingsInfo.forEach((b, index) => {
            const bGeo = new THREE.BoxGeometry(b.w, b.h, b.d);
            const bMat = new THREE.MeshStandardMaterial({
                color: b.color,
                roughness: 0.5,
                metalness: 0.2
            });
            const mesh = new THREE.Mesh(bGeo, bMat);
            mesh.position.set(b.x, b.h / 2, b.z);
            mesh.castShadow = true;
            mesh.receiveShadow = true;
            this.scene.add(mesh);

            // Add building collision Box3
            const box = new THREE.Box3().setFromObject(mesh);
            this.colliders.push(box);

            // Procedurally add windows to make buildings look realistic!
            this.addWindowsToBuilding(b.x, b.z, b.w, b.h, b.d);
        });
    }

    addWindowsToBuilding(bx, bz, bw, bh, bd) {
        // Create simple glowing/glass rectangles representing rows of windows
        const winMat = new THREE.MeshBasicMaterial({ color: 0xf1c40f }); // Warm lit windows
        const unlitMat = new THREE.MeshStandardMaterial({ color: 0x111111, roughness: 0.2 }); // Dark glass

        const winWidth = 0.8;
        const winHeight = 1.2;
        const gapX = 2.5;
        const gapY = 3.5;

        const windowGeo = new THREE.PlaneGeometry(winWidth, winHeight);

        // Windows along East/West faces (Z-aligned walls, X faces)
        for (let y = 3; y < bh - 3; y += gapY) {
            // East side face (+X)
            for (let z = -bd/2 + 2.5; z < bd/2 - 2; z += gapX) {
                // Randomly light some windows
                const isLit = Math.random() > 0.4;
                const win = new THREE.Mesh(windowGeo, isLit ? winMat : unlitMat);
                win.position.set(bx + bw/2 + 0.05, y, bz + z);
                win.rotation.y = Math.PI / 2;
                this.scene.add(win);
            }

            // West side face (-X)
            for (let z = -bd/2 + 2.5; z < bd/2 - 2; z += gapX) {
                const isLit = Math.random() > 0.4;
                const win = new THREE.Mesh(windowGeo, isLit ? winMat : unlitMat);
                win.position.set(bx - bw/2 - 0.05, y, bz + z);
                win.rotation.y = -Math.PI / 2;
                this.scene.add(win);
            }

            // North side face (-Z)
            for (let x = -bw/2 + 2.5; x < bw/2 - 2; x += gapX) {
                const isLit = Math.random() > 0.4;
                const win = new THREE.Mesh(windowGeo, isLit ? winMat : unlitMat);
                win.position.set(bx + x, y, bz - bd/2 - 0.05);
                win.rotation.y = Math.PI;
                this.scene.add(win);
            }

            // South side face (+Z)
            for (let x = -bw/2 + 2.5; x < bw/2 - 2; x += gapX) {
                const isLit = Math.random() > 0.4;
                const win = new THREE.Mesh(windowGeo, isLit ? winMat : unlitMat);
                win.position.set(bx + x, y, bz + bd/2 + 0.05);
                this.scene.add(win);
            }
        }
    }

    addDecorations() {
        // Place Street lamps and trees along the sidewalks
        const lampPositions = [
            { x: -50, z: -50 }, { x: 0, z: -50 }, { x: 50, z: -50 },
            { x: -50, z: 50 },  { x: 0, z: 50 },  { x: 50, z: 50 },
            { x: -50, z: 0 },   { x: 50, z: 0 }
        ];

        const poleGeo = new THREE.CylinderGeometry(0.15, 0.15, 7, 8);
        const poleMat = new THREE.MeshStandardMaterial({ color: 0x34495e, metalness: 0.8 });
        const bulbGeo = new THREE.SphereGeometry(0.4, 8, 8);
        const bulbMat = new THREE.MeshBasicMaterial({ color: 0xfffdd0 }); // Warm yellowish light

        lampPositions.forEach(pos => {
            // Street lamp structure
            const group = new THREE.Group();
            group.position.set(pos.x, 3.5, pos.z);

            const pole = new THREE.Mesh(poleGeo, poleMat);
            group.add(pole);

            const bulb = new THREE.Mesh(bulbGeo, bulbMat);
            bulb.position.set(0, 3.5, 0);
            group.add(bulb);

            // Add local SpotLight
            const spot = new THREE.SpotLight(0xfffdd0, 1.5, 20, Math.PI / 4, 0.5, 1);
            spot.position.set(0, 3.5, 0);
            spot.target.position.set(0, -3.5, 0);
            group.add(spot);
            group.add(spot.target);

            this.scene.add(group);
        });

        // Add Trees
        const treePositions = [
            { x: -12, z: -48 }, { x: 12, z: -48 },
            { x: -48, z: -12 }, { x: -48, z: 12 },
            { x: 48, z: -12 },  { x: 48, z: 12 },
            { x: -12, z: 48 },  { x: 12, z: 48 }
        ];

        const trunkGeo = new THREE.CylinderGeometry(0.3, 0.5, 4, 8);
        const trunkMat = new THREE.MeshStandardMaterial({ color: 0x5c4033, roughness: 0.9 });
        const foliageGeo = new THREE.DodecahedronGeometry(2.5, 1);
        const foliageMat = new THREE.MeshStandardMaterial({ color: 0x27ae60, roughness: 0.8 });

        treePositions.forEach(pos => {
            const tree = new THREE.Group();
            tree.position.set(pos.x, 2, pos.z);

            const trunk = new THREE.Mesh(trunkGeo, trunkMat);
            trunk.castShadow = true;
            tree.add(trunk);

            const foliage = new THREE.Mesh(foliageGeo, foliageMat);
            foliage.position.set(0, 2.8, 0);
            foliage.castShadow = true;
            tree.add(foliage);

            this.scene.add(tree);

            // Bounding box for trees so players/cars don't phase through trunks
            const treeCollider = new THREE.Mesh(new THREE.BoxGeometry(1, 4, 1), new THREE.MeshBasicMaterial({ visible: false }));
            treeCollider.position.set(pos.x, 2, pos.z);
            this.scene.add(treeCollider);
            this.colliders.push(new THREE.Box3().setFromObject(treeCollider));
        });
    }

    createWarehouseGate() {
        // Warehouse compound is near x: -30, z: 25.
        // Let's create a visual chain-link compound fence with a sliding gate
        // We will make the gate interactive.
        const gateGroup = new THREE.Group();

        const frameGeo = new THREE.BoxGeometry(0.3, 3, 6);
        const frameMat = new THREE.MeshStandardMaterial({ color: 0x7f8c8d, metalness: 0.8 });
        const gateMesh = new THREE.Mesh(frameGeo, frameMat);
        gateMesh.castShadow = true;
        gateGroup.add(gateMesh);

        // Position the gate across the entrance of the warehouse alley (e.g. at x = -42.5, z = 38)
        gateGroup.position.set(-42.5, 1.5, 38);
        this.scene.add(gateGroup);

        const gateBox = new THREE.Box3().setFromObject(gateMesh);

        this.warehouseGate = {
            group: gateGroup,
            mesh: gateMesh,
            colliderIndex: this.colliders.length,
            isOpen: false,
            targetZ: 44, // Slide Z to open
            originalZ: 38,
            speed: 0.1,
            box: gateBox
        };

        this.colliders.push(gateBox);

        // Add to interactive elements
        this.interactiveObjects.push({
            type: 'gate',
            promptText: 'Open Warehouse Gate',
            position: new THREE.Vector3(-42.5, 0, 38),
            radius: 5,
            action: () => {
                this.openWarehouseGate();
                return "Warehouse gate opened.";
            }
        });
    }

    openWarehouseGate() {
        if (this.warehouseGate.isOpen) return;
        this.warehouseGate.isOpen = true;

        // Remove collision during transition / once fully opened
        // For simplicity, we can just clear its collider or set it to empty box when fully open
        if (typeof GameSound !== 'undefined') {
            GameSound.play('gate_open');
        }
    }

    createWeaponsCache() {
        // Olive drab crate that the player interacts with to get the rifle
        const crateGeo = new THREE.BoxGeometry(2, 1.2, 1.2);
        const crateMat = new THREE.MeshStandardMaterial({ color: 0x556b2f, roughness: 0.8 });
        const crate = new THREE.Mesh(crateGeo, crateMat);
        crate.position.set(100, 0.6, -100); // Near hotel corner
        crate.castShadow = true;
        this.scene.add(crate);

        // Add a yellow beacon marker above the cache
        const beaconGeo = new THREE.ConeGeometry(0.4, 1.2, 4);
        const beaconMat = new THREE.MeshBasicMaterial({ color: 0xf1c40f });
        const beacon = new THREE.Mesh(beaconGeo, beaconMat);
        beacon.position.set(100, 2.5, -100);
        beacon.rotation.x = Math.PI;
        this.scene.add(beacon);

        this.weaponsCacheBeacon = beacon;

        this.colliders.push(new THREE.Box3().setFromObject(crate));

        this.interactiveObjects.push({
            type: 'weapons_cache',
            promptText: 'Equip Tactical Carbine',
            position: new THREE.Vector3(100, 0, -100),
            radius: 3.5,
            action: (game) => {
                game.player.acquireWeapon();
                // Remove interactive cache once picked up
                this.removeInteractive('weapons_cache');
                // Hide beacon
                this.scene.remove(beacon);
                return "Tactical Carbine equipped!";
            }
        });
    }

    removeInteractive(type) {
        this.interactiveObjects = this.interactiveObjects.filter(obj => obj.type !== type);
    }

    spawnSecurityDrones() {
        // Spawns 5 security drones/targets floating inside/around the warehouse yard (around x: -30, z: 25)
        const dronePoints = [
            { x: -30, y: 3, z: 12 },
            { x: -20, y: 5, z: 15 },
            { x: -38, y: 4, z: 25 },
            { x: -18, y: 6, z: 30 },
            { x: -32, y: 4.5, z: 22 }
        ];

        dronePoints.forEach((pt, i) => {
            const droneGroup = new THREE.Group();
            droneGroup.position.set(pt.x, pt.y, pt.z);

            // Core sphere (glowing red)
            const bodyGeo = new THREE.SphereGeometry(0.8, 16, 16);
            const bodyMat = new THREE.MeshStandardMaterial({
                color: 0x333333,
                metalness: 0.9,
                roughness: 0.1
            });
            const body = new THREE.Mesh(bodyGeo, bodyMat);
            droneGroup.add(body);

            // Glowing eye
            const eyeGeo = new THREE.SphereGeometry(0.25, 8, 8);
            const eyeMat = new THREE.MeshBasicMaterial({ color: 0xff0000 });
            const eye = new THREE.Mesh(eyeGeo, eyeMat);
            eye.position.set(0, 0, 0.65);
            droneGroup.add(eye);

            // Rotors (procedural visual rotation)
            const rotorGeo = new THREE.BoxGeometry(1.8, 0.05, 0.15);
            const rotorMat = new THREE.MeshStandardMaterial({ color: 0x111e });
            const rotor = new THREE.Mesh(rotorGeo, rotorMat);
            rotor.position.set(0, 0.7, 0);
            droneGroup.add(rotor);

            // Small glowing ring light under the drone
            const light = new THREE.PointLight(0xff0000, 0.8, 6);
            light.position.set(0, -0.2, 0);
            droneGroup.add(light);

            this.scene.add(droneGroup);

            // Create target object inside targets list
            const target = {
                id: i,
                group: droneGroup,
                rotor: rotor,
                body: body,
                position: new THREE.Vector3(pt.x, pt.y, pt.z),
                health: 100,
                floatOffset: Math.random() * 100,
                takeDamage: (amount) => {
                    target.health -= amount;
                    // Flash yellow/red
                    target.body.material.color.setHex(0xf1c40f);
                    setTimeout(() => {
                        if (target.health > 0) {
                            target.body.material.color.setHex(0x333333);
                        }
                    }, 100);

                    // Procedural hit sounds
                    if (typeof GameSound !== 'undefined') {
                        GameSound.play('hit');
                    }

                    if (target.health <= 0) {
                        this.explodeDrone(target);
                        return true; // Target destroyed
                    }
                    return false;
                }
            };

            this.targets.push(target);
        });
    }

    explodeDrone(target) {
        // Visual impact explosion: sparks/particles
        const explosionCount = 20;
        const particleGeo = new THREE.BoxGeometry(0.15, 0.15, 0.15);
        const particleMat = new THREE.MeshBasicMaterial({ color: 0xff4500 });
        const particles = [];

        for (let i = 0; i < explosionCount; i++) {
            const p = new THREE.Mesh(particleGeo, particleMat);
            p.position.copy(target.group.position);
            // Random velocities
            p.userData = {
                velocity: new THREE.Vector3(
                    (Math.random() - 0.5) * 6,
                    (Math.random() - 0.5) * 6 + 3,
                    (Math.random() - 0.5) * 6
                ),
                gravity: -9.8,
                life: 1.0 // 1 second lifetime
            };
            this.scene.add(p);
            particles.push(p);
        }

        // Add exploding particles to global rendering loop update
        this.activeParticles = this.activeParticles || [];
        this.activeParticles.push(...particles);

        // Sound trigger
        if (typeof GameSound !== 'undefined') {
            GameSound.play('explode');
        }

        // Remove from scene & targets list
        this.scene.remove(target.group);
        this.targets = this.targets.filter(t => t.id !== target.id);
    }

    spawnDataCore() {
        // Spawns the ultimate quest objective inside the warehouse yard: a glowing holographic briefcase
        const group = new THREE.Group();
        group.position.set(-30, 0.5, 25); // Safe core location inside warehouse compound

        // Briefcase geometry
        const caseGeo = new THREE.BoxGeometry(1.2, 0.8, 0.4);
        const caseMat = new THREE.MeshStandardMaterial({
            color: 0x00ffcc,
            roughness: 0.1,
            metalness: 0.9,
            emissive: 0x003322
        });
        const mesh = new THREE.Mesh(caseGeo, caseMat);
        mesh.castShadow = true;
        group.add(mesh);

        // Handle
        const handleGeo = new THREE.BoxGeometry(0.4, 0.2, 0.1);
        const handle = new THREE.Mesh(handleGeo, caseMat);
        handle.position.set(0, 0.5, 0);
        group.add(handle);

        // Glowing ring beacon
        const beaconGeo = new THREE.RingGeometry(1, 1.2, 32);
        const beaconMat = new THREE.MeshBasicMaterial({ color: 0x00ffcc, side: THREE.DoubleSide });
        const beacon = new THREE.Mesh(beaconGeo, beaconMat);
        beacon.rotation.x = -Math.PI / 2;
        beacon.position.set(0, -0.45, 0);
        group.add(beacon);

        this.scene.add(group);
        this.dataCore = group;

        // Interactive trigger
        this.interactiveObjects.push({
            type: 'data_core',
            promptText: 'Retrieve Syndicate Data Core',
            position: new THREE.Vector3(-30, 0, 25),
            radius: 3.5,
            action: (game) => {
                this.scene.remove(group);
                this.removeInteractive('data_core');
                game.missionManager.onDataCoreRetrieved();
                return "Data Core Secured! Now Escape to the Safehouse!";
            }
        });
    }

    update(delta) {
        // Slide gate if open
        if (this.warehouseGate && this.warehouseGate.isOpen) {
            const gatePos = this.warehouseGate.group.position;
            if (gatePos.z < this.warehouseGate.targetZ) {
                gatePos.z += this.warehouseGate.speed;
                // Update collider
                this.warehouseGate.box.setFromObject(this.warehouseGate.mesh);
            } else {
                // Remove collider once open
                if (this.colliders[this.warehouseGate.colliderIndex]) {
                    this.colliders[this.warehouseGate.colliderIndex] = new THREE.Box3(); // Make it an empty inactive box
                }
            }
        }

        // Animate floating drones
        this.targets.forEach(t => {
            t.floatOffset += delta * 2;
            t.group.position.y = t.position.y + Math.sin(t.floatOffset) * 0.5;
            // Rotate rotor
            t.rotor.rotation.y += delta * 15;
            // Turn slightly towards player (we can just rotate the whole drone over time)
            t.group.rotation.y += delta * 0.5;
        });

        // Rotate weapons cache beacon and data core
        if (this.weaponsCacheBeacon) {
            this.weaponsCacheBeacon.rotation.y += delta * 2;
        }
        if (this.dataCore) {
            this.dataCore.rotation.y += delta * 1.5;
        }

        // Handle exploding particles
        if (this.activeParticles && this.activeParticles.length > 0) {
            this.activeParticles.forEach((p, index) => {
                p.userData.life -= delta;
                p.userData.velocity.y += p.userData.gravity * delta;
                p.position.addScaledVector(p.userData.velocity, delta);
                p.scale.setScalar(p.userData.life);

                if (p.userData.life <= 0) {
                    this.scene.remove(p);
                    this.activeParticles.splice(index, 1);
                }
            });
        }
    }

    // AABB collision helper
    checkCollision(position, radius) {
        // Player/vehicle simplified sphere-AABB collision
        // Checks if a sphere of center `position` and size `radius` overlaps any world collider AABB.
        // Returns displacement vector to push the entity out.
        const displacement = new THREE.Vector3();
        let hit = false;

        const sphereBox = new THREE.Box3(
            new THREE.Vector3(position.x - radius, position.y - 1, position.z - radius),
            new THREE.Vector3(position.x + radius, position.y + 1, position.z + radius)
        );

        for (let i = 0; i < this.colliders.length; i++) {
            const col = this.colliders[i];
            if (col.isEmpty()) continue;

            if (sphereBox.intersectsBox(col)) {
                hit = true;
                // Calculate push-out displacement along shortest axis
                const overlapX = Math.min(sphereBox.max.x - col.min.x, col.max.x - sphereBox.min.x);
                const overlapZ = Math.min(sphereBox.max.z - col.min.z, col.max.z - sphereBox.min.z);

                if (overlapX < overlapZ) {
                    // Push along X
                    if (position.x < (col.min.x + col.max.x) / 2) {
                        displacement.x -= overlapX;
                    } else {
                        displacement.x += overlapX;
                    }
                } else {
                    // Push along Z
                    if (position.z < (col.min.z + col.max.z) / 2) {
                        displacement.z -= overlapZ;
                    } else {
                        displacement.z += overlapZ;
                    }
                }
                break; // Handle one collision at a time
            }
        }

        return { hit, displacement };
    }
}
