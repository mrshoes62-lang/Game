import {
  ARENA_HEIGHT,
  ARENA_WIDTH,
  Brick,
  GameWorld,
  PowerUpKind,
} from './types';

const POWERUP_VISUALS: Record<PowerUpKind, { color: string; rim: string; symbol: string }> = {
  wide: { color: '#2563EB', rim: '#93C5FD', symbol: '↔' },
  multiball: { color: '#059669', rim: '#6EE7B7', symbol: '×3' },
  pierce: { color: '#D97706', rim: '#FDE68A', symbol: '⚡' },
  laser: { color: '#E11D48', rim: '#FDA4AF', symbol: '▲' },
  slow: { color: '#7C3AED', rim: '#C4B5FD', symbol: '⧗' },
};

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
): void {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.lineTo(x + w - radius, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + radius);
  ctx.lineTo(x + w, y + h - radius);
  ctx.quadraticCurveTo(x + w, y + h, x + w - radius, y + h);
  ctx.lineTo(x + radius, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - radius);
  ctx.lineTo(x, y + radius);
  ctx.quadraticCurveTo(x, y, x + radius, y);
  ctx.closePath();
}

function drawBrick(ctx: CanvasRenderingContext2D, brick: Brick, timeSec: number): void {
  const { x, y, width, height, kind, hp, maxHp, color, highlightColor, hitFlash } = brick;

  ctx.save();
  drawRoundedRect(ctx, x, y, width, height, 4);
  ctx.fillStyle = hitFlash > 0 ? '#F8FAFC' : color;
  ctx.fill();

  // Top bevel specular highlight
  if (hitFlash <= 0) {
    ctx.fillStyle = 'rgba(255, 255, 255, 0.22)';
    ctx.fillRect(x + 2, y + 1.5, width - 4, 4);

    // Bottom edge depth shadow
    ctx.fillStyle = 'rgba(0, 0, 0, 0.32)';
    ctx.fillRect(x + 2, y + height - 4, width - 4, 3);
  }

  // Border outline
  ctx.lineWidth = 1;
  ctx.strokeStyle = hitFlash > 0 ? '#FFFFFF' : 'rgba(255, 255, 255, 0.14)';
  ctx.stroke();

  // Kind-specific visual cues (never hue-only!)
  if (kind === 'solid') {
    ctx.save();
    ctx.beginPath();
    drawRoundedRect(ctx, x + 2, y + 2, width - 4, height - 4, 2);
    ctx.clip();
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.22)';
    ctx.lineWidth = 2;
    for (let sx = -height; sx < width + height; sx += 10) {
      ctx.beginPath();
      ctx.moveTo(x + sx, y + height);
      ctx.lineTo(x + sx + height, y);
      ctx.stroke();
    }
    ctx.restore();
  } else if (kind === 'explosive' && hitFlash <= 0) {
    const pulse = 0.65 + 0.35 * Math.sin(timeSec * 6);
    const cx = x + width / 2;
    const cy = y + height / 2;
    ctx.fillStyle = `rgba(254, 240, 138, ${pulse})`;
    ctx.beginPath();
    ctx.moveTo(cx, cy - 6);
    ctx.lineTo(cx + 7, cy);
    ctx.lineTo(cx, cy + 6);
    ctx.lineTo(cx - 7, cy);
    ctx.closePath();
    ctx.fill();
  } else if ((kind === 'armored' || kind === 'titanium') && hitFlash <= 0) {
    // Small rivet dots at corners
    ctx.fillStyle = highlightColor;
    ctx.fillRect(x + 4, y + 4, 2.5, 2.5);
    ctx.fillRect(x + width - 6.5, y + 4, 2.5, 2.5);

    // Damage cracks when hp < maxHp
    if (hp < maxHp) {
      ctx.strokeStyle = 'rgba(15, 23, 42, 0.85)';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(x + width * 0.28, y + 2);
      ctx.lineTo(x + width * 0.42, y + height * 0.52);
      ctx.lineTo(x + width * 0.34, y + height - 2);
      if (maxHp - hp >= 2) {
        ctx.moveTo(x + width * 0.68, y + 2);
        ctx.lineTo(x + width * 0.56, y + height * 0.48);
        ctx.lineTo(x + width * 0.72, y + height - 2);
      }
      ctx.stroke();
    }
  }

  ctx.restore();
}

export function renderWorld(
  ctx: CanvasRenderingContext2D,
  world: GameWorld,
  timeSec: number,
): void {
  ctx.save();

  // Camera trauma shake
  if (world.trauma > 0.01) {
    const shake = world.trauma * world.trauma * 9;
    const ox = Math.sin(timeSec * 57.3) * shake;
    const oy = Math.cos(timeSec * 43.1) * shake;
    ctx.translate(ox, oy);
  }

  // Arena backdrop
  const bgGrad = ctx.createLinearGradient(0, 0, 0, ARENA_HEIGHT);
  bgGrad.addColorStop(0, '#0B101B');
  bgGrad.addColorStop(1, '#101829');
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, ARENA_WIDTH, ARENA_HEIGHT);

  // Architectural subtle grid lines
  ctx.strokeStyle = 'rgba(148, 163, 184, 0.045)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  for (let gx = 40; gx < ARENA_WIDTH; gx += 40) {
    ctx.moveTo(gx, 44);
    ctx.lineTo(gx, ARENA_HEIGHT);
  }
  for (let gy = 84; gy < ARENA_HEIGHT; gy += 40) {
    ctx.moveTo(6, gy);
    ctx.lineTo(ARENA_WIDTH - 6, gy);
  }
  ctx.stroke();

  // Arena structural frame rails (left, right, top ceiling)
  ctx.fillStyle = '#1E293B';
  ctx.fillRect(0, 0, 6, ARENA_HEIGHT);
  ctx.fillRect(ARENA_WIDTH - 6, 0, 6, ARENA_HEIGHT);
  ctx.fillRect(0, 38, ARENA_WIDTH, 6);

  ctx.fillStyle = '#334155';
  ctx.fillRect(0, 42, ARENA_WIDTH, 2);

  // Subtle top zone strip inside canvas ceiling
  ctx.fillStyle = '#0F172A';
  ctx.fillRect(0, 0, ARENA_WIDTH, 38);

  if (world.phase === 'playing') {
    ctx.fillStyle = 'rgba(203, 213, 225, 0.88)';
    ctx.font = '500 12px "Noto Sans TC", sans-serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(`STAGE ${world.stage} · ${world.stageName}`, 18, 20);

    const activeTimersText: string[] = [];
    if (world.activeTimers.wide > 0) activeTimersText.push(`加寬 ${world.activeTimers.wide.toFixed(0)}s`);
    if (world.activeTimers.pierce > 0) activeTimersText.push(`穿透 ${world.activeTimers.pierce.toFixed(0)}s`);
    if (world.activeTimers.laser > 0) activeTimersText.push(`雷射 ${world.activeTimers.laser.toFixed(0)}s`);
    if (world.activeTimers.slow > 0) activeTimersText.push(`緩速 ${world.activeTimers.slow.toFixed(0)}s`);

    if (activeTimersText.length > 0) {
      ctx.fillStyle = '#FBBF24';
      ctx.textAlign = 'center';
      ctx.fillText(activeTimersText.join(' · '), ARENA_WIDTH / 2, 20);
    }

    const remaining = world.bricks.filter((b) => b.kind !== 'solid' && b.hp > 0).length;
    ctx.fillStyle = 'rgba(203, 213, 225, 0.88)';
    ctx.textAlign = 'right';
    ctx.fillText(`剩餘磚塊 ${remaining} / ${world.bricksTotal}`, ARENA_WIDTH - 18, 20);
  }

  // Bricks
  for (const brick of world.bricks) {
    if (brick.hp <= 0) continue;
    drawBrick(ctx, brick, timeSec);
  }

  // Power-up capsules
  for (const drop of world.powerUps) {
    const vis = POWERUP_VISUALS[drop.kind];
    const rx = drop.x - drop.width / 2;
    const ry = drop.y - drop.height / 2;
    ctx.save();
    drawRoundedRect(ctx, rx, ry, drop.width, drop.height, 9);
    ctx.fillStyle = vis.color;
    ctx.fill();
    ctx.lineWidth = 1.5;
    ctx.strokeStyle = vis.rim;
    ctx.stroke();

    ctx.fillStyle = '#FFFFFF';
    ctx.font = '700 11px "JetBrains Mono", monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(vis.symbol, drop.x, drop.y + 0.5);
    ctx.restore();
  }

  // Laser bolts
  for (const bolt of world.lasers) {
    if (!bolt.active) continue;
    ctx.fillStyle = '#FDA4AF';
    ctx.fillRect(bolt.x - 2, bolt.y - 10, 4, 16);
    ctx.fillStyle = '#F43F5E';
    ctx.fillRect(bolt.x - 1, bolt.y - 12, 2, 18);
  }

  // Aim trajectory guide when ball is attached
  if (world.phase === 'playing') {
    for (const ball of world.balls) {
      if (!ball.attached) continue;
      ctx.save();
      ctx.strokeStyle = 'rgba(248, 250, 252, 0.42)';
      ctx.lineWidth = 2;
      ctx.setLineDash([5, 6]);
      ctx.beginPath();
      ctx.moveTo(ball.x, ball.y);
      const len = 84;
      ctx.lineTo(
        ball.x + Math.sin(world.aimAngle) * len,
        ball.y - Math.cos(world.aimAngle) * len,
      );
      ctx.stroke();
      ctx.restore();

      if (world.stageElapsed < 8) {
        ctx.save();
        ctx.fillStyle = 'rgba(226, 232, 240, 0.78)';
        ctx.font = '500 13px "Noto Sans TC", sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('按空白鍵或點擊畫面發球', ARENA_WIDTH / 2, world.paddle.y - 54);
        ctx.restore();
      }
    }
  }

  // Paddle
  const p = world.paddle;
  const recoilY = p.hitRecoil * 3.5;
  const px = p.x - p.width / 2;
  const py = p.y - p.height / 2 + recoilY;
  ctx.save();
  drawRoundedRect(ctx, px, py, p.width, p.height, 8);
  const paddleGrad = ctx.createLinearGradient(px, py, px, py + p.height);
  paddleGrad.addColorStop(0, '#E2E8F0');
  paddleGrad.addColorStop(0.5, '#94A3B8');
  paddleGrad.addColorStop(1, '#475569');
  ctx.fillStyle = paddleGrad;
  ctx.fill();

  // Accent end caps
  const capColor =
    world.activeTimers.laser > 0
      ? '#F43F5E'
      : world.activeTimers.wide > 0
        ? '#3B82F6'
        : '#F59E0B';
  ctx.fillStyle = capColor;
  drawRoundedRect(ctx, px, py, 14, p.height, 6);
  ctx.fill();
  drawRoundedRect(ctx, px + p.width - 14, py, 14, p.height, 6);
  ctx.fill();

  // Center core accent line
  ctx.fillStyle = 'rgba(255,255,255,0.45)';
  ctx.fillRect(p.x - p.width * 0.22, py + 4, p.width * 0.44, 3);

  // Laser cannons when active
  if (world.activeTimers.laser > 0) {
    const offset = p.width * 0.36;
    ctx.fillStyle = '#FB7185';
    ctx.fillRect(p.x - offset - 3, py - 6, 6, 6);
    ctx.fillRect(p.x + offset - 3, py - 6, 6, 6);
  }
  ctx.restore();

  // Balls & trails
  for (const ball of world.balls) {
    for (let i = ball.trail.length - 1; i >= 0; i--) {
      const t = ball.trail[i];
      const frac = 1 - (i + 1) / (ball.trail.length + 1);
      ctx.beginPath();
      ctx.arc(t.x, t.y, ball.radius * (0.45 + frac * 0.4), 0, Math.PI * 2);
      ctx.fillStyle = ball.pierce
        ? `rgba(245, 158, 11, ${frac * 0.35})`
        : `rgba(226, 232, 240, ${frac * 0.22})`;
      ctx.fill();
    }

    ctx.beginPath();
    ctx.arc(ball.x, ball.y, ball.radius, 0, Math.PI * 2);
    ctx.fillStyle = ball.pierce ? '#FBBF24' : '#F8FAFC';
    ctx.fill();
    ctx.lineWidth = 1.5;
    ctx.strokeStyle = ball.pierce ? '#F59E0B' : '#94A3B8';
    ctx.stroke();

    // Specular highlight dot
    ctx.beginPath();
    ctx.arc(ball.x - 2.3, ball.y - 2.3, 2.2, 0, Math.PI * 2);
    ctx.fillStyle = '#FFFFFF';
    ctx.fill();
  }

  // Particles
  for (const pt of world.particles) {
    if (!pt.active) continue;
    ctx.save();
    ctx.globalAlpha = Math.max(0, pt.alpha);
    ctx.translate(pt.x, pt.y);
    ctx.rotate(pt.rotation);
    ctx.fillStyle = pt.color;
    if (pt.shape === 'shard') {
      ctx.beginPath();
      ctx.moveTo(-pt.size, -pt.size * 0.5);
      ctx.lineTo(pt.size, 0);
      ctx.lineTo(-pt.size * 0.4, pt.size * 0.7);
      ctx.closePath();
      ctx.fill();
    } else {
      ctx.fillRect(-pt.size / 2, -pt.size / 2, pt.size, pt.size);
    }
    ctx.restore();
  }

  // Floating Score Popups
  for (const ft of world.floatingTexts) {
    if (!ft.active) continue;
    const alpha = Math.max(0, 1 - ft.life / ft.maxLife);
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.font = `700 ${Math.round(13 * ft.scale)}px "JetBrains Mono", monospace`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.lineWidth = 3;
    ctx.strokeStyle = 'rgba(9, 13, 22, 0.9)';
    ctx.strokeText(ft.text, ft.x, ft.y);
    ctx.fillStyle = ft.color;
    ctx.fillText(ft.text, ft.x, ft.y);
    ctx.restore();
  }

  ctx.restore();
}
