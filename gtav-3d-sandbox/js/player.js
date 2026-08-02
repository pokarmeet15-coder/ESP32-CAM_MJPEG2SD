// Player representation & third-person mouse look camera controls
// Implements responsive moving, running, jumping, and collision detection.

class Player {
    constructor(scene, camera, worldManager) {
        this.scene = scene;
        this.camera = camera;
        this.worldManager = worldManager;

        // Player states
        this.position = new THREE.Vector3(0, 0, 50); // Spawn point
        this.velocity = new THREE.Vector3();
        this.rotationY = 0;
        this.height = 1.8;
        this.radius = 0.6;
        this.health = 100;
        this.armor = 100;

        // Movement constants
        this.walkSpeed = 6.0;
        this.runSpeed = 12.0;
        this.jumpForce = 8.0;
        this.gravity = 20.0;
        this.isGrounded = true;

        // Mouse look states
        this.cameraDistance = 5.0;
        this.cameraPitch = 0.1; // vertical rot
        this.cameraYaw = 0; // horizontal rot
        this.mouseSensitivity = 0.0025;

        // Input controls mapping
        this.keys = {};
        this.isPointerLocked = false;

        // Create humanoid 3D visual mesh
        this.mesh = this.createHumanoidMesh();
        this.scene.add(this.mesh);

        // Physics Bounding Box setup
        this.boundingBox = new THREE.Box3();
        this.updateBoundingBox();

        // Bind keyboard and pointer inputs
        this.initInputs();
    }

    createHumanoidMesh() {
        // Group containing all limbs/parts
        const group = new THREE.Group();
        group.position.copy(this.position);

        // Core Torso (Blue jacket)
        const torsoGeo = new THREE.BoxGeometry(0.8, 1.0, 0.4);
        const torsoMat = new THREE.MeshStandardMaterial({ color: 0x1d6aa3, roughness: 0.5 });
        const torso = new THREE.Mesh(torsoGeo, torsoMat);
        torso.position.y = 0.9;
        torso.castShadow = true;
        group.add(torso);

        // Head (Peach skin)
        const headGeo = new THREE.BoxGeometry(0.4, 0.4, 0.4);
        const headMat = new THREE.MeshStandardMaterial({ color: 0xffdbac, roughness: 0.6 });
        const head = new THREE.Mesh(headGeo, headMat);
        head.position.y = 1.6;
        head.castShadow = true;
        group.add(head);

        // Sunglasses (GTA V Coolness factor)
        const glassesGeo = new THREE.BoxGeometry(0.35, 0.08, 0.1);
        const glassesMat = new THREE.MeshBasicMaterial({ color: 0x0a0a0a });
        const glasses = new THREE.Mesh(glassesGeo, glassesMat);
        glasses.position.set(0, 1.62, 0.2);
        group.add(glasses);

        // Left Leg (Gray pants)
        const legMat = new THREE.MeshStandardMaterial({ color: 0x3a3a3a });
        const leftLeg = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.8, 0.35), legMat);
        leftLeg.position.set(-0.22, 0.4, 0);
        leftLeg.castShadow = true;
        group.add(leftLeg);

        // Right Leg
        const rightLeg = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.8, 0.35), legMat);
        rightLeg.position.set(0.22, 0.4, 0);
        rightLeg.castShadow = true;
        group.add(rightLeg);

        // Arm structures
        const armMat = new THREE.MeshStandardMaterial({ color: 0x1d6aa3 });
        const leftArm = new THREE.Mesh(new THREE.BoxGeometry(0.25, 0.8, 0.25), armMat);
        leftArm.position.set(-0.52, 1.0, 0);
        leftArm.castShadow = true;
        group.add(leftArm);

        const rightArm = new THREE.Mesh(new THREE.BoxGeometry(0.25, 0.8, 0.25), armMat);
        rightArm.position.set(0.52, 1.0, 0);
        rightArm.castShadow = true;
        group.add(rightArm);

        return group;
    }

    initInputs() {
        // Track key state maps
        window.addEventListener('keydown', (e) => {
            const code = e.code;
            this.keys[code] = true;

            // Simple test damage interaction logic if keys hit 'T' for testing
            if (code === 'KeyH') {
                this.health = Math.max(0, this.health - 10);
            }
        });

        window.addEventListener('keyup', (e) => {
            this.keys[e.code] = false;
        });

        // Mouse orientation hook
        window.addEventListener('mousemove', (e) => {
            if (this.isPointerLocked) {
                this.cameraYaw -= e.movementX * this.mouseSensitivity;
                this.cameraPitch -= e.movementY * this.mouseSensitivity;

                // Restrict vertical pitch so camera doesn't flip upside-down
                this.cameraPitch = Math.max(-Math.PI / 2.8, Math.min(Math.PI / 2.5, this.cameraPitch));
            }
        });

        // Hook up mouse click inside container for pointer lock
        const container = document.getElementById('game-container');
        container.addEventListener('click', () => {
            if (document.getElementById('instructions-overlay').classList.contains('hidden')) {
                container.requestPointerLock();
            }
        });

        document.addEventListener('pointerlockchange', () => {
            this.isPointerLocked = (document.pointerLockElement === container);
        });
    }

    updateBoundingBox() {
        // Build character AABB sizing
        this.boundingBox.setFromCenterAndSize(
            this.position.clone().add(new THREE.Vector3(0, this.height / 2, 0)),
            new THREE.Vector3(this.radius * 2, this.height, this.radius * 2)
        );
    }

    update(deltaTime, inVehicle = false) {
        if (inVehicle) {
            // Hide player model from view when driving inside vehicle
            this.mesh.visible = false;
            return;
        }

        this.mesh.visible = true;

        // Apply constant gravity
        if (!this.isGrounded) {
            this.velocity.y -= this.gravity * deltaTime;
        } else {
            this.velocity.y = 0;
        }

        // Compute local movement vectors from camera Yaw direction
        const moveVector = new THREE.Vector3();

        if (this.keys['KeyW'] || this.keys['ArrowUp']) moveVector.z -= 1;
        if (this.keys['KeyS'] || this.keys['ArrowDown']) moveVector.z += 1;
        if (this.keys['KeyA'] || this.keys['ArrowLeft']) moveVector.x -= 1;
        if (this.keys['KeyD'] || this.keys['ArrowRight']) moveVector.x += 1;

        moveVector.normalize();

        // Speed depends on Shift key (Sprint modifier)
        const isSprinting = this.keys['ShiftLeft'] || this.keys['ShiftRight'];
        const speed = isSprinting ? this.runSpeed : this.walkSpeed;

        // Rotate moving vector to correspond to Camera horizontal viewing angle
        const angle = this.cameraYaw;
        const finalVelocityX = (moveVector.x * Math.cos(angle) + moveVector.z * Math.sin(angle)) * speed;
        const finalVelocityZ = (moveVector.z * Math.cos(angle) - moveVector.x * Math.sin(angle)) * speed;

        this.velocity.x = finalVelocityX;
        this.velocity.z = finalVelocityZ;

        // Simple Jump execution
        if (this.keys['Space'] && this.isGrounded) {
            this.velocity.y = this.jumpForce;
            this.isGrounded = false;
        }

        // Run movement collision logic along X axis first, then Z axis, then Y axis
        // to prevent sticking on corners and support sliding along buildings
        const tempPos = this.position.clone();

        // 1. Check & Apply X movement
        this.position.x += this.velocity.x * deltaTime;
        this.updateBoundingBox();
        let collision = this.worldManager.checkCollisions(this.boundingBox);
        if (collision) {
            this.position.x = tempPos.x; // Block movement along X
            this.velocity.x = 0;
        }

        // 2. Check & Apply Z movement
        this.position.z += this.velocity.z * deltaTime;
        this.updateBoundingBox();
        collision = this.worldManager.checkCollisions(this.boundingBox);
        if (collision) {
            this.position.z = tempPos.z; // Block movement along Z
            this.velocity.z = 0;
        }

        // 3. Check & Apply Y movement (Vertical Gravity & jumping)
        this.position.y += this.velocity.y * deltaTime;
        if (this.position.y <= 0) {
            this.position.y = 0;
            this.isGrounded = true;
        } else {
            this.updateBoundingBox();
            collision = this.worldManager.checkCollisions(this.boundingBox);
            if (collision) {
                // If fell on top of box/obstacle
                if (this.velocity.y < 0) {
                    this.position.y = collision.box.max.y;
                    this.isGrounded = true;
                } else {
                    this.position.y = tempPos.y;
                    this.velocity.y = 0;
                }
            } else {
                this.isGrounded = (this.position.y === 0);
            }
        }

        // Rotate character torso to match actual movement velocity direction
        if (Math.abs(this.velocity.x) > 0.1 || Math.abs(this.velocity.z) > 0.1) {
            this.rotationY = Math.atan2(this.velocity.x, this.velocity.z);
            this.mesh.rotation.y = this.rotationY;
        }

        // Update visual mesh model coordinates
        this.mesh.position.copy(this.position);
        this.updateBoundingBox();

        // Perform camera rig position matching
        this.updateCamera(deltaTime);
    }

    updateCamera(deltaTime, isAiming = false) {
        // Implement over-the-shoulder aiming zoom versus general explore look
        const zoomDist = isAiming ? 2.5 : this.cameraDistance;
        const verticalOffset = isAiming ? 1.6 : 1.5;
        const horizontalOffset = isAiming ? 0.8 : 0.0; // Over-the-shoulder offset

        // Compute 3D camera position based on Yaw and Pitch spherical coordinates
        const targetX = this.position.x - zoomDist * Math.sin(this.cameraYaw) * Math.cos(this.cameraPitch);
        const targetZ = this.position.z - zoomDist * Math.cos(this.cameraYaw) * Math.cos(this.cameraPitch);
        const targetY = this.position.y + verticalOffset - zoomDist * Math.sin(this.cameraPitch);

        // Adjust for shoulder offset relative to look direction
        const lateralVector = new THREE.Vector3(Math.cos(this.cameraYaw), 0, -Math.sin(this.cameraYaw)).normalize();

        const finalCamPos = new THREE.Vector3(targetX, targetY, targetZ).addScaledVector(lateralVector, horizontalOffset);

        // Soft camera position lerping for fluid movement
        this.camera.position.lerp(finalCamPos, 0.2);

        // Look at coordinate point slightly above the player model head
        const lookTarget = this.position.clone().add(new THREE.Vector3(0, verticalOffset - 0.2, 0))
            .addScaledVector(lateralVector, horizontalOffset * 0.5);
        this.camera.lookAt(lookTarget);
    }

    respawn(x = 0, z = 50) {
        this.position.set(x, 0, z);
        this.velocity.set(0, 0, 0);
        this.health = 100;
        this.armor = 100;
        this.isGrounded = true;
        this.mesh.position.copy(this.position);
        this.updateBoundingBox();
    }
}
