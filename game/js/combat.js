class CombatSystem {
    constructor(scene) {
        this.scene = scene;
        this.particles = [];
        this.tracers = [];
    }

    // Creates a bullet tracer line from weapon barrel to hit point
    createTracer(from, to) {
        const traceGeo = new THREE.BufferGeometry();
        const vertices = new Float32Array([
            from.x, from.y, from.z,
            to.x, to.y, to.z
        ]);
        traceGeo.setAttribute('position', new THREE.BufferAttribute(vertices, 3));

        // Glowing yellow line representation
        const traceMat = new THREE.LineBasicMaterial({
            color: 0xf1c40f,
            transparent: true,
            opacity: 0.9
        });
        const line = new THREE.Line(traceGeo, traceMat);
        this.scene.add(line);

        this.tracers.push({
            mesh: line,
            life: 0.08 // Fades out very fast
        });
    }

    // Spawn sparks upon hitting solid walls/concrete
    spawnSparks(hitPoint, hitNormal) {
        const count = 10;
        const sparkGeo = new THREE.BoxGeometry(0.08, 0.08, 0.08);
        const sparkMat = new THREE.MeshBasicMaterial({ color: 0xffaa00 });

        for (let i = 0; i < count; i++) {
            const spark = new THREE.Mesh(sparkGeo, sparkMat);
            spark.position.copy(hitPoint);

            // Velocity biased in the direction of the surface normal
            const baseVel = hitNormal ? hitNormal.clone().multiplyScalar(2) : new THREE.Vector3(0, 1, 0);
            const spread = new THREE.Vector3(
                (Math.random() - 0.5) * 4,
                (Math.random() - 0.5) * 4 + 2,
                (Math.random() - 0.5) * 4
            );
            const velocity = baseVel.add(spread);

            this.particles.push({
                mesh: spark,
                velocity: velocity,
                gravity: -12.0,
                life: 0.4, // Lives for 0.4 seconds
                maxLife: 0.4
            });

            this.scene.add(spark);
        }
    }

    // Dynamic gun recoil on player's camera orbit
    applyRecoil(player) {
        // Pop camera pitch upwards and yaw slightly to the left/right
        player.cameraRotation.x += 0.015 + (Math.random() - 0.5) * 0.01;
        player.cameraRotation.y += (Math.random() - 0.5) * 0.012;

        // Visual arm kickback
        if (player.rightArm) {
            player.rightArm.position.z -= 0.15;
            setTimeout(() => {
                if (player.rightArm) player.rightArm.position.z += 0.15;
            }, 50);
        }
    }

    update(delta) {
        // Update bullet tracers
        this.tracers.forEach((t, i) => {
            t.life -= delta;
            if (t.mesh.material) {
                t.mesh.material.opacity = t.life / 0.08;
            }
            if (t.life <= 0) {
                this.scene.remove(t.mesh);
                this.tracers.splice(i, 1);
            }
        });

        // Update spark particles
        this.particles.forEach((p, i) => {
            p.life -= delta;

            // Apply velocities and gravity
            p.velocity.y += p.gravity * delta;
            p.mesh.position.addScaledVector(p.velocity, delta);

            // Spin particles procedurally
            p.mesh.rotation.x += delta * 10;
            p.mesh.rotation.y += delta * 10;

            // Shrink over lifetime
            const scale = p.life / p.maxLife;
            p.mesh.scale.set(scale, scale, scale);

            if (p.life <= 0) {
                this.scene.remove(p.mesh);
                this.particles.splice(i, 1);
            }
        });
    }
}
