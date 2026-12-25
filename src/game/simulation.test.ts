import { describe, expect, it } from 'vitest';
import {
  GAME_CONFIG,
  checkObstacleCollision,
  createFoodItem,
  createGameState,
  createObstacle,
  isFoodPositionSafe,
  releaseDive,
  releaseJump,
  requestDive,
  requestJump,
  startGame,
  stepGame,
  togglePause,
} from './simulation';
import type { GameEvent } from './types';

const FIXED_DT = 1 / 60;

function seededRandom(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 0xffffffff;
  };
}

describe('river fish simulation', () => {
  it('enforces natural obstacle rules: rocks=jump, floating logs=dive, ice=jump', () => {
    const rock = createObstacle(1, 'rock', 400, 0);
    const log = createObstacle(2, 'log', 500, 0);
    const ice = createObstacle(3, 'ice', 600, 0, false, 350);

    expect(rock.clearance).toBe('jump');
    expect(log.clearance).toBe('dive');
    expect(ice.clearance).toBe('jump');
  });

  it('launches above the waterline and returns to swimY with jump and land events', () => {
    const state = createGameState();
    startGame(state);
    state.spawnTimer = 100;

    requestJump(state);

    let minY = state.fish.y;
    const seen = new Set<GameEvent>();
    for (let i = 0; i < 120; i += 1) {
      for (const evt of stepGame(state, FIXED_DT, seededRandom(42))) {
        seen.add(evt);
      }
      if (state.fish.y < minY) minY = state.fish.y;
      if (seen.has('land')) break;
    }

    expect(seen.has('jump')).toBe(true);
    expect(seen.has('land')).toBe(true);
    expect(minY).toBeLessThan(-95);
    expect(state.fish.inAir).toBe(false);
    expect(Math.abs(state.fish.y - GAME_CONFIG.swimY)).toBeLessThanOrEqual(3);
  });

  it('gives a lower peak height when jump is released early', () => {
    const full = createGameState();
    startGame(full);
    full.spawnTimer = 100;
    requestJump(full);
    let fullMinY = full.fish.y;
    for (let i = 0; i < 90; i += 1) {
      stepGame(full, FIXED_DT, seededRandom(1));
      if (full.fish.y < fullMinY) fullMinY = full.fish.y;
    }

    const short = createGameState();
    startGame(short);
    short.spawnTimer = 100;
    requestJump(short);
    let shortMinY = short.fish.y;
    for (let i = 0; i < 90; i += 1) {
      if (i === 4) {
        releaseJump(short);
      }
      stepGame(short, FIXED_DT, seededRandom(1));
      if (short.fish.y < shortMinY) shortMinY = short.fish.y;
    }

    expect(shortMinY).toBeGreaterThan(fullMinY + 20);
    expect(shortMinY).toBeLessThan(-50);
  });

  it('dives down to diveY, clears floating logs, and surfaces smoothly', () => {
    const state = createGameState();
    startGame(state);
    state.spawnTimer = 100;
    state.obstacles.push(createObstacle(1, 'log', GAME_CONFIG.fishX + 95, 1));

    requestDive(state);
    releaseDive(state);

    let maxY = state.fish.y;
    const seen = new Set<GameEvent>();
    for (let i = 0; i < 140; i += 1) {
      for (const evt of stepGame(state, FIXED_DT, seededRandom(12))) {
        seen.add(evt);
      }
      if (state.fish.y > maxY) maxY = state.fish.y;
    }

    expect(state.phase).toBe('playing');
    expect(state.score).toBe(1);
    expect(state.clearedLogs).toBe(1);
    expect(seen.has('dive')).toBe(true);
    expect(maxY).toBeGreaterThan(GAME_CONFIG.diveY - 8);
    expect(state.fish.diving).toBe(false);
    expect(Math.abs(state.fish.y - GAME_CONFIG.swimY)).toBeLessThanOrEqual(3);
  });

  it('collides when swimming into a floating log or diving into a rock', () => {
    const swimIntoLog = createGameState();
    startGame(swimIntoLog);
    swimIntoLog.spawnTimer = 100;
    swimIntoLog.obstacles.push(createObstacle(1, 'log', GAME_CONFIG.fishX + 90, 0));
    for (let i = 0; i < 60; i += 1) {
      stepGame(swimIntoLog, FIXED_DT, seededRandom(14));
      if (swimIntoLog.phase === 'gameover') break;
    }
    expect(swimIntoLog.phase).toBe('gameover');
    expect(swimIntoLog.hitKind).toBe('log');

    const diveIntoRock = createGameState();
    startGame(diveIntoRock);
    diveIntoRock.spawnTimer = 100;
    diveIntoRock.obstacles.push(createObstacle(1, 'rock', GAME_CONFIG.fishX + 90, 0));
    requestDive(diveIntoRock);
    for (let i = 0; i < 60; i += 1) {
      stepGame(diveIntoRock, FIXED_DT, seededRandom(15));
      if (diveIntoRock.phase === 'gameover') break;
    }
    expect(diveIntoRock.phase).toBe('gameover');
    expect(diveIntoRock.hitKind).toBe('rock');
  });

  it('ramps speed up steadily and transitions smoothly into Frozen River at score 50', () => {
    const state = createGameState();
    startGame(state, { initialScore: 49 });
    state.spawnTimer = 100;
    state.foodSpawnTimer = 100;
    state.obstacles.push(createObstacle(1, 'rock', GAME_CONFIG.fishX - 90, 0));

    const events = stepGame(state, FIXED_DT, seededRandom(99));
    expect(state.score).toBe(50);
    expect(state.biome).toBe('ice');
    expect(state.prevBiome).toBe('forest');
    expect(state.biomeTransition).toBeLessThan(0.1);
    expect(events).toContain('biome_change');
    expect(state.riverSpeed).toBeGreaterThan(360);

    // Advance 4 seconds so smooth transition completes
    state.spawnTimer = 100;
    for (let i = 0; i < 60 * 4; i += 1) {
      stepGame(state, FIXED_DT, seededRandom(99));
    }
    expect(state.biomeTransition).toBe(1);
  });

  it('spawns ice sheets in Frozen River biome and triggers hit_ice or shield bounce', () => {
    const state = createGameState();
    startGame(state, { initialBiome: 'ice' });
    state.spawnTimer = 0.01;
    stepGame(state, FIXED_DT, seededRandom(77));
    expect(state.obstacles[0].kind).toBe('ice');
    expect(state.obstacles[0].showHint).toBe(true);

    // Hitting ice without shield triggers hit_ice
    const hitState = createGameState();
    startGame(hitState, { initialBiome: 'ice' });
    hitState.spawnTimer = 100;
    hitState.obstacles.push(createObstacle(1, 'ice', GAME_CONFIG.fishX + 80, 0));
    let sawHitIce = false;
    for (let i = 0; i < 60; i += 1) {
      if (stepGame(hitState, FIXED_DT, seededRandom(78)).includes('hit_ice')) {
        sawHitIce = true;
        break;
      }
    }
    expect(sawHitIce).toBe(true);
    expect(hitState.hitKind).toBe('ice');

    // Hitting ice WITH Bubble Shield absorbs it and bounces fish upward
    const shieldState = createGameState();
    startGame(shieldState, { initialBiome: 'ice', startingPowerUps: { shield: true } });
    shieldState.spawnTimer = 100;
    shieldState.obstacles.push(createObstacle(1, 'ice', GAME_CONFIG.fishX + 80, 0));
    let sawShield = false;
    for (let i = 0; i < 60; i += 1) {
      if (stepGame(shieldState, FIXED_DT, seededRandom(79)).includes('shield_break')) {
        sawShield = true;
        break;
      }
    }
    expect(sawShield).toBe(true);
    expect(shieldState.phase).toBe('playing');
    expect(shieldState.fish.inAir).toBe(true);
    expect(shieldState.fish.vy).toBeLessThan(0);
  });

  it('spawns safe fish food away from obstacles and collects all 4 tiers including Golden (+15)', () => {
    const state = createGameState();
    startGame(state);
    state.spawnTimer = 0.01;
    state.foodSpawnTimer = 0.01;
    stepGame(state, FIXED_DT, seededRandom(55));
    for (const food of state.foodItems) {
      expect(isFoodPositionSafe(food.x, food.y, state.obstacles)).toBe(true);
    }

    const collectState = createGameState();
    startGame(collectState);
    collectState.spawnTimer = 100;
    collectState.foodSpawnTimer = 100;
    collectState.powerUpSpawnTimer = 100;
    collectState.foodItems.push(
      createFoodItem(1, 'flake', GAME_CONFIG.fishX + 6, GAME_CONFIG.swimY),
      createFoodItem(2, 'pellet', GAME_CONFIG.fishX + 12, GAME_CONFIG.swimY),
      createFoodItem(3, 'kelp', GAME_CONFIG.fishX + 18, GAME_CONFIG.swimY),
      createFoodItem(4, 'golden', GAME_CONFIG.fishX + 24, GAME_CONFIG.swimY),
    );
    const events = stepGame(collectState, FIXED_DT, seededRandom(20));
    expect(collectState.runFood).toBe(24);
    expect(collectState.goldenCollected).toBe(1);
    expect(events).toContain('collect_food');
    expect(events).toContain('collect_golden');
  });

  it('pulls nearby food with Bubble Magnet and grants Golden Frenzy + finPower bonuses', () => {
    const state = createGameState();
    startGame(state, {
      startingPowerUps: { golden_frenzy: true },
      upgrades: { magnet: 2, goldenLuck: 0, shieldStart: 0, finPower: 2 },
    });
    state.spawnTimer = 100;
    state.powerUpSpawnTimer = 100;
    state.foodSpawnTimer = 0.01;

    stepGame(state, FIXED_DT, seededRandom(23));
    expect(state.foodItems.length).toBeGreaterThan(0);
    expect(state.foodItems.every((f) => f.kind === 'golden')).toBe(true);

    state.foodSpawnTimer = 100;
    state.foodItems = [createFoodItem(9, 'golden', GAME_CONFIG.fishX + 65, GAME_CONFIG.swimY - 45)];
    const startDist = Math.hypot(
      state.foodItems[0].x - state.fish.x,
      state.foodItems[0].y - state.fish.y,
    );
    stepGame(state, FIXED_DT, seededRandom(23));
    const endDist = Math.hypot(
      state.foodItems[0].x - state.fish.x,
      state.foodItems[0].y - state.fish.y,
    );
    expect(endDist).toBeLessThan(startDist);

    state.score = 4;
    state.obstacles.push(createObstacle(1, 'rock', GAME_CONFIG.fishX - 90, 0));
    stepGame(state, FIXED_DT, seededRandom(23));
    expect(state.score).toBe(5);
    expect(state.runFood).toBe(2);
  });

  it('freezes elapsed time and obstacle motion while paused', () => {
    const state = createGameState();
    startGame(state);
    state.obstacles.push(createObstacle(1, 'rock', 400, 0));
    stepGame(state, FIXED_DT, seededRandom(9));

    expect(togglePause(state)).toBe(true);
    const savedElapsed = state.elapsed;
    const savedX = state.obstacles[0].x;
    const events = stepGame(state, 0.05, seededRandom(9));

    expect(events).toEqual([]);
    expect(state.elapsed).toBe(savedElapsed);
    expect(state.obstacles[0].x).toBe(savedX);
  });

  it('uses forgiving inset hitboxes for near-misses over rocks', () => {
    const fish = createGameState().fish;
    const rock = createObstacle(1, 'rock', fish.x, 0);
    fish.y = -rock.heightAboveWater - GAME_CONFIG.fishHalfHeight + 5;
    expect(checkObstacleCollision(fish, rock)).toBe(false);
  });
});
