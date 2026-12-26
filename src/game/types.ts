import type { BiomeId } from './biomes';
import type {
  AccessoryId,
  FishSkinId,
  FoodKind,
  PlayerUpgrades,
  PowerUpKind,
} from './catalog';

export type GamePhase = 'title' | 'playing' | 'paused' | 'gameover';

export type ObstacleKind = 'log' | 'rock' | 'ice';

export type ObstacleClearance = 'jump' | 'dive';

export interface Obstacle {
  id: number;
  kind: ObstacleKind;
  clearance: ObstacleClearance;
  showHint: boolean;
  x: number;
  width: number;
  heightAboveWater: number;
  depthBelowWater: number;
  bobPhase: number;
  variant: 0 | 1;
  cleared: boolean;
}

export interface FoodItem {
  id: number;
  kind: FoodKind;
  x: number;
  y: number;
  baseY: number;
  value: number;
  bobPhase: number;
  collected: boolean;
}

export interface PowerUpPickup {
  id: number;
  kind: PowerUpKind;
  x: number;
  y: number;
  baseY: number;
  bobPhase: number;
  collected: boolean;
}

export interface ActivePowerUps {
  shieldCharges: number;
  invincibleTimer: number;
  magnetTimer: number;
  goldenFrenzyTimer: number;
  shieldRechargeProgress: number;
}

export interface FishState {
  x: number;
  y: number;
  vy: number;
  inAir: boolean;
  diving: boolean;
  diveTimer: number;
  diveHeld: boolean;
  diveHoldElapsed: number;
  diveBufferTimer: number;
  fastDropping: boolean;
  tailPhase: number;
  pitch: number;
  jumpBufferTimer: number;
  jumpHeld: boolean;
  bonked: boolean;
  scaleSquash: number;
}

export type ParticleKind = 'splash' | 'bubble' | 'foam' | 'sparkle' | 'gold_sparkle';

export interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  age: number;
  duration: number;
  kind: ParticleKind;
}

export interface FloatingLabel {
  x: number;
  y: number;
  text: string;
  age: number;
  duration: number;
  milestone: boolean;
  tone?: 'default' | 'gold' | 'powerup';
}

export type GameEvent =
  | 'jump'
  | 'dive'
  | 'land'
  | 'score'
  | 'milestone'
  | 'hit_log'
  | 'hit_rock'
  | 'hit_ice'
  | 'new_best'
  | 'collect_food'
  | 'collect_golden'
  | 'powerup_pickup'
  | 'shield_break'
  | 'biome_change'
  | 'purchase';

export interface StartRunOptions {
  bestScore?: number;
  upgrades?: PlayerUpgrades;
  equippedAccessory?: AccessoryId;
  equippedSkin?: FishSkinId;
  startingPowerUps?: Partial<Record<PowerUpKind, boolean>>;
  initialBiome?: BiomeId;
  initialScore?: number;
  startingLives?: number;
  debugInvincible?: boolean;
  biomeLocked?: boolean;
  debugSpeedOverride?: number | null;
  debugShowHitboxes?: boolean;
}

export interface GameState {
  phase: GamePhase;
  elapsed: number;
  distance: number;
  riverSpeed: number;
  score: number;
  bestScore: number;
  lives: number;
  startingLives: number;
  debugInvincible: boolean;
  biomeLocked: boolean;
  debugSpeedOverride: number | null;
  debugShowHitboxes: boolean;
  runFood: number;
  goldenCollected: number;
  clearedLogs: number;
  clearedRocks: number;
  streak: number;
  gameOverCooldown: number;
  hitShakeTimer: number;
  hitKind: ObstacleKind | null;
  hitClearance: ObstacleClearance | null;
  biome: BiomeId;
  prevBiome: BiomeId;
  biomeTransition: number;
  biomeBannerTimer: number;
  biomeBannerText: string;
  shownIceHint: boolean;
  nextObstacleId: number;
  nextPickupId: number;
  spawnTimer: number;
  foodSpawnTimer: number;
  powerUpSpawnTimer: number;
  lastObstacleKind: ObstacleKind | null;
  lastObstacleWidth: number;
  sameKindRun: number;
  spawnedCount: number;
  newBestAchieved: boolean;
  equippedAccessory: AccessoryId;
  equippedSkin: FishSkinId;
  upgrades: PlayerUpgrades;
  activePowerUps: ActivePowerUps;
  fish: FishState;
  obstacles: Obstacle[];
  foodItems: FoodItem[];
  powerUpPickups: PowerUpPickup[];
  particles: Particle[];
  labels: FloatingLabel[];
}
