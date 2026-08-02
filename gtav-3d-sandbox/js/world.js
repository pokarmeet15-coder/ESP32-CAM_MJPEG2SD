// World Environment module
// Procedurally generates a neighborhood with roads, buildings, streetlights, trees, and a warehouse.
// Also exposes physics/collision bounding boxes for simple character and vehicle colliders.

class WorldManager {
    constructor(scene) {
        this.scene = scene;
        this.colliders = []; // Store AABB bounding boxes of buildings & solid obstacles
        this.interactiveObjects = []; // Store targets or doors/beacons
        this.warehouseCenter = { x: 0, y: 0, z: -180 }; // Warehouse coordinates

        this.generateEnvironment();
    }

    generateEnvironment() {
        // Ground - grass terrain
        const grassGeo = new THREE.PlaneGeometry(1000, 1000);
        const grassMat = new THREE.MeshStandardMaterial({
            color: 0x3b5f25,
            roughness: 0.9,
            metalness: 0.1
        });
        const grass = new THREE.Mesh(grassGeo, grassMat);
        grass.rotation.x = -Math.PI / 2;
        grass.receiveShadow = true;
        this.scene.add(grass);

        // Core grid roads and blocks
        this.createRoadNetwork();
        this.createNeighborhoodBlocks();
        this.createWarehouseArea();
        this.createDecorativeProps();
    }

    createRoadNetwork() {
        const roadMat = new THREE.MeshStandardMaterial({
            color: 0x1c1c1c,
            roughness: 0.7
        });
        const sidewalkMat = new THREE.MeshStandardMaterial({
            color: 0x8c8c8c,
            roughness: 0.8
        });

        // Main North-South boulevard (Width: 30, Length: 500)
        this.addRoadSegment(0, 0.01, 0, 30, 500, roadMat);
        // East-West cross streets (Width: 20)
        this.addRoadSegment(0, 0.01, 100, 500, 20, roadMat);
        this.addRoadSegment(0, 0.01, -100, 500, 20, roadMat);

        // SideWalks alongside roads to add depth
        // NS road sidewalks
        this.addSidewalkSegment(-17, 0.1, 0, 4, 500, sidewalkMat);
        this.addSidewalkSegment(17, 0.1, 0, 4, 500, sidewalkMat);

        // EW roads sidewalks
        this.addSidewalkSegment(0, 0.1, 112, 500, 4, sidewalkMat);
        this.addSidewalkSegment(0, 0.1, 88, 500, 4, sidewalkMat);
        this.addSidewalkSegment(0, 0.1, -112, 500, 4, sidewalkMat);
        this.addSidewalkSegment(0, 0.1, -88, 500, 4, sidewalkMat);
    }

    addRoadSegment(x, y, z, w, l, material) {
        const geo = new THREE.PlaneGeometry(w, l);
        const mesh = new THREE.Mesh(geo, material);
        mesh.rotation.x = -Math.PI / 2;
        mesh.position.set(x, y, z);
        mesh.receiveShadow = true;
        this.scene.add(mesh);
    }

    addSidewalkSegment(x, y, z, w, l, material) {
        const geo = new THREE.BoxGeometry(w, 0.2, l);
        const mesh = new THREE.Mesh(geo, material);
        mesh.position.set(x, y, z);
        mesh.receiveShadow = true;
        this.scene.add(mesh);
    }

    createNeighborhoodBlocks() {
        // Build block clusters of various multi-colored buildings
        const blockCoordinates = [
            // South-East block
            { bx: 50, bz: 50, size: 40 },
            { bx: 100, bz: 50, size: 50 },
            // South-West block
            { bx: -50, bz: 50, size: 45 },
            { bx: -100, bz: 50, size: 40 },
            // North-East block
            { bx: 50, bz: -50, size: 55 },
            { bx: 100, bz: -45, size: 40 },
            // North-West block
            { bx: -50, bz: -50, size: 40 },
            { bx: -100, bz: -50, size: 50 },
        ];

        blockCoordinates.forEach((block, index) => {
            const height = 15 + Math.random() * 25;
            const width = block.size;
            const depth = block.size;

            // Random stylized colors
            const colors = [0x556270, 0x4ECDC4, 0xC7F464, 0xFF6B6B, 0xC44D58, 0x2c3e50, 0x7f8c8d];
            const color = colors[index % colors.length];

            const geo = new THREE.BoxGeometry(width, height, depth);
            const mat = new THREE.MeshStandardMaterial({
                color: color,
                roughness: 0.4,
                metalness: 0.2
            });
            const building = new THREE.Mesh(geo, mat);
            building.position.set(block.bx, height / 2, block.bz);
            building.castShadow = true;
            building.receiveShadow = true;
            this.scene.add(building);

            // Add building windows as visual details
            this.addWindowsToBuilding(building, width, height, depth);

            // Add building collision logic
            const box = new THREE.Box3().setFromObject(building);
            this.colliders.push({
                box: box,
                mesh: building,
                type: 'building'
            });
        });
    }

    addWindowsToBuilding(building, w, h, d) {
        // Simple glowing window geometry blocks attached to building sides
        const winColor = 0xfffae0;
        const winMat = new THREE.MeshBasicMaterial({ color: winColor });
        const winSize = 1.2;

        // Front face windows
        const numCols = Math.floor(w / 6);
        const numRows = Math.floor(h / 5);

        for (let row = 1; row < numRows; row++) {
            for (let col = 0; col < numCols; col++) {
                // Front and back face windows
                if (Math.random() > 0.3) {
                    const winMeshF = new THREE.Mesh(new THREE.PlaneGeometry(winSize, winSize), winMat);
                    winMeshF.position.set(
                        -w/2 + 3 + (col * 6),
                        -h/2 + (row * 5),
                        d/2 + 0.05
                    );
                    building.add(winMeshF);
                }
                if (Math.random() > 0.3) {
                    const winMeshB = new THREE.Mesh(new THREE.PlaneGeometry(winSize, winSize), winMat);
                    winMeshB.rotation.y = Math.PI;
                    winMeshB.position.set(
                        -w/2 + 3 + (col * 6),
                        -h/2 + (row * 5),
                        -d/2 - 0.05
                    );
                    building.add(winMeshB);
                }
            }
        }
    }

    createWarehouseArea() {
        // Warehouse (The final combat region at Z = -180)
        // Set up wide floor, high walls, but keep entrance open
        const whX = this.warehouseCenter.x;
        const whY = 0;
        const whZ = this.warehouseCenter.z;
        const whW = 80;
        const whD = 60;
        const whH = 20;

        // Warehouse Floor
        const floorGeo = new THREE.PlaneGeometry(whW, whD);
        const floorMat = new THREE.MeshStandardMaterial({ color: 0x444444, roughness: 0.9 });
        const floor = new THREE.Mesh(floorGeo, floorMat);
        floor.rotation.x = -Math.PI / 2;
        floor.position.set(whX, 0.05, whZ);
        floor.receiveShadow = true;
        this.scene.add(floor);

        // Warehouse Walls (Back, Left, Right)
        const wallMat = new THREE.MeshStandardMaterial({ color: 0x6e6e6e, roughness: 0.8 });

        // Back Wall
        const backWall = new THREE.Mesh(new THREE.BoxGeometry(whW, whH, 2), wallMat);
        backWall.position.set(whX, whH/2, whZ - whD/2);
        this.scene.add(backWall);
        this.colliders.push({ box: new THREE.Box3().setFromObject(backWall), type: 'wall' });

        // Left Wall
        const leftWall = new THREE.Mesh(new THREE.BoxGeometry(2, whH, whD), wallMat);
        leftWall.position.set(whX - whW/2, whH/2, whZ);
        this.scene.add(leftWall);
        this.colliders.push({ box: new THREE.Box3().setFromObject(leftWall), type: 'wall' });

        // Right Wall
        const rightWall = new THREE.Mesh(new THREE.BoxGeometry(2, whH, whD), wallMat);
        rightWall.position.set(whX + whW/2, whH/2, whZ);
        this.scene.add(rightWall);
        this.colliders.push({ box: new THREE.Box3().setFromObject(rightWall), type: 'wall' });

        // Front Wall with open doorway
        const frontWallLeft = new THREE.Mesh(new THREE.BoxGeometry(whW/3, whH, 2), wallMat);
        frontWallLeft.position.set(whX - whW/3, whH/2, whZ + whD/2);
        this.scene.add(frontWallLeft);
        this.colliders.push({ box: new THREE.Box3().setFromObject(frontWallLeft), type: 'wall' });

        const frontWallRight = new THREE.Mesh(new THREE.BoxGeometry(whW/3, whH, 2), wallMat);
        frontWallRight.position.set(whX + whW/3, whH/2, whZ + whD/2);
        this.scene.add(frontWallRight);
        this.colliders.push({ box: new THREE.Box3().setFromObject(frontWallRight), type: 'wall' });

        // Create some internal obstacle crates within the warehouse
        this.createCrate(whX - 20, 2, whZ - 10, 4);
        this.createCrate(whX + 20, 3, whZ + 10, 6);
        this.createCrate(whX - 5, 2.5, whZ - 20, 5);
        this.createCrate(whX + 15, 2, whZ - 15, 4);
    }

    createCrate(x, size, z, sizeH) {
        const geo = new THREE.BoxGeometry(size, sizeH || size, size);
        const mat = new THREE.MeshStandardMaterial({ color: 0x8B5A2B, roughness: 0.9 });
        const crate = new THREE.Mesh(geo, mat);
        crate.position.set(x, (sizeH || size)/2, z);
        crate.castShadow = true;
        crate.receiveShadow = true;
        this.scene.add(crate);

        this.colliders.push({
            box: new THREE.Box3().setFromObject(crate),
            type: 'crate'
        });
    }

    createDecorativeProps() {
        // Spawn trees & streetlights to populate roads and grass blocks
        const treePositions = [
            { x: -22, z: 40 }, { x: -22, z: -40 },
            { x: 22, z: 40 }, { x: 22, z: -40 },
            { x: -22, z: 150 }, { x: 22, z: 150 },
            { x: -22, z: -150 }, { x: 22, z: -150 },
            { x: -60, z: -10 }, { x: 60, z: -10 }
        ];

        treePositions.forEach(pos => {
            this.createTree(pos.x, pos.z);
        });

        // Add boundary invisible barriers to stop player/vehicle from falling off world
        this.createBoundaryWalls();
    }

    createTree(x, z) {
        const treeGroup = new THREE.Group();
        treeGroup.position.set(x, 0, z);

        // Trunk
        const trunkGeo = new THREE.CylinderGeometry(0.4, 0.6, 5, 8);
        const trunkMat = new THREE.MeshStandardMaterial({ color: 0x5c4033, roughness: 0.9 });
        const trunk = new THREE.Mesh(trunkGeo, trunkMat);
        trunk.position.y = 2.5;
        trunk.castShadow = true;
        treeGroup.add(trunk);

        // Foliage
        const leavesGeo = new THREE.SphereGeometry(2.5, 8, 8);
        const leavesMat = new THREE.MeshStandardMaterial({ color: 0x1d5e23, roughness: 0.8 });
        const leaves = new THREE.Mesh(leavesGeo, leavesMat);
        leaves.position.y = 5.5;
        leaves.castShadow = true;
        treeGroup.add(leaves);

        this.scene.add(treeGroup);

        // Simple cylinder-based collision logic for trees
        const treeBox = new THREE.Box3().setFromObject(trunk);
        this.colliders.push({
            box: treeBox,
            type: 'tree'
        });
    }

    createBoundaryWalls() {
        // Invisible barrier meshes to keep player inside game arena
        const barrierMat = new THREE.MeshBasicMaterial({ visible: false });
        const size = 500;

        // North
        const nWall = new THREE.Mesh(new THREE.BoxGeometry(size, 50, 10), barrierMat);
        nWall.position.set(0, 25, -size/2);
        this.scene.add(nWall);
        this.colliders.push({ box: new THREE.Box3().setFromObject(nWall), type: 'barrier' });

        // South
        const sWall = new THREE.Mesh(new THREE.BoxGeometry(size, 50, 10), barrierMat);
        sWall.position.set(0, 25, size/2);
        this.scene.add(sWall);
        this.colliders.push({ box: new THREE.Box3().setFromObject(sWall), type: 'barrier' });

        // West
        const wWall = new THREE.Mesh(new THREE.BoxGeometry(10, 50, size), barrierMat);
        wWall.position.set(-size/2, 25, 0);
        this.scene.add(wWall);
        this.colliders.push({ box: new THREE.Box3().setFromObject(wWall), type: 'barrier' });

        // East
        const eWall = new THREE.Mesh(new THREE.BoxGeometry(10, 50, size), barrierMat);
        eWall.position.set(size/2, 25, 0);
        this.scene.add(eWall);
        this.colliders.push({ box: new THREE.Box3().setFromObject(eWall), type: 'barrier' });
    }

    // Check custom collision between a bounding box and all world objects.
    // Returns contact details or null.
    checkCollisions(entityBox) {
        for (let i = 0; i < this.colliders.length; i++) {
            const collider = this.colliders[i];
            if (collider.box.intersectsBox(entityBox)) {
                return collider;
            }
        }
        return null;
    }
}
