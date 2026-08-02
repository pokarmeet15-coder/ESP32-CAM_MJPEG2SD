// Mission / Quest tracking linear state machine
// Features 7 sequential objective stages to guide the player through the GTA mechanics.
// Spawns visual glowing 3D beacon cylinders and target drones in the warehouse.

class MissionManager {
    constructor(scene, worldManager, player, vehicle, combatSystem) {
        this.scene = scene;
        this.worldManager = worldManager;
        this.player = player;
        this.vehicle = vehicle;
        this.combatSystem = combatSystem;

        // Custom mission definitions
        this.STAGES = {
            CALL: 0,                // "Follow the yellow beacon on foot"
            DRIVE_TO_CACHE: 1,      // "Get inside the sports car and drive to the Weapon Cache"
            RETRIEVE_WEAPON: 2,     // "Approach the glowing cache crate on foot to find a pistol"
            INFILTRATE: 3,          // "Drive north to the Warehouse sector"
            ELIMINATE_DRONES: 4,    // "Aim and shoot to eliminate 3 security drones inside the warehouse"
            CONTRABAND: 5,          // "Pick up the glowing yellow briefcase inside the warehouse"
            SAFEOUT: 6,             // "Get back in your car and drive to the safehouse to escape"
            COMPLETE: 7             // MISSION PASSED!
        };

        this.currentStage = this.STAGES.CALL;
        this.beaconMesh = null;
        this.activeTargets = [];
        this.remainingDrones = 0;
        this.weaponCacheCrate = null;
        this.contrabandBriefcase = null;

        // Stage coordinates
        this.positions = {
            introBeacon: new THREE.Vector3(10, 0, 40),       // right beside the vehicle
            weaponCache: new THREE.Vector3(-100, 0, 100),    // a southwest neighborhood block corner
            warehouseEntrance: new THREE.Vector3(0, 0, -150), // entrance of warehouse Z
            safehouse: new THREE.Vector3(120, 0, 50)          // safehouse escape location
        };

        // Wire up target destruction handler to combat system
        this.combatSystem.onTargetHit = (mesh) => this.handleTargetHit(mesh);

        // Start stage initialization
        this.initializeStage(this.currentStage);
    }

    initializeStage(stage) {
        this.clearActiveMissionProps();

        switch (stage) {
            case this.STAGES.CALL:
                // Yellow foot objective beacon beside sports car
                this.spawnBeacon(this.positions.introBeacon, 0xf0c030);
                this.setHUDText("THE CALL", "Go to the yellow beacon near the parked sports car.");
                break;

            case this.STAGES.DRIVE_TO_CACHE:
                // Blue driving beacon leading to weapon cache coordinates
                this.spawnBeacon(this.positions.weaponCache, 0x2997e6);
                this.setHUDText("EQUIPPING", "Get inside the sports car and drive southwest to the Weapon Cache.");
                break;

            case this.STAGES.RETRIEVE_WEAPON:
                // Create a literal physical cache crate inside the beacon for retrieval
                this.spawnCacheCrate(this.positions.weaponCache);
                this.spawnBeacon(this.positions.weaponCache, 0xf0c030);
                this.setHUDText("ARM UP", "Approach on foot and look for the glowing chest to find a Pistol.");
                break;

            case this.STAGES.INFILTRATE:
                // Red waypoint beacon outside warehouse
                this.spawnBeacon(this.positions.warehouseEntrance, 0xcc1111);
                this.setHUDText("WAREHOUSE INFILTRATION", "Drive to the Warehouse sector far north.");
                break;

            case this.STAGES.ELIMINATE_DRONES:
                // Spawn 3 floating security drones inside the warehouse
                this.spawnSecurityDrones();
                this.setHUDText("CLEAN HOUSE", "Warehouse alarm triggered! Aim (Right Click) and shoot (Left Click) 3 security drones.");
                break;

            case this.STAGES.CONTRABAND:
                // Spawn contraband briefcase on top of a crate in warehouse
                this.spawnContrabandBriefcase(new THREE.Vector3(-5, 2.5, -200)); // warehouse coordinates Z = -180
                this.setHUDText("RECOVERY", "Secure the yellow contraband briefcase.");
                break;

            case this.STAGES.SAFEOUT:
                // Final green safehouse escape waypoint
                this.spawnBeacon(this.positions.safehouse, 0x39d353);
                this.setHUDText("THE GETAWAY", "Cops are closing in! Drive to the Safehouse to complete the getaway!");
                break;

            case this.STAGES.COMPLETE:
                this.setHUDText("MISSION COMPLETED", "Prototype finished. You escaped successfully!");
                document.getElementById('mission-passed-overlay').classList.remove('hidden');
                break;
        }
    }

    spawnBeacon(pos, colorHex) {
        // Glowing cylinder visual effect
        const geom = new THREE.CylinderGeometry(2.0, 2.0, 25.0, 16, 1, true); // Open ends
        const mat = new THREE.MeshBasicMaterial({
            color: colorHex,
            transparent: true,
            opacity: 0.35,
            side: THREE.DoubleSide
        });
        this.beaconMesh = new THREE.Mesh(geom, mat);
        this.beaconMesh.position.set(pos.x, 12.5, pos.z);
        this.scene.add(this.beaconMesh);
    }

    spawnCacheCrate(pos) {
        // Wooden golden box representing cache
        const geo = new THREE.BoxGeometry(1.5, 1.2, 1.5);
        const mat = new THREE.MeshStandardMaterial({ color: 0xffd700, roughness: 0.1 }); // golden glowing chest
        this.weaponCacheCrate = new THREE.Mesh(geo, mat);
        this.weaponCacheCrate.position.set(pos.x, 0.6, pos.z);
        this.scene.add(this.weaponCacheCrate);
    }

    spawnContrabandBriefcase(pos) {
        // Yellow briefcase floating in air
        const geo = new THREE.BoxGeometry(1.2, 0.8, 0.3);
        const mat = new THREE.MeshStandardMaterial({ color: 0xf0c030, roughness: 0.3 });
        this.contrabandBriefcase = new THREE.Mesh(geo, mat);
        this.contrabandBriefcase.position.copy(pos);
        this.scene.add(this.contrabandBriefcase);
    }

    spawnSecurityDrones() {
        const droneCoords = [
            new THREE.Vector3(-15, 6, -180),
            new THREE.Vector3(15, 8, -190),
            new THREE.Vector3(0, 10, -170)
        ];

        this.remainingDrones = droneCoords.length;

        droneCoords.forEach((coords, i) => {
            const droneGroup = new THREE.Group();
            droneGroup.position.copy(coords);

            // Drone central core sphere (Red light)
            const coreGeo = new THREE.SphereGeometry(0.6, 8, 8);
            const coreMat = new THREE.MeshStandardMaterial({ color: 0xff0000, roughness: 0.2 });
            const core = new THREE.Mesh(coreGeo, coreMat);
            droneGroup.add(core);

            // Floating rotors (rotating rings)
            const ringGeo = new THREE.TorusGeometry(1.0, 0.08, 4, 16);
            const ringMat = new THREE.MeshBasicMaterial({ color: 0x333333 });
            const ring = new THREE.Mesh(ringGeo, ringMat);
            ring.rotation.x = Math.PI / 2;
            droneGroup.add(ring);

            this.scene.add(droneGroup);

            // Save to active targets to hit-detect inside combat
            this.activeTargets.push({
                mesh: core,
                group: droneGroup,
                yawAngle: Math.random() * Math.PI,
                initialY: coords.y
            });

            this.worldManager.interactiveObjects.push(core);
        });
    }

    handleTargetHit(hitMesh) {
        // Match mesh inside drone database
        const matchIndex = this.activeTargets.findIndex(t => t.mesh === hitMesh);
        if (matchIndex >= 0) {
            const target = this.activeTargets[matchIndex];

            // Delete drone group from scene
            this.scene.remove(target.group);

            // Delete drone core from raycast collision array
            const intersectIdx = this.worldManager.interactiveObjects.indexOf(hitMesh);
            if (intersectIdx >= 0) {
                this.worldManager.interactiveObjects.splice(intersectIdx, 1);
            }

            this.activeTargets.splice(matchIndex, 1);
            this.remainingDrones--;

            // Update objectives panel dynamically
            this.setHUDText("CLEAN HOUSE", `Drones destroyed! Drones remaining: ${this.remainingDrones}`);

            // Transition stage once all security bots are cleared
            if (this.remainingDrones <= 0 && this.currentStage === this.STAGES.ELIMINATE_DRONES) {
                this.advanceStage();
            }
        }
    }

    clearActiveMissionProps() {
        if (this.beaconMesh) {
            this.scene.remove(this.beaconMesh);
            this.beaconMesh = null;
        }
        if (this.weaponCacheCrate) {
            this.scene.remove(this.weaponCacheCrate);
            this.weaponCacheCrate = null;
        }
        if (this.contrabandBriefcase) {
            this.scene.remove(this.contrabandBriefcase);
            this.contrabandBriefcase = null;
        }
    }

    setHUDText(title, objective) {
        document.getElementById('mission-title').innerText = title;
        document.getElementById('quest-objective').innerText = objective;
    }

    advanceStage() {
        if (this.currentStage < this.STAGES.COMPLETE) {
            this.currentStage++;
            this.initializeStage(this.currentStage);
        }
    }

    update(deltaTime, inVehicle) {
        // Animate glowing beacon cylinders
        if (this.beaconMesh) {
            // Sinusoidal heartbeat scaling/gaze fade effect
            const time = Date.now() * 0.003;
            this.beaconMesh.scale.x = 1.0 + Math.sin(time) * 0.08;
            this.beaconMesh.scale.z = 1.0 + Math.sin(time) * 0.08;
            this.beaconMesh.rotation.y += 0.5 * deltaTime;
        }

        // Animate drones floating in warehouse
        this.activeTargets.forEach(target => {
            target.yawAngle += 1.2 * deltaTime;
            target.group.rotation.y = target.yawAngle;
            target.group.position.y = target.initialY + Math.sin(Date.now() * 0.004 + target.yawAngle) * 0.4;
        });

        // Rotate contraband briefcase floating
        if (this.contrabandBriefcase) {
            this.contrabandBriefcase.rotation.y += 1.0 * deltaTime;
        }

        // Evaluate stage completion conditions
        const playerPos = this.player.position;
        const vehiclePos = this.vehicle.position;

        switch (this.currentStage) {
            case this.STAGES.CALL:
                // Complete when player approaches on foot
                if (!inVehicle && playerPos.distanceTo(this.positions.introBeacon) < 3.0) {
                    this.advanceStage();
                }
                break;

            case this.STAGES.DRIVE_TO_CACHE:
                // Complete when vehicle reaches cache coords
                if (inVehicle && vehiclePos.distanceTo(this.positions.weaponCache) < 8.0) {
                    this.advanceStage();
                }
                break;

            case this.STAGES.RETRIEVE_WEAPON:
                // Complete when player exits car and approaches chest on foot
                if (!inVehicle && playerPos.distanceTo(this.positions.weaponCache) < 3.0) {
                    // Replenish ammo HUD variables
                    this.combatSystem.ammoReserve = 120;
                    this.combatSystem.ammoClip = 12;
                    document.getElementById('weapon-name').innerText = "PISTOL";
                    this.advanceStage();
                }
                break;

            case this.STAGES.INFILTRATE:
                // Complete when driving vehicle to warehouse perimeter
                if (inVehicle && vehiclePos.distanceTo(this.positions.warehouseEntrance) < 8.0) {
                    this.advanceStage();
                }
                break;

            case this.STAGES.CONTRABAND:
                // Complete when player walks on foot inside warehouse and touches contraband briefcase
                if (!inVehicle && playerPos.distanceTo(new THREE.Vector3(-5, 0, -200)) < 4.0) {
                    this.advanceStage();
                }
                break;

            case this.STAGES.SAFEOUT:
                // Complete when getaway vehicle crosses the safehouse zone
                if (inVehicle && vehiclePos.distanceTo(this.positions.safehouse) < 8.0) {
                    this.advanceStage();
                }
                break;
        }
    }
}
