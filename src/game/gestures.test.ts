import { describe, expect, it } from 'vitest';
import { SwipeGestureTracker } from './gestures';

describe('SwipeGestureTracker', () => {
  it('emits jump on a quick tap with minimal movement', () => {
    const tracker = new SwipeGestureTracker();
    tracker.onPointerDown(1, 200, 100);
    expect(tracker.onPointerMove(1, 194, 140)).toBeNull();
    expect(tracker.onPointerUp(1, 196, 210)).toBe('jump');
  });

  it('does not trigger jump on slow hold without swiping', () => {
    const tracker = new SwipeGestureTracker();
    tracker.onPointerDown(1, 200, 100);
    expect(tracker.onPointerMove(1, 204, 250)).toBeNull();
    expect(tracker.onPointerUp(1, 204, 550)).toBeNull();
  });

  it('emits jump when swiping up and dive when swiping down without firing tap on release', () => {
    const up = new SwipeGestureTracker();
    up.onPointerDown(1, 300, 0);
    expect(up.onPointerMove(1, 270, 50)).toBe('jump');
    expect(up.onPointerUp(1, 270, 100)).toBeNull();

    const down = new SwipeGestureTracker();
    down.onPointerDown(1, 300, 0);
    expect(down.onPointerMove(1, 330, 50)).toBe('dive');
    expect(down.onPointerUp(1, 330, 100)).toBeNull();
  });

  it('supports continuous jump -> dive -> jump reversals without lifting finger', () => {
    const tracker = new SwipeGestureTracker();
    tracker.onPointerDown(1, 300, 0);

    // Swipe up to jump
    expect(tracker.onPointerMove(1, 260, 40)).toBe('jump');
    // Continuing upward within cooldown should not double-fire jump
    expect(tracker.onPointerMove(1, 220, 80)).toBeNull();
    // Reversing down by >= 24px from peak immediately triggers dive
    expect(tracker.onPointerMove(1, 250, 120)).toBe('dive');
    // Continuing down within cooldown should not double-fire dive
    expect(tracker.onPointerMove(1, 290, 160)).toBeNull();
    // Reversing up by >= 24px from trough immediately triggers jump again
    expect(tracker.onPointerMove(1, 260, 200)).toBe('jump');

    expect(tracker.onPointerUp(1, 260, 230)).toBeNull();
  });

  it('allows repeating the same direction after a brief pause', () => {
    const tracker = new SwipeGestureTracker();
    tracker.onPointerDown(1, 300, 0);
    expect(tracker.onPointerMove(1, 270, 40)).toBe('jump');
    // Brief rest (> 150ms idleReanchorMs)
    expect(tracker.onPointerMove(1, 268, 220)).toBeNull();
    // Flick up again
    expect(tracker.onPointerMove(1, 240, 260)).toBe('jump');
  });

  it('clears cleanly on pointer cancel and ignores secondary pointers', () => {
    const tracker = new SwipeGestureTracker();
    tracker.onPointerDown(1, 300, 0);
    tracker.onPointerDown(2, 300, 10);
    expect(tracker.onPointerMove(2, 200, 40)).toBeNull();
    tracker.onPointerCancel(1);
    expect(tracker.onPointerUp(1, 300, 60)).toBeNull();
  });
});
