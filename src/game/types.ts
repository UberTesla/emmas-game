export type GamePhase = 'title' | 'playing' | 'paused' | 'gameover';

export type ObstacleKind = 'log' | 'rock';

export interface Obstacle {
  id: number;
  kind: ObstacleKind;
  x: number;
  width: number;
  heightAboveWater: number;
  depthBelowWater: number;
  bobPhase: number;
  variant: 0 | 1;
  cleared: boolean;
}

export interface FishState {
  x: number;
  y: number;
  vy: number;
  inAir: boolean;
  tailPhase: number;
  pitch: number;
  jumpBufferTimer: number;
  jumpHeld: boolean;
  bonked: boolean;
  scaleSquash: number;
}

export type ParticleKind = 'splash' | 'bubble' | 'foam' | 'sparkle';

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
}

export type GameEvent =
  | 'jump'
  | 'land'
  | 'score'
  | 'milestone'
  | 'hit_log'
  | 'hit_rock'
  | 'new_best';

export interface GameState {
  phase: GamePhase;
  elapsed: number;
  distance: number;
  riverSpeed: number;
  score: number;
  bestScore: number;
  clearedLogs: number;
  clearedRocks: number;
  streak: number;
  gameOverCooldown: number;
  hitShakeTimer: number;
  hitKind: ObstacleKind | null;
  nextObstacleId: number;
  spawnTimer: number;
  lastObstacleKind: ObstacleKind | null;
  lastObstacleWidth: number;
  sameKindRun: number;
  newBestAchieved: boolean;
  fish: FishState;
  obstacles: Obstacle[];
  particles: Particle[];
  labels: FloatingLabel[];
}
