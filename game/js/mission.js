class MissionManager {
    constructor(game) {
        this.game = game;
        this.scene = game.scene;

        this.currentStage = 0;
        this.totalDrones = 5;
        this.destroyedDrones = 0;

        // Visual Waypoint Column (Tall semi-transparent cylinder)
        const wayGeo = new THREE.CylinderGeometry(1.5, 1.5, 40, 16);
        const wayMat = new THREE.MeshBasicMaterial({
            color: 0xf1c40f,
            transparent: true,
            opacity: 0.35,
            side: THREE.DoubleSide
        });
        this.waypointMesh = new THREE.Mesh(wayGeo, wayMat);
        this.scene.add(this.waypointMesh);

        // Ground ring indicator for waypoint
        const ringGeo = new THREE.RingGeometry(1.4, 1.8, 32);
        const ringMat = new THREE.MeshBasicMaterial({ color: 0xf1c40f, side: THREE.DoubleSide });
        this.waypointRing = new THREE.Mesh(ringGeo, ringMat);
        this.waypointRing.rotation.x = -Math.PI / 2;
        this.waypointRing.position.y = 0.05;
        this.scene.add(this.waypointRing);

        this.stages = [
            {
                id: 0,
                title: "FIND A RIDE",
                desc: "Follow the waypoint to find your muscle car.",
                waypoint: new THREE.Vector3(15, 0.5, 30),
                total: 0,
                current: 0,
                check: (delta) => {
                    // Triggers next stage once the player enters driver seat
                    if (this.game.player.isInVehicle) {
                        this.nextStage();
                    }
                }
            },
            {
                id: 1,
                title: "EQUIP ARMAMENTS",
                desc: "Drive to the military Weapons Cache near the North-East plaza block.",
                waypoint: new THREE.Vector3(100, 0.5, -100),
                total: 0,
                current: 0,
                check: (delta) => {
                    // Check if player acquired rifle (which handles clearing the cache)
                    if (this.game.player.hasWeapon) {
                        this.nextStage();
                    }
                }
            },
            {
                id: 2,
                title: "INFILTRATE OUTPOST",
                desc: "Drive to the Heist Warehouse compound and open the sliding security gate.",
                waypoint: new THREE.Vector3(-42.5, 0.5, 38),
                total: 0,
                current: 0,
                check: (delta) => {
                    // Trigger next stage once the gate starts opening
                    if (this.game.world.warehouseGate && this.game.world.warehouseGate.isOpen) {
                        // Spawn target drones at warehouse
                        this.game.world.spawnSecurityDrones();
                        this.nextStage();
                    }
                }
            },
            {
                id: 3,
                title: "ELIMINATE SECURITY",
                desc: "Equip your rifle [RMB], lock targets, and shoot down all 5 floating security drones.",
                waypoint: new THREE.Vector3(-30, 0.5, 25),
                total: 5,
                current: 0,
                check: (delta) => {
                    // Updated when a drone is destroyed
                    if (this.destroyedDrones >= this.totalDrones) {
                        // Spawn briefcase
                        this.game.world.spawnDataCore();
                        this.nextStage();
                    }
                }
            },
            {
                id: 4,
                title: "STEAL DATA CORE",
                desc: "Secure the holographic Syndicate Data Core inside the warehouse compound.",
                waypoint: new THREE.Vector3(-30, 0.5, 25),
                total: 0,
                current: 0,
                check: (delta) => {
                    // Handled inside world action callback (onDataCoreRetrieved)
                }
            },
            {
                id: 5,
                title: "EVADE AND ESCAPE",
                desc: "Get back in your vehicle and escape to the Safehouse in the South-East block!",
                waypoint: new THREE.Vector3(100, 0.5, 100),
                total: 0,
                current: 0,
                check: (delta) => {
                    // Drive to the safehouse beacon coordinates
                    const entityPos = this.game.player.isInVehicle ? this.game.car.position : this.game.player.position;
                    const dist = entityPos.distanceTo(this.stages[5].waypoint);
                    if (dist < 6.0 && this.game.player.isInVehicle) {
                        this.completeMission();
                    }
                }
            }
        ];

        this.updateWaypointVisuals();
    }

    getCurrentObjective() {
        return this.stages[this.currentStage];
    }

    getCurrentWaypoint() {
        if (this.currentStage >= this.stages.length) return null;
        return this.stages[this.currentStage].waypoint;
    }

    onDroneDestroyed() {
        this.destroyedDrones++;
        if (this.currentStage === 3) {
            this.stages[3].current = this.destroyedDrones;
        }
    }

    onDataCoreRetrieved() {
        if (this.currentStage === 4) {
            this.nextStage();
        }
    }

    nextStage() {
        this.currentStage++;
        if (this.currentStage < this.stages.length) {
            // Success audio feedback
            if (typeof GameSound !== 'undefined') {
                GameSound.play('quest_complete');
            }
            this.updateWaypointVisuals();
        }
    }

    updateWaypointVisuals() {
        const wp = this.getCurrentWaypoint();
        if (wp) {
            this.waypointMesh.position.set(wp.x, 20.0, wp.z); // Center cylinder
            this.waypointRing.position.set(wp.x, 0.05, wp.z);
            this.waypointMesh.visible = true;
            this.waypointRing.visible = true;

            // Change waypoint color based on mission phase
            let color = 0xf1c40f; // Yellow default
            if (this.currentStage === 3) color = 0xe74c3c; // Red for combat
            if (this.currentStage === 5) color = 0x2ecc71; // Green for escape

            this.waypointMesh.material.color.setHex(color);
            this.waypointRing.material.color.setHex(color);
        } else {
            this.waypointMesh.visible = false;
            this.waypointRing.visible = false;
        }
    }

    completeMission() {
        this.currentStage = 99; // Clear
        this.waypointMesh.visible = false;
        this.waypointRing.visible = false;

        // Stop car engine sound
        if (typeof GameSound !== 'undefined') {
            GameSound.stopEngineSound();
            GameSound.play('quest_complete');
        }

        document.exitPointerLock();

        // Calculate and show victory screen stats
        const minutes = Math.floor(this.game.elapsedTime / 60);
        const seconds = Math.floor(this.game.elapsedTime % 60).toString().padStart(2, '0');

        document.getElementById('stat-time').innerText = `${minutes}:${seconds}`;
        document.getElementById('stat-drones').innerText = `${this.destroyedDrones} / ${this.totalDrones}`;
        document.getElementById('stat-health').innerText = `${Math.ceil(this.game.player.health)}%`;

        document.getElementById('victory-screen').style.display = 'flex';
    }

    update(delta) {
        if (this.currentStage < this.stages.length) {
            // Execute periodic checks for current active quest stage
            this.stages[this.currentStage].check(delta);
        }

        // Rotate waypoint column slightly for cool holographic vibe
        this.waypointMesh.rotation.y += delta * 0.4;

        // Pulse ring scale on ground
        const ringScale = 1.0 + Math.abs(Math.sin(Date.now() * 0.005)) * 0.25;
        this.waypointRing.scale.set(ringScale, ringScale, 1);
    }
}
