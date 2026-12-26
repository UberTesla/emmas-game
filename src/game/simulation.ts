import { BIOME_LABELS, BIOME_ORDER, getBiomeForScore, type BiomeId } from './biomes';
import {
  FOOD_DEFS,
  type AccessoryId,
  type FishSkinId,
  type FoodKind,
  type PlayerProfile,
  type PlayerUpgrades,
  type PowerUpKind,
} from './catalog';
import { clampDelta } from './engine';
import type {
  ActivePowerUps,
  FishState,
  FloatingLabel,
  FoodItem,
  GameEvent,
  GameState,
  Obstacle,
  ObstacleKind,
  Particle,
  PowerUpPickup,
  StartRunOptions,
} from './types';

export const RIVERBED_Y = 148;

export const GAME_CONFIG = {
  fishX: 135,
  swimY: 28,
  diveY: 98,
  targetJumpApexY: -126,
  fishHalfWidth: 26,
  fishHalfHeight: 13,
  gravity: 1220,
  jumpVelocity: -610,
  jumpCutMultiplier: 0.78,
  jumpBufferSeconds: 0.12,
  divePlungeVelocity: 440,
  minDiveDuration: 0.72,
  maxDiveDuration: 1.15,
  diveBufferSeconds: 0.18,
  baseSpeed: 240,
  maxSpeed: 720,
  speedPerSecond: 2.1,
  speedPerScore: 2.6,
  biomeTransitionSeconds: 3.8,
  biomeBannerSeconds: 3.2,
  gameOverCooldownSeconds: 0.4,
  hitShakeSeconds: 0.25,
  maxParticles: 110,
  initialSpawnDelay: 1.05,
  initialFoodDelay: 0.85,
  initialPowerUpDelay: 11.5,
  foodCollectRadius: 40,
  powerUpCollectRadius: 40,
  invincibleAfterShieldBreak: 1.35,
  magnetBoostDuration: 10,
  goldenFrenzyDuration: 8,
} as const;

const MAGNET_RADII = [0, 85, 125, 170] as const;
const SHIELD_RECHARGE_CLEARS = [0, 0, 18, 12] as const;

function createEmptyUpgrades(): PlayerUpgrades {
  return {
    magnet: 0,
    goldenLuck: 0,
    shieldStart: 0,
    finPower: 0,
  };
}

function createEmptyActivePowerUps(): ActivePowerUps {
  return {
    shieldCharges: 0,
    invincibleTimer: 0,
    magnetTimer: 0,
    goldenFrenzyTimer: 0,
    shieldRechargeProgress: 0,
  };
}

function createFishState(): FishState {
  return {
    x: GAME_CONFIG.fishX,
    y: GAME_CONFIG.swimY,
    vy: 0,
    inAir: false,
    diving: false,
    diveTimer: 0,
    diveHeld: false,
    diveHoldElapsed: 0,
    diveBufferTimer: 0,
    fastDropping: false,
    tailPhase: 0,
    pitch: 0,
    jumpBufferTimer: 0,
    jumpHeld: false,
    bonked: false,
    scaleSquash: 0,
  };
}

export function createGameState(bestScoreOrProfile: number | Partial<PlayerProfile> = 0): GameState {
  const isNumber = typeof bestScoreOrProfile === 'number';
  const bestScore = isNumber
    ? Math.max(0, Math.floor(bestScoreOrProfile))
    : Math.max(0, Math.floor(bestScoreOrProfile.bestScore ?? 0));
  const upgrades: PlayerUpgrades = isNumber
    ? createEmptyUpgrades()
    : { ...createEmptyUpgrades(), ...(bestScoreOrProfile.upgrades ?? {}) };
  const equippedAccessory: AccessoryId = isNumber
    ? 'none'
    : bestScoreOrProfile.equippedAccessory ?? 'none';
  const equippedSkin: FishSkinId = isNumber
    ? 'sunburst'
    : bestScoreOrProfile.equippedSkin ?? 'sunburst';

  return {
    phase: 'title',
    elapsed: 0,
    distance: 0,
    riverSpeed: GAME_CONFIG.baseSpeed,
    score: 0,
    bestScore,
    lives: 1,
    startingLives: 1,
    debugInvincible: false,
    biomeLocked: false,
    debugSpeedOverride: null,
    debugShowHitboxes: false,
    runFood: 0,
    goldenCollected: 0,
    clearedLogs: 0,
    clearedRocks: 0,
    streak: 0,
    gameOverCooldown: 0,
    hitShakeTimer: 0,
    hitKind: null,
    hitClearance: null,
    biome: 'forest',
    prevBiome: 'forest',
    biomeTransition: 1,
    biomeBannerTimer: 0,
    biomeBannerText: '',
    shownIceHint: false,
    nextObstacleId: 1,
    nextPickupId: 1,
    spawnTimer: GAME_CONFIG.initialSpawnDelay,
    foodSpawnTimer: GAME_CONFIG.initialFoodDelay,
    powerUpSpawnTimer: GAME_CONFIG.initialPowerUpDelay,
    lastObstacleKind: null,
    lastObstacleWidth: 0,
    sameKindRun: 0,
    spawnedCount: 0,
    newBestAchieved: false,
    equippedAccessory,
    equippedSkin,
    upgrades,
    activePowerUps: createEmptyActivePowerUps(),
    fish: createFishState(),
    obstacles: [],
    foodItems: [],
    powerUpPickups: [],
    particles: [],
    labels: [],
  };
}

export function syncCosmeticsAndUpgrades(state: GameState, profile: PlayerProfile): void {
  state.bestScore = Math.max(state.bestScore, profile.bestScore);
  state.equippedAccessory = profile.equippedAccessory;
  state.equippedSkin = profile.equippedSkin;
  state.upgrades = { ...profile.upgrades };
}

export function startGame(state: GameState, options?: StartRunOptions): void {
  if (options?.bestScore !== undefined) {
    state.bestScore = Math.max(0, Math.floor(options.bestScore));
  }
  if (options?.upgrades) {
    state.upgrades = { ...options.upgrades };
  }
  if (options?.equippedAccessory) {
    state.equippedAccessory = options.equippedAccessory;
  }
  if (options?.equippedSkin) {
    state.equippedSkin = options.equippedSkin;
  }
  if (options?.debugInvincible !== undefined) {
    state.debugInvincible = options.debugInvincible;
  }
  if (options?.biomeLocked !== undefined) {
    state.biomeLocked = options.biomeLocked;
  }
  if (options?.debugSpeedOverride !== undefined) {
    state.debugSpeedOverride = options.debugSpeedOverride;
  }
  if (options?.debugShowHitboxes !== undefined) {
    state.debugShowHitboxes = options.debugShowHitboxes;
  }

  const startingLives = Math.max(
    1,
    Math.min(99, Math.floor(options?.startingLives ?? state.startingLives ?? 1)),
  );
  state.startingLives = startingLives;
  state.lives = startingLives;

  const initialScore = Math.max(0, Math.floor(options?.initialScore ?? 0));
  const initialBiome: BiomeId = options?.initialBiome ?? getBiomeForScore(initialScore);

  state.phase = 'playing';
  state.elapsed = 0;
  state.distance = 0;
  state.riverSpeed =
    state.debugSpeedOverride !== null
      ? Math.max(120, Math.min(GAME_CONFIG.maxSpeed, state.debugSpeedOverride))
      : Math.min(GAME_CONFIG.maxSpeed, GAME_CONFIG.baseSpeed + initialScore * GAME_CONFIG.speedPerScore);
  state.score = initialScore;
  state.runFood = 0;
  state.goldenCollected = 0;
  state.clearedLogs = 0;
  state.clearedRocks = 0;
  state.streak = 0;
  state.gameOverCooldown = 0;
  state.hitShakeTimer = 0;
  state.hitKind = null;
  state.hitClearance = null;
  state.biome = initialBiome;
  state.prevBiome = initialBiome;
  state.biomeTransition = 1;
  state.biomeBannerTimer = initialBiome !== 'forest' ? GAME_CONFIG.biomeBannerSeconds : 0;
  state.biomeBannerText = BIOME_LABELS[initialBiome];
  state.shownIceHint = false;
  state.nextObstacleId = 1;
  state.nextPickupId = 1;
  state.spawnTimer = GAME_CONFIG.initialSpawnDelay;
  state.foodSpawnTimer = GAME_CONFIG.initialFoodDelay;
  state.powerUpSpawnTimer = GAME_CONFIG.initialPowerUpDelay;
  state.lastObstacleKind = null;
  state.lastObstacleWidth = 0;
  state.sameKindRun = 0;
  state.spawnedCount = 0;
  state.newBestAchieved = false;
  state.fish = createFishState();
  state.obstacles = [];
  state.foodItems = [];
  state.powerUpPickups = [];
  state.particles = [];
  state.labels = [];

  const active = createEmptyActivePowerUps();
  const startBoosts = options?.startingPowerUps;
  if (state.upgrades.shieldStart >= 1) {
    active.shieldCharges = 1;
  }
  if (startBoosts?.shield) {
    active.shieldCharges = Math.min(2, active.shieldCharges + 1);
  }
  if (startBoosts?.magnet_boost) {
    active.magnetTimer = GAME_CONFIG.magnetBoostDuration;
  }
  if (startBoosts?.golden_frenzy) {
    active.goldenFrenzyTimer = GAME_CONFIG.goldenFrenzyDuration;
  }
  state.activePowerUps = active;
}

export function togglePause(state: GameState): boolean {
  if (state.phase === 'playing') {
    state.phase = 'paused';
    state.fish.jumpHeld = false;
    state.fish.diveHeld = false;
    return true;
  }
  if (state.phase === 'paused') {
    state.phase = 'playing';
    return true;
  }
  return false;
}

export function requestJump(state: GameState): void {
  if (state.phase !== 'playing') {
    return;
  }
  state.fish.fastDropping = false;
  state.fish.diveHeld = false;
  state.fish.diveBufferTimer = 0;
  state.fish.jumpHeld = true;
  state.fish.jumpBufferTimer = GAME_CONFIG.jumpBufferSeconds;
}

export function releaseJump(state: GameState): void {
  state.fish.jumpHeld = false;
  if (state.phase === 'playing' && state.fish.inAir && state.fish.vy < -120) {
    state.fish.vy *= GAME_CONFIG.jumpCutMultiplier;
  }
}

export function requestDive(state: GameState): void {
  if (state.phase !== 'playing') {
    return;
  }
  const fish = state.fish;
  fish.jumpHeld = false;
  fish.jumpBufferTimer = 0;
  fish.diveHeld = true;
  fish.diveBufferTimer = GAME_CONFIG.diveBufferSeconds;

  if (fish.inAir) {
    fish.fastDropping = true;
    fish.vy = Math.max(fish.vy + 280, GAME_CONFIG.divePlungeVelocity);
  } else if (fish.diving) {
    fish.diveTimer = Math.max(fish.diveTimer, GAME_CONFIG.minDiveDuration * 0.75);
    fish.diveHoldElapsed = 0;
  }
}

export function releaseDive(state: GameState): void {
  state.fish.diveHeld = false;
}

/**
 * Natural river obstacle factory:
 * - rocks sit solidly on the riverbed -> ALWAYS jump over
 * - floating logs drift on the surface -> ALWAYS dive under
 * - ice sheets float across frozen rapids -> ALWAYS jump hole-to-hole
 */
export function createObstacle(
  id: number,
  kind: ObstacleKind,
  spawnX: number,
  variant: 0 | 1,
  showHint = false,
  riverSpeed: number = GAME_CONFIG.baseSpeed,
): Obstacle {
  if (kind === 'rock') {
    return {
      id,
      kind: 'rock',
      clearance: 'jump',
      showHint,
      x: spawnX,
      width: variant === 0 ? 56 : 70,
      heightAboveWater: variant === 0 ? 42 : 52,
      depthBelowWater: RIVERBED_Y + 12,
      bobPhase: 0,
      variant,
      cleared: false,
    };
  }

  if (kind === 'log') {
    return {
      id,
      kind: 'log',
      clearance: 'dive',
      showHint,
      x: spawnX,
      width: variant === 0 ? 96 : 124,
      heightAboveWater: 145,
      depthBelowWater: 34,
      bobPhase: (id * 1.37) % (Math.PI * 2),
      variant,
      cleared: false,
    };
  }

  // Ice sheet in Frozen River biome — scaled to remain jumpable from hole to hole
  const iceWidth = Math.round(
    Math.min(235, Math.max(115, riverSpeed * (variant === 0 ? 0.34 : 0.44))),
  );
  return {
    id,
    kind: 'ice',
    clearance: 'jump',
    showHint,
    x: spawnX,
    width: iceWidth,
    heightAboveWater: 18,
    depthBelowWater: RIVERBED_Y + 12,
    bobPhase: (id * 0.9) % (Math.PI * 2),
    variant,
    cleared: false,
  };
}

export function createFoodItem(
  id: number,
  kind: FoodKind,
  x: number,
  y: number,
): FoodItem {
  return {
    id,
    kind,
    x,
    y,
    baseY: y,
    value: FOOD_DEFS[kind].value,
    bobPhase: (id * 1.7) % (Math.PI * 2),
    collected: false,
  };
}

export function createPowerUpPickup(
  id: number,
  kind: PowerUpKind,
  x: number,
  y: number,
): PowerUpPickup {
  return {
    id,
    kind,
    x,
    y,
    baseY: y,
    bobPhase: (id * 2.1) % (Math.PI * 2),
    collected: false,
  };
}

export interface HitboxRect {
  left: number;
  right: number;
  top: number;
  bottom: number;
}

export function getFishHitbox(fish: FishState): HitboxRect {
  const fishInsetX = GAME_CONFIG.fishHalfWidth * 0.8;
  const fishInsetY = GAME_CONFIG.fishHalfHeight * 0.78;
  return {
    left: fish.x - fishInsetX,
    right: fish.x + fishInsetX,
    top: fish.y - fishInsetY,
    bottom: fish.y + fishInsetY,
  };
}

export function getObstacleHitbox(obstacle: Obstacle): HitboxRect {
  const obsSideInset = obstacle.kind === 'rock' ? 9 : obstacle.kind === 'ice' ? 8 : 6;
  const obsTopInset = obstacle.kind === 'rock' ? 6 : obstacle.kind === 'ice' ? 3 : 4;
  return {
    left: obstacle.x - obstacle.width / 2 + obsSideInset,
    right: obstacle.x + obstacle.width / 2 - obsSideInset,
    top: -obstacle.heightAboveWater + obsTopInset,
    bottom: obstacle.depthBelowWater,
  };
}

export function checkObstacleCollision(fish: FishState, obstacle: Obstacle): boolean {
  const fishBox = getFishHitbox(fish);
  const obsBox = getObstacleHitbox(obstacle);

  return (
    fishBox.right > obsBox.left &&
    fishBox.left < obsBox.right &&
    fishBox.bottom > obsBox.top &&
    fishBox.top < obsBox.bottom
  );
}

export function setGameBiome(
  state: GameState,
  biome: BiomeId,
  options?: { smooth?: boolean; clearObstacles?: boolean },
): boolean {
  const changed = state.biome !== biome;
  const smooth = options?.smooth ?? true;

  if (changed) {
    if (smooth) {
      state.prevBiome = state.biome;
      state.biome = biome;
      state.biomeTransition = 0;
    } else {
      state.prevBiome = biome;
      state.biome = biome;
      state.biomeTransition = 1;
    }
    state.biomeBannerTimer = GAME_CONFIG.biomeBannerSeconds;
    state.biomeBannerText = BIOME_LABELS[biome];
    if (biome === 'ice') {
      state.shownIceHint = false;
    }
  } else if (!smooth) {
    state.prevBiome = biome;
    state.biomeTransition = 1;
  }

  if (options?.clearObstacles) {
    state.obstacles = [];
    state.spawnTimer = 0.75;
  }
  return changed;
}

export function setGameLives(state: GameState, lives: number): void {
  const clamped = Math.max(1, Math.min(99, Math.floor(lives)));
  state.startingLives = clamped;
  if (state.phase !== 'gameover') {
    state.lives = clamped;
  }
}

export function setGameScore(state: GameState, score: number): void {
  const clamped = Math.max(0, Math.min(999999, Math.floor(score)));
  state.score = clamped;
  state.bestScore = Math.max(state.bestScore, clamped);
}

export function grantDebugPowerUp(
  state: GameState,
  kind: PowerUpKind,
  randomFn: () => number = Math.random,
): void {
  const x = state.fish.x;
  const y = state.fish.y;
  if (kind === 'shield') {
    state.activePowerUps.shieldCharges = Math.min(9, state.activePowerUps.shieldCharges + 1);
    pushLabel(state, x, y - 20, 'SHIELD!', true, 'powerup');
  } else if (kind === 'magnet_boost') {
    state.activePowerUps.magnetTimer = Math.max(
      state.activePowerUps.magnetTimer,
      GAME_CONFIG.magnetBoostDuration,
    );
    pushLabel(state, x, y - 20, 'MAGNET!', true, 'powerup');
  } else {
    state.activePowerUps.goldenFrenzyTimer = Math.max(
      state.activePowerUps.goldenFrenzyTimer,
      GAME_CONFIG.goldenFrenzyDuration,
    );
    pushLabel(state, x, y - 20, 'GOLDEN!', true, 'gold');
  }
  spawnSparkles(state, x, y, randomFn, kind === 'golden_frenzy', 10);
}

export function spawnDebugGoldenBurst(
  state: GameState,
  randomFn: () => number = Math.random,
): void {
  const startX = state.fish.x + 150;
  for (let i = 0; i < 5; i += 1) {
    const fx = startX + i * 38;
    const arch = Math.sin((i / 4) * Math.PI) * -42;
    let fy = GAME_CONFIG.swimY - 8 + arch;
    for (const obs of state.obstacles) {
      if (Math.abs(fx - obs.x) < obs.width / 2 + 44) {
        fy = obs.clearance === 'jump' ? -obs.heightAboveWater - 48 : GAME_CONFIG.diveY + 8;
      }
    }
    state.foodItems.push(createFoodItem(state.nextPickupId, 'golden', fx, fy));
    state.nextPickupId += 1;
  }
  spawnSparkles(state, startX + 76, GAME_CONFIG.swimY - 26, randomFn, true, 8);
}

export function clearGameObstacles(state: GameState): void {
  state.obstacles = [];
  state.spawnTimer = 0.8;
}

export function reviveFish(
  state: GameState,
  lives = 1,
  randomFn: () => number = Math.random,
): boolean {
  if (state.phase !== 'gameover') {
    return false;
  }
  const clampedLives = Math.max(1, Math.min(99, Math.floor(lives)));
  state.phase = 'playing';
  state.lives = clampedLives;
  state.fish.bonked = false;
  state.fish.inAir = false;
  state.fish.diving = false;
  state.fish.fastDropping = false;
  state.fish.y = GAME_CONFIG.swimY;
  state.fish.vy = 0;
  state.activePowerUps.invincibleTimer = 1.6;
  state.obstacles = state.obstacles.filter((obs) => Math.abs(obs.x - state.fish.x) > 180);
  spawnBubbles(state, state.fish.x, Math.max(10, state.fish.y), 12, randomFn);
  pushLabel(state, state.fish.x + 8, state.fish.y - 26, 'REVIVED!', true, 'powerup');
  return true;
}

export function isFoodPositionSafe(x: number, y: number, obstacles: Obstacle[]): boolean {
  const padX = 34;
  const padY = 26;
  for (const obs of obstacles) {
    const left = obs.x - obs.width / 2 - padX;
    const right = obs.x + obs.width / 2 + padX;
    const top = -obs.heightAboveWater - padY;
    const bottom = obs.depthBelowWater + padY;
    if (x > left && x < right && y > top && y < bottom) {
      return false;
    }
  }
  return true;
}

function pushParticle(state: GameState, particle: Particle): void {
  state.particles.push(particle);
  if (state.particles.length > GAME_CONFIG.maxParticles) {
    state.particles.splice(0, state.particles.length - GAME_CONFIG.maxParticles);
  }
}

function spawnSplash(
  state: GameState,
  x: number,
  y: number,
  count: number,
  power: number,
  randomFn: () => number,
): void {
  for (let i = 0; i < count; i += 1) {
    const spread = (randomFn() - 0.52) * 190 * power;
    const upward = -(110 + randomFn() * 210) * power;
    pushParticle(state, {
      x: x + (randomFn() - 0.5) * 18,
      y,
      vx: spread - state.riverSpeed * 0.16,
      vy: upward,
      radius: 2.5 + randomFn() * 3.8,
      age: 0,
      duration: 0.42 + randomFn() * 0.28,
      kind: 'splash',
    });
  }
}

function spawnBubbles(
  state: GameState,
  x: number,
  y: number,
  count: number,
  randomFn: () => number,
): void {
  for (let i = 0; i < count; i += 1) {
    pushParticle(state, {
      x: x + (randomFn() - 0.5) * 18,
      y: y + randomFn() * 14,
      vx: -45 - randomFn() * 75,
      vy: -(24 + randomFn() * 44),
      radius: 2 + randomFn() * 3.2,
      age: 0,
      duration: 0.65 + randomFn() * 0.55,
      kind: 'bubble',
    });
  }
}

function spawnSparkles(
  state: GameState,
  x: number,
  y: number,
  randomFn: () => number,
  gold = false,
  count = 8,
): void {
  for (let i = 0; i < count; i += 1) {
    const angle = (Math.PI * 2 * i) / count + randomFn() * 0.35;
    const speed = (gold ? 75 : 55) + randomFn() * 65;
    pushParticle(state, {
      x,
      y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed - 20,
      radius: (gold ? 4.2 : 3) + randomFn() * 2.5,
      age: 0,
      duration: 0.55 + randomFn() * 0.25,
      kind: gold ? 'gold_sparkle' : 'sparkle',
    });
  }
}

function pushLabel(
  state: GameState,
  x: number,
  y: number,
  text: string,
  milestone: boolean,
  tone: 'default' | 'gold' | 'powerup' = 'default',
): void {
  const label: FloatingLabel = {
    x,
    y,
    text,
    age: 0,
    duration: milestone ? 1.15 : 0.82,
    milestone,
    tone,
  };
  state.labels.push(label);
  if (state.labels.length > 12) {
    state.labels.shift();
  }
}

function advanceParticlesAndLabels(state: GameState, dt: number): void {
  for (let i = state.particles.length - 1; i >= 0; i -= 1) {
    const p = state.particles[i];
    p.age += dt;
    if (p.age >= p.duration) {
      state.particles.splice(i, 1);
      continue;
    }

    if (p.kind === 'splash') {
      p.vy += 680 * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
    } else if (p.kind === 'bubble') {
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      if (p.y < 1) {
        state.particles.splice(i, 1);
      }
    } else if (p.kind === 'foam') {
      p.x -= state.riverSpeed * 0.8 * dt;
      p.y += Math.sin(state.elapsed * 8 + i) * 6 * dt;
    } else {
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += 120 * dt;
    }
  }

  for (let i = state.labels.length - 1; i >= 0; i -= 1) {
    const label = state.labels[i];
    label.age += dt;
    label.y -= (label.milestone ? 48 : 36) * dt;
    if (label.age >= label.duration) {
      state.labels.splice(i, 1);
    }
  }
}

function pickNextObstacleKind(
  state: GameState,
  randomFn: () => number,
): { kind: ObstacleKind; showHint: boolean } {
  if (state.biome === 'ice') {
    const showHint = !state.shownIceHint;
    if (showHint) {
      state.shownIceHint = true;
    }
    return { kind: 'ice', showHint };
  }

  // Natural onboarding: Rock (jump over) first, Floating Log (dive under) second
  if (state.spawnedCount === 0) {
    return { kind: 'rock', showHint: true };
  }
  if (state.spawnedCount === 1) {
    return { kind: 'log', showHint: true };
  }

  if (state.lastObstacleKind === 'rock' && state.sameKindRun >= 2) {
    return { kind: 'log', showHint: false };
  }
  if (state.lastObstacleKind === 'log' && state.sameKindRun >= 2) {
    return { kind: 'rock', showHint: false };
  }
  return { kind: randomFn() < 0.5 ? 'rock' : 'log', showHint: false };
}

function pickFoodKind(state: GameState, randomFn: () => number): FoodKind {
  if (state.activePowerUps.goldenFrenzyTimer > 0) {
    return 'golden';
  }
  const luckBonus = state.upgrades.goldenLuck * 0.04;
  const goldenChance = Math.min(0.35, FOOD_DEFS.golden.weight + luckBonus);
  const roll = randomFn();
  if (roll < goldenChance) {
    return 'golden';
  }
  const rem = (roll - goldenChance) / Math.max(0.01, 1 - goldenChance);
  if (rem < 0.58) {
    return 'flake';
  }
  if (rem < 0.87) {
    return 'pellet';
  }
  return 'kelp';
}

function pickPowerUpKind(randomFn: () => number): PowerUpKind {
  const roll = randomFn();
  if (roll < 0.38) return 'shield';
  if (roll < 0.72) return 'magnet_boost';
  return 'golden_frenzy';
}

function spawnGuidedFoodForObstacle(
  state: GameState,
  obs: Obstacle,
  randomFn: () => number,
): void {
  const count = 3;
  for (let i = 0; i < count; i += 1) {
    const offset = (i - 1) * 38;
    const fx = obs.x + offset;
    let fy: number;

    if (obs.clearance === 'jump') {
      const arch = i === 1 ? -14 : 6;
      fy = -obs.heightAboveWater - 46 + arch;
    } else {
      fy = GAME_CONFIG.diveY + 8;
    }

    const kind =
      i === 1 && (randomFn() < 0.16 + state.upgrades.goldenLuck * 0.04 || state.activePowerUps.goldenFrenzyTimer > 0)
        ? 'golden'
        : pickFoodKind(state, randomFn);

    state.foodItems.push(createFoodItem(state.nextPickupId, kind, fx, fy));
    state.nextPickupId += 1;
  }
}

function nudgeFoodClearOfObstacle(food: FoodItem, obs: Obstacle): void {
  const padX = 52;
  const padY = 26;
  const left = obs.x - obs.width / 2 - padX;
  const right = obs.x + obs.width / 2 + padX;
  const top = -obs.heightAboveWater - padY;
  const bottom = obs.depthBelowWater + padY;

  if (food.x > left && food.x < right && food.baseY > top && food.baseY < bottom) {
    food.baseY = obs.clearance === 'jump' ? -obs.heightAboveWater - 48 : GAME_CONFIG.diveY + 8;
    food.y = food.baseY;
  }
}

function spawnFoodTrail(
  state: GameState,
  spawnEdgeX: number,
  randomFn: () => number,
  forcedGolden = false,
): void {
  const baseX = Math.max(spawnEdgeX, 640) + 70;
  const count = forcedGolden ? 1 : 2 + Math.floor(randomFn() * 2);

  for (let i = 0; i < count; i += 1) {
    const fx = baseX + i * 38;
    let fy = GAME_CONFIG.swimY - 2;

    for (const obs of state.obstacles) {
      if (Math.abs(fx - obs.x) < obs.width / 2 + 52) {
        fy =
          obs.clearance === 'jump'
            ? -obs.heightAboveWater - 48
            : GAME_CONFIG.diveY + 8;
      }
    }

    if (!isFoodPositionSafe(fx, fy, state.obstacles)) {
      continue;
    }

    const kind = forcedGolden ? 'golden' : pickFoodKind(state, randomFn);
    state.foodItems.push(createFoodItem(state.nextPickupId, kind, fx, fy));
    state.nextPickupId += 1;
  }
}

function computeSpawnDelay(
  obstacle: Obstacle,
  riverSpeed: number,
  randomFn: () => number,
): number {
  if (obstacle.kind === 'ice') {
    // Open water hole between consecutive ice sheets
    const holeTime = 0.68 + randomFn() * 0.34;
    return holeTime + obstacle.width / riverSpeed;
  }
  const gapTime = Math.max(0.76, 1.1 - (riverSpeed - GAME_CONFIG.baseSpeed) * 0.00065);
  const extraTime = randomFn() * 0.45;
  return gapTime + extraTime + obstacle.width / riverSpeed;
}

function lerp(current: number, target: number, factor: number): number {
  return current + (target - current) * Math.min(1, Math.max(0, factor));
}

function enterDive(
  state: GameState,
  randomFn: () => number,
  events: GameEvent[],
): void {
  const fish = state.fish;
  fish.diving = true;
  fish.fastDropping = false;
  fish.diveTimer = GAME_CONFIG.minDiveDuration;
  fish.diveHoldElapsed = 0;
  fish.diveBufferTimer = 0;
  fish.vy = GAME_CONFIG.divePlungeVelocity;
  fish.scaleSquash = 0.2;
  events.push('dive');
  spawnBubbles(state, fish.x + 6, fish.y + 4, 6, randomFn);
}

function applyPowerUpPickup(
  state: GameState,
  kind: PowerUpKind,
  x: number,
  y: number,
  randomFn: () => number,
): void {
  if (kind === 'shield') {
    state.activePowerUps.shieldCharges = Math.min(2, state.activePowerUps.shieldCharges + 1);
    pushLabel(state, x, y - 16, 'SHIELD!', true, 'powerup');
  } else if (kind === 'magnet_boost') {
    state.activePowerUps.magnetTimer = Math.max(
      state.activePowerUps.magnetTimer,
      GAME_CONFIG.magnetBoostDuration,
    );
    pushLabel(state, x, y - 16, 'MAGNET!', true, 'powerup');
  } else {
    state.activePowerUps.goldenFrenzyTimer = Math.max(
      state.activePowerUps.goldenFrenzyTimer,
      GAME_CONFIG.goldenFrenzyDuration,
    );
    pushLabel(state, x, y - 16, 'GOLDEN!', true, 'gold');
  }
  spawnSparkles(state, x, y, randomFn, kind === 'golden_frenzy', 10);
}

export function stepGame(
  state: GameState,
  rawDt: number,
  randomFn: () => number = Math.random,
  spawnEdgeX = 760,
): GameEvent[] {
  const events: GameEvent[] = [];
  const dt = clampDelta(rawDt);
  if (dt === 0) {
    return events;
  }

  if (state.phase === 'paused') {
    return events;
  }

  if (state.phase === 'title') {
    state.elapsed += dt;
    state.distance += GAME_CONFIG.baseSpeed * 0.6 * dt;
    if (state.biomeTransition < 1) {
      state.biomeTransition = Math.min(
        1,
        state.biomeTransition + dt / GAME_CONFIG.biomeTransitionSeconds,
      );
    }
    state.biomeBannerTimer = Math.max(0, state.biomeBannerTimer - dt);
    state.fish.tailPhase += dt * 9;
    state.fish.y = GAME_CONFIG.swimY + Math.sin(state.elapsed * 2.8) * 3.5;
    state.fish.pitch = Math.cos(state.elapsed * 2.8) * 0.05;
    if (randomFn() < dt * 2.8) {
      spawnBubbles(state, state.fish.x - 24, state.fish.y + 4, 1, randomFn);
    }
    advanceParticlesAndLabels(state, dt);
    return events;
  }

  if (state.phase === 'gameover') {
    state.elapsed += dt;
    state.gameOverCooldown = Math.max(0, state.gameOverCooldown - dt);
    state.hitShakeTimer = Math.max(0, state.hitShakeTimer - dt);
    state.fish.tailPhase += dt * 2.2;
    state.fish.y = lerp(
      state.fish.y,
      GAME_CONFIG.swimY - 8 + Math.sin(state.elapsed * 4.5) * 4,
      dt * 6,
    );
    state.fish.pitch = lerp(state.fish.pitch, -0.22 + Math.sin(state.elapsed * 5) * 0.08, dt * 5);
    state.fish.scaleSquash = lerp(state.fish.scaleSquash, 0, dt * 8);
    advanceParticlesAndLabels(state, dt);
    return events;
  }

  // Playing phase: escalating speed curve so runs grow exciting and don't last forever
  state.elapsed += dt;
  const naturalSpeed = Math.min(
    GAME_CONFIG.maxSpeed,
    GAME_CONFIG.baseSpeed +
      state.elapsed * GAME_CONFIG.speedPerSecond +
      state.score * GAME_CONFIG.speedPerScore,
  );
  state.riverSpeed =
    state.debugSpeedOverride !== null
      ? Math.max(120, Math.min(GAME_CONFIG.maxSpeed, state.debugSpeedOverride))
      : naturalSpeed;
  state.distance += state.riverSpeed * dt;
  state.hitShakeTimer = Math.max(0, state.hitShakeTimer - dt);

  // Smooth biome transition & banner countdown
  if (state.biomeTransition < 1) {
    state.biomeTransition = Math.min(
      1,
      state.biomeTransition + dt / GAME_CONFIG.biomeTransitionSeconds,
    );
  }
  state.biomeBannerTimer = Math.max(0, state.biomeBannerTimer - dt);

  const active = state.activePowerUps;
  active.invincibleTimer = Math.max(0, active.invincibleTimer - dt);
  active.magnetTimer = Math.max(0, active.magnetTimer - dt);
  active.goldenFrenzyTimer = Math.max(0, active.goldenFrenzyTimer - dt);

  const fish = state.fish;
  const agilityBoost = 1 + state.upgrades.finPower * 0.04;
  const speedBonus = (state.riverSpeed - GAME_CONFIG.baseSpeed) * 0.02;
  fish.tailPhase += dt * (fish.inAir ? 15 : fish.diving ? 21 : 12 + speedBonus) * agilityBoost;
  fish.scaleSquash = lerp(fish.scaleSquash, 0, dt * 10);

  if (fish.jumpBufferTimer > 0) {
    fish.jumpBufferTimer = Math.max(0, fish.jumpBufferTimer - dt);
  }
  if (fish.diveBufferTimer > 0) {
    fish.diveBufferTimer = Math.max(0, fish.diveBufferTimer - dt);
  }

  if (!fish.inAir && fish.jumpBufferTimer > 0) {
    const fromDeepWater = fish.y > GAME_CONFIG.swimY + 12;
    fish.diving = false;
    fish.diveTimer = 0;
    fish.diveHoldElapsed = 0;
    fish.inAir = true;
    const riseDistance = Math.max(152, fish.y - GAME_CONFIG.targetJumpApexY);
    fish.vy = -Math.sqrt(2 * GAME_CONFIG.gravity * riseDistance);
    fish.jumpBufferTimer = 0;
    fish.scaleSquash = 0.24;
    events.push('jump');
    spawnSplash(state, fish.x + 6, 0, 9, 0.95, randomFn);
    if (fromDeepWater) {
      spawnBubbles(state, fish.x, fish.y, 7, randomFn);
    }
  } else if (!fish.inAir && !fish.diving && fish.diveBufferTimer > 0) {
    enterDive(state, randomFn, events);
  }

  if (fish.inAir) {
    const prevY = fish.y;
    fish.vy += GAME_CONFIG.gravity * dt;
    fish.y += fish.vy * dt;

    if (prevY > 0 && fish.y <= 0) {
      spawnSplash(state, fish.x, 0, 6, 0.72, randomFn);
    }

    const targetPitch = Math.max(
      -0.65,
      Math.min(0.76, Math.atan2(fish.vy, state.riverSpeed * 0.95)),
    );
    fish.pitch = lerp(fish.pitch, targetPitch, dt * 14);

    if (fish.y >= GAME_CONFIG.swimY && fish.vy > 0) {
      fish.y = GAME_CONFIG.swimY;
      fish.inAir = false;
      events.push('land');
      spawnSplash(state, fish.x + 8, 0, 10, 0.85, randomFn);
      spawnBubbles(state, fish.x, 12, 4, randomFn);

      if (fish.fastDropping || fish.diveBufferTimer > 0) {
        enterDive(state, randomFn, events);
      } else {
        fish.vy = 0;
        fish.scaleSquash = -0.22;
      }
    }
  } else if (fish.diving) {
    fish.diveTimer = Math.max(0, fish.diveTimer - dt);
    fish.diveHoldElapsed += dt;

    const targetY = GAME_CONFIG.diveY + Math.sin(state.elapsed * 7) * 2.5;
    if (fish.y < targetY - 6) {
      fish.y = Math.min(targetY, fish.y + GAME_CONFIG.divePlungeVelocity * agilityBoost * dt);
      fish.pitch = lerp(fish.pitch, 0.5, dt * 14);
    } else {
      fish.y = lerp(fish.y, targetY, dt * 12);
      fish.pitch = lerp(fish.pitch, 0.04, dt * 12);
    }

    if (randomFn() < dt * 14) {
      spawnBubbles(state, fish.x - 22, fish.y + 2, 1, randomFn);
    }

    if (
      fish.diveTimer <= 0 &&
      (!fish.diveHeld || fish.diveHoldElapsed >= GAME_CONFIG.maxDiveDuration)
    ) {
      fish.diving = false;
      fish.diveHoldElapsed = 0;
    }
  } else {
    const bob = Math.sin(state.elapsed * 5.2) * 2.5;
    const prevY = fish.y;
    fish.y = lerp(fish.y, GAME_CONFIG.swimY + bob, dt * 10 * agilityBoost);
    const risingFromDive = prevY - fish.y > 0.6;
    const targetPitch = risingFromDive ? -0.24 : Math.cos(state.elapsed * 5.2) * 0.04;
    fish.pitch = lerp(fish.pitch, targetPitch, dt * 10);

    if (randomFn() < dt * 4.5) {
      spawnBubbles(state, fish.x - 24, fish.y + 4, 1, randomFn);
    }
    if (randomFn() < dt * 6) {
      pushParticle(state, {
        x: fish.x - 16,
        y: 0,
        vx: -state.riverSpeed * 0.5,
        vy: 0,
        radius: 2 + randomFn() * 2.5,
        age: 0,
        duration: 0.36 + randomFn() * 0.16,
        kind: 'foam',
      });
    }
  }

  // Spawn obstacles & guided safe food arcs
  state.spawnTimer -= dt;
  if (state.spawnTimer <= 0) {
    const { kind, showHint } = pickNextObstacleKind(state, randomFn);
    const variant: 0 | 1 = randomFn() < 0.5 ? 0 : 1;
    const spawnX = Math.max(spawnEdgeX, 640) + 110;
    const obstacle = createObstacle(
      state.nextObstacleId,
      kind,
      spawnX,
      variant,
      showHint,
      state.riverSpeed,
    );
    state.nextObstacleId += 1;
    state.spawnedCount += 1;
    state.obstacles.push(obstacle);

    for (const existingFood of state.foodItems) {
      nudgeFoodClearOfObstacle(existingFood, obstacle);
    }

    // Place a friendly food arc over rocks/ice or along dive lane under floating logs
    if (randomFn() < 0.55 || active.goldenFrenzyTimer > 0) {
      spawnGuidedFoodForObstacle(state, obstacle, randomFn);
    }

    if (state.lastObstacleKind === kind) {
      state.sameKindRun += 1;
    } else {
      state.lastObstacleKind = kind;
      state.sameKindRun = 1;
    }
    state.lastObstacleWidth = obstacle.width;
    state.spawnTimer = computeSpawnDelay(obstacle, state.riverSpeed, randomFn);
  }

  // Spawn open-gap fish food trails safely away from obstacles
  state.foodSpawnTimer -= dt;
  if (state.foodSpawnTimer <= 0 && (state.spawnTimer > 0.45 || active.goldenFrenzyTimer > 0)) {
    spawnFoodTrail(state, spawnEdgeX, randomFn, false);
    const baseDelay = active.goldenFrenzyTimer > 0 ? 0.65 : 1.45;
    state.foodSpawnTimer = baseDelay + randomFn() * 0.7;
  }

  // Spawn live power-up bubbles in safe open spots
  state.powerUpSpawnTimer -= dt;
  if (state.powerUpSpawnTimer <= 0) {
    const kind = pickPowerUpKind(randomFn);
    const spawnX = Math.max(spawnEdgeX, 640) + 120;
    const lane = randomFn();
    let spawnY = lane < 0.45 ? -58 : lane < 0.75 ? GAME_CONFIG.swimY - 2 : GAME_CONFIG.diveY - 6;
    if (!isFoodPositionSafe(spawnX, spawnY, state.obstacles)) {
      spawnY = -68;
    }
    state.powerUpPickups.push(createPowerUpPickup(state.nextPickupId, kind, spawnX, spawnY));
    state.nextPickupId += 1;
    state.powerUpSpawnTimer = 14 + randomFn() * 5;
  }

  // Move, magnet-pull, and collect fish food
  const magnetRadius =
    active.magnetTimer > 0 ? 240 : MAGNET_RADII[Math.min(3, state.upgrades.magnet)];
  for (let i = state.foodItems.length - 1; i >= 0; i -= 1) {
    const food = state.foodItems[i];
    food.x -= state.riverSpeed * dt;
    food.y = food.baseY + Math.sin(state.elapsed * 4.4 + food.bobPhase) * 4;

    const dx = fish.x - food.x;
    const dy = fish.y - food.y;
    const dist = Math.hypot(dx, dy);

    if (magnetRadius > 0 && dist < magnetRadius && dist > 1) {
      const pullSpeed = active.magnetTimer > 0 ? 440 : 280;
      const factor = Math.min(1, (pullSpeed * dt) / dist);
      food.x += dx * factor;
      food.baseY += dy * factor;
      food.y = food.baseY;
    }

    if (Math.hypot(fish.x - food.x, fish.y - food.y) <= GAME_CONFIG.foodCollectRadius) {
      food.collected = true;
      state.runFood += food.value;
      if (food.kind === 'golden') {
        state.goldenCollected += 1;
        events.push('collect_golden');
        pushLabel(state, food.x, food.y - 16, `+${food.value} ★`, true, 'gold');
        spawnSparkles(state, food.x, food.y, randomFn, true, 10);
      } else {
        events.push('collect_food');
        pushLabel(state, food.x, food.y - 14, `+${food.value}`, false, 'default');
        spawnSparkles(state, food.x, food.y, randomFn, false, 5);
      }
      state.foodItems.splice(i, 1);
      continue;
    }

    if (food.x < -80) {
      state.foodItems.splice(i, 1);
    }
  }

  // Move and collect live power-up bubbles
  for (let i = state.powerUpPickups.length - 1; i >= 0; i -= 1) {
    const pickup = state.powerUpPickups[i];
    pickup.x -= state.riverSpeed * 0.94 * dt;
    pickup.y = pickup.baseY + Math.sin(state.elapsed * 3.5 + pickup.bobPhase) * 6;

    if (Math.hypot(fish.x - pickup.x, fish.y - pickup.y) <= GAME_CONFIG.powerUpCollectRadius) {
      pickup.collected = true;
      events.push('powerup_pickup');
      applyPowerUpPickup(state, pickup.kind, pickup.x, pickup.y, randomFn);
      state.powerUpPickups.splice(i, 1);
      continue;
    }

    if (pickup.x < -80) {
      state.powerUpPickups.splice(i, 1);
    }
  }

  // Move obstacles, check collisions (with Bubble Shield absorption), and award points
  for (let i = state.obstacles.length - 1; i >= 0; i -= 1) {
    const obs = state.obstacles[i];
    obs.x -= state.riverSpeed * dt;

    if (obs.kind === 'rock' && obs.x > -40 && obs.x < spawnEdgeX + 40 && randomFn() < dt * 9) {
      pushParticle(state, {
        x: obs.x - obs.width * 0.45,
        y: -2 - randomFn() * 5,
        vx: -state.riverSpeed * 0.35 - randomFn() * 35,
        vy: -(25 + randomFn() * 55),
        radius: 2 + randomFn() * 2.4,
        age: 0,
        duration: 0.3 + randomFn() * 0.18,
        kind: 'splash',
      });
    }

    if (!state.debugInvincible && active.invincibleTimer <= 0 && checkObstacleCollision(fish, obs)) {
      if (active.shieldCharges > 0) {
        active.shieldCharges -= 1;
        active.invincibleTimer = GAME_CONFIG.invincibleAfterShieldBreak;
        state.hitShakeTimer = 0.2;
        if (obs.kind === 'ice') {
          fish.inAir = true;
          fish.vy = -340;
          fish.diving = false;
        }
        spawnBubbles(state, fish.x, Math.max(10, fish.y), 14, randomFn);
        spawnSplash(state, fish.x, Math.min(0, fish.y), 10, 1.0, randomFn);
        pushLabel(state, fish.x + 8, Math.min(fish.y - 26, -24), 'SHIELD!', true, 'powerup');
        events.push('shield_break');
      } else if (state.lives > 1) {
        state.lives -= 1;
        active.invincibleTimer = GAME_CONFIG.invincibleAfterShieldBreak;
        state.hitShakeTimer = 0.2;
        if (obs.kind === 'ice') {
          fish.inAir = true;
          fish.vy = -340;
          fish.diving = false;
        }
        spawnBubbles(state, fish.x, Math.max(10, fish.y), 10, randomFn);
        spawnSplash(state, fish.x, Math.min(0, fish.y), 12, 1.1, randomFn);
        pushLabel(
          state,
          fish.x + 8,
          Math.min(fish.y - 26, -24),
          `${state.lives} ${state.lives === 1 ? 'LIFE' : 'LIVES'}`,
          true,
          'powerup',
        );
        events.push(
          obs.kind === 'log' ? 'hit_log' : obs.kind === 'ice' ? 'hit_ice' : 'hit_rock',
        );
      } else {
        state.lives = 0;
        state.phase = 'gameover';
        state.fish.bonked = true;
        state.fish.diving = false;
        state.fish.fastDropping = false;
        state.hitKind = obs.kind;
        state.hitClearance = obs.clearance;
        state.gameOverCooldown = GAME_CONFIG.gameOverCooldownSeconds;
        state.hitShakeTimer = GAME_CONFIG.hitShakeSeconds;
        spawnSplash(state, fish.x, Math.min(0, fish.y), 18, 1.35, randomFn);
        spawnBubbles(state, fish.x, Math.max(10, fish.y), 6, randomFn);
        events.push(
          obs.kind === 'log' ? 'hit_log' : obs.kind === 'ice' ? 'hit_ice' : 'hit_rock',
        );
        break;
      }
    }

    if (!obs.cleared && obs.x + obs.width / 2 < fish.x - 24) {
      obs.cleared = true;
      const prevScore = state.score;
      state.score += 1;
      state.streak += 1;
      if (obs.kind === 'log') {
        state.clearedLogs += 1;
      } else {
        state.clearedRocks += 1;
      }
      events.push('score');

      // Check smooth biome transition every 50 points
      const prevScoreBiome = getBiomeForScore(prevScore);
      const nextScoreBiome = getBiomeForScore(state.score);
      if (!state.biomeLocked && nextScoreBiome !== prevScoreBiome) {
        const targetBiome =
          state.biome === prevScoreBiome
            ? nextScoreBiome
            : BIOME_ORDER[(BIOME_ORDER.indexOf(state.biome) + 1) % BIOME_ORDER.length];
        setGameBiome(state, targetBiome, { smooth: true });
        state.spawnTimer = Math.max(state.spawnTimer, 1.35);
        events.push('biome_change');
      }

      const rechargeTarget = SHIELD_RECHARGE_CLEARS[Math.min(3, state.upgrades.shieldStart)];
      if (rechargeTarget > 0 && active.shieldCharges === 0) {
        active.shieldRechargeProgress += 1;
        if (active.shieldRechargeProgress >= rechargeTarget) {
          active.shieldRechargeProgress = 0;
          active.shieldCharges = 1;
          pushLabel(state, fish.x + 8, Math.min(fish.y - 36, -40), 'SHIELD READY!', true, 'powerup');
          spawnBubbles(state, fish.x, Math.max(12, fish.y), 8, randomFn);
        }
      }

      if (state.upgrades.finPower > 0 && state.score % 5 === 0) {
        const bonus = state.upgrades.finPower;
        state.runFood += bonus;
        pushLabel(state, fish.x - 10, fish.y - 42, `+${bonus} FOOD`, false, 'gold');
      }

      const isMilestone = state.score > 0 && state.score % 10 === 0;
      const labelY = obs.clearance === 'dive' ? fish.y - 24 : Math.min(fish.y - 26, -34);
      if (isMilestone) {
        events.push('milestone');
        pushLabel(state, fish.x + 12, labelY - 10, `${state.score}!`, true, 'gold');
        spawnSparkles(state, fish.x + 10, labelY + 6, randomFn, true, 10);
        spawnFoodTrail(state, spawnEdgeX, randomFn, true);
      } else {
        pushLabel(state, fish.x + 8, labelY, '+1', false, 'default');
      }

      if (state.score > state.bestScore) {
        state.bestScore = state.score;
        if (!state.newBestAchieved && state.score > 1) {
          state.newBestAchieved = true;
          events.push('new_best');
        }
      }
    }

    if (obs.x + obs.width < -140) {
      state.obstacles.splice(i, 1);
    }
  }

  advanceParticlesAndLabels(state, dt);
  return events;
}
