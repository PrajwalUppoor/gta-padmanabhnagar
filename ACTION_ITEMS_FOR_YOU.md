# 📋 Action Items — What YOU Need to Provide

> Everything else (code, logic, integration, UI) — I will handle.

---

## ✅ Already Have (No Action Needed)

| Item | Status | File/Source |
|------|--------|-------------|
| Main Character Model | ✅ | `human.glb` (1.4 MB) |
| BMW M3 Car | ✅ | `bmw_m3_need_for_speed_most_wanted.glb` (24.5 MB) |
| Auto Rickshaw | ✅ | `auto_rickshaw_green.glb` (2.0 MB) |
| BMTC Bus | ✅ | `bmtc-bus-pnagar.glb` (1.5 MB) |
| Padmanabhanagar Terrain | ✅ | `padmanabhnagar.glb` (10 MB) |
| Music/Radio API | ✅ | `https://jiosaavn-api-f7gj.onrender.com` |
| Google Maps API Key | ✅ | In `.env` (for Street View textures) |
| Supabase Database | ✅ | In `.env` (PostgreSQL + PostGIS) |
| OSM Map Data | ✅ | Free Overpass API (no key needed) |
| Building/Road/Tree Data | ✅ | Already ingested into Supabase |

---

## 🔴 MUST HAVE — I Cannot Proceed Without These

### 1. NPC Character Models (`.glb`)

I need at least **3-5 different pedestrian models** so NPCs don't all look the same.

| Model Needed | Purpose | Where to Find |
|-------------|---------|---------------|
| **Male Pedestrian #1** | Regular NPC walking on streets | [Sketchfab](https://sketchfab.com), [ReadyPlayerMe](https://readyplayer.me), [Mixamo](https://www.mixamo.com) |
| **Male Pedestrian #2** | Different clothing/body type | Same as above |
| **Female Pedestrian #1** | Female NPC | Same as above |
| **Police Officer** | Police chase system | Search "Indian police officer 3D model" |
| **Shop Owner / Vendor** | Stationary NPC at shops | Any casual character model works |

> **Tip**: [Mixamo](https://www.mixamo.com) is free and has characters WITH walk/run/idle animations built-in. You can download as `.glb`. This is the best option since we need animated characters.

> **Minimum needed to start**: Just **1 generic pedestrian model**. I can recolor/scale it to create variety.

---

### 2. Police Vehicle Model (`.glb`)

| Model Needed | Purpose |
|-------------|---------|
| **Indian Police Car** (white with blue stripe) | Police chase at wanted level 2+ |

> **Alternative**: If you can't find an Indian police car, provide any sedan `.glb` and I'll add the police livery/colors programmatically.

---

### 3. Motorcycle / Two-Wheeler Model (`.glb`)

| Model Needed | Purpose |
|-------------|---------|
| **Motorcycle / Scooter** | Common Indian vehicle, drivable by player |

> Padmanabhanagar streets are narrow — a two-wheeler is essential for authentic feel and gameplay variety.

---

## 🟡 NICE TO HAVE — Will Make It Better, But I Can Work Without

### 4. Additional Vehicle Models (`.glb`)

| Model | Purpose | Priority |
|-------|---------|----------|
| Truck / Lorry | Traffic AI, missions | Low |
| Ambulance | Hospital events | Low |
| Taxi (yellow-green Bengaluru style) | Taxi missions | Medium |
| Bicycle | Slow transport | Low |

### 5. Weapon / Prop Models (`.glb`)

| Model | Purpose | Priority |
|-------|---------|----------|
| Cricket Bat | Melee weapon | Medium |
| Pistol | Ranged weapon | Low |
| Money Bag / Briefcase | Mission prop | Low |

> **Note**: For weapons I can also generate them procedurally (simple box/cylinder shapes) — no model needed unless you want realism.

### 6. Building / Landmark Models (`.glb`)

| Model | Purpose | Priority |
|-------|---------|----------|
| Temple Gopuram | Recognizable Indian temple structure | Medium |
| Bus Stop Shelter | Street furniture | Low |
| Tea Stall Cart | Street prop | Low |

> **Note**: I'm already generating buildings from OSM data programmatically. These are only for specific landmarks that should look distinctive.

---

## 🟢 I NEED DECISIONS FROM YOU (Not Assets)

### 7. Sound Effects — Where Should I Source From?

| Option | Pros | Cons |
|--------|------|------|
| **A) Use free SFX sites** (freesound.org, mixkit.co) | Free, wide variety | I'll need to download and include them |
| **B) You provide SFX pack** | Your preferred sounds | Work on your end |
| **C) Generate with Web Audio API** | No external files needed | Less realistic, synth-like |

> **My recommendation**: Option A — I'll use free SFX from [freesound.org](https://freesound.org) and [Pixabay](https://pixabay.com/sound-effects/). No action from your side.

### 8. Story Missions — Do You Want Specific Storyline?

| Option | Description |
|--------|-------------|
| **A) I'll write the storyline** | Generic GTA-style "rise to power" plot set in Padmanabhanagar |
| **B) You provide story beats** | Give me a story outline and I'll implement it |
| **C) Skip story, only side missions** | Just freeplay with repeatable jobs (auto driver, races, etc.) |

### 9. Multiplayer — Is This Important?

| Option | Description |
|--------|-------------|
| **A) Yes, priority** | Will need a WebSocket server (you'll need to host it somewhere) |
| **B) Maybe later** | Focus on single-player first, add multiplayer in v1.0 |
| **C) No multiplayer** | Keep it single-player only |

> If multiplayer: You'll need a **Node.js hosting service** (Render, Railway, Fly.io, or a VPS).

---

## 📝 Summary — Your Minimum Shopping List

```
MUST GET (game won't feel complete without these):
┌──────────────────────────────────────────────┐
│  1. NPC Pedestrian Model (.glb)    — 1 min   │
│  2. Police Car Model (.glb)        — 1 model │
│  3. Motorcycle/Scooter Model (.glb) — 1 model│
└──────────────────────────────────────────────┘

ALREADY HAVE:
┌──────────────────────────────────────────────┐
│  ✅ human.glb (main character)               │
│  ✅ bmw_m3_need_for_speed_most_wanted.glb    │
│  ✅ auto_rickshaw_green.glb                  │
│  ✅ bmtc-bus-pnagar.glb                      │
│  ✅ Google Maps API Key                       │
│  ✅ Supabase Database                         │
│  ✅ JioSaavn API (music/radio)               │
│  ✅ OSM Map Data (free)                       │
└──────────────────────────────────────────────┘

I WILL HANDLE:
┌──────────────────────────────────────────────┐
│  🔧 All code (React, Three.js, game logic)   │
│  🔧 Camera & controls fix                    │
│  🔧 Vehicle driving mechanics                │
│  🔧 Building textures & Indian facades       │
│  🔧 Mission system                           │
│  🔧 NPC AI & pathfinding                     │
│  🔧 Police chase system                      │
│  🔧 HUD & UI                                 │
│  🔧 JioSaavn radio integration               │
│  🔧 Sound effects (free sources)             │
│  🔧 Day/night cycle & weather                │
│  🔧 Performance optimization                 │
│  🔧 Street furniture (procedural)            │
│  🔧 Database schema & ingestion              │
└──────────────────────────────────────────────┘
```

---

## 🔗 Recommended Free 3D Model Sources

| Site | URL | Notes |
|------|-----|-------|
| **Sketchfab** | [sketchfab.com](https://sketchfab.com) | Search "low poly character", filter by "Downloadable" + "Free" |
| **Mixamo** | [mixamo.com](https://www.mixamo.com) | Free animated characters (best for NPCs) |
| **ReadyPlayerMe** | [readyplayer.me](https://readyplayer.me) | Create custom avatar characters |
| **Poly Pizza** | [poly.pizza](https://poly.pizza) | CC0 low poly models |
| **Kenney Assets** | [kenney.nl](https://kenney.nl) | Free game-ready assets |
| **TurboSquid** | [turbosquid.com](https://www.turbosquid.com) | Filter by "Free" + "GLB" |
| **CGTrader** | [cgtrader.com](https://www.cgtrader.com) | Some free models available |

> **Format**: Always download as `.glb` or `.gltf`. If only `.fbx` is available, use [gltf.report](https://gltf.report) to convert.

---

## ⚡ Quick Start — What to Do Right Now

1. **Go to [Mixamo](https://www.mixamo.com)** → Pick any character → Download with "Walking", "Running", "Idle" animations → Save as `.glb` → Drop in `d:\gtapadmanabhnagar\`
2. **Search Sketchfab for "Indian police car"** or any sedan → Download `.glb` → Drop in `d:\gtapadmanabhnagar\`
3. **Search for "motorcycle" or "scooter"** → Download `.glb` → Drop in `d:\gtapadmanabhnagar\`
4. **Tell me your decisions** on questions 7, 8, 9 above

Once you drop those 3 files, I can start building all 15 phases! 🚀
