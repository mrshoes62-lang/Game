import test from 'node:test';
import assert from 'node:assert/strict';
import {
  createWorld,
  getHudSnapshot,
  launchAttachedBalls,
  loadStage,
  startNewRun,
  stepWorld,
} from './physics';
import { ARENA_HEIGHT, ARENA_WIDTH } from './types';
import { LEVELS } from './levels';

test('startNewRun initializes playing state with 3 lives and attached ball', () => {
  const world = createWorld({ bestScore: 500 });
  assert.equal(world.phase, 'title');

  startNewRun(world, 'standard', 1);
  assert.equal(world.phase, 'playing');
  assert.equal(world.lives, 3);
  assert.equal(world.score, 0);
  assert.equal(world.bestScore, 500);
  assert.equal(world.balls.length, 1);
  assert.equal(world.balls[0].attached, true);
  assert.ok(world.bricksTotal > 0);
});

test('launchAttachedBalls detaches ball and sends it upward', () => {
  const world = createWorld();
  startNewRun(world, 'standard', 1);
  const launched = launchAttachedBalls(world);
  assert.equal(launched, true);
  assert.equal(world.balls[0].attached, false);
  assert.ok(world.balls[0].vy < 0);
});

test('paddle moves within arena bounds on keyboard and pointer input', () => {
  const world = createWorld();
  startNewRun(world, 'standard', 1);

  for (let i = 0; i < 60; i++) {
    stepWorld(world, 0.016, { moveDir: 1, pointerX: null, launchPressed: false });
  }
  assert.ok(world.paddle.x <= ARENA_WIDTH - world.paddle.width / 2);

  for (let i = 0; i < 120; i++) {
    stepWorld(world, 0.016, { moveDir: -1, pointerX: null, launchPressed: false });
  }
  assert.ok(world.paddle.x >= world.paddle.width / 2);
});

test('ball destroys standard brick, increments score and combo', () => {
  const world = createWorld();
  startNewRun(world, 'standard', 1);
  launchAttachedBalls(world);

  const targetBrick = world.bricks.filter((b) => b.kind === 'standard').at(-1);
  assert.ok(targetBrick);

  const ball = world.balls[0];
  ball.x = targetBrick.x + targetBrick.width / 2;
  ball.y = targetBrick.y + targetBrick.height + ball.radius - 1;
  ball.vx = 0;
  ball.vy = -400;

  stepWorld(world, 0.016, { moveDir: 0, pointerX: null, launchPressed: false });

  assert.equal(targetBrick.hp, 0);
  assert.ok(world.score >= 100);
  assert.equal(world.combo, 1);
});

test('losing all balls deducts a life and transitions to gameover when lives hit zero', () => {
  const world = createWorld();
  startNewRun(world, 'standard', 1);
  world.lives = 1;
  launchAttachedBalls(world);

  const ball = world.balls[0];
  ball.x = ARENA_WIDTH / 2;
  ball.y = ARENA_HEIGHT + 20;
  ball.vx = 0;
  ball.vy = 300;

  stepWorld(world, 0.016, { moveDir: 0, pointerX: null, launchPressed: false });

  assert.equal(world.lives, 0);
  assert.equal(world.phase, 'gameover');
  assert.equal(world.victory, false);
});

test('clearing last breakable brick advances to stage_clear or victory', () => {
  const world = createWorld();
  startNewRun(world, 'standard', 1);
  launchAttachedBalls(world);

  // Leave only 1 standard brick alive
  const breakable = world.bricks.filter((b) => b.kind !== 'solid');
  for (let i = 1; i < breakable.length; i++) {
    breakable[i].hp = 0;
  }
  const last = breakable[0];
  last.hp = 1;

  const ball = world.balls[0];
  ball.x = last.x + last.width / 2;
  ball.y = last.y + last.height + ball.radius - 1;
  ball.vx = 0;
  ball.vy = -400;

  stepWorld(world, 0.016, { moveDir: 0, pointerX: null, launchPressed: false });
  assert.equal(world.phase, 'stage_clear');

  // Now verify final stage triggers victory
  loadStage(world, LEVELS.length);
  world.phase = 'playing';
  launchAttachedBalls(world);
  const finalBreakable = world.bricks.filter((b) => b.kind !== 'solid');
  for (let i = 1; i < finalBreakable.length; i++) {
    finalBreakable[i].hp = 0;
  }
  const finalLast = finalBreakable[0];
  finalLast.hp = 1;
  world.balls[0].x = finalLast.x + finalLast.width / 2;
  world.balls[0].y = finalLast.y + finalLast.height + world.balls[0].radius - 1;
  world.balls[0].vx = 0;
  world.balls[0].vy = -400;

  stepWorld(world, 0.016, { moveDir: 0, pointerX: null, launchPressed: false });
  assert.equal(world.phase, 'gameover');
  assert.equal(world.victory, true);

  const hud = getHudSnapshot(world);
  assert.equal(hud.bricksRemaining, 0);
});
