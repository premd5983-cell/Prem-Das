# IRON REGIME — Open-Source References, Asset & Library Attributions

All assets, procedural shaders, 3D rigs, and libraries used in **IRON REGIME** are either procedurally generated in-engine or adapted from permissive open-source repositories (MIT / Apache-2.0 / ISC / CC0 / OFL).

## 1. Researched Open-Source GitHub Repositories (Adapted Patterns by Category)

### Weapons & FPS Combat
- **Footprintarts/ThreeJS_FPS_2.0** (`https://github.com/Footprintarts/ThreeJS_FPS_2.0`) — **MIT License**
  - Studied for modular FPS weapon ballistics, reload cadence, muzzle VFX, and collision separation.
- **iErcann/enari-engine** (`https://github.com/iErcann/enari-engine`) — **MIT License**
  - Studied for multi-weapon switching architecture and seamless TPP/FPP camera perspective transitions.

### Characters & Movement Controller
- **malted/charactercontroller** (`https://github.com/malted/charactercontroller`) — **MIT License**
  - Studied for decoupled scalar movement input, grounded jump physics, and smooth camera look controls.

### Companion Pets (Procedural 3D Animals & Fantasy)
- **majidmanzarpour/threejs-procedural-animals** (`https://github.com/majidmanzarpour/threejs-procedural-animals`) — **MIT License**
  - Studied for articulated procedural 3D animal rigging and coat shading with zero external asset 404 failures (adapted for 10 small companions in `lib/three/pets3d.ts`).

### Vehicles & Driving Physics
- **swift502/Sketchbook** (`https://github.com/swift502/Sketchbook`) — **MIT License**
  - Studied for 3D third-person vehicle entry/exit, chase-cam framing, and terrain-aware driving.
- **WIKKIwk/DrivePhysicsLab** (`https://github.com/WIKKIwk/DrivePhysicsLab`) — **MIT License**
  - Studied for 4-wheel suspension bounce, lateral tire grip, and throttle/brake dynamics.

### Maps, Cyberpunk 2099 & Procedural Terrains
- **klmtseng/cyberpunk-room** (`https://github.com/klmtseng/cyberpunk-room`) — **MIT License / CC0 Poly Haven**
  - Studied for holographic cyberpunk billboard layering, stepped neon architecture, and emissive accents.
- **ektogamat/threejs-conference** (`https://github.com/ektogamat/threejs-conference`) — **MIT License**
  - Studied for rain-slicked reflective asphalt, neon signage, and atmospheric depth fog.
- **slivenred/tideworks-harbor** (`https://github.com/slivenred/tideworks-harbor`) — **MIT License**
  - Studied for WebGL2 clearcoat wet pavement reflections and dynamic street lighting.
- **ZyFou/ProceduralTerrains** (`https://github.com/ZyFou/ProceduralTerrains`) & **dimartarmizi/threejs-procedural-terrain** (`https://github.com/dimartarmizi/threejs-procedural-terrain`) — **MIT License**
  - Studied for multi-biome procedural terrain elevation and surface detailing across Desert, Tundra, Jungle, Tokyo, and Cyberpunk arenas.

### Rendering, Spatial Queries & Materials
- **pmndrs/postprocessing** (`https://github.com/pmndrs/postprocessing`) — **MIT License** (PBR tone-mapping & post-fx budget reference)
- **gkjohnson/three-mesh-bvh** (`https://github.com/gkjohnson/three-mesh-bvh`) — **MIT License** (spatial raycast/collision reference)
- **FarazzShaikh/THREE-CustomShaderMaterial** (`https://github.com/FarazzShaikh/THREE-CustomShaderMaterial`) — **MIT License** (PBR shader extension reference)
- **pmndrs/market** (`https://github.com/pmndrs/market`) — **MIT / CC0** (open PBR material calibration reference)

## 2. In-Engine Procedural 3D Assets & Audio
- **Operative & Backpack Rigs** (`lib/three/humanCharacter.ts`): Articulated Three.js PBR character rigs + standalone 3D backpack inspection builder.
- **Weapons & Ballistics VFX** (`lib/three/weaponsAndFx.ts`): Procedural PBR weapon rigs (M4A1, MP5SD, M24, M870, Deagle) with attachments, optics, suppressors, muzzle flash & tracer pools.
- **Vehicles** (`lib/three/vehicles.ts`): Procedural PBR vehicles (Raptor 4x4, Interceptor GT, Phantom ZX-9 Superbike).
- **Companion Pets** (`lib/three/pets3d.ts`): 10 small realistic procedural pets (Dragon, Unicorn, Phoenix, Cat, Lion, Dog, Wolf, Fox, Rabbit, Tiger).
- **World Architecture, Bridges & PBR Textures** (`lib/three/openWorldScene.ts`, `lib/three/pbrTextures.ts`): Procedural PBR albedo/normal/roughness maps, HDR `RoomEnvironment` IBL, walkable Central Tactical Overpass Bridge, Cyberpunk 2099 megacity, and day/night lighting.
- **Tactical Audio** (`lib/audio/tacticalAudio.ts`): Web Audio API synthesized gunfire, reloads, footsteps, vehicle engines, and UI feedback.

## 3. Map Key-Art & PWA Icons
- `/public/images/map_tokyo.jpg`, `/public/images/map_cyberpunk.jpg`, `/public/images/map_desert.jpg`, `/public/images/map_tundra.jpg`, `/public/images/map_jungle.jpg`: Custom generated atmospheric arena key art.
- `/public/pwa-192x192.png`, `/public/pwa-512x512.png`, `/public/pwa-maskable-512x512.png`: Custom IRON REGIME home-screen icons.

## 4. Core Runtime Libraries
- **Three.js** — MIT License (`https://threejs.org/`)
- **Next.js & React** — MIT License (`https://nextjs.org/`)
- **Motion (`motion/react`)** — MIT License (`https://motion.dev/`)
- **Lucide React Icons** — ISC License (`https://lucide.dev/`)
- **Tailwind CSS** — MIT License (`https://tailwindcss.com/`)
- **ws (WebSocket Server)** — MIT License (`https://github.com/websockets/ws`)
- **Firebase Web SDK** — Apache-2.0 License (`https://firebase.google.com/`)
