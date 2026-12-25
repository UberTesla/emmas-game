import './style.css';
import { SoundEffects } from './game/audio';
import {
  consumeQueuedPowerUps,
  createDefaultProfile,
  sanitizeProfile,
  type PlayerProfile,
} from './game/catalog';
import { GameLoop, resizeCanvasToDisplaySize } from './game/engine';
import { SwipeGestureTracker } from './game/gestures';
import { computeCamera, renderGame, type SwipeCue } from './game/renderer';
import {
  createGameState,
  releaseDive,
  releaseJump,
  requestDive,
  requestJump,
  startGame,
  stepGame,
  syncCosmeticsAndUpgrades,
  togglePause,
} from './game/simulation';
import type { GamePhase } from './game/types';
import { ShopUI } from './shop-ui';

const LEGACY_BEST_SCORE_KEY = 'emmas-game-best-score';
const PROFILE_KEY = 'emmas-game-profile-v1';
const MUTED_KEY = 'emmas-game-muted';

function loadLegacyBestScore(): number {
  try {
    const raw = window.localStorage.getItem(LEGACY_BEST_SCORE_KEY);
    if (!raw) return 0;
    const parsed = Number.parseInt(raw, 10);
    return Number.isFinite(parsed) && parsed > 0 ? parsed : 0;
  } catch {
    return 0;
  }
}

function loadProfile(): PlayerProfile {
  const legacyBest = loadLegacyBestScore();
  try {
    const raw = window.localStorage.getItem(PROFILE_KEY);
    if (!raw) {
      return createDefaultProfile(legacyBest);
    }
    return sanitizeProfile(JSON.parse(raw), legacyBest);
  } catch {
    return createDefaultProfile(legacyBest);
  }
}

function saveProfile(profile: PlayerProfile): void {
  try {
    window.localStorage.setItem(PROFILE_KEY, JSON.stringify(profile));
    window.localStorage.setItem(LEGACY_BEST_SCORE_KEY, String(Math.floor(profile.bestScore)));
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
const foodValueEl = getEl<HTMLElement>('#food-value');
const activePowerUpsEl = getEl<HTMLElement>('#active-powerups');
const hudShopBtn = getEl<HTMLButtonElement>('#hud-shop-btn');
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
const finalFoodEl = getEl<HTMLElement>('#final-food');
const finalBankEl = getEl<HTMLElement>('#final-bank');
const srAnnouncer = getEl<HTMLElement>('#sr-announcer');

const playBtn = getEl<HTMLButtonElement>('#play-btn');
const startShopBtn = getEl<HTMLButtonElement>('#start-shop-btn');
const resumeBtn = getEl<HTMLButtonElement>('#resume-btn');
const restartFromPauseBtn = getEl<HTMLButtonElement>('#restart-from-pause-btn');
const retryBtn = getEl<HTMLButtonElement>('#retry-btn');
const gameoverShopBtn = getEl<HTMLButtonElement>('#gameover-shop-btn');
const shopDialog = getEl<HTMLDialogElement>('#shop-dialog');

const profile = loadProfile();
const state = createGameState(profile);
const sound = new SoundEffects();
const gestureTracker = new SwipeGestureTracker();
sound.setMuted(loadMuted());

const shop = new ShopUI(shopDialog, {
  getProfile: () => profile,
  onProfileChanged: (purchased) => {
    saveProfile(profile);
    syncCosmeticsAndUpgrades(state, profile);
    if (purchased) {
      sound.unlock();
      sound.handleEvents(['purchase']);
    }
    syncUI(true);
    draw();
  },
});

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
let lastFood = -1;
let lastRunFood = 0;
let lastPowerUpSummary = '';
let swipeCue: SwipeCue | null = null;
let pointerDownDuringGameOver = false;

function spawnSwipeCue(clientX: number, clientY: number, action: 'jump' | 'dive'): void {
  const rect = canvas.getBoundingClientRect();
  swipeCue = {
    x: clientX - rect.left,
    y: clientY - rect.top,
    action,
    age: 0,
    duration: 0.32,
  };
}

function getGameOverReason(): string {
  if (state.hitClearance === 'dive') {
    return state.hitKind === 'log'
      ? 'Caught on a low tree bough — dive under it!'
      : 'Bumped a river rock arch — dive under it!';
  }
  return state.hitKind === 'log'
    ? 'Bonked a river log — jump over it!'
    : state.hitKind === 'rock'
      ? 'Bumped a river boulder — jump over it!'
      : 'Splash! You hit an obstacle.';
}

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

function syncActivePowerUpsUI(): void {
  if (state.phase !== 'playing' && state.phase !== 'paused') {
    activePowerUpsEl.hidden = true;
    lastPowerUpSummary = '';
    return;
  }

  const parts: Array<{ label: string; cls: string }> = [];
  if (state.activePowerUps.shieldCharges > 0) {
    parts.push({
      label:
        state.activePowerUps.shieldCharges > 1
          ? `Shield ×${state.activePowerUps.shieldCharges}`
          : 'Shield',
      cls: 'powerup-pill',
    });
  }
  if (state.activePowerUps.magnetTimer > 0) {
    parts.push({
      label: `Magnet ${Math.ceil(state.activePowerUps.magnetTimer)}s`,
      cls: 'powerup-pill is-magnet',
    });
  }
  if (state.activePowerUps.goldenFrenzyTimer > 0) {
    parts.push({
      label: `Golden ${Math.ceil(state.activePowerUps.goldenFrenzyTimer)}s`,
      cls: 'powerup-pill is-gold',
    });
  }

  const summary = parts.map((p) => p.label).join('|');
  if (summary === lastPowerUpSummary) {
    return;
  }
  lastPowerUpSummary = summary;
  activePowerUpsEl.hidden = parts.length === 0;
  activePowerUpsEl.innerHTML = parts
    .map((p) => `<span class="${p.cls}">${p.label}</span>`)
    .join('');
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
  if (force || profile.food !== lastFood) {
    lastFood = profile.food;
    foodValueEl.textContent = String(profile.food);
  }

  syncActivePowerUpsUI();

  if (force || state.phase !== lastPhase) {
    lastPhase = state.phase;
    if (state.phase !== 'playing') {
      gestureTracker.reset();
    }

    startOverlay.hidden = state.phase !== 'title';
    pauseOverlay.hidden = state.phase !== 'paused';
    gameOverOverlay.hidden = state.phase !== 'gameover';

    const showPauseBtn = state.phase === 'playing' || state.phase === 'paused';
    pauseBtn.hidden = !showPauseBtn;
    pauseBtnLabel.textContent = state.phase === 'paused' ? 'Resume' : 'Pause';
    pauseBtn.setAttribute('aria-label', state.phase === 'paused' ? 'Resume game' : 'Pause game');
    hudShopBtn.hidden = state.phase === 'playing';

    if (state.phase === 'gameover') {
      const reason = getGameOverReason();
      gameOverReasonEl.textContent = reason;
      newBestNoteEl.hidden = !state.newBestAchieved;
      finalScoreEl.textContent = String(state.score);
      finalBestEl.textContent = String(state.bestScore);
      finalFoodEl.textContent = `+${state.runFood}`;
      finalBankEl.textContent = String(profile.food);
      announce(
        `${reason} Score ${state.score}. Best ${state.bestScore}. Collected ${state.runFood} fish food.`,
      );
      window.setTimeout(() => {
        if (state.phase === 'gameover' && !shop.isOpen()) {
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
  if (shop.isOpen()) {
    shop.close();
  }
  gestureTracker.reset();
  pointerDownDuringGameOver = false;
  swipeCue = null;
  lastRunFood = 0;

  const startingPowerUps = consumeQueuedPowerUps(profile);
  saveProfile(profile);

  startGame(state, {
    bestScore: profile.bestScore,
    upgrades: profile.upgrades,
    equippedAccessory: profile.equippedAccessory,
    equippedSkin: profile.equippedSkin,
    startingPowerUps,
  });

  if (document.activeElement instanceof HTMLElement) {
    document.activeElement.blur();
  }
  syncUI(true);
  announce('Game started. Swipe up or tap to jump, swipe down to dive.');
}

function openShop(): void {
  sound.unlock();
  gestureTracker.reset();
  shop.open();
}

function handleTogglePause(): void {
  if (shop.isOpen()) {
    return;
  }
  if (togglePause(state)) {
    gestureTracker.reset();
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
  renderGame(ctx, state, stageSize.width, stageSize.height, { reducedMotion, swipeCue });
};

const loop = new GameLoop({
  update: (dt) => {
    if (swipeCue) {
      swipeCue.age += dt;
      if (swipeCue.age >= swipeCue.duration) {
        swipeCue = null;
      }
    }
    const cam = computeCamera(stageSize.width, stageSize.height);
    const prevBest = state.bestScore;
    const events = stepGame(state, dt, Math.random, cam.worldWidth);

    let profileDirty = false;
    if (state.runFood > lastRunFood) {
      const gained = state.runFood - lastRunFood;
      lastRunFood = state.runFood;
      profile.food += gained;
      profile.totalFoodEarned += gained;
      profileDirty = true;
    }
    if (state.bestScore > prevBest) {
      profile.bestScore = state.bestScore;
      profileDirty = true;
    }
    if (profileDirty) {
      saveProfile(profile);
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
hudShopBtn.addEventListener('click', openShop);
startShopBtn.addEventListener('click', openShop);
gameoverShopBtn.addEventListener('click', openShop);

// Continuous touch / drag swipe + tap-to-jump on canvas
canvas.addEventListener('pointerdown', (event) => {
  if (shop.isOpen()) {
    return;
  }
  sound.unlock();
  if (state.phase === 'playing') {
    event.preventDefault();
    pointerDownDuringGameOver = false;
    try {
      canvas.setPointerCapture(event.pointerId);
    } catch {
      // Ignore if pointer capture is unsupported for synthetic events.
    }
    gestureTracker.onPointerDown(event.pointerId, event.clientY, performance.now());
  } else if (state.phase === 'gameover' && state.gameOverCooldown <= 0) {
    pointerDownDuringGameOver = true;
  }
});

canvas.addEventListener('pointermove', (event) => {
  if (shop.isOpen() || state.phase !== 'playing') {
    return;
  }
  const action = gestureTracker.onPointerMove(event.pointerId, event.clientY, performance.now());
  if (action === 'jump') {
    requestJump(state);
    spawnSwipeCue(event.clientX, event.clientY, 'jump');
  } else if (action === 'dive') {
    requestDive(state);
    spawnSwipeCue(event.clientX, event.clientY, 'dive');
  }
});

canvas.addEventListener('pointerup', (event) => {
  if (shop.isOpen()) {
    pointerDownDuringGameOver = false;
    return;
  }
  if (state.phase === 'playing') {
    const action = gestureTracker.onPointerUp(event.pointerId, event.clientY, performance.now());
    if (action === 'jump') {
      requestJump(state);
      spawnSwipeCue(event.clientX, event.clientY, 'jump');
    } else {
      releaseJump(state);
      releaseDive(state);
    }
  } else if (state.phase === 'gameover' && pointerDownDuringGameOver && state.gameOverCooldown <= 0) {
    pointerDownDuringGameOver = false;
    beginRun();
  } else {
    pointerDownDuringGameOver = false;
    gestureTracker.reset();
    releaseJump(state);
    releaseDive(state);
  }
});

canvas.addEventListener('pointercancel', (event) => {
  pointerDownDuringGameOver = false;
  gestureTracker.onPointerCancel(event.pointerId);
  releaseJump(state);
  releaseDive(state);
});

// Keyboard controls (guarded while Shop dialog is open so native dialog keys behave cleanly)
window.addEventListener('keydown', (event) => {
  if (shop.isOpen() || event.repeat) {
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

  const isDiveKey = code === 'ArrowDown' || code === 'KeyS';
  if (isDiveKey) {
    if (state.phase === 'playing') {
      event.preventDefault();
      sound.unlock();
      requestDive(state);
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
  if (shop.isOpen()) {
    return;
  }
  const code = event.code;
  if (code === 'Space' || code === 'ArrowUp' || code === 'KeyW') {
    releaseJump(state);
  } else if (code === 'ArrowDown' || code === 'KeyS') {
    releaseDive(state);
  }
});

// Auto-pause when switching tabs mid-run
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'hidden' && state.phase === 'playing') {
    togglePause(state);
    gestureTracker.reset();
    syncUI(true);
  }
});

syncMuteUI();
syncUI(true);
draw();
loop.start();
