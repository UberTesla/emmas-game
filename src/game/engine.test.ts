import { describe, expect, it } from 'vitest';
import { GameLoop, MAX_FRAME_DELTA_SECONDS, clampDelta } from './engine';

describe('clampDelta', () => {
  it('returns 0 for non-positive or non-finite values', () => {
    expect(clampDelta(-0.5)).toBe(0);
    expect(clampDelta(0)).toBe(0);
    expect(clampDelta(Number.NaN)).toBe(0);
    expect(clampDelta(Number.POSITIVE_INFINITY)).toBe(0);
  });

  it('caps large deltas to prevent tab-switch simulation spikes', () => {
    expect(clampDelta(1.5)).toBe(MAX_FRAME_DELTA_SECONDS);
    expect(clampDelta(0.016)).toBeCloseTo(0.016);
  });
});

describe('GameLoop', () => {
  it('steps at fixed intervals and clamps long pauses', () => {
    let updates = 0;
    let renders = 0;
    const loop = new GameLoop(
      {
        update: () => {
          updates += 1;
        },
        render: () => {
          renders += 1;
        },
      },
      60,
    );

    loop.tick(0);
    expect(updates).toBe(0);
    expect(renders).toBe(1);

    // 50ms => exactly 3 fixed 60Hz ticks
    loop.tick(50);
    expect(updates).toBe(3);
    expect(renders).toBe(2);

    // 5s pause is clamped to 0.1s => 6 fixed ticks
    loop.tick(5050);
    expect(updates).toBe(9);
    expect(renders).toBe(3);
  });
});
