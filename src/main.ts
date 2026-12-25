import './style.css';
import { SoundEffects } from './game/audio';
import { GameLoop, resizeCanvasToDisplaySize } from './game/engine';
import { computeCamera, renderGame } from './game/renderer';
import {
  createGameState,
  releaseJump,
  requestJump,
  startGame,
  stepGame,
  togglePause,
} from './game/simulation';
import type { GamePhase } from './game/types';

const BEST_SCORE_KEY = 'emmas-game-best-score';
const MUTED_KEY = 'emmas-game-muted';

function loadBestScore(): number {
  try {
    const raw = window.localStorage.getItem(BEST_SCORE_KEY);
    if (!raw) return 0;
    const parsed = Number.parseInt(raw, 10);
    return Number.isFinite(parsed) && parsed > 0 ? parsed : 0;
  } catch {
    return 0;
  }
}

function saveBestScore(value: number): void {
  try {
    window.localStorage.setItem(BEST_SCORE_KEY, String(Math.floor(value)));
  } catch {
    // Ignore storage quota or privacy-mode errors.
  }
}

function loadMuted(): boolean {
  try {
    return window.localStorage.getItem(MUTED_KEY) === 'true';
  } catch {
    return false;
  }
}

function saveMuted(muted: boolean): void {
  try {
    window.localStorage.setItem(MUTED_KEY, String(muted));
  } catch {
    // Ignore storage errors.
  }
}

function getEl<T extends Element>(selector: string): T {
  const el = document.querySelector<T>(selector);
  if (!el) {
    throw new Error(`Missing required element: ${selector}`);
  }
  return el;
}

const canvas = getEl<HTMLCanvasElement>('#game-canvas');
const ctx = canvas.getContext('2d');
if (!ctx) {
  throw new Error('Could not initialize 2D canvas rendering context.');
}

const scoreValueEl = getEl<HTMLElement>('#score-value');
const bestValueEl = getEl<HTMLElement>('#best-value');
const pauseBtn = getEl<HTMLButtonElement>('#pause-btn');
const pauseBtnLabel = getEl<HTMLElement>('#pause-btn .btn-label');
const muteBtn = getEl<HTMLButtonElement>('#mute-btn');
const soundOnIcon = getEl<SVGElement>('.icon-sound-on');
const soundOffIcon = getEl<SVGElement>('.icon-sound-off');

const startOverlay = getEl<HTMLElement>('#start-overlay');
const pauseOverlay = getEl<HTMLElement>('#pause-overlay');
const gameOverOverlay = getEl<HTMLElement>('#gameover-overlay');
const gameOverReasonEl = getEl<HTMLElement>('#gameover-reason');
const newBestNoteEl = getEl<HTMLElement>('#new-best-note');
const finalScoreEl = getEl<HTMLElement>('#final-score');
const finalBestEl = getEl<HTMLElement>('#final-best');
const finalLogsEl = getEl<HTMLElement>('#final-logs');
const finalRocksEl = getEl<HTMLElement>('#final-rocks');
const srAnnouncer = getEl<HTMLElement>('#sr-announcer');

const playBtn = getEl<HTMLButtonElement>('#play-btn');
const resumeBtn = getEl<HTMLButtonElement>('#resume-btn');
const restartFromPauseBtn = getEl<HTMLButtonElement>('#restart-from-pause-btn');
const retryBtn = getEl<HTMLButtonElement>('#retry-btn');

const state = createGameState(loadBestScore());
const sound = new SoundEffects();
sound.setMuted(loadMuted());

const reducedMotionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
let reducedMotion = reducedMotionQuery.matches;
reducedMotionQuery.addEventListener('change', (event) => {
  reducedMotion = event.matches;
  draw();
});

let stageSize = resizeCanvasToDisplaySize(canvas, ctx);
let lastPhase: GamePhase | null = null;
let lastScore = -1;
let lastBest = -1;

function announce(message: string): void {
  srAnnouncer.textContent = '';
  window.setTimeout(() => {
    srAnnouncer.textContent = message;
  }, 20);
}

function syncMuteUI(): void {
  const muted = sound.isMuted();
  soundOnIcon.toggleAttribute('hidden', muted);
  soundOffIcon.toggleAttribute('hidden', !muted);
  muteBtn.setAttribute('aria-label', muted ? 'Unmute sound' : 'Mute sound');
  const label = muteBtn.querySelector('.btn-label');
  if (label) {
    label.textContent = muted ? 'Muted' : 'Sound';
  }
}

function syncUI(force = false): void {
  if (force || state.score !== lastScore) {
    lastScore = state.score;
    scoreValueEl.textContent = String(state.score);
  }
  if (force || state.bestScore !== lastBest) {
    lastBest = state.bestScore;
    bestValueEl.textContent = String(state.bestScore);
  }
  if (force || state.phase !== lastPhase) {
    lastPhase = state.phase;

    startOverlay.hidden = state.phase !== 'title';
    pauseOverlay.hidden = state.phase !== 'paused';
    gameOverOverlay.hidden = state.phase !== 'gameover';

    const showPauseBtn = state.phase === 'playing' || state.phase === 'paused';
    pauseBtn.hidden = !showPauseBtn;
    pauseBtnLabel.textContent = state.phase === 'paused' ? 'Resume' : 'Pause';
    pauseBtn.setAttribute('aria-label', state.phase === 'paused' ? 'Resume game' : 'Pause game');

    if (state.phase === 'gameover') {
      const reason =
        state.hitKind === 'log'
          ? 'Bonked a floating log!'
          : state.hitKind === 'rock'
            ? 'Bumped a mossy river rock!'
            : 'Splash! You hit an obstacle.';
      gameOverReasonEl.textContent = reason;
      newBestNoteEl.hidden = !state.newBestAchieved;
      finalScoreEl.textContent = String(state.score);
      finalBestEl.textContent = String(state.bestScore);
      finalLogsEl.textContent = String(state.clearedLogs);
      finalRocksEl.textContent = String(state.clearedRocks);
      announce(
        `${reason} Score ${state.score}. Best ${state.bestScore}.${
          state.newBestAchieved ? ' New best score!' : ''
        }`,
      );
      window.setTimeout(() => {
        if (state.phase === 'gameover') {
          retryBtn.focus({ preventScroll: true });
        }
      }, 60);
    } else if (state.phase === 'paused') {
      announce('Game paused.');
    }
  }
}

function beginRun(): void {
  sound.unlock();
  startGame(state);
  if (document.activeElement instanceof HTMLElement) {
    document.activeElement.blur();
  }
  syncUI(true);
  announce('Game started. Jump over logs and rocks.');
}

function handleTogglePause(): void {
  if (togglePause(state)) {
    if (state.phase === 'playing' && document.activeElement instanceof HTMLElement) {
      document.activeElement.blur();
    }
    syncUI(true);
  }
}

function handleToggleMute(): void {
  const next = !sound.isMuted();
  sound.setMuted(next);
  saveMuted(next);
  if (!next) {
    sound.unlock();
  }
  syncMuteUI();
}

const draw = (): void => {
  renderGame(ctx, state, stageSize.width, stageSize.height, { reducedMotion });
};

const loop = new GameLoop({
  update: (dt) => {
    const cam = computeCamera(stageSize.width, stageSize.height);
    const prevBest = state.bestScore;
    const events = stepGame(state, dt, Math.random, cam.worldWidth);
    if (state.bestScore > prevBest) {
      saveBestScore(state.bestScore);
    }
    if (events.length > 0) {
      sound.handleEvents(events);
    }
    syncUI();
  },
  render: draw,
});

const resizeObserver = new ResizeObserver(() => {
  stageSize = resizeCanvasToDisplaySize(canvas, ctx);
  draw();
});
resizeObserver.observe(canvas);

// UI buttons
playBtn.addEventListener('click', beginRun);
retryBtn.addEventListener('click', beginRun);
resumeBtn.addEventListener('click', handleTogglePause);
restartFromPauseBtn.addEventListener('click', beginRun);
pauseBtn.addEventListener('click', handleTogglePause);
muteBtn.addEventListener('click', handleToggleMute);

// Pointer / touch controls on canvas
canvas.addEventListener('pointerdown', (event) => {
  sound.unlock();
  if (state.phase === 'playing') {
    event.preventDefault();
    requestJump(state);
  } else if (state.phase === 'gameover' && state.gameOverCooldown <= 0) {
    beginRun();
  }
});

window.addEventListener('pointerup', () => {
  releaseJump(state);
});

window.addEventListener('pointercancel', () => {
  releaseJump(state);
});

// Keyboard controls
window.addEventListener('keydown', (event) => {
  if (event.repeat) {
    return;
  }

  const code = event.code;
  const targetIsButton = event.target instanceof HTMLButtonElement;

  if (code === 'KeyM') {
    handleToggleMute();
    return;
  }

  if (code === 'KeyP' || code === 'Escape') {
    if (state.phase === 'playing' || state.phase === 'paused') {
      event.preventDefault();
      handleTogglePause();
    }
    return;
  }

  const isJumpKey = code === 'Space' || code === 'ArrowUp' || code === 'KeyW';
  if (!isJumpKey) {
    return;
  }

  if (state.phase === 'playing') {
    event.preventDefault();
    sound.unlock();
    requestJump(state);
    return;
  }

  if (targetIsButton) {
    return;
  }

  if (state.phase === 'title') {
    event.preventDefault();
    beginRun();
  } else if (state.phase === 'gameover' && state.gameOverCooldown <= 0) {
    event.preventDefault();
    beginRun();
  }
});

window.addEventListener('keyup', (event) => {
  const code = event.code;
  if (code === 'Space' || code === 'ArrowUp' || code === 'KeyW') {
    releaseJump(state);
  }
});

// Auto-pause when switching tabs mid-run
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'hidden' && state.phase === 'playing') {
    togglePause(state);
    syncUI(true);
  }
});

syncMuteUI();
syncUI(true);
draw();
loop.start();
