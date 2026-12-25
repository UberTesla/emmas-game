import { GAME_CONFIG } from './simulation';
import type { GameState, Obstacle } from './types';

export interface Camera {
  scale: number;
  worldWidth: number;
  worldHeight: number;
  waterScreenY: number;
}

export interface SwipeCue {
  x: number;
  y: number;
  action: 'jump' | 'dive';
  age: number;
  duration: number;
}

export interface RenderOptions {
  reducedMotion: boolean;
  swipeCue?: SwipeCue | null;
}

export function computeCamera(width: number, height: number): Camera {
  const safeW = Math.max(1, width);
  const safeH = Math.max(1, height);
  const scale = Math.min(safeW / 580, safeH / 460);
  const worldWidth = safeW / scale;
  const worldHeight = safeH / scale;
  const minWater = 195 * scale;
  const maxWater = Math.max(minWater, safeH - 155 * scale);
  const rawWater = safeH * 0.54;
  const waterScreenY = Math.min(maxWater, Math.max(minWater, rawWater));

  return { scale, worldWidth, worldHeight, waterScreenY };
}

function drawRoundedCloud(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  size: number,
): void {
  ctx.beginPath();
  ctx.arc(x, y, size * 0.56, 0, Math.PI * 2);
  ctx.arc(x + size * 0.52, y - size * 0.16, size * 0.68, 0, Math.PI * 2);
  ctx.arc(x + size * 1.15, y + size * 0.02, size * 0.52, 0, Math.PI * 2);
  ctx.arc(x + size * 0.62, y + size * 0.18, size * 0.58, 0, Math.PI * 2);
  ctx.fill();
}

function drawSkyAndScenery(
  ctx: CanvasRenderingContext2D,
  state: GameState,
  cam: Camera,
  options: RenderOptions,
): void {
  const { worldWidth, waterScreenY, scale } = cam;
  const skyHeight = waterScreenY / scale + 6;
  const scrollDist = options.reducedMotion ? state.distance * 0.15 : state.distance;

  // Warm sunlit sky gradient
  const skyGrad = ctx.createLinearGradient(0, -skyHeight, 0, 8);
  skyGrad.addColorStop(0, '#78c3dc');
  skyGrad.addColorStop(0.55, '#bfe6ee');
  skyGrad.addColorStop(1, '#faefd6');
  ctx.fillStyle = skyGrad;
  ctx.fillRect(-10, -skyHeight - 10, worldWidth + 20, skyHeight + 24);

  // Soft sun & halo
  const sunX = Math.min(worldWidth - 78, worldWidth * 0.78);
  const sunY = -skyHeight * 0.68;
  const halo = ctx.createRadialGradient(sunX, sunY, 12, sunX, sunY, 96);
  halo.addColorStop(0, 'rgba(255, 248, 214, 0.95)');
  halo.addColorStop(0.35, 'rgba(255, 236, 173, 0.42)');
  halo.addColorStop(1, 'rgba(255, 236, 173, 0)');
  ctx.fillStyle = halo;
  ctx.beginPath();
  ctx.arc(sunX, sunY, 96, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#fff5cf';
  ctx.beginPath();
  ctx.arc(sunX, sunY, 27, 0, Math.PI * 2);
  ctx.fill();

  // Gently drifting storybook clouds
  ctx.fillStyle = 'rgba(255, 253, 246, 0.84)';
  const cloudWrap = worldWidth + 220;
  const cloudDrift = scrollDist * 0.055;
  const clouds = [
    { base: 90, y: -skyHeight * 0.72, size: 22 },
    { base: 310, y: -skyHeight * 0.56, size: 28 },
    { base: 540, y: -skyHeight * 0.78, size: 19 },
    { base: 760, y: -skyHeight * 0.62, size: 24 },
  ];
  for (const c of clouds) {
    const cx = (((c.base - cloudDrift) % cloudWrap) + cloudWrap) % cloudWrap - 110;
    drawRoundedCloud(ctx, cx, c.y, c.size);
  }

  // Far mountain ridge
  const farSpan = 340;
  const farOffset = scrollDist * 0.09;
  const farStart = -((farOffset % farSpan) + farSpan) % farSpan - farSpan;
  ctx.fillStyle = '#89b4b8';
  ctx.beginPath();
  ctx.moveTo(-20, 4);
  for (let x = farStart; x < worldWidth + farSpan; x += farSpan) {
    ctx.lineTo(x + farSpan * 0.2, -98);
    ctx.quadraticCurveTo(x + farSpan * 0.34, -124, x + farSpan * 0.48, -94);
    ctx.lineTo(x + farSpan * 0.74, -56);
    ctx.quadraticCurveTo(x + farSpan * 0.88, -74, x + farSpan, -42);
  }
  ctx.lineTo(worldWidth + 20, 4);
  ctx.closePath();
  ctx.fill();

  // Near rolling green hills
  const nearSpan = 280;
  const nearOffset = scrollDist * 0.18;
  const nearStart = -((nearOffset % nearSpan) + nearSpan) % nearSpan - nearSpan;
  ctx.fillStyle = '#6d9c76';
  ctx.beginPath();
  ctx.moveTo(-20, 4);
  for (let x = nearStart; x < worldWidth + nearSpan; x += nearSpan) {
    ctx.quadraticCurveTo(x + nearSpan * 0.28, -72, x + nearSpan * 0.56, -44);
    ctx.quadraticCurveTo(x + nearSpan * 0.82, -18, x + nearSpan, -48);
  }
  ctx.lineTo(worldWidth + 20, 4);
  ctx.closePath();
  ctx.fill();

  // Pine treeline along the far bank
  const treeSpan = 88;
  const treeOffset = scrollDist * 0.32;
  const treeStart = -((treeOffset % treeSpan) + treeSpan) % treeSpan - treeSpan;
  for (let x = treeStart, idx = 0; x < worldWidth + treeSpan; x += treeSpan, idx += 1) {
    const h = 38 + ((idx * 19) % 24);
    const trunkH = 9;
    const baseY = -12;
    const tx = x + ((idx * 31) % 24);

    ctx.fillStyle = '#6c4d35';
    ctx.fillRect(tx - 2.5, baseY - trunkH, 5, trunkH + 4);

    ctx.fillStyle = idx % 2 === 0 ? '#3e6e4e' : '#356046';
    ctx.beginPath();
    ctx.moveTo(tx, baseY - trunkH - h);
    ctx.lineTo(tx - 15, baseY - trunkH - h * 0.36);
    ctx.lineTo(tx + 15, baseY - trunkH - h * 0.36);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = idx % 2 === 0 ? '#497d58' : '#3e6e4e';
    ctx.beginPath();
    ctx.moveTo(tx, baseY - trunkH - h * 0.7);
    ctx.lineTo(tx - 19, baseY - trunkH);
    ctx.lineTo(tx + 19, baseY - trunkH);
    ctx.closePath();
    ctx.fill();
  }

  // Far grassy riverbank strip
  const bankGrad = ctx.createLinearGradient(0, -18, 0, 2);
  bankGrad.addColorStop(0, '#78ab64');
  bankGrad.addColorStop(1, '#58894c');
  ctx.fillStyle = bankGrad;
  ctx.fillRect(-10, -16, worldWidth + 20, 18);

  // Warm riverbank pebbles edge
  ctx.fillStyle = '#c9b38f';
  const pebbleSpan = 64;
  const pebbleStart = -((scrollDist * 0.38) % pebbleSpan) - pebbleSpan;
  for (let x = pebbleStart, i = 0; x < worldWidth + pebbleSpan; x += pebbleSpan, i += 1) {
    ctx.beginPath();
    ctx.ellipse(x + 18, -3, 12 + (i % 3) * 3, 4.5, 0, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawRiverBody(
  ctx: CanvasRenderingContext2D,
  state: GameState,
  cam: Camera,
  options: RenderOptions,
  waterDepth: number,
): void {
  const { worldWidth } = cam;
  const scrollDist = options.reducedMotion ? state.distance * 0.25 : state.distance;

  // Main turquoise-to-deep-teal river gradient (bright open dive lane mid-depth)
  const riverGrad = ctx.createLinearGradient(0, 0, 0, waterDepth);
  riverGrad.addColorStop(0, '#2ea4ae');
  riverGrad.addColorStop(0.32, '#1f8798');
  riverGrad.addColorStop(0.75, '#13596b');
  riverGrad.addColorStop(1, '#0d3948');
  ctx.fillStyle = riverGrad;
  ctx.fillRect(-10, -2, worldWidth + 20, waterDepth + 14);

  // Soft diagonal underwater sun shafts fading smoothly into the depths
  ctx.save();
  const rayGrad = ctx.createLinearGradient(0, 0, 0, waterDepth * 0.9);
  rayGrad.addColorStop(0, 'rgba(218, 249, 252, 0.15)');
  rayGrad.addColorStop(0.55, 'rgba(218, 249, 252, 0.06)');
  rayGrad.addColorStop(1, 'rgba(218, 249, 252, 0)');
  ctx.fillStyle = rayGrad;
  const raySpan = 190;
  const rayStart = -((scrollDist * 0.16) % raySpan) - raySpan;
  for (let x = rayStart; x < worldWidth + raySpan; x += raySpan) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x + 36, 0);
    ctx.lineTo(x - 16, waterDepth * 0.9);
    ctx.lineTo(x - 58, waterDepth * 0.9);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();

  // Gently swaying underwater grass along the riverbed
  const grassSpan = 120;
  const grassStart = -((scrollDist * 0.55) % grassSpan) - grassSpan;
  ctx.strokeStyle = 'rgba(38, 126, 102, 0.52)';
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  for (let x = grassStart, i = 0; x < worldWidth + grassSpan; x += grassSpan, i += 1) {
    const sway = options.reducedMotion ? 0 : Math.sin(state.elapsed * 3.1 + i) * 7;
    const base = waterDepth - 8;
    const h = 28 + (i % 3) * 10;
    ctx.beginPath();
    ctx.moveTo(x + 22, base);
    ctx.quadraticCurveTo(x + 16 + sway * 0.6, base - h * 0.55, x + 20 + sway, base - h);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(x + 30, base);
    ctx.quadraticCurveTo(x + 34 + sway * 0.5, base - h * 0.45, x + 36 + sway * 0.8, base - h * 0.78);
    ctx.stroke();
  }

  // Smooth rounded riverbed pebbles
  const bedSpan = 92;
  const bedStart = -((scrollDist * 0.68) % bedSpan) - bedSpan;
  for (let x = bedStart, i = 0; x < worldWidth + bedSpan; x += bedSpan, i += 1) {
    ctx.fillStyle = i % 2 === 0 ? 'rgba(13, 47, 58, 0.65)' : 'rgba(26, 75, 86, 0.55)';
    ctx.beginPath();
    ctx.ellipse(x + 30, waterDepth - 10, 22 + (i % 3) * 6, 10, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Fast horizontal white current streaks showing flow direction
  ctx.strokeStyle = 'rgba(232, 252, 255, 0.24)';
  ctx.lineCap = 'round';
  const streakWrap = worldWidth + 140;
  const streakRows = [
    { y: 18, speed: 1.0, len: 52, gap: 190, w: 2.2 },
    { y: 44, speed: 0.88, len: 38, gap: 230, w: 1.8 },
    { y: 74, speed: 0.78, len: 48, gap: 240, w: 1.7 },
    { y: 108, speed: 0.68, len: 40, gap: 220, w: 1.5 },
  ];
  for (const row of streakRows) {
    if (row.y > waterDepth - 14) continue;
    ctx.lineWidth = row.w;
    const offset = scrollDist * row.speed;
    for (let base = 0; base < streakWrap; base += row.gap) {
      const sx = (((base - offset) % streakWrap) + streakWrap) % streakWrap - 70;
      ctx.beginPath();
      ctx.moveTo(sx, row.y);
      ctx.lineTo(sx + row.len, row.y);
      ctx.stroke();
    }
  }
}

function drawWaterSurface(
  ctx: CanvasRenderingContext2D,
  state: GameState,
  cam: Camera,
  options: RenderOptions,
): void {
  const { worldWidth } = cam;
  const waveSpeed = options.reducedMotion ? 0 : state.elapsed * 5.2;
  const phaseShift = options.reducedMotion ? 0 : state.distance * 0.045;

  ctx.beginPath();
  ctx.moveTo(-10, 6);
  for (let x = -10; x <= worldWidth + 20; x += 18) {
    const wy = Math.sin(x * 0.05 + phaseShift + waveSpeed) * 2.6;
    ctx.lineTo(x, wy);
  }
  ctx.lineTo(worldWidth + 20, 12);
  ctx.lineTo(-10, 12);
  ctx.closePath();
  ctx.fillStyle = 'rgba(210, 248, 252, 0.34)';
  ctx.fill();

  ctx.beginPath();
  for (let x = -10; x <= worldWidth + 20; x += 16) {
    const wy = Math.sin(x * 0.05 + phaseShift + waveSpeed) * 2.6;
    if (x === -10) {
      ctx.moveTo(x, wy);
    } else {
      ctx.lineTo(x, wy);
    }
  }
  ctx.strokeStyle = 'rgba(244, 253, 255, 0.85)';
  ctx.lineWidth = 2.6;
  ctx.stroke();
}

function drawSingleLogCylinder(
  ctx: CanvasRenderingContext2D,
  left: number,
  top: number,
  width: number,
  height: number,
  hasMoss: boolean,
  hasTwig: boolean,
): void {
  ctx.beginPath();
  ctx.roundRect(left, top, width, height, height * 0.45);
  const barkGrad = ctx.createLinearGradient(0, top, 0, top + height);
  barkGrad.addColorStop(0, '#a66b3c');
  barkGrad.addColorStop(0.32, '#844e29');
  barkGrad.addColorStop(0.7, '#5c341a');
  barkGrad.addColorStop(1, '#3b2113');
  ctx.fillStyle = barkGrad;
  ctx.fill();

  ctx.strokeStyle = '#3f2414';
  ctx.lineWidth = 2;
  ctx.stroke();

  // Bark grain lines
  ctx.strokeStyle = 'rgba(58, 30, 14, 0.48)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(left + 16, top + height * 0.32);
  ctx.lineTo(left + width - 12, top + height * 0.32);
  ctx.moveTo(left + 12, top + height * 0.62);
  ctx.lineTo(left + width - 18, top + height * 0.62);
  ctx.stroke();

  // Sunlit ridge along top
  ctx.strokeStyle = 'rgba(241, 198, 148, 0.45)';
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.moveTo(left + 14, top + 4);
  ctx.lineTo(left + width - 14, top + 4);
  ctx.stroke();

  // Cut end-grain face on upstream end
  const endRx = Math.min(12, height * 0.25);
  const endRy = height * 0.43;
  const endX = left + endRx + 1;
  const endY = top + height * 0.5;
  ctx.fillStyle = '#e1bd8b';
  ctx.beginPath();
  ctx.ellipse(endX, endY, endRx, endRy, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#5c341a';
  ctx.lineWidth = 1.5;
  ctx.stroke();

  ctx.strokeStyle = 'rgba(136, 86, 48, 0.58)';
  ctx.lineWidth = 1.1;
  ctx.beginPath();
  ctx.ellipse(endX, endY, endRx * 0.56, endRy * 0.56, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(endX, endY, 1.6, 0, Math.PI * 2);
  ctx.fillStyle = '#8d552c';
  ctx.fill();

  const centerX = left + width / 2;
  if (hasMoss) {
    ctx.fillStyle = '#5e9651';
    ctx.beginPath();
    ctx.ellipse(centerX + 4, top + 2, 13, 4.5, 0, Math.PI, Math.PI * 2);
    ctx.fill();
  }
  if (hasTwig) {
    ctx.strokeStyle = '#6c4223';
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(centerX + 8, top + 3);
    ctx.lineTo(centerX + 16, top - 12);
    ctx.stroke();
    ctx.fillStyle = '#6cb057';
    ctx.beginPath();
    ctx.ellipse(centerX + 21, top - 13, 7, 3.5, -0.4, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawJumpLog(
  ctx: CanvasRenderingContext2D,
  obs: Obstacle,
  elapsed: number,
  waterDepth: number,
): void {
  const bob = Math.sin(elapsed * 3.4 + obs.bobPhase) * 1.4;
  const left = obs.x - obs.width / 2;
  const top = -obs.heightAboveWater + bob;
  const logH = obs.heightAboveWater + 22;

  ctx.save();

  // Submerged river stump/roots wall clearly blocking the underwater lane
  const pillarGrad = ctx.createLinearGradient(left, 6, left + obs.width, waterDepth + 8);
  pillarGrad.addColorStop(0, '#4d3320');
  pillarGrad.addColorStop(0.5, '#2d3735');
  pillarGrad.addColorStop(1, '#102a30');
  ctx.fillStyle = pillarGrad;
  ctx.beginPath();
  ctx.moveTo(left + 6, 6);
  ctx.lineTo(left + obs.width - 6, 6);
  ctx.lineTo(left + obs.width - 2, waterDepth + 12);
  ctx.lineTo(left + 2, waterDepth + 12);
  ctx.closePath();
  ctx.fill();

  // Vertical submerged snag lines so the blocked lane reads clearly
  ctx.strokeStyle = 'rgba(20, 44, 48, 0.55)';
  ctx.lineWidth = 3;
  for (let i = 1; i <= 3; i += 1) {
    const sx = left + (obs.width * i) / 4;
    ctx.beginPath();
    ctx.moveTo(sx, 14);
    ctx.quadraticCurveTo(sx + (i % 2 === 0 ? 5 : -5), waterDepth * 0.5, sx, waterDepth + 10);
    ctx.stroke();
  }

  // Trailing water wake behind the log
  ctx.fillStyle = 'rgba(232, 252, 255, 0.45)';
  ctx.beginPath();
  ctx.ellipse(obs.x + obs.width * 0.48, 2, 16, 4.5, 0, 0, Math.PI * 2);
  ctx.fill();

  // Main cedar log resting at the waterline
  drawSingleLogCylinder(ctx, left, top, obs.width, logH, obs.variant === 0, obs.variant === 1);

  // Waterline foam wrap across front
  ctx.strokeStyle = 'rgba(244, 253, 255, 0.85)';
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.moveTo(left - 6, 1);
  ctx.quadraticCurveTo(obs.x, 4.5, left + obs.width + 6, 0.5);
  ctx.stroke();

  ctx.restore();
}

function drawJumpRock(
  ctx: CanvasRenderingContext2D,
  obs: Obstacle,
  elapsed: number,
  waterDepth: number,
): void {
  const halfW = obs.width / 2;
  const topY = -obs.heightAboveWater;
  const bottomY = waterDepth + 12;

  ctx.save();

  // Tall rooted boulder running solidly from crest down to the riverbed
  ctx.beginPath();
  if (obs.variant === 0) {
    ctx.moveTo(obs.x - halfW * 1.12, bottomY);
    ctx.lineTo(obs.x - halfW * 1.04, -obs.heightAboveWater * 0.25);
    ctx.lineTo(obs.x - halfW * 0.62, topY + 6);
    ctx.lineTo(obs.x - halfW * 0.08, topY);
    ctx.lineTo(obs.x + halfW * 0.68, topY + 9);
    ctx.lineTo(obs.x + halfW * 1.02, -obs.heightAboveWater * 0.22);
    ctx.lineTo(obs.x + halfW * 1.14, bottomY);
  } else {
    ctx.moveTo(obs.x - halfW * 1.1, bottomY);
    ctx.lineTo(obs.x - halfW * 1.02, -obs.heightAboveWater * 0.36);
    ctx.lineTo(obs.x - halfW * 0.56, topY + 11);
    ctx.lineTo(obs.x + halfW * 0.05, topY);
    ctx.lineTo(obs.x + halfW * 0.58, topY + 12);
    ctx.lineTo(obs.x + halfW * 1.04, -obs.heightAboveWater * 0.28);
    ctx.lineTo(obs.x + halfW * 1.16, bottomY);
  }
  ctx.closePath();

  const rockGrad = ctx.createLinearGradient(obs.x - halfW, topY, obs.x + halfW, bottomY);
  rockGrad.addColorStop(0, '#8d999e');
  rockGrad.addColorStop(0.28, '#68747a');
  rockGrad.addColorStop(0.58, '#2d4d57');
  rockGrad.addColorStop(1, '#122f3a');
  ctx.fillStyle = rockGrad;
  ctx.fill();

  ctx.strokeStyle = 'rgba(30, 44, 50, 0.78)';
  ctx.lineWidth = 2.1;
  ctx.lineJoin = 'round';
  ctx.stroke();

  // Sunlit highlight facet above water
  ctx.fillStyle = 'rgba(220, 232, 236, 0.34)';
  ctx.beginPath();
  ctx.moveTo(obs.x - halfW * 0.56, topY + 11);
  ctx.lineTo(obs.x - halfW * 0.04, topY + 2);
  ctx.lineTo(obs.x + halfW * 0.22, topY + 24);
  ctx.lineTo(obs.x - halfW * 0.32, topY + 32);
  ctx.closePath();
  ctx.fill();

  // Dark crag facet for depth
  ctx.fillStyle = 'rgba(24, 38, 44, 0.3)';
  ctx.beginPath();
  ctx.moveTo(obs.x + halfW * 0.14, topY + 8);
  ctx.lineTo(obs.x + halfW * 0.68, topY + 13);
  ctx.lineTo(obs.x + halfW * 0.9, -4);
  ctx.lineTo(obs.x + halfW * 0.18, 4);
  ctx.closePath();
  ctx.fill();

  // Soft green moss cap on top shoulder
  ctx.fillStyle = '#5c9350';
  ctx.beginPath();
  ctx.ellipse(obs.x - halfW * 0.12, topY + 7, halfW * 0.42, 6.5, -0.14, Math.PI, Math.PI * 2);
  ctx.fill();

  // Churning whitewater foam at the upstream base
  const foamPulse = Math.sin(elapsed * 9 + obs.id) * 2.5;
  ctx.fillStyle = 'rgba(244, 253, 255, 0.88)';
  ctx.beginPath();
  ctx.ellipse(obs.x - halfW * 0.72, 1, 11 + foamPulse * 0.4, 5, -0.12, 0, Math.PI * 2);
  ctx.ellipse(obs.x - halfW * 0.28, 3, 10, 4, 0, 0, Math.PI * 2);
  ctx.fill();

  // Trailing water sheen
  ctx.strokeStyle = 'rgba(232, 252, 255, 0.65)';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(obs.x + halfW * 0.5, 2);
  ctx.lineTo(obs.x + halfW + 14, 1);
  ctx.stroke();

  ctx.restore();
}

function drawDiveLogjam(
  ctx: CanvasRenderingContext2D,
  obs: Obstacle,
  elapsed: number,
): void {
  const bob = Math.sin(elapsed * 3.1 + obs.bobPhase) * 1.8;
  const left = obs.x - obs.width / 2;
  const bottomY = obs.depthBelowWater + bob;

  ctx.save();

  // Subtle shadow cast onto the open water channel beneath the floating logjam
  const shadeGrad = ctx.createLinearGradient(0, bottomY - 2, 0, bottomY + 34);
  shadeGrad.addColorStop(0, 'rgba(10, 44, 56, 0.34)');
  shadeGrad.addColorStop(1, 'rgba(10, 44, 56, 0)');
  ctx.fillStyle = shadeGrad;
  ctx.fillRect(left + 4, bottomY - 2, obs.width - 8, 36);

  // Upright driftwood stakes/trunks soaring high above jump apex to clearly signal "dive under!"
  ctx.fillStyle = '#5c381f';
  ctx.strokeStyle = '#361f10';
  ctx.lineWidth = 1.8;
  const stakeOffsets = [-0.28, 0.08, 0.3];
  stakeOffsets.forEach((frac, idx) => {
    const sx = obs.x + obs.width * frac;
    const h = idx === 1 ? 156 : 132 + idx * 8;
    ctx.beginPath();
    ctx.roundRect(sx - 6, -h + bob, 12, h + 10, 5);
    ctx.fill();
    ctx.stroke();
  });

  // Leafy branch tufts high up for playful storybook feel
  ctx.fillStyle = '#589b4e';
  ctx.beginPath();
  ctx.ellipse(obs.x - obs.width * 0.28, -138 + bob, 16, 8, -0.25, 0, Math.PI * 2);
  ctx.ellipse(obs.x + obs.width * 0.14, -158 + bob, 20, 9.5, 0.18, 0, Math.PI * 2);
  ctx.ellipse(obs.x + obs.width * 0.34, -142 + bob, 14, 7, 0.32, 0, Math.PI * 2);
  ctx.fill();

  // Stacked horizontal cedar logs floating shallowly at the waterline (y up to 36)
  drawSingleLogCylinder(ctx, left + 6, -124 + bob, obs.width - 12, 34, true, false);
  drawSingleLogCylinder(ctx, left + 2, -88 + bob, obs.width - 4, 38, false, true);
  drawSingleLogCylinder(ctx, left - 2, -48 + bob, obs.width + 4, 40, true, false);
  drawSingleLogCylinder(ctx, left, bottomY - 40, obs.width, 40, false, false);

  // Soft green moss along bottom rim & open-water hint shimmer
  ctx.strokeStyle = 'rgba(220, 250, 255, 0.72)';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(left - 6, 1);
  ctx.quadraticCurveTo(obs.x, 4, left + obs.width + 6, 0.5);
  ctx.stroke();

  // Gentle downward chevron sheen right below bottom showing clear swim path
  const shimmer = 0.5 + 0.3 * Math.sin(elapsed * 5 + obs.id);
  ctx.strokeStyle = `rgba(218, 252, 255, ${shimmer})`;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(left + 12, bottomY + 5);
  ctx.lineTo(left + obs.width - 12, bottomY + 5);
  ctx.stroke();

  ctx.restore();
}

function drawDiveOverhangRock(
  ctx: CanvasRenderingContext2D,
  obs: Obstacle,
  elapsed: number,
): void {
  const halfW = obs.width / 2;
  const topY = -obs.heightAboveWater;
  const bottomY = obs.depthBelowWater;

  ctx.save();

  // Soft shadow cast into the clear open water below the overhang
  const shadeGrad = ctx.createLinearGradient(0, bottomY - 2, 0, bottomY + 34);
  shadeGrad.addColorStop(0, 'rgba(10, 44, 56, 0.36)');
  shadeGrad.addColorStop(1, 'rgba(10, 44, 56, 0)');
  ctx.fillStyle = shadeGrad;
  ctx.fillRect(obs.x - halfW + 4, bottomY - 2, obs.width - 8, 36);

  // Towering cliff rock arch hovering with a clearly open underside at y = 36
  ctx.beginPath();
  ctx.moveTo(obs.x - halfW * 1.02, bottomY - 6);
  ctx.quadraticCurveTo(obs.x, bottomY + 4, obs.x + halfW * 1.02, bottomY - 6);
  ctx.lineTo(obs.x + halfW * 1.08, -36);
  ctx.lineTo(obs.x + halfW * 0.9, -112);
  ctx.lineTo(obs.x + halfW * 0.58, topY);
  ctx.lineTo(obs.x - halfW * 0.52, topY + 4);
  ctx.lineTo(obs.x - halfW * 0.94, -108);
  ctx.lineTo(obs.x - halfW * 1.08, -34);
  ctx.closePath();

  const rockGrad = ctx.createLinearGradient(obs.x - halfW, topY, obs.x + halfW, bottomY);
  rockGrad.addColorStop(0, '#96a2a7');
  rockGrad.addColorStop(0.45, '#6b777d');
  rockGrad.addColorStop(0.8, '#465860');
  rockGrad.addColorStop(1, '#2b444f');
  ctx.fillStyle = rockGrad;
  ctx.fill();

  ctx.strokeStyle = '#2d373d';
  ctx.lineWidth = 2.2;
  ctx.lineJoin = 'round';
  ctx.stroke();

  // Sunlit cliff facets
  ctx.fillStyle = 'rgba(226, 236, 240, 0.32)';
  ctx.beginPath();
  ctx.moveTo(obs.x - halfW * 0.62, topY + 18);
  ctx.lineTo(obs.x - halfW * 0.08, topY + 10);
  ctx.lineTo(obs.x + halfW * 0.16, -42);
  ctx.lineTo(obs.x - halfW * 0.44, -22);
  ctx.closePath();
  ctx.fill();

  // Dark crag shadow on right side
  ctx.fillStyle = 'rgba(28, 38, 44, 0.28)';
  ctx.beginPath();
  ctx.moveTo(obs.x + halfW * 0.18, topY + 12);
  ctx.lineTo(obs.x + halfW * 0.84, -104);
  ctx.lineTo(obs.x + halfW * 1.02, -16);
  ctx.lineTo(obs.x + halfW * 0.14, bottomY - 4);
  ctx.closePath();
  ctx.fill();

  // Hanging moss & fern tufts along upper crest and mid-ledge
  ctx.fillStyle = '#5c9350';
  ctx.beginPath();
  ctx.ellipse(obs.x - halfW * 0.18, topY + 8, halfW * 0.56, 8, -0.06, Math.PI, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#538a49';
  ctx.beginPath();
  ctx.ellipse(obs.x + halfW * 0.22, -68, halfW * 0.34, 6.5, 0.08, 0, Math.PI * 2);
  ctx.ellipse(obs.x + halfW * 0.44, -64, halfW * 0.2, 5.2, 0.22, 0, Math.PI * 2);
  ctx.fill();

  // Subtle dripping water droplets showing open air/water gap below
  const dropCycle = (elapsed * 1.6 + obs.id * 0.37) % 1;
  ctx.fillStyle = `rgba(218, 250, 255, ${0.75 * (1 - dropCycle)})`;
  ctx.beginPath();
  ctx.arc(obs.x - halfW * 0.25, bottomY + 4 + dropCycle * 26, 2.3, 0, Math.PI * 2);
  ctx.arc(obs.x + halfW * 0.28, bottomY + 2 + ((dropCycle + 0.5) % 1) * 26, 2.1, 0, Math.PI * 2);
  ctx.fill();

  // Churning whitewater foam at waterline
  const foamPulse = Math.sin(elapsed * 8.5 + obs.id) * 2.2;
  ctx.fillStyle = 'rgba(244, 253, 255, 0.85)';
  ctx.beginPath();
  ctx.ellipse(obs.x - halfW * 0.78, 1, 11 + foamPulse * 0.4, 4.8, -0.1, 0, Math.PI * 2);
  ctx.ellipse(obs.x - halfW * 0.2, 3, 10, 3.8, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

function drawOnboardingHint(
  ctx: CanvasRenderingContext2D,
  obs: Obstacle,
  elapsed: number,
): void {
  if (!obs.showHint) {
    return;
  }

  const isJump = obs.clearance === 'jump';
  const text = isJump ? '↑ JUMP' : '↓ DIVE';
  const bob = Math.sin(elapsed * 6) * 4;
  const twigClearance = isJump && obs.kind === 'log' && obs.variant === 1 ? 16 : 0;
  const centerY = isJump ? -obs.heightAboveWater - 28 - twigClearance + bob : 86 + bob;

  ctx.save();
  ctx.font = '800 13px ui-sans-serif, system-ui, sans-serif';
  const textW = ctx.measureText(text).width;
  const pillW = textW + 20;
  const pillH = 26;

  ctx.fillStyle = isJump ? 'rgba(255, 248, 232, 0.94)' : 'rgba(224, 249, 252, 0.94)';
  ctx.strokeStyle = isJump ? 'rgba(207, 89, 49, 0.75)' : 'rgba(20, 106, 120, 0.78)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(obs.x - pillW / 2, centerY - pillH / 2, pillW, pillH, pillH / 2);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = isJump ? '#a53f1e' : '#104f5c';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, obs.x, centerY + 0.5);
  ctx.restore();
}

function drawFish(ctx: CanvasRenderingContext2D, state: GameState): void {
  const fish = state.fish;

  // Soft shadow onto waterline while airborne so height reads clearly
  if (fish.y < 4) {
    const heightAbove = Math.max(0, -fish.y);
    const factor = Math.max(0.28, 1 - heightAbove / 170);
    ctx.save();
    ctx.fillStyle = `rgba(10, 48, 60, ${0.26 * factor})`;
    ctx.beginPath();
    ctx.ellipse(fish.x, 3, 26 * factor, 5.5 * factor, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Sleek translucent streamline arcs when diving underwater
  if (fish.diving) {
    ctx.save();
    ctx.strokeStyle = 'rgba(218, 252, 255, 0.58)';
    ctx.lineWidth = 2;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(fish.x - 16, fish.y - 11);
    ctx.lineTo(fish.x - 56, fish.y - 13);
    ctx.moveTo(fish.x - 20, fish.y + 10);
    ctx.lineTo(fish.x - 62, fish.y + 12);
    ctx.stroke();
    ctx.restore();
  }

  ctx.save();
  ctx.translate(fish.x, fish.y);
  ctx.rotate(fish.pitch);

  const scaleX = 1 + fish.scaleSquash * 0.45;
  const scaleY = 1 - fish.scaleSquash * 0.35;
  ctx.scale(scaleX, scaleY);

  const wag = Math.sin(fish.tailPhase) * (fish.inAir ? 5.5 : fish.diving ? 6.2 : 4.2);

  // Forked tail fin
  ctx.fillStyle = '#e86832';
  ctx.strokeStyle = '#6d2610';
  ctx.lineWidth = 1.6;
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(-18, 0);
  ctx.quadraticCurveTo(-31, -13 + wag * 0.5, -39, -15 + wag);
  ctx.quadraticCurveTo(-30, wag * 0.4, -33, wag * 0.2);
  ctx.quadraticCurveTo(-30, 6 + wag * 0.4, -38, 14 + wag);
  ctx.quadraticCurveTo(-30, 12 + wag * 0.5, -18, 0);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Crested dorsal fin
  ctx.fillStyle = '#f28b3b';
  ctx.beginPath();
  ctx.moveTo(-8, -11);
  ctx.quadraticCurveTo(2, -23, 12, -11);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Main fish body
  const bodyGrad = ctx.createLinearGradient(0, -16, 0, 16);
  bodyGrad.addColorStop(0, '#f06932');
  bodyGrad.addColorStop(0.5, '#ff9c42');
  bodyGrad.addColorStop(1, '#ffe5b0');
  ctx.fillStyle = bodyGrad;
  ctx.beginPath();
  ctx.ellipse(2, 0, 26, 14.5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#6d2610';
  ctx.lineWidth = 1.8;
  ctx.stroke();

  // Warm cream belly highlight
  ctx.fillStyle = 'rgba(255, 244, 214, 0.72)';
  ctx.beginPath();
  ctx.ellipse(4, 5.5, 17, 6.2, 0, 0, Math.PI * 2);
  ctx.fill();

  // Decorative scale arcs
  ctx.strokeStyle = 'rgba(196, 78, 28, 0.34)';
  ctx.lineWidth = 1.2;
  for (let row = 0; row < 2; row += 1) {
    for (let col = 0; col < 3; col += 1) {
      const sx = -10 + col * 8 + (row % 2) * 3;
      const sy = -4 + row * 6;
      ctx.beginPath();
      ctx.arc(sx, sy, 4, -Math.PI * 0.4, Math.PI * 0.4);
      ctx.stroke();
    }
  }

  // Gill curve
  ctx.strokeStyle = 'rgba(130, 44, 18, 0.65)';
  ctx.lineWidth = 1.7;
  ctx.beginPath();
  ctx.arc(12, 0, 8, Math.PI * 0.62, Math.PI * 1.38);
  ctx.stroke();

  // Fluttering pectoral fin
  const finFlutter = Math.sin(fish.tailPhase * 1.1) * 0.25;
  ctx.save();
  ctx.translate(4, 4);
  ctx.rotate(finFlutter);
  ctx.fillStyle = '#f8b25a';
  ctx.strokeStyle = '#6d2610';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.ellipse(-4, 4, 8, 4.2, -0.45, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.restore();

  // Mouth
  ctx.strokeStyle = '#6d2610';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  if (fish.bonked) {
    ctx.arc(24, 5, 3, Math.PI * 1.1, Math.PI * 1.9);
  } else {
    ctx.arc(22.5, 2.5, 3.8, 0.15, Math.PI * 0.72);
  }
  ctx.stroke();

  // Expressive eye
  const eyeX = 16;
  const eyeY = -3.8;
  ctx.fillStyle = '#fffaf2';
  ctx.beginPath();
  ctx.arc(eyeX, eyeY, fish.inAir || fish.diving ? 5.1 : 4.7, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#5a200e';
  ctx.lineWidth = 1.3;
  ctx.stroke();

  if (fish.bonked) {
    ctx.strokeStyle = '#2d1c15';
    ctx.lineWidth = 1.7;
    ctx.beginPath();
    ctx.moveTo(eyeX - 2.3, eyeY - 2.3);
    ctx.lineTo(eyeX + 2.3, eyeY + 2.3);
    ctx.moveTo(eyeX + 2.3, eyeY - 2.3);
    ctx.lineTo(eyeX - 2.3, eyeY + 2.3);
    ctx.stroke();
  } else {
    ctx.fillStyle = '#22211f';
    ctx.beginPath();
    ctx.arc(eyeX + 1.2, eyeY + (fish.diving ? 0.5 : -0.3), 2.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(eyeX + 2, eyeY + (fish.diving ? -0.4 : -1.2), 0.9, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}

function drawParticles(ctx: CanvasRenderingContext2D, state: GameState): void {
  for (const p of state.particles) {
    const progress = p.age / p.duration;
    const alpha = Math.max(0, 1 - progress);
    ctx.save();
    ctx.globalAlpha = alpha;

    if (p.kind === 'splash') {
      ctx.fillStyle = '#eefcff';
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.radius * (1 - progress * 0.35), 0, Math.PI * 2);
      ctx.fill();
    } else if (p.kind === 'bubble') {
      ctx.strokeStyle = 'rgba(225, 250, 255, 0.9)';
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
      ctx.stroke();
    } else if (p.kind === 'foam') {
      ctx.fillStyle = 'rgba(244, 253, 255, 0.72)';
      ctx.beginPath();
      ctx.ellipse(p.x, p.y, p.radius * 2.2, p.radius * 0.65, 0, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.fillStyle = '#ffe066';
      ctx.translate(p.x, p.y);
      ctx.rotate(progress * 4);
      ctx.beginPath();
      ctx.moveTo(0, -p.radius);
      ctx.lineTo(p.radius * 0.35, -p.radius * 0.35);
      ctx.lineTo(p.radius, 0);
      ctx.lineTo(p.radius * 0.35, p.radius * 0.35);
      ctx.lineTo(0, p.radius);
      ctx.lineTo(-p.radius * 0.35, p.radius * 0.35);
      ctx.lineTo(-p.radius, 0);
      ctx.lineTo(-p.radius * 0.35, -p.radius * 0.35);
      ctx.closePath();
      ctx.fill();
    }

    ctx.restore();
  }
}

function drawFloatingLabels(ctx: CanvasRenderingContext2D, state: GameState): void {
  ctx.save();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  for (const label of state.labels) {
    const progress = label.age / label.duration;
    const alpha = Math.max(0, 1 - progress ** 1.6);
    ctx.globalAlpha = alpha;
    ctx.font = label.milestone
      ? '700 24px ui-serif, Georgia, serif'
      : '700 18px ui-sans-serif, system-ui, sans-serif';
    ctx.lineWidth = 4;
    ctx.strokeStyle = 'rgba(24, 52, 60, 0.78)';
    ctx.strokeText(label.text, label.x, label.y);
    ctx.fillStyle = label.milestone ? '#ffe169' : '#fffdf6';
    ctx.fillText(label.text, label.x, label.y);
  }

  ctx.restore();
}

function drawSwipeCue(ctx: CanvasRenderingContext2D, cue: SwipeCue): void {
  const progress = Math.min(1, cue.age / cue.duration);
  const alpha = (1 - progress) * 0.85;
  const dir = cue.action === 'jump' ? -1 : 1;
  const radius = 14 + progress * 22;
  const offsetY = dir * progress * 16;

  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.strokeStyle = cue.action === 'jump' ? '#fff7e0' : '#d8fbff';
  ctx.lineWidth = 2.6;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  ctx.beginPath();
  ctx.arc(cue.x, cue.y, radius, 0, Math.PI * 2);
  ctx.stroke();

  // Delicate directional chevron inside the ripple
  const cy = cue.y + offsetY;
  ctx.beginPath();
  ctx.moveTo(cue.x - 9, cy - dir * 4);
  ctx.lineTo(cue.x, cy + dir * 5);
  ctx.lineTo(cue.x + 9, cy - dir * 4);
  ctx.stroke();

  ctx.restore();
}

export function renderGame(
  ctx: CanvasRenderingContext2D,
  state: GameState,
  width: number,
  height: number,
  options: RenderOptions,
): void {
  const cam = computeCamera(width, height);
  const waterDepth = Math.max(150, cam.worldHeight - cam.waterScreenY / cam.scale + 16);

  ctx.save();

  let shakeX = 0;
  let shakeY = 0;
  if (!options.reducedMotion && state.hitShakeTimer > 0) {
    const strength = (state.hitShakeTimer / GAME_CONFIG.hitShakeSeconds) * 7;
    shakeX = Math.sin(state.elapsed * 95) * strength;
    shakeY = Math.cos(state.elapsed * 82) * strength * 0.6;
  }

  ctx.translate(shakeX, cam.waterScreenY + shakeY);
  ctx.scale(cam.scale, cam.scale);

  drawSkyAndScenery(ctx, state, cam, options);
  drawRiverBody(ctx, state, cam, options, waterDepth);

  for (const obs of state.obstacles) {
    if (obs.clearance === 'dive') {
      if (obs.kind === 'log') {
        drawDiveLogjam(ctx, obs, state.elapsed);
      } else {
        drawDiveOverhangRock(ctx, obs, state.elapsed);
      }
    } else if (obs.kind === 'log') {
      drawJumpLog(ctx, obs, state.elapsed, waterDepth);
    } else {
      drawJumpRock(ctx, obs, state.elapsed, waterDepth);
    }
  }

  drawFish(ctx, state);
  drawWaterSurface(ctx, state, cam, options);

  for (const obs of state.obstacles) {
    drawOnboardingHint(ctx, obs, state.elapsed);
  }

  drawParticles(ctx, state);
  drawFloatingLabels(ctx, state);

  ctx.restore();

  if (!options.reducedMotion && options.swipeCue && options.swipeCue.age < options.swipeCue.duration) {
    drawSwipeCue(ctx, options.swipeCue);
  }
}
