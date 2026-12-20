import {
  BOOSTERS,
  BotDifficulty,
  BotState,
  DEFAULT_TACTICAL_GEAR,
  DEFAULT_WEAPON_ATTACHMENTS,
  DROP_ZONES,
  DropZoneId,
  EmoteId,
  EnterableBuilding,
  GameMode,
  GRENADES,
  IMPLANTS,
  ImplantId,
  MAP_THEMES,
  MapThemeId,
  OPERATORS,
  OperatorId,
  OperatorSkinId,
  SafeZoneState,
  StairRampSpec,
  TacticalGearLoadout,
  TacticalPing,
  VEHICLES,
  VehicleId,
  VehicleSkinId,
  VehicleState,
  VisorTintId,
  WEAPONS,
  WeaponAttachments,
  WeaponId,
  WeaponSkinId,
  WorldDoor,
  WorldEvent,
  WorldInput,
  WorldLootItem,
  WorldObstacle,
  WorldRockCollider,
  WorldSimState,
  WorldTreeCollider,
} from './types';

export const WORLD_RADIUS = 310;
const GRAVITY = 24.5;
const PLAYER_RADIUS = 0.44;
const VEHICLE_RADIUS = 1.95;
const BIKE_RADIUS = 1.05;
const DOOR_OPEN_WIDTH = 2.6;
const DOOR_HEIGHT = 2.65;
const FLOOR_STEP_HEIGHT = 3.5;

function smoothCorridorFlat(dist: number, flatHalfWidth: number, fadeEnd: number): number {
  if (dist <= flatHalfWidth) return 1;
  if (dist >= fadeEnd) return 0;
  const t = (dist - flatHalfWidth) / (fadeEnd - flatHalfWidth);
  return 0.5 * (1 + Math.cos(t * Math.PI));
}

export function groundHeightAt(x: number, z: number): number {
  const dist = Math.hypot(x, z);
  const highwayFlat = smoothCorridorFlat(Math.abs(x), 11, 38);
  const crossroadFlat = smoothCorridorFlat(Math.abs(z), 10, 32);
  const villageFlat = smoothCorridorFlat(dist, 46, 78);
  const northOutpostFlat = smoothCorridorFlat(Math.hypot(x + 18, z + 78), 18, 38);
  const southHouseFlat = smoothCorridorFlat(Math.hypot(x - 22, z - 74), 18, 38);
  const barracksFlat = smoothCorridorFlat(Math.hypot(x - 88, z + 22), 28, 50);
  const harborFlat = smoothCorridorFlat(Math.hypot(x + 92, z - 46), 28, 52);

  const flatFactor = Math.max(
    highwayFlat,
    crossroadFlat,
    villageFlat,
    northOutpostFlat,
    southHouseFlat,
    barracksFlat,
    harborFlat,
  );

  const rolling =
    Math.sin(x * 0.022) * Math.cos(z * 0.019) * 3.8 +
    Math.sin(x * 0.048 + 0.9) * Math.sin(z * 0.041) * 1.4;
  const ridge = Math.max(0, (dist - 155) * 0.14);
  const raw = Math.max(0, rolling + 1.8 + ridge);

  return Math.max(0, raw * (1 - flatFactor));
}

/**
 * Generates deterministic solid tree trunk colliders across the 640m map.
 * Used identically by physics collision (blocking players/cars/bots) and Three.js rendering!
 */
export function createWorldTrees(mapThemeId: MapThemeId = 'tokyo'): WorldTreeCollider[] {
  const trees: WorldTreeCollider[] = [];
  const targetCount = mapThemeId === 'jungle' ? 195 : mapThemeId === 'cyberpunk' ? 92 : 145;
  const seedShift =
    mapThemeId === 'tokyo'
      ? 0
      : mapThemeId === 'cyberpunk'
        ? 11
        : mapThemeId === 'jungle'
          ? 23
          : mapThemeId === 'classic'
            ? 37
            : 53;

  for (let i = 0; i < 680 && trees.length < targetCount; i++) {
    const idx = i + seedShift;
    const angle = idx * 2.39996;
    const radius = 44 + ((idx * 29.3) % 242);
    const tx = Math.cos(angle) * radius;
    const tz = Math.sin(angle) * radius;

    if (Math.abs(tx) < 16 || Math.abs(tz) < 14) continue;
    if (Math.hypot(tx - 88, tz + 22) < 35 || Math.hypot(tx + 92, tz - 46) < 37) continue;
    if (Math.hypot(tx + 20, tz + 78) < 22 || Math.hypot(tx - 22, tz - 74) < 22) continue;
    if (Math.hypot(tx, tz - 18) < 28) continue;

    const scale = mapThemeId === 'jungle' ? 1.15 + ((idx * 0.41) % 0.95) : 0.92 + ((idx * 0.37) % 0.78);
    trees.push({
      id: `tree_${trees.length}`,
      x: tx,
      z: tz,
      radius: 0.48 * scale,
      height: 9.2 * scale,
      scale,
      angle,
    });
  }
  return trees;
}

/**
 * Generates deterministic multi-tier climbable boulders & ridge outcrops across the 640m map.
 * Shared 1:1 between physics collision (solid walls + climbable summit/ledges) and Three.js rendering!
 */
export function createWorldRocks(mapThemeId: MapThemeId = 'tokyo'): WorldRockCollider[] {
  const rocks: WorldRockCollider[] = [];
  // Signature climbable boulders right around Central Plaza so players can climb immediately!
  const heroRocks: Array<{ x: number; z: number; radius: number; height: number; tiers: number }> = [
    { x: -11.5, z: 32, radius: 3.1, height: 2.35, tiers: 3 },
    { x: 15.5, z: 26, radius: 3.5, height: 2.85, tiers: 3 },
    { x: -29, z: -6, radius: 4.2, height: 3.4, tiers: 3 },
    { x: 31, z: -8, radius: 3.8, height: 2.95, tiers: 3 },
    { x: -14, z: -56, radius: 3.6, height: 2.75, tiers: 3 },
    { x: 16, z: -64, radius: 4.1, height: 3.25, tiers: 3 },
    { x: 64, z: -34, radius: 4.4, height: 3.5, tiers: 3 },
    { x: -66, z: 28, radius: 4.2, height: 3.1, tiers: 3 },
  ];

  heroRocks.forEach((hr, i) => {
    rocks.push({
      id: `rock_hero_${i}`,
      x: hr.x,
      z: hr.z,
      baseY: groundHeightAt(hr.x, hr.z),
      radius: hr.radius,
      height: hr.height,
      tiers: hr.tiers,
      climbable: true,
      seed: (i + 1) * 1.73,
    });
  });

  const targetCount = mapThemeId === 'jungle' || mapThemeId === 'classic' ? 44 : 34;
  const seedShift =
    mapThemeId === 'tokyo' ? 5 : mapThemeId === 'cyberpunk' ? 17 : mapThemeId === 'jungle' ? 29 : mapThemeId === 'classic' ? 41 : 59;

  for (let i = 0; i < 240 && rocks.length < targetCount; i++) {
    const idx = i + seedShift;
    const angle = idx * 2.39996 + 0.65;
    const dist = 42 + ((idx * 33.7) % 215);
    const rx = Math.cos(angle) * dist;
    const rz = Math.sin(angle) * dist;
    if (Math.abs(rx) < 15 || Math.abs(rz) < 15) continue;
    if (Math.hypot(rx - 88, rz + 22) < 28 || Math.hypot(rx + 92, rz - 46) < 30) continue;
    if (Math.hypot(rx + 20, rz + 78) < 19 || Math.hypot(rx - 22, rz - 74) < 19) continue;

    const radius = 2.6 + ((idx * 0.71) % 2.4);
    const height = 1.9 + ((idx * 0.53) % 2.1);
    rocks.push({
      id: `rock_${rocks.length}`,
      x: rx,
      z: rz,
      baseY: groundHeightAt(rx, rz),
      radius,
      height,
      tiers: height > 2.5 ? 3 : 2,
      climbable: true,
      seed: idx * 0.91,
    });
  }

  return rocks;
}

/**
 * Defines 6 enterable houses & tactical compounds across the huge 640m map.
 */
export function createEnterableBuildings(mapThemeId: MapThemeId = 'tokyo'): EnterableBuilding[] {
  const theme = MAP_THEMES[mapThemeId];
  const [c0, c1, c2] = theme.buildingPalette;

  const specs: Array<Omit<EnterableBuilding, 'floorY' | 'stairRamps'>> = [
    {
      id: 'house_alpha',
      name:
        mapThemeId === 'indian'
          ? 'Amber Haveli'
          : mapThemeId === 'jungle'
            ? 'Canopy Lodge'
            : mapThemeId === 'classic'
              ? 'Citadel Outpost'
              : 'Safehouse Alpha',
      kind: 'house',
      x: -18,
      z: 14,
      width: 12,
      depth: 10,
      floors: 2,
      floorHeight: FLOOR_STEP_HEIGHT,
      height: FLOOR_STEP_HEIGHT * 2,
      hasRooftopAccess: true,
      wallThickness: 0.42,
      doorSide: 'east',
      secondDoorSide: 'south',
      exteriorHex: c0,
      roofHex: theme.roofHex,
      trimHex: theme.trimHex,
    },
    {
      id: 'house_bravo',
      name: mapThemeId === 'cyberpunk' ? 'Kowloon Deck' : mapThemeId === 'tokyo' ? 'Shibuya Loft' : 'Commander Villa',
      kind: 'villa',
      x: 20,
      z: 8,
      width: 14,
      depth: 11,
      floors: 2,
      floorHeight: FLOOR_STEP_HEIGHT,
      height: FLOOR_STEP_HEIGHT * 2,
      hasRooftopAccess: true,
      wallThickness: 0.44,
      doorSide: 'west',
      secondDoorSide: 'south',
      exteriorHex: c1,
      roofHex: theme.roofHex,
      trimHex: theme.trimHex,
    },
    {
      id: 'house_north',
      name: 'North Overwatch',
      kind: 'house',
      x: -20,
      z: -78,
      width: 12,
      depth: 10,
      floors: 2,
      floorHeight: FLOOR_STEP_HEIGHT,
      height: FLOOR_STEP_HEIGHT * 2,
      hasRooftopAccess: true,
      wallThickness: 0.42,
      doorSide: 'east',
      secondDoorSide: 'north',
      exteriorHex: c2,
      roofHex: theme.roofHex,
      trimHex: theme.trimHex,
    },
    {
      id: 'house_south',
      name: 'South Courtyard',
      kind: 'house',
      x: 22,
      z: 74,
      width: 13,
      depth: 10,
      floors: 1,
      floorHeight: 3.9,
      height: 3.9,
      hasRooftopAccess: false,
      wallThickness: 0.42,
      doorSide: 'west',
      secondDoorSide: 'north',
      exteriorHex: c0,
      roofHex: theme.roofHex,
      trimHex: theme.trimHex,
    },
    {
      id: 'barracks_east',
      name: 'East Citadel HQ',
      kind: 'barracks',
      x: 88,
      z: -22,
      width: 18,
      depth: 13,
      floors: 2,
      floorHeight: FLOOR_STEP_HEIGHT,
      height: FLOOR_STEP_HEIGHT * 2,
      hasRooftopAccess: true,
      wallThickness: 0.48,
      doorSide: 'west',
      secondDoorSide: 'south',
      exteriorHex: c2,
      roofHex: theme.roofHex,
      trimHex: theme.trimHex,
    },
    {
      id: 'hangar_west',
      name: 'West Tactical Hangar',
      kind: 'warehouse_open',
      x: -92,
      z: 46,
      width: 20,
      depth: 15,
      floors: 1,
      floorHeight: 5.6,
      height: 5.6,
      hasRooftopAccess: false,
      wallThickness: 0.5,
      doorSide: 'east',
      secondDoorSide: 'north',
      exteriorHex: c1,
      roofHex: theme.roofHex,
      trimHex: theme.trimHex,
    },
  ];

  return specs.map((b) => {
    const floorY = groundHeightAt(b.x, b.z);
    const stairRamps: StairRampSpec[] = [];

    if (b.floors === 2 && b.hasRooftopAccess) {
      const hw = b.width / 2;
      const hd = b.depth / 2;
      // Wide 2.1m exterior tactical stairway hugged along the building's north wall (always clear of south doors)
      // Flight 1: Ground -> 2nd floor mid-landing (runs west-to-east along north facade)
      const stairZMin = b.z - hd - 2.35;
      const stairZMax = b.z - hd - 0.15;
      stairRamps.push({
        minX: b.x - hw + 0.4,
        maxX: b.x + 0.6,
        minZ: stairZMin,
        maxZ: stairZMax,
        fromY: floorY,
        toY: floorY + b.floorHeight,
        ascendAxis: 'x+',
      });
      // Flight 2: 2nd floor landing -> Rooftop deck (continues east to rooftop parapet entrance)
      stairRamps.push({
        minX: b.x + 0.6,
        maxX: b.x + hw - 0.3,
        minZ: stairZMin,
        maxZ: stairZMax,
        fromY: floorY + b.floorHeight,
        toY: floorY + b.height + 0.16,
        ascendAxis: 'x+',
      });
      // Top rooftop entry bridge linking stair top cleanly onto the rooftop deck
      stairRamps.push({
        minX: b.x + hw - 2.4,
        maxX: b.x + hw + 0.2,
        minZ: b.z - hd - 2.35,
        maxZ: b.z - hd + 1.4,
        fromY: floorY + b.height + 0.16,
        toY: floorY + b.height + 0.16,
        ascendAxis: 'z+',
      });
    }

    return {
      ...b,
      floorY,
      stairRamps,
    };
  });
}

/**
 * Computes the walkable elevation at (x, z) accounting for:
 * - Natural terrain height
 * - Building interior ground floors
 * - Multi-story exterior staircases (smooth ramp interpolation!)
 * - 2-story building rooftops (when parachuting onto a roof OR stepping off the top of stairs!)
 */
export function rockSurfaceHeightAt(rock: WorldRockCollider, x: number, z: number): number | null {
  const dist = Math.hypot(x - rock.x, z - rock.z);
  if (dist > rock.radius) return null;
  const norm = dist / Math.max(0.1, rock.radius);
  // Multi-tier stepped rock ledges so characters can climb smoothly from outer ledge -> mid tier -> summit!
  if (norm <= 0.46) {
    return rock.baseY + rock.height;
  }
  if (norm <= 0.74) {
    return rock.baseY + rock.height * 0.64;
  }
  return rock.baseY + rock.height * 0.32;
}

/**
 * Central Tactical Overpass Bridge spanning the main north-south avenue cleanly
 * with smooth walkable west/east ramps and an elevated steel deck (1:1 with Three.js visuals).
 */
export const CENTRAL_OVERPASS_BRIDGE = {
  minZ: -21.2,
  maxZ: -14.8,
  westRampMinX: -22.5,
  westRampMaxX: -12.0,
  eastRampMinX: 12.0,
  eastRampMaxX: 22.5,
  deckHeight: 4.35,
} as const;

export function overpassBridgeSurfaceAt(x: number, z: number): number | null {
  const b = CENTRAL_OVERPASS_BRIDGE;
  if (z < b.minZ - 0.35 || z > b.maxZ + 0.35) return null;
  if (x < b.westRampMinX - 0.35 || x > b.eastRampMaxX + 0.35) return null;

  const baseY = Math.max(
    groundHeightAt(b.westRampMinX, (b.minZ + b.maxZ) * 0.5),
    groundHeightAt(b.eastRampMaxX, (b.minZ + b.maxZ) * 0.5),
    groundHeightAt(0, (b.minZ + b.maxZ) * 0.5),
  );
  const deckY = baseY + b.deckHeight;

  if (x >= b.westRampMaxX && x <= b.eastRampMinX) {
    return deckY;
  }
  if (x < b.westRampMaxX) {
    const t = Math.max(0, Math.min(1, (x - b.westRampMinX) / (b.westRampMaxX - b.westRampMinX)));
    return baseY + (deckY - baseY) * t;
  }
  const t = Math.max(0, Math.min(1, (b.eastRampMaxX - x) / (b.eastRampMaxX - b.eastRampMinX)));
  return baseY + (deckY - baseY) * t;
}

export function walkableFloorHeightAt(
  x: number,
  z: number,
  currentY: number,
  buildings: EnterableBuilding[],
  rocks: WorldRockCollider[] = [],
): number {
  let bestY = groundHeightAt(x, z);

  // Walkable Central Tactical Overpass Bridge (twin ramps + elevated span across avenue)
  const bridgeY = overpassBridgeSurfaceAt(x, z);
  if (bridgeY !== null && currentY + 1.35 >= bridgeY) {
    bestY = Math.max(bestY, bridgeY);
  }

  for (const b of buildings) {
    for (const ramp of b.stairRamps) {
      if (x >= ramp.minX - 0.32 && x <= ramp.maxX + 0.32 && z >= ramp.minZ - 0.32 && z <= ramp.maxZ + 0.32) {
        let t = 0;
        if (ramp.ascendAxis === 'x+') {
          t = (x - ramp.minX) / Math.max(0.1, ramp.maxX - ramp.minX);
        } else if (ramp.ascendAxis === 'x-') {
          t = (ramp.maxX - x) / Math.max(0.1, ramp.maxX - ramp.minX);
        } else if (ramp.ascendAxis === 'z+') {
          t = (z - ramp.minZ) / Math.max(0.1, ramp.maxZ - ramp.minZ);
        } else {
          t = (ramp.maxZ - z) / Math.max(0.1, ramp.maxZ - ramp.minZ);
        }
        t = Math.max(0, Math.min(1, t));
        const rampY = ramp.fromY + (ramp.toY - ramp.fromY) * t;
        if (currentY + 1.35 >= rampY) {
          bestY = Math.max(bestY, rampY);
        }
      }
    }

    const hw = b.width / 2;
    const hd = b.depth / 2;
    if (Math.abs(x - b.x) <= hw + 0.3 && Math.abs(z - b.z) <= hd + 0.3) {
      bestY = Math.max(bestY, b.floorY + 0.1);
      const roofTopY = b.floorY + b.height + 0.22;
      if (currentY + 0.95 >= roofTopY) {
        bestY = Math.max(bestY, roofTopY);
      }
    }
  }

  // Climbable multi-tier boulders & ridge rocks!
  for (const rock of rocks) {
    if (!rock.climbable) continue;
    const surfaceY = rockSurfaceHeightAt(rock, x, z);
    if (surfaceY !== null && currentY + 1.25 >= surfaceY) {
      bestY = Math.max(bestY, surfaceY);
    }
  }

  return bestY;
}

export function buildWorldArchitecture(buildings: EnterableBuilding[]): {
  obstacles: WorldObstacle[];
  doors: WorldDoor[];
} {
  const obstacles: WorldObstacle[] = [];
  const doors: WorldDoor[] = [];

  for (const b of buildings) {
    const hw = b.width / 2;
    const hd = b.depth / 2;
    const t = b.wallThickness;
    const ht = t / 2;
    const doorHalf = DOOR_OPEN_WIDTH / 2;

    const sides: Array<'north' | 'south' | 'east' | 'west'> = ['north', 'south', 'east', 'west'];
    for (const side of sides) {
      const hasDoor = side === b.doorSide || side === b.secondDoorSide;

      if (side === 'north' || side === 'south') {
        const wz = side === 'north' ? b.z - hd + ht : b.z + hd - ht;
        if (!hasDoor) {
          obstacles.push({
            id: `${b.id}_wall_${side}`,
            x: b.x,
            z: wz,
            halfW: hw,
            halfD: ht,
            height: b.height,
            baseY: b.floorY,
            kind: 'wall',
          });
        } else {
          const segW = (b.width - DOOR_OPEN_WIDTH) / 2;
          obstacles.push({
            id: `${b.id}_wall_${side}_L`,
            x: b.x - doorHalf - segW / 2,
            z: wz,
            halfW: segW / 2,
            halfD: ht,
            height: b.height,
            baseY: b.floorY,
            kind: 'wall',
          });
          obstacles.push({
            id: `${b.id}_wall_${side}_R`,
            x: b.x + doorHalf + segW / 2,
            z: wz,
            halfW: segW / 2,
            halfD: ht,
            height: b.height,
            baseY: b.floorY,
            kind: 'wall',
          });

          const hingeX = b.x - doorHalf;
          const closedYaw = 0;
          const openYaw = side === 'south' ? Math.PI * 0.58 : -Math.PI * 0.58;
          doors.push({
            id: `${b.id}_door_${side}`,
            buildingId: b.id,
            label: `${b.name} Door`,
            hingeX,
            hingeZ: wz,
            baseY: b.floorY,
            centerX: b.x,
            centerZ: wz,
            width: DOOR_OPEN_WIDTH,
            height: DOOR_HEIGHT,
            thickness: 0.14,
            closedYaw,
            openYaw,
            currentYaw: closedYaw,
            isOpen: false,
          });
        }
      } else {
        const wx = side === 'west' ? b.x - hw + ht : b.x + hw - ht;
        if (!hasDoor) {
          obstacles.push({
            id: `${b.id}_wall_${side}`,
            x: wx,
            z: b.z,
            halfW: ht,
            halfD: hd,
            height: b.height,
            baseY: b.floorY,
            kind: 'wall',
          });
        } else {
          const segD = (b.depth - DOOR_OPEN_WIDTH) / 2;
          obstacles.push({
            id: `${b.id}_wall_${side}_N`,
            x: wx,
            z: b.z - doorHalf - segD / 2,
            halfW: ht,
            halfD: segD / 2,
            height: b.height,
            baseY: b.floorY,
            kind: 'wall',
          });
          obstacles.push({
            id: `${b.id}_wall_${side}_S`,
            x: wx,
            z: b.z + doorHalf + segD / 2,
            halfW: ht,
            halfD: segD / 2,
            height: b.height,
            baseY: b.floorY,
            kind: 'wall',
          });

          const hingeZ = b.z - doorHalf;
          const closedYaw = -Math.PI / 2;
          const openYaw = side === 'east' ? closedYaw + Math.PI * 0.58 : closedYaw - Math.PI * 0.58;
          doors.push({
            id: `${b.id}_door_${side}`,
            buildingId: b.id,
            label: `${b.name} Door`,
            hingeX: wx,
            hingeZ,
            baseY: b.floorY,
            centerX: wx,
            centerZ: b.z,
            width: DOOR_OPEN_WIDTH,
            height: DOOR_HEIGHT,
            thickness: 0.14,
            closedYaw,
            openYaw,
            currentYaw: closedYaw,
            isOpen: false,
          });
        }
      }
    }
  }

  obstacles.push(
    { id: 'tower_central', x: 34, z: -28, halfW: 2.2, halfD: 2.2, height: 11.2, kind: 'tower' },
    { id: 'tower_barracks', x: 108, z: -42, halfW: 2.2, halfD: 2.2, height: 11.8, kind: 'tower' },
    { id: 'tower_harbor', x: -116, z: 24, halfW: 2.2, halfD: 2.2, height: 11.4, kind: 'tower' },
    { id: 'container_v1', x: -12, z: -12, halfW: 1.5, halfD: 3.8, height: 2.8, kind: 'container' },
    { id: 'container_v2', x: 14, z: -18, halfW: 3.8, halfD: 1.5, height: 2.8, kind: 'container' },
    { id: 'container_h1', x: -72, z: 62, halfW: 3.8, halfD: 1.5, height: 2.8, kind: 'container' },
    { id: 'container_h2', x: -82, z: 72, halfW: 1.5, halfD: 3.8, height: 2.8, kind: 'container' },
    { id: 'container_b1', x: 70, z: -38, halfW: 3.8, halfD: 1.5, height: 2.8, kind: 'container' },
    { id: 'barrier_road_1', x: -8.5, z: -28, halfW: 2.2, halfD: 0.55, height: 1.15, kind: 'barrier' },
    { id: 'barrier_road_2', x: 8.5, z: 32, halfW: 2.2, halfD: 0.55, height: 1.15, kind: 'barrier' },
    { id: 'barrier_east', x: 56, z: -8, halfW: 0.55, halfD: 2.5, height: 1.15, kind: 'barrier' },
    { id: 'barrier_west', x: -58, z: 10, halfW: 0.55, halfD: 2.5, height: 1.15, kind: 'barrier' },
  );

  return { obstacles, doors };
}

export function createWorldObstacles(): WorldObstacle[] {
  return buildWorldArchitecture(createEnterableBuildings('tokyo')).obstacles;
}

function getDoorBlocker(door: WorldDoor): WorldObstacle | null {
  if (door.isOpen) return null;
  const spansX = Math.abs(Math.cos(door.closedYaw)) > 0.5;
  return {
    id: door.id,
    x: door.centerX,
    z: door.centerZ,
    halfW: spansX ? door.width / 2 : 0.28,
    halfD: spansX ? 0.28 : door.width / 2,
    height: door.height,
    baseY: door.baseY,
    kind: 'wall',
  };
}

function createInitialBots(mode: GameMode): BotState[] {
  if (mode === '1v1') return [];
  const specs: Array<{
    id: string;
    name: string;
    archetype: BotState['archetype'];
    operatorId: OperatorId;
    weaponId: WeaponId;
    x: number;
    z: number;
    hp: number;
    indoorBuildingId?: string;
  }> = [
    { id: 'bot_1', name: 'MERC-01', archetype: 'rifleman', operatorId: 'viktor', weaponId: 'm4a1', x: -18, z: 14, hp: 100, indoorBuildingId: 'house_alpha' },
    { id: 'bot_2', name: 'MERC-02', archetype: 'flanker', operatorId: 'kaelen', weaponId: 'mp5sd', x: 20, z: 8, hp: 95, indoorBuildingId: 'house_bravo' },
    { id: 'bot_3', name: 'MERC-03', archetype: 'rifleman', operatorId: 'drax', weaponId: 'm4a1', x: 4, z: -22, hp: 105 },
    { id: 'bot_4', name: 'MERC-04', archetype: 'sniper', operatorId: 'valkyra', weaponId: 'm24', x: 30, z: -20, hp: 90 },
    { id: 'bot_5', name: 'MERC-05', archetype: 'heavy', operatorId: 'drax', weaponId: 'm870', x: -20, z: -78, hp: 135, indoorBuildingId: 'house_north' },
    { id: 'bot_6', name: 'MERC-06', archetype: 'flanker', operatorId: 'aether', weaponId: 'mp5sd', x: 22, z: 74, hp: 95, indoorBuildingId: 'house_south' },
    { id: 'bot_7', name: 'MERC-07', archetype: 'heavy', operatorId: 'viktor', weaponId: 'm4a1', x: 88, z: -22, hp: 140, indoorBuildingId: 'barracks_east' },
    { id: 'bot_8', name: 'MERC-08', archetype: 'rifleman', operatorId: 'kaelen', weaponId: 'm4a1', x: 74, z: -26, hp: 105 },
    { id: 'bot_9', name: 'MERC-09', archetype: 'sniper', operatorId: 'valkyra', weaponId: 'm24', x: -92, z: 46, hp: 95, indoorBuildingId: 'hangar_west' },
    { id: 'bot_10', name: 'MERC-10', archetype: 'flanker', operatorId: 'aether', weaponId: 'mp5sd', x: -74, z: 48, hp: 95 },
  ];

  return specs.map((s, idx) => ({
    ...s,
    y: groundHeightAt(s.x, s.z),
    vx: 0,
    vz: 0,
    yaw: idx * 0.9,
    maxHp: s.hp,
    alive: true,
    deathTimer: 0,
    ragdollVx: 0,
    ragdollVy: 0,
    ragdollVz: 0,
    ragdollPitch: 0,
    ragdollRoll: 0,
    ragdollSpin: 0,
    ragdollGrounded: false,
    fireCooldown: 1.0 + idx * 0.22,
    telegraphTimer: 0,
    patrolAnchorX: s.x,
    patrolAnchorZ: s.z,
    patrolAngle: idx * 1.15,
    hitFlashTimer: 0,
    stunTimer: 0,
    alerted: false,
  }));
}

function createInitialVehicles(
  playerVehicleId: VehicleId,
  playerVehicleSkinId: VehicleSkinId,
  dropZone: { worldX: number; worldZ: number },
): VehicleState[] {
  const secondaryId: VehicleId =
    playerVehicleId === 'phantom_bike'
      ? 'interceptor'
      : playerVehicleId === 'raptor'
        ? 'phantom_bike'
        : 'raptor';
  const tertiaryId: VehicleId =
    playerVehicleId === 'interceptor'
      ? 'phantom_bike'
      : playerVehicleId === 'phantom_bike'
        ? 'raptor'
        : 'interceptor';

  const spawns: Array<{
    id: string;
    specId: VehicleId;
    skinId: VehicleSkinId;
    x: number;
    z: number;
    yaw: number;
  }> = [
    {
      id: 'veh_primary',
      specId: playerVehicleId,
      skinId: playerVehicleSkinId,
      x: dropZone.worldX + 5.2,
      z: dropZone.worldZ + 6.5,
      yaw: 0,
    },
    {
      id: 'veh_plaza_alt',
      specId: secondaryId,
      skinId: 'arctic_steel',
      x: dropZone.worldX - 6.0,
      z: dropZone.worldZ + 7.2,
      yaw: 0.35,
    },
    {
      id: 'veh_highway_center',
      specId: tertiaryId,
      skinId: 'obsidian',
      x: -4.2,
      z: 28,
      yaw: Math.PI,
    },
    {
      id: 'veh_highway_north',
      specId: 'phantom_bike',
      skinId: 'obsidian',
      x: 4.5,
      z: -86,
      yaw: 0,
    },
    {
      id: 'veh_barracks',
      specId: 'raptor',
      skinId: 'sandstorm',
      x: 72,
      z: -14,
      yaw: Math.PI * 0.5,
    },
    {
      id: 'veh_harbor',
      specId: 'interceptor',
      skinId: 'arctic_steel',
      x: -74,
      z: 36,
      yaw: -Math.PI * 0.5,
    },
  ];

  return spawns.map((sp) => {
    const spec = VEHICLES[sp.specId];
    return {
      id: sp.id,
      specId: sp.specId,
      skinId: sp.skinId,
      x: sp.x,
      y: groundHeightAt(sp.x, sp.z),
      z: sp.z,
      vx: 0,
      vz: 0,
      yaw: sp.yaw,
      speed: 0,
      steerAngle: 0,
      wheelSpin: 0,
      pitch: 0,
      roll: 0,
      suspensionCompression: 0,
      suspensionVel: 0,
      tireSquash: 0,
      crashTimer: 0,
      damagePct: 0,
      hp: spec.armor,
      maxHp: spec.armor,
      drifting: false,
      boosting: false,
      headlightsOn: true,
      doorOpenProgress: 0,
      bulletHitCount: 0,
    };
  });
}

function createInitialLoot(
  buildings: EnterableBuilding[],
  dropZone: { worldX: number; worldZ: number },
): WorldLootItem[] {
  const items: WorldLootItem[] = [
    {
      id: 'loot_drop_ammo',
      kind: 'ammo',
      rarity: 'rare',
      label: 'Tactical Ammo Crate (+60)',
      amount: 60,
      x: dropZone.worldX - 3.6,
      y: groundHeightAt(dropZone.worldX - 3.6, dropZone.worldZ + 9.4),
      z: dropZone.worldZ + 9.4,
      collected: false,
    },
    {
      id: 'loot_drop_armor',
      kind: 'armor',
      rarity: 'epic',
      label: 'Titanium Armor Plate (+45)',
      amount: 45,
      x: dropZone.worldX + 4.4,
      y: groundHeightAt(dropZone.worldX + 4.4, dropZone.worldZ + 14.2),
      z: dropZone.worldZ + 14.2,
      collected: false,
    },
    {
      id: 'loot_drop_medkit',
      kind: 'medkit',
      rarity: 'rare',
      label: 'Combat Trauma Medkit (+45 HP)',
      amount: 45,
      x: dropZone.worldX - 8.2,
      y: groundHeightAt(dropZone.worldX - 8.2, dropZone.worldZ + 2.5),
      z: dropZone.worldZ + 2.5,
      collected: false,
    },
    {
      id: 'loot_drop_legendary',
      kind: 'credits',
      rarity: 'legendary',
      label: 'Apex Supply Vault (+350 CR · +50 ARMOR)',
      amount: 350,
      x: 0,
      y: groundHeightAt(0, -18),
      z: -18,
      collected: false,
    },
  ];

  buildings.forEach((b, idx) => {
    const kinds: Array<{ kind: WorldLootItem['kind']; rarity: WorldLootItem['rarity']; label: string; amount: number }> = [
      { kind: 'armor', rarity: 'epic', label: 'Ballistic Armor Rig (+50)', amount: 50 },
      { kind: 'ammo', rarity: 'common', label: 'Match Ammo Pack (+50)', amount: 50 },
      { kind: 'medkit', rarity: 'rare', label: 'Field Medkit (+45 HP)', amount: 45 },
      { kind: 'grenade', rarity: 'epic', label: 'Ordnance Pack (+2 Grenades)', amount: 2 },
      { kind: 'credits', rarity: 'legendary', label: 'Intel Data Core (+250 CR)', amount: 250 },
      { kind: 'ammo', rarity: 'rare', label: 'High-Velocity Ammo (+75)', amount: 75 },
    ];
    const spec = kinds[idx % kinds.length];
    const lx = b.x + (idx % 2 === 0 ? -1.4 : 1.4);
    const lz = b.z + (idx % 2 === 0 ? 1.2 : -1.2);
    const ly = b.floors === 2 && idx % 2 === 1 ? b.floorY + b.floorHeight : b.floorY;
    items.push({
      id: `loot_b_${idx}`,
      kind: spec.kind,
      rarity: spec.rarity,
      label: spec.label,
      amount: spec.amount,
      x: lx,
      y: ly,
      z: lz,
      collected: false,
    });
  });

  return items;
}

export function createWorldSimState(options: {
  mode: GameMode;
  botDifficulty?: BotDifficulty;
  botTeammateOperatorId?: OperatorId | null;
  mapThemeId?: MapThemeId;
  dropZoneId?: DropZoneId;
  operatorId: OperatorId;
  operatorSkinId: OperatorSkinId;
  implantId?: ImplantId;
  visorTintId?: VisorTintId;
  tacticalGear?: TacticalGearLoadout;
  weaponId: WeaponId;
  weaponSkinId: WeaponSkinId;
  weaponAttachments?: WeaponAttachments;
  vehicleId: VehicleId;
  vehicleSkinId: VehicleSkinId;
  skipPlaneDrop?: boolean;
}): WorldSimState {
  const weapon = WEAPONS[options.weaponId];
  const botDifficulty: BotDifficulty = options.botDifficulty || 'veteran';
  const mapThemeId: MapThemeId = options.mapThemeId || 'tokyo';
  const theme = MAP_THEMES[mapThemeId];
  const dropZoneId: DropZoneId = options.dropZoneId || 'valkyrie_village';
  const dropZone = DROP_ZONES[dropZoneId];
  const skipDrop = Boolean(options.skipPlaneDrop) || options.mode === '1v1';
  const implantId: ImplantId = options.implantId || 'neural_reflex';
  const visorTintId: VisorTintId = options.tacticalGear?.visorTintId || options.visorTintId || 'ice_cyan';
  const tacticalGear: TacticalGearLoadout = options.tacticalGear
    ? { ...options.tacticalGear, visorTintId }
    : { ...DEFAULT_TACTICAL_GEAR, visorTintId };
  const weaponAttachments: WeaponAttachments = options.weaponAttachments || { ...DEFAULT_WEAPON_ATTACHMENTS };
  const implant = IMPLANTS[implantId];

  const buildings = createEnterableBuildings(mapThemeId);
  const { obstacles, doors } = buildWorldArchitecture(buildings);
  const trees = createWorldTrees(mapThemeId);
  const rocks = createWorldRocks(mapThemeId);
  const opSpec = OPERATORS[options.operatorId] || OPERATORS.kaelen;

  const startX = skipDrop ? dropZone.worldX : dropZone.worldX - 65;
  const startZ = skipDrop ? dropZone.worldZ + 12 : dropZone.worldZ - 75;
  const startY = skipDrop ? groundHeightAt(startX, startZ) : 108;

  const is1v1 = options.mode === '1v1';
  const maxArmor = 100 + implant.armorBonus;
  const diffHpMult = botDifficulty === 'recruit' ? 0.78 : botDifficulty === 'nightmare' ? 1.28 : 1.0;

  const bots = createInitialBots(options.mode).map((b) => ({
    ...b,
    hp: Math.round(b.hp * diffHpMult),
    maxHp: Math.round(b.maxHp * diffHpMult),
  }));

  if (options.botTeammateOperatorId && !is1v1) {
    const allyOp = OPERATORS[options.botTeammateOperatorId] || OPERATORS.valkyra;
    const allyX = dropZone.worldX + 2.6;
    const allyZ = dropZone.worldZ + 13.8;
    bots.push({
      id: 'ally_bot_1',
      name: `ALLY · ${allyOp.firstName.toUpperCase()}`,
      archetype: 'rifleman',
      operatorId: allyOp.id,
      weaponId: 'm4a1',
      x: allyX,
      y: groundHeightAt(allyX, allyZ),
      z: allyZ,
      vx: 0,
      vz: 0,
      yaw: 0,
      hp: 220,
      maxHp: 220,
      alive: true,
      deathTimer: 0,
      ragdollVx: 0,
      ragdollVy: 0,
      ragdollVz: 0,
      ragdollPitch: 0,
      ragdollRoll: 0,
      ragdollSpin: 0,
      ragdollGrounded: false,
      fireCooldown: 0.6,
      telegraphTimer: 0,
      patrolAnchorX: allyX,
      patrolAnchorZ: allyZ,
      patrolAngle: 0,
      hitFlashTimer: 0,
      stunTimer: 0,
      alerted: true,
      isAlly: true,
    });
  }

  const safeZone: SafeZoneState = {
    centerX: 0,
    centerZ: -32,
    currentRadius: 195,
    targetRadius: 46,
    shrinkRate: is1v1 ? 0 : 0.75,
    damagePerSec: 4.5,
    phase: 1,
    outsideDamageAccum: 0,
  };

  return {
    mode: options.mode,
    botDifficulty,
    mapThemeId,
    dropZoneId,
    operatorId: options.operatorId,
    operatorSkinId: options.operatorSkinId,
    implantId,
    visorTintId,
    tacticalGear,
    weaponSkinId: options.weaponSkinId,
    weaponAttachments,
    elapsedTime: 0,
    player: {
      phase: skipDrop ? 'ground' : 'plane',
      x: startX,
      y: startY,
      z: startZ,
      vx: 0,
      vy: 0,
      vz: 0,
      yaw: 0,
      pitch: 0,
      hp: 200,
      maxHp: 200,
      armor: maxArmor,
      maxArmor,
      grounded: skipDrop,
      crouching: false,
      prone: false,
      sprinting: false,
      weaponId: options.weaponId,
      ammoInMag: weapon.magSize,
      reserveAmmo: weapon.reserveMax,
      reloadTimer: 0,
      fireCooldown: 0,
      ads: false,
      scopeZoomIndex: 0,
      recoilOffset: 0,
      burstCount: 0,
      sprayResetTimer: 0,
      inVehicleId: null,
      vehicleEnterPhase: 'none',
      vehicleEnterTimer: 0,
      enteringVehicleId: null,
      enteringStartX: startX,
      enteringStartZ: startZ,
      parachuteOpenProgress: 0,
      parachuteSway: 0,
      kills: 0,
      headshots: 0,
      damageDealt: 0,
      hitFlashTimer: 0,
      activeEmote: 'none',
      emoteTimer: 0,
      aimDistance: 0,
      specialCooldown: 0,
      specialMaxCooldown: opSpec.specialMove.cooldown,
      specialActiveTimer: 0,
      speedBoostTimer: 0,
      grenadeCount: 3,
      grenadeCooldown: 0,
      boosterCount: 3,
      boosterActiveTimer: 0,
      boosterCooldown: 0,
      meleeTimer: 0,
      shotsFired: 0,
      shotsHit: 0,
      killstreak: 0,
      creditsEarned: 0,
    },
    plane: {
      x: startX,
      y: 112,
      z: startZ,
      yaw: Math.atan2(dropZone.worldX - startX, dropZone.worldZ - startZ),
      speed: 28,
      active: !skipDrop,
    },
    vehicles: createInitialVehicles(options.vehicleId, options.vehicleSkinId, dropZone),
    bots,
    loot: createInitialLoot(buildings, dropZone),
    pings: [],
    safeZone,
    grenades: [],
    obstacles,
    trees,
    rocks,
    buildings,
    doors,
    projectiles: [],
    bulletHoleClusters: [],
    mission: is1v1
      ? {
          stage: 2,
          title: `1V1 DUEL · ${theme.name.toUpperCase()}`,
          objective: 'Breach 2-story buildings, drive vehicles & eliminate your online rival (First to 5)',
          current: 0,
          target: 5,
          extractX: 0,
          extractZ: -60,
          completed: false,
        }
      : {
          stage: skipDrop ? 2 : 1,
          title: skipDrop ? `PHASE 2 · ${theme.name.toUpperCase()}` : `PHASE 1 · DROP ${theme.name.toUpperCase()}`,
          objective: skipDrop
            ? 'Clear enemy squads across 2-story buildings & avenues (0/6 eliminated)'
            : `Press [F] or [SPACE] to HALO jump over ${theme.name}`,
          current: 0,
          target: skipDrop ? 6 : 1,
          extractX: 0,
          extractZ: -95,
          completed: false,
        },
    outcome: 'none',
    callout: skipDrop
      ? {
          text: is1v1 ? '1V1 GUNFIGHT LIVE' : `${theme.name.toUpperCase()} LIVE`,
          subtext: '[E] DOORS / VEHICLES · [F] LOOT · [P] PING · [V] 1ST/3RD CAM · [M] MAP',
          accent: 'gold',
          timer: 3.4,
        }
      : {
          text: `C-130 APPROACH · ${theme.name.toUpperCase()}`,
          subtext: 'PRESS [F] OR [SPACE] TO JUMP · LAND ON ROOFTOPS OR STREETS',
          accent: 'steel',
          timer: 3.8,
        },
    hitMarkerTimer: 0,
    hitMarkerHeadshot: false,
    hitstopTimer: 0,
    killVignetteTimer: 0,
    cameraTrauma: 0,
    seq: 1,
  };
}

/**
 * Resolves 2D circle against solid walls, closed doors, AND solid tree trunks!
 * Respects vertical elevation `entityY` so players walking on 2-story rooftops don't collide with ground-floor walls!
 */
export function resolveCircleVsWorld(
  x: number,
  z: number,
  entityY: number,
  radius: number,
  obstacles: WorldObstacle[],
  doors: WorldDoor[],
  trees: WorldTreeCollider[],
  rocks: WorldRockCollider[] = [],
  vehicles: VehicleState[] = [],
  excludeVehicleId?: string | null,
): { x: number; z: number; collided: boolean; normalX: number; normalZ: number } {
  let rx = x;
  let rz = z;
  let collided = false;
  let normalX = 0;
  let normalZ = 0;

  const resolveAABB = (obs: WorldObstacle) => {
    const baseY = obs.baseY !== undefined ? obs.baseY : groundHeightAt(obs.x, obs.z);
    if (entityY >= baseY + obs.height - 0.38) return;

    const closestX = Math.max(obs.x - obs.halfW, Math.min(rx, obs.x + obs.halfW));
    const closestZ = Math.max(obs.z - obs.halfD, Math.min(rz, obs.z + obs.halfD));
    const dx = rx - closestX;
    const dz = rz - closestZ;
    const distSq = dx * dx + dz * dz;
    if (distSq < radius * radius) {
      collided = true;
      const dist = Math.sqrt(distSq);
      if (dist > 0.0001) {
        const push = radius - dist;
        const nx = dx / dist;
        const nz = dz / dist;
        rx += nx * push;
        rz += nz * push;
        normalX += nx;
        normalZ += nz;
      } else {
        const penX = obs.halfW + radius - Math.abs(rx - obs.x);
        const penZ = obs.halfD + radius - Math.abs(rz - obs.z);
        if (penX < penZ) {
          const s = rx < obs.x ? -1 : 1;
          rx += s * penX;
          normalX += s;
        } else {
          const s = rz < obs.z ? -1 : 1;
          rz += s * penZ;
          normalZ += s;
        }
      }
    }
  };

  for (let pass = 0; pass < 2; pass++) {
    for (const obs of obstacles) resolveAABB(obs);
    for (const d of doors) {
      const blocker = getDoorBlocker(d);
      if (blocker) resolveAABB(blocker);
    }

    // Solid cylindrical tree trunk collisions (zero clipping through trees!)
    for (const tree of trees) {
      const minDist = radius + tree.radius;
      const dx = rx - tree.x;
      const dz = rz - tree.z;
      const distSq = dx * dx + dz * dz;
      if (distSq < minDist * minDist) {
        collided = true;
        const dist = Math.sqrt(distSq);
        const nx = dist > 0.0001 ? dx / dist : 1;
        const nz = dist > 0.0001 ? dz / dist : 0;
        const push = minDist - dist;
        rx += nx * push;
        rz += nz * push;
        normalX += nx;
        normalZ += nz;
      }
    }

    // Solid multi-tier climbable rock collisions:
    // Blocks walking through rock core when below ledge/summit, while allowing climbing onto stepped ledges!
    for (const rock of rocks) {
      const rockTop = rock.baseY + rock.height;
      if (entityY >= rockTop - 0.2) continue;

      // Determine blocking radius for entity's current elevation tier
      const isVehicle = radius > 1.2;
      let blockingRadius = rock.radius;
      if (!isVehicle && rock.climbable) {
        if (entityY + 1.15 >= rockTop) {
          blockingRadius = 0; // Can step onto summit
        } else if (entityY + 1.15 >= rock.baseY + rock.height * 0.64) {
          blockingRadius = rock.radius * 0.44; // Can stand on mid-tier ledge, blocked by summit core
        } else if (entityY + 1.15 >= rock.baseY + rock.height * 0.32) {
          blockingRadius = rock.radius * 0.72; // Can stand on lower ledge, blocked by inner tiers
        }
      }

      if (blockingRadius <= 0.05) continue;
      const minDist = radius + blockingRadius;
      const dx = rx - rock.x;
      const dz = rz - rock.z;
      const distSq = dx * dx + dz * dz;
      if (distSq < minDist * minDist) {
        collided = true;
        const dist = Math.sqrt(distSq);
        const nx = dist > 0.0001 ? dx / dist : 1;
        const nz = dist > 0.0001 ? dz / dist : 0;
        const push = minDist - dist;
        rx += nx * push;
        rz += nz * push;
        normalX += nx;
        normalZ += nz;
      }
    }

    // Solid parked vehicle collisions for on-foot characters (zero walking through cars!)
    if (radius < 1.2) {
      for (const v of vehicles) {
        if (excludeVehicleId && v.id === excludeVehicleId) continue;
        if (entityY >= v.y + 1.95) continue;
        const minDist = radius + 1.65;
        const dx = rx - v.x;
        const dz = rz - v.z;
        const distSq = dx * dx + dz * dz;
        if (distSq < minDist * minDist) {
          collided = true;
          const dist = Math.sqrt(distSq);
          const nx = dist > 0.0001 ? dx / dist : 1;
          const nz = dist > 0.0001 ? dz / dist : 0;
          const push = minDist - dist;
          rx += nx * push;
          rz += nz * push;
          normalX += nx;
          normalZ += nz;
        }
      }
    }
  }

  const dFromCenter = Math.hypot(rx, rz);
  if (dFromCenter > WORLD_RADIUS) {
    const s = WORLD_RADIUS / dFromCenter;
    normalX -= rx / dFromCenter;
    normalZ -= rz / dFromCenter;
    rx *= s;
    rz *= s;
    collided = true;
  }

  const nLen = Math.hypot(normalX, normalZ);
  if (nLen > 0.0001) {
    normalX /= nLen;
    normalZ /= nLen;
  }

  return { x: rx, z: rz, collided, normalX, normalZ };
}

/**
 * Zero-clipping solid separation between characters (player vs bots & bot vs bot).
 */
export function resolveCharacterSeparation(state: WorldSimState): void {
  const p = state.player;
  const minSep = PLAYER_RADIUS * 2.15;

  if (p.phase === 'ground') {
    for (const bot of state.bots) {
      if (!bot.alive) continue;
      if (Math.abs(p.y - bot.y) > 1.7) continue;
      const dx = p.x - bot.x;
      const dz = p.z - bot.z;
      const dist = Math.hypot(dx, dz);
      if (dist < minSep) {
        const nx = dist > 0.001 ? dx / dist : 1;
        const nz = dist > 0.001 ? dz / dist : 0;
        const push = (minSep - dist) * 0.55;
        p.x += nx * push;
        p.z += nz * push;
        bot.x -= nx * push * 0.85;
        bot.z -= nz * push * 0.85;
      }
    }
  }

  for (let i = 0; i < state.bots.length; i++) {
    const a = state.bots[i];
    if (!a.alive) continue;
    for (let j = i + 1; j < state.bots.length; j++) {
      const b = state.bots[j];
      if (!b.alive) continue;
      if (Math.abs(a.y - b.y) > 1.7) continue;
      const dx = a.x - b.x;
      const dz = a.z - b.z;
      const dist = Math.hypot(dx, dz);
      if (dist < minSep) {
        const nx = dist > 0.001 ? dx / dist : 1;
        const nz = dist > 0.001 ? dz / dist : 0;
        const push = (minSep - dist) * 0.5;
        a.x += nx * push;
        a.z += nz * push;
        b.x -= nx * push;
        b.z -= nz * push;
      }
    }
  }
}

/**
 * Fires the active operator's signature Special Move ([Q]) with shockwave damage, ragdoll impulse & buffs.
 */
export function triggerCharacterSpecial(state: WorldSimState, events: WorldEvent[]): boolean {
  const p = state.player;
  if (p.phase !== 'ground' || p.specialCooldown > 0) return false;
  const op = OPERATORS[state.operatorId] || OPERATORS.kaelen;
  const spec = op.specialMove;

  p.specialCooldown = spec.cooldown;
  p.specialMaxCooldown = spec.cooldown;
  p.specialActiveTimer = 1.0;
  if (spec.armorGrant) {
    p.armor = Math.min(p.maxArmor, p.armor + spec.armorGrant);
  }
  if (spec.speedBoostSec) {
    p.speedBoostTimer = Math.max(p.speedBoostTimer, spec.speedBoostSec);
  }

  state.cameraTrauma = Math.min(0.95, state.cameraTrauma + 0.42);
  state.callout = {
    text: spec.name.toUpperCase(),
    subtext: `${op.firstName.toUpperCase()} · ${spec.tag}`,
    accent: 'gold',
    timer: 2.2,
  };

  events.push({
    type: 'special_pulse',
    x: p.x,
    y: p.y + 1.05,
    z: p.z,
    colorHex: spec.colorHex,
    radius: spec.radius,
    intensity: 1.8,
    text: spec.name,
  });

  for (const bot of state.bots) {
    if (!bot.alive) continue;
    const dx = bot.x - p.x;
    const dz = bot.z - p.z;
    const dist = Math.hypot(dx, dz);
    if (dist <= spec.radius) {
      const falloff = 1 - (dist / spec.radius) * 0.45;
      const dmg = Math.round(spec.damage * falloff);
      bot.hp = Math.max(0, bot.hp - dmg);
      bot.hitFlashTimer = 0.28;
      bot.alerted = true;
      p.damageDealt += dmg;
      state.hitMarkerTimer = 0.28;
      state.hitMarkerHeadshot = bot.hp <= 0;

      const nx = dist > 0.05 ? dx / dist : 1;
      const nz = dist > 0.05 ? dz / dist : 0;

      events.push({
        type: 'blood_impact',
        x: bot.x,
        y: bot.y + 1.1,
        z: bot.z,
        dirX: nx,
        dirY: 0.55,
        dirZ: nz,
        intensity: 1.9,
      });

      if (bot.hp <= 0) {
        bot.alive = false;
        bot.deathTimer = 0.01;
        bot.ragdollVx = nx * 11.5;
        bot.ragdollVy = 5.4;
        bot.ragdollVz = nz * 11.5;
        bot.ragdollSpin = (Math.sin(state.seq + dist) >= 0 ? 1 : -1) * 7.2;
        bot.ragdollGrounded = false;
        p.kills += 1;
        state.hitstopTimer = 0.05;
        state.killVignetteTimer = 0.5;
        events.push({
          type: 'bot_killed',
          x: bot.x,
          y: bot.y + 1.1,
          z: bot.z,
          botId: bot.id,
          intensity: 1.8,
          text: spec.name.toUpperCase(),
        });
        if (state.mission.stage === 2) {
          state.mission.current = Math.min(state.mission.target, p.kills);
          state.mission.objective = `Clear enemy squads across 2-story buildings & avenues (${state.mission.current}/${state.mission.target})`;
        }
      } else {
        // Knock back surviving bots cleanly
        const pushRes = resolveCircleVsWorld(
          bot.x + nx * 2.2,
          bot.z + nz * 2.2,
          bot.y,
          0.46,
          state.obstacles,
          state.doors,
          state.trees,
          state.rocks,
          state.vehicles,
        );
        bot.x = pushRes.x;
        bot.z = pushRes.z;
      }
    }
  }

  return true;
}

/**
 * Throws the equipped tactical grenade ([G]) along a ballistic gravity arc.
 */
export function triggerGrenadeThrow(state: WorldSimState, events: WorldEvent[]): boolean {
  const p = state.player;
  if (p.phase !== 'ground' || p.grenadeCount <= 0 || p.grenadeCooldown > 0) return false;
  const spec = GRENADES[state.tacticalGear.grenadeId] || GRENADES.frag_m67;
  p.grenadeCount -= 1;
  p.grenadeCooldown = 0.85;
  p.activeEmote = 'none';

  const cosPitch = Math.cos(p.pitch);
  const dx = -Math.sin(p.yaw) * cosPitch;
  const dy = Math.sin(p.pitch) + 0.34;
  const dz = -Math.cos(p.yaw) * cosPitch;
  const throwSpeed = 19.5;

  state.seq += 1;
  state.grenades.push({
    id: state.seq,
    grenadeId: spec.id,
    x: p.x + dx * 0.7,
    y: p.y + (p.prone ? 0.55 : p.crouching ? 1.05 : 1.45),
    z: p.z + dz * 0.7,
    vx: dx * throwSpeed + p.vx * 0.35,
    vy: dy * throwSpeed,
    vz: dz * throwSpeed + p.vz * 0.35,
    fuse: spec.fuseSec,
    fromPlayer: true,
  });

  events.push({
    type: 'grenade_throw',
    x: p.x,
    y: p.y + 1.4,
    z: p.z,
    grenadeId: spec.id,
    intensity: 1,
    text: spec.name,
  });
  return true;
}

/**
 * Triggers the equipped Adrenaline Booster ([X]) for instant recovery and combat buff.
 */
export function triggerAdrenalineBooster(state: WorldSimState, events: WorldEvent[]): boolean {
  const p = state.player;
  if ((p.phase !== 'ground' && p.phase !== 'driving') || p.boosterCount <= 0 || p.boosterCooldown > 0) return false;
  const spec = BOOSTERS[state.tacticalGear.boosterId] || BOOSTERS.combat_stim;
  p.boosterCount -= 1;
  p.boosterCooldown = 2.0;
  p.boosterActiveTimer = spec.durationSec;
  p.hp = Math.min(p.maxHp, p.hp + spec.healAmount);
  p.armor = Math.min(p.maxArmor, p.armor + spec.armorAmount);
  if (spec.speedMult > 1.05) {
    p.speedBoostTimer = Math.max(p.speedBoostTimer, spec.durationSec);
  }
  state.callout = {
    text: spec.name.toUpperCase(),
    subtext: `+${spec.healAmount} HP · +${spec.armorAmount} ARMOR · ${spec.tag}`,
    accent: 'gold',
    timer: 2.2,
  };
  events.push({
    type: 'booster_use',
    x: p.x,
    y: p.y + 1.2,
    z: p.z,
    colorHex: spec.colorHex,
    intensity: 1.2,
    text: spec.name,
  });
  return true;
}

/**
 * Executes a fast close-quarters melee strike ([V]) with knockback and visceral blood hit.
 */
export function triggerMeleeStrike(state: WorldSimState, events: WorldEvent[]): boolean {
  const p = state.player;
  if (p.phase !== 'ground' || p.meleeTimer > 0) return false;
  p.meleeTimer = 0.42;
  p.activeEmote = 'none';
  const fwdX = -Math.sin(p.yaw);
  const fwdZ = -Math.cos(p.yaw);

  events.push({
    type: 'melee_swing',
    x: p.x + fwdX * 0.9,
    y: p.y + 1.25,
    z: p.z + fwdZ * 0.9,
    dirX: fwdX,
    dirY: 0,
    dirZ: fwdZ,
    intensity: 1,
  });

  for (const bot of state.bots) {
    if (!bot.alive) continue;
    const dx = bot.x - p.x;
    const dz = bot.z - p.z;
    const dist = Math.hypot(dx, dz);
    if (dist <= 3.1 && Math.abs(bot.y - p.y) < 1.8) {
      const nx = dist > 0.05 ? dx / dist : fwdX;
      const nz = dist > 0.05 ? dz / dist : fwdZ;
      const dot = nx * fwdX + nz * fwdZ;
      if (dot > 0.2 || dist < 1.25) {
        const dmg = 68;
        bot.hp = Math.max(0, bot.hp - dmg);
        bot.hitFlashTimer = 0.25;
        bot.alerted = true;
        p.damageDealt += dmg;
        state.hitMarkerTimer = 0.22;
        state.hitMarkerHeadshot = bot.hp <= 0;
        state.cameraTrauma = Math.min(0.95, state.cameraTrauma + 0.28);
        events.push({
          type: 'blood_impact',
          x: bot.x,
          y: bot.y + 1.2,
          z: bot.z,
          dirX: nx,
          dirY: 0.35,
          dirZ: nz,
          intensity: 1.65,
        });
        if (bot.hp <= 0) {
          bot.alive = false;
          bot.deathTimer = 0.01;
          bot.ragdollVx = nx * 9.5;
          bot.ragdollVy = 3.8;
          bot.ragdollVz = nz * 9.5;
          bot.ragdollSpin = (Math.sin(state.seq) >= 0 ? 1 : -1) * 6.0;
          bot.ragdollGrounded = false;
          p.kills += 1;
          state.hitstopTimer = 0.045;
          state.killVignetteTimer = 0.45;
          events.push({
            type: 'bot_killed',
            x: bot.x,
            y: bot.y + 1.1,
            z: bot.z,
            botId: bot.id,
            intensity: 1.5,
            text: 'MELEE TAKEDOWN',
          });
          if (state.mission.stage === 2) {
            state.mission.current = Math.min(state.mission.target, p.kills);
            state.mission.objective = `Clear enemy squads across 2-story buildings & avenues (${state.mission.current}/${state.mission.target})`;
          }
        } else {
          const pushed = resolveCircleVsWorld(
            bot.x + nx * 1.8,
            bot.z + nz * 1.8,
            bot.y,
            0.46,
            state.obstacles,
            state.doors,
            state.trees,
            state.rocks,
            state.vehicles,
          );
          bot.x = pushed.x;
          bot.z = pushed.z;
        }
      }
    }
  }
  return true;
}

function rayIntersectsAABBWithNormal(
  ox: number,
  oy: number,
  oz: number,
  dx: number,
  dy: number,
  dz: number,
  obs: WorldObstacle,
  maxDist: number,
): { t: number; nx: number; ny: number; nz: number } | null {
  const baseY = obs.baseY !== undefined ? obs.baseY : groundHeightAt(obs.x, obs.z);
  const minX = obs.x - obs.halfW;
  const maxX = obs.x + obs.halfW;
  const minY = baseY - 0.5;
  const maxY = baseY + obs.height;
  const minZ = obs.z - obs.halfD;
  const maxZ = obs.z + obs.halfD;

  let tmin = 0;
  let tmax = maxDist;
  let nx = 0;
  let ny = 0;
  let nz = 0;

  const axes: Array<[number, number, number, number, number, number, number]> = [
    [ox, dx, minX, maxX, 1, 0, 0],
    [oy, dy, minY, maxY, 0, 1, 0],
    [oz, dz, minZ, maxZ, 0, 0, 1],
  ];

  for (const [o, d, bmin, bmax, ax, ay, az] of axes) {
    if (Math.abs(d) < 1e-6) {
      if (o < bmin || o > bmax) return null;
    } else {
      let t1 = (bmin - o) / d;
      let t2 = (bmax - o) / d;
      let sign = -1;
      if (t1 > t2) {
        const tmp = t1;
        t1 = t2;
        t2 = tmp;
        sign = 1;
      }
      if (t1 > tmin) {
        tmin = t1;
        nx = ax * sign;
        ny = ay * sign;
        nz = az * sign;
      }
      tmax = Math.min(tmax, t2);
      if (tmin > tmax) return null;
    }
  }

  return tmin > 0.05 ? { t: tmin, nx, ny, nz } : null;
}

export function rayIntersectsAABB(
  ox: number,
  oy: number,
  oz: number,
  dx: number,
  dy: number,
  dz: number,
  obs: WorldObstacle,
  maxDist: number,
): number | null {
  const hit = rayIntersectsAABBWithNormal(ox, oy, oz, dx, dy, dz, obs, maxDist);
  return hit ? hit.t : null;
}

/**
 * Resolves a collision-free third-person camera position by raycasting from the
 * player's eye anchor toward the desired camera location against solid obstacles
 * and clamping cleanly above terrain height so the camera never clips inside walls or ground.
 */
export function resolveThirdPersonCameraPos(
  anchorX: number,
  anchorY: number,
  anchorZ: number,
  desiredX: number,
  desiredY: number,
  desiredZ: number,
  obstacles: WorldObstacle[],
  wallClearance = 0.42,
): { x: number; y: number; z: number; clipped: boolean } {
  const vx = desiredX - anchorX;
  const vy = desiredY - anchorY;
  const vz = desiredZ - anchorZ;
  const dist = Math.hypot(vx, vy, vz);
  if (dist < 0.05) {
    return { x: desiredX, y: Math.max(groundHeightAt(desiredX, desiredZ) + 0.45, desiredY), z: desiredZ, clipped: false };
  }
  const dx = vx / dist;
  const dy = vy / dist;
  const dz = vz / dist;

  let nearestT = dist;
  let clipped = false;
  for (let i = 0; i < obstacles.length; i++) {
    const obs = obstacles[i];
    // Quick broad-phase rejection around the camera arm
    const maxReach = dist + Math.max(obs.halfW, obs.halfD) + 1.5;
    if (Math.abs(obs.x - anchorX) > maxReach || Math.abs(obs.z - anchorZ) > maxReach) continue;
    const hitT = rayIntersectsAABB(anchorX, anchorY, anchorZ, dx, dy, dz, obs, nearestT);
    if (hitT !== null && hitT < nearestT) {
      nearestT = hitT;
      clipped = true;
    }
  }

  const safeDist = clipped ? Math.max(0.68, nearestT - wallClearance) : dist;
  const outX = anchorX + dx * safeDist;
  const outZ = anchorZ + dz * safeDist;
  const minGroundY = groundHeightAt(outX, outZ) + 0.45;
  const outY = Math.max(minGroundY, anchorY + dy * safeDist);
  return { x: outX, y: outY, z: outZ, clipped };
}

function rayIntersectsVehicle(
  ox: number,
  oy: number,
  oz: number,
  dx: number,
  dy: number,
  dz: number,
  veh: VehicleState,
  maxDist: number,
): { t: number; nx: number; ny: number; nz: number } | null {
  const spec = VEHICLES[veh.specId];
  const halfW = spec.kind === 'bike' ? 0.55 : spec.width * 0.52;
  const halfD = spec.kind === 'bike' ? 1.15 : spec.length * 0.52;
  const height = spec.kind === 'bike' ? 1.25 : 1.85;
  const obs: WorldObstacle = {
    id: veh.id,
    x: veh.x,
    z: veh.z,
    halfW: Math.max(halfW, halfD * 0.72),
    halfD: Math.max(halfW, halfD * 0.72),
    height,
    baseY: veh.y,
    kind: 'container',
  };
  return rayIntersectsAABBWithNormal(ox, oy, oz, dx, dy, dz, obs, maxDist);
}

function recordBulletHoleCluster(
  state: WorldSimState,
  x: number,
  y: number,
  z: number,
): number {
  for (const c of state.bulletHoleClusters) {
    if (Math.hypot(c.x - x, c.y - y, c.z - z) < 0.75) {
      c.count = Math.min(8, c.count + 1);
      return Math.min(2.6, 0.85 + c.count * 0.28);
    }
  }
  if (state.bulletHoleClusters.length > 96) {
    state.bulletHoleClusters.shift();
  }
  state.bulletHoleClusters.push({ x, y, z, count: 1 });
  return 0.92;
}

function rayHitsHumanCylinder(
  ox: number,
  oy: number,
  oz: number,
  dx: number,
  dy: number,
  dz: number,
  tx: number,
  ty: number,
  tz: number,
  maxDist: number,
): { t: number; headshot: boolean; zone: 'head' | 'body' | 'limb'; hitX: number; hitY: number; hitZ: number } | null {
  const vx = tx - ox;
  const vz = tz - oz;
  const horizLenSq = dx * dx + dz * dz;
  if (horizLenSq < 1e-5) return null;

  const t = (vx * dx + vz * dz) / horizLenSq;
  if (t < 0.25 || t > maxDist) return null;

  const hx = ox + dx * t;
  const hy = oy + dy * t;
  const hz = oz + dz * t;
  const radialDist = Math.hypot(hx - tx, hz - tz);

  // Reliable anatomical 3-zone hitboxes: head (1.35..2.02), upper torso/chest (0.72..1.48), lower limbs (0.00..0.76)
  if (radialDist <= 0.45 && hy >= ty + 1.35 && hy <= ty + 2.02) {
    return { t, headshot: true, zone: 'head', hitX: hx, hitY: hy, hitZ: hz };
  }
  if (radialDist <= 0.68 && hy >= ty + 0.72 && hy < ty + 1.48) {
    return { t, headshot: false, zone: 'body', hitX: hx, hitY: hy, hitZ: hz };
  }
  if (radialDist <= 0.60 && hy >= ty + 0.0 && hy < ty + 0.76) {
    return { t, headshot: false, zone: 'limb', hitX: hx, hitY: hy, hitZ: hz };
  }
  return null;
}

export function findNearestLoot(state: WorldSimState, maxRange = 3.8): WorldLootItem | null {
  if (state.player.phase !== 'ground') return null;
  let best: WorldLootItem | null = null;
  let bestDist = maxRange;
  for (const item of state.loot) {
    if (item.collected) continue;
    if (Math.abs(item.y - state.player.y) > 2.4) continue;
    const dist = Math.hypot(item.x - state.player.x, item.z - state.player.z);
    if (dist < bestDist) {
      bestDist = dist;
      best = item;
    }
  }
  return best;
}

export function pickupNearbyLoot(state: WorldSimState, events: WorldEvent[]): WorldLootItem | null {
  const item = findNearestLoot(state, 4.0);
  if (!item) return null;
  item.collected = true;
  const p = state.player;
  const spec = WEAPONS[p.weaponId];
  if (item.kind === 'ammo') {
    p.reserveAmmo = Math.min(spec.reserveMax + 120, p.reserveAmmo + item.amount);
  } else if (item.kind === 'medkit') {
    p.hp = Math.min(p.maxHp, p.hp + item.amount);
  } else if (item.kind === 'armor') {
    p.armor = Math.min(p.maxArmor, p.armor + item.amount);
  } else if (item.kind === 'grenade') {
    p.grenadeCount = Math.min(6, p.grenadeCount + item.amount);
  } else if (item.kind === 'credits') {
    p.creditsEarned += item.amount;
    p.armor = Math.min(p.maxArmor, p.armor + 30);
  }
  p.creditsEarned += item.rarity === 'legendary' ? 120 : item.rarity === 'epic' ? 75 : 35;
  events.push({
    type: 'loot_pickup',
    x: item.x,
    y: item.y + 0.5,
    z: item.z,
    intensity: 1.0,
    text: item.label,
  });
  state.callout = {
    text: `COLLECTED · ${item.rarity.toUpperCase()}`,
    subtext: item.label.toUpperCase(),
    accent: item.rarity === 'legendary' || item.rarity === 'epic' ? 'gold' : 'steel',
    timer: 2.0,
  };
  return item;
}

export function placeTacticalPing(
  state: WorldSimState,
  events: WorldEvent[],
  label = 'TACTICAL PING',
): TacticalPing {
  const p = state.player;
  const eyeY = p.y + (p.prone ? 0.62 : p.crouching ? 1.15 : 1.56);
  const cosPitch = Math.cos(p.pitch);
  const dx = -Math.sin(p.yaw) * cosPitch;
  const dy = Math.sin(p.pitch);
  const dz = -Math.cos(p.yaw) * cosPitch;

  let bestT = 135;
  let pingLabel = label;
  let pingColor = '#38bdf8';

  for (const bot of state.bots) {
    if (!bot.alive || bot.isAlly) continue;
    const hit = rayHitsHumanCylinder(p.x, eyeY, p.z, dx, dy, dz, bot.x, bot.y, bot.z, bestT);
    if (hit && hit.t < bestT) {
      bestT = hit.t;
      pingLabel = `HOSTILE · ${Math.round(hit.t)}M`;
      pingColor = '#f43f5e';
    }
  }
  for (const obs of state.obstacles) {
    const t = rayIntersectsAABB(p.x, eyeY, p.z, dx, dy, dz, obs, bestT);
    if (t !== null && t < bestT) {
      bestT = t;
    }
  }
  const px = Math.max(-WORLD_RADIUS + 8, Math.min(WORLD_RADIUS - 8, p.x + dx * bestT));
  const pz = Math.max(-WORLD_RADIUS + 8, Math.min(WORLD_RADIUS - 8, p.z + dz * bestT));
  const py = Math.max(groundHeightAt(px, pz) + 0.3, eyeY + dy * bestT);

  state.seq += 1;
  const ping: TacticalPing = {
    id: state.seq,
    x: px,
    y: py,
    z: pz,
    label: pingLabel,
    colorHex: pingColor,
    timer: 14,
  };
  if (state.pings.length >= 4) state.pings.shift();
  state.pings.push(ping);
  events.push({
    type: 'ping_placed',
    x: px,
    y: py,
    z: pz,
    colorHex: pingColor,
    intensity: 1,
    text: pingLabel,
  });
  return ping;
}

function awardKillstreakIfReached(state: WorldSimState, events: WorldEvent[]): void {
  const p = state.player;
  p.killstreak += 1;
  p.creditsEarned += 85;
  if (p.killstreak === 3) {
    p.armor = Math.min(p.maxArmor, p.armor + 35);
    events.push({ type: 'killstreak', x: p.x, y: p.y + 1.4, z: p.z, intensity: 1.5, text: '3-KILL STREAK · +35 ARMOR' });
    state.callout = { text: '3-KILL STREAK · TACTICAL SHIELD', subtext: '+35 BALLISTIC ARMOR GRANTED', accent: 'gold', timer: 2.6 };
  } else if (p.killstreak === 5) {
    const spec = WEAPONS[p.weaponId];
    p.reserveAmmo = Math.min(spec.reserveMax + 120, p.reserveAmmo + spec.magSize * 2);
    p.speedBoostTimer = Math.max(p.speedBoostTimer, 5.0);
    events.push({ type: 'killstreak', x: p.x, y: p.y + 1.4, z: p.z, intensity: 1.8, text: '5-KILL STREAK · OVERDRIVE' });
    state.callout = { text: '5-KILL STREAK · APEX OVERDRIVE', subtext: '+AMMO RESUPPLY & 5S SPEED SURGE', accent: 'gold', timer: 2.8 };
  } else if (p.killstreak >= 7 && p.killstreak % 2 === 1) {
    p.hp = p.maxHp;
    p.armor = p.maxArmor;
    p.creditsEarned += 250;
    events.push({ type: 'killstreak', x: p.x, y: p.y + 1.4, z: p.z, intensity: 2.0, text: 'UNSTOPPABLE · FULL RESTORE' });
    state.callout = { text: `${p.killstreak}-KILL STREAK · UNSTOPPABLE`, subtext: 'FULL HEALTH + ARMOR + 250 IRON CREDITS', accent: 'crimson', timer: 3.0 };
  }
}

export function triggerVehicleExplosion(
  state: WorldSimState,
  veh: VehicleState,
  events: WorldEvent[],
): void {
  if (veh.exploded) return;
  veh.exploded = true;
  veh.hp = 0;
  veh.damagePct = 100;
  veh.vx = 0;
  veh.vz = 0;
  veh.speed = 0;
  veh.drifting = false;
  veh.boosting = false;
  veh.headlightsOn = false;
  state.cameraTrauma = Math.min(0.98, state.cameraTrauma + 0.72);
  events.push({
    type: 'vehicle_explode',
    x: veh.x,
    y: veh.y + 1.0,
    z: veh.z,
    vehicleId: veh.id,
    colorHex: '#f97316',
    radius: 12.5,
    intensity: 2.2,
    text: 'VEHICLE DESTROYED',
  });
  events.push({
    type: 'special_pulse',
    x: veh.x,
    y: veh.y + 0.8,
    z: veh.z,
    colorHex: '#f97316',
    radius: 12.5,
    intensity: 2.0,
  });

  if (state.player.inVehicleId === veh.id) {
    const safeExit = findSafeVehicleExit(veh, state);
    state.player.phase = 'ground';
    state.player.inVehicleId = null;
    state.player.x = safeExit.x;
    state.player.z = safeExit.z;
    state.player.y = groundHeightAt(safeExit.x, safeExit.z);
    state.player.hp = Math.max(15, state.player.hp - 28);
    state.callout = {
      text: 'VEHICLE DESTROYED · EJECTED',
      subtext: 'TAKE COVER IMMEDIATELY',
      accent: 'crimson',
      timer: 2.6,
    };
  }

  for (const bot of state.bots) {
    if (!bot.alive || bot.isAlly) continue;
    const d = Math.hypot(bot.x - veh.x, bot.z - veh.z);
    if (d < 12.5) {
      bot.hp = Math.max(0, bot.hp - Math.round(130 * (1 - d / 16)));
      if (bot.hp <= 0) {
        bot.alive = false;
        bot.deathTimer = 0.01;
        bot.ragdollVx = ((bot.x - veh.x) / Math.max(0.2, d)) * 12;
        bot.ragdollVy = 6.5;
        bot.ragdollVz = ((bot.z - veh.z) / Math.max(0.2, d)) * 12;
        state.player.kills += 1;
        awardKillstreakIfReached(state, events);
      }
    }
  }
}

export function findNearestDoor(state: WorldSimState, maxRange = 4.2): WorldDoor | null {
  if (state.player.phase !== 'ground') return null;
  let best: WorldDoor | null = null;
  let bestDist = maxRange;
  for (const d of state.doors) {
    if (Math.abs(d.baseY - state.player.y) > 2.2) continue;
    const dist = Math.hypot(d.centerX - state.player.x, d.centerZ - state.player.z);
    if (dist < bestDist) {
      bestDist = dist;
      best = d;
    }
  }
  return best;
}

export function findNearestVehicle(state: WorldSimState, maxRange = 6.2): VehicleState | null {
  if (state.player.phase !== 'ground') return null;
  let best: VehicleState | null = null;
  let bestDist = maxRange;
  for (const v of state.vehicles) {
    if (v.exploded) continue;
    if (Math.abs(v.y - state.player.y) > 2.4) continue;
    const dist = Math.hypot(v.x - state.player.x, v.z - state.player.z);
    if (dist < bestDist) {
      bestDist = dist;
      best = v;
    }
  }
  return best;
}

export function triggerPlayerEmote(state: WorldSimState, emote: EmoteId): void {
  if (state.player.phase !== 'ground') return;
  state.player.activeEmote = emote;
  state.player.emoteTimer = emote === 'none' ? 0 : 4.5;
  state.player.ads = false;
}

export function switchPlayerWeapon(state: WorldSimState, weaponId: WeaponId): void {
  if (state.player.weaponId === weaponId) return;
  const spec = WEAPONS[weaponId];
  state.player.weaponId = weaponId;
  state.player.ammoInMag = spec.magSize;
  state.player.reserveAmmo = spec.reserveMax;
  state.player.reloadTimer = 0;
  state.player.fireCooldown = 0.2;
  state.player.scopeZoomIndex = 0;
  state.player.burstCount = 0;
  state.player.activeEmote = 'none';
}

export function triggerJumpFromPlane(state: WorldSimState): boolean {
  if (state.player.phase !== 'plane') return false;
  state.player.phase = 'skydive';
  state.player.vy = -5.5;
  state.player.grounded = false;
  state.callout = {
    text: 'HALO FREEFALL',
    subtext: 'STEER WITH WASD · LAND ON 2-STORY ROOFTOPS OR STREETS',
    accent: 'steel',
    timer: 3.0,
  };
  return true;
}

export function toggleDoorState(state: WorldSimState, door: WorldDoor, events: WorldEvent[]): void {
  door.isOpen = !door.isOpen;
  events.push({
    type: 'door_toggle',
    x: door.centerX,
    y: door.baseY + 1.2,
    z: door.centerZ,
    doorId: door.id,
    intensity: 1,
    text: door.isOpen ? 'OPENED' : 'CLOSED',
  });
}

/** Finds a guaranteed obstacle-free exit spot beside a vehicle so players never clip into walls/trees */
export function findSafeVehicleExit(
  veh: VehicleState,
  state: WorldSimState,
): { x: number; z: number } {
  const rightX = Math.cos(veh.yaw);
  const rightZ = -Math.sin(veh.yaw);
  const fwdX = -Math.sin(veh.yaw);
  const fwdZ = -Math.cos(veh.yaw);

  const candidates: Array<[number, number]> = [
    [veh.x + rightX * 2.8, veh.z + rightZ * 2.8], // Right side
    [veh.x - rightX * 2.8, veh.z - rightZ * 2.8], // Left side
    [veh.x - fwdX * 3.5, veh.z - fwdZ * 3.5], // Rear
    [veh.x + fwdX * 3.5, veh.z + fwdZ * 3.5], // Front
    [veh.x + (rightX - fwdX) * 2.4, veh.z + (rightZ - fwdZ) * 2.4], // Rear-right diagonal
    [veh.x + (-rightX - fwdX) * 2.4, veh.z + (-rightZ - fwdZ) * 2.4], // Rear-left diagonal
    [veh.x + rightX * 4.2, veh.z + rightZ * 4.2], // Wide right fallback
    [veh.x - rightX * 4.2, veh.z - rightZ * 4.2], // Wide left fallback
  ];

  for (const [cx, cz] of candidates) {
    const res = resolveCircleVsWorld(
      cx,
      cz,
      veh.y,
      PLAYER_RADIUS,
      state.obstacles,
      state.doors,
      state.trees,
      state.rocks,
      state.vehicles,
      veh.id,
    );
    if (!res.collided) {
      return { x: res.x, z: res.z };
    }
  }

  const fallback = resolveCircleVsWorld(
    candidates[0][0],
    candidates[0][1],
    veh.y,
    PLAYER_RADIUS,
    state.obstacles,
    state.doors,
    state.trees,
    state.rocks,
    state.vehicles,
    veh.id,
  );
  return { x: fallback.x, z: fallback.z };
}

export function stepWorldSimulation(
  state: WorldSimState,
  input: WorldInput,
  dt: number,
  externalTargets: Array<{ id: string; x: number; y: number; z: number; hp: number }> = [],
): {
  events: WorldEvent[];
  pvPHit?: { targetId: string; damage: number; headshot: boolean; hitPos: [number, number, number] };
} {
  const clampedDt = Math.min(Math.max(dt, 0.001), 0.05);
  state.elapsedTime += clampedDt;
  const events: WorldEvent[] = [];
  let pvPHit:
    | { targetId: string; damage: number; headshot: boolean; hitPos: [number, number, number] }
    | undefined;

  if (state.outcome !== 'none') {
    return { events };
  }

  // Decay micro-hitstop and visceral kill vignette timers
  state.hitstopTimer = Math.max(0, state.hitstopTimer - clampedDt);
  state.killVignetteTimer = Math.max(0, state.killVignetteTimer - clampedDt);

  const p = state.player;
  const weapon = WEAPONS[p.weaponId];

  state.hitMarkerTimer = Math.max(0, state.hitMarkerTimer - clampedDt);
  state.cameraTrauma = Math.max(0, state.cameraTrauma - clampedDt * 2.3);
  p.hitFlashTimer = Math.max(0, p.hitFlashTimer - clampedDt);
  p.fireCooldown = Math.max(0, p.fireCooldown - clampedDt);
  const prevRecoil = p.recoilOffset;
  p.recoilOffset = Math.max(0, p.recoilOffset - clampedDt * 5.2);
  // Smooth automatic post-burst recoil recovery when player releases trigger
  if (p.sprayResetTimer > 0 && p.fireCooldown <= 0 && !input.fireHeld && prevRecoil > 0.002) {
    const recover = Math.min(0.012, (prevRecoil - p.recoilOffset) * 0.24);
    p.pitch = Math.max(-1.12, p.pitch - recover);
  }
  p.specialCooldown = Math.max(0, p.specialCooldown - clampedDt);
  p.specialActiveTimer = Math.max(0, p.specialActiveTimer - clampedDt);
  p.speedBoostTimer = Math.max(0, p.speedBoostTimer - clampedDt);
  p.grenadeCooldown = Math.max(0, p.grenadeCooldown - clampedDt);
  p.boosterActiveTimer = Math.max(0, p.boosterActiveTimer - clampedDt);
  p.boosterCooldown = Math.max(0, p.boosterCooldown - clampedDt);
  p.meleeTimer = Math.max(0, p.meleeTimer - clampedDt);
  if (p.sprayResetTimer > 0) {
    p.sprayResetTimer -= clampedDt;
    if (p.sprayResetTimer <= 0) p.burstCount = 0;
  }
  if (p.emoteTimer > 0) {
    p.emoteTimer -= clampedDt;
    if (p.emoteTimer <= 0) p.activeEmote = 'none';
  }
  if (state.callout) {
    state.callout.timer -= clampedDt;
    if (state.callout.timer <= 0) state.callout = null;
  }

  // Smoothly swing hinged building doors
  for (const door of state.doors) {
    const targetYaw = door.isOpen ? door.openYaw : door.closedYaw;
    const diff = targetYaw - door.currentYaw;
    if (Math.abs(diff) > 0.002) {
      door.currentYaw += diff * Math.min(1, clampedDt * 9.5);
    } else {
      door.currentYaw = targetYaw;
    }
  }

  // Decay parked vehicles' spring suspension, door open state & crash bounce timers
  for (const v of state.vehicles) {
    v.crashTimer = Math.max(0, v.crashTimer - clampedDt);
    v.tireSquash = Math.max(0, v.tireSquash - clampedDt * 5.5);
    const isEnteringThis = p.vehicleEnterPhase === 'entering' && p.enteringVehicleId === v.id;
    if (!isEnteringThis && v.doorOpenProgress > 0) {
      v.doorOpenProgress = Math.max(0, v.doorOpenProgress - clampedDt * 2.8);
    }
    if (p.inVehicleId !== v.id) {
      v.vx *= Math.exp(-4.5 * clampedDt);
      v.vz *= Math.exp(-4.5 * clampedDt);
      v.speed = Math.hypot(v.vx, v.vz);
      const springForce = -42 * v.suspensionCompression - 7.5 * v.suspensionVel;
      v.suspensionVel += springForce * clampedDt;
      v.suspensionCompression += v.suspensionVel * clampedDt;
      v.pitch *= Math.exp(-7 * clampedDt);
      v.roll *= Math.exp(-7 * clampedDt);
    }
  }

  // Update C-130 transport aircraft
  if (state.plane.active) {
    const dirX = Math.sin(state.plane.yaw);
    const dirZ = Math.cos(state.plane.yaw);
    state.plane.x += dirX * state.plane.speed * clampedDt;
    state.plane.z += dirZ * state.plane.speed * clampedDt;
    if (Math.hypot(state.plane.x, state.plane.z) > 420) {
      state.plane.active = false;
    }
  }

  p.yaw += input.turnYaw;
  p.pitch = Math.max(-1.12, Math.min(1.12, p.pitch + input.turnPitch));

  if (
    p.activeEmote !== 'none' &&
    (Math.abs(input.forward) > 0.1 ||
      Math.abs(input.right) > 0.1 ||
      input.fireHeld ||
      input.adsHeld ||
      input.jump)
  ) {
    p.activeEmote = 'none';
    p.emoteTimer = 0;
  }

  // --- PHASE 1: C-130 PLANE ---
  if (p.phase === 'plane') {
    p.x = state.plane.x;
    p.y = state.plane.y - 2.6;
    p.z = state.plane.z;
    p.yaw = state.plane.yaw + Math.PI;
    const dropZone = DROP_ZONES[state.dropZoneId];
    const distToDrop = Math.hypot(state.plane.x - dropZone.worldX, state.plane.z - dropZone.worldZ);
    if (input.jump || input.interact || distToDrop < 14) {
      triggerJumpFromPlane(state);
    }
  } else if (p.phase === 'skydive') {
    const fwdX = -Math.sin(p.yaw);
    const fwdZ = -Math.cos(p.yaw);
    const rightX = Math.cos(p.yaw);
    const rightZ = -Math.sin(p.yaw);
    p.vx = (fwdX * input.forward + rightX * input.right) * 18;
    p.vz = (fwdZ * input.forward + rightZ * input.right) * 18;
    p.vy = Math.max(-24, p.vy - 9.5 * clampedDt);
    p.x += p.vx * clampedDt;
    p.y += p.vy * clampedDt;
    p.z += p.vz * clampedDt;
    p.parachuteSway = input.right * 0.32;

    const surfaceY = walkableFloorHeightAt(p.x, p.z, p.y, state.buildings, state.rocks);
    if (input.jump || p.y - surfaceY <= 28) {
      p.phase = 'parachute';
      p.parachuteOpenProgress = 0.08;
      events.push({ type: 'parachute_deploy', x: p.x, y: p.y, z: p.z, intensity: 1 });
      state.callout = {
        text: 'PARACHUTE DEPLOYED',
        subtext: 'GLIDE ONTO 2-STORY ROOFTOPS, ROCKS, OR STREETS',
        accent: 'gold',
        timer: 2.2,
      };
    }
  } else if (p.phase === 'parachute') {
    p.parachuteOpenProgress = Math.min(1, p.parachuteOpenProgress + clampedDt * 2.4);
    const fwdX = -Math.sin(p.yaw);
    const fwdZ = -Math.cos(p.yaw);
    const rightX = Math.cos(p.yaw);
    const rightZ = -Math.sin(p.yaw);
    const glideFwd = 7.5 + input.forward * 5.0;
    p.vx = fwdX * glideFwd + rightX * input.right * 6.0;
    p.vz = fwdZ * glideFwd + rightZ * input.right * 6.0;
    p.vy = -5.6;
    p.x += p.vx * clampedDt;
    p.y += p.vy * clampedDt;
    p.z += p.vz * clampedDt;
    p.parachuteSway = input.right * 0.22 + Math.sin(state.elapsedTime * 2.1) * 0.05;

    const surfaceY = walkableFloorHeightAt(p.x, p.z, p.y, state.buildings, state.rocks);
    if (p.y <= surfaceY + 0.06) {
      p.y = surfaceY;
      p.vy = 0;
      p.grounded = true;
      p.phase = 'ground';
      if (state.mission.stage === 1) {
        state.mission.stage = 2;
        state.mission.title = 'PHASE 2 · CLEAR HOSTILES';
        state.mission.objective = 'Breach 2-story buildings & eliminate 6 enemy mercenaries';
        state.mission.current = 0;
        state.mission.target = 6;
        events.push({ type: 'mission_update', x: p.x, y: p.y, z: p.z, intensity: 1 });
        state.callout = {
          text: 'TOUCHDOWN · WEAPONS FREE',
          subtext: 'PRESS [E] TO OPEN DOORS OR DRIVE · CLIMB STAIRS TO ROOFTOPS',
          accent: 'gold',
          timer: 2.8,
        };
      }
    }
  } else if (p.phase === 'driving') {
    // --- HIGH-FIDELITY RIGID-BODY CAR & SUPERBIKE PHYSICS CONTROLLER ---
    const veh = state.vehicles.find((v) => v.id === p.inVehicleId);
    if (!veh) {
      p.phase = 'ground';
      p.inVehicleId = null;
    } else {
      const spec = VEHICLES[veh.specId];
      const isBike = spec.kind === 'bike';
      const activeVehRadius = isBike ? BIKE_RADIUS : VEHICLE_RADIUS;
      const boosting = input.sprint && input.forward > 0.1;
      veh.boosting = boosting;
      const topSpeed = spec.maxSpeed * (boosting ? 1.28 : 1.0);
      const accelRate = spec.accel * (boosting ? 1.48 : 1.0);

      const vFwdX = -Math.sin(veh.yaw);
      const vFwdZ = -Math.cos(veh.yaw);
      const vRightX = Math.cos(veh.yaw);
      const vRightZ = -Math.sin(veh.yaw);

      let fwdVel = veh.vx * vFwdX + veh.vz * vFwdZ;
      let latVel = veh.vx * vRightX + veh.vz * vRightZ;
      const prevFwdVel = fwdVel;

      if (input.forward > 0.05) {
        fwdVel = Math.min(topSpeed, fwdVel + accelRate * input.forward * clampedDt);
      } else if (input.forward < -0.05) {
        const brakeMult = fwdVel > 0.5 ? (isBike ? 2.6 : 2.25) : 0.85;
        fwdVel = Math.max(-spec.maxSpeed * (isBike ? 0.24 : 0.48), fwdVel + spec.accel * brakeMult * input.forward * clampedDt);
      } else {
        const drag = Math.min(Math.abs(fwdVel), (input.handbrake ? 19 : isBike ? 7.2 : 6.2) * clampedDt);
        fwdVel -= Math.sign(fwdVel) * drag;
      }

      veh.braking = Boolean(input.handbrake || (input.forward < -0.05 && fwdVel > 0.4));
      veh.drifting = !isBike && ((input.handbrake && Math.abs(fwdVel) > 6.5) || Math.abs(latVel) > 3.8);
      // Speed-sensitive steering curve: agile at low speed, rock-steady at top speed
      const highSpeedDamp = 1 / (1 + Math.abs(fwdVel) * (isBike ? 0.012 : 0.018));
      const steerTarget = -input.right * (isBike ? 0.62 : 0.54) * highSpeedDamp;
      veh.steerAngle += (steerTarget - veh.steerAngle) * Math.min(1, clampedDt * (isBike ? 15 : 12));

      const speedTurnFactor = Math.min(1, Math.abs(fwdVel) / (isBike ? 1.9 : 2.4));
      const dirSign = fwdVel >= -0.05 ? 1 : -1;
      const driftYawMult = input.handbrake && Math.abs(fwdVel) > 6.5 ? (isBike ? 1.25 : 1.52) : 1.0;
      const yawDelta = steerTarget * spec.turnRate * speedTurnFactor * dirSign * driftYawMult * clampedDt;
      veh.yaw += yawDelta;

      const nFwdX = -Math.sin(veh.yaw);
      const nFwdZ = -Math.cos(veh.yaw);
      const nRightX = Math.cos(veh.yaw);
      const nRightZ = -Math.sin(veh.yaw);

      if (!isBike && input.handbrake && Math.abs(fwdVel) > 6.0 && Math.abs(input.right) > 0.1) {
        latVel += input.right * Math.abs(fwdVel) * 0.34 * clampedDt * 4.2;
      }
      const lateralGrip = isBike ? 13.5 : input.handbrake ? 1.75 : 7.8;
      latVel *= Math.exp(-lateralGrip * clampedDt);

      veh.vx = nFwdX * fwdVel + nRightX * latVel;
      veh.vz = nFwdZ * fwdVel + nRightZ * latVel;
      veh.speed = fwdVel;

      const nextX = veh.x + veh.vx * clampedDt;
      const nextZ = veh.z + veh.vz * clampedDt;

      const resolved = resolveCircleVsWorld(
        nextX,
        nextZ,
        veh.y,
        activeVehRadius,
        state.obstacles,
        state.doors,
        state.trees,
        state.rocks,
      );
      veh.x = resolved.x;
      veh.z = resolved.z;

      let impactSpeed = 0;
      if (resolved.collided) {
        const intoNormal = veh.vx * resolved.normalX + veh.vz * resolved.normalZ;
        if (intoNormal < 0) {
          impactSpeed = -intoNormal;
          veh.vx -= 1.34 * intoNormal * resolved.normalX;
          veh.vz -= 1.34 * intoNormal * resolved.normalZ;
          veh.vx *= 0.78;
          veh.vz *= 0.78;
          veh.speed = veh.vx * nFwdX + veh.vz * nFwdZ;
        }
      }

      for (const other of state.vehicles) {
        if (other.id === veh.id) continue;
        const otherRadius = VEHICLES[other.specId].kind === 'bike' ? BIKE_RADIUS : VEHICLE_RADIUS;
        const dx = veh.x - other.x;
        const dz = veh.z - other.z;
        const dist = Math.hypot(dx, dz);
        const minDist = (activeVehRadius + otherRadius) * 0.94;
        if (dist < minDist && dist > 0.001) {
          const nx = dx / dist;
          const nz = dz / dist;
          const overlap = minDist - dist;
          veh.x += nx * overlap * 0.55;
          veh.z += nz * overlap * 0.55;
          other.x -= nx * overlap * 0.45;
          other.z -= nz * overlap * 0.45;

          const relN = (veh.vx - other.vx) * nx + (veh.vz - other.vz) * nz;
          if (relN < 0) {
            impactSpeed = Math.max(impactSpeed, -relN);
            const impulse = -0.68 * relN;
            veh.vx += impulse * nx;
            veh.vz += impulse * nz;
            other.vx -= impulse * nx * 0.85;
            other.vz -= impulse * nz * 0.85;
            other.suspensionVel -= Math.min(3.5, Math.abs(relN) * 0.25);
          }
        }
      }

      if (impactSpeed > 4.2) {
        const crashIntensity = Math.min(2.0, impactSpeed / 12);
        veh.crashTimer = 0.28;
        veh.tireSquash = Math.min(0.28, crashIntensity * 0.16);
        veh.suspensionVel -= crashIntensity * 2.4;
        veh.hp = Math.max(20, veh.hp - Math.round(impactSpeed * 2.4));
        veh.damagePct = Math.round(((veh.maxHp - veh.hp) / veh.maxHp) * 100);
        state.cameraTrauma = Math.min(0.92, state.cameraTrauma + crashIntensity * 0.35);
        events.push({
          type: 'vehicle_crash',
          x: veh.x + nFwdX * 1.4,
          y: veh.y + 0.8,
          z: veh.z + nFwdZ * 1.4,
          dirX: resolved.normalX || -nFwdX,
          dirY: 0.5,
          dirZ: resolved.normalZ || -nFwdZ,
          intensity: crashIntensity,
        });
        events.push({
          type: 'spark_impact',
          x: veh.x + nFwdX * 1.4,
          y: veh.y + 0.75,
          z: veh.z + nFwdZ * 1.4,
          dirX: resolved.normalX || -nFwdX,
          dirY: 0.7,
          dirZ: resolved.normalZ || -nFwdZ,
          intensity: crashIntensity,
        });
      }

      const prevY = veh.y;
      const targetGroundY = groundHeightAt(veh.x, veh.z);
      // Smooth terrain-conforming elevation (wheels stay grounded on hills, ZERO hill-launch jitter!)
      veh.y = targetGroundY;
      const bumpDelta = (veh.y - prevY) / Math.max(0.016, clampedDt);
      veh.suspensionVel += Math.max(-1.6, Math.min(1.6, -bumpDelta * 0.22));

      const springForce = -52 * veh.suspensionCompression - 10.5 * veh.suspensionVel;
      veh.suspensionVel += springForce * clampedDt;
      veh.suspensionCompression = Math.max(
        -0.12,
        Math.min(0.12, veh.suspensionCompression + veh.suspensionVel * clampedDt),
      );

      veh.wheelSpin += veh.speed * clampedDt * (isBike ? 3.2 : 2.45);

      // Terrain slope pitch alignment + inertial squat/dive
      const frontGroundY = groundHeightAt(veh.x + nFwdX * 1.6, veh.z + nFwdZ * 1.6);
      const rearGroundY = groundHeightAt(veh.x - nFwdX * 1.6, veh.z - nFwdZ * 1.6);
      const slopePitch = Math.atan2(frontGroundY - rearGroundY, 3.2);
      const longAccel = (fwdVel - prevFwdVel) / Math.max(0.016, clampedDt);
      const accelPitch = Math.max(-0.09, Math.min(0.09, -longAccel * (isBike ? 0.0046 : 0.0032)));
      const targetPitch = Math.max(-0.26, Math.min(0.26, slopePitch * 0.85 + accelPitch));
      // Superbike banks sharply INTO turns; cars exhibit realistic body roll AWAY from turns!
      const targetRoll = isBike
        ? Math.max(-0.48, Math.min(0.48, -input.right * Math.min(1, Math.abs(fwdVel) / 8.5) * 0.45))
        : Math.max(
            -0.15,
            Math.min(0.15, input.right * Math.min(1, Math.abs(fwdVel) / 14) * 0.08 + latVel * 0.013),
          );
      veh.pitch += (targetPitch - veh.pitch) * Math.min(1, clampedDt * 9.5);
      veh.roll += (targetRoll - veh.roll) * Math.min(1, clampedDt * (isBike ? 11 : 9));

      // Auto-recover if a vehicle ever flips or exceeds steep roll/pitch threshold
      if (Math.abs(veh.roll) > 0.62 || Math.abs(veh.pitch) > 0.62) {
        veh.flipRecoveryTimer = (veh.flipRecoveryTimer || 0) + clampedDt;
        veh.roll *= Math.exp(-6.5 * clampedDt);
        veh.pitch *= Math.exp(-6.5 * clampedDt);
        if (veh.flipRecoveryTimer > 0.5) {
          veh.roll = 0;
          veh.pitch = 0;
          veh.flipRecoveryTimer = 0;
        }
      } else {
        veh.flipRecoveryTimer = 0;
      }

      if (Math.hypot(veh.vx, veh.vz) > 6.5) {
        for (const bot of state.bots) {
          if (!bot.alive) continue;
          const bDist = Math.hypot(bot.x - veh.x, bot.z - veh.z);
          if (bDist < (isBike ? 1.8 : 2.3)) {
            bot.hp = 0;
            bot.alive = false;
            bot.deathTimer = 0.01;
            bot.ragdollVx = veh.vx * 0.92 + (Math.random() - 0.5) * 3.0;
            bot.ragdollVy = 5.4 + Math.min(4.5, Math.abs(veh.speed) * 0.22);
            bot.ragdollVz = veh.vz * 0.92 + (Math.random() - 0.5) * 3.0;
            bot.ragdollSpin = (Math.random() > 0.5 ? 1 : -1) * 7.5;
            bot.ragdollGrounded = false;

            p.kills += 1;
            p.damageDealt += 120;
            state.hitMarkerTimer = 0.24;
            state.hitMarkerHeadshot = true;
            state.hitstopTimer = 0.042;
            state.killVignetteTimer = 0.52;
            events.push({
              type: 'blood_impact',
              x: bot.x,
              y: bot.y + 1.1,
              z: bot.z,
              dirX: nFwdX,
              dirY: 0.48,
              dirZ: nFwdZ,
              intensity: 2.0,
            });
            events.push({
              type: 'bot_killed',
              x: bot.x,
              y: bot.y + 1.0,
              z: bot.z,
              botId: bot.id,
              intensity: 1.6,
              text: 'ROADKILL',
            });
            if (state.mission.stage === 2) {
              state.mission.current = Math.min(state.mission.target, p.kills);
              state.mission.objective = `Clear enemy squads across 2-story buildings & avenues (${state.mission.current}/${state.mission.target})`;
            }
          }
        }
      }

      p.x = veh.x;
      p.y = veh.y + (isBike ? 0.85 : 0.95);
      p.z = veh.z;
      p.yaw = veh.yaw;
      p.vx = veh.vx;
      p.vz = veh.vz;

      if (input.horn) {
        events.push({ type: 'horn_honk', x: veh.x, y: veh.y + 1.1, z: veh.z, vehicleId: veh.id, intensity: 1 });
      }
      if (input.toggleLights) {
        veh.headlightsOn = !veh.headlightsOn;
      }
      if (input.useBooster) {
        triggerAdrenalineBooster(state, events);
      }

      if (input.interact) {
        const safeExit = findSafeVehicleExit(veh, state);
        p.phase = 'ground';
        p.inVehicleId = null;
        p.x = safeExit.x;
        p.z = safeExit.z;
        p.y = walkableFloorHeightAt(p.x, p.z, veh.y + 0.5, state.buildings, state.rocks);
        p.vx = veh.vx * 0.25;
        p.vz = veh.vz * 0.25;
        p.vy = 0;
        p.grounded = true;
        veh.drifting = false;
        veh.boosting = false;
        if (!isBike) veh.doorOpenProgress = 0.95;
        events.push({ type: 'vehicle_exit', x: p.x, y: p.y, z: p.z, intensity: 1 });
      }
    }
  } else if (p.vehicleEnterPhase === 'entering' && p.enteringVehicleId) {
    // --- CINEMATIC VEHICLE ENTRY ANIMATION (door opens -> character steps in -> door closes -> drive!) ---
    const targetVeh = state.vehicles.find((v) => v.id === p.enteringVehicleId);
    if (!targetVeh) {
      p.vehicleEnterPhase = 'none';
      p.enteringVehicleId = null;
    } else {
      const isBike = VEHICLES[targetVeh.specId].kind === 'bike';
      p.vehicleEnterTimer = Math.max(0, p.vehicleEnterTimer - clampedDt);
      const progress = 1 - p.vehicleEnterTimer / 0.48;
      // Smooth door swing curve for cars: opens quickly (0..0.45), holds, swings shut (0.68..1.0)
      if (!isBike) {
        targetVeh.doorOpenProgress =
          progress < 0.42 ? progress / 0.42 : progress < 0.72 ? 1.0 : Math.max(0, (1 - progress) / 0.28);
      }
      const ease = progress * progress * (3 - 2 * progress);
      p.x = p.enteringStartX + (targetVeh.x - p.enteringStartX) * ease;
      p.z = p.enteringStartZ + (targetVeh.z - p.enteringStartZ) * ease;
      p.y = targetVeh.y + (isBike ? Math.sin(progress * Math.PI) * 0.45 : 0.12);
      p.yaw = targetVeh.yaw;
      p.vx = 0;
      p.vz = 0;
      p.ads = false;
      p.activeEmote = 'none';

      if (p.vehicleEnterTimer <= 0) {
        targetVeh.doorOpenProgress = 0;
        p.vehicleEnterPhase = 'none';
        p.enteringVehicleId = null;
        p.phase = 'driving';
        p.inVehicleId = targetVeh.id;
        events.push({ type: 'vehicle_enter', x: targetVeh.x, y: targetVeh.y, z: targetVeh.z, intensity: 1 });
        state.callout = {
          text: VEHICLES[targetVeh.specId].name.toUpperCase(),
          subtext: isBike
            ? 'WASD RIDE · LEAN INTO TURNS · SHIFT BOOST · E DISMOUNT'
            : 'WASD DRIVE · SHIFT NITRO · SPACE DRIFT · E EXIT',
          accent: 'gold',
          timer: 2.6,
        };
      }
    }
  } else {
    // --- PHASE 4: ON-FOOT CHARACTER MOMENTUM, STAIRS/ROOFTOPS, DOORS, RELOAD, SCOPING & BALLISTICS ---
    const implant = IMPLANTS[state.implantId] || IMPLANTS.neural_reflex;
    const activeBooster = p.boosterActiveTimer > 0 ? BOOSTERS[state.tacticalGear.boosterId] : null;
    p.prone = input.prone && p.grounded;
    p.crouching = !p.prone && input.crouch && p.grounded;
    p.ads = input.adsHeld && p.reloadTimer <= 0;
    p.sprinting = input.sprint && input.forward > 0.25 && !p.crouching && !p.prone && !p.ads;

    if (input.cycleZoom) {
      p.scopeZoomIndex = (p.scopeZoomIndex + 1) % weapon.scopeZooms.length;
    }

    if (input.interact) {
      const nearDoor = findNearestDoor(state, 4.2);
      const nearVeh = findNearestVehicle(state, 6.2);
      const doorDist = nearDoor ? Math.hypot(nearDoor.centerX - p.x, nearDoor.centerZ - p.z) : Infinity;
      const vehDist = nearVeh ? Math.hypot(nearVeh.x - p.x, nearVeh.z - p.z) : Infinity;

      if (nearDoor && doorDist <= vehDist) {
        toggleDoorState(state, nearDoor, events);
      } else if (nearVeh) {
        p.vehicleEnterPhase = 'entering';
        p.vehicleEnterTimer = 0.48;
        p.enteringVehicleId = nearVeh.id;
        p.enteringStartX = p.x;
        p.enteringStartZ = p.z;
        p.ads = false;
        p.prone = false;
        p.activeEmote = 'none';
      }
    }

    if (input.pickup) {
      pickupNearbyLoot(state, events);
    }
    if (input.ping) {
      placeTacticalPing(state, events);
    }
    if (input.special) {
      triggerCharacterSpecial(state, events);
    }
    if (input.throwGrenade) {
      triggerGrenadeThrow(state, events);
    }
    if (input.useBooster) {
      triggerAdrenalineBooster(state, events);
    }
    if (input.melee) {
      triggerMeleeStrike(state, events);
    }

    const boosterSpeedMult = activeBooster ? activeBooster.speedMult : 1.0;
    const speedMult = (p.speedBoostTimer > 0 ? 1.24 : 1.0) * implant.speedMult * boosterSpeedMult;
    const baseSpeed = (p.prone ? 2.1 : p.crouching ? 3.5 : p.ads ? 4.6 : p.sprinting ? 11.2 : 7.4) * speedMult;
    const fwdX = -Math.sin(p.yaw);
    const fwdZ = -Math.cos(p.yaw);
    const rightX = Math.cos(p.yaw);
    const rightZ = -Math.sin(p.yaw);

    let moveX = fwdX * input.forward + rightX * input.right;
    let moveZ = fwdZ * input.forward + rightZ * input.right;
    const moveLen = Math.hypot(moveX, moveZ);
    if (moveLen > 1) {
      moveX /= moveLen;
      moveZ /= moveLen;
    }

    const isAccelerating = moveLen > 0.05;
    const accelRate = p.grounded ? (isAccelerating ? 16.5 : 11.5) : 5.5;
    p.vx += (moveX * baseSpeed - p.vx) * Math.min(1, accelRate * clampedDt);
    p.vz += (moveZ * baseSpeed - p.vz) * Math.min(1, accelRate * clampedDt);

    if (input.jump && p.grounded) {
      p.vy = 9.0;
      p.grounded = false;
      p.crouching = false;
      p.prone = false;
    }

    p.vy -= GRAVITY * clampedDt;
    const nextX = p.x + p.vx * clampedDt;
    const nextZ = p.z + p.vz * clampedDt;
    const resolved = resolveCircleVsWorld(
      nextX,
      nextZ,
      p.y,
      PLAYER_RADIUS,
      state.obstacles,
      state.doors,
      state.trees,
      state.rocks,
      state.vehicles,
    );
    p.x = resolved.x;
    p.z = resolved.z;
    p.y += p.vy * clampedDt;

    // Supports terrain, interior ground floor, stair ramps, 2-story rooftops, AND multi-tier climbable rocks!
    // Hard anti-fall terrain clamp & NaN safety guard so players can NEVER fall through the world!
    if (!Number.isFinite(p.x) || !Number.isFinite(p.z) || !Number.isFinite(p.y)) {
      p.x = 0;
      p.z = 12;
      p.y = groundHeightAt(0, 12);
      p.vx = 0;
      p.vy = 0;
      p.vz = 0;
    }
    const minTerrainY = groundHeightAt(p.x, p.z);
    const supportY = Math.max(minTerrainY, walkableFloorHeightAt(p.x, p.z, p.y, state.buildings, state.rocks));
    if (p.y <= supportY + 0.05) {
      p.y = supportY;
      p.vy = 0;
      p.grounded = true;
    } else if (p.y - supportY > 0.14) {
      p.grounded = false;
    }

    // Magazine Reload System (modulated by cybernetic implant + reflex overclock!)
    const reloadBoosterMult = activeBooster ? activeBooster.reloadMult : 1.0;
    if (
      (input.reload || (p.ammoInMag === 0 && (input.fireJustPressed || input.fireHeld))) &&
      p.reloadTimer <= 0 &&
      p.ammoInMag < weapon.magSize &&
      p.reserveAmmo > 0
    ) {
      p.reloadTimer = weapon.reloadTime * implant.reloadMult * reloadBoosterMult;
      p.ads = false;
      p.burstCount = 0;
      events.push({ type: 'reload_start', x: p.x, y: p.y + 1.4, z: p.z, weaponId: p.weaponId, intensity: 1 });
    }
    if (p.reloadTimer > 0) {
      p.reloadTimer -= clampedDt;
      if (p.reloadTimer <= 0) {
        p.reloadTimer = 0;
        const needed = weapon.magSize - p.ammoInMag;
        const loaded = Math.min(needed, p.reserveAmmo);
        p.ammoInMag += loaded;
        p.reserveAmmo -= loaded;
        events.push({ type: 'reload_complete', x: p.x, y: p.y + 1.4, z: p.z, weaponId: p.weaponId, intensity: 1 });
      }
    }

    // Laser Rangefinder for 3D Optical Scope
    const eyeY = p.y + (p.prone ? 0.62 : p.crouching ? 1.15 : 1.56);
    const cosPitch = Math.cos(p.pitch);
    const baseDirX = -Math.sin(p.yaw) * cosPitch;
    const baseDirY = Math.sin(p.pitch);
    const baseDirZ = -Math.cos(p.yaw) * cosPitch;

    if (p.ads) {
      let minRange = weapon.range;
      for (const obs of state.obstacles) {
        const hitT = rayIntersectsAABB(p.x, eyeY, p.z, baseDirX, baseDirY, baseDirZ, obs, minRange);
        if (hitT !== null && hitT < minRange) minRange = hitT;
      }
      for (const bot of state.bots) {
        if (!bot.alive) continue;
        const hit = rayHitsHumanCylinder(p.x, eyeY, p.z, baseDirX, baseDirY, baseDirZ, bot.x, bot.y, bot.z, minRange);
        if (hit && hit.t < minRange) minRange = hit.t;
      }
      p.aimDistance = Math.round(minRange);
    }

    // Firing Gun: Strict Crosshair-Aligned Ballistics + Fair Unobstructed Aim Assist + Predictable Recoil
    const wantsFire = weapon.automatic ? input.fireHeld || input.fireJustPressed : input.fireJustPressed;
    if (wantsFire && p.reloadTimer <= 0 && p.fireCooldown <= 0 && p.ammoInMag > 0) {
      p.ammoInMag -= 1;
      p.shotsFired += 1;
      p.fireCooldown = 1 / weapon.fireRate;

      // Fair, unobstructed micro-aim-assist that smoothly nudges the actual crosshair (never bends bullets off-reticle)
      if (input.aimAssist !== false) {
        let bestAngle = p.ads ? 0.088 : 0.074;
        let assistYaw = p.yaw;
        let assistPitch = p.pitch;
        for (const bot of state.bots) {
          if (!bot.alive || bot.isAlly) continue;
          const bdx = bot.x - p.x;
          const bdz = bot.z - p.z;
          const horizDist = Math.hypot(bdx, bdz);
          if (horizDist < 1.2 || horizDist > weapon.range * 0.92) continue;
          // Target upper chest by default, or head when player crosshair is aimed high
          const chestY = bot.y + 1.28 - eyeY;
          const headY = bot.y + 1.62 - eyeY;
          const headPitch = Math.atan2(headY, horizDist);
          const chestPitch = Math.atan2(chestY, horizDist);
          const aimAtHead = Math.abs(p.pitch - headPitch) < Math.abs(p.pitch - chestPitch);
          const bdy = aimAtHead ? headY : chestY;
          const dist = Math.hypot(bdx, bdy, bdz);
          const dot = (bdx * baseDirX + bdy * baseDirY + bdz * baseDirZ) / dist;
          const angle = Math.acos(Math.max(-1, Math.min(1, dot)));
          if (angle < bestAngle) {
            // Verify clear line of sight so aim assist never pulls through solid cover
            const ndx = bdx / dist;
            const ndy = bdy / dist;
            const ndz = bdz / dist;
            let blocked = false;
            for (const obs of state.obstacles) {
              const hitT = rayIntersectsAABB(p.x, eyeY, p.z, ndx, ndy, ndz, obs, dist - 0.35);
              if (hitT !== null) {
                blocked = true;
                break;
              }
            }
            if (!blocked) {
              bestAngle = angle;
              assistYaw = Math.atan2(-bdx, -bdz);
              assistPitch = aimAtHead ? headPitch : chestPitch;
            }
          }
        }
        if (assistYaw !== p.yaw || assistPitch !== p.pitch) {
          let dyaw = assistYaw - p.yaw;
          while (dyaw > Math.PI) dyaw -= Math.PI * 2;
          while (dyaw < -Math.PI) dyaw += Math.PI * 2;
          // Gentle, natural crosshair centering (64% pull on ADS, 54% hip) so shots stay 100% aligned with reticle
          const pullStrength = p.ads ? 0.64 : 0.54;
          p.yaw += dyaw * pullStrength;
          p.pitch += (assistPitch - p.pitch) * pullStrength;
        }
      }

      const att = state.weaponAttachments;
      const recoilAttMult =
        (att.muzzle === 'compensator' ? 0.78 : att.muzzle === 'suppressor' ? 0.86 : 1.0) *
        (att.grip === 'angled' ? 0.84 : 1.0) *
        implant.recoilMult;
      const spreadAttMult = att.grip === 'laser' ? 0.68 : att.grip === 'angled' ? 0.85 : 1.0;

      const patternStep = weapon.sprayPattern[p.burstCount % weapon.sprayPattern.length];
      const adsControl = (p.ads ? 0.38 : 0.68) * recoilAttMult;
      const sprayYaw = patternStep[0] * adsControl * 0.45;
      const sprayPitch = patternStep[1] * adsControl * 0.38;
      // Bullets ALWAYS fire along the player's true crosshair direction (zero hidden off-reticle snap)
      const aimYawAtShot = p.yaw;
      const aimPitchAtShot = p.pitch;
      const priorBurst = p.burstCount;

      p.burstCount += 1;
      p.sprayResetTimer = 0.34;
      p.recoilOffset = Math.min(0.18, p.recoilOffset + weapon.recoilKick * 1.75 * recoilAttMult);
      p.pitch = Math.min(1.12, p.pitch + sprayPitch);
      p.yaw += sprayYaw * 0.35;
      state.cameraTrauma = Math.min(0.72, state.cameraTrauma + weapon.recoilKick * 2.1 * recoilAttMult);

      events.push({
        type: 'gunshot',
        x: p.x + baseDirX * 0.8,
        y: eyeY - 0.08,
        z: p.z + baseDirZ * 0.8,
        dirX: baseDirX,
        dirY: baseDirY,
        dirZ: baseDirZ,
        weaponId: p.weaponId,
        intensity: att.muzzle === 'suppressor' ? 0.45 : 1,
      });

      events.push({
        type: 'shell_eject',
        x: p.x + baseDirX * 0.35 + rightX * 0.28,
        y: eyeY - 0.14,
        z: p.z + baseDirZ * 0.35 + rightZ * 0.28,
        dirX: rightX,
        dirY: 0.65,
        dirZ: rightZ,
        weaponId: p.weaponId,
        intensity: 1,
      });

      // Tighter competition-grade ballistics: crisp 3-shot precision burst & predictable ADS/hip spread
      const horizSpeed = Math.hypot(p.vx, p.vz);
      const stanceMult = p.prone ? 0.48 : p.crouching ? 0.68 : 1.0;
      const movePenalty = p.grounded
        ? Math.min(0.0075, horizSpeed * 0.00062) * (p.ads ? 0.28 : 0.60)
        : 0.017 * (p.ads ? 0.45 : 0.72);
      const baseSpread =
        (p.ads ? weapon.spreadAds * 0.42 : weapon.spreadHip * 0.44) * spreadAttMult * stanceMult;
      const burstBloom = Math.min(0.0085, Math.max(0, priorBurst - 2) * (p.ads ? 0.00042 : 0.00088));
      const firstShotPrecision = priorBurst < 3 && weapon.pellets === 1 ? 0.18 : 1.0;
      const spread = (baseSpread + burstBloom + movePenalty) * firstShotPrecision;
      let registeredHitThisShot = false;

      for (let pellet = 0; pellet < weapon.pellets; pellet++) {
        const seed = state.seq * 1.618 + pellet * 2.718;
        const jYaw = Math.sin(seed * 17.3) * 0.48 * spread + (priorBurst > 2 ? sprayYaw * 0.22 : 0);
        const jPitch = Math.cos(seed * 23.7) * 0.48 * spread;
        const shotYaw = aimYawAtShot + jYaw;
        const shotPitch = aimPitchAtShot + jPitch;
        const dx = -Math.sin(shotYaw) * Math.cos(shotPitch);
        const dyRaw = Math.sin(shotPitch);
        const dz = -Math.cos(shotYaw) * Math.cos(shotPitch);
        // Very subtle long-range sniper drop only past 85m
        const dy = weapon.id === 'm24' && p.aimDistance > 85 ? dyRaw - Math.min(0.010, (p.aimDistance - 85) * 0.00009) : dyRaw;

        let bestT = weapon.range;
        let hitKind: 'none' | 'obstacle' | 'vehicle' | 'bot' | 'pvp' = 'none';
        let hitBot: BotState | null = null;
        let hitVehicle: VehicleState | null = null;
        let hitPvpId = '';
        let hitHeadshot = false;
        let hitZone: 'head' | 'body' | 'limb' = 'body';
        let hitSurfaceKind: 'metal' | 'concrete' | 'wood' = 'concrete';
        let hitNormal: [number, number, number] = [-dx, 0, -dz];
        let hitPoint: [number, number, number] = [
          p.x + dx * weapon.range,
          eyeY + dy * weapon.range,
          p.z + dz * weapon.range,
        ];

        for (const obs of state.obstacles) {
          const hit = rayIntersectsAABBWithNormal(p.x, eyeY, p.z, dx, dy, dz, obs, bestT);
          if (hit !== null && hit.t < bestT) {
            bestT = hit.t;
            hitKind = 'obstacle';
            hitSurfaceKind = obs.kind === 'container' ? 'metal' : 'concrete';
            hitNormal = [hit.nx, hit.ny, hit.nz];
            hitPoint = [p.x + dx * hit.t, eyeY + dy * hit.t, p.z + dz * hit.t];
          }
        }
        for (const d of state.doors) {
          const blocker = getDoorBlocker(d);
          if (!blocker) continue;
          const hit = rayIntersectsAABBWithNormal(p.x, eyeY, p.z, dx, dy, dz, blocker, bestT);
          if (hit !== null && hit.t < bestT) {
            bestT = hit.t;
            hitKind = 'obstacle';
            hitSurfaceKind = 'wood';
            hitNormal = [hit.nx, hit.ny, hit.nz];
            hitPoint = [p.x + dx * hit.t, eyeY + dy * hit.t, p.z + dz * hit.t];
          }
        }
        for (const v of state.vehicles) {
          const hit = rayIntersectsVehicle(p.x, eyeY, p.z, dx, dy, dz, v, bestT);
          if (hit !== null && hit.t < bestT) {
            bestT = hit.t;
            hitKind = 'vehicle';
            hitVehicle = v;
            hitSurfaceKind = 'metal';
            hitNormal = [hit.nx, hit.ny, hit.nz];
            hitPoint = [p.x + dx * hit.t, eyeY + dy * hit.t, p.z + dz * hit.t];
          }
        }

        for (const bot of state.bots) {
          if (!bot.alive || bot.isAlly) continue;
          const hit = rayHitsHumanCylinder(p.x, eyeY, p.z, dx, dy, dz, bot.x, bot.y, bot.z, bestT);
          if (hit && hit.t < bestT) {
            bestT = hit.t;
            hitKind = 'bot';
            hitBot = bot;
            hitVehicle = null;
            hitHeadshot = hit.headshot;
            hitZone = hit.zone;
            hitPoint = [hit.hitX, hit.hitY, hit.hitZ];
          }
        }

        if (state.mode === '1v1') {
          for (const target of externalTargets) {
            if (target.hp <= 0) continue;
            const hit = rayHitsHumanCylinder(
              p.x,
              eyeY,
              p.z,
              dx,
              dy,
              dz,
              target.x,
              target.y,
              target.z,
              bestT,
            );
            if (hit && hit.t < bestT) {
              bestT = hit.t;
              hitKind = 'pvp';
              hitPvpId = target.id;
              hitVehicle = null;
              hitHeadshot = hit.headshot;
              hitZone = hit.zone;
              hitPoint = [hit.hitX, hit.hitY, hit.hitZ];
            }
          }
        }

        state.seq += 1;
        state.projectiles.push({
          id: state.seq,
          x: p.x + dx * 0.9,
          y: eyeY - 0.06,
          z: p.z + dz * 0.9,
          vx: dx * 185,
          vy: dy * 185,
          vz: dz * 185,
          life: Math.min(0.24, bestT / 185),
          fromPlayer: true,
        });

        // Distance damage falloff curve beyond 45% weapon effective range
        const falloffStart = weapon.range * 0.45;
        const distanceFalloff =
          bestT <= falloffStart
            ? 1.0
            : Math.max(0.55, 1.0 - ((bestT - falloffStart) / Math.max(1, weapon.range - falloffStart)) * 0.45);
        const zoneMult = hitZone === 'head' ? weapon.headshotMult : hitZone === 'limb' ? 0.78 : 1.0;

        if (hitKind === 'obstacle') {
          const holeScale = recordBulletHoleCluster(state, hitPoint[0], hitPoint[1], hitPoint[2]);
          events.push({
            type: 'bullet_hole',
            x: hitPoint[0],
            y: hitPoint[1],
            z: hitPoint[2],
            normalX: hitNormal[0],
            normalY: hitNormal[1],
            normalZ: hitNormal[2],
            surfaceKind: hitSurfaceKind,
            holeScale,
            intensity: Math.min(2.0, holeScale),
          });
          events.push({
            type: 'spark_impact',
            x: hitPoint[0],
            y: hitPoint[1],
            z: hitPoint[2],
            dirX: hitNormal[0] || -dx,
            dirY: 0.55,
            dirZ: hitNormal[2] || -dz,
            intensity: 1.05,
          });
        } else if (hitKind === 'vehicle' && hitVehicle) {
          const vehDmg = Math.max(8, Math.round(weapon.damage * 0.45 * distanceFalloff));
          hitVehicle.hp = Math.max(0, hitVehicle.hp - vehDmg);
          hitVehicle.bulletHitCount += 1;
          hitVehicle.damagePct = Math.round(((hitVehicle.maxHp - hitVehicle.hp) / hitVehicle.maxHp) * 100);
          hitVehicle.suspensionVel -= 0.45;
          const holeScale = recordBulletHoleCluster(state, hitPoint[0], hitPoint[1], hitPoint[2]);
          state.hitMarkerTimer = 0.16;
          state.hitMarkerHeadshot = false;
          events.push({
            type: 'bullet_hole',
            x: hitPoint[0],
            y: hitPoint[1],
            z: hitPoint[2],
            normalX: hitNormal[0],
            normalY: hitNormal[1],
            normalZ: hitNormal[2],
            surfaceKind: 'metal',
            holeScale: holeScale * 1.15,
            vehicleId: hitVehicle.id,
            intensity: Math.min(2.2, holeScale * 1.15),
          });
          events.push({
            type: 'spark_impact',
            x: hitPoint[0],
            y: hitPoint[1],
            z: hitPoint[2],
            dirX: hitNormal[0] || -dx,
            dirY: 0.65,
            dirZ: hitNormal[2] || -dz,
            intensity: 1.6,
          });
          if (hitVehicle.hp <= 0 && !hitVehicle.exploded) {
            triggerVehicleExplosion(state, hitVehicle, events);
          }
        } else if (hitKind === 'bot' && hitBot) {
          registeredHitThisShot = true;
          const dmg = Math.max(6, Math.round(weapon.damage * zoneMult * distanceFalloff));
          hitBot.hp = Math.max(0, hitBot.hp - dmg);
          hitBot.hitFlashTimer = 0.22;
          hitBot.alerted = true;
          p.damageDealt += dmg;
          state.hitMarkerTimer = 0.22;
          state.hitMarkerHeadshot = hitHeadshot;

          // Physical Red Blood Scattering Burst (gravity + wall & floor staining!)
          events.push({
            type: 'blood_impact',
            x: hitPoint[0],
            y: hitPoint[1],
            z: hitPoint[2],
            dirX: dx,
            dirY: dy + 0.30,
            dirZ: dz,
            intensity: hitHeadshot ? 2.1 : 1.45,
            headshot: hitHeadshot,
          });

          if (hitBot.hp <= 0 && hitBot.alive) {
            hitBot.alive = false;
            hitBot.deathTimer = 0.01;
            const knockForce = weapon.id === 'm870' || weapon.id === 'm24' ? 9.5 : 5.8;
            const hsBoost = hitHeadshot ? 1.35 : 1.0;
            hitBot.ragdollVx = dx * knockForce * hsBoost;
            hitBot.ragdollVy = 2.6 + (hitHeadshot ? 1.8 : 0.9);
            hitBot.ragdollVz = dz * knockForce * hsBoost;
            hitBot.ragdollSpin = (Math.sin(state.seq) >= 0 ? 1 : -1) * (hitHeadshot ? 5.2 : 3.2);
            hitBot.ragdollGrounded = false;

            p.kills += 1;
            if (hitHeadshot) p.headshots += 1;
            awardKillstreakIfReached(state, events);
            state.hitstopTimer = hitHeadshot ? 0.055 : 0.032;
            state.killVignetteTimer = hitHeadshot ? 0.62 : 0.38;

            events.push({
              type: 'bot_killed',
              x: hitBot.x,
              y: hitBot.y + 1.1,
              z: hitBot.z,
              headshot: hitHeadshot,
              botId: hitBot.id,
              intensity: hitHeadshot ? 1.8 : 1.4,
            });
            if (state.mission.stage === 2) {
              state.mission.current = Math.min(state.mission.target, p.kills);
              state.mission.objective = `Clear enemy squads across 2-story buildings & avenues (${state.mission.current}/${state.mission.target})`;
            }
          }
        } else if (hitKind === 'pvp' && hitPvpId) {
          registeredHitThisShot = true;
          const dmg = Math.max(6, Math.round(weapon.damage * zoneMult * distanceFalloff));
          p.damageDealt += dmg;
          state.hitMarkerTimer = 0.22;
          state.hitMarkerHeadshot = hitHeadshot;
          pvPHit = { targetId: hitPvpId, damage: dmg, headshot: hitHeadshot, hitPos: hitPoint };
          events.push({
            type: 'blood_impact',
            x: hitPoint[0],
            y: hitPoint[1],
            z: hitPoint[2],
            dirX: dx,
            dirY: dy + 0.30,
            dirZ: dz,
            intensity: hitHeadshot ? 2.1 : 1.45,
            headshot: hitHeadshot,
          });
        }
      }
      if (registeredHitThisShot) {
        p.shotsHit += 1;
      }
    }
  }

  // --- STEP TACTICAL PINGS & SHRINKING SAFE ZONE ---
  for (let i = state.pings.length - 1; i >= 0; i--) {
    state.pings[i].timer -= clampedDt;
    if (state.pings[i].timer <= 0) state.pings.splice(i, 1);
  }
  if (state.safeZone.shrinkRate > 0 && (p.phase === 'ground' || p.phase === 'driving')) {
    if (state.safeZone.currentRadius > state.safeZone.targetRadius) {
      state.safeZone.currentRadius = Math.max(
        state.safeZone.targetRadius,
        state.safeZone.currentRadius - state.safeZone.shrinkRate * clampedDt,
      );
    }
    const distFromCenter = Math.hypot(p.x - state.safeZone.centerX, p.z - state.safeZone.centerZ);
    if (distFromCenter > state.safeZone.currentRadius) {
      state.safeZone.outsideDamageAccum += state.safeZone.damagePerSec * clampedDt;
      if (state.safeZone.outsideDamageAccum >= 2.0) {
        const tick = Math.floor(state.safeZone.outsideDamageAccum);
        state.safeZone.outsideDamageAccum -= tick;
        p.hp = Math.max(0, p.hp - tick);
        p.hitFlashTimer = 0.16;
        events.push({ type: 'zone_damage', x: p.x, y: p.y + 1.2, z: p.z, intensity: 0.7 });
      }
    }
  }

  // --- STEP PROJECTILE TRACERS ---
  for (let i = state.projectiles.length - 1; i >= 0; i--) {
    const tr = state.projectiles[i];
    tr.x += tr.vx * clampedDt;
    tr.y += tr.vy * clampedDt;
    tr.z += tr.vz * clampedDt;
    tr.life -= clampedDt;
    if (tr.life <= 0) state.projectiles.splice(i, 1);
  }

  // --- STEP BALLISTIC GRENADES (GRAVITY + BOUNCE + DETONATION) ---
  for (let i = state.grenades.length - 1; i >= 0; i--) {
    const g = state.grenades[i];
    g.fuse -= clampedDt;
    g.vy -= GRAVITY * 0.85 * clampedDt;
    const nextX = g.x + g.vx * clampedDt;
    const nextZ = g.z + g.vz * clampedDt;
    const wallRes = resolveCircleVsWorld(
      nextX,
      nextZ,
      g.y,
      0.18,
      state.obstacles,
      state.doors,
      state.trees,
      state.rocks,
    );
    g.x = wallRes.x;
    g.z = wallRes.z;
    if (wallRes.collided) {
      g.vx *= -0.45;
      g.vz *= -0.45;
    }
    g.y += g.vy * clampedDt;
    const gy = walkableFloorHeightAt(g.x, g.z, g.y, state.buildings, state.rocks) + 0.12;
    if (g.y <= gy) {
      g.y = gy;
      if (Math.abs(g.vy) > 1.8) {
        g.vy = -g.vy * 0.36;
      } else {
        g.vy = 0;
      }
      g.vx *= Math.exp(-5.5 * clampedDt);
      g.vz *= Math.exp(-5.5 * clampedDt);
    }

    if (g.fuse <= 0) {
      const spec = GRENADES[g.grenadeId] || GRENADES.frag_m67;
      state.cameraTrauma = Math.min(0.95, state.cameraTrauma + 0.55);
      events.push({
        type: 'grenade_explode',
        x: g.x,
        y: g.y + 0.3,
        z: g.z,
        grenadeId: spec.id,
        colorHex: spec.colorHex,
        radius: spec.radius,
        intensity: 2.0,
        text: spec.name,
      });
      events.push({
        type: 'special_pulse',
        x: g.x,
        y: g.y + 0.5,
        z: g.z,
        colorHex: spec.colorHex,
        radius: spec.radius,
        intensity: 1.9,
      });

      for (const bot of state.bots) {
        if (!bot.alive) continue;
        const dx = bot.x - g.x;
        const dz = bot.z - g.z;
        const dist = Math.hypot(dx, dz);
        if (dist <= spec.radius) {
          const falloff = 1 - (dist / spec.radius) * 0.55;
          const dmg = Math.round(spec.damage * falloff);
          bot.hp = Math.max(0, bot.hp - dmg);
          bot.hitFlashTimer = 0.3;
          bot.alerted = true;
          if (spec.stunSec > 0) {
            bot.stunTimer = Math.max(bot.stunTimer, spec.stunSec);
          }
          p.damageDealt += dmg;
          state.hitMarkerTimer = 0.28;
          state.hitMarkerHeadshot = bot.hp <= 0;
          const nx = dist > 0.05 ? dx / dist : 1;
          const nz = dist > 0.05 ? dz / dist : 0;
          events.push({
            type: 'blood_impact',
            x: bot.x,
            y: bot.y + 1.1,
            z: bot.z,
            dirX: nx,
            dirY: 0.6,
            dirZ: nz,
            intensity: 1.9,
          });
          if (bot.hp <= 0) {
            bot.alive = false;
            bot.deathTimer = 0.01;
            bot.ragdollVx = nx * 13.0;
            bot.ragdollVy = 6.2;
            bot.ragdollVz = nz * 13.0;
            bot.ragdollSpin = (Math.sin(state.seq + dist) >= 0 ? 1 : -1) * 7.5;
            bot.ragdollGrounded = false;
            p.kills += 1;
            state.hitstopTimer = 0.05;
            state.killVignetteTimer = 0.55;
            events.push({
              type: 'bot_killed',
              x: bot.x,
              y: bot.y + 1.1,
              z: bot.z,
              botId: bot.id,
              intensity: 1.9,
              text: spec.tag,
            });
            if (state.mission.stage === 2) {
              state.mission.current = Math.min(state.mission.target, p.kills);
              state.mission.objective = `Clear enemy squads across 2-story buildings & avenues (${state.mission.current}/${state.mission.target})`;
            }
          }
        }
      }
      state.grenades.splice(i, 1);
    }
  }

  // --- STEP ENEMY TACTICAL BOTS + RAGDOLL RIGID-BODY SIMULATION ---
  for (const bot of state.bots) {
    bot.hitFlashTimer = Math.max(0, bot.hitFlashTimer - clampedDt);
    bot.stunTimer = Math.max(0, bot.stunTimer - clampedDt);

    if (!bot.alive) {
      bot.deathTimer += clampedDt;
      // Ragdoll rigid-body physics integration (flies back, bounces off walls & ground, tumbles!)
      if (!bot.ragdollGrounded || Math.hypot(bot.ragdollVx, bot.ragdollVz) > 0.12) {
        bot.ragdollVy -= GRAVITY * clampedDt;
        const nextX = bot.x + bot.ragdollVx * clampedDt;
        const nextZ = bot.z + bot.ragdollVz * clampedDt;
        const res = resolveCircleVsWorld(
          nextX,
          nextZ,
          bot.y,
          0.48,
          state.obstacles,
          state.doors,
          state.trees,
        );
        bot.x = res.x;
        bot.z = res.z;
        if (res.collided) {
          bot.ragdollVx *= -0.35;
          bot.ragdollVz *= -0.35;
        }
        bot.y += bot.ragdollVy * clampedDt;

        const gy = walkableFloorHeightAt(bot.x, bot.z, bot.y, state.buildings);
        if (bot.y <= gy) {
          bot.y = gy;
          if (Math.abs(bot.ragdollVy) > 2.2) {
            bot.ragdollVy = -bot.ragdollVy * 0.28;
          } else {
            bot.ragdollVy = 0;
            bot.ragdollGrounded = true;
          }
          bot.ragdollVx *= Math.exp(-8.5 * clampedDt);
          bot.ragdollVz *= Math.exp(-8.5 * clampedDt);
        }

        // Tumble pitch & roll smoothly toward horizontal sprawl
        bot.ragdollPitch = Math.min(1.52, bot.ragdollPitch + clampedDt * 5.2);
        bot.ragdollRoll += bot.ragdollSpin * clampedDt * 0.25;
        bot.ragdollSpin *= Math.exp(-5.0 * clampedDt);
      }
      continue;
    }

    if (bot.stunTimer > 0) {
      bot.vx *= Math.exp(-8 * clampedDt);
      bot.vz *= Math.exp(-8 * clampedDt);
      bot.telegraphTimer = 0;
      continue;
    }

    // Allied Bot Teammate AI: follows player in formation and engages nearest hostile bot
    if (bot.isAlly) {
      let nearestEnemy: BotState | null = null;
      let nearestEnemyDist = 64;
      for (const other of state.bots) {
        if (!other.alive || other.isAlly) continue;
        const d = Math.hypot(other.x - bot.x, other.z - bot.z);
        if (d < nearestEnemyDist) {
          nearestEnemyDist = d;
          nearestEnemy = other;
        }
      }
      const followDx = p.x + Math.cos(p.yaw) * 3.4 - bot.x;
      const followDz = p.z - Math.sin(p.yaw) * 3.4 - bot.z;
      const followDist = Math.hypot(followDx, followDz);
      if (followDist > 5.0 && (p.phase === 'ground' || p.phase === 'driving')) {
        const spd = followDist > 16 ? 7.8 : 4.8;
        bot.vx = (followDx / followDist) * spd;
        bot.vz = (followDz / followDist) * spd;
        const res = resolveCircleVsWorld(
          bot.x + bot.vx * clampedDt,
          bot.z + bot.vz * clampedDt,
          bot.y,
          0.46,
          state.obstacles,
          state.doors,
          state.trees,
          state.rocks,
          state.vehicles,
        );
        bot.x = res.x;
        bot.z = res.z;
        bot.y = walkableFloorHeightAt(bot.x, bot.z, bot.y, state.buildings, state.rocks);
        if (!nearestEnemy) {
          bot.yaw = Math.atan2(-followDx, -followDz);
        }
      } else {
        bot.vx *= Math.exp(-8 * clampedDt);
        bot.vz *= Math.exp(-8 * clampedDt);
      }

      bot.fireCooldown -= clampedDt;
      if (nearestEnemy) {
        const edx = nearestEnemy.x - bot.x;
        const edz = nearestEnemy.z - bot.z;
        bot.yaw = Math.atan2(-edx, -edz);
        if (bot.fireCooldown <= 0 && nearestEnemyDist < 52) {
          bot.fireCooldown = 0.85;
          const bDirX = edx / Math.max(0.1, nearestEnemyDist);
          const bDirZ = edz / Math.max(0.1, nearestEnemyDist);
          const bDirY = (nearestEnemy.y + 1.2 - (bot.y + 1.45)) / Math.max(1, nearestEnemyDist);
          events.push({
            type: 'gunshot',
            x: bot.x,
            y: bot.y + 1.45,
            z: bot.z,
            dirX: bDirX,
            dirY: bDirY,
            dirZ: bDirZ,
            weaponId: bot.weaponId,
            intensity: 0.55,
          });
          state.seq += 1;
          state.projectiles.push({
            id: state.seq,
            x: bot.x + bDirX * 0.9,
            y: bot.y + 1.45,
            z: bot.z + bDirZ * 0.9,
            vx: bDirX * 155,
            vy: bDirY * 155,
            vz: bDirZ * 155,
            life: Math.min(0.24, nearestEnemyDist / 155),
            fromPlayer: true,
          });
          nearestEnemy.hp = Math.max(0, nearestEnemy.hp - 22);
          nearestEnemy.hitFlashTimer = 0.2;
          if (nearestEnemy.hp <= 0) {
            nearestEnemy.alive = false;
            nearestEnemy.deathTimer = 0.01;
            nearestEnemy.ragdollVx = bDirX * 5.2;
            nearestEnemy.ragdollVy = 2.6;
            nearestEnemy.ragdollVz = bDirZ * 5.2;
            p.kills += 1;
            if (state.mission.stage === 2) {
              state.mission.current = Math.min(state.mission.target, p.kills);
              state.mission.objective = `Clear enemy squads across 2-story buildings & avenues (${state.mission.current}/${state.mission.target})`;
            }
          }
        }
      }
      continue;
    }

    const dxToP = p.x - bot.x;
    const dzToP = p.z - bot.z;
    const distToP = Math.hypot(dxToP, dzToP);
    const playerEngagable = p.phase === 'ground' || p.phase === 'driving';
    const diffMult = state.botDifficulty === 'recruit' ? 0.68 : state.botDifficulty === 'nightmare' ? 1.32 : 1.0;

    if (playerEngagable && distToP < (bot.archetype === 'sniper' ? 90 : 62)) {
      bot.alerted = true;
    }

    let hasLineOfSight = false;
    if (bot.alerted && playerEngagable && distToP < 85 && distToP > 0.5) {
      const losDx = dxToP / distToP;
      const losDz = dzToP / distToP;
      const losDy = (p.y + 1.2 - (bot.y + 1.4)) / distToP;
      hasLineOfSight = true;
      for (const obs of state.obstacles) {
        if (rayIntersectsAABB(bot.x, bot.y + 1.4, bot.z, losDx, losDy, losDz, obs, distToP - 0.5) !== null) {
          hasLineOfSight = false;
          break;
        }
      }
      if (hasLineOfSight) {
        for (const d of state.doors) {
          const blocker = getDoorBlocker(d);
          if (blocker && rayIntersectsAABB(bot.x, bot.y + 1.4, bot.z, losDx, losDy, losDz, blocker, distToP - 0.5) !== null) {
            hasLineOfSight = false;
            break;
          }
        }
      }
    }

    if (bot.alerted && playerEngagable) {
      bot.yaw = Math.atan2(-dxToP, -dzToP);

      for (const d of state.doors) {
        if (!d.isOpen && Math.hypot(d.centerX - bot.x, d.centerZ - bot.z) < 2.6) {
          toggleDoorState(state, d, events);
        }
      }

      const idealRange =
        bot.archetype === 'sniper' ? 42 : bot.archetype === 'heavy' ? 14 : bot.archetype === 'flanker' ? 11 : 20;
      const moveSpeed = bot.archetype === 'flanker' ? 4.9 : bot.archetype === 'heavy' ? 2.7 : 3.6;

      let moveX = 0;
      let moveZ = 0;
      if (distToP > idealRange + 4 || !hasLineOfSight) {
        moveX = (dxToP / Math.max(0.1, distToP)) * moveSpeed;
        moveZ = (dzToP / Math.max(0.1, distToP)) * moveSpeed;
      } else if (distToP < idealRange - 4) {
        moveX = (-dxToP / Math.max(0.1, distToP)) * moveSpeed * 0.65;
        moveZ = (-dzToP / Math.max(0.1, distToP)) * moveSpeed * 0.65;
      } else {
        const strafeWave = Math.sin(state.elapsedTime * 0.92 + bot.patrolAngle * 3.17);
        const strafeDir = strafeWave >= 0 ? 1 : -1;
        const strafeSpeed = moveSpeed * (0.58 + 0.18 * Math.abs(strafeWave));
        const flankPush = bot.archetype === 'flanker' ? 0.22 : 0.08 * Math.cos(state.elapsedTime * 0.65 + bot.patrolAngle);
        const nx = dxToP / Math.max(0.1, distToP);
        const nz = dzToP / Math.max(0.1, distToP);
        moveX = (-nz * strafeDir + nx * flankPush) * strafeSpeed;
        moveZ = (nx * strafeDir + nz * flankPush) * strafeSpeed;
      }

      bot.vx = moveX;
      bot.vz = moveZ;
      const res = resolveCircleVsWorld(
        bot.x + moveX * clampedDt,
        bot.z + moveZ * clampedDt,
        bot.y,
        0.46,
        state.obstacles,
        state.doors,
        state.trees,
        state.rocks,
        state.vehicles,
      );
      bot.x = res.x;
      bot.z = res.z;
      bot.y = walkableFloorHeightAt(bot.x, bot.z, bot.y, state.buildings, state.rocks);

      bot.fireCooldown -= clampedDt;
      if (hasLineOfSight && bot.fireCooldown <= 0 && distToP < (bot.archetype === 'sniper' ? 84 : 56)) {
        bot.telegraphTimer += clampedDt;
        if (bot.telegraphTimer >= 0.34 / diffMult) {
          bot.telegraphTimer = 0;
          bot.fireCooldown =
            (bot.archetype === 'sniper' ? 2.9 : bot.archetype === 'flanker' ? 0.95 : 1.35) / diffMult;

          const bDirX = dxToP / Math.max(0.1, distToP);
          const bDirZ = dzToP / Math.max(0.1, distToP);
          const bDirY = (p.y + 1.2 - (bot.y + 1.45)) / Math.max(1, distToP);

          events.push({
            type: 'gunshot',
            x: bot.x,
            y: bot.y + 1.45,
            z: bot.z,
            dirX: bDirX,
            dirY: bDirY,
            dirZ: bDirZ,
            weaponId: bot.weaponId,
            intensity: 0.72,
          });

          state.seq += 1;
          state.projectiles.push({
            id: state.seq,
            x: bot.x + bDirX * 0.9,
            y: bot.y + 1.45,
            z: bot.z + bDirZ * 0.9,
            vx: bDirX * 140,
            vy: bDirY * 140,
            vz: bDirZ * 140,
            life: Math.min(0.28, distToP / 140),
            fromPlayer: false,
          });

          const hitChance = Math.max(0.12, (0.52 * diffMult) - distToP * 0.006 - (p.phase === 'driving' ? 0.24 : 0));
          const roll = Math.abs(Math.sin(state.elapsedTime * 19.7 + bot.patrolAngle * 7.3));
          if (roll < hitChance) {
            const rawDmg = Math.round((bot.archetype === 'sniper' ? 16 : bot.archetype === 'heavy' ? 11 : 8) * diffMult);
            if (p.armor > 0) {
              const absorbed = Math.min(p.armor, Math.ceil(rawDmg * 0.65));
              p.armor -= absorbed;
              p.hp = Math.max(0, p.hp - (rawDmg - absorbed));
            } else {
              p.hp = Math.max(0, p.hp - rawDmg);
            }
            p.hitFlashTimer = 0.28;
            state.cameraTrauma = Math.min(0.95, state.cameraTrauma + 0.25);

            events.push({
              type: 'blood_impact',
              x: p.x,
              y: p.y + 1.25,
              z: p.z,
              dirX: bDirX,
              dirY: 0.25,
              dirZ: bDirZ,
              intensity: 1.25,
            });
            events.push({ type: 'player_hit', x: p.x, y: p.y + 1.3, z: p.z, intensity: 1 });
          }
        }
      } else {
        bot.telegraphTimer = 0;
      }
    } else {
      const patrolRadius = bot.indoorBuildingId ? 2.4 : 6.0;
      bot.patrolAngle += clampedDt * 0.55;
      const targetX = bot.patrolAnchorX + Math.cos(bot.patrolAngle) * patrolRadius;
      const targetZ = bot.patrolAnchorZ + Math.sin(bot.patrolAngle) * patrolRadius;
      const pdx = targetX - bot.x;
      const pdz = targetZ - bot.z;
      const pdist = Math.hypot(pdx, pdz);
      if (pdist > 0.2) {
        bot.yaw = Math.atan2(-pdx, -pdz);
        bot.vx = (pdx / pdist) * 2.0;
        bot.vz = (pdz / pdist) * 2.0;
        const res = resolveCircleVsWorld(
          bot.x + bot.vx * clampedDt,
          bot.z + bot.vz * clampedDt,
          bot.y,
          0.46,
          state.obstacles,
          state.doors,
          state.trees,
          state.rocks,
          state.vehicles,
        );
        bot.x = res.x;
        bot.z = res.z;
        bot.y = walkableFloorHeightAt(bot.x, bot.z, bot.y, state.buildings, state.rocks);
      } else {
        bot.vx = 0;
        bot.vz = 0;
      }
    }
  }

  // Enforce zero-clipping solid separation between player & bots and bot & bot
  resolveCharacterSeparation(state);

  // --- MISSION PROGRESSION & EXTRACTION ---
  if (state.mode !== '1v1') {
    if (state.mission.stage === 2 && state.mission.current >= state.mission.target) {
      state.mission.stage = 3;
      state.mission.title = 'PHASE 3 · REACH EXTRACTION';
      state.mission.objective = 'Drive or sprint to the North Expressway Extraction Beacon';
      state.mission.current = 0;
      state.mission.target = 1;
      events.push({ type: 'mission_update', x: state.mission.extractX, y: 0, z: state.mission.extractZ, intensity: 1 });
      state.callout = {
        text: 'HOSTILES CLEARED · EXTRACT NOW',
        subtext: 'DRIVE TO THE GOLD BEACON ON NORTH EXPRESSWAY',
        accent: 'gold',
        timer: 3.6,
      };
    } else if (state.mission.stage === 3) {
      const distEx = Math.hypot(p.x - state.mission.extractX, p.z - state.mission.extractZ);
      if (distEx < 7.5) {
        state.mission.stage = 4;
        state.mission.current = 1;
        state.mission.completed = true;
        state.outcome = 'victory';
      }
    }
  } else if (p.kills >= state.mission.target) {
    state.mission.completed = true;
    state.outcome = 'victory';
  }

  if (p.hp <= 0) {
    state.outcome = 'defeat';
  }

  return { events, pvPHit };
}
