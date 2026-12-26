import { SoundEffects } from './game/audio';
import { BIOME_ORDER, type BiomeId } from './game/biomes';
import {
  ACCESSORY_LIST,
  consumeQueuedPowerUps,
  createDefaultProfile,
  sanitizeProfile,
  unlockAllInProfile,
  type AccessoryId,
  type PlayerProfile,
  type PowerUpKind,
} from './game/catalog';
import { GameLoop, resizeCanvasToDisplaySize } from './game/engine';
import { SwipeGestureTracker } from './game/gestures';
import { RetroMusicPlayer } from './game/music';
import { computeCamera, renderGame, type SwipeCue } from './game/renderer';
import {
  GAME_CONFIG,
  clearGameObstacles,
  createGameState,
  grantDebugPowerUp,
  releaseDive,
  releaseJump,
  requestDive,
  requestJump,
  reviveFish,
  setGameBiome,
  setGameLives,
  setGameScore,
  spawnDebugGoldenBurst,
  startGame,
  stepGame,
  syncCosmeticsAndUpgrades,
  togglePause,
} from './game/simulation';
import type { GamePhase, GameState } from './game/types';
import { ShopUI } from './shop-ui';

const LEGACY_BEST_SCORE_KEY = 'emmas-game-best-score';
const PROFILE_KEY = 'emmas-game-profile-v1';
const DEBUG_PROFILE_KEY = 'emmas-game-debug-profile-v1';
const MUTED_KEY = 'emmas-game-muted';
const MUSIC_MUTED_KEY = 'emmas-game-music-muted';

export interface GameAppOptions {
  debug?: boolean;
}

export interface GameAppHandle {
  readonly state: GameState;
  getProfile: () => PlayerProfile;
  setFood: (amount: number) => void;
  adjustFood: (delta: number) => void;
  unlockAll: () => void;
  resetDebugProfile: () => void;
  copyMainProfile: () => void;
  setLives: (lives: number) => void;
  setInvincible: (invincible: boolean) => void;
  selectBiome: (biome: BiomeId, smooth: boolean) => void;
  setBiomeLocked: (locked: boolean) => void;
  setScore: (score: number) => void;
  setSpeedOverride: (speed: number | null) => void;
  setShowHitboxes: (show: boolean) => void;
  triggerPowerUp: (kind: PowerUpKind) => void;
  spawnGoldenBurst: () => void;
  clearObstacles: () => void;
  revive: () => void;
  subscribe: (listener: () => void) => () => void;
}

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

function loadMainProfile(): PlayerProfile {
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

function loadDebugProfile(): PlayerProfile {
  try {
    const raw = window.localStorage.getItem(DEBUG_PROFILE_KEY);
    if (raw) {
      return sanitizeProfile(JSON.parse(raw), 0);
    }
  } catch {
    // Fall through to seeding from main profile.
  }
  const seeded = loadMainProfile();
  seeded.food = Math.max(seeded.food, 250);
  seeded.totalFoodEarned = Math.max(seeded.totalFoodEarned, seeded.food);
  return seeded;
}

function saveProfile(profile: PlayerProfile, debug: boolean): void {
  try {
    if (debug) {
      window.localStorage.setItem(DEBUG_PROFILE_KEY, JSON.stringify(profile));
      return;
    }
    window.localStorage.setItem(PROFILE_KEY, JSON.stringify(profile));
    window.localStorage.setItem(LEGACY_BEST_SCORE_KEY, String(Math.floor(profile.bestScore)));
  } catch {
    // Ignore storage quota or privacy-mode errors.
  }
}

function loadFlag(key: string): boolean {
  try {
    return window.localStorage.getItem(key) === 'true';
  } catch {
    return false;
  }
}

function saveFlag(key: string, value: boolean): void {
  try {
    window.localStorage.setItem(key, String(value));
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

function isEditableOrDebugTarget(target: EventTarget | null): boolean {
  if (!(target instanceof Element)) {
    return false;
  }
  if (
    target instanceof HTMLInputElement ||
    target instanceof HTMLTextAreaElement ||
    target instanceof HTMLSelectElement
  ) {
    return true;
  }
  return target.closest('#debug-panel') !== null;
}

export function startGameApp(options: GameAppOptions = {}): GameAppHandle {
  const isDebug = Boolean(options.debug);

  const canvas = getEl<HTMLCanvasElement>('#game-canvas');
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Could not initialize 2D canvas rendering context.');
  }

  const scoreValueEl = getEl<HTMLElement>('#score-value');
  const bestValueEl = getEl<HTMLElement>('#best-value');
  const foodValueEl = getEl<HTMLElement>('#food-value');
  const livesValueEl = document.querySelector<HTMLElement>('#lives-value');
  const activePowerUpsEl = getEl<HTMLElement>('#active-powerups');
  const hudShopBtn = getEl<HTMLButtonElement>('#hud-shop-btn');
  const pauseBtn = getEl<HTMLButtonElement>('#pause-btn');
  const pauseBtnLabel = getEl<HTMLElement>('#pause-btn .btn-label');
  const musicBtn = getEl<HTMLButtonElement>('#music-btn');
  const musicOnIcon = getEl<SVGElement>('.icon-music-on');
  const musicOffIcon = getEl<SVGElement>('.icon-music-off');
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

  let profile = isDebug ? loadDebugProfile() : loadMainProfile();
  if (isDebug) {
    saveProfile(profile, true);
  }

  // Dev-only preview flags (stripped completely from production builds)
  let devInitialBiome: BiomeId | undefined;
  if (import.meta.env.DEV) {
    const params = new URLSearchParams(window.location.search);
    const b = params.get('biome') as BiomeId | null;
    if (b && BIOME_ORDER.includes(b)) {
      devInitialBiome = b;
    }
    const h = params.get('hat') as AccessoryId | null;
    if (h && ACCESSORY_LIST.some((a) => a.id === h)) {
      if (!profile.unlockedAccessories.includes(h)) {
        profile.unlockedAccessories.push(h);
      }
      profile.equippedAccessory = h;
    }
  }

  const state = createGameState(profile);
  if (devInitialBiome) {
    state.biome = devInitialBiome;
    state.prevBiome = devInitialBiome;
    state.biomeTransition = 1;
  }

  const sound = new SoundEffects();
  const music = new RetroMusicPlayer();
  const gestureTracker = new SwipeGestureTracker();

  const initialSfxMuted = loadFlag(MUTED_KEY);
  const initialMusicMuted = loadFlag(MUSIC_MUTED_KEY);
  sound.setMuted(initialSfxMuted);
  music.setMuted(initialSfxMuted || initialMusicMuted);

  const listeners = new Set<() => void>();
  let lastDebugSnapshot = '';

  const shop = new ShopUI(shopDialog, {
    getProfile: () => profile,
    onProfileChanged: (purchased) => {
      saveProfile(profile, isDebug);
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
  let lastLives = -1;
  let lastRunFood = 0;
  let lastPowerUpSummary = '';
  let swipeCue: SwipeCue | null = null;
  let pointerDownDuringGameOver = false;
  let musicMutedPref = initialMusicMuted;

  function notifyDebugSubscribers(force = false): void {
    if (listeners.size === 0) {
      return;
    }
    const speedRounded = Math.round(state.riverSpeed);
    const snapshot = [
      state.phase,
      profile.food,
      state.score,
      state.lives,
      state.startingLives,
      state.debugInvincible ? 1 : 0,
      state.biome,
      state.biomeLocked ? 1 : 0,
      state.debugSpeedOverride ?? 'auto',
      speedRounded,
      state.debugShowHitboxes ? 1 : 0,
      state.activePowerUps.shieldCharges,
      Math.ceil(state.activePowerUps.magnetTimer),
      Math.ceil(state.activePowerUps.goldenFrenzyTimer),
    ].join('|');

    if (force || snapshot !== lastDebugSnapshot) {
      lastDebugSnapshot = snapshot;
      for (const listener of listeners) {
        listener();
      }
    }
  }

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
    if (state.hitKind === 'ice') {
      return 'Slipped on the river ice — jump from hole to hole!';
    }
    if (state.hitKind === 'log') {
      return 'Caught on a floating log — dive under it!';
    }
    if (state.hitKind === 'rock') {
      return 'Bumped a river rock — jump over it!';
    }
    return 'Splash! You hit an obstacle.';
  }

  function announce(message: string): void {
    srAnnouncer.textContent = '';
    window.setTimeout(() => {
      srAnnouncer.textContent = message;
    }, 20);
  }

  function syncAudioUI(): void {
    const sfxMuted = sound.isMuted();
    soundOnIcon.toggleAttribute('hidden', sfxMuted);
    soundOffIcon.toggleAttribute('hidden', !sfxMuted);
    muteBtn.setAttribute('aria-label', sfxMuted ? 'Unmute sound' : 'Mute sound');
    const soundLabel = muteBtn.querySelector('.btn-label');
    if (soundLabel) {
      soundLabel.textContent = sfxMuted ? 'Muted' : 'Sound';
    }

    const effectiveMusicMuted = sfxMuted || musicMutedPref;
    music.setMuted(effectiveMusicMuted);
    musicOnIcon.toggleAttribute('hidden', effectiveMusicMuted);
    musicOffIcon.toggleAttribute('hidden', !effectiveMusicMuted);
    musicBtn.setAttribute('aria-label', effectiveMusicMuted ? 'Unmute music' : 'Mute music');
    const musicLabel = musicBtn.querySelector('.btn-label');
    if (musicLabel) {
      musicLabel.textContent = effectiveMusicMuted ? 'Off' : 'Music';
    }
  }

  function syncActivePowerUpsUI(): void {
    const parts: Array<{ label: string; cls: string }> = [];

    if (state.debugInvincible) {
      parts.push({ label: 'Invincible', cls: 'powerup-pill is-invincible' });
    }

    if (state.phase === 'playing' || state.phase === 'paused') {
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
    if (livesValueEl) {
      const displayLives = state.phase === 'title' ? state.startingLives : state.lives;
      if (force || displayLives !== lastLives) {
        lastLives = displayLives;
        livesValueEl.textContent = String(displayLives);
      }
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
        music.setPaused(true);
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
        music.setPaused(true);
        announce('Game paused.');
      } else if (state.phase === 'playing') {
        music.setPaused(false);
      }
    }

    notifyDebugSubscribers(force);
  }

  function applyProfileMutation(): void {
    saveProfile(profile, isDebug);
    syncCosmeticsAndUpgrades(state, profile);
    shop.render();
    syncUI(true);
    draw();
  }

  function beginRun(): void {
    sound.unlock();
    music.unlock();
    if (shop.isOpen()) {
      shop.close();
    }
    gestureTracker.reset();
    pointerDownDuringGameOver = false;
    swipeCue = null;
    lastRunFood = 0;

    const startingPowerUps = consumeQueuedPowerUps(profile);
    saveProfile(profile, isDebug);

    const startBiome = isDebug ? state.biome : devInitialBiome;
    startGame(state, {
      bestScore: profile.bestScore,
      upgrades: profile.upgrades,
      equippedAccessory: profile.equippedAccessory,
      equippedSkin: profile.equippedSkin,
      startingPowerUps,
      initialBiome: startBiome,
      startingLives: state.startingLives,
      debugInvincible: state.debugInvincible,
      biomeLocked: state.biomeLocked,
      debugSpeedOverride: state.debugSpeedOverride,
      debugShowHitboxes: state.debugShowHitboxes,
    });

    music.setBiome(state.biome);
    const speedRatio =
      1 +
      ((state.riverSpeed - GAME_CONFIG.baseSpeed) /
        (GAME_CONFIG.maxSpeed - GAME_CONFIG.baseSpeed)) *
        0.12;
    music.setSpeedRatio(Math.max(0.85, speedRatio));
    music.start();

    if (document.activeElement instanceof HTMLElement) {
      document.activeElement.blur();
    }
    syncUI(true);
    announce('Game started. Jump over rocks, dive under logs, swipe up or down.');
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

  function handleToggleMusic(): void {
    musicMutedPref = !musicMutedPref;
    saveFlag(MUSIC_MUTED_KEY, musicMutedPref);
    if (!musicMutedPref && sound.isMuted()) {
      sound.setMuted(false);
      saveFlag(MUTED_KEY, false);
    }
    if (!musicMutedPref) {
      music.unlock();
      if (state.phase === 'playing') {
        music.start();
      }
    }
    syncAudioUI();
  }

  function handleToggleMute(): void {
    const next = !sound.isMuted();
    sound.setMuted(next);
    saveFlag(MUTED_KEY, next);
    if (!next) {
      sound.unlock();
      music.unlock();
    }
    syncAudioUI();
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

      music.setBiome(state.biome);
      const speedRatio =
        1 +
        ((state.riverSpeed - GAME_CONFIG.baseSpeed) /
          (GAME_CONFIG.maxSpeed - GAME_CONFIG.baseSpeed)) *
          0.12;
      music.setSpeedRatio(Math.max(0.85, speedRatio));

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
        saveProfile(profile, isDebug);
      }

      if (events.length > 0) {
        sound.handleEvents(events);
        if (events.includes('biome_change')) {
          announce(`Entering ${state.biomeBannerText}!`);
        }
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

  playBtn.addEventListener('click', beginRun);
  retryBtn.addEventListener('click', beginRun);
  resumeBtn.addEventListener('click', handleTogglePause);
  restartFromPauseBtn.addEventListener('click', beginRun);
  pauseBtn.addEventListener('click', handleTogglePause);
  musicBtn.addEventListener('click', handleToggleMusic);
  muteBtn.addEventListener('click', handleToggleMute);
  hudShopBtn.addEventListener('click', openShop);
  startShopBtn.addEventListener('click', openShop);
  gameoverShopBtn.addEventListener('click', openShop);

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

  window.addEventListener('keydown', (event) => {
    if (shop.isOpen() || event.repeat) {
      return;
    }

    const code = event.code;
    if (isEditableOrDebugTarget(event.target) && code !== 'Escape') {
      return;
    }

    const targetIsButton = event.target instanceof HTMLButtonElement;

    if (code === 'KeyM') {
      handleToggleMute();
      return;
    }
    if (code === 'KeyN') {
      handleToggleMusic();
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
    if (shop.isOpen() || isEditableOrDebugTarget(event.target)) {
      return;
    }
    const code = event.code;
    if (code === 'Space' || code === 'ArrowUp' || code === 'KeyW') {
      releaseJump(state);
    } else if (code === 'ArrowDown' || code === 'KeyS') {
      releaseDive(state);
    }
  });

  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden' && state.phase === 'playing') {
      togglePause(state);
      gestureTracker.reset();
      syncUI(true);
    }
  });

  syncAudioUI();
  syncUI(true);
  draw();
  loop.start();

  return {
    state,
    getProfile: () => profile,
    setFood: (amount) => {
      const clamped = Math.max(0, Math.min(999999, Math.floor(amount)));
      profile.food = clamped;
      profile.totalFoodEarned = Math.max(profile.totalFoodEarned, clamped);
      applyProfileMutation();
    },
    adjustFood: (delta) => {
      const next = Math.max(0, Math.min(999999, Math.floor(profile.food + delta)));
      profile.food = next;
      if (delta > 0) {
        profile.totalFoodEarned = Math.max(profile.totalFoodEarned, profile.totalFoodEarned + delta);
      }
      applyProfileMutation();
    },
    unlockAll: () => {
      unlockAllInProfile(profile);
      sound.unlock();
      sound.handleEvents(['purchase']);
      applyProfileMutation();
    },
    resetDebugProfile: () => {
      profile = createDefaultProfile(0);
      state.bestScore = 0;
      applyProfileMutation();
    },
    copyMainProfile: () => {
      profile = loadMainProfile();
      state.bestScore = profile.bestScore;
      applyProfileMutation();
    },
    setLives: (lives) => {
      setGameLives(state, lives);
      syncUI(true);
      draw();
    },
    setInvincible: (invincible) => {
      state.debugInvincible = invincible;
      syncUI(true);
      draw();
    },
    selectBiome: (biome, smooth) => {
      setGameBiome(state, biome, { smooth, clearObstacles: false });
      music.setBiome(state.biome);
      announce(`Biome set to ${state.biomeBannerText}.`);
      syncUI(true);
      draw();
    },
    setBiomeLocked: (locked) => {
      state.biomeLocked = locked;
      syncUI(true);
    },
    setScore: (score) => {
      setGameScore(state, score);
      if (state.bestScore > profile.bestScore) {
        profile.bestScore = state.bestScore;
        saveProfile(profile, isDebug);
      }
      syncUI(true);
      draw();
    },
    setSpeedOverride: (speed) => {
      if (speed === null) {
        state.debugSpeedOverride = null;
      } else {
        const clamped = Math.max(120, Math.min(GAME_CONFIG.maxSpeed, Math.round(speed)));
        state.debugSpeedOverride = clamped;
        state.riverSpeed = clamped;
      }
      syncUI(true);
    },
    setShowHitboxes: (show) => {
      state.debugShowHitboxes = show;
      syncUI(true);
      draw();
    },
    triggerPowerUp: (kind) => {
      grantDebugPowerUp(state, kind);
      sound.unlock();
      sound.handleEvents(['powerup_pickup']);
      syncUI(true);
      draw();
    },
    spawnGoldenBurst: () => {
      spawnDebugGoldenBurst(state);
      sound.unlock();
      sound.handleEvents(['collect_golden']);
      syncUI(true);
      draw();
    },
    clearObstacles: () => {
      clearGameObstacles(state);
      syncUI(true);
      draw();
    },
    revive: () => {
      if (reviveFish(state, Math.max(1, state.startingLives))) {
        music.setPaused(false);
        sound.unlock();
        sound.handleEvents(['powerup_pickup']);
        syncUI(true);
        draw();
      }
    },
    subscribe: (listener) => {
      listeners.add(listener);
      listener();
      return () => {
        listeners.delete(listener);
      };
    },
  };
}
