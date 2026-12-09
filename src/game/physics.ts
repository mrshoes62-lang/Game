import { buildStageBricks, LEVELS } from './levels';
import {
  ARENA_HEIGHT,
  ARENA_WIDTH,
  Ball,
  BALL_RADIUS,
  BASE_BALL_SPEED,
  Brick,
  DifficultyMode,
  FloatingText,
  GameWorld,
  HudSnapshot,
  MAX_FLOATING_TEXTS,
  MAX_LIVES,
  MAX_PARTICLES,
  PADDLE_BASE_WIDTH,
  PADDLE_HEIGHT,
  PADDLE_WIDE_WIDTH,
  PADDLE_Y,
  Particle,
  PowerUpKind,
  RUSH_SPEED_MULTIPLIER,
  SimCallbacks,
} from './types';

const POWERUP_COLORS: Record<PowerUpKind, string> = {
  wide: '#3B82F6',
  multiball: '#10B981',
  pierce: '#F59E0B',
  laser: '#F43F5E',
  slow: '#8B5CF6',
};

const POWERUP_LABELS: Record<PowerUpKind, string> = {
  wide: '加寬擋板',
  multiball: '多重分裂',
  pierce: '穿透火球',
  laser: '雙管雷射',
  slow: '時空緩速',
};

function nextRandom(world: GameWorld): number {
  world.rngState = (world.rngState * 1664525 + 1013904223) >>> 0;
  return world.rngState / 0xffffffff;
}

function clamp(val: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, val));
}

function createEmptyParticles(): Particle[] {
  const pool: Particle[] = [];
  for (let i = 0; i < MAX_PARTICLES; i++) {
    pool.push({
      active: false,
      x: 0,
      y: 0,
      vx: 0,
      vy: 0,
      size: 4,
      color: '#ffffff',
      alpha: 1,
      life: 0,
      maxLife: 0.4,
      gravity: 0,
      shape: 'square',
      rotation: 0,
      vRot: 0,
    });
  }
  return pool;
}

function createEmptyFloatingTexts(): FloatingText[] {
  const pool: FloatingText[] = [];
  for (let i = 0; i < MAX_FLOATING_TEXTS; i++) {
    pool.push({
      active: false,
      x: 0,
      y: 0,
      vy: -40,
      text: '',
      color: '#ffffff',
      life: 0,
      maxLife: 0.7,
      scale: 1,
    });
  }
  return pool;
}

export function spawnParticle(
  world: GameWorld,
  opts: Partial<Particle> & { x: number; y: number; color: string },
): void {
  const p = world.particles[world.particleCursor];
  world.particleCursor = (world.particleCursor + 1) % MAX_PARTICLES;
  p.active = true;
  p.x = opts.x;
  p.y = opts.y;
  p.vx = opts.vx ?? 0;
  p.vy = opts.vy ?? 0;
  p.size = opts.size ?? 5;
  p.color = opts.color;
  p.alpha = 1;
  p.life = 0;
  p.maxLife = opts.maxLife ?? 0.45;
  p.gravity = opts.gravity ?? 260;
  p.shape = opts.shape ?? 'square';
  p.rotation = opts.rotation ?? 0;
  p.vRot = opts.vRot ?? 0;
}

export function spawnFloatingText(
  world: GameWorld,
  x: number,
  y: number,
  text: string,
  color = '#FDE68A',
  scale = 1,
): void {
  const ft = world.floatingTexts[world.textCursor];
  world.textCursor = (world.textCursor + 1) % MAX_FLOATING_TEXTS;
  ft.active = true;
  ft.x = clamp(x, 48, ARENA_WIDTH - 48);
  ft.y = clamp(y, 64, ARENA_HEIGHT - 40);
  ft.vy = -44;
  ft.text = text;
  ft.color = color;
  ft.life = 0;
  ft.maxLife = 0.75;
  ft.scale = scale;
}

export function getTargetBallSpeed(world: GameWorld): number {
  const diffMult = world.difficulty === 'rush' ? RUSH_SPEED_MULTIPLIER : 1;
  const stageMult = 1 + (world.stage - 1) * 0.065;
  const slowMult = world.activeTimers.slow > 0 ? 0.72 : 1;
  return BASE_BALL_SPEED * diffMult * stageMult * slowMult;
}

export function createWorld(options?: {
  bestScore?: number;
  difficulty?: DifficultyMode;
  stage?: number;
  seed?: number;
}): GameWorld {
  const stage = options?.stage ?? 1;
  const difficulty = options?.difficulty ?? 'standard';
  const stageData = buildStageBricks(stage, 1);
  const stageDef = LEVELS[Math.max(0, Math.min(LEVELS.length - 1, stage - 1))];

  const world: GameWorld = {
    phase: 'title',
    difficulty,
    stage,
    stageName: stageDef.name,
    score: 0,
    bestScore: options?.bestScore ?? 0,
    lives: MAX_LIVES,
    combo: 0,
    maxCombo: 0,
    bricksTotal: stageData.breakableCount,
    bricksBrokenInStage: 0,
    bricksBrokenTotal: 0,
    stageElapsed: 0,
    totalElapsed: 0,
    victory: false,

    paddle: {
      x: ARENA_WIDTH / 2,
      y: PADDLE_Y,
      width: PADDLE_BASE_WIDTH,
      targetWidth: PADDLE_BASE_WIDTH,
      height: PADDLE_HEIGHT,
      vx: 0,
      hitRecoil: 0,
    },
    balls: [],
    bricks: stageData.bricks,
    powerUps: [],
    lasers: [],
    activeTimers: { wide: 0, pierce: 0, laser: 0, slow: 0 },
    laserCooldown: 0,

    particles: createEmptyParticles(),
    particleCursor: 0,
    floatingTexts: createEmptyFloatingTexts(),
    textCursor: 0,

    hitstopTimer: 0,
    trauma: 0,
    aimAngle: 0.22,
    nextEntityId: stageData.nextId,
    rngState: options?.seed ?? 133742,
    stageClearDelay: 0,
  };

  attachFreshBall(world);
  // In title attract mode, launch ball immediately in background demo
  if (world.balls[0]) {
    world.balls[0].attached = false;
    const spd = BASE_BALL_SPEED * 0.85;
    world.balls[0].speed = spd;
    world.balls[0].vx = Math.sin(0.35) * spd;
    world.balls[0].vy = -Math.cos(0.35) * spd;
  }

  return world;
}

export function attachFreshBall(world: GameWorld): void {
  const speed = getTargetBallSpeed(world);
  world.balls = [
    {
      id: world.nextEntityId++,
      x: world.paddle.x,
      y: world.paddle.y - PADDLE_HEIGHT / 2 - BALL_RADIUS - 1,
      vx: 0,
      vy: 0,
      radius: BALL_RADIUS,
      speed,
      attached: true,
      attachOffsetX: 0,
      pierce: world.activeTimers.pierce > 0,
      trail: [],
    },
  ];
}

export function startNewRun(
  world: GameWorld,
  difficulty: DifficultyMode,
  stage = 1,
  callbacks?: SimCallbacks,
): void {
  world.difficulty = difficulty;
  world.score = 0;
  world.lives = MAX_LIVES;
  world.combo = 0;
  world.maxCombo = 0;
  world.bricksBrokenTotal = 0;
  world.totalElapsed = 0;
  world.victory = false;
  loadStage(world, stage);
  world.phase = 'playing';
  callbacks?.onHudSync?.(getHudSnapshot(world));
}

export function loadStage(world: GameWorld, stageNumber: number): void {
  const clampedStage = clamp(stageNumber, 1, LEVELS.length);
  const stageDef = LEVELS[clampedStage - 1];
  const stageData = buildStageBricks(clampedStage, world.nextEntityId);
  world.nextEntityId = stageData.nextId;
  world.stage = clampedStage;
  world.stageName = stageDef.name;
  world.bricks = stageData.bricks;
  world.bricksTotal = stageData.breakableCount;
  world.bricksBrokenInStage = 0;
  world.stageElapsed = 0;
  world.combo = 0;
  world.powerUps = [];
  world.lasers = [];
  world.activeTimers = { wide: 0, pierce: 0, laser: 0, slow: 0 };
  world.laserCooldown = 0;
  world.hitstopTimer = 0;
  world.trauma = 0;
  world.stageClearDelay = 0;

  world.paddle.x = ARENA_WIDTH / 2;
  world.paddle.width = PADDLE_BASE_WIDTH;
  world.paddle.targetWidth = PADDLE_BASE_WIDTH;
  world.paddle.vx = 0;
  world.paddle.hitRecoil = 0;

  attachFreshBall(world);
}

export function launchAttachedBalls(world: GameWorld, callbacks?: SimCallbacks): boolean {
  let launched = false;
  for (const ball of world.balls) {
    if (ball.attached) {
      ball.attached = false;
      const spd = getTargetBallSpeed(world);
      ball.speed = spd;
      const angle = clamp(world.aimAngle, -0.65, 0.65);
      ball.vx = Math.sin(angle) * spd;
      ball.vy = -Math.cos(angle) * spd;
      launched = true;
    }
  }
  if (launched) {
    callbacks?.onSound?.({ type: 'launch' });
    callbacks?.onHudSync?.(getHudSnapshot(world));
  }
  return launched;
}

export function getHudSnapshot(world: GameWorld): HudSnapshot {
  const remaining = world.bricks.reduce(
    (acc, b) => (b.kind !== 'solid' && b.hp > 0 ? acc + 1 : acc),
    0,
  );
  return {
    phase: world.phase,
    score: Math.round(world.score),
    bestScore: Math.round(world.bestScore),
    lives: world.lives,
    stage: world.stage,
    totalStages: LEVELS.length,
    stageName: world.stageName,
    combo: world.combo,
    maxCombo: world.maxCombo,
    bricksRemaining: remaining,
    bricksTotal: world.bricksTotal,
    bricksBrokenTotal: world.bricksBrokenTotal,
    elapsedTime: world.totalElapsed,
    victory: world.victory,
    difficulty: world.difficulty,
    activePowerUps: { ...world.activeTimers },
    ballAttached: world.balls.some((b) => b.attached),
  };
}

export interface StepInput {
  moveDir: number; // -1..1 keyboard
  pointerX: number | null; // arena X if pointer moved recently
  launchPressed: boolean;
}

function updateVisualPools(world: GameWorld, dt: number): void {
  world.trauma = Math.max(0, world.trauma - dt * 2.4);
  world.paddle.hitRecoil = Math.max(0, world.paddle.hitRecoil - dt * 5.5);

  for (const b of world.bricks) {
    if (b.hitFlash > 0) {
      b.hitFlash = Math.max(0, b.hitFlash - dt);
    }
  }

  for (const p of world.particles) {
    if (!p.active) continue;
    p.life += dt;
    if (p.life >= p.maxLife) {
      p.active = false;
      continue;
    }
    p.vy += p.gravity * dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.rotation += p.vRot * dt;
    p.alpha = 1 - p.life / p.maxLife;
  }

  for (const ft of world.floatingTexts) {
    if (!ft.active) continue;
    ft.life += dt;
    if (ft.life >= ft.maxLife) {
      ft.active = false;
      continue;
    }
    ft.y += ft.vy * dt;
  }
}

function normalizeBallVelocity(ball: Ball, targetSpeed: number): void {
  const mag = Math.hypot(ball.vx, ball.vy);
  if (mag < 1e-4) {
    ball.vx = 0;
    ball.vy = -targetSpeed;
    ball.speed = targetSpeed;
    return;
  }
  let nx = ball.vx / mag;
  let ny = ball.vy / mag;

  // Prevent near-horizontal infinite loops
  const minVyRatio = 0.24;
  if (Math.abs(ny) < minVyRatio) {
    const signY = ny >= 0 ? 1 : -1;
    ny = signY * minVyRatio;
    const signX = nx >= 0 ? 1 : -1;
    nx = signX * Math.sqrt(1 - ny * ny);
  }

  ball.vx = nx * targetSpeed;
  ball.vy = ny * targetSpeed;
  ball.speed = targetSpeed;
}

function emitBrickBurst(world: GameWorld, brick: Brick, heavy: boolean): void {
  const cx = brick.x + brick.width / 2;
  const cy = brick.y + brick.height / 2;
  const count = heavy ? 20 : 11;
  for (let i = 0; i < count; i++) {
    const angle = nextRandom(world) * Math.PI * 2;
    const spd = (heavy ? 110 : 75) + nextRandom(world) * (heavy ? 240 : 160);
    spawnParticle(world, {
      x: cx + (nextRandom(world) - 0.5) * brick.width * 0.6,
      y: cy + (nextRandom(world) - 0.5) * brick.height * 0.6,
      vx: Math.cos(angle) * spd,
      vy: Math.sin(angle) * spd - 45,
      size: heavy ? 4 + nextRandom(world) * 5 : 3 + nextRandom(world) * 4,
      color: i % 3 === 0 ? brick.highlightColor : brick.color,
      maxLife: 0.32 + nextRandom(world) * 0.28,
      gravity: 320,
      shape: i % 2 === 0 ? 'shard' : 'square',
      rotation: nextRandom(world) * Math.PI,
      vRot: (nextRandom(world) - 0.5) * 12,
    });
  }
}

function maybeSpawnPowerUp(world: GameWorld, brick: Brick): void {
  if (brick.kind === 'solid') return;
  const chance = brick.kind === 'armored' || brick.kind === 'titanium' ? 0.28 : 0.16;
  if (nextRandom(world) > chance) return;

  const kinds: PowerUpKind[] = ['wide', 'multiball', 'pierce', 'laser', 'slow'];
  const kind = kinds[Math.floor(nextRandom(world) * kinds.length) % kinds.length];

  world.powerUps.push({
    id: world.nextEntityId++,
    x: brick.x + brick.width / 2,
    y: brick.y + brick.height / 2,
    vy: 148,
    width: 34,
    height: 18,
    kind,
  });
}

function applyBrickDamage(
  world: GameWorld,
  brick: Brick,
  damage: number,
  callbacks?: SimCallbacks,
  fromExplosion = false,
): void {
  if (brick.hp <= 0) return;

  if (brick.kind === 'solid') {
    brick.hitFlash = 0.08;
    callbacks?.onSound?.({ type: 'brick', combo: world.combo, kind: 'solid', destroyed: false });
    return;
  }

  brick.hp -= damage;
  brick.hitFlash = 0.09;

  if (brick.hp > 0) {
    callbacks?.onSound?.({ type: 'brick', combo: world.combo, kind: brick.kind, destroyed: false });
    for (let i = 0; i < 5; i++) {
      const ang = nextRandom(world) * Math.PI * 2;
      spawnParticle(world, {
        x: brick.x + brick.width / 2,
        y: brick.y + brick.height / 2,
        vx: Math.cos(ang) * 90,
        vy: Math.sin(ang) * 90,
        size: 3,
        color: '#F8FAFC',
        maxLife: 0.25,
      });
    }
    return;
  }

  // Destroyed!
  brick.hp = 0;
  world.combo++;
  if (world.combo > world.maxCombo) {
    world.maxCombo = world.combo;
  }
  world.bricksBrokenInStage++;
  world.bricksBrokenTotal++;

  const diffMult = world.difficulty === 'rush' ? 1.5 : 1;
  const comboMult = 1 + Math.min(2.5, (world.combo - 1) * 0.15);
  const gained = Math.round(brick.points * comboMult * diffMult);
  world.score += gained;
  if (world.score > world.bestScore) {
    world.bestScore = world.score;
  }

  const cx = brick.x + brick.width / 2;
  const cy = brick.y + brick.height / 2;
  const comboTag = world.combo >= 3 ? ` ×${world.combo}` : '';
  spawnFloatingText(world, cx, cy - 4, `+${gained}${comboTag}`, brick.highlightColor, world.combo >= 5 ? 1.15 : 1);

  if (brick.kind === 'explosive' && !fromExplosion) {
    emitBrickBurst(world, brick, true);
    world.hitstopTimer = Math.max(world.hitstopTimer, 0.04);
    world.trauma = Math.min(1, world.trauma + 0.45);
    callbacks?.onSound?.({ type: 'explosion' });

    // Blast neighbor bricks within radius
    const blastRadius = 92;
    for (const other of world.bricks) {
      if (other.id === brick.id || other.hp <= 0 || other.kind === 'solid') continue;
      const ocx = other.x + other.width / 2;
      const ocy = other.y + other.height / 2;
      if (Math.hypot(ocx - cx, ocy - cy) <= blastRadius) {
        applyBrickDamage(world, other, 2, callbacks, true);
      }
    }
  } else {
    emitBrickBurst(world, brick, brick.kind === 'titanium');
    if (brick.kind === 'titanium') {
      world.hitstopTimer = Math.max(world.hitstopTimer, 0.025);
      world.trauma = Math.min(1, world.trauma + 0.18);
    }
    callbacks?.onSound?.({ type: 'brick', combo: world.combo, kind: brick.kind, destroyed: true });
  }

  if (world.phase === 'playing') {
    maybeSpawnPowerUp(world, brick);
  }
}

function activatePowerUp(world: GameWorld, kind: PowerUpKind, callbacks?: SimCallbacks): void {
  callbacks?.onSound?.({ type: 'powerup', kind });
  spawnFloatingText(world, world.paddle.x, world.paddle.y - 24, POWERUP_LABELS[kind], POWERUP_COLORS[kind], 1.1);

  switch (kind) {
    case 'wide':
      world.activeTimers.wide = 12;
      world.paddle.targetWidth = PADDLE_WIDE_WIDTH;
      break;
    case 'pierce':
      world.activeTimers.pierce = 8;
      for (const b of world.balls) {
        b.pierce = true;
      }
      break;
    case 'laser':
      world.activeTimers.laser = 10;
      break;
    case 'slow':
      world.activeTimers.slow = 9;
      break;
    case 'multiball': {
      const source = world.balls.find((b) => !b.attached) ?? world.balls[0];
      if (!source) break;
      if (source.attached) {
        launchAttachedBalls(world, callbacks);
      }
      const angles = [-0.42, 0.42];
      const spd = getTargetBallSpeed(world);
      const baseAngle = Math.atan2(source.vx, -source.vy);
      for (const delta of angles) {
        if (world.balls.length >= 6) break;
        const ang = baseAngle + delta;
        world.balls.push({
          id: world.nextEntityId++,
          x: source.x,
          y: source.y,
          vx: Math.sin(ang) * spd,
          vy: -Math.cos(ang) * spd,
          radius: BALL_RADIUS,
          speed: spd,
          attached: false,
          attachOffsetX: 0,
          pierce: world.activeTimers.pierce > 0,
          trail: [],
        });
      }
      break;
    }
  }
}

export function stepWorld(
  world: GameWorld,
  rawDt: number,
  input: StepInput,
  callbacks?: SimCallbacks,
): void {
  const dt = Math.min(Math.max(rawDt, 0), 0.05);

  if (world.phase === 'title') {
    stepAttractDemo(world, dt);
    return;
  }

  if (world.phase !== 'playing') {
    updateVisualPools(world, dt);
    return;
  }

  // Real-time visual pools & hitstop always tick in real dt
  updateVisualPools(world, dt);

  if (world.hitstopTimer > 0) {
    world.hitstopTimer = Math.max(0, world.hitstopTimer - dt);
    return;
  }

  world.stageElapsed += dt;
  world.totalElapsed += dt;

  // Paddle width interpolation & movement
  world.paddle.width += (world.paddle.targetWidth - world.paddle.width) * Math.min(1, dt * 12);
  const prevPaddleX = world.paddle.x;
  const halfW = world.paddle.width / 2;

  if (input.pointerX !== null) {
    const targetX = clamp(input.pointerX, halfW + 8, ARENA_WIDTH - halfW - 8);
    world.paddle.x += (targetX - world.paddle.x) * Math.min(1, dt * 26);
  } else if (input.moveDir !== 0) {
    const paddleSpeed = 620;
    world.paddle.x = clamp(
      world.paddle.x + input.moveDir * paddleSpeed * dt,
      halfW + 8,
      ARENA_WIDTH - halfW - 8,
    );
  }
  world.paddle.vx = dt > 0 ? (world.paddle.x - prevPaddleX) / dt : 0;

  // Power-up timers
  if (world.activeTimers.wide > 0) {
    world.activeTimers.wide = Math.max(0, world.activeTimers.wide - dt);
    if (world.activeTimers.wide === 0) {
      world.paddle.targetWidth = PADDLE_BASE_WIDTH;
    }
  }
  if (world.activeTimers.pierce > 0) {
    world.activeTimers.pierce = Math.max(0, world.activeTimers.pierce - dt);
    if (world.activeTimers.pierce === 0) {
      for (const b of world.balls) b.pierce = false;
    }
  }
  if (world.activeTimers.slow > 0) {
    world.activeTimers.slow = Math.max(0, world.activeTimers.slow - dt);
  }
  if (world.activeTimers.laser > 0) {
    world.activeTimers.laser = Math.max(0, world.activeTimers.laser - dt);
    world.laserCooldown -= dt;
    if (world.laserCooldown <= 0 || input.launchPressed) {
      world.laserCooldown = 0.44;
      const offset = world.paddle.width * 0.36;
      world.lasers.push(
        { id: world.nextEntityId++, x: world.paddle.x - offset, y: world.paddle.y - 12, vy: -680, active: true },
        { id: world.nextEntityId++, x: world.paddle.x + offset, y: world.paddle.y - 12, vy: -680, active: true },
      );
      callbacks?.onSound?.({ type: 'laser' });
    }
  }

  // Gently oscillate aim angle while ball is attached
  if (world.balls.some((b) => b.attached)) {
    world.aimAngle = Math.sin(world.stageElapsed * 2.1) * 0.46;
  }

  if (input.launchPressed) {
    launchAttachedBalls(world, callbacks);
  }

  // Update lasers
  for (const bolt of world.lasers) {
    if (!bolt.active) continue;
    bolt.y += bolt.vy * dt;
    if (bolt.y < 44) {
      bolt.active = false;
      continue;
    }
    for (const brick of world.bricks) {
      if (brick.hp <= 0) continue;
      if (
        bolt.x >= brick.x &&
        bolt.x <= brick.x + brick.width &&
        bolt.y >= brick.y &&
        bolt.y <= brick.y + brick.height
      ) {
        bolt.active = false;
        applyBrickDamage(world, brick, 1, callbacks);
        break;
      }
    }
  }
  if (world.lasers.length > 0) {
    world.lasers = world.lasers.filter((l) => l.active);
  }

  // Update power-up drops
  for (const drop of world.powerUps) {
    drop.y += drop.vy * dt;
    const hitPaddle =
      drop.x + drop.width / 2 >= world.paddle.x - halfW &&
      drop.x - drop.width / 2 <= world.paddle.x + halfW &&
      drop.y + drop.height / 2 >= world.paddle.y - PADDLE_HEIGHT / 2 &&
      drop.y - drop.height / 2 <= world.paddle.y + PADDLE_HEIGHT / 2;

    if (hitPaddle) {
      activatePowerUp(world, drop.kind, callbacks);
      drop.y = ARENA_HEIGHT + 100;
    }
  }
  world.powerUps = world.powerUps.filter((d) => d.y < ARENA_HEIGHT + 30);

  // Update balls with sub-stepping
  const targetSpeed = getTargetBallSpeed(world);
  const survivingBalls = [];

  for (const ball of world.balls) {
    if (ball.attached) {
      ball.x = clamp(world.paddle.x + ball.attachOffsetX, ball.radius + 8, ARENA_WIDTH - ball.radius - 8);
      ball.y = world.paddle.y - PADDLE_HEIGHT / 2 - ball.radius - 1;
      ball.trail.length = 0;
      survivingBalls.push(ball);
      continue;
    }

    normalizeBallVelocity(ball, targetSpeed);
    ball.trail.unshift({ x: ball.x, y: ball.y });
    if (ball.trail.length > 8) ball.trail.pop();

    const steps = Math.max(1, Math.ceil((targetSpeed * dt) / (ball.radius * 0.55)));
    const subDt = dt / steps;
    let lost = false;

    for (let s = 0; s < steps; s++) {
      ball.x += ball.vx * subDt;
      ball.y += ball.vy * subDt;

      // Left / Right walls
      if (ball.x - ball.radius <= 6) {
        ball.x = 6 + ball.radius;
        ball.vx = Math.abs(ball.vx);
        callbacks?.onSound?.({ type: 'wall' });
      } else if (ball.x + ball.radius >= ARENA_WIDTH - 6) {
        ball.x = ARENA_WIDTH - 6 - ball.radius;
        ball.vx = -Math.abs(ball.vx);
        callbacks?.onSound?.({ type: 'wall' });
      }

      // Top wall (below top frame border y=44)
      if (ball.y - ball.radius <= 44) {
        ball.y = 44 + ball.radius;
        ball.vy = Math.abs(ball.vy);
        callbacks?.onSound?.({ type: 'wall' });
      }

      // Paddle collision (only when descending)
      if (ball.vy > 0) {
        const pTop = world.paddle.y - PADDLE_HEIGHT / 2;
        const pBottom = world.paddle.y + PADDLE_HEIGHT / 2;
        const pLeft = world.paddle.x - halfW;
        const pRight = world.paddle.x + halfW;

        const closestX = clamp(ball.x, pLeft, pRight);
        const closestY = clamp(ball.y, pTop, pBottom);
        const dx = ball.x - closestX;
        const dy = ball.y - closestY;

        if (dx * dx + dy * dy <= ball.radius * ball.radius) {
          const hitNorm = clamp((ball.x - world.paddle.x) / halfW, -1, 1);
          const maxAngle = (66 * Math.PI) / 180;
          const spinOffset = clamp(world.paddle.vx / 1400, -0.18, 0.18);
          const bounceAngle = clamp(hitNorm * maxAngle + spinOffset, -1.2, 1.2);

          ball.vx = Math.sin(bounceAngle) * targetSpeed;
          ball.vy = -Math.cos(bounceAngle) * targetSpeed;
          ball.y = pTop - ball.radius - 0.5;
          world.combo = 0;
          world.paddle.hitRecoil = 1;
          callbacks?.onSound?.({ type: 'paddle' });

          for (let i = 0; i < 6; i++) {
            spawnParticle(world, {
              x: ball.x,
              y: pTop,
              vx: (nextRandom(world) - 0.5) * 140,
              vy: -40 - nextRandom(world) * 80,
              size: 3,
              color: '#F8FAFC',
              maxLife: 0.24,
              gravity: 220,
            });
          }
        }
      }

      // Brick collisions
      for (const brick of world.bricks) {
        if (brick.hp <= 0) continue;
        const closestX = clamp(ball.x, brick.x, brick.x + brick.width);
        const closestY = clamp(ball.y, brick.y, brick.y + brick.height);
        const dx = ball.x - closestX;
        const dy = ball.y - closestY;

        if (dx * dx + dy * dy <= ball.radius * ball.radius) {
          const wasOneHp = brick.hp <= 1 && brick.kind !== 'solid';
          applyBrickDamage(world, brick, 1, callbacks);

          const shouldBounce = !(ball.pierce && wasOneHp);
          if (shouldBounce) {
            const overlapLeft = ball.x + ball.radius - brick.x;
            const overlapRight = brick.x + brick.width - (ball.x - ball.radius);
            const overlapTop = ball.y + ball.radius - brick.y;
            const overlapBottom = brick.y + brick.height - (ball.y - ball.radius);
            const minOverlapX = Math.min(overlapLeft, overlapRight);
            const minOverlapY = Math.min(overlapTop, overlapBottom);

            if (minOverlapX < minOverlapY) {
              ball.vx = overlapLeft < overlapRight ? -Math.abs(ball.vx) : Math.abs(ball.vx);
              ball.x += overlapLeft < overlapRight ? -minOverlapX : minOverlapX;
            } else {
              ball.vy = overlapTop < overlapBottom ? -Math.abs(ball.vy) : Math.abs(ball.vy);
              ball.y += overlapTop < overlapBottom ? -minOverlapY : minOverlapY;
            }
            normalizeBallVelocity(ball, targetSpeed);
            break;
          }
        }
      }

      // Bottom out check
      if (ball.y - ball.radius > ARENA_HEIGHT + 10) {
        lost = true;
        break;
      }
    }

    if (!lost) {
      survivingBalls.push(ball);
    }
  }

  world.balls = survivingBalls;

  // Check if all balls lost
  if (world.balls.length === 0) {
    world.lives -= 1;
    world.combo = 0;
    world.activeTimers = { wide: 0, pierce: 0, laser: 0, slow: 0 };
    world.paddle.targetWidth = PADDLE_BASE_WIDTH;
    world.powerUps = [];
    world.lasers = [];
    world.trauma = Math.min(1, world.trauma + 0.55);

    if (world.lives <= 0) {
      world.lives = 0;
      world.phase = 'gameover';
      world.victory = false;
      callbacks?.onSound?.({ type: 'game_over' });
    } else {
      callbacks?.onSound?.({ type: 'life_lost' });
      attachFreshBall(world);
    }
    callbacks?.onHudSync?.(getHudSnapshot(world));
    return;
  }

  // Check stage clear
  const remainingBreakable = world.bricks.some((b) => b.kind !== 'solid' && b.hp > 0);
  if (!remainingBreakable) {
    if (world.stage >= LEVELS.length) {
      world.phase = 'gameover';
      world.victory = true;
      world.score += 1000 * world.lives;
      if (world.score > world.bestScore) {
        world.bestScore = world.score;
      }
      callbacks?.onSound?.({ type: 'victory' });
    } else {
      world.phase = 'stage_clear';
      world.score += 500;
      if (world.score > world.bestScore) {
        world.bestScore = world.score;
      }
      callbacks?.onSound?.({ type: 'stage_clear' });
    }
    callbacks?.onHudSync?.(getHudSnapshot(world));
    return;
  }

  callbacks?.onHudSync?.(getHudSnapshot(world));
}

function stepAttractDemo(world: GameWorld, dt: number): void {
  updateVisualPools(world, dt);

  const ball = world.balls[0];
  if (!ball) {
    attachFreshBall(world);
    if (world.balls[0]) {
      world.balls[0].attached = false;
      world.balls[0].vx = 180;
      world.balls[0].vy = -340;
    }
    return;
  }

  // Auto-follow paddle with gentle lag
  const halfW = world.paddle.width / 2;
  const targetX = clamp(ball.x, halfW + 12, ARENA_WIDTH - halfW - 12);
  world.paddle.x += (targetX - world.paddle.x) * Math.min(1, dt * 8.5);

  const spd = BASE_BALL_SPEED * 0.85;
  normalizeBallVelocity(ball, spd);
  ball.trail.unshift({ x: ball.x, y: ball.y });
  if (ball.trail.length > 7) ball.trail.pop();

  ball.x += ball.vx * dt;
  ball.y += ball.vy * dt;

  if (ball.x - ball.radius <= 6) {
    ball.x = 6 + ball.radius;
    ball.vx = Math.abs(ball.vx);
  } else if (ball.x + ball.radius >= ARENA_WIDTH - 6) {
    ball.x = ARENA_WIDTH - 6 - ball.radius;
    ball.vx = -Math.abs(ball.vx);
  }

  if (ball.y - ball.radius <= 44) {
    ball.y = 44 + ball.radius;
    ball.vy = Math.abs(ball.vy);
  }

  if (ball.vy > 0 && ball.y + ball.radius >= world.paddle.y - PADDLE_HEIGHT / 2) {
    if (Math.abs(ball.x - world.paddle.x) <= halfW + ball.radius) {
      const hitNorm = clamp((ball.x - world.paddle.x) / halfW, -0.85, 0.85);
      const ang = hitNorm * 0.95;
      ball.vx = Math.sin(ang) * spd;
      ball.vy = -Math.cos(ang) * spd;
      ball.y = world.paddle.y - PADDLE_HEIGHT / 2 - ball.radius - 1;
      world.paddle.hitRecoil = 0.8;
    }
  }

  // Reset ball cleanly if it ever slips below
  if (ball.y > ARENA_HEIGHT) {
    ball.x = world.paddle.x;
    ball.y = world.paddle.y - 30;
    ball.vx = 160;
    ball.vy = -340;
  }

  // Bounce off attract bricks without permanently emptying the stage
  for (const brick of world.bricks) {
    if (brick.hp <= 0) continue;
    const closestX = clamp(ball.x, brick.x, brick.x + brick.width);
    const closestY = clamp(ball.y, brick.y, brick.y + brick.height);
    const dx = ball.x - closestX;
    const dy = ball.y - closestY;
    if (dx * dx + dy * dy <= ball.radius * ball.radius) {
      brick.hitFlash = 0.14;
      emitBrickBurst(world, brick, false);
      const overlapLeft = ball.x + ball.radius - brick.x;
      const overlapRight = brick.x + brick.width - (ball.x - ball.radius);
      const overlapTop = ball.y + ball.radius - brick.y;
      const overlapBottom = brick.y + brick.height - (ball.y - ball.radius);
      if (Math.min(overlapLeft, overlapRight) < Math.min(overlapTop, overlapBottom)) {
        ball.vx = -ball.vx;
      } else {
        ball.vy = -ball.vy;
      }
      break;
    }
  }
}
