import './style.css';
import {
  GameLoop,
  addStageRipple,
  advanceIdleStage,
  createIdleStageState,
  renderIdleStage,
  resizeCanvasToDisplaySize,
  type StagePalette,
} from './game/engine';

function readPalette(): StagePalette {
  const styles = getComputedStyle(document.documentElement);
  return {
    background: styles.getPropertyValue('--canvas-bg').trim() || '#f6efe5',
    vignette: styles.getPropertyValue('--canvas-vignette').trim() || 'rgba(0,0,0,0.1)',
    tokenWarm: styles.getPropertyValue('--canvas-token-warm').trim() || '#c95f38',
    tokenTeal: styles.getPropertyValue('--canvas-token-teal').trim() || '#247b71',
    tokenGold: styles.getPropertyValue('--canvas-token-gold').trim() || '#c9922c',
    ripple: styles.getPropertyValue('--canvas-ripple').trim() || 'rgba(201,95,56,0.45)',
  };
}

const canvas = document.querySelector<HTMLCanvasElement>('#game-canvas');
if (!canvas) {
  throw new Error('Could not find #game-canvas element.');
}

const ctx = canvas.getContext('2d');
if (!ctx) {
  throw new Error('Could not initialize 2D canvas rendering context.');
}

const state = createIdleStageState();
let palette = readPalette();
let stageSize = resizeCanvasToDisplaySize(canvas, ctx);

const draw = (): void => {
  renderIdleStage(ctx, state, stageSize.width, stageSize.height, palette);
};

const loop = new GameLoop({
  update: (dt) => advanceIdleStage(state, dt),
  render: draw,
});

const resizeObserver = new ResizeObserver(() => {
  stageSize = resizeCanvasToDisplaySize(canvas, ctx);
  draw();
});
resizeObserver.observe(canvas);

const darkModeQuery = window.matchMedia('(prefers-color-scheme: dark)');
darkModeQuery.addEventListener('change', () => {
  palette = readPalette();
  draw();
});

canvas.addEventListener('pointerdown', (event) => {
  const rect = canvas.getBoundingClientRect();
  if (rect.width <= 0 || rect.height <= 0) {
    return;
  }
  const nx = (event.clientX - rect.left) / rect.width;
  const ny = (event.clientY - rect.top) / rect.height;
  addStageRipple(state, nx, ny);
});

draw();
loop.start();
