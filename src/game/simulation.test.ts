import { describe, expect, it } from 'vitest';
import {
  GAME_CONFIG,
  checkObstacleCollision,
  createGameState,
  createObstacle,
  releaseJump,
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
    // Step until just before landing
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

  it('triggers gameover with hit_log when swimming into a log', () => {
    const state = createGameState();
    startGame(state);
    state.spawnTimer = 100;
    state.obstacles.push(createObstacle(1, 'log', GAME_CONFIG.fishX + 90, 0));

    let hitLog = false;
    for (let i = 0; i < 60; i += 1) {
      const events = stepGame(state, FIXED_DT, seededRandom(2));
      if (events.includes('hit_log')) {
        hitLog = true;
        break;
      }
    }

    expect(hitLog).toBe(true);
    expect(state.phase).toBe('gameover');
    expect(state.fish.bonked).toBe(true);
  });

  it('triggers gameover with hit_rock when swimming into a rock', () => {
    const state = createGameState();
    startGame(state);
    state.spawnTimer = 100;
    state.obstacles.push(createObstacle(1, 'rock', GAME_CONFIG.fishX + 90, 1));

    let hitRock = false;
    for (let i = 0; i < 60; i += 1) {
      const events = stepGame(state, FIXED_DT, seededRandom(3));
      if (events.includes('hit_rock')) {
        hitRock = true;
        break;
      }
    }

    expect(hitRock).toBe(true);
    expect(state.phase).toBe('gameover');
    expect(state.fish.bonked).toBe(true);
  });

  it('awards score and updates bestScore when jumping cleanly over logs and rocks', () => {
    const state = createGameState(1);
    startGame(state);
    state.spawnTimer = 100;

    // Clear a log first
    state.obstacles.push(createObstacle(1, 'log', GAME_CONFIG.fishX + 100, 0));
    requestJump(state);

    const events: GameEvent[] = [];
    for (let i = 0; i < 90; i += 1) {
      events.push(...stepGame(state, FIXED_DT, seededRandom(5)));
    }

    expect(state.phase).toBe('playing');
    expect(state.score).toBe(1);
    expect(state.clearedLogs).toBe(1);
    expect(state.clearedRocks).toBe(0);

    // Clear a tall rock second to trigger new_best (1 -> 2)
    state.obstacles.push(createObstacle(2, 'rock', GAME_CONFIG.fishX + 90, 1));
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

  it('spawns both logs and rocks with fair spacing over 30 seconds', () => {
    const state = createGameState();
    startGame(state);
    const rng = seededRandom(12345);
    let sawLog = false;
    let sawRock = false;

    const seenIds = new Set<number>();
    for (let i = 0; i < 60 * 30; i += 1) {
      // Auto-avoid obstacles so run stays alive to inspect spawn patterns
      const nearest = state.obstacles.find(
        (obs) => obs.x + obs.width / 2 > state.fish.x - 10,
      );
      if (nearest && nearest.x - nearest.width / 2 - state.fish.x < 95 && !state.fish.inAir) {
        requestJump(state);
      }

      const prevObs = state.obstacles.map((o) => ({ id: o.id, x: o.x, width: o.width }));
      stepGame(state, FIXED_DT, rng, 760);

      for (const obs of state.obstacles) {
        if (!seenIds.has(obs.id)) {
          seenIds.add(obs.id);
          if (obs.kind === 'log') sawLog = true;
          if (obs.kind === 'rock') sawRock = true;

          // Ensure newly spawned obstacle leaves a fair horizontal gap from previous rightmost obstacle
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

      // If auto-jump missed, restart only wouldn't make sense — ensure we aren't stuck in gameover
      if (state.phase === 'gameover') {
        startGame(state);
      }
    }

    expect(sawLog).toBe(true);
    expect(sawRock).toBe(true);
  });

  it('freezes elapsed time and obstacle motion while paused', () => {
    const state = createGameState();
    startGame(state);
    state.obstacles.push(createObstacle(1, 'log', 400, 0));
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
    const rock = createObstacle(1, 'rock', fish.x, 0);
    // Position fish right above the visual crest (within inset forgiveness margin)
    fish.y = -rock.heightAboveWater - GAME_CONFIG.fishHalfHeight + 5;
    expect(checkObstacleCollision(fish, rock)).toBe(false);
  });
});
