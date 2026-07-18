# 🎮 GTA: PADMANABHANAGAR — Complete Development Roadmap

> **An open-world Grand Theft Auto experience set in Padmanabhanagar, Bengaluru, India**
> Built with React Three Fiber, Three.js, Zustand, Vite & Supabase

---

## 📋 Table of Contents

1. [Project Overview](#-project-overview)
2. [Current State (v0.1)](#-current-state-v01---what-exists-today)
3. [Phase 1 — Fix Camera & Player Controls](#-phase-1--fix-camera--player-controls-critical)
4. [Phase 2 — Drivable Vehicles](#-phase-2--drivable-vehicles)
5. [Phase 3 — Authentic Padmanabhanagar Environment](#-phase-3--authentic-padmanabhanagar-environment)
6. [Phase 4 — Performance Optimization](#-phase-4--performance-optimization)
7. [Phase 5 — Mission System](#-phase-5--mission-system)
8. [Phase 6 — NPC Pedestrians & Traffic AI](#-phase-6--npc-pedestrians--traffic-ai)
9. [Phase 7 — Police & Wanted System](#-phase-7--police--wanted-system)
10. [Phase 8 — Weapon & Combat System](#-phase-8--weapon--combat-system)
11. [Phase 9 — Economy, Properties & Shops](#-phase-9--economy-properties--shops)
12. [Phase 10 — Day/Night Cycle & Weather](#-phase-10--daynight-cycle--weather)
13. [Phase 11 — Audio, Music & Radio](#-phase-11--audio-music--radio)
14. [Phase 12 — Interior Spaces](#-phase-12--interior-spaces)
15. [Phase 13 — Cutscenes & Storytelling](#-phase-13--cutscenes--storytelling)
16. [Phase 14 — Multiplayer](#-phase-14--multiplayer)
17. [Phase 15 — Mobile & Gamepad Support](#-phase-15--mobile--gamepad-support)
18. [Technical Architecture](#-technical-architecture)
19. [Asset Pipeline](#-asset-pipeline)
20. [Performance Targets](#-performance-targets)

---

## 🌍 Project Overview

**GTA: Padmanabhanagar** is a browser-based 3D open-world game that recreates the Padmanabhanagar neighborhood of Bengaluru, Karnataka, India as an interactive GTA-style experience. The game uses real geographic data from OpenStreetMap (OSM) and Google Maps APIs to reconstruct actual streets, buildings, and landmarks.

### Tech Stack

| Layer | Technology |
|-------|-----------|
| **3D Engine** | Three.js + React Three Fiber |
| **UI Framework** | React 19 |
| **State Management** | Zustand |
| **Build Tool** | Vite 6 |
| **Database** | Supabase (PostgreSQL + PostGIS) |
| **Map Data** | OpenStreetMap Overpass API |
| **Textures** | Google Street View API + Procedural Generation |
| **3D Models** | GLTF/GLB format |
| **Language** | TypeScript |

### Map Coverage

```
Bounding Box:
  North: 12.9255° N
  South: 12.9038° N
  East:  77.5670° E
  West:  77.5458° E

Area: ~2.4 km × ~1.6 km ≈ 3.84 km²
Location: Padmanabhanagar, Bengaluru South, Karnataka, India
```

---

## 📦 Current State (v0.1) — What Exists Today

### ✅ Completed Features

| Feature | Status | Details |
|---------|--------|---------|
| OSM Data Ingestion | ✅ Done | Buildings, roads, trees fetched from Overpass API |
| Supabase Database | ✅ Done | Full schema with buildings, roads, vegetation, game_objects, textures |
| 3D Building Rendering | ✅ Done | Extruded shapes from OSM polygons with procedural facade textures |
| Road Network | ✅ Done | Ribbon geometry roads with curbs and sidewalks |
| Vegetation (Trees) | ✅ Done | Coconut palms and deciduous trees from OSM data |
| Utility Poles & Wires | ✅ Done | Electric poles with sagging wires along roads |
| Player Character | ✅ Done | `human.glb` model loaded and rendered |
| GTA HUD | ✅ Done | Health bar, wanted stars (☆), cash (₹), minimap radar |
| WASTED Screen | ✅ Done | Death overlay with hospital fee deduction |
| Keyboard Controls | ✅ Done | WASD movement, Shift sprint, Space jump, F punch |
| Collision Detection | ✅ Done | Building collision with damage and knockback |
| Fall Damage | ✅ Done | Physics-based fall damage when landing from height |
| Wanted Level | ✅ Done | Increments on offensive actions (punching, crashing) |
| Creator Mode | ✅ Done | Edit buildings, spawn objects via UI |
| Street View Textures | ✅ Done | First 10 buildings have Google Street View facades |
| Minimap Radar | ✅ Done | Vector-drawn road network centered on player |
| LOD Culling | ✅ Done | Buildings/roads/trees hidden beyond 250m radius |
| Sky & Environment | ✅ Done | Sky dome + city environment map |

### ❌ Known Issues (To Fix)

| Issue | Severity | Root Cause |
|-------|----------|-----------|
| Camera moves instead of player | 🔴 Critical | `OrbitControls` hijacks keyboard input |
| Environment looks generic | 🟡 Medium | Procedural textures lack Indian character |
| No vehicles to drive | 🟡 Medium | GLB models exist but aren't in the scene |
| Performance drops with many buildings | 🟡 Medium | Individual meshes instead of instanced rendering |
| Arrow keys don't work | 🔴 Critical | `key.toLowerCase()` doesn't match `"ArrowUp"` correctly |

### 📂 Available 3D Models

| Model | File | Size |
|-------|------|------|
| Player Character | `human.glb` | 1.4 MB |
| BMW M3 (NFS Most Wanted) | `bmw_m3_need_for_speed_most_wanted.glb` | 24.5 MB |
| Auto Rickshaw (Green) | `auto_rickshaw_green.glb` | 2.0 MB |
| BMTC Bus | `bmtc-bus-pnagar.glb` | 1.5 MB |
| Padmanabhanagar Terrain | `padmanabhnagar.glb` | 10.0 MB |
| Greater Area Terrain | `greaterpadmanabhnagar.glb` | 104 MB |

---

## 🔧 Phase 1 — Fix Camera & Player Controls (CRITICAL)

> **Priority:** 🔴 MUST FIX FIRST
> **Estimated Effort:** 4-6 hours
> **Difficulty:** ⭐⭐

### Problems

1. `OrbitControls` from `@react-three/drei` intercepts all keyboard and mouse input
2. When `thirdMode` is true, `OrbitControls` still renders and captures events
3. Arrow key detection is broken — `e.key` for arrow keys is `"ArrowUp"` not `"arrowup"`
4. Camera follow lerp is too slow (0.1 factor), causing disconnected feel
5. No smooth rotation — player snaps instead of turning

### Solution

```
Car.tsx Changes:
├── Remove OrbitControls completely
├── Fix arrow key detection (use e.code instead of e.key)
├── Implement proper third-person chase camera:
│   ├── Camera offset: (0, 5, 10) behind player
│   ├── Lerp factor: 0.15 for smooth follow
│   ├── Look-at target: player position + (0, 1.5, 0)
│   └── Mouse X controls player rotation (not camera orbit)
├── Add smooth character rotation with quaternion slerp
├── Auto-engage pointer lock on first click
└── Show crosshair in center when pointer locked
```

### Controls Mapping (GTA Style)

| Key | Action |
|-----|--------|
| `W` / `↑` | Move forward |
| `S` / `↓` | Move backward |
| `A` / `←` | Strafe left |
| `D` / `→` | Strafe right |
| `Shift` | Sprint (2.4x speed) |
| `Space` | Jump |
| `F` | Enter/Exit vehicle, Punch (when no vehicle nearby) |
| `Mouse Move` | Look around (rotates player) |
| `Left Click` | Punch / Shoot (when armed) |
| `Scroll Wheel` | Zoom camera in/out |
| `Escape` | Release mouse lock / Pause |

### Files Modified

- `src/three/Car.tsx` — Complete rewrite of controls and camera
- `src/three/Space.tsx` — Remove OrbitControls references

---

## 🚗 Phase 2 — Drivable Vehicles

> **Priority:** 🟡 HIGH
> **Estimated Effort:** 8-12 hours
> **Difficulty:** ⭐⭐⭐

### Vehicle Specifications

| Vehicle | Model | Max Speed | Acceleration | Handling | Turn Radius | Seats |
|---------|-------|-----------|-------------|----------|-------------|-------|
| **BMW M3** | `bmw.glb` | 80 units | Fast | Tight | Small | 4 |
| **Auto Rickshaw** | `auto.glb` | 40 units | Medium | Wobbly | Medium | 3 |
| **BMTC Bus** | `bus.glb` | 30 units | Slow | Heavy | Large | 40 |

### Spawn Locations (Real Padmanabhanagar Coordinates)

| Vehicle | Location | Lat | Lng |
|---------|----------|-----|-----|
| BMW M3 | Near Padmanabhanagar Bus Stand | 12.9150 | 77.5560 |
| Auto Rickshaw #1 | Uttarahalli Main Road | 12.9120 | 77.5530 |
| Auto Rickshaw #2 | ISRO Layout Junction | 12.9180 | 77.5580 |
| BMTC Bus | Padmanabhanagar Bus Depot | 12.9100 | 77.5500 |
| Auto Rickshaw #3 | Near Big Bazaar | 12.9200 | 77.5600 |

### Vehicle Mechanics

```
Vehicle System Architecture:
├── Vehicles.tsx (New Component)
│   ├── VehicleModel — Loads and renders GLB at spawn point
│   ├── VehicleProximityDetector — Shows "Press F" when player is near
│   ├── VehicleDriving — Handles acceleration, steering, braking
│   └── VehicleCamera — Wider chase camera for vehicles
│
├── State Management (carStore.ts)
│   ├── isInVehicle: boolean
│   ├── currentVehicleId: string | null
│   ├── vehicleType: 'bmw' | 'auto' | 'bus' | null
│   ├── vehicleSpeed: number
│   └── vehiclePositions: Map<string, Vector3>
│
└── Vehicle Physics
    ├── Steering: Rotation-based (not strafing)
    ├── Acceleration: Gradual with vehicle-specific curves
    ├── Braking: S key = brake/reverse
    ├── Collision: Bounce off buildings with damage
    ├── Handbrake: Space key = drift/handbrake
    └── Exit: F key = character exits at driver door position
```

### Vehicle Driving Controls (Different from On-Foot)

| Key | Action (In Vehicle) |
|-----|-------------------|
| `W` / `↑` | Accelerate |
| `S` / `↓` | Brake / Reverse |
| `A` / `←` | Steer Left |
| `D` / `→` | Steer Right |
| `Space` | Handbrake / Drift |
| `F` | Exit Vehicle |
| `Mouse` | Look around (camera only, not steering) |

### HUD Changes When Driving

- Show speedometer (km/h) in bottom-right
- Show vehicle name and condition bar
- Hide "on-foot" control hints
- Wider camera FOV (100° vs 90°)

---

## 🏘️ Phase 3 — Authentic Padmanabhanagar Environment

> **Priority:** 🟡 HIGH
> **Estimated Effort:** 12-16 hours
> **Difficulty:** ⭐⭐⭐

### 3.1 Building Improvements

#### Indian Architectural Style Procedural Textures

```
Building Types & Visual Treatment:
├── Residential (majority)
│   ├── 2-3 story houses with balconies
│   ├── Warm pastel walls (cream, peach, mint green)
│   ├── Window grills pattern (black iron bars)
│   ├── Terrace water tank on roof
│   └── Compound wall with gate
│
├── Commercial / Shops
│   ├── Ground floor: Wide shop fronts with colored shutters
│   ├── Colorful signboards (Kannada + English text)
│   ├── Awnings / sunshades over walkway
│   ├── "BENGALURU BAZAAR", "CHAI POINT", "MEDICALS"
│   └── Neon-style sign outlines
│
├── Apartments (4+ floors)
│   ├── Modern flat facade with glass balconies
│   ├── Building name board at entrance
│   ├── Parking area at ground level
│   ├── Solar water heaters on roof
│   └── Clothes drying lines on balconies
│
├── Temples
│   ├── Gopuram (tower) roof structure
│   ├── Yellow/orange walls
│   ├── Temple bells and lamp posts
│   └── Flagpole at entrance
│
└── Government Buildings
    ├── Red/maroon color scheme
    ├── "BBMP" or "BDA" signage
    └── Flat institutional design
```

#### Street View Integration Enhancement

- Increase from 10 → 50 buildings with Street View facades
- Prioritize named buildings and landmarks
- Use 4 headings (0°, 90°, 180°, 270°) for 4-sided texture mapping
- Cache all textures in Supabase `texture_library`

### 3.2 Road Network Improvements

```
Road Types & Visual Treatment:
├── Primary Roads (e.g., Uttarahalli Main Road)
│   ├── 4-lane width with center median
│   ├── Yellow center line marking
│   ├── White lane dividers
│   ├── Speed bumps near schools/hospitals
│   └── Median with plants/dividers
│
├── Secondary Roads
│   ├── 2-lane with painted center line
│   ├── Potholes texture (procedural roughness)
│   └── Side drainage channels
│
├── Residential Streets
│   ├── Narrow single-lane roads
│   ├── No lane markings
│   ├── Parked vehicles (static meshes)
│   └── Speed bumps every 100m
│
└── Cross Roads / Junctions
    ├── Traffic signal posts
    ├── Zebra crossing markings
    ├── Turn arrows painted on road
    └── Roundabouts where applicable
```

### 3.3 Street Furniture & Props

| Prop | Placement | Count |
|------|-----------|-------|
| Street lights | Every 20m along primary roads | ~200 |
| Bus stop shelters | At actual BMTC bus stop locations | 8-12 |
| Dustbins (green/blue) | Near shops and junctions | ~50 |
| Auto rickshaw stands | Triangular yellow signs | 5-8 |
| Road name signs | At every intersection | ~30 |
| Traffic signals | At major junctions | 6-10 |
| Electric transformers | On specific utility poles | ~15 |
| Banyan/Peepal trees | Near temples and junctions | 10-15 |
| Flower vendors | Outside temples | 3-5 |
| Tea stall carts | Along busy roads | 5-8 |
| BBMP garbage trucks | Parked at specific locations | 2-3 |

### 3.4 Terrain & Ground

```
Current:  Flat beige plane (#d4c5a9)
Improved: Red laterite soil (#c4713b) — authentic Bengaluru earth color
          + Grass patches in parks
          + Concrete in commercial zones
          + Mud patches in construction areas
```

### 3.5 Padmanabhanagar Landmarks

These real locations should be recognizable in-game:

| Landmark | Type | Approximate Location |
|----------|------|---------------------|
| Padmanabhanagar Bus Stand | Transit Hub | 12.9150, 77.5565 |
| ISRO Layout | Residential Area | 12.9180, 77.5580 |
| Banashankari Temple (nearby) | Temple | 12.9226, 77.5555 |
| Government School | Education | 12.9130, 77.5540 |
| Padmanabhanagar Post Office | Government | 12.9145, 77.5560 |
| Big Bazaar / D-Mart | Shopping | 12.9200, 77.5605 |
| BDA Complex | Commercial | 12.9160, 77.5575 |
| Parks and Playgrounds | Recreation | Various |

### 3.6 Minimap Enhancement

```
Current:  Vector-drawn road lines on dark background
Improved: 
├── Background: Actual OSM tile image of Padmanabhanagar
├── Player indicator: Animated rotating arrow (red)
├── Vehicle blips: Blue dots for nearby vehicles
├── Mission markers: Yellow/green blips
├── North indicator: "N" compass marker
├── Street names: Visible on hover
└── Zoom: Scroll to zoom minimap in/out
```

---

## ⚡ Phase 4 — Performance Optimization

> **Priority:** 🟡 HIGH
> **Estimated Effort:** 6-8 hours
> **Difficulty:** ⭐⭐⭐

### Current Performance Issues

| Problem | Impact | Solution |
|---------|--------|---------|
| Each tree is a separate mesh | 200+ draw calls | InstancedMesh for all trees |
| Each utility pole is separate | 300+ draw calls | InstancedMesh for poles |
| Per-building `useFrame` for LOD | CPU overhead | Single scene-level culling pass |
| Road ribbons are individual meshes | 150+ draw calls | Merge nearby road geometries |
| Building facade textures recreated | Memory waste | Texture atlas system |
| `new THREE.Line()` in render | Creates objects every frame | Memoize with useMemo |

### Optimization Strategy

```
Rendering Budget (Target 60 FPS):
├── Draw Calls: < 200 total (currently ~800+)
├── Triangles: < 500K visible at any time
├── Textures: < 200MB GPU memory
└── JavaScript frame time: < 8ms

Techniques:
├── InstancedMesh
│   ├── Trees → 1 draw call (was ~100)
│   ├── Utility Poles → 1 draw call (was ~200)
│   ├── Street Lights → 1 draw call
│   └── Street Props → 1-2 draw calls
│
├── Geometry Merging
│   ├── Merge road segments by type
│   ├── Merge sidewalks into single mesh
│   ├── Merge curbs into single mesh
│   └── Use BufferGeometryUtils.mergeGeometries()
│
├── Level of Detail (LOD)
│   ├── 0-50m:   Full detail (textured, shadows)
│   ├── 50-150m: Medium detail (simplified, no shadows)
│   ├── 150-300m: Low detail (flat colored boxes)
│   └── 300m+:   Culled (invisible)
│
├── Frustum Culling
│   ├── Only render objects in camera's field of view
│   ├── Use Three.js built-in frustum culling (already enabled)
│   └── Add octree spatial index for fast queries
│
├── Texture Optimization
│   ├── Generate texture atlases (combine multiple into one)
│   ├── Use compressed textures (KTX2/Basis Universal)
│   ├── Mipmap generation for distant buildings
│   └── Lazy-load Street View textures only when near
│
└── Asset Loading
    ├── Lazy-load vehicle GLBs (only when player is within 50m)
    ├── Progressive terrain loading (chunks around player)
    ├── Web Workers for heavy computation
    └── Suspense boundaries for loading states
```

---

## 📜 Phase 5 — Mission System

> **Priority:** 🟢 MEDIUM
> **Estimated Effort:** 20-30 hours
> **Difficulty:** ⭐⭐⭐⭐

### Mission Types

#### 1. Story Missions (Main Questline)

```
Story Arc: "Rise of the Padmanabhanagar Don"

Chapter 1: The Newcomer
├── M1.1: "First Day" — Walk to the bus stand, learn controls
├── M1.2: "Wheels Up" — Find and drive the auto rickshaw
├── M1.3: "The Delivery" — Deliver a package across the area
└── M1.4: "Trouble Brewing" — First confrontation, learn combat

Chapter 2: Making Connections
├── M2.1: "Tea Time" — Meet contact at chai shop
├── M2.2: "The Race" — Win a street race in the BMW
├── M2.3: "Bus Route" — Drive BMTC bus route without crashing
└── M2.4: "Protection Money" — Collect from 3 shops

Chapter 3: Turf Wars
├── M3.1: "New Territory" — Claim ISRO Layout
├── M3.2: "The Chase" — Escape police pursuit
├── M3.3: "Big Score" — Rob the BDA Complex
└── M3.4: "The Don" — Final confrontation
```

#### 2. Side Missions (Repeatable)

| Mission Type | Description | Reward |
|-------------|-------------|--------|
| **Auto Driver** | Pick up and drop passengers | ₹500-2,000 per ride |
| **Bus Route** | Follow the BMTC route, stop at all stops | ₹5,000 per route |
| **Street Race** | Timed checkpoint races | ₹10,000-50,000 |
| **Delivery Boy** | Time-limited package delivery | ₹1,000-5,000 |
| **Vigilante** | Chase and stop criminals | ₹3,000 + reduced wanted |
| **Taxi Service** | Drive people between landmarks | ₹800-3,000 |
| **Garbage Collection** | Drive BBMP truck on route | ₹2,000 per route |

#### 3. Random Events

- Car accidents on roads (help or loot)
- Pedestrian being chased by thieves
- Police checkpoints (stop or flee)
- Temple festivals (crowd events)
- BMTC bus breaking down (fix or ignore)

### Mission System Architecture

```
src/
├── missions/
│   ├── MissionManager.ts      — Central mission controller
│   ├── MissionTypes.ts        — Mission type definitions
│   ├── MissionUI.tsx          — Mission HUD (objectives, waypoints)
│   ├── MissionGiver.tsx       — NPC that triggers missions (3D)
│   ├── Waypoint.tsx           — 3D waypoint marker component
│   ├── CheckpointRing.tsx     — Drive-through checkpoint
│   └── missions/
│       ├── story_chapter1.ts  — Chapter 1 mission definitions
│       ├── story_chapter2.ts  — Chapter 2 mission definitions
│       ├── side_auto_driver.ts
│       ├── side_bus_route.ts
│       └── side_street_race.ts
│
├── state/
│   └── missionStore.ts        — Mission progress, active mission, objectives
│
└── ui/
    ├── MissionBriefing.tsx     — Full-screen mission accept/decline UI
    ├── MissionComplete.tsx     — Mission reward screen
    └── MissionTracker.tsx      — Active objectives sidebar
```

### Mission HUD Elements

```
┌──────────────────────────────────────────────────────────┐
│                                              ₹ 1,524,800 │
│                                              ❤ ████████  │
│                                              ☆☆☆☆☆      │
│                                                          │
│  📋 MISSION: The Delivery                                │
│  └─ Drive to BDA Complex (450m →)                       │
│                                                          │
│                                                          │
│                         [PLAYER]                         │
│                                                          │
│                                                          │
│                                                          │
│  ┌────────┐                                              │
│  │ RADAR  │                             ⏱ 02:34         │
│  │  ◆→●  │                                              │
│  └────────┘                                              │
└──────────────────────────────────────────────────────────┘

Legend:
◆ = Player position on radar
● = Mission objective marker
→ = Direction indicator
⏱ = Time remaining (for timed missions)
```

---

## 🚶 Phase 6 — NPC Pedestrians & Traffic AI

> **Priority:** 🟢 MEDIUM
> **Estimated Effort:** 25-35 hours
> **Difficulty:** ⭐⭐⭐⭐⭐

### Pedestrian System

```
NPC Types:
├── Regular Pedestrians (walk on sidewalks)
│   ├── Office workers (formal clothing)
│   ├── Students (uniform)
│   ├── Elderly (slow walking)
│   └── Vendors (stationary, near shops)
│
├── Special NPCs
│   ├── Mission Givers (marked with icon above head)
│   ├── Shop Owners (inside shops, can interact)
│   ├── Police Officers (patrol, respond to crimes)
│   └── Auto Drivers (standing near auto stands)
│
└── Crowd Events
    ├── Morning rush (more pedestrians on main roads)
    ├── Temple crowd (near temples during evening)
    ├── Market crowd (near shops during afternoon)
    └── Night (very few pedestrians)
```

### Pedestrian AI Behavior

```
State Machine:
├── IDLE — Standing, waiting
├── WALKING — Following sidewalk path
├── CROSSING — Crossing road at zebra crossing
├── FLEEING — Running away from danger (gunshots, crashes)
├── REACTING — Looking at nearby events
└── INTERACTING — Talking to player

Pathfinding:
├── Pre-computed navigation mesh from road/sidewalk geometry
├── A* pathfinding between waypoints
├── Collision avoidance between NPCs
└── Road crossing only at designated points
```

### Traffic AI

```
Vehicle Traffic:
├── AI-controlled cars driving along road network
├── Follow road lanes and obey (mostly) traffic rules
├── Stop at red lights
├── Honk when player blocks the road
├── Types: Cars, auto rickshaws, buses, motorcycles, trucks
│
├── Traffic Density by Road Type:
│   ├── Primary (Uttarahalli Main Road): 5-8 vehicles visible
│   ├── Secondary: 2-4 vehicles visible
│   └── Residential: 0-2 vehicles visible
│
└── Traffic Behaviors:
    ├── Lane following with slight weaving
    ├── Turn signals at intersections
    ├── Emergency braking for obstacles
    ├── Road rage honking in traffic jams
    └── Indian driving style: occasional wrong-side driving 😄
```

---

## 🚔 Phase 7 — Police & Wanted System

> **Priority:** 🟢 MEDIUM
> **Estimated Effort:** 15-20 hours
> **Difficulty:** ⭐⭐⭐⭐

### Wanted Level Mechanics

```
★☆☆☆☆ (1 Star) — Minor Offense
├── Trigger: Punching NPCs, minor property damage
├── Response: Nearby police walk towards you
├── Escape: Walk/run ~100m away from officers
└── Cooldown: 30 seconds after escaping

★★☆☆☆ (2 Stars) — Moderate Offense
├── Trigger: Vehicle theft, repeated assault
├── Response: Police patrol car chases you
├── Escape: Outrun police car, hide for 45 seconds
└── Cooldown: 60 seconds

★★★☆☆ (3 Stars) — Serious Crime
├── Trigger: Hit-and-run, multiple vehicle thefts
├── Response: 2-3 police cars, road blocks
├── Escape: Use alleyways, switch vehicles
└── Cooldown: 90 seconds

★★★★☆ (4 Stars) — Major Crime
├── Trigger: Massive destruction, assaulting police
├── Response: Police SUVs, spike strips
├── Escape: Very difficult, need to leave area entirely
└── Cooldown: 120 seconds

★★★★★ (5 Stars) — Public Enemy
├── Trigger: Extreme chaos
├── Response: Full police force, helicopters (if implemented)
├── Escape: Nearly impossible
└── Cooldown: 180 seconds
```

### Police AI Behavior

```
Police Officer States:
├── PATROL — Walk/drive along designated route
├── ALERT — Heard/saw crime, investigating
├── PURSUE_FOOT — Chasing player on foot
├── PURSUE_VEHICLE — Chasing player in police car
├── ARREST — Within grab range, attempting arrest
├── COMBAT — Engaging armed suspect
└── SEARCH — Lost visual, searching area

Police Vehicle Behavior:
├── Sirens on during pursuit (audio)
├── Attempt to ram/block player's vehicle
├── Call for backup at higher wanted levels
├── Set up roadblocks at 3+ stars
└── PIT maneuver at high speed chases
```

### Escape & Evasion

```
Ways to Reduce Wanted Level:
├── Outrun police search radius
├── Hide in alleyway/garage for cooldown timer
├── Change vehicle (resets visual search)
├── Bribe system (₹ to reduce stars) — specific NPCs
├── Police station — surrender, pay fine, reset to 0
└── Safe houses — if owned, entering clears wanted level

Ways Wanted Level Increases:
├── +1: Punch NPC, steal vehicle
├── +1: Hit pedestrian with vehicle
├── +1: Crash into police vehicle
├── +2: Attack police officer
├── +1: Speed through red light (if police sees)
└── +1: Drive on wrong side of road past police
```

---

## ⚔️ Phase 8 — Weapon & Combat System

> **Priority:** 🟢 MEDIUM
> **Estimated Effort:** 20-25 hours
> **Difficulty:** ⭐⭐⭐⭐

### Weapon Categories

```
Melee Weapons:
├── Fists (default) — Low damage, infinite
├── Cricket Bat — Medium damage, common
├── Iron Pipe — Medium-high damage
├── Machete — High damage, increases wanted faster
└── Broken Bottle — Low damage, throwable

Ranged Weapons (Later phases):
├── Slingshot — Low damage, silent
├── Pistol — Medium damage, common
├── Shotgun — High damage, short range
├── AK-47 — High damage, automatic
└── Sniper Rifle — Very high damage, long range

Throwables:
├── Stones — Stun effect
├── Coconuts — Comedy effect + damage
└── Firecrackers — Area distraction (no damage)
```

### Combat Mechanics

```
Melee Combat:
├── Left Click: Quick punch/swing
├── Hold Left Click: Charged heavy attack
├── Combo system: 3-hit combo for bonus damage
├── Block: Right Click (reduces incoming damage 50%)
├── Dodge: Double-tap A/D (side roll)
└── Lock-on: Tab key to lock onto nearest enemy

Damage System:
├── Each weapon has damage, speed, range values
├── Critical hit chance: 10% (2x damage)
├── Armor reduces damage by percentage
├── Headshot multiplier: 2x (ranged weapons)
└── Vehicle impact damage based on speed

Weapon Pickup:
├── Found at specific locations in the world
├── Dropped by defeated NPCs
├── Purchased from weapon shops
├── Weapon wheel: Hold Tab to open selection radial
└── Limited ammo for ranged weapons
```

### Weapon Wheel UI

```
        [Sniper]
    [AK-47]   [Shotgun]
  [Pistol]      [Cricket Bat]
    [Pipe]    [Fists]
        [Machete]

- Hold Tab to open
- Move mouse to select
- Release Tab to equip
- Current weapon shown bottom-right of HUD
```

---

## 💰 Phase 9 — Economy, Properties & Shops

> **Priority:** 🟢 MEDIUM
> **Estimated Effort:** 15-20 hours
> **Difficulty:** ⭐⭐⭐

### Economy System

```
Income Sources:
├── Missions (₹500 — ₹50,000)
├── Side jobs (auto driver, bus driver)
├── Robbery (high risk, high reward)
├── Property income (passive)
├── Finding cash pickups on streets
└── Winning races and challenges

Expenses:
├── Hospital fee on death: ₹5,000
├── Vehicle repair: ₹1,000 — ₹10,000
├── Weapons: ₹5,000 — ₹100,000
├── Property purchase: ₹500,000 — ₹5,000,000
├── Bribes: ₹2,000 — ₹20,000
├── Clothing: ₹500 — ₹10,000
└── Food (health restore): ₹50 — ₹500
```

### Purchasable Properties

| Property | Location | Price (₹) | Income (₹/min) | Type |
|----------|----------|-----------|----------------|------|
| Chai Stall | Main Road | 100,000 | 200 | Business |
| Mechanic Garage | ISRO Layout | 500,000 | 500 | Garage + Business |
| Apartment (1BHK) | Padmanabhanagar | 2,000,000 | — | Safe House |
| General Store | BDA Complex | 800,000 | 800 | Business |
| Auto Stand | Bus Stand Area | 300,000 | 400 | Business |
| Luxury Apartment | Premium Area | 5,000,000 | — | Safe House |

### Shops & Interactable Businesses

```
Shop Types:
├── Clothing Store — Change player appearance
├── Weapon Shop — Buy/sell weapons
├── Food Stall — Restore health (Idli ₹50, Dosa ₹80, Meals ₹150)
├── Mechanic — Repair & respray vehicles
├── Barber — Change hairstyle
├── ATM — Deposit/withdraw cash
└── Petrol Bunk — Refuel vehicles
```

---

## 🌅 Phase 10 — Day/Night Cycle & Weather

> **Priority:** 🔵 LOW
> **Estimated Effort:** 10-15 hours
> **Difficulty:** ⭐⭐⭐

### Day/Night Cycle

```
Time System:
├── 1 real minute = 1 game hour
├── 24 game hours = 24 real minutes per full cycle
├── Clock displayed on HUD (top-right)
│
├── Time Periods:
│   ├── 06:00 — 08:00: Dawn (warm golden light, birds)
│   ├── 08:00 — 17:00: Day (bright, full activity)
│   ├── 17:00 — 19:00: Dusk (orange sunset, crows)
│   ├── 19:00 — 22:00: Evening (street lights on, shops open)
│   └── 22:00 — 06:00: Night (dark, fewer NPCs, more crime)
│
└── Lighting Changes:
    ├── Sun position follows realistic arc
    ├── Shadow direction changes throughout day
    ├── Ambient light intensity varies
    ├── Street lights toggle on/off
    ├── Building windows glow at night
    └── Vehicle headlights on at night
```

### Weather System

```
Weather Types:
├── Clear — Default, full visibility
├── Cloudy — Reduced sun, gray sky
├── Light Rain — Wet road reflections, umbrella NPCs
├── Heavy Rain — Reduced visibility, slippery roads
│   ├── Vehicle handling reduced by 30%
│   ├── Puddle splash effects
│   ├── Rain particle system
│   └── Thunder & lightning flashes
├── Fog — Very low visibility (morning hours)
└── Bengaluru Special: Evening Drizzle (common occurrence)

Weather Transitions:
├── 5-minute transition between weather states
├── Random weather changes every 10-20 game hours
├── Rain more likely during "monsoon season" if implemented
└── Weather affects NPC behavior (run to shelter in rain)
```

### Visual Effects

```
Atmosphere:
├── Volumetric fog during mornings
├── God rays through buildings at dawn/dusk
├── Heat haze on roads during noon
├── Rain ripples on puddles
├── Wet road reflections (environment mapping)
├── Street light glow cones at night
├── Neon sign reflections
└── Car headlight beams
```

---

## 🎵 Phase 11 — Audio, Music & Radio

> **Priority:** 🔵 LOW
> **Estimated Effort:** 12-18 hours
> **Difficulty:** ⭐⭐⭐

### Sound Categories

```
Ambient Sounds:
├── Traffic noise (distance-based)
├── Horn honking (random, frequent — it's Bengaluru!)
├── Temple bells (near temples, morning/evening)
├── Street vendors calling out
├── Birds chirping (morning)
├── Cricket sounds (evening)
├── Dog barking (night)
├── Muezzin call (periodic)
└── Construction sounds (near building sites)

Vehicle Sounds:
├── Engine idle — per vehicle type
├── Engine acceleration — pitch increases with speed
├── Braking — screech at high-speed braking
├── Horn — different per vehicle (auto rickshaw horn is iconic!)
├── Collision impact — metal crunch
├── Tire screech — during handbrake turns
└── Door open/close — on enter/exit

Character Sounds:
├── Footsteps — different on road vs grass vs concrete
├── Sprint breathing — heavy breathing when sprinting
├── Jump/landing — thud on landing
├── Punch impacts — hit sounds
├── Damage grunts — when taking damage
└── Death sound — WASTED sting

UI Sounds:
├── Menu navigation clicks
├── Mission accepted jingle
├── Mission complete fanfare
├── Star wanted level sting
├── Cash register (earning money)
└── Health pickup sound
```

### Radio System (In-Vehicle Only)

```
Radio Stations:
├── 🎵 Radio Namma Bengaluru
│   ├── Kannada film songs
│   ├── RJ commentary in Kannada/English mix
│   └── Traffic updates ("Uttarahalli junction la traffic ide!")
│
├── 🎸 Rock Bengaluru FM
│   ├── English rock/indie
│   ├── Local band features
│   └── Concert announcements
│
├── 🎤 Desi Beats
│   ├── Bollywood hits
│   ├── Pan-Indian music
│   └── Remix culture
│
├── 📻 Retro Rewind
│   ├── 90s-2000s nostalgia
│   ├── Old Kannada classics
│   └── "Dedication" segments
│
└── 🔇 Radio Off (ambient sounds only)

Controls:
├── Mouse Wheel (in vehicle): Change station
├── Current station shown in vehicle HUD
└── Seamless transitions between stations
```

---

## 🏠 Phase 12 — Interior Spaces

> **Priority:** 🔵 LOW
> **Estimated Effort:** 25-35 hours
> **Difficulty:** ⭐⭐⭐⭐⭐

### Enterable Buildings

```
Interior Types:
├── Safe Houses (Apartments)
│   ├── Save game functionality
│   ├── Wardrobe (change clothes)
│   ├── Garage (store vehicles)
│   ├── TV (watch in-game channels)
│   └── Bed (advance time)
│
├── Shops
│   ├── Shelves with items
│   ├── Counter with NPC shopkeeper
│   ├── Can browse and buy items
│   └── Can rob (increases wanted level)
│
├── Restaurants / Chai Shops
│   ├── Sit at table
│   ├── Order food menu (restores health)
│   ├── Meet NPCs for missions
│   └── Ambience: fans, TV playing cricket
│
├── Mechanic Garage
│   ├── Vehicle lift
│   ├── Repair menu
│   ├── Respray color picker
│   └── Upgrade options (engine, suspension)
│
└── Temples
    ├── Prayer animation
    ├── Small health boost
    ├── Reduces wanted level by 1
    └── Donation box (optional ₹)
```

### Interior Loading

```
Technical Approach:
├── Interior scenes are separate Three.js scenes
├── Fade-to-black transition on door interaction
├── Unload exterior, load interior (memory management)
├── Interior navigation: free camera + click-to-interact
├── Exit door returns to exterior at same position
└── Interior state persists (items purchased, etc.)
```

---

## 🎬 Phase 13 — Cutscenes & Storytelling

> **Priority:** 🔵 LOW
> **Estimated Effort:** 20-30 hours
> **Difficulty:** ⭐⭐⭐⭐

### Cutscene System

```
Types:
├── Pre-rendered (video) — For major story beats
├── In-engine — Camera animations with dialogue
└── Quick-time events (QTE) — Button prompts during action

In-Engine Cutscenes:
├── Camera path defined with keyframes
├── Character positioning and animations
├── Dialogue boxes with character portraits
├── Choice system (2-3 options affect outcome)
├── Skip option (hold Space to skip)
└── Subtitles in English and Kannada
```

### Dialogue System

```
┌─────────────────────────────────────────┐
│                                         │
│  [Portrait]  "Namma Padmanabhanagar     │
│              ge welcome, boss!           │
│              First, we need to           │
│              make a delivery..."         │
│                                         │
│  ► Accept the job    ₹5,000             │
│    Decline           (Walk away)         │
│                                         │
└─────────────────────────────────────────┘
```

---

## 🌐 Phase 14 — Multiplayer

> **Priority:** ⚪ STRETCH GOAL
> **Estimated Effort:** 40-60 hours
> **Difficulty:** ⭐⭐⭐⭐⭐

### Multiplayer Architecture

```
Technical Stack:
├── WebSocket server (Node.js + Socket.io)
├── State synchronization (player positions, vehicles)
├── Room-based (max 8 players per instance)
├── Host-client model with server authority
└── Supabase Realtime for persistent world state

Synchronized State:
├── Player position & rotation
├── Player animation state
├── Vehicle position & occupancy
├── Chat messages
├── Mission co-op progress
├── Combat hits & damage
└── World object state (doors, pickups)

Multiplayer Modes:
├── Free Roam — Shared open world
├── Co-op Missions — Complete missions together
├── Races — Multiplayer street races
├── Last Man Standing — Combat arena
└── Cops & Robbers — Team-based
```

---

## 📱 Phase 15 — Mobile & Gamepad Support

> **Priority:** ⚪ STRETCH GOAL
> **Estimated Effort:** 15-20 hours
> **Difficulty:** ⭐⭐⭐

### Gamepad Support

```
Controller Mapping:
├── Left Stick: Move character / Steer vehicle
├── Right Stick: Camera look
├── A / Cross: Jump / Handbrake
├── B / Circle: Punch / Enter vehicle
├── X / Square: Reload / Action
├── Y / Triangle: Switch weapon
├── LT: Aim
├── RT: Shoot / Accelerate
├── LB: Previous weapon
├── RB: Next weapon
├── D-Pad: Quick inventory
├── Start: Pause menu
└── Back/Select: Map
```

### Mobile Touch Controls

```
Virtual Joystick Layout:
├── Left side: Movement joystick
├── Right side: Camera joystick
├── Bottom-right buttons: Jump, Action, Shoot
├── Top-right: Enter vehicle, weapon switch
└── Tap to interact prompts
```

---

## 🏗️ Technical Architecture

### Project Structure (Target)

```
d:\gtapadmanabhnagar\
├── map3d/
│   ├── public/
│   │   ├── human.glb          — Player model
│   │   ├── bmw.glb            — BMW M3
│   │   ├── auto.glb           — Auto rickshaw
│   │   ├── bus.glb            — BMTC bus
│   │   ├── audio/             — Sound effects & music
│   │   └── textures/          — Pre-baked textures
│   │
│   ├── scripts/
│   │   ├── setup_database.js  — DB schema
│   │   ├── ingest_map_data.js — OSM + Google data fetch
│   │   ├── ingest_textures.js — Batch Street View fetch
│   │   └── seed_vehicles.js   — Seed vehicle spawn points
│   │
│   ├── src/
│   │   ├── three/
│   │   │   ├── Space.tsx      — Main 3D scene
│   │   │   ├── Car.tsx        — Player controller & camera
│   │   │   ├── Vehicles.tsx   — Drivable vehicles
│   │   │   ├── NPCs.tsx       — Pedestrian & traffic AI
│   │   │   ├── Weather.tsx    — Weather effects
│   │   │   ├── Props.tsx      — Street furniture & props
│   │   │   └── Interiors.tsx  — Interior scenes
│   │   │
│   │   ├── ui/
│   │   │   ├── App.tsx        — Main HUD layout
│   │   │   ├── MiniMap.tsx    — Radar minimap
│   │   │   ├── WeaponWheel.tsx
│   │   │   ├── MissionUI.tsx
│   │   │   ├── ShopUI.tsx
│   │   │   ├── PauseMenu.tsx
│   │   │   └── DialogueUI.tsx
│   │   │
│   │   ├── state/
│   │   │   ├── carStore.ts    — Player & vehicle state
│   │   │   ├── missionStore.ts
│   │   │   ├── weaponStore.ts
│   │   │   ├── economyStore.ts
│   │   │   ├── weatherStore.ts
│   │   │   └── npcStore.ts
│   │   │
│   │   ├── missions/
│   │   │   ├── MissionManager.ts
│   │   │   ├── story/
│   │   │   └── side/
│   │   │
│   │   ├── audio/
│   │   │   ├── AudioManager.ts
│   │   │   ├── RadioSystem.ts
│   │   │   └── SFX.ts
│   │   │
│   │   └── ai/
│   │       ├── PedestrianAI.ts
│   │       ├── TrafficAI.ts
│   │       ├── PoliceAI.ts
│   │       └── Pathfinding.ts
│   │
│   ├── vite.config.ts
│   └── package.json
│
├── .env                       — API keys & DB credentials
├── human.glb                  — Source models
├── bmw_m3_need_for_speed_most_wanted.glb
├── auto_rickshaw_green.glb
├── bmtc-bus-pnagar.glb
└── GTA_PADMANABHANAGAR_ROADMAP.md  ← This file
```

### Database Schema (Current + Planned)

```sql
-- Current Tables
texture_library     — Cached textures (Street View, procedural)
buildings           — OSM building polygons + metadata
roads               — OSM road network + metadata
vegetation          — Trees and plants
game_objects        — Player/vehicle spawn points
edit_history        — Audit trail for editor changes
asset_metadata      — Ingestion statistics

-- Planned Tables
missions            — Mission definitions & progress
player_save         — Save game state
properties          — Purchasable buildings
inventory           — Player items & weapons
npc_definitions     — NPC templates
traffic_routes      — Pre-defined AI vehicle paths
achievements        — Player achievements/trophies
leaderboards        — Race/mission high scores
```

---

## 🎯 Performance Targets

| Metric | Current | Target | Method |
|--------|---------|--------|--------|
| FPS | ~20-30 | 60 | InstancedMesh, LOD, culling |
| Draw Calls | ~800 | <200 | Geometry merging, instancing |
| Load Time | ~8s | <3s | Lazy loading, code splitting |
| Memory (GPU) | ~400MB | <250MB | Texture compression, atlases |
| Bundle Size | ~1.3MB | <1MB | Tree shaking, code splitting |
| Triangle Count | ~2M | <500K visible | LOD system, culling |

---

## 📅 Estimated Timeline

| Phase | Name | Duration | Dependencies |
|-------|------|----------|-------------|
| **1** | Fix Camera & Controls | 1 day | None |
| **2** | Drivable Vehicles | 2 days | Phase 1 |
| **3** | Padmanabhanagar Environment | 3 days | None |
| **4** | Performance Optimization | 2 days | Phase 3 |
| **5** | Mission System | 5 days | Phase 1, 2 |
| **6** | NPC & Traffic AI | 6 days | Phase 4 |
| **7** | Police & Wanted System | 4 days | Phase 6 |
| **8** | Weapon & Combat | 5 days | Phase 6 |
| **9** | Economy & Properties | 4 days | Phase 5 |
| **10** | Day/Night & Weather | 3 days | Phase 4 |
| **11** | Audio & Music | 3 days | Phase 2 |
| **12** | Interior Spaces | 6 days | Phase 9 |
| **13** | Cutscenes | 5 days | Phase 5 |
| **14** | Multiplayer | 10 days | Phase 1-8 |
| **15** | Mobile & Gamepad | 4 days | Phase 1 |

**Total Estimated: ~63 days for all phases**

---

## 🏆 Version Milestones

| Version | Phases | Description |
|---------|--------|-------------|
| **v0.1** | Current | Basic 3D world with player movement |
| **v0.2** | 1-2 | Working controls + drivable vehicles |
| **v0.3** | 3-4 | Beautiful Padmanabhanagar + smooth performance |
| **v0.5** | 5-7 | Playable game with missions, NPCs, police |
| **v0.7** | 8-9 | Combat, economy, properties |
| **v0.9** | 10-13 | Full single-player experience |
| **v1.0** | 14-15 | Multiplayer + mobile support |

---

> *"Namma Padmanabhanagar, Namma Game!"*
> *(Our Padmanabhanagar, Our Game!)*

---

*Last updated: June 23, 2026*
*Project: GTA Padmanabhanagar*
*Author: AI-Assisted Development*
