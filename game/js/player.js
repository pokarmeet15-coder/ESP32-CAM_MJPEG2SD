class Player {
    constructor(scene, camera, gameContainer) {
        this.scene = scene;
        this.camera = camera;
        this.container = gameContainer;

        this.health = 100;
        this.stamina = 100;
        this.radius = 1.0;
        this.height = 2.0;

        // Position
        this.position = new THREE.Vector3(0, 1.0, 30); // Start on the street

        // Movement variables
        this.velocity = new THREE.Vector3();
        this.isOnGround = true;
        this.gravity = -22.0;
        this.jumpForce = 8.5;
        this.walkSpeed = 6.0;
        this.runSpeed = 10.0;

        // Input controls state
        this.keys = {};
        this.mouseDeltaX = 0;
        this.mouseDeltaY = 0;

        // Camera Orbit state
        this.cameraRotation = new THREE.Vector2(0, -0.2); // Pitch, Yaw
        this.cameraDistance = 4.5;
        this.aimCameraDistance = 2.2;
        this.cameraTargetOffset = new THREE.Vector3(0, 1.2, 0);
        this.cameraHeight = 1.5;

        // Interactive status
        this.isInVehicle = false;
        this.currentVehicle = null;

        // Weapon status
        this.hasWeapon = false;
        this.isAiming = false;
        this.isReloading = false;
        this.ammoInClip = 30;
        this.ammoReserve = 120;
        this.clipSize = 30;
        this.shootTimer = 0;
        this.shootInterval = 0.15; // Semi-automatic rapid rate of fire
        this.reloadTimer = 0;
        this.reloadDuration = 1.8;

        this.bobTimer = 0;

        this.initMesh();
        this.setupControls();
    }

    initMesh() {
        // Build a stylized procedural 3D character
        this.group = new THREE.Group();
        this.group.position.copy(this.position);
        this.scene.add(this.group);

        // Torso (cool leather jacket style)
        const torsoGeo = new THREE.CylinderGeometry(0.4, 0.4, 1.0, 8);
        const torsoMat = new THREE.MeshStandardMaterial({ color: 0xe67e22, roughness: 0.6 }); // Orange jacket
        this.torso = new THREE.Mesh(torsoGeo, torsoMat);
        this.torso.position.y = 0.5;
        this.torso.castShadow = true;
        this.group.add(this.torso);

        // Head (sphere)
        const headGeo = new THREE.SphereGeometry(0.28, 12, 12);
        const headMat = new THREE.MeshStandardMaterial({ color: 0xffdbac, roughness: 0.8 }); // Skin tone
        this.head = new THREE.Mesh(headGeo, headMat);
        this.head.position.y = 1.15;
        this.head.castShadow = true;
        this.group.add(this.head);

        // Cool sunglasses! (very GTA vibe)
        const glassesGeo = new THREE.BoxGeometry(0.38, 0.08, 0.1);
        const glassesMat = new THREE.MeshBasicMaterial({ color: 0x111111 });
        const glasses = new THREE.Mesh(glassesGeo, glassesMat);
        glasses.position.set(0, 1.18, 0.22);
        this.group.add(glasses);

        // Legs (Blue Jeans)
        const legGeo = new THREE.CylinderGeometry(0.12, 0.12, 0.7, 8);
        const legMat = new THREE.MeshStandardMaterial({ color: 0x2980b9, roughness: 0.7 }); // Blue jeans

        this.leftLeg = new THREE.Mesh(legGeo, legMat);
        this.leftLeg.position.set(-0.2, -0.35, 0);
        this.leftLeg.castShadow = true;
        this.group.add(this.leftLeg);

        this.rightLeg = new THREE.Mesh(legGeo, legMat);
        this.rightLeg.position.set(0.2, -0.35, 0);
        this.rightLeg.castShadow = true;
        this.group.add(this.rightLeg);

        // Arms
        const armGeo = new THREE.CylinderGeometry(0.1, 0.1, 0.8, 8);
        const armMat = new THREE.MeshStandardMaterial({ color: 0xe67e22 });

        this.leftArm = new THREE.Mesh(armGeo, armMat);
        this.leftArm.position.set(-0.55, 0.4, 0);
        this.leftArm.rotation.z = Math.PI / 12;
        this.leftArm.castShadow = true;
        this.group.add(this.leftArm);

        this.rightArm = new THREE.Mesh(armGeo, armMat);
        this.rightArm.position.set(0.55, 0.4, 0);
        this.rightArm.rotation.z = -Math.PI / 12;
        this.rightArm.castShadow = true;
        this.group.add(this.rightArm);

        // Procedural Carbine Rifle (Attached to right hand, initially hidden)
        this.rifle = new THREE.Group();
        this.rifle.position.set(0.1, -0.2, 0.35);
        this.rifle.rotation.set(-Math.PI / 4, 0, 0);
        this.rifle.visible = false;

        const barrelGeo = new THREE.BoxGeometry(0.08, 0.08, 1.2);
        const rifleMat = new THREE.MeshStandardMaterial({ color: 0x2c3e50, metalness: 0.7, roughness: 0.3 });
        const barrel = new THREE.Mesh(barrelGeo, rifleMat);
        this.rifle.add(barrel);

        const gripGeo = new THREE.BoxGeometry(0.08, 0.25, 0.12);
        const grip = new THREE.Mesh(gripGeo, rifleMat);
        grip.position.set(0, -0.15, -0.2);
        this.rifle.add(grip);

        const scopeGeo = new THREE.BoxGeometry(0.04, 0.08, 0.3);
        const scope = new THREE.Mesh(scopeGeo, rifleMat);
        scope.position.set(0, 0.08, 0);
        this.rifle.add(scope);

        this.rightArm.add(this.rifle);
    }

    setupControls() {
        // Listen to keyboard inputs
        window.addEventListener('keydown', (e) => {
            const code = e.code;
            this.keys[code] = true;

            // Manual Reload on 'R'
            if (code === 'KeyR' && this.hasWeapon && !this.isReloading && this.ammoInClip < this.clipSize && this.ammoReserve > 0) {
                this.reload();
            }
        });

        window.addEventListener('keyup', (e) => {
            this.keys[e.code] = false;
        });

        // Mouse look Pointer Lock setup
        this.container.addEventListener('click', () => {
            if (!this.isInVehicle) {
                this.container.requestPointerLock();
            }
        });

        document.addEventListener('pointerlockchange', () => {
            const prompt = document.getElementById('pointer-lock-prompt');
            const menu = document.getElementById('menu-screen');
            if (document.pointerLockElement === this.container) {
                if (prompt) prompt.style.display = 'none';
            } else {
                // If main menu is not open, show the pause prompt
                if (menu && menu.style.display !== 'flex' && prompt) {
                    // Check if game is not over / won
                    const victory = document.getElementById('victory-screen');
                    const gameover = document.getElementById('gameover-screen');
                    if (victory.style.display !== 'flex' && gameover.style.display !== 'flex') {
                        prompt.style.display = 'flex';
                    }
                }
            }
        });

        document.addEventListener('mousemove', (e) => {
            if (document.pointerLockElement === this.container) {
                // Horizontal mouse updates Yaw, Vertical updates Pitch
                const sensitivity = 0.0022;
                this.cameraRotation.y -= e.movementX * sensitivity; // Yaw (around vertical Y axis)
                this.cameraRotation.x -= e.movementY * sensitivity; // Pitch (up/down X rotation)

                // Clamp Pitch to avoid flipping upside down
                this.cameraRotation.x = Math.max(-Math.PI / 3, Math.min(Math.PI / 3, this.cameraRotation.x));
            }
        });

        // Aim and Fire controls via mouse buttons
        window.addEventListener('mousedown', (e) => {
            if (document.pointerLockElement === this.container) {
                if (e.button === 2) { // RMB: Aim
                    this.isAiming = true;
                }
                if (e.button === 0) { // LMB: Shoot
                    this.isShootingInput = true;
                }
            }
        });

        window.addEventListener('mouseup', (e) => {
            if (e.button === 2) { // RMB
                this.isAiming = false;
            }
            if (e.button === 0) { // LMB
                this.isShootingInput = false;
            }
        });

        // Prevent right click menu
        window.addEventListener('contextmenu', e => e.preventDefault());
    }

    acquireWeapon() {
        this.hasWeapon = true;
        this.rifle.visible = true;
        document.getElementById('weapon-hud').style.display = 'block';
        if (typeof GameSound !== 'undefined') {
            GameSound.play('reload_ready');
        }
    }

    reload() {
        this.isReloading = true;
        this.reloadTimer = this.reloadDuration;
        if (typeof GameSound !== 'undefined') {
            GameSound.play('reload');
        }
    }

    damage(amount) {
        if (this.health <= 0) return;
        this.health = Math.max(0, this.health - amount);

        // Red flash overlay trigger
        const flash = document.getElementById('damage-flash');
        if (flash) {
            flash.style.opacity = '1';
            setTimeout(() => { flash.style.opacity = '0'; }, 150);
        }

        if (typeof GameSound !== 'undefined') {
            GameSound.play('hurt');
        }

        if (this.health <= 0) {
            this.die();
        }
    }

    die() {
        document.exitPointerLock();
        document.getElementById('gameover-screen').style.display = 'flex';
        if (typeof GameSound !== 'undefined') {
            GameSound.play('wasted');
        }
    }

    respawn(coords) {
        this.health = 100;
        this.stamina = 100;
        this.velocity.set(0, 0, 0);
        this.position.copy(coords || new THREE.Vector3(0, 1.0, 30));
        this.group.position.copy(this.position);
        this.group.rotation.set(0, 0, 0);
        this.isInVehicle = false;
        this.currentVehicle = null;
        this.group.visible = true;
        this.isAiming = false;
        document.getElementById('gameover-screen').style.display = 'none';
        this.container.requestPointerLock();
    }

    update(delta, world, gameInstance) {
        if (this.health <= 0) return;

        // If in vehicle, the vehicle handles itself and positions camera.
        if (this.isInVehicle) {
            this.group.visible = false; // Hide player when in car
            return;
        }

        // --- SHOOTING & WEAPON STATE UPDATE ---
        if (this.shootTimer > 0) this.shootTimer -= delta;

        if (this.isReloading) {
            this.reloadTimer -= delta;
            if (this.reloadTimer <= 0) {
                // Finish reload
                const needed = this.clipSize - this.ammoInClip;
                const transfer = Math.min(needed, this.ammoReserve);
                this.ammoInClip += transfer;
                this.ammoReserve -= transfer;
                this.isReloading = false;
            }
        }

        // Aiming posture
        if (this.hasWeapon && this.isAiming && !this.isReloading) {
            // Over-the-shoulder look: Rotate player mesh to match horizontal camera yaw
            this.group.rotation.y = this.cameraRotation.y;
            this.rifle.position.set(0.1, 0, 0.45);
            this.rifle.rotation.set(0, 0, 0);
            this.rightArm.rotation.set(-Math.PI / 2, 0, -Math.PI / 6);
            this.leftArm.rotation.set(-Math.PI / 2, 0.4, Math.PI / 6);

            // Handle shooting trigger
            if (this.isShootingInput && this.shootTimer <= 0) {
                if (this.ammoInClip > 0) {
                    this.shootWeapon(world, gameInstance);
                } else if (this.ammoReserve > 0) {
                    this.reload();
                } else {
                    if (typeof GameSound !== 'undefined') {
                        GameSound.play('dry_fire');
                    }
                    this.shootTimer = 0.3; // Prevent rapid clicking sound
                }
            }
        } else {
            // Normal hands relaxed posture
            this.rifle.position.set(0.1, -0.2, 0.35);
            this.rifle.rotation.set(-Math.PI / 4, 0, 0);
            this.rightArm.rotation.set(-Math.PI / 12, 0, -Math.PI / 12);
            this.leftArm.rotation.set(-Math.PI / 12, 0, Math.PI / 12);
        }

        // --- ON-FOOT MOVEMENT CONTROLS ---
        // Gravity
        if (!this.isOnGround) {
            this.velocity.y += this.gravity * delta;
        } else {
            this.velocity.y = Math.max(0, this.velocity.y); // Snap velocity to 0 when grounded
        }

        // Get movement speed
        const running = this.keys['ShiftLeft'] || this.keys['ShiftRight'];
        let speed = this.walkSpeed;
        if (running && this.stamina > 10 && (this.keys['KeyW'] || this.keys['KeyS'] || this.keys['KeyA'] || this.keys['KeyD'])) {
            speed = this.runSpeed;
            this.stamina = Math.max(0, this.stamina - delta * 25);
        } else {
            this.stamina = Math.min(100, this.stamina + delta * 15);
        }

        // Calculate direction vectors relative to Camera Horizontal Facing
        const forwardVec = new THREE.Vector3(0, 0, -1).applyAxisAngle(new THREE.Vector3(0, 1, 0), this.cameraRotation.y).normalize();
        const rightVec = new THREE.Vector3(1, 0, 0).applyAxisAngle(new THREE.Vector3(0, 1, 0), this.cameraRotation.y).normalize();

        const moveDir = new THREE.Vector3();
        if (this.keys['KeyW'] || this.keys['ArrowUp']) moveDir.add(forwardVec);
        if (this.keys['KeyS'] || this.keys['ArrowDown']) moveDir.add(forwardVec.clone().negate());
        if (this.keys['KeyA'] || this.keys['ArrowLeft']) moveDir.add(rightVec.clone().negate());
        if (this.keys['KeyD'] || this.keys['ArrowRight']) moveDir.add(rightVec);

        if (moveDir.lengthSq() > 0) {
            moveDir.normalize();
            this.velocity.x = moveDir.x * speed;
            this.velocity.z = moveDir.z * speed;

            // Rotate player mesh to face walking direction (unless aiming, which overrides face orientation)
            if (!this.isAiming) {
                const targetRotation = Math.atan2(moveDir.x, moveDir.z);
                // Smooth rotation interpolations
                let diff = targetRotation - this.group.rotation.y;
                // Adjust for wrapping
                diff = Math.atan2(Math.sin(diff), Math.cos(diff));
                this.group.rotation.y += diff * 12 * delta;

                // Procedural walk cycle bobbing
                this.bobTimer += delta * (running ? 14 : 9);
                this.leftLeg.rotation.x = Math.sin(this.bobTimer) * 0.6;
                this.rightLeg.rotation.x = -Math.sin(this.bobTimer) * 0.6;
                this.torso.position.y = 0.5 + Math.abs(Math.sin(this.bobTimer)) * 0.08;
                this.head.position.y = 1.15 + Math.abs(Math.sin(this.bobTimer)) * 0.05;

                // Arm swing
                this.leftArm.rotation.x = -Math.sin(this.bobTimer) * 0.4;
                this.rightArm.rotation.x = Math.sin(this.bobTimer) * 0.4;
            } else {
                // Aim walk legs animation
                this.bobTimer += delta * 5;
                this.leftLeg.rotation.x = Math.sin(this.bobTimer) * 0.2;
                this.rightLeg.rotation.x = -Math.sin(this.bobTimer) * 0.2;
            }
        } else {
            // Calm down velocities
            this.velocity.x = 0;
            this.velocity.z = 0;
            this.leftLeg.rotation.x = 0;
            this.rightLeg.rotation.x = 0;
            this.torso.position.y = 0.5;
            this.head.position.y = 1.15;
        }

        // Jump control
        if (this.keys['Space'] && this.isOnGround) {
            this.velocity.y = this.jumpForce;
            this.isOnGround = false;
            if (typeof GameSound !== 'undefined') {
                GameSound.play('jump');
            }
        }

        // Apply velocities to coordinates
        const oldPos = this.position.clone();
        this.position.addScaledVector(this.velocity, delta);

        // --- GROUND COLLISION & GRAVITY ---
        if (this.position.y <= 1.0) {
            this.position.y = 1.0;
            this.isOnGround = true;
        } else {
            this.isOnGround = false;
        }

        // --- WORLD OBJECT COLLISION DETECTION ---
        const collRes = world.checkCollision(this.position, this.radius);
        if (collRes.hit) {
            // Push player out of AABB building/wall obstacles
            this.position.add(collRes.displacement);
        }

        // Synchronize visual group position
        this.group.position.copy(this.position);

        // --- UPDATE THIRD-PERSON ORBIT CAMERA ---
        this.updateCamera(delta);
    }

    shootWeapon(world, gameInstance) {
        this.shootTimer = this.shootInterval;
        this.ammoInClip--;

        // Weapon Sound
        if (typeof GameSound !== 'undefined') {
            GameSound.play('gunshot');
        }

        // Project bullet line trace coordinates
        const barrelWorldPos = new THREE.Vector3();
        this.rifle.children[0].getWorldPosition(barrelWorldPos);

        const tracerDir = new THREE.Vector3();
        this.camera.getWorldDirection(tracerDir);
        const targetPoint = barrelWorldPos.clone().addScaledVector(tracerDir, 50);

        // Muzzle flash visual trigger
        const flashLight = new THREE.PointLight(0xffaa00, 5, 8);
        flashLight.position.copy(barrelWorldPos);
        this.scene.add(flashLight);
        setTimeout(() => { this.scene.remove(flashLight); }, 40);

        // Combat Raycast detection
        const raycaster = new THREE.Raycaster();
        const centerScreen = new THREE.Vector2(0, 0);
        raycaster.setFromCamera(centerScreen, this.camera);

        const intersects = raycaster.intersectObjects(this.scene.children, true);

        let hitInfo = null;
        for (let i = 0; i < intersects.length; i++) {
            const hitObj = intersects[i].object;
            let p = hitObj;
            let isPlayer = false;
            while (p) {
                if (p === this.group) { isPlayer = true; break; }
                p = p.parent;
            }
            if (isPlayer) continue;

            hitInfo = intersects[i];
            break;
        }

        if (hitInfo) {
            // Draw bullet trace from barrel tip to actual hit point
            this.combatSystem.createTracer(barrelWorldPos, hitInfo.point);

            // Check if we hit an active target drone
            let parentObj = hitInfo.object;
            let droneFound = null;

            while (parentObj) {
                const checkDrone = world.targets.find(t => t.group === parentObj);
                if (checkDrone) {
                    droneFound = checkDrone;
                    break;
                }
                parentObj = parentObj.parent;
            }

            if (droneFound) {
                // Drone damaged
                const isDestroyed = droneFound.takeDamage(25);
                if (isDestroyed && gameInstance && gameInstance.missionManager) {
                    gameInstance.missionManager.onDroneDestroyed();
                }
            } else {
                // Create bullet sparks at point of impact using CombatSystem
                const hitNormal = hitInfo.face ? hitInfo.face.normal : null;
                this.combatSystem.spawnSparks(hitInfo.point, hitNormal);
            }
        } else {
            // No hit, draw default tracer
            this.combatSystem.createTracer(barrelWorldPos, targetPoint);
        }

        // Apply recoil using CombatSystem
        this.combatSystem.applyRecoil(this);
    }

    // Deprecated in favor of modular CombatSystem methods, but kept for legacy loop coordination
    updateParticles(delta) {
        // Handled cleanly by combatSystem.update(delta)
    }

    updateCamera(delta) {
        // Target follows player with vertical offset
        const targetPos = this.position.clone().add(this.cameraTargetOffset);

        // Aiming zooms in over-the-shoulder slightly offset to the right
        const currentDist = this.isAiming ? this.aimCameraDistance : this.cameraDistance;

        // Apply camera offset based on orbit Spherical rotation (Pitch & Yaw)
        const offset = new THREE.Vector3(
            Math.sin(this.cameraRotation.y) * Math.cos(this.cameraRotation.x),
            Math.sin(this.cameraRotation.x),
            Math.cos(this.cameraRotation.y) * Math.cos(this.cameraRotation.x)
        ).multiplyScalar(currentDist);

        if (this.isAiming) {
            // Apply over-the-shoulder offset (slide camera slightly to the right of target)
            const rightVec = new THREE.Vector3(1, 0, 0).applyAxisAngle(new THREE.Vector3(0, 1, 0), this.cameraRotation.y).normalize();
            offset.addScaledVector(rightVec, 0.7);
        }

        this.camera.position.copy(targetPos).add(offset);
        this.camera.lookAt(targetPos);
    }
}
