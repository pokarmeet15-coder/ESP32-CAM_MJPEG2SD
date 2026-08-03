# Unity 3D Car Game Setup Tutorial & Guide (Production-Ready)

Yeh guide aapko aapki Unity Engine mein ek production-ready 3D Car Game set up karne ka step-by-step tareeqa batayegi, jo complete, highly optimized, aur physics-based hai.

Is codebase mein multiple features implemented hain:
- **Realistic driving physics aur handling** (CarController.cs)
- **Visual Car customization** (CarCustomization.cs)
- **Waypoint-following AI** (AICarController.cs)
- **Car Selection & Customization Menu** (CarSelectionMenu.cs)
- **HUD (Speedometer, Tachometer, Inputs, Gears, Lap Tracker)** (HUDController.cs)
- **Open World / Racing Modes & Spawner** (GameManager.cs)

---

## Step 1: Unity Project Setup
1. **Unity Hub** kholien aur ek naya **3D (Urp or Standard)** project create karein (Unity 2021.3 LTS ya newer recommended hai).
2. Is repository se saare scripts (`CarController.cs`, `CarCustomization.cs`, `AICarController.cs`, `CarSelectionMenu.cs`, `HUDController.cs`, `GameManager.cs`) ko apne Unity project ke **Assets/Scripts/** folder mein copy/drag-and-drop karein.

---

## Step 2: Asset Sourcing (Models & Environment)
Aapko free 3D assets acquire karne honge:
1. **3D Cars (BMW Supercar and others):**
   - **Unity Asset Store** par "Free Sports Car" ya "BMW" search karein.
   - Kuch behtareen options: *Sports Car SFX*, *Toyota/BMW free models*, ya Sketchfab/CGTrader se free FBX format files compile karein.
   - Kam se kam **5-6 alag alag supercar models** import karein.
2. **Environment (Track / Open World):**
   - Unity Asset Store se free asset pack import karein jaise *Standard Assets (Standard Environment)*, *Modular Road Kit*, ya *Race Track Pack*.
   - Ek bada Open World terrain ya circuit race track banayein.

---

## Step 3: Preparing the Car Prefabs
Har ek car model ke liye ye steps repeat karein:
1. Model FBX ko Hierarchy mein drag-and-drop karein.
2. **Rigidbody Add Karein:** Car ke main parent root object par **Rigidbody** component add karein. Mass set karein lagbhag `1200` se `1500` kg.
3. **Colliders Setup:**
   - Car body mesh par ek **Box Collider** ya combination of Box Colliders lagayein (Trigger: OFF) taaki proper collisions hon.
   - Ek naya empty GameObject banayein jiska naam `WheelColliders` rakhein.
   - Uske andar 4 child GameObjects banayein (`FL_Collider`, `FR_Collider`, `RL_Collider`, `RR_Collider`) aur har ek par **WheelCollider** component add karein.
   - Inn WheelColliders ki position car ke real wheel meshes ki locations ke mutabiq align karein.
4. **Attach Scripts:**
   - Parent car object par `CarController` aur `CarCustomization` attach karein.
   - `CarController` ke inspecter mein **Wheels** list populate karein. Har element mein WheelCollider aur matching Wheel Mesh transform link karein. `isFront` aur `isLeft` values properly checkbox tick karein.
   - `CarCustomization` ke andar **Car Body Renderer** set karein, aur matching color changers.
   - Agar AI ke liye use karna ho, toh `AICarController` component bhi attach karein (by default isse hum Player prefab par disabled aur AI prefab par enabled rakhte hain).
5. Car object ko assets folder mein drag karke **Prefab** banayein. Har car ke liye ye repeat karein (BMW, SupercarA, SupercarB, etc.).

---

## Step 4: Setting up UI & Canvas
1. Ek **Canvas** add karein. Uske andar do main panels banayein:
   - **SelectionPanel:** Isme "Next Car", "Previous Car", "Customize Color", "Select Wheels", "Select Decals" aur "Select & Play" buttons lagayein.
   - **HUDPanel:** Isme text elements banayein speeds aur gears dikhane ke liye, aur circular/radial images downfill ke sath Engine RPM aur controls display ke liye.
2. Canvas par ek empty GameObject banayein aur usey `HUDController` script assign karein.
3. HUD elements ko `HUDController` inspecter ke slots mein drag-and-drop karein.
4. Canvas par `CarSelectionMenu` script attach karein. **Car Database** populate karein aapke banaye gaye car prefabs, previews, aur stats (handling/speed ratios) ke sath.

---

## Step 5: Scene & GameManager Configuration
1. Scene mein ek empty GameObject banayein aur uska naam `GameManager` rakhein. Ispe `GameManager.cs` script attach karein.
2. **Spawning Points Set Karein:**
   - Ek `PlayerSpawn` Transform create karein road/terrain par.
   - 4-5 `AISpawn` Transforms create karein thode peeche start lines par (Race Mode ke liye).
3. **Waypoints (AI Pathfinding) Setup:**
   - Ek empty gameobject banayein `WaypointHolder` naam ka.
   - Uske child transforms banayein aur unhe road track ke alag-alag turns aur corners par spread karein sequence mein.
   - AI cars automatially inn waypoints ko find karke line-by-line follow karengi aur sharp turns par khud speed break lagayengi.
4. GameManager inspecter mein UI panels, Spawning locations, aur standard CarPrefabs list assign karein.
5. **Camera Setup:** Main Camera par `CameraFollowScript` attach karein (GameManager ke aakhir mein code included hai) aur target khali chhod dein (GameManager automatically runtime par isko current spawn car se attach kar dega).

---

## Step 6: Play & Test!
1. Game play karein.
2. Car Selection menu show hoga. BMW supercar aur doosre options navigate karein.
3. Customization sliders se car ka color dynamically paint karein, alag designs ke wheels swap karein, aur decals toggle karein.
4. **Select & Play** par click karein.
5. Game selected mode (Open World ya Race) ke mutabiq load ho jayega aur standard arrow keys/WASD and Space (handbrake) se car smoothly drive karegi with realistic physics dynamics!
