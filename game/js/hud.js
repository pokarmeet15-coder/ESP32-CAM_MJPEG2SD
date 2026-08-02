class GameHUD {
    constructor(player, world) {
        this.player = player;
        this.world = world;

        // Dom cache
        this.healthBar = document.getElementById('health-bar');
        this.staminaBar = document.getElementById('stamina-bar');
        this.weaponHud = document.getElementById('weapon-hud');
        this.ammoClip = document.getElementById('ammo-clip');
        this.ammoReserve = document.getElementById('ammo-reserve');
        this.objectiveDesc = document.getElementById('objective-desc');
        this.objectiveProgress = document.getElementById('objective-progress');
        this.promptBox = document.getElementById('interaction-prompt');
        this.promptText = document.getElementById('interaction-text');
        this.crosshair = document.getElementById('crosshair');

        // Minimap canvas
        this.minimapCanvas = document.getElementById('minimap');
        this.minimapCtx = this.minimapCanvas.getContext('2d');
    }

    update(delta, missionManager, elapsedSecs) {
        // --- Stat Bars ---
        if (this.healthBar) {
            this.healthBar.style.width = `${Math.max(0, this.player.health)}%`;
            if (this.player.health < 30) {
                this.healthBar.style.backgroundColor = '#e74c3c'; // red flash if critical
            } else {
                this.healthBar.style.backgroundColor = '#2ecc71'; // standard green
            }
        }
        if (this.staminaBar) {
            this.staminaBar.style.width = `${Math.max(0, this.player.stamina)}%`;
        }

        // --- Weapon Ammo ---
        if (this.player.hasWeapon) {
            this.weaponHud.style.display = 'block';
            if (this.player.isReloading) {
                this.ammoClip.innerText = 'RELOADING';
                this.ammoReserve.innerText = '';
                this.ammoClip.style.fontSize = '14px';
                this.ammoClip.style.color = '#f1c40f';
            } else {
                this.ammoClip.innerText = this.player.ammoInClip;
                this.ammoReserve.innerText = ` / ${this.player.ammoReserve}`;
                this.ammoClip.style.fontSize = '28px';
                this.ammoClip.style.color = '#fff';
            }
        } else {
            this.weaponHud.style.display = 'none';
        }

        // --- Aim Crosshair ---
        if (this.player.isAiming && !this.player.isInVehicle && !this.player.isReloading) {
            this.crosshair.style.display = 'block';
        } else {
            this.crosshair.style.display = 'none';
        }

        // --- Objective details ---
        const activeObj = missionManager.getCurrentObjective();
        if (activeObj) {
            this.objectiveDesc.innerText = activeObj.desc;
            if (activeObj.total > 0) {
                this.objectiveProgress.innerText = `Progress: ${activeObj.current} / ${activeObj.total}`;
                this.objectiveProgress.style.display = 'block';
            } else {
                this.objectiveProgress.style.display = 'none';
            }
        }

        // --- Contextual interaction prompts ---
        this.updateInteractionPrompt(missionManager);

        // --- Minimap Canvas Rendering ---
        this.drawMinimap(missionManager);
    }

    updateInteractionPrompt(missionManager) {
        let activePrompt = null;
        const playerPos = this.player.isInVehicle ? this.player.currentVehicle.position : this.player.position;

        // 1. Check world interactive objects proximity (e.g. gates, weapons crate, data briefcase)
        for (let i = 0; i < this.world.interactiveObjects.length; i++) {
            const obj = this.world.interactiveObjects[i];
            const dist = playerPos.distanceTo(obj.position);
            if (dist < obj.radius) {
                // Special check for gate: only prompt if gate is closed
                if (obj.type === 'gate' && this.world.warehouseGate && this.world.warehouseGate.isOpen) continue;

                // Special check for weapons cache: only prompt if mission says so or we don't have weapon
                if (obj.type === 'weapons_cache' && this.player.hasWeapon) continue;

                activePrompt = {
                    key: 'E',
                    text: obj.promptText,
                    trigger: () => obj.action(missionManager.game)
                };
                break;
            }
        }

        // 2. If no world interactives, check proximity to enter the muscle car (if not already driving)
        if (!activePrompt && !this.player.isInVehicle && missionManager.game.car) {
            const car = missionManager.game.car;
            const distToCar = playerPos.distanceTo(car.position);
            if (distToCar < car.interactionRadius) {
                activePrompt = {
                    key: 'E',
                    text: 'Enter Muscle Car',
                    trigger: () => car.enter()
                };
            }
        }

        // 3. If driving, show prompt to Exit vehicle
        if (!activePrompt && this.player.isInVehicle && this.player.currentVehicle) {
            activePrompt = {
                key: 'E',
                text: 'Exit Vehicle',
                trigger: () => this.player.currentVehicle.exit()
            };
        }

        // Show/Hide prompt DOM
        if (activePrompt) {
            this.promptText.innerText = activePrompt.text;
            this.promptBox.style.display = 'block';
            this.currentActionTrigger = activePrompt.trigger;
        } else {
            this.promptBox.style.display = 'none';
            this.currentActionTrigger = null;
        }
    }

    // Listens to contextual interactions on Key 'E' down
    handleInteraction() {
        if (this.currentActionTrigger) {
            const resultMsg = this.currentActionTrigger();
            // Trigger feedback
            return resultMsg;
        }
        return null;
    }

    drawMinimap(missionManager) {
        const ctx = this.minimapCtx;
        const cw = this.minimapCanvas.width;
        const ch = this.minimapCanvas.height;

        // Clear canvas
        ctx.fillStyle = '#1e1e24';
        ctx.fillRect(0, 0, cw, ch);

        // Grid parameters: map scales 2.5 meters to 1 pixel. Centered on player position
        const centerPos = this.player.isInVehicle ? this.player.currentVehicle.position : this.player.position;
        const zoom = 1.0; // scale factor
        const worldToMinimap = (wx, wz) => {
            const dx = wx - centerPos.x;
            const dz = wz - centerPos.z;
            // 90 degrees rot to align forward heading facing up on minimap
            return {
                x: cw / 2 + (dx * zoom),
                y: ch / 2 + (dz * zoom)
            };
        };

        // Draw streets layout (simplified visual layout)
        ctx.fillStyle = '#2c2c35';
        const roads = [
            { x: 0, z: 0, w: 106, h: 106 }, // center block sidewalk outline
        ];
        // Draw main lanes
        ctx.strokeStyle = '#444';
        ctx.lineWidth = 2;
        ctx.strokeRect(cw/2 - centerPos.x, ch/2 - centerPos.z, 250, 250);

        // Draw central block sidewalk in dark grey
        ctx.fillStyle = '#34495e';
        const cb = worldToMinimap(-55, -55);
        ctx.fillRect(cb.x, cb.y, 110 * zoom, 110 * zoom);

        // Draw some building shapes on map (in light grey)
        ctx.fillStyle = '#7f8c8d';
        const buildings = [
            { x: -30, z: -30, w: 25, d: 25 },
            { x: 30, z: -30, w: 20, d: 25 },
            { x: 30, z: 30, w: 28, d: 22 },
            { x: -30, z: 25, w: 25, d: 30 }, // warehouse
            { x: -100, z: -100, w: 24, d: 24 },
            { x: 100, z: -100, w: 24, d: 24 },
            { x: -100, z: 100, w: 24, d: 24 },
            { x: 100, z: 100, w: 24, d: 24 }
        ];

        buildings.forEach(b => {
            const pt = worldToMinimap(b.x - b.w/2, b.z - b.d/2);
            ctx.fillRect(pt.x, pt.y, b.w * zoom, b.d * zoom);
        });

        // Draw warehouse sliding gate if exists (in red/green line)
        if (this.world.warehouseGate) {
            const gate = this.world.warehouseGate;
            const gpStart = worldToMinimap(-42.5, gate.group.position.z - 3);
            const gpEnd = worldToMinimap(-42.5, gate.group.position.z + 3);
            ctx.strokeStyle = gate.isOpen ? '#2ecc71' : '#e74c3c';
            ctx.lineWidth = 3;
            ctx.beginPath();
            ctx.moveTo(gpStart.x, gpStart.y);
            ctx.lineTo(gpEnd.x, gpEnd.y);
            ctx.stroke();
        }

        // Draw target drones (floating security spheres) as red circle blips
        this.world.targets.forEach(t => {
            const pt = worldToMinimap(t.position.x, t.position.z);
            ctx.fillStyle = '#e74c3c';
            ctx.beginPath();
            ctx.arc(pt.x, pt.y, 3.5, 0, Math.PI * 2);
            ctx.fill();
        });

        // Draw muscle car position (red blip if player is on foot)
        if (!this.player.isInVehicle && missionManager.game.car) {
            const car = missionManager.game.car;
            const pt = worldToMinimap(car.position.x, car.position.z);
            ctx.fillStyle = '#e74c3c';
            ctx.save();
            ctx.translate(pt.x, pt.y);
            ctx.rotate(car.rotation);
            ctx.fillRect(-2.5, -5, 5, 10);
            ctx.restore();
        }

        // Draw Active Waypoint beacon (flashing orange circle)
        const activeWaypoint = missionManager.getCurrentWaypoint();
        if (activeWaypoint) {
            const pt = worldToMinimap(activeWaypoint.x, activeWaypoint.z);

            // Flashing animation pulse
            const pulseScale = 1.0 + Math.abs(Math.sin(Date.now() * 0.007)) * 0.5;

            ctx.strokeStyle = '#f1c40f';
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.arc(pt.x, pt.y, 6.0 * pulseScale, 0, Math.PI * 2);
            ctx.stroke();

            ctx.fillStyle = '#f1c40f';
            ctx.beginPath();
            ctx.arc(pt.x, pt.y, 4.0, 0, Math.PI * 2);
            ctx.fill();

            // Edge-of-minimap arrow marker if off-screen
            const isOffscreen = (pt.x < 10 || pt.x > cw - 10 || pt.y < 10 || pt.y > ch - 10);
            if (isOffscreen) {
                // Constrain arrow to border circle edge
                const centerX = cw / 2;
                const centerY = ch / 2;
                const dirX = pt.x - centerX;
                const dirY = pt.y - centerY;
                const len = Math.sqrt(dirX*dirX + dirY*dirY);

                // radius margin
                const limitRad = cw / 2 - 12;
                const arrowX = centerX + (dirX / len) * limitRad;
                const arrowY = centerY + (dirY / len) * limitRad;

                // Draw arrow pointer
                ctx.fillStyle = '#f1c40f';
                ctx.save();
                ctx.translate(arrowX, arrowY);
                ctx.rotate(Math.atan2(dirY, dirX));

                ctx.beginPath();
                ctx.moveTo(6, 0);
                ctx.lineTo(-4, -5);
                ctx.lineTo(-1, 0);
                ctx.lineTo(-4, 5);
                ctx.closePath();
                ctx.fill();
                ctx.restore();
            }
        }

        // Draw Player position as central blue arrowhead pointing along their camera view heading
        ctx.fillStyle = '#3498db';
        ctx.strokeStyle = '#fff';
        ctx.lineWidth = 1.5;

        ctx.save();
        ctx.translate(cw / 2, ch / 2);

        // Rotate arrow relative to camera yaw (heading)
        const lookAngle = this.player.isInVehicle && this.player.currentVehicle
            ? this.player.currentVehicle.rotation
            : this.player.cameraRotation.y;

        ctx.rotate(-lookAngle + Math.PI); // Adjust coordinate system

        ctx.beginPath();
        ctx.moveTo(0, -6.5); // Tip
        ctx.lineTo(-5.5, 6.5);
        ctx.lineTo(0, 3.2);  // inner indent
        ctx.lineTo(5.5, 6.5);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.restore();

        // Overlay Map Vignette ring outline
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.2)';
        ctx.lineWidth = 5;
        ctx.strokeRect(0, 0, cw, ch);
    }
}
