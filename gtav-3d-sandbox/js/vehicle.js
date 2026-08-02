// Vehicle driving physics and model controller.
// Implements responsive arcade-style driving controls with acceleration, braking, reverse,
// wheel turning animations, building collisions, and automatic third-person camera tracking.

class Vehicle {
    constructor(scene, camera, worldManager, initialPos = new THREE.Vector3(10, 0, 40)) {
        this.scene = scene;
        this.camera = camera;
        this.worldManager = worldManager;

        // Vehicle transform and motion state
        this.position = initialPos.clone();
        this.velocity = 0; // forward/back scalar speed
        this.angle = 0; // steering rotation angle
        this.steering = 0; // current wheel steering direction

        // Physics parameters (arcade style)
        this.maxSpeed = 35.0;
        this.maxReverseSpeed = -15.0;
        this.acceleration = 18.0;
        this.deceleration = 8.0;
        this.braking = 25.0;
        this.friction = 3.5;
        this.turnSpeed = 1.6;

        // Wheel meshes for rotation animation
        this.frontLeftWheel = null;
        this.frontRightWheel = null;
        this.rearLeftWheel = null;
        this.rearRightWheel = null;

        // Create sleek 3D Sports Car model representation
        this.mesh = this.createCarMesh();
        this.scene.add(this.mesh);

        // Bounding box for collisions
        this.boundingBox = new THREE.Box3();
        this.updateBoundingBox();
    }

    createCarMesh() {
        const carGroup = new THREE.Group();
        carGroup.position.copy(this.position);

        // Red sports car body dimensions
        const bodyGeo = new THREE.BoxGeometry(2.4, 0.8, 4.5);
        const bodyMat = new THREE.MeshStandardMaterial({
            color: 0xcc1111,
            roughness: 0.2,
            metalness: 0.8
        });
        const body = new THREE.Mesh(bodyGeo, bodyMat);
        body.position.y = 0.6;
        body.castShadow = true;
        body.receiveShadow = true;
        carGroup.add(body);

        // Cockpit glass (Windshield and roof)
        const roofGeo = new THREE.BoxGeometry(2.1, 0.7, 2.5);
        const roofMat = new THREE.MeshStandardMaterial({
            color: 0x111111,
            roughness: 0.1,
            transparent: true,
            opacity: 0.7
        });
        const roof = new THREE.Mesh(roofGeo, roofMat);
        roof.position.set(0, 1.25, -0.2);
        roof.castShadow = true;
        carGroup.add(roof);

        // Headlights (glowing yellow)
        const lightGeo = new THREE.BoxGeometry(0.4, 0.15, 0.1);
        const lightMat = new THREE.MeshBasicMaterial({ color: 0xfffa70 });

        const leftLight = new THREE.Mesh(lightGeo, lightMat);
        leftLight.position.set(-0.9, 0.6, 2.26);
        carGroup.add(leftLight);

        const rightLight = new THREE.Mesh(lightGeo, lightMat);
        rightLight.position.set(0.9, 0.6, 2.26);
        carGroup.add(rightLight);

        // Tail lights (red)
        const tailGeo = new THREE.BoxGeometry(0.5, 0.1, 0.1);
        const tailMat = new THREE.MeshBasicMaterial({ color: 0xff0000 });

        const leftTail = new THREE.Mesh(tailGeo, tailMat);
        leftTail.position.set(-0.8, 0.6, -2.26);
        carGroup.add(leftTail);

        const rightTail = new THREE.Mesh(tailGeo, tailMat);
        rightTail.position.set(0.8, 0.6, -2.26);
        carGroup.add(rightTail);

        // Build 4 wheels
        const wheelGeo = new THREE.CylinderGeometry(0.55, 0.55, 0.4, 16);
        wheelGeo.rotateZ(Math.PI / 2); // Orient cylinder correctly
        const wheelMat = new THREE.MeshStandardMaterial({ color: 0x1a1a1a, roughness: 0.9 });

        this.frontLeftWheel = new THREE.Mesh(wheelGeo, wheelMat);
        this.frontLeftWheel.position.set(-1.3, 0.55, 1.4);
        this.frontLeftWheel.castShadow = true;
        carGroup.add(this.frontLeftWheel);

        this.frontRightWheel = new THREE.Mesh(wheelGeo, wheelMat);
        this.frontRightWheel.position.set(1.3, 0.55, 1.4);
        this.frontRightWheel.castShadow = true;
        carGroup.add(this.frontRightWheel);

        this.rearLeftWheel = new THREE.Mesh(wheelGeo, wheelMat);
        this.rearLeftWheel.position.set(-1.3, 0.55, -1.4);
        this.rearLeftWheel.castShadow = true;
        carGroup.add(this.rearLeftWheel);

        this.rearRightWheel = new THREE.Mesh(wheelGeo, wheelMat);
        this.rearRightWheel.position.set(1.3, 0.55, -1.4);
        this.rearRightWheel.castShadow = true;
        carGroup.add(this.rearRightWheel);

        return carGroup;
    }

    updateBoundingBox() {
        // Encase the sports car group in an AABB
        this.boundingBox.setFromCenterAndSize(
            this.position.clone().add(new THREE.Vector3(0, 0.8, 0)),
            new THREE.Vector3(2.6, 1.6, 4.6)
        );
    }

    update(deltaTime, keys) {
        // Handle input acceleration and braking
        const isAccelerating = keys['KeyW'] || keys['ArrowUp'];
        const isBraking = keys['KeyS'] || keys['ArrowDown'];
        const isHandbraking = keys['Space'];

        // Acceleration mechanics
        if (isAccelerating) {
            if (this.velocity < 0) {
                // Apply brake if moving backward
                this.velocity += this.braking * deltaTime;
            } else {
                this.velocity += this.acceleration * deltaTime;
            }
        } else if (isBraking) {
            if (this.velocity > 0) {
                // Apply brake if moving forward
                this.velocity -= this.braking * deltaTime;
            } else {
                this.velocity -= this.acceleration * deltaTime;
            }
        } else {
            // Apply neutral deceleration friction
            if (this.velocity > 0) {
                this.velocity = Math.max(0, this.velocity - this.friction * deltaTime);
            } else if (this.velocity < 0) {
                this.velocity = Math.min(0, this.velocity + this.friction * deltaTime);
            }
        }

        // Apply Handbrake modifier
        if (isHandbraking) {
            if (this.velocity > 0) {
                this.velocity = Math.max(0, this.velocity - this.braking * 1.5 * deltaTime);
            } else if (this.velocity < 0) {
                this.velocity = Math.min(0, this.velocity + this.braking * 1.5 * deltaTime);
            }
        }

        // Limit maximum velocities
        this.velocity = Math.max(this.maxReverseSpeed, Math.min(this.maxSpeed, this.velocity));

        // Handle turning mechanics (only turn if we have velocity)
        let isTurning = false;
        let steeringGoal = 0;

        if (keys['KeyA'] || keys['ArrowLeft']) {
            steeringGoal = 0.45;
            isTurning = true;
        } else if (keys['KeyD'] || keys['ArrowRight']) {
            steeringGoal = -0.45;
            isTurning = true;
        }

        // Lerp steering wheel rotation for smoothness
        this.steering = THREE.MathUtils.lerp(this.steering, steeringGoal, 0.2);

        // Turn car based on current velocity and steering direction
        if (Math.abs(this.velocity) > 0.5) {
            // Reversing flips steering angle controls
            const directionMultiplier = this.velocity > 0 ? 1 : -1;
            const normalizedSpeed = Math.min(1, Math.abs(this.velocity) / 10); // ease turn at very slow speed
            this.angle += this.steering * this.turnSpeed * directionMultiplier * normalizedSpeed * deltaTime;
        }

        // Calculate prospective next coordinates
        const tempPos = this.position.clone();

        // Sports car points along its forward Z-axis (local vector is z: 1, rotated by angle)
        const forwardX = Math.sin(this.angle);
        const forwardZ = Math.cos(this.angle);

        this.position.x += forwardX * this.velocity * deltaTime;
        this.position.z += forwardZ * this.velocity * deltaTime;

        // Update vehicle local Y height level (fixed on ground floor sidewalk)
        this.position.y = 0;

        // Perform world building collision query
        this.updateBoundingBox();
        const collision = this.worldManager.checkCollisions(this.boundingBox);
        if (collision) {
            // Play physical crash rebound deceleration
            this.position.copy(tempPos);
            this.velocity = -this.velocity * 0.4; // Bounce back

            // If the hit is severe enough, bounce slightly off the object
            this.position.x -= forwardX * 1.0 * deltaTime;
            this.position.z -= forwardZ * 1.0 * deltaTime;
        }

        // Orient car body mesh rotation
        this.mesh.position.copy(this.position);
        this.mesh.rotation.y = this.angle;

        // Animate front wheel visual meshes (turn angle, rotate while traveling)
        const travelRotation = (this.velocity * deltaTime) / 0.55; // circumference rotation

        if (this.frontLeftWheel) {
            this.frontLeftWheel.rotation.y = this.steering;
            this.frontLeftWheel.rotation.x += travelRotation;
        }
        if (this.frontRightWheel) {
            this.frontRightWheel.rotation.y = this.steering;
            this.frontRightWheel.rotation.x += travelRotation;
        }
        if (this.rearLeftWheel) {
            this.rearLeftWheel.rotation.x += travelRotation;
        }
        if (this.rearRightWheel) {
            this.rearRightWheel.rotation.x += travelRotation;
        }

        this.updateBoundingBox();

        // Perform camera rig tracking when active
        this.updateCamera(deltaTime);
    }

    updateCamera(deltaTime) {
        // Camera smoothly glides behind the sports car pointing forward
        const followDistance = 9.0;
        const followHeight = 3.5;

        // Compute coordinate behind the car
        const behindX = this.position.x - followDistance * Math.sin(this.angle);
        const behindZ = this.position.z - followDistance * Math.cos(this.angle);
        const behindY = this.position.y + followHeight;

        const targetCamPos = new THREE.Vector3(behindX, behindY, behindZ);
        this.camera.position.lerp(targetCamPos, 0.15); // Smooth lag lag behind

        // Direct camera gaze to look slightly ahead of car
        const aheadX = this.position.x + Math.sin(this.angle) * 3;
        const aheadZ = this.position.z + Math.cos(this.angle) * 3;
        this.camera.lookAt(new THREE.Vector3(aheadX, this.position.y + 1.0, aheadZ));
    }
}
