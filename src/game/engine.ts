export interface StagePalette {
  background: string;
  vignette: string;
  tokenWarm: string;
  tokenTeal: string;
  tokenGold: string;
  ripple: string;
}

export type TokenKind = 'warm' | 'teal' | 'gold';
export type TokenShape = 'circle' | 'diamond' | 'pill';

export interface StageToken {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  rotation: number;
  spin: number;
  kind: TokenKind;
  shape: TokenShape;
}

export interface PointerRipple {
  x: number;
  y: number;
  age: number;
  duration: number;
  maxRadius: number;
}

export interface IdleStageState {
  elapsed: number;
  tokens: StageToken[];
  ripples: PointerRipple[];
}

export const MAX_FRAME_DELTA_SECONDS = 0.1;

export function clampDelta(rawDeltaSeconds: number): number {
  if (!Number.isFinite(rawDeltaSeconds) || rawDeltaSeconds <= 0) {
    return 0;
  }
  return Math.min(rawDeltaSeconds, MAX_FRAME_DELTA_SECONDS);
}

export function createIdleStageState(): IdleStageState {
  const presets: Array<{
    x: number;
    y: number;
    vx: number;
    vy: number;
    radius: number;
    spin: number;
    kind: TokenKind;
    shape: TokenShape;
  }> = [
    { x: 0.16, y: 0.24, vx: 0.018, vy: 0.011, radius: 0.044, spin: 0.22, kind: 'warm', shape: 'circle' },
    { x: 0.82, y: 0.22, vx: -0.015, vy: 0.013, radius: 0.04, spin: -0.35, kind: 'teal', shape: 'diamond' },
    { x: 0.24, y: 0.78, vx: 0.012, vy: -0.016, radius: 0.036, spin: 0.28, kind: 'gold', shape: 'pill' },
    { x: 0.76, y: 0.74, vx: -0.017, vy: -0.012, radius: 0.046, spin: -0.2, kind: 'warm', shape: 'diamond' },
    { x: 0.5, y: 0.14, vx: 0.014, vy: 0.009, radius: 0.028, spin: 0.4, kind: 'teal', shape: 'circle' },
    { x: 0.11, y: 0.54, vx: 0.011, vy: -0.009, radius: 0.03, spin: -0.31, kind: 'gold', shape: 'circle' },
    { x: 0.89, y: 0.5, vx: -0.012, vy: 0.01, radius: 0.032, spin: 0.26, kind: 'teal', shape: 'pill' },
    { x: 0.54, y: 0.86, vx: -0.01, vy: -0.014, radius: 0.029, spin: -0.38, kind: 'warm', shape: 'circle' },
  ];

  return {
    elapsed: 0,
    tokens: presets.map((preset, index) => ({
      ...preset,
      rotation: index * 0.65,
    })),
    ripples: [],
  };
}

export function addStageRipple(
  state: IdleStageState,
  normalizedX: number,
  normalizedY: number,
): void {
  state.ripples.push({
    x: Math.min(1, Math.max(0, normalizedX)),
    y: Math.min(1, Math.max(0, normalizedY)),
    age: 0,
    duration: 1.15,
    maxRadius: 0.16,
  });
  if (state.ripples.length > 16) {
    state.ripples.shift();
  }
}

export function advanceIdleStage(state: IdleStageState, rawDt: number): void {
  const dt = clampDelta(rawDt);
  if (dt === 0) {
    return;
  }

  state.elapsed += dt;

  for (const token of state.tokens) {
    token.x += token.vx * dt;
    token.y += token.vy * dt;
    token.rotation += token.spin * dt;

    const margin = token.radius * 0.7;
    if (token.x < -margin) token.x = 1 + margin;
    if (token.x > 1 + margin) token.x = -margin;
    if (token.y < -margin) token.y = 1 + margin;
    if (token.y > 1 + margin) token.y = -margin;
  }

  for (let i = state.ripples.length - 1; i >= 0; i -= 1) {
    const ripple = state.ripples[i];
    ripple.age += dt;
    if (ripple.age >= ripple.duration) {
      state.ripples.splice(i, 1);
    }
  }
}

export function renderIdleStage(
  ctx: CanvasRenderingContext2D,
  state: IdleStageState,
  width: number,
  height: number,
  palette: StagePalette,
): void {
  ctx.fillStyle = palette.background;
  ctx.fillRect(0, 0, width, height);

  const minSide = Math.min(width, height);
  const centerX = width / 2;
  const centerY = height / 2;
  const vignetteRadius = Math.max(width, height) * 0.72;
  const gradient = ctx.createRadialGradient(
    centerX,
    centerY,
    minSide * 0.08,
    centerX,
    centerY,
    vignetteRadius,
  );
  gradient.addColorStop(0, 'rgba(0, 0, 0, 0)');
  gradient.addColorStop(1, palette.vignette);
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, width, height);

  const colorMap: Record<TokenKind, string> = {
    warm: palette.tokenWarm,
    teal: palette.tokenTeal,
    gold: palette.tokenGold,
  };

  for (const token of state.tokens) {
    const bob = Math.sin(state.elapsed * 0.9 + token.rotation) * minSide * 0.004;
    const px = token.x * width;
    const py = token.y * height + bob;
    const r = Math.max(12, token.radius * minSide);

    ctx.save();
    ctx.translate(px, py);
    ctx.rotate(token.rotation);
    ctx.fillStyle = colorMap[token.kind];

    if (token.shape === 'circle') {
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, Math.PI * 2);
      ctx.fill();
    } else if (token.shape === 'diamond') {
      const size = r * 1.45;
      const half = size / 2;
      const corner = size * 0.18;
      ctx.beginPath();
      ctx.roundRect(-half, -half, size, size, corner);
      ctx.fill();
    } else {
      const pillW = r * 2.1;
      const pillH = r * 1.05;
      ctx.beginPath();
      ctx.roundRect(-pillW / 2, -pillH / 2, pillW, pillH, pillH / 2);
      ctx.fill();
    }

    ctx.restore();
  }

  for (const ripple of state.ripples) {
    const progress = Math.min(1, ripple.age / ripple.duration);
    const eased = 1 - (1 - progress) ** 3;
    const radius = eased * ripple.maxRadius * minSide;
    const alpha = 1 - progress;

    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.strokeStyle = palette.ripple;
    ctx.lineWidth = Math.max(1.5, minSide * 0.004 * (1 - progress * 0.5));
    ctx.beginPath();
    ctx.arc(ripple.x * width, ripple.y * height, radius, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }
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
