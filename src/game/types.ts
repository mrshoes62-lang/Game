export const ARENA_WIDTH = 800;
export const ARENA_HEIGHT = 620;
export const PADDLE_Y = 574;
export const PADDLE_HEIGHT = 16;
export const PADDLE_BASE_WIDTH = 118;
export const PADDLE_WIDE_WIDTH = 174;
export const BALL_RADIUS = 8;
export const BASE_BALL_SPEED = 430;
export const RUSH_SPEED_MULTIPLIER = 1.25;
export const MAX_LIVES = 3;
export const MAX_PARTICLES = 240;
export const MAX_FLOATING_TEXTS = 40;

export type GamePhase = 'title' | 'playing' | 'paused' | 'stage_clear' | 'gameover';
export type DifficultyMode = 'standard' | 'rush';

export type BrickKind = 'standard' | 'armored' | 'titanium' | 'explosive' | 'solid';

export type PowerUpKind = 'wide' | 'multiball' | 'pierce' | 'laser' | 'slow';

export interface Brick {
  id: number;
  x: number;
  y: number;
  width: number;
  height: number;
  kind: BrickKind;
  hp: number;
  maxHp: number;
  color: string;
  highlightColor: string;
  points: number;
  hitFlash: number; // seconds remaining
  /** Row index for subtle wave animations */
  row: number;
  col: number;
}

export interface Ball {
  id: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  speed: number;
  attached: boolean;
  attachOffsetX: number;
  pierce: boolean;
  trail: Array<{ x: number; y: number }>;
}

export interface Paddle {
  x: number; // center X
  y: number;
  width: number;
  targetWidth: number;
  height: number;
  vx: number;
  hitRecoil: number; // 0..1 visual squash
}

export interface PowerUpDrop {
  id: number;
  x: number;
  y: number;
  vy: number;
  width: number;
  height: number;
  kind: PowerUpKind;
}

export interface LaserBolt {
  id: number;
  x: number;
  y: number;
  vy: number;
  active: boolean;
}

export interface Particle {
  active: boolean;
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  alpha: number;
  life: number;
  maxLife: number;
  gravity: number;
  shape: 'square' | 'shard' | 'ring';
  rotation: number;
  vRot: number;
}

export interface FloatingText {
  active: boolean;
  x: number;
  y: number;
  vy: number;
  text: string;
  color: string;
  life: number;
  maxLife: number;
  scale: number;
}

export interface ActivePowerUpTimers {
  wide: number;
  pierce: number;
  laser: number;
  slow: number;
}

export interface LevelDefinition {
  stage: number;
  name: string;
  subtitle: string;
  layout: string[];
}

export interface HudSnapshot {
  phase: GamePhase;
  score: number;
  bestScore: number;
  lives: number;
  stage: number;
  totalStages: number;
  stageName: string;
  combo: number;
  maxCombo: number;
  bricksRemaining: number;
  bricksTotal: number;
  bricksBrokenTotal: number;
  elapsedTime: number;
  victory: boolean;
  difficulty: DifficultyMode;
  activePowerUps: ActivePowerUpTimers;
  ballAttached: boolean;
}

export interface SimCallbacks {
  onSound?: (event: SoundEvent) => void;
  onHudSync?: (snapshot: HudSnapshot) => void;
}

export type SoundEvent =
  | { type: 'paddle' }
  | { type: 'wall' }
  | { type: 'brick'; combo: number; kind: BrickKind; destroyed: boolean }
  | { type: 'explosion' }
  | { type: 'powerup'; kind: PowerUpKind }
  | { type: 'laser' }
  | { type: 'life_lost' }
  | { type: 'stage_clear' }
  | { type: 'game_over' }
  | { type: 'victory' }
  | { type: 'launch' };

export interface GameWorld {
  phase: GamePhase;
  difficulty: DifficultyMode;
  stage: number;
  stageName: string;
  score: number;
  bestScore: number;
  lives: number;
  combo: number;
  maxCombo: number;
  bricksTotal: number;
  bricksBrokenInStage: number;
  bricksBrokenTotal: number;
  stageElapsed: number;
  totalElapsed: number;
  victory: boolean;

  paddle: Paddle;
  balls: Ball[];
  bricks: Brick[];
  powerUps: PowerUpDrop[];
  lasers: LaserBolt[];
  activeTimers: ActivePowerUpTimers;
  laserCooldown: number;

  particles: Particle[];
  particleCursor: number;
  floatingTexts: FloatingText[];
  textCursor: number;

  hitstopTimer: number;
  trauma: number;
  aimAngle: number; // radians relative to straight up (-0.6..0.6)
  nextEntityId: number;
  rngState: number;
  stageClearDelay: number;
}
