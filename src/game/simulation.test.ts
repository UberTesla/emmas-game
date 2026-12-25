import { describe, expect, it } from 'vitest';
import {
  GAME_CONFIG,
  checkObstacleCollision,
  createFoodItem,
  createGameState,
  createObstacle,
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
    expect(state.fish.y).toBeCloseTo(GAME_CONFIG.swimY);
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

  it('buffers a jump pressed shortly before splashdown', () => {
    const state = createGameState();
    startGame(state);
    state.spawnTimer = 100;

    requestJump(state);
    let landedOnce = false;
    let jumpedTwice = false;
    for (let i = 0; i < 160; i += 1) {
      if (!landedOnce && state.fish.inAir && state.fish.vy > 0 && state.fish.y > 0) {
        requestJump(state);
      }
      const events = stepGame(state, FIXED_DT, seededRandom(7));
      if (events.includes('land') && !landedOnce) {
        landedOnce = true;
      } else if (landedOnce && events.includes('jump')) {
        jumpedTwice = true;
        break;
      }
    }

    expect(landedOnce).toBe(true);
    expect(jumpedTwice).toBe(true);
  });

  it('dives down to diveY, emits dive, and surfaces smoothly afterward', () => {
    const state = createGameState();
    startGame(state);
    state.spawnTimer = 100;

    requestDive(state);
    releaseDive(state);

    let maxY = state.fish.y;
    const seen = new Set<GameEvent>();
    for (let i = 0; i < 140; i += 1) {
      for (const evt of stepGame(state, FIXED_DT, seededRandom(11))) {
        seen.add(evt);
      }
      if (state.fish.y > maxY) maxY = state.fish.y;
    }

    expect(seen.has('dive')).toBe(true);
    expect(maxY).toBeGreaterThan(GAME_CONFIG.diveY - 8);
    expect(state.fish.diving).toBe(false);
    expect(Math.abs(state.fish.y - GAME_CONFIG.swimY)).toBeLessThanOrEqual(3);
  });

  it('clears dive-under logjams and overhanging rocks when diving', () => {
    const state = createGameState(0);
    startGame(state);
    state.spawnTimer = 100;

    state.obstacles.push(createObstacle(1, 'log', GAME_CONFIG.fishX + 95, 1, 'dive', false));
    requestDive(state);
    for (let i = 0; i < 70; i += 1) {
      stepGame(state, FIXED_DT, seededRandom(12));
    }

    expect(state.phase).toBe('playing');
    expect(state.score).toBe(1);
    expect(state.clearedLogs).toBe(1);

    state.obstacles.push(createObstacle(2, 'rock', GAME_CONFIG.fishX + 95, 0, 'dive', false));
    requestDive(state);
    for (let i = 0; i < 70; i += 1) {
      stepGame(state, FIXED_DT, seededRandom(13));
    }

    expect(state.phase).toBe('playing');
    expect(state.score).toBe(2);
    expect(state.clearedRocks).toBe(1);
  });

  it('collides when jumping into a dive-under obstacle or diving into a jump-over obstacle', () => {
    const jumpIntoOverhang = createGameState();
    startGame(jumpIntoOverhang);
    jumpIntoOverhang.spawnTimer = 100;
    jumpIntoOverhang.obstacles.push(
      createObstacle(1, 'rock', GAME_CONFIG.fishX + 100, 0, 'dive', false),
    );
    requestJump(jumpIntoOverhang);
    for (let i = 0; i < 60; i += 1) {
      stepGame(jumpIntoOverhang, FIXED_DT, seededRandom(14));
      if (jumpIntoOverhang.phase === 'gameover') break;
    }
    expect(jumpIntoOverhang.phase).toBe('gameover');
    expect(jumpIntoOverhang.hitClearance).toBe('dive');

    const diveIntoLog = createGameState();
    startGame(diveIntoLog);
    diveIntoLog.spawnTimer = 100;
    diveIntoLog.obstacles.push(createObstacle(1, 'log', GAME_CONFIG.fishX + 100, 0, 'jump', false));
    requestDive(diveIntoLog);
    for (let i = 0; i < 60; i += 1) {
      stepGame(diveIntoLog, FIXED_DT, seededRandom(15));
      if (diveIntoLog.phase === 'gameover') break;
    }
    expect(diveIntoLog.phase).toBe('gameover');
    expect(diveIntoLog.hitClearance).toBe('jump');
  });

  it('jumps dynamically from deep dive depth to reach full apex and clear tall rocks', () => {
    const state = createGameState();
    startGame(state);
    state.spawnTimer = 100;

    requestDive(state);
    for (let i = 0; i < 20; i += 1) {
      stepGame(state, FIXED_DT, seededRandom(16));
    }
    expect(state.fish.y).toBeGreaterThan(GAME_CONFIG.diveY - 12);

    // Jump straight out of deep dive
    requestJump(state);
    let minY = state.fish.y;
    for (let i = 0; i < 80; i += 1) {
      stepGame(state, FIXED_DT, seededRandom(16));
      if (state.fish.y < minY) minY = state.fish.y;
    }
    expect(minY).toBeLessThan(-115);
  });

  it('fast-drops from mid-air directly into a dive on splashdown', () => {
    const state = createGameState();
    startGame(state);
    state.spawnTimer = 100;

    requestJump(state);
    for (let i = 0; i < 12; i += 1) {
      stepGame(state, FIXED_DT, seededRandom(17));
    }
    expect(state.fish.inAir).toBe(true);

    requestDive(state);
    const seen = new Set<GameEvent>();
    for (let i = 0; i < 40; i += 1) {
      for (const evt of stepGame(state, FIXED_DT, seededRandom(17))) {
        seen.add(evt);
      }
      if (seen.has('dive')) break;
    }
    expect(seen.has('land')).toBe(true);
    expect(seen.has('dive')).toBe(true);
    expect(state.fish.diving).toBe(true);
  });

  it('triggers gameover with hit_log and hit_rock when swimming straight into obstacles', () => {
    const logState = createGameState();
    startGame(logState);
    logState.spawnTimer = 100;
    logState.obstacles.push(createObstacle(1, 'log', GAME_CONFIG.fishX + 90, 0, 'jump', false));

    let hitLog = false;
    for (let i = 0; i < 60; i += 1) {
      const events = stepGame(logState, FIXED_DT, seededRandom(2));
      if (events.includes('hit_log')) {
        hitLog = true;
        break;
      }
    }
    expect(hitLog).toBe(true);
    expect(logState.phase).toBe('gameover');
    expect(logState.fish.bonked).toBe(true);

    const rockState = createGameState();
    startGame(rockState);
    rockState.spawnTimer = 100;
    rockState.obstacles.push(createObstacle(1, 'rock', GAME_CONFIG.fishX + 90, 1, 'jump', false));

    let hitRock = false;
    for (let i = 0; i < 60; i += 1) {
      const events = stepGame(rockState, FIXED_DT, seededRandom(3));
      if (events.includes('hit_rock')) {
        hitRock = true;
        break;
      }
    }
    expect(hitRock).toBe(true);
    expect(rockState.phase).toBe('gameover');
    expect(rockState.fish.bonked).toBe(true);
  });

  it('awards score and updates bestScore when jumping cleanly over jump-obstacles', () => {
    const state = createGameState(1);
    startGame(state);
    state.spawnTimer = 100;

    state.obstacles.push(createObstacle(1, 'log', GAME_CONFIG.fishX + 100, 0, 'jump', false));
    requestJump(state);

    const events: GameEvent[] = [];
    for (let i = 0; i < 90; i += 1) {
      events.push(...stepGame(state, FIXED_DT, seededRandom(5)));
    }

    expect(state.phase).toBe('playing');
    expect(state.score).toBe(1);
    expect(state.clearedLogs).toBe(1);
    expect(state.clearedRocks).toBe(0);

    state.obstacles.push(createObstacle(2, 'rock', GAME_CONFIG.fishX + 90, 1, 'jump', false));
    requestJump(state);
    for (let i = 0; i < 90; i += 1) {
      events.push(...stepGame(state, FIXED_DT, seededRandom(6)));
    }

    expect(state.phase).toBe('playing');
    expect(state.score).toBe(2);
    expect(state.clearedRocks).toBe(1);
    expect(state.bestScore).toBe(2);
    expect(events).toContain('score');
    expect(events).toContain('new_best');
  });

  it('spawns a jump hint first, a dive hint second, then mixes logs/rocks and clearances fairly', () => {
    const state = createGameState();
    startGame(state);
    const rng = seededRandom(12345);
    const spawned: Array<{ id: number; kind: string; clearance: string; showHint: boolean }> = [];
    const seenIds = new Set<number>();

    for (let i = 0; i < 60 * 30; i += 1) {
      const prevObs = state.obstacles.map((o) => ({ id: o.id, x: o.x, width: o.width }));
      // Auto-clear obstacles so the run continues
      const nearest = state.obstacles.find((o) => o.x + o.width / 2 > state.fish.x - 10);
      if (nearest && nearest.x - nearest.width / 2 - state.fish.x < 95) {
        if (nearest.clearance === 'jump' && !state.fish.inAir) {
          requestJump(state);
        } else if (nearest.clearance === 'dive' && !state.fish.diving) {
          requestDive(state);
        }
      }

      stepGame(state, FIXED_DT, rng, 760);

      for (const obs of state.obstacles) {
        if (!seenIds.has(obs.id)) {
          seenIds.add(obs.id);
          spawned.push({
            id: obs.id,
            kind: obs.kind,
            clearance: obs.clearance,
            showHint: obs.showHint,
          });
          const rightMostPrev = prevObs.reduce(
            (max, p) => Math.max(max, p.x + p.width / 2),
            Number.NEGATIVE_INFINITY,
          );
          if (Number.isFinite(rightMostPrev)) {
            const gap = obs.x - obs.width / 2 - rightMostPrev;
            expect(gap).toBeGreaterThan(state.riverSpeed * 0.6);
          }
        }
      }

      if (state.phase === 'gameover') {
        startGame(state);
      }
    }

    expect(spawned[0].clearance).toBe('jump');
    expect(spawned[0].showHint).toBe(true);
    expect(spawned[1].clearance).toBe('dive');
    expect(spawned[1].showHint).toBe(true);
    expect(spawned.some((s) => s.kind === 'log')).toBe(true);
    expect(spawned.some((s) => s.kind === 'rock')).toBe(true);
    expect(spawned.some((s) => s.clearance === 'jump')).toBe(true);
    expect(spawned.some((s) => s.clearance === 'dive')).toBe(true);
  });

  it('freezes elapsed time and obstacle motion while paused', () => {
    const state = createGameState();
    startGame(state);
    state.obstacles.push(createObstacle(1, 'log', 400, 0, 'jump', false));
    stepGame(state, FIXED_DT, seededRandom(9));

    expect(togglePause(state)).toBe(true);
    const savedElapsed = state.elapsed;
    const savedX = state.obstacles[0].x;
    const events = stepGame(state, 0.05, seededRandom(9));

    expect(events).toEqual([]);
    expect(state.elapsed).toBe(savedElapsed);
    expect(state.obstacles[0].x).toBe(savedX);
  });

  it('uses forgiving inset hitboxes for near-misses', () => {
    const fish = createGameState().fish;
    const rock = createObstacle(1, 'rock', fish.x, 0, 'jump', false);
    fish.y = -rock.heightAboveWater - GAME_CONFIG.fishHalfHeight + 5;
    expect(checkObstacleCollision(fish, rock)).toBe(false);
  });

  it('collects all 4 fish food tiers with Golden awarding 15 and golden event', () => {
    const state = createGameState();
    startGame(state);
    state.spawnTimer = 100;
    state.foodSpawnTimer = 100;
    state.powerUpSpawnTimer = 100;

    state.foodItems.push(
      createFoodItem(1, 'flake', GAME_CONFIG.fishX + 6, GAME_CONFIG.swimY),
      createFoodItem(2, 'pellet', GAME_CONFIG.fishX + 12, GAME_CONFIG.swimY),
      createFoodItem(3, 'kelp', GAME_CONFIG.fishX + 18, GAME_CONFIG.swimY),
      createFoodItem(4, 'golden', GAME_CONFIG.fishX + 24, GAME_CONFIG.swimY),
    );

    const events = stepGame(state, FIXED_DT, seededRandom(20));
    expect(state.runFood).toBe(24);
    expect(state.goldenCollected).toBe(1);
    expect(events).toContain('collect_food');
    expect(events).toContain('collect_golden');
  });

  it('pulls nearby food toward the fish with Bubble Magnet upgrade', () => {
    const state = createGameState();
    startGame(state, {
      upgrades: { magnet: 2, goldenLuck: 0, shieldStart: 0, finPower: 0 },
    });
    state.spawnTimer = 100;
    state.foodSpawnTimer = 100;
    state.powerUpSpawnTimer = 100;

    state.foodItems.push(
      createFoodItem(1, 'golden', GAME_CONFIG.fishX + 65, GAME_CONFIG.swimY - 45),
    );
    const startDist = Math.hypot(
      state.foodItems[0].x - state.fish.x,
      state.foodItems[0].y - state.fish.y,
    );
    stepGame(state, FIXED_DT, seededRandom(21));
    const endDist = Math.hypot(
      state.foodItems[0].x - state.fish.x,
      state.foodItems[0].y - state.fish.y,
    );
    expect(endDist).toBeLessThan(startDist);
  });

  it('absorbs an obstacle hit with Bubble Shield and grants brief invincibility', () => {
    const state = createGameState();
    startGame(state, { startingPowerUps: { shield: true } });
    state.spawnTimer = 100;
    state.foodSpawnTimer = 100;
    state.powerUpSpawnTimer = 100;
    expect(state.activePowerUps.shieldCharges).toBe(1);

    state.obstacles.push(createObstacle(1, 'log', GAME_CONFIG.fishX + 60, 0, 'jump', false));
    let brokeShield = false;
    for (let i = 0; i < 40; i += 1) {
      const events = stepGame(state, FIXED_DT, seededRandom(22));
      if (events.includes('shield_break')) {
        brokeShield = true;
        break;
      }
    }

    expect(brokeShield).toBe(true);
    expect(state.phase).toBe('playing');
    expect(state.activePowerUps.shieldCharges).toBe(0);
    expect(state.activePowerUps.invincibleTimer).toBeGreaterThan(0);
  });

  it('spawns only Golden Fish Food during Golden Frenzy and grants finPower bonus food', () => {
    const state = createGameState();
    startGame(state, {
      startingPowerUps: { golden_frenzy: true },
      upgrades: { magnet: 0, goldenLuck: 0, shieldStart: 0, finPower: 2 },
    });
    state.spawnTimer = 100;
    state.powerUpSpawnTimer = 100;
    state.foodSpawnTimer = 0.01;

    stepGame(state, FIXED_DT, seededRandom(23));
    expect(state.foodItems.length).toBeGreaterThan(0);
    expect(state.foodItems.every((f) => f.kind === 'golden')).toBe(true);

    // Clear 5th obstacle to verify finPower bonus (+2)
    state.score = 4;
    state.foodSpawnTimer = 100;
    state.obstacles.push(createObstacle(1, 'log', GAME_CONFIG.fishX - 90, 0, 'jump', false));
    stepGame(state, FIXED_DT, seededRandom(23));
    expect(state.score).toBe(5);
    expect(state.runFood).toBe(2);
  });
});
