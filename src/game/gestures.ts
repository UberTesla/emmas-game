export type GestureAction = 'jump' | 'dive';

export interface GestureConfig {
  swipeThresholdPx: number;
  repeatCooldownMs: number;
  idleReanchorMs: number;
  tapMaxMovePx: number;
  tapMaxDurationMs: number;
}

export const DEFAULT_GESTURE_CONFIG: GestureConfig = {
  swipeThresholdPx: 24,
  repeatCooldownMs: 360,
  idleReanchorMs: 150,
  tapMaxMovePx: 18,
  tapMaxDurationMs: 320,
};

export class SwipeGestureTracker {
  private readonly config: GestureConfig;
  private activePointerId: number | null = null;
  private startY = 0;
  private anchorY = 0;
  private lastY = 0;
  private downMs = 0;
  private lastMoveMs = 0;
  private didSwipe = false;
  private lastAction: GestureAction | null = null;
  private lastTriggerMs = Number.NEGATIVE_INFINITY;
  private pausedSinceTrigger = false;
  private maxDisplacement = 0;

  constructor(config: Partial<GestureConfig> = {}) {
    this.config = { ...DEFAULT_GESTURE_CONFIG, ...config };
  }

  onPointerDown(pointerId: number, clientY: number, nowMs: number): void {
    if (this.activePointerId !== null) {
      return;
    }
    this.activePointerId = pointerId;
    this.startY = clientY;
    this.anchorY = clientY;
    this.lastY = clientY;
    this.downMs = nowMs;
    this.lastMoveMs = nowMs;
    this.didSwipe = false;
    this.lastAction = null;
    this.lastTriggerMs = Number.NEGATIVE_INFINITY;
    this.pausedSinceTrigger = false;
    this.maxDisplacement = 0;
  }

  onPointerMove(pointerId: number, clientY: number, nowMs: number): GestureAction | null {
    if (pointerId !== this.activePointerId) {
      return null;
    }

    this.maxDisplacement = Math.max(this.maxDisplacement, Math.abs(clientY - this.startY));

    if (nowMs - this.lastMoveMs >= this.config.idleReanchorMs) {
      this.anchorY = this.lastY;
      this.pausedSinceTrigger = true;
    }

    const inSameStrokeCooldown =
      nowMs - this.lastTriggerMs < this.config.repeatCooldownMs && !this.pausedSinceTrigger;

    if (inSameStrokeCooldown) {
      if (this.lastAction === 'jump' && clientY < this.anchorY) {
        this.anchorY = clientY;
      } else if (this.lastAction === 'dive' && clientY > this.anchorY) {
        this.anchorY = clientY;
      }
    }

    const dy = clientY - this.anchorY;
    const canRepeatSame =
      this.pausedSinceTrigger || nowMs - this.lastTriggerMs >= this.config.repeatCooldownMs;

    if (dy <= -this.config.swipeThresholdPx && (this.lastAction !== 'jump' || canRepeatSame)) {
      this.didSwipe = true;
      this.lastAction = 'jump';
      this.lastTriggerMs = nowMs;
      this.pausedSinceTrigger = false;
      this.anchorY = clientY;
      this.lastY = clientY;
      this.lastMoveMs = nowMs;
      return 'jump';
    }

    if (dy >= this.config.swipeThresholdPx && (this.lastAction !== 'dive' || canRepeatSame)) {
      this.didSwipe = true;
      this.lastAction = 'dive';
      this.lastTriggerMs = nowMs;
      this.pausedSinceTrigger = false;
      this.anchorY = clientY;
      this.lastY = clientY;
      this.lastMoveMs = nowMs;
      return 'dive';
    }

    this.lastY = clientY;
    this.lastMoveMs = nowMs;
    return null;
  }

  onPointerUp(pointerId: number, clientY: number, nowMs: number): GestureAction | null {
    if (pointerId !== this.activePointerId) {
      return null;
    }

    const displacement = Math.max(this.maxDisplacement, Math.abs(clientY - this.startY));
    const isTap =
      !this.didSwipe &&
      displacement <= this.config.tapMaxMovePx &&
      nowMs - this.downMs <= this.config.tapMaxDurationMs;

    this.reset();
    return isTap ? 'jump' : null;
  }

  onPointerCancel(pointerId: number): void {
    if (pointerId === this.activePointerId) {
      this.reset();
    }
  }

  reset(): void {
    this.activePointerId = null;
    this.startY = 0;
    this.anchorY = 0;
    this.lastY = 0;
    this.downMs = 0;
    this.lastMoveMs = 0;
    this.didSwipe = false;
    this.lastAction = null;
    this.lastTriggerMs = Number.NEGATIVE_INFINITY;
    this.pausedSinceTrigger = false;
    this.maxDisplacement = 0;
  }
}
