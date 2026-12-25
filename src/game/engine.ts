export const MAX_FRAME_DELTA_SECONDS = 0.1;

export function clampDelta(rawDeltaSeconds: number): number {
  if (!Number.isFinite(rawDeltaSeconds) || rawDeltaSeconds <= 0) {
    return 0;
  }
  return Math.min(rawDeltaSeconds, MAX_FRAME_DELTA_SECONDS);
}

export interface CanvasSize {
  width: number;
  height: number;
  dpr: number;
}

export function resizeCanvasToDisplaySize(
  canvas: HTMLCanvasElement,
  ctx: CanvasRenderingContext2D,
): CanvasSize {
  const rect = canvas.getBoundingClientRect();
  const width = Math.max(1, Math.round(rect.width));
  const height = Math.max(1, Math.round(rect.height));
  const dpr = Math.min(window.devicePixelRatio || 1, 2);

  const pixelWidth = Math.round(width * dpr);
  const pixelHeight = Math.round(height * dpr);

  if (canvas.width !== pixelWidth || canvas.height !== pixelHeight) {
    canvas.width = pixelWidth;
    canvas.height = pixelHeight;
  }

  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  return { width, height, dpr };
}

export interface GameLoopCallbacks {
  update: (dt: number) => void;
  render: () => void;
}

export class GameLoop {
  readonly fixedStep: number;
  private accumulator = 0;
  private lastTimestampMs: number | null = null;
  private frameId: number | null = null;
  private running = false;
  private readonly callbacks: GameLoopCallbacks;

  constructor(callbacks: GameLoopCallbacks, stepRate = 60) {
    this.callbacks = callbacks;
    this.fixedStep = 1 / stepRate;
  }

  start(): void {
    if (this.running) {
      return;
    }
    this.running = true;
    this.lastTimestampMs = null;
    this.accumulator = 0;
    this.frameId = requestAnimationFrame(this.onFrame);
  }

  stop(): void {
    this.running = false;
    if (this.frameId !== null) {
      cancelAnimationFrame(this.frameId);
      this.frameId = null;
    }
    this.lastTimestampMs = null;
  }

  tick(nowMs: number): void {
    if (this.lastTimestampMs === null) {
      this.lastTimestampMs = nowMs;
      this.callbacks.render();
      return;
    }

    const rawDelta = (nowMs - this.lastTimestampMs) / 1000;
    this.lastTimestampMs = nowMs;

    const clamped = clampDelta(rawDelta);
    this.accumulator += clamped;

    while (this.accumulator >= this.fixedStep) {
      this.callbacks.update(this.fixedStep);
      this.accumulator -= this.fixedStep;
    }

    this.callbacks.render();
  }

  private readonly onFrame = (nowMs: number): void => {
    if (!this.running) {
      return;
    }
    this.tick(nowMs);
    this.frameId = requestAnimationFrame(this.onFrame);
  };
}
