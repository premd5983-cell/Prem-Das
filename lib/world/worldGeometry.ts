import {
  EnterableBuilding,
  MAP_THEMES,
  MapThemeId,
  StairRampSpec,
  WorldDoor,
  WorldObstacle,
  WorldRockCollider,
  WorldTreeCollider,
} from './types';

export const WORLD_RADIUS = 310;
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
 * Used identically by physics collision (blocking players/cars/bots) and Three.js rendering.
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
 * Shared 1:1 between physics collision (solid walls + climbable summit/ledges) and Three.js rendering.
 */
export function createWorldRocks(mapThemeId: MapThemeId = 'tokyo'): WorldRockCollider[] {
  const rocks: WorldRockCollider[] = [];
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
      stairRamps.push({
        minX: b.x + 0.6,
        maxX: b.x + hw - 0.3,
        minZ: stairZMin,
        maxZ: stairZMax,
        fromY: floorY + b.floorHeight,
        toY: floorY + b.height + 0.16,
        ascendAxis: 'x+',
      });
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

export function rockSurfaceHeightAt(rock: WorldRockCollider, x: number, z: number): number | null {
  const dist = Math.hypot(x - rock.x, z - rock.z);
  if (dist > rock.radius) return null;
  const norm = dist / Math.max(0.1, rock.radius);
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
