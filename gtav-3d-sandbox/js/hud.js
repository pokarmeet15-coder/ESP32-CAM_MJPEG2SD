// HUD Updates, stats binding, and secondary 2D Radar/Minimap rendering logic.
// Simulates a GTA-style radar tracking player positions, vehicle direction,
// and current glowing active mission waypoints.

class HUDManager {
    constructor(player, vehicle, missionManager, combatSystem) {
        this.player = player;
        this.vehicle = vehicle;
        this.missionManager = missionManager;
        this.combatSystem = combatSystem;

        // Minimap / Radar 2D canvas initialization
        this.canvas = document.getElementById('minimap-canvas');
        this.ctx = this.canvas.getContext('2d');

        // Reference HUD labels
        this.hudHealth = document.getElementById('health-bar');
        this.hudArmor = document.getElementById('armor-bar');
        this.hudWeapon = document.getElementById('weapon-name');
        this.hudAmmoClip = document.getElementById('ammo-clip');
        this.hudAmmoReserve = document.getElementById('ammo-reserve');
        this.promptEl = document.getElementById('interaction-prompt');
    }

    update(deltaTime, inVehicle = false) {
        // 1. Update Player HP and Armor stat bars
        this.hudHealth.style.width = `${Math.max(0, this.player.health)}%`;
        this.hudArmor.style.width = `${Math.max(0, this.player.armor)}%`;

        // 2. Update weapon clip and reserve values
        if (this.combatSystem.isReloading) {
            this.hudAmmoClip.innerText = "RELOAD";
        } else {
            this.hudAmmoClip.innerText = this.combatSystem.ammoClip;
        }
        this.hudAmmoReserve.innerText = this.combatSystem.ammoReserve;

        // 3. Render circular 2D GPS Radar Minimap
        this.drawMinimap(inVehicle);
    }

    drawMinimap(inVehicle) {
        const ctx = this.ctx;
        const width = this.canvas.width;
        const height = this.canvas.height;
        const cx = width / 2;
        const cy = height / 2;

        // Clear canvas
        ctx.fillStyle = '#1e1e1e';
        ctx.fillRect(0, 0, width, height);

        // Define tracking variables
        const activePos = inVehicle ? this.vehicle.position : this.player.position;
        // Map angle representation: GTA V rotating compass style
        const viewAngle = inVehicle ? this.vehicle.angle : this.player.cameraYaw;

        // Draw basic layout of neighborhood roads as scaled relative offsets
        ctx.save();
        ctx.translate(cx, cy);
        ctx.rotate(-viewAngle); // Rotates world relative to player's looking heading

        const scale = 0.65; // map scale factor (units to pixels)

        // Draw central boulevard road (NS)
        ctx.fillStyle = '#3a3a3a';
        ctx.fillRect(-15 * scale, -250 * scale - activePos.z * scale, 30 * scale, 500 * scale);

        // Draw EW cross streets
        // Road at Z = 100
        ctx.fillRect(-250 * scale - activePos.x * scale, (100 - activePos.z) * scale - 10 * scale, 500 * scale, 20 * scale);
        // Road at Z = -100
        ctx.fillRect(-250 * scale - activePos.x * scale, (-100 - activePos.z) * scale - 10 * scale, 500 * scale, 20 * scale);

        // Draw buildings as static gray blocks
        ctx.fillStyle = '#555555';
        const blockPositions = [
            { x: 50, z: 50, size: 40 },
            { x: 100, z: 50, size: 50 },
            { x: -50, z: 50, size: 45 },
            { x: -100, z: 50, size: 40 },
            { x: 50, z: -50, size: 55 },
            { x: 100, z: -45, size: 40 },
            { x: -50, z: -50, size: 40 },
            { x: -100, z: -50, size: 50 },
        ];

        blockPositions.forEach(b => {
            const rx = (b.x - activePos.x) * scale;
            const rz = (b.z - activePos.z) * scale;
            const size = b.size * scale;
            ctx.fillRect(rx - size/2, rz - size/2, size, size);
        });

        // Draw Warehouse area (Combat sector at Z = -180)
        ctx.fillStyle = '#cc5533';
        const whRx = (0 - activePos.x) * scale;
        const whRz = (-180 - activePos.z) * scale;
        ctx.fillRect(whRx - 40 * scale, whRz - 30 * scale, 80 * scale, 60 * scale);

        // Draw active destination mission waypoint if valid
        const nextWaypoint = this.getActiveWaypoint();
        if (nextWaypoint) {
            const wx = (nextWaypoint.x - activePos.x) * scale;
            const wz = (nextWaypoint.z - activePos.z) * scale;

            // Draw waypoint blip (flashing circle/star)
            ctx.fillStyle = this.getWaypointColor();
            ctx.beginPath();
            ctx.arc(wx, wz, 7, 0, Math.PI * 2);
            ctx.fill();
            ctx.strokeStyle = '#ffffff';
            ctx.lineWidth = 1.5;
            ctx.stroke();
        }

        ctx.restore();

        // Draw Player position (fixed in center of map)
        ctx.save();
        ctx.translate(cx, cy);

        // Draw elegant GTA white/colored cursor triangle arrow pointing forward
        ctx.fillStyle = inVehicle ? '#2997e6' : '#ffffff'; // blue triangle when inside sports car
        ctx.strokeStyle = '#000000';
        ctx.lineWidth = 2;

        ctx.beginPath();
        ctx.moveTo(0, -9); // Point
        ctx.lineTo(-7, 7); // Left corner
        ctx.lineTo(0, 3);  // Center dip
        ctx.lineTo(7, 7);  // Right corner
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        ctx.restore();

        // Draw stylish compass indicator ring
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.15)';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(cx, cy, cx - 4, 0, Math.PI * 2);
        ctx.stroke();
    }

    getActiveWaypoint() {
        const stages = this.missionManager.STAGES;
        const current = this.missionManager.currentStage;
        const pos = this.missionManager.positions;

        switch (current) {
            case stages.CALL:
                return pos.introBeacon;
            case stages.DRIVE_TO_CACHE:
            case stages.RETRIEVE_WEAPON:
                return pos.weaponCache;
            case stages.INFILTRATE:
            case stages.ELIMINATE_DRONES:
            case stages.CONTRABAND:
                return new THREE.Vector3(0, 0, -180); // Warehouse center coordinates
            case stages.SAFEOUT:
                return pos.safehouse;
            default:
                return null;
        }
    }

    getWaypointColor() {
        const stages = this.missionManager.STAGES;
        const current = this.missionManager.currentStage;

        switch (current) {
            case stages.DRIVE_TO_CACHE:
                return '#2997e6'; // blue waypoint for car objective
            case stages.INFILTRATE:
                return '#cc1111'; // red waypoint for dangerous infiltration
            case stages.SAFEOUT:
                return '#39d353'; // green waypoint for escape safehouse
            default:
                return '#f0c030'; // yellow waypoint for walk/interact objective
        }
    }

    showPrompt(text) {
        this.promptEl.innerHTML = text;
        this.promptEl.classList.remove('hidden');
    }

    hidePrompt() {
        this.promptEl.classList.add('hidden');
    }
}
