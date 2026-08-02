class Vehicle {
    constructor(scene, camera, player, position) {
        this.scene = scene;
        this.camera = camera;
        this.player = player;

        this.position = position || new THREE.Vector3(15, 0.5, 30);
        this.rotation = 0; // Angle around Y axis
        this.speed = 0;
        this.maxSpeed = 32.0;
        this.maxReverseSpeed = -10.0;
        this.acceleration = 16.0;
        this.braking = 24.0;
        this.friction = 3.5;
        this.steerAngle = 0;
        this.maxSteerAngle = 0.5; // Radians
        this.steerSpeed = 2.0;

        // Interaction Proximity
        this.interactionRadius = 4.0;

        this.wheels = [];
        this.frontLeftHolder = null;
        this.frontRightHolder = null;

        this.initMesh();
    }

    initMesh() {
        this.group = new THREE.Group();
        this.group.position.copy(this.position);
        this.scene.add(this.group);

        // Main chassis (lower body, muscle car red)
        const chassisGeo = new THREE.BoxGeometry(2.1, 0.6, 4.5);
        const chassisMat = new THREE.MeshStandardMaterial({ color: 0xc0392b, roughness: 0.2, metalness: 0.5 });
        const chassis = new THREE.Mesh(chassisGeo, chassisMat);
        chassis.position.y = 0.4;
        chassis.castShadow = true;
        chassis.receiveShadow = true;
        this.group.add(chassis);

        // Hood scoop / blower (supercharger!)
        const blowerGeo = new THREE.BoxGeometry(0.5, 0.2, 0.8);
        const blowerMat = new THREE.MeshStandardMaterial({ color: 0x111111, metalness: 0.8 });
        const blower = new THREE.Mesh(blowerGeo, blowerMat);
        blower.position.set(0, 0.75, 1.2);
        this.group.add(blower);

        // Cabin (cockpit glass, black tinted)
        const cabinGeo = new THREE.BoxGeometry(1.8, 0.6, 2.0);
        const cabinMat = new THREE.MeshStandardMaterial({ color: 0x1a1a1a, roughness: 0.1, metalness: 0.9 });
        const cabin = new THREE.Mesh(cabinGeo, cabinMat);
        cabin.position.set(0, 0.9, -0.4);
        cabin.castShadow = true;
        this.group.add(cabin);

        // Spoiler (race car wing!)
        const spoilerStrutGeo = new THREE.BoxGeometry(0.1, 0.4, 0.1);
        const spoilerWingGeo = new THREE.BoxGeometry(2.1, 0.1, 0.6);
        const blackMat = new THREE.MeshStandardMaterial({ color: 0x111111, roughness: 0.5 });

        const leftStrut = new THREE.Mesh(spoilerStrutGeo, blackMat);
        leftStrut.position.set(-0.8, 0.8, -2.1);
        this.group.add(leftStrut);

        const rightStrut = leftStrut.clone();
        rightStrut.position.set(0.8, 0.8, -2.1);
        this.group.add(rightStrut);

        const wing = new THREE.Mesh(spoilerWingGeo, blackMat);
        wing.position.set(0, 1.0, -2.1);
        this.group.add(wing);

        // Headlights (Cool yellow emissive blocks)
        const lightGeo = new THREE.BoxGeometry(0.3, 0.15, 0.1);
        const lightMat = new THREE.MeshBasicMaterial({ color: 0xf1c40f });

        const leftLight = new THREE.Mesh(lightGeo, lightMat);
        leftLight.position.set(-0.8, 0.4, 2.26);
        this.group.add(leftLight);

        const rightLight = leftLight.clone();
        rightLight.position.set(0.8, 0.4, 2.26);
        this.group.add(rightLight);

        // Add actual Spotlights pointing forward from the headlights
        const leftSpot = new THREE.SpotLight(0xfffdd0, 2.0, 35, Math.PI / 4, 0.5, 1);
        leftSpot.position.set(-0.8, 0.4, 2.26);
        leftSpot.target.position.set(-0.8, 0, 10);
        this.group.add(leftSpot);
        this.group.add(leftSpot.target);

        const rightSpot = leftSpot.clone();
        rightSpot.position.set(0.8, 0.4, 2.26);
        rightSpot.target.position.set(0.8, 0, 10);
        this.group.add(rightSpot);
        this.group.add(rightSpot.target);

        // Tail lights (red emissive)
        const tailGeo = new THREE.BoxGeometry(0.4, 0.1, 0.1);
        const tailMat = new THREE.MeshBasicMaterial({ color: 0xe74c3c });

        const leftTail = new THREE.Mesh(tailGeo, tailMat);
        leftTail.position.set(-0.8, 0.4, -2.26);
        this.group.add(leftTail);

        const rightTail = leftTail.clone();
        rightTail.position.set(0.8, 0.4, -2.26);
        this.group.add(rightTail);

        // Wheels setup (procedural cylinder rotation)
        const wheelGeo = new THREE.CylinderGeometry(0.45, 0.45, 0.4, 12);
        wheelGeo.rotateZ(Math.PI / 2); // Align cylinder axis along X
        const wheelMat = new THREE.MeshStandardMaterial({ color: 0x222222, roughness: 0.9 });

        // Back wheels (fixed alignment)
        const backLeftWheel = new THREE.Mesh(wheelGeo, wheelMat);
        backLeftWheel.position.set(-1.15, 0.25, -1.3);
        backLeftWheel.castShadow = true;
        this.group.add(backLeftWheel);
        this.wheels.push(backLeftWheel);

        const backRightWheel = backLeftWheel.clone();
        backRightWheel.position.set(1.15, 0.25, -1.3);
        this.group.add(backRightWheel);
        this.wheels.push(backRightWheel);

        // Front wheels (attached to rotatable holders for steering!)
        this.frontLeftHolder = new THREE.Group();
        this.frontLeftHolder.position.set(-1.15, 0.25, 1.4);
        const frontLeftWheel = new THREE.Mesh(wheelGeo, wheelMat);
        frontLeftWheel.castShadow = true;
        this.frontLeftHolder.add(frontLeftWheel);
        this.group.add(this.frontLeftHolder);
        this.wheels.push(frontLeftWheel);

        this.frontRightHolder = new THREE.Group();
        this.frontRightHolder.position.set(1.15, 0.25, 1.4);
        const frontRightWheel = frontLeftWheel.clone();
        this.frontRightHolder.add(frontRightWheel);
        this.group.add(this.frontRightHolder);
        this.wheels.push(frontRightWheel);
    }

    enter() {
        this.player.isInVehicle = true;
        this.player.currentVehicle = this;
        this.speed = 0;
        this.steerAngle = 0;

        // Transition sound
        if (typeof GameSound !== 'undefined') {
            GameSound.play('car_engine_start');
        }
    }

    exit() {
        this.player.isInVehicle = false;
        this.player.currentVehicle = null;

        // Place player next to the driver's side door
        const exitOffset = new THREE.Vector3(-1.6, 1.0, 0).applyAxisAngle(new THREE.Vector3(0, 1, 0), this.rotation);
        this.player.position.copy(this.position).add(exitOffset);
        this.player.group.position.copy(this.player.position);
        this.player.group.rotation.y = this.rotation + Math.PI / 2;
        this.player.group.visible = true;

        if (typeof GameSound !== 'undefined') {
            GameSound.play('car_door_close');
        }
    }

    update(delta, world) {
        if (this.player.isInVehicle && this.player.currentVehicle === this) {
            // Player is driving: handle driving inputs
            this.handleDrivingInput(delta);
        } else {
            // Apply deceleration friction when not driving
            if (this.speed > 0) {
                this.speed = Math.max(0, this.speed - this.friction * delta);
            } else if (this.speed < 0) {
                this.speed = Math.min(0, this.speed + this.friction * delta);
            }
            this.steerAngle *= Math.exp(-4 * delta); // Reset front wheels
        }

        // Apply steering front wheel visual angles
        this.frontLeftHolder.rotation.y = this.steerAngle;
        this.frontRightHolder.rotation.y = this.steerAngle;

        // Apply car rotation yaw based on speed and steering angle
        if (Math.abs(this.speed) > 0.1) {
            const steerFactor = this.speed > 0 ? 1 : -1;
            // Rotation speed proportional to forward/reverse velocity
            this.rotation += this.steerAngle * (this.speed / 14) * delta;
        }

        this.group.rotation.y = this.rotation;

        // Move car position along forward heading direction
        const headingDir = new THREE.Vector3(0, 0, 1).applyAxisAngle(new THREE.Vector3(0, 1, 0), this.rotation).normalize();

        // Save current coordinates to recover from obstacles
        const oldPos = this.position.clone();
        this.position.addScaledVector(headingDir, this.speed * delta);

        // Keep car locked on ground level
        this.position.y = 0.25;

        // --- COLLISION DETECTION WITH BUILDINGS ---
        // A wider collision radius of 2.2 meters represents the vehicle body size
        const collRes = world.checkCollision(this.position, 2.2);
        if (collRes.hit) {
            // Push out of obstacle
            this.position.add(collRes.displacement);
            // Sudden deceleration bounce on crashing
            if (Math.abs(this.speed) > 4) {
                this.speed = -this.speed * 0.35; // Bounce slightly back
                if (typeof GameSound !== 'undefined') {
                    GameSound.play('car_crash');
                }
            } else {
                this.speed = 0;
            }
        }

        // Sync coordinates
        this.group.position.copy(this.position);

        // Rotate wheels visually based on distance traveled
        const wheelRollSpeed = (this.speed / 0.45) * delta; // Roll angle = distance / radius
        this.wheels.forEach(w => {
            w.rotation.x += wheelRollSpeed;
        });

        // Trigger procedural engine sounds
        if (this.player.isInVehicle && this.player.currentVehicle === this) {
            if (typeof GameSound !== 'undefined') {
                GameSound.setEnginePitch(Math.abs(this.speed) / this.maxSpeed);
            }
        }

        // --- UPDATE CAMERA FOLLOW FOR CAR ---
        if (this.player.isInVehicle && this.player.currentVehicle === this) {
            this.updateCameraFollow(delta);
        }
    }

    handleDrivingInput(delta) {
        const keys = this.player.keys;

        // Accelerate & Reverse (W / S or Up / Down)
        if (keys['KeyW'] || keys['ArrowUp']) {
            this.speed = Math.min(this.maxSpeed, this.speed + this.acceleration * delta);
        } else if (keys['KeyS'] || keys['ArrowDown']) {
            if (this.speed > 0) {
                // Apply brakes if going forward
                this.speed = Math.max(0, this.speed - this.braking * delta);
            } else {
                // Go reverse
                this.speed = Math.max(this.maxReverseSpeed, this.speed - this.acceleration * delta);
            }
        } else {
            // Apply rolling friction
            if (this.speed > 0) {
                this.speed = Math.max(0, this.speed - this.friction * delta);
            } else if (this.speed < 0) {
                this.speed = Math.min(0, this.speed + this.friction * delta);
            }
        }

        // Steering (A / D or Left / Right)
        if (keys['KeyA'] || keys['ArrowLeft']) {
            this.steerAngle = Math.min(this.maxSteerAngle, this.steerAngle + this.steerSpeed * delta);
        } else if (keys['KeyD'] || keys['ArrowRight']) {
            this.steerAngle = Math.max(-this.maxSteerAngle, this.steerAngle - this.steerSpeed * delta);
        } else {
            // Return wheels to straight alignment
            this.steerAngle *= Math.exp(-5.5 * delta);
        }

        // Handbrake (Space) - fast halt
        if (keys['Space']) {
            if (this.speed > 0) {
                this.speed = Math.max(0, this.speed - this.braking * 2.2 * delta);
            } else if (this.speed < 0) {
                this.speed = Math.min(0, this.speed + this.braking * 2.2 * delta);
            }
        }

        // Exit vehicle trigger (E)
        // Ensure standard debounce by key down trigger
    }

    updateCameraFollow(delta) {
        // Smooth camera following behind the vehicle
        // Place camera at a distance of 8 units, height of 3.2 units behind the car's heading
        const backDir = new THREE.Vector3(0, 0, -1).applyAxisAngle(new THREE.Vector3(0, 1, 0), this.rotation).normalize();

        const idealCamPos = this.position.clone()
            .addScaledVector(backDir, 8.5) // behind
            .add(new THREE.Vector3(0, 3.4, 0)); // height

        // Smooth camera interpolations (lerp)
        this.camera.position.lerp(idealCamPos, 8.5 * delta);

        // Look ahead of the vehicle
        const idealLookAt = this.position.clone().add(new THREE.Vector3(0, 1.2, 0))
            .addScaledVector(new THREE.Vector3(0, 0, 1).applyAxisAngle(new THREE.Vector3(0, 1, 0), this.rotation), 3.0);

        this.camera.lookAt(idealLookAt);
    }
}
