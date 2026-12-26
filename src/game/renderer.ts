import { lerpBiomePalette, type BiomePalette } from './biomes';
import { FISH_SKINS, type AccessoryId } from './catalog';
import {
  drawFloatingLog,
  drawIceSheet,
  drawOnboardingHint,
  drawRiverRock,
} from './obstacles-render';
import { GAME_CONFIG, RIVERBED_Y, getFishHitbox, getObstacleHitbox } from './simulation';
import type { FoodItem, GameState, PowerUpPickup } from './types';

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
  const maxWater = Math.max(minWater, safeH - 175 * scale);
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

function drawAuroraAndStars(
  ctx: CanvasRenderingContext2D,
  state: GameState,
  cam: Camera,
  palette: BiomePalette,
  skyHeight: number,
  reducedMotion: boolean,
): void {
  const { worldWidth } = cam;

  if (palette.starsAlpha > 0.02) {
    ctx.save();
    for (let i = 0; i < 24; i += 1) {
      const sx = ((i * 97 + 41) % Math.max(400, Math.ceil(worldWidth)));
      const sy = -skyHeight * (0.28 + ((i * 37) % 66) / 100);
      const twinkle = reducedMotion ? 1 : 0.45 + 0.55 * Math.sin(state.elapsed * 2.8 + i * 1.7);
      ctx.globalAlpha = palette.starsAlpha * twinkle * 0.85;
      ctx.fillStyle = '#f5fbff';
      ctx.beginPath();
      ctx.arc(sx, sy, i % 4 === 0 ? 2 : 1.3, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  if (palette.auroraAlpha > 0.02) {
    ctx.save();
    const wave = reducedMotion ? 0 : state.elapsed * 0.9;
    const auroraGrad = ctx.createLinearGradient(0, -skyHeight * 0.82, 0, -skyHeight * 0.25);
    auroraGrad.addColorStop(0, 'rgba(92, 245, 198, 0)');
    auroraGrad.addColorStop(0.42, `rgba(92, 245, 198, ${0.26 * palette.auroraAlpha})`);
    auroraGrad.addColorStop(0.75, `rgba(92, 196, 245, ${0.2 * palette.auroraAlpha})`);
    auroraGrad.addColorStop(1, 'rgba(92, 196, 245, 0)');
    ctx.fillStyle = auroraGrad;

    ctx.beginPath();
    ctx.moveTo(-20, -skyHeight * 0.3);
    for (let x = -20; x <= worldWidth + 20; x += 40) {
      const y = -skyHeight * 0.64 + Math.sin(x * 0.011 + wave) * 24;
      ctx.lineTo(x, y);
    }
    ctx.lineTo(worldWidth + 20, -skyHeight * 0.24);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }
}

function drawSkyAndScenery(
  ctx: CanvasRenderingContext2D,
  state: GameState,
  cam: Camera,
  options: RenderOptions,
  palette: BiomePalette,
  skyHeight: number,
): void {
  const { worldWidth } = cam;
  const scrollDist = options.reducedMotion ? state.distance * 0.15 : state.distance;

  const skyGrad = ctx.createLinearGradient(0, -skyHeight, 0, 8);
  skyGrad.addColorStop(0, palette.skyTop);
  skyGrad.addColorStop(0.55, palette.skyMid);
  skyGrad.addColorStop(1, palette.skyBottom);
  ctx.fillStyle = skyGrad;
  ctx.fillRect(-10, -skyHeight - 10, worldWidth + 20, skyHeight + 24);

  drawAuroraAndStars(ctx, state, cam, palette, skyHeight, options.reducedMotion);

  const sunX = Math.min(worldWidth - 78, worldWidth * 0.78);
  const sunY = -skyHeight * 0.68;
  ctx.save();
  ctx.globalAlpha = 0.45;
  const halo = ctx.createRadialGradient(sunX, sunY, 14, sunX, sunY, 96);
  halo.addColorStop(0, palette.sunHalo);
  halo.addColorStop(1, 'rgba(255, 255, 255, 0)');
  ctx.fillStyle = halo;
  ctx.beginPath();
  ctx.arc(sunX, sunY, 96, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  ctx.fillStyle = palette.sunColor;
  ctx.beginPath();
  ctx.arc(sunX, sunY, 27, 0, Math.PI * 2);
  ctx.fill();

  ctx.save();
  ctx.globalAlpha = palette.starsAlpha > 0.5 ? 0.35 : 0.84;
  ctx.fillStyle = palette.cloudColor;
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
  ctx.restore();

  const farSpan = 340;
  const farOffset = scrollDist * 0.09;
  const farStart = -((farOffset % farSpan) + farSpan) % farSpan - farSpan;
  ctx.fillStyle = palette.farMountain;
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

  const nearSpan = 280;
  const nearOffset = scrollDist * 0.18;
  const nearStart = -((nearOffset % nearSpan) + nearSpan) % nearSpan - nearSpan;
  ctx.fillStyle = palette.nearHill;
  ctx.beginPath();
  ctx.moveTo(-20, 4);
  for (let x = nearStart; x < worldWidth + nearSpan; x += nearSpan) {
    ctx.quadraticCurveTo(x + nearSpan * 0.28, -72, x + nearSpan * 0.56, -44);
    ctx.quadraticCurveTo(x + nearSpan * 0.82, -18, x + nearSpan, -48);
  }
  ctx.lineTo(worldWidth + 20, 4);
  ctx.closePath();
  ctx.fill();

  const treeSpan = 88;
  const treeOffset = scrollDist * 0.32;
  const treeStart = -((treeOffset % treeSpan) + treeSpan) % treeSpan - treeSpan;
  for (let x = treeStart, idx = 0; x < worldWidth + treeSpan; x += treeSpan, idx += 1) {
    const h = 38 + ((idx * 19) % 24);
    const trunkH = 9;
    const baseY = -12;
    const tx = x + ((idx * 31) % 24);

    ctx.fillStyle = palette.trunkColor;
    ctx.fillRect(tx - 2.5, baseY - trunkH, 5, trunkH + 4);

    ctx.fillStyle = idx % 2 === 0 ? palette.treeDark : palette.treeLight;
    ctx.beginPath();
    ctx.moveTo(tx, baseY - trunkH - h);
    ctx.lineTo(tx - 15, baseY - trunkH - h * 0.36);
    ctx.lineTo(tx + 15, baseY - trunkH - h * 0.36);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = idx % 2 === 0 ? palette.treeLight : palette.treeDark;
    ctx.beginPath();
    ctx.moveTo(tx, baseY - trunkH - h * 0.7);
    ctx.lineTo(tx - 19, baseY - trunkH);
    ctx.lineTo(tx + 19, baseY - trunkH);
    ctx.closePath();
    ctx.fill();
  }

  const bankGrad = ctx.createLinearGradient(0, -18, 0, 2);
  bankGrad.addColorStop(0, palette.bankTop);
  bankGrad.addColorStop(1, palette.bankBottom);
  ctx.fillStyle = bankGrad;
  ctx.fillRect(-10, -16, worldWidth + 20, 18);

  ctx.fillStyle = palette.pebbleColor;
  const pebbleSpan = 64;
  const pebbleStart = -((scrollDist * 0.38) % pebbleSpan) - pebbleSpan;
  for (let x = pebbleStart, i = 0; x < worldWidth + pebbleSpan; x += pebbleSpan, i += 1) {
    ctx.beginPath();
    ctx.ellipse(x + 18, -3, 12 + (i % 3) * 3, 4.5, 0, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawWeather(
  ctx: CanvasRenderingContext2D,
  state: GameState,
  cam: Camera,
  palette: BiomePalette,
  skyHeight: number,
  reducedMotion: boolean,
): void {
  if (reducedMotion) return;
  const { worldWidth } = cam;

  if (palette.snowAlpha > 0.03) {
    ctx.save();
    ctx.globalAlpha = palette.snowAlpha * 0.85;
    ctx.fillStyle = '#ffffff';
    for (let i = 0; i < 28; i += 1) {
      const fx =
        (((i * 73 - state.distance * 0.25 + Math.sin(state.elapsed * 1.6 + i) * 18) %
          (worldWidth + 40)) +
          worldWidth +
          40) %
          (worldWidth + 40) -
        20;
      const fy =
        (((i * 47 + state.elapsed * (34 + (i % 4) * 8)) % (skyHeight + 10)) + skyHeight + 10) %
          (skyHeight + 10) -
        skyHeight;
      ctx.beginPath();
      ctx.arc(fx, fy, 1.8 + (i % 3) * 1, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  if (palette.leavesAlpha > 0.03) {
    ctx.save();
    ctx.globalAlpha = palette.leavesAlpha * 0.85;
    const colors = ['#d95a2b', '#e69f2c', '#b83b2c'];
    for (let i = 0; i < 16; i += 1) {
      const lx =
        (((i * 93 - state.distance * 0.32 + Math.sin(state.elapsed * 2 + i) * 24) %
          (worldWidth + 40)) +
          worldWidth +
          40) %
          (worldWidth + 40) -
        20;
      const ly =
        (((i * 59 + state.elapsed * (28 + (i % 3) * 10)) % (skyHeight + 8)) + skyHeight + 8) %
          (skyHeight + 8) -
        skyHeight;
      ctx.save();
      ctx.translate(lx, ly);
      ctx.rotate(state.elapsed * 1.8 + i);
      ctx.fillStyle = colors[i % colors.length];
      ctx.beginPath();
      ctx.ellipse(0, 0, 5, 2.6, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    ctx.restore();
  }
}

function drawRiverBody(
  ctx: CanvasRenderingContext2D,
  state: GameState,
  cam: Camera,
  options: RenderOptions,
  palette: BiomePalette,
): void {
  const { worldWidth } = cam;
  const scrollDist = options.reducedMotion ? state.distance * 0.25 : state.distance;

  const riverGrad = ctx.createLinearGradient(0, 0, 0, RIVERBED_Y + 8);
  riverGrad.addColorStop(0, palette.waterTop);
  riverGrad.addColorStop(0.38, palette.waterMid);
  riverGrad.addColorStop(0.78, palette.waterDeep);
  riverGrad.addColorStop(1, palette.waterBottom);
  ctx.fillStyle = riverGrad;
  ctx.fillRect(-10, -2, worldWidth + 20, RIVERBED_Y + 14);

  // Soft fading diagonal sun shafts reaching the sandy riverbed
  ctx.save();
  const rayGrad = ctx.createLinearGradient(0, 0, 0, RIVERBED_Y);
  rayGrad.addColorStop(0, 'rgba(218, 249, 252, 0.16)');
  rayGrad.addColorStop(0.6, 'rgba(218, 249, 252, 0.06)');
  rayGrad.addColorStop(1, 'rgba(218, 249, 252, 0)');
  ctx.fillStyle = rayGrad;
  const raySpan = 190;
  const rayStart = -((scrollDist * 0.16) % raySpan) - raySpan;
  for (let x = rayStart; x < worldWidth + raySpan; x += raySpan) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x + 36, 0);
    ctx.lineTo(x - 16, RIVERBED_Y);
    ctx.lineTo(x - 58, RIVERBED_Y);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();

  // Underwater weeds rooted straight into the riverbed floor
  const grassSpan = 112;
  const grassStart = -((scrollDist * 0.55) % grassSpan) - grassSpan;
  ctx.strokeStyle = palette.weedColor;
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  for (let x = grassStart, i = 0; x < worldWidth + grassSpan; x += grassSpan, i += 1) {
    const sway = options.reducedMotion ? 0 : Math.sin(state.elapsed * 3.1 + i) * 7;
    const base = RIVERBED_Y + 2;
    const h = 24 + (i % 3) * 9;
    ctx.beginPath();
    ctx.moveTo(x + 22, base);
    ctx.quadraticCurveTo(x + 16 + sway * 0.6, base - h * 0.55, x + 20 + sway, base - h);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(x + 30, base);
    ctx.quadraticCurveTo(x + 34 + sway * 0.5, base - h * 0.45, x + 36 + sway * 0.8, base - h * 0.78);
    ctx.stroke();
  }

  // Horizontal current streaks showing flow direction
  ctx.strokeStyle = 'rgba(232, 252, 255, 0.24)';
  ctx.lineCap = 'round';
  const streakWrap = worldWidth + 140;
  const streakRows = [
    { y: 18, speed: 1.0, len: 52, gap: 190, w: 2.2 },
    { y: 48, speed: 0.88, len: 38, gap: 230, w: 1.8 },
    { y: 82, speed: 0.78, len: 48, gap: 240, w: 1.7 },
    { y: 116, speed: 0.68, len: 40, gap: 220, w: 1.5 },
  ];
  for (const row of streakRows) {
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

function drawRiverbed(
  ctx: CanvasRenderingContext2D,
  state: GameState,
  cam: Camera,
  options: RenderOptions,
  palette: BiomePalette,
  waterDepth: number,
): void {
  const { worldWidth } = cam;
  const scrollDist = options.reducedMotion ? state.distance * 0.25 : state.distance;
  const bedBottomEdge = Math.max(RIVERBED_Y + 40, waterDepth + 24);

  // Rolling sandy riverbed contour
  ctx.beginPath();
  ctx.moveTo(-10, bedBottomEdge);
  ctx.lineTo(-10, RIVERBED_Y);
  const seg = 64;
  for (let x = -10; x <= worldWidth + seg; x += seg) {
    const ripple = Math.sin((x + scrollDist * 0.85) * 0.025) * 3.5;
    ctx.lineTo(x, RIVERBED_Y + ripple);
  }
  ctx.lineTo(worldWidth + 20, bedBottomEdge);
  ctx.closePath();

  const bedGrad = ctx.createLinearGradient(0, RIVERBED_Y - 4, 0, RIVERBED_Y + 56);
  bedGrad.addColorStop(0, palette.bedTop);
  bedGrad.addColorStop(0.5, palette.bedBottom);
  bedGrad.addColorStop(1, palette.earthDark);
  ctx.fillStyle = bedGrad;
  ctx.fill();

  // Layered smooth earth filling cleanly down to the bottom edge (great on portrait mobile!)
  const deepGrad = ctx.createLinearGradient(0, RIVERBED_Y + 46, 0, bedBottomEdge);
  deepGrad.addColorStop(0, palette.earthDark);
  deepGrad.addColorStop(1, '#181412');
  ctx.fillStyle = deepGrad;
  ctx.fillRect(-10, RIVERBED_Y + 46, worldWidth + 20, Math.max(0, bedBottomEdge - (RIVERBED_Y + 46)));

  // Scattered rounded river stones resting naturally on the riverbed sand
  const stoneSpan = 96;
  const stoneStart = -((scrollDist * 0.85) % stoneSpan) - stoneSpan;
  for (let x = stoneStart, i = 0; x < worldWidth + stoneSpan; x += stoneSpan, i += 1) {
    ctx.fillStyle = i % 2 === 0 ? palette.rockDark : palette.rockMid;
    ctx.beginPath();
    ctx.ellipse(x + 28, RIVERBED_Y + 8 + (i % 2) * 5, 16 + (i % 3) * 4, 7.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255, 255, 255, 0.14)';
    ctx.beginPath();
    ctx.ellipse(x + 24, RIVERBED_Y + 6 + (i % 2) * 5, 8, 3, -0.1, 0, Math.PI * 2);
    ctx.fill();
  }

  // Subtle sunlit sandy ridge highlight along riverbed floor
  ctx.strokeStyle = 'rgba(255, 248, 224, 0.25)';
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  for (let x = -10; x <= worldWidth + seg; x += seg) {
    const ripple = Math.sin((x + scrollDist * 0.85) * 0.025) * 3.5;
    if (x === -10) ctx.moveTo(x, RIVERBED_Y + ripple + 1);
    else ctx.lineTo(x, RIVERBED_Y + ripple + 1);
  }
  ctx.stroke();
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

function drawFoodItem(ctx: CanvasRenderingContext2D, food: FoodItem, elapsed: number): void {
  ctx.save();
  ctx.translate(food.x, food.y);

  if (food.kind === 'flake') {
    ctx.rotate(Math.sin(elapsed * 4 + food.bobPhase) * 0.25);
    ctx.fillStyle = '#e59d43';
    ctx.strokeStyle = '#6c3c12';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(-8, -2);
    ctx.quadraticCurveTo(-2, -9, 7, -4);
    ctx.quadraticCurveTo(9, 4, 1, 7);
    ctx.quadraticCurveTo(-7, 6, -8, -2);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = 'rgba(255, 240, 198, 0.6)';
    ctx.beginPath();
    ctx.ellipse(-1, -2, 4, 2, -0.3, 0, Math.PI * 2);
    ctx.fill();
  } else if (food.kind === 'pellet') {
    ctx.fillStyle = '#e05a7d';
    ctx.strokeStyle = '#681b32';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(0, 0, 8.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = 'rgba(255, 232, 238, 0.72)';
    ctx.beginPath();
    ctx.arc(-2.5, -2.5, 2.7, 0, Math.PI * 2);
    ctx.fill();
  } else if (food.kind === 'kelp') {
    ctx.rotate(elapsed * 0.8 + food.bobPhase);
    ctx.fillStyle = '#38b57f';
    ctx.strokeStyle = '#125438';
    ctx.lineWidth = 1.4;
    for (let i = 0; i < 4; i += 1) {
      ctx.rotate(Math.PI / 2);
      ctx.beginPath();
      ctx.ellipse(5, 0, 5.5, 3.2, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
    ctx.fillStyle = '#d7ffea';
    ctx.beginPath();
    ctx.arc(0, 0, 2.6, 0, Math.PI * 2);
    ctx.fill();
  } else {
    const pulse = 1 + Math.sin(elapsed * 7 + food.bobPhase) * 0.09;
    const halo = ctx.createRadialGradient(0, 0, 4, 0, 0, 24 * pulse);
    halo.addColorStop(0, 'rgba(255, 240, 148, 0.92)');
    halo.addColorStop(0.45, 'rgba(255, 198, 52, 0.42)');
    halo.addColorStop(1, 'rgba(255, 198, 52, 0)');
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(0, 0, 24 * pulse, 0, Math.PI * 2);
    ctx.fill();

    ctx.save();
    ctx.rotate(elapsed * 1.4 + food.bobPhase);
    const goldGrad = ctx.createLinearGradient(-10, -10, 10, 10);
    goldGrad.addColorStop(0, '#fff7b2');
    goldGrad.addColorStop(0.5, '#ffca2c');
    goldGrad.addColorStop(1, '#cf8008');
    ctx.fillStyle = goldGrad;
    ctx.strokeStyle = '#734100';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    for (let i = 0; i < 10; i += 1) {
      const r = i % 2 === 0 ? 12.5 : 5.8;
      const a = (Math.PI * i) / 5 - Math.PI / 2;
      if (i === 0) ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
      else ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    ctx.fillStyle = '#fffdf0';
    ctx.beginPath();
    ctx.arc(-3, -3, 2.5, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}

function drawPowerUpPickup(
  ctx: CanvasRenderingContext2D,
  pickup: PowerUpPickup,
  elapsed: number,
): void {
  const pulse = 1 + Math.sin(elapsed * 5 + pickup.bobPhase) * 0.06;
  ctx.save();
  ctx.translate(pickup.x, pickup.y);
  ctx.scale(pulse, pulse);

  const tint =
    pickup.kind === 'shield'
      ? 'rgba(130, 232, 255, 0.34)'
      : pickup.kind === 'magnet_boost'
        ? 'rgba(255, 168, 160, 0.36)'
        : 'rgba(255, 224, 102, 0.38)';
  const rim =
    pickup.kind === 'shield'
      ? '#baf4ff'
      : pickup.kind === 'magnet_boost'
        ? '#ffd3cf'
        : '#fff1ad';

  ctx.fillStyle = tint;
  ctx.strokeStyle = rim;
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.arc(0, 0, 17, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = 'rgba(255, 255, 255, 0.65)';
  ctx.beginPath();
  ctx.ellipse(-5.5, -7, 5, 2.4, -0.5, 0, Math.PI * 2);
  ctx.fill();

  if (pickup.kind === 'shield') {
    ctx.fillStyle = '#e8fbff';
    ctx.strokeStyle = '#125a70';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(0, -8);
    ctx.lineTo(7, -5);
    ctx.quadraticCurveTo(7, 4, 0, 9);
    ctx.quadraticCurveTo(-7, 4, -7, -5);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (pickup.kind === 'magnet_boost') {
    ctx.strokeStyle = '#d13838';
    ctx.lineWidth = 4.2;
    ctx.lineCap = 'butt';
    ctx.beginPath();
    ctx.arc(0, -1, 6.2, Math.PI, 0, true);
    ctx.lineTo(6.2, -7);
    ctx.moveTo(-6.2, -1);
    ctx.lineTo(-6.2, -7);
    ctx.stroke();
    ctx.strokeStyle = '#e8eef2';
    ctx.lineWidth = 4.2;
    ctx.beginPath();
    ctx.moveTo(-6.2, -4.5);
    ctx.lineTo(-6.2, -7.5);
    ctx.moveTo(6.2, -4.5);
    ctx.lineTo(6.2, -7.5);
    ctx.stroke();
  } else {
    ctx.fillStyle = '#ffd13a';
    ctx.strokeStyle = '#734100';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    for (let i = 0; i < 10; i += 1) {
      const r = i % 2 === 0 ? 8.5 : 4;
      const a = (Math.PI * i) / 5 - Math.PI / 2;
      if (i === 0) ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
      else ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }

  ctx.restore();
}

function drawFishAccessory(
  ctx: CanvasRenderingContext2D,
  accessory: AccessoryId,
  eyeX: number,
  eyeY: number,
): void {
  if (accessory === 'none') {
    return;
  }

  ctx.save();
  if (accessory === 'top_hat') {
    ctx.translate(7, -12.5);
    ctx.rotate(-0.14);

    ctx.fillStyle = '#1f2328';
    ctx.strokeStyle = '#0e1114';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.ellipse(0, 0, 15.5, 4, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#252a30';
    ctx.beginPath();
    ctx.moveTo(-9.5, -1);
    ctx.lineTo(-10.8, -22);
    ctx.quadraticCurveTo(0, -25, 10.8, -22);
    ctx.lineTo(9.5, -1);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = 'rgba(255, 255, 255, 0.14)';
    ctx.beginPath();
    ctx.moveTo(-6.2, -4);
    ctx.lineTo(-7, -20.5);
    ctx.lineTo(-2.5, -21);
    ctx.lineTo(-2, -4);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#cf4934';
    ctx.fillRect(-9.7, -7, 19.4, 5);
    ctx.strokeStyle = '#6d1b10';
    ctx.lineWidth = 0.9;
    ctx.strokeRect(-9.7, -7, 19.4, 5);

    ctx.strokeStyle = '#ffd152';
    ctx.lineWidth = 1.6;
    ctx.strokeRect(-3, -6.5, 6, 4);
  } else if (accessory === 'bow') {
    ctx.translate(4, -12);
    ctx.rotate(-0.16);
    ctx.fillStyle = '#eb5d86';
    ctx.strokeStyle = '#6e1934';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.bezierCurveTo(-12, -10, -14, 6, 0, 1);
    ctx.bezierCurveTo(14, 6, 12, -10, 0, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#fff5f7';
    ctx.beginPath();
    ctx.arc(-6, -2.5, 1.3, 0, Math.PI * 2);
    ctx.arc(6, -2.5, 1.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#f57da0';
    ctx.beginPath();
    ctx.arc(0, 0.5, 3, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else if (accessory === 'shades') {
    ctx.fillStyle = '#181e24';
    ctx.strokeStyle = '#0c1014';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.roundRect(eyeX - 6.5, eyeY - 4.2, 13.5, 8.2, 2.5);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(eyeX - 6.5, eyeY - 1.5);
    ctx.lineTo(eyeX - 18, eyeY - 3.5);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(170, 232, 255, 0.8)';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(eyeX - 3, eyeY + 2);
    ctx.lineTo(eyeX + 1.5, eyeY - 2.6);
    ctx.stroke();
  } else if (accessory === 'captain') {
    ctx.translate(6, -12);
    ctx.rotate(-0.12);
    ctx.fillStyle = '#1c2b45';
    ctx.strokeStyle = '#0d1526';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.ellipse(6, 0, 12, 3.2, 0.14, 0, Math.PI);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#f8f9fa';
    ctx.beginPath();
    ctx.moveTo(-11, -1);
    ctx.lineTo(-13, -10);
    ctx.quadraticCurveTo(0, -16, 13, -9);
    ctx.lineTo(11, -1);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#1c2b45';
    ctx.fillRect(-11.2, -4.5, 22.4, 3.8);
    ctx.fillStyle = '#ffd152';
    ctx.beginPath();
    ctx.arc(0, -7.2, 2.6, 0, Math.PI * 2);
    ctx.fill();
  } else if (accessory === 'crown') {
    ctx.translate(6, -12.5);
    ctx.rotate(-0.12);
    const goldGrad = ctx.createLinearGradient(-10, -14, 10, 0);
    goldGrad.addColorStop(0, '#fff2a3');
    goldGrad.addColorStop(0.5, '#ffcc33');
    goldGrad.addColorStop(1, '#cf850a');
    ctx.fillStyle = goldGrad;
    ctx.strokeStyle = '#6e4200';
    ctx.lineWidth = 1.4;
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(-10, 0);
    ctx.lineTo(-12, -13);
    ctx.lineTo(-4.5, -6);
    ctx.lineTo(0, -16);
    ctx.lineTo(4.5, -6);
    ctx.lineTo(12, -13);
    ctx.lineTo(10, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#df3b57';
    ctx.beginPath();
    ctx.arc(0, -4.2, 2.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#29b6c4';
    ctx.beginPath();
    ctx.arc(-6, -3.5, 1.5, 0, Math.PI * 2);
    ctx.arc(6, -3.5, 1.5, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawFish(ctx: CanvasRenderingContext2D, state: GameState, reducedMotion: boolean): void {
  const fish = state.fish;
  const skin = FISH_SKINS[state.equippedSkin].palette;
  const active = state.activePowerUps;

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

  if (state.debugInvincible) {
    const pulse = reducedMotion ? 1 : 1 + Math.sin(state.elapsed * 5.2) * 0.06;
    const auraRadius = 42 * pulse;
    const auraGrad = ctx.createRadialGradient(fish.x, fish.y - 2, 10, fish.x, fish.y - 2, auraRadius + 6);
    auraGrad.addColorStop(0, 'rgba(255, 240, 160, 0.28)');
    auraGrad.addColorStop(0.55, 'rgba(98, 232, 214, 0.22)');
    auraGrad.addColorStop(1, 'rgba(98, 232, 214, 0)');
    ctx.save();
    ctx.fillStyle = auraGrad;
    ctx.beginPath();
    ctx.arc(fish.x, fish.y - 2, auraRadius + 6, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = 'rgba(255, 224, 102, 0.85)';
    ctx.lineWidth = 2.2;
    ctx.setLineDash([8, 6]);
    const rot = reducedMotion ? 0 : state.elapsed * 1.4;
    ctx.beginPath();
    ctx.arc(fish.x, fish.y - 2, auraRadius - 3, rot, rot + Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  if (active.magnetTimer > 0) {
    const ring = 34 + Math.sin(state.elapsed * 9) * 5;
    ctx.save();
    ctx.strokeStyle = 'rgba(255, 168, 152, 0.45)';
    ctx.lineWidth = 2;
    ctx.setLineDash([7, 7]);
    ctx.beginPath();
    ctx.arc(fish.x, fish.y, ring, state.elapsed * 2, state.elapsed * 2 + Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  if (active.goldenFrenzyTimer > 0) {
    const halo = ctx.createRadialGradient(fish.x, fish.y, 12, fish.x, fish.y, 44);
    halo.addColorStop(0, 'rgba(255, 232, 118, 0.45)');
    halo.addColorStop(1, 'rgba(255, 232, 118, 0)');
    ctx.save();
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(fish.x, fish.y, 44, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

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
  if (active.invincibleTimer > 0 && Math.floor(active.invincibleTimer * 12) % 2 === 0) {
    ctx.globalAlpha = 0.6;
  }

  ctx.translate(fish.x, fish.y);
  ctx.rotate(fish.pitch);

  const scaleX = 1 + fish.scaleSquash * 0.45;
  const scaleY = 1 - fish.scaleSquash * 0.35;
  ctx.scale(scaleX, scaleY);

  const wag = Math.sin(fish.tailPhase) * (fish.inAir ? 5.5 : fish.diving ? 6.2 : 4.2);

  ctx.fillStyle = skin.tail;
  ctx.strokeStyle = skin.stroke;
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

  ctx.fillStyle = skin.fin;
  ctx.beginPath();
  ctx.moveTo(-11, -10);
  ctx.quadraticCurveTo(-2, -20, 6, -11);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  const bodyGrad = ctx.createLinearGradient(0, -16, 0, 16);
  bodyGrad.addColorStop(0, skin.top);
  bodyGrad.addColorStop(0.5, skin.mid);
  bodyGrad.addColorStop(1, skin.bottom);
  ctx.fillStyle = bodyGrad;
  ctx.beginPath();
  ctx.ellipse(2, 0, 26, 14.5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = skin.stroke;
  ctx.lineWidth = 1.8;
  ctx.stroke();

  ctx.fillStyle = skin.belly;
  ctx.beginPath();
  ctx.ellipse(4, 5.5, 17, 6.2, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = skin.scale;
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

  if (skin.sparkle) {
    ctx.fillStyle = 'rgba(255, 255, 232, 0.85)';
    ctx.beginPath();
    ctx.arc(-6, -5, 1.4, 0, Math.PI * 2);
    ctx.arc(2, -7, 1.2, 0, Math.PI * 2);
    ctx.arc(-2, 4, 1.1, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.strokeStyle = skin.gill;
  ctx.lineWidth = 1.7;
  ctx.beginPath();
  ctx.arc(12, 0, 8, Math.PI * 0.62, Math.PI * 1.38);
  ctx.stroke();

  const finFlutter = Math.sin(fish.tailPhase * 1.1) * 0.25;
  ctx.save();
  ctx.translate(4, 4);
  ctx.rotate(finFlutter);
  ctx.fillStyle = skin.fin;
  ctx.strokeStyle = skin.stroke;
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.ellipse(-4, 4, 8, 4.2, -0.45, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.restore();

  ctx.strokeStyle = skin.stroke;
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  if (fish.bonked) {
    ctx.arc(24, 5, 3, Math.PI * 1.1, Math.PI * 1.9);
  } else {
    ctx.arc(22.5, 2.5, 3.8, 0.15, Math.PI * 0.72);
  }
  ctx.stroke();

  const eyeX = 16;
  const eyeY = -3.8;
  ctx.fillStyle = '#fffaf2';
  ctx.beginPath();
  ctx.arc(eyeX, eyeY, fish.inAir || fish.diving ? 5.1 : 4.7, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = skin.stroke;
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

  drawFishAccessory(ctx, state.equippedAccessory, eyeX, eyeY);

  ctx.restore();

  if (active.shieldCharges > 0) {
    const r = active.shieldCharges > 1 ? 38 : 35;
    ctx.save();
    ctx.fillStyle = 'rgba(146, 238, 255, 0.22)';
    ctx.strokeStyle = active.shieldCharges > 1 ? 'rgba(255, 240, 160, 0.9)' : 'rgba(204, 249, 255, 0.88)';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.ellipse(fish.x, fish.y - 3, r, r * 0.82, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = 'rgba(255, 255, 255, 0.55)';
    ctx.beginPath();
    ctx.ellipse(fish.x - 14, fish.y - 16, 7, 3, -0.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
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
      ctx.fillStyle = p.kind === 'gold_sparkle' ? '#ffd53d' : '#fff2a0';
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
      ? '700 22px ui-serif, Georgia, serif'
      : '700 17px ui-sans-serif, system-ui, sans-serif';
    ctx.lineWidth = 4;
    ctx.strokeStyle = 'rgba(20, 48, 56, 0.8)';
    ctx.strokeText(label.text, label.x, label.y);
    ctx.fillStyle =
      label.tone === 'gold'
        ? '#ffe066'
        : label.tone === 'powerup'
          ? '#baf5ff'
          : '#fffdf6';
    ctx.fillText(label.text, label.x, label.y);
  }

  ctx.restore();
}

function drawBiomeBanner(
  ctx: CanvasRenderingContext2D,
  state: GameState,
  width: number,
): void {
  if (state.biomeBannerTimer <= 0 || !state.biomeBannerText) {
    return;
  }
  const t = state.biomeBannerTimer / GAME_CONFIG.biomeBannerSeconds;
  const alpha = t < 0.25 ? t / 0.25 : t > 0.85 ? (1 - t) / 0.15 : 1;

  ctx.save();
  ctx.globalAlpha = Math.max(0, Math.min(1, alpha));
  ctx.font = '700 22px ui-serif, Georgia, serif';
  const label = state.biomeBannerText;
  const pillW = ctx.measureText(label).width + 38;
  const pillH = 42;
  const cx = width / 2;
  const cy = 92;

  ctx.fillStyle = 'rgba(255, 250, 240, 0.9)';
  ctx.strokeStyle = 'rgba(26, 49, 54, 0.22)';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.roundRect(cx - pillW / 2, cy - pillH / 2, pillW, pillH, pillH / 2);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#1a3136';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, cx, cy + 1);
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

  const cy = cue.y + offsetY;
  ctx.beginPath();
  ctx.moveTo(cue.x - 9, cy - dir * 4);
  ctx.lineTo(cue.x, cy + dir * 5);
  ctx.lineTo(cue.x + 9, cy - dir * 4);
  ctx.stroke();

  ctx.restore();
}

function drawDebugHitboxes(ctx: CanvasRenderingContext2D, state: GameState): void {
  ctx.save();
  ctx.lineWidth = 1.8;

  for (const obs of state.obstacles) {
    const box = getObstacleHitbox(obs);
    ctx.fillStyle = 'rgba(217, 56, 41, 0.16)';
    ctx.strokeStyle = '#d93829';
    ctx.fillRect(box.left, box.top, box.right - box.left, box.bottom - box.top);
    ctx.strokeRect(box.left, box.top, box.right - box.left, box.bottom - box.top);
  }

  const fishBox = getFishHitbox(state.fish);
  ctx.fillStyle = 'rgba(0, 210, 155, 0.2)';
  ctx.strokeStyle = '#00d29b';
  ctx.fillRect(fishBox.left, fishBox.top, fishBox.right - fishBox.left, fishBox.bottom - fishBox.top);
  ctx.strokeRect(fishBox.left, fishBox.top, fishBox.right - fishBox.left, fishBox.bottom - fishBox.top);

  ctx.setLineDash([5, 4]);
  ctx.strokeStyle = 'rgba(255, 224, 102, 0.7)';
  ctx.beginPath();
  ctx.arc(state.fish.x, state.fish.y, GAME_CONFIG.foodCollectRadius, 0, Math.PI * 2);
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
  const palette = lerpBiomePalette(state.prevBiome, state.biome, state.biomeTransition);
  const skyHeight = cam.waterScreenY / cam.scale + 10;
  const waterDepth = Math.max(RIVERBED_Y + 40, cam.worldHeight - cam.waterScreenY / cam.scale + 16);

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

  drawSkyAndScenery(ctx, state, cam, options, palette, skyHeight);
  drawRiverBody(ctx, state, cam, options, palette);

  for (const obs of state.obstacles) {
    if (obs.kind === 'rock') {
      drawRiverRock(ctx, obs, state.elapsed, palette);
    } else if (obs.kind === 'log') {
      drawFloatingLog(ctx, obs, state.elapsed, palette);
    } else {
      drawIceSheet(ctx, obs, state.elapsed);
    }
  }

  drawRiverbed(ctx, state, cam, options, palette, waterDepth);

  for (const food of state.foodItems) {
    drawFoodItem(ctx, food, state.elapsed);
  }

  for (const pickup of state.powerUpPickups) {
    drawPowerUpPickup(ctx, pickup, state.elapsed);
  }

  drawFish(ctx, state, options.reducedMotion);
  drawWaterSurface(ctx, state, cam, options);
  drawWeather(ctx, state, cam, palette, skyHeight, options.reducedMotion);

  for (const obs of state.obstacles) {
    drawOnboardingHint(ctx, obs, state.elapsed);
  }

  drawParticles(ctx, state);
  drawFloatingLabels(ctx, state);

  if (state.debugShowHitboxes) {
    drawDebugHitboxes(ctx, state);
  }

  ctx.restore();

  drawBiomeBanner(ctx, state, width);

  if (!options.reducedMotion && options.swipeCue && options.swipeCue.age < options.swipeCue.duration) {
    drawSwipeCue(ctx, options.swipeCue);
  }
}
