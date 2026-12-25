import type { Obstacle } from './types';

function drawNaturalLogTrunk(
  ctx: CanvasRenderingContext2D,
  left: number,
  top: number,
  width: number,
  height: number,
  variant: 0 | 1,
  withMoss: boolean,
  withBranch: boolean,
): void {
  const right = left + width;
  const midX = left + width * 0.5;
  const bottom = top + height;

  ctx.beginPath();
  ctx.moveTo(left + 10, top + 2);
  ctx.bezierCurveTo(
    left + width * 0.34,
    top - (variant === 0 ? 4 : 2),
    left + width * 0.68,
    top + (variant === 0 ? 3 : -4),
    right - 8,
    top + 3,
  );
  ctx.quadraticCurveTo(right + 5, top + height * 0.5, right - 10, bottom - 2);
  ctx.bezierCurveTo(
    left + width * 0.66,
    bottom + 3,
    left + width * 0.3,
    bottom - 2,
    left + 10,
    bottom - 1,
  );
  ctx.quadraticCurveTo(left - 2, top + height * 0.5, left + 10, top + 2);
  ctx.closePath();

  const barkGrad = ctx.createLinearGradient(0, top - 4, 0, bottom + 3);
  barkGrad.addColorStop(0, '#a86e3e');
  barkGrad.addColorStop(0.24, '#8b532c');
  barkGrad.addColorStop(0.56, '#643a1f');
  barkGrad.addColorStop(0.84, '#442615');
  barkGrad.addColorStop(1, '#2b190f');
  ctx.fillStyle = barkGrad;
  ctx.fill();

  ctx.strokeStyle = '#331d11';
  ctx.lineWidth = 2;
  ctx.lineJoin = 'round';
  ctx.stroke();

  // Flowing bark fissures
  ctx.strokeStyle = 'rgba(42, 22, 12, 0.48)';
  ctx.lineWidth = 1.4;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(left + 20, top + height * 0.25);
  ctx.bezierCurveTo(
    midX - 8,
    top + height * 0.2,
    midX + 6,
    top + height * 0.34,
    right - 14,
    top + height * 0.26,
  );
  ctx.moveTo(left + 16, top + height * 0.54);
  ctx.bezierCurveTo(
    midX - 10,
    top + height * 0.6,
    midX + 8,
    top + height * 0.46,
    right - 16,
    top + height * 0.56,
  );
  ctx.moveTo(left + 26, top + height * 0.78);
  ctx.quadraticCurveTo(midX, top + height * 0.73, right - 22, top + height * 0.8);
  ctx.stroke();

  // Natural wood knot
  const knotX = midX + (variant === 0 ? 12 : -10);
  const knotY = top + height * 0.42;
  ctx.fillStyle = '#472816';
  ctx.beginPath();
  ctx.ellipse(knotX, knotY, 6.5, 4, variant === 0 ? -0.15 : 0.12, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(205, 148, 96, 0.35)';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.ellipse(knotX, knotY, 9.5, 5.5, variant === 0 ? -0.15 : 0.12, 0.3, Math.PI * 1.4);
  ctx.stroke();

  // Sunlit highlight rim along top bark
  ctx.strokeStyle = 'rgba(244, 206, 158, 0.45)';
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.moveTo(left + 18, top + 4);
  ctx.bezierCurveTo(
    left + width * 0.36,
    top - 1,
    left + width * 0.65,
    top + 4,
    right - 16,
    top + 5,
  );
  ctx.stroke();

  // Weathered cut end-grain face on upstream side
  const endRx = Math.min(13, height * 0.25);
  const endRy = height * 0.42;
  const endX = left + endRx + 1;
  const endY = top + height * 0.5;
  ctx.fillStyle = '#d9b583';
  ctx.beginPath();
  ctx.ellipse(endX, endY, endRx, endRy, -0.06, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#4d2b16';
  ctx.lineWidth = 1.6;
  ctx.stroke();

  ctx.strokeStyle = 'rgba(130, 82, 44, 0.56)';
  ctx.lineWidth = 1.1;
  ctx.beginPath();
  ctx.ellipse(endX + 0.5, endY - 1, endRx * 0.62, endRy * 0.6, -0.05, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.ellipse(endX + 1, endY - 1.5, endRx * 0.28, endRy * 0.28, 0, 0, Math.PI * 2);
  ctx.stroke();

  if (withMoss) {
    ctx.fillStyle = '#5a8f4d';
    ctx.beginPath();
    ctx.ellipse(midX - 6, top + 1, 16, 6, -0.05, Math.PI, Math.PI * 2);
    ctx.ellipse(midX + 10, top + 2, 11, 5, 0.08, Math.PI, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#73ab5f';
    ctx.beginPath();
    ctx.ellipse(midX - 8, top - 1, 10, 3.5, -0.05, Math.PI, Math.PI * 2);
    ctx.fill();
  }

  if (withBranch) {
    ctx.strokeStyle = '#5c361c';
    ctx.lineWidth = 3.2;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(midX + 6, top + 2);
    ctx.quadraticCurveTo(midX + 12, top - 7, midX + 20, top - 12);
    ctx.stroke();

    ctx.fillStyle = '#5e9e4c';
    ctx.beginPath();
    ctx.ellipse(midX + 24, top - 13, 6.5, 3.2, -0.35, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#79bb60';
    ctx.beginPath();
    ctx.ellipse(midX + 17, top - 14, 5.2, 2.8, 0.45, 0, Math.PI * 2);
    ctx.fill();
  }
}

/**
 * Draws natural angular faceted river stones tucked beneath a jump-over log
 * so the blocked underwater lane reads clearly without dark oval blobs.
 */
function drawSupportingStones(
  ctx: CanvasRenderingContext2D,
  centerX: number,
  topWidth: number,
  waterDepth: number,
): void {
  const half = topWidth / 2;
  const maxDepth = Math.min(waterDepth, 128);

  // Left angular underwater stone
  ctx.beginPath();
  ctx.moveTo(centerX - half * 1.18, maxDepth * 0.62);
  ctx.lineTo(centerX - half * 0.92, 16);
  ctx.lineTo(centerX - half * 0.08, 12);
  ctx.lineTo(centerX + half * 0.14, maxDepth * 0.72);
  ctx.lineTo(centerX - half * 0.45, maxDepth * 0.92);
  ctx.lineTo(centerX - half * 1.04, maxDepth * 0.84);
  ctx.closePath();

  const leftGrad = ctx.createLinearGradient(centerX - half, 12, centerX, maxDepth);
  leftGrad.addColorStop(0, '#366976');
  leftGrad.addColorStop(0.55, '#1f4956');
  leftGrad.addColorStop(1, 'rgba(18, 60, 74, 0.08)');
  ctx.fillStyle = leftGrad;
  ctx.fill();

  // Right angular underwater stone
  ctx.beginPath();
  ctx.moveTo(centerX - half * 0.16, maxDepth * 0.74);
  ctx.lineTo(centerX - half * 0.04, 14);
  ctx.lineTo(centerX + half * 0.88, 18);
  ctx.lineTo(centerX + half * 1.18, maxDepth * 0.66);
  ctx.lineTo(centerX + half * 0.82, maxDepth * 0.94);
  ctx.lineTo(centerX + half * 0.1, maxDepth * 0.98);
  ctx.closePath();

  const rightGrad = ctx.createLinearGradient(centerX, 14, centerX + half, maxDepth);
  rightGrad.addColorStop(0, '#2e5d6a');
  rightGrad.addColorStop(0.55, '#183e4b');
  rightGrad.addColorStop(1, 'rgba(14, 48, 60, 0.06)');
  ctx.fillStyle = rightGrad;
  ctx.fill();

  // Crisp sunlit underwater facet edges so the stones read cleanly
  ctx.fillStyle = 'rgba(130, 218, 228, 0.14)';
  ctx.beginPath();
  ctx.moveTo(centerX - half * 0.9, 18);
  ctx.lineTo(centerX - half * 0.1, 14);
  ctx.lineTo(centerX - half * 0.25, 48);
  ctx.lineTo(centerX - half * 0.86, 44);
  ctx.closePath();
  ctx.fill();

  // Subtle dark crevice dividing the two stones
  ctx.strokeStyle = 'rgba(11, 36, 46, 0.5)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(centerX - half * 0.06, 14);
  ctx.lineTo(centerX - half * 0.14, maxDepth * 0.72);
  ctx.stroke();
}

export function drawJumpLog(
  ctx: CanvasRenderingContext2D,
  obs: Obstacle,
  elapsed: number,
  waterDepth: number,
): void {
  const bob = Math.sin(elapsed * 3.1 + obs.bobPhase) * 1.1;
  const left = obs.x - obs.width / 2;
  const top = -obs.heightAboveWater + bob;
  const logH = obs.heightAboveWater + 22;

  ctx.save();

  drawSupportingStones(ctx, obs.x, obs.width * 0.96, waterDepth);

  // Subtle wake trailing downstream
  ctx.fillStyle = 'rgba(232, 252, 255, 0.42)';
  ctx.beginPath();
  ctx.ellipse(obs.x + obs.width * 0.5, 2, 18, 4.5, 0, 0, Math.PI * 2);
  ctx.fill();

  drawNaturalLogTrunk(ctx, left, top, obs.width, logH, obs.variant, true, obs.variant === 1);

  // Lapping whitewater collar
  ctx.strokeStyle = 'rgba(244, 253, 255, 0.86)';
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.moveTo(left - 7, 1);
  ctx.quadraticCurveTo(obs.x, 5, left + obs.width + 7, 0.5);
  ctx.stroke();

  ctx.restore();
}

export function drawJumpRock(
  ctx: CanvasRenderingContext2D,
  obs: Obstacle,
  elapsed: number,
  waterDepth: number,
): void {
  const hw = Math.max(obs.width * 0.78, 40);
  const topY = -obs.heightAboveWater;
  const subY = Math.min(waterDepth, 134);

  ctx.save();

  // Clip underwater taper cleanly into a soft fade so the rock sits naturally inside the river
  const rockGrad = ctx.createLinearGradient(obs.x - hw, topY, obs.x + hw * 0.4, subY);
  rockGrad.addColorStop(0, '#a8b2b4');
  rockGrad.addColorStop(0.26, '#7f8c91');
  rockGrad.addColorStop(0.45, '#596b73');
  rockGrad.addColorStop(0.68, '#2b5563');
  rockGrad.addColorStop(1, 'rgba(18, 66, 80, 0.08)');

  // One continuous asymmetric, multi-faceted storybook river boulder!
  ctx.beginPath();
  if (obs.variant === 0) {
    ctx.moveTo(obs.x - hw * 1.18, subY * 0.74);
    ctx.lineTo(obs.x - hw * 1.04, 10);
    ctx.lineTo(obs.x - hw * 0.82, topY + 20);
    ctx.lineTo(obs.x - hw * 0.34, topY + 2);
    ctx.lineTo(obs.x + hw * 0.28, topY + 6);
    ctx.lineTo(obs.x + hw * 0.74, topY + 24);
    ctx.lineTo(obs.x + hw * 1.08, 12);
    ctx.lineTo(obs.x + hw * 1.24, subY * 0.7);
    ctx.lineTo(obs.x + hw * 0.62, subY);
    ctx.lineTo(obs.x - hw * 0.56, subY * 0.98);
  } else {
    ctx.moveTo(obs.x - hw * 1.2, subY * 0.76);
    ctx.lineTo(obs.x - hw * 1.02, 4);
    ctx.lineTo(obs.x - hw * 0.64, topY + 14);
    ctx.lineTo(obs.x - hw * 0.08, topY);
    ctx.lineTo(obs.x + hw * 0.44, topY + 10);
    ctx.lineTo(obs.x + hw * 0.86, topY + 28);
    ctx.lineTo(obs.x + hw * 1.12, 16);
    ctx.lineTo(obs.x + hw * 1.22, subY * 0.74);
    ctx.lineTo(obs.x + hw * 0.54, subY);
    ctx.lineTo(obs.x - hw * 0.64, subY * 0.96);
  }
  ctx.closePath();
  ctx.fillStyle = rockGrad;
  ctx.fill();

  // Soft sunlit left-facing granite plane
  ctx.fillStyle = 'rgba(238, 245, 242, 0.32)';
  ctx.beginPath();
  if (obs.variant === 0) {
    ctx.moveTo(obs.x - hw * 0.82, topY + 20);
    ctx.lineTo(obs.x - hw * 0.34, topY + 2);
    ctx.lineTo(obs.x - hw * 0.14, 16);
    ctx.lineTo(obs.x - hw * 0.98, 10);
  } else {
    ctx.moveTo(obs.x - hw * 0.64, topY + 14);
    ctx.lineTo(obs.x - hw * 0.08, topY);
    ctx.lineTo(obs.x - hw * 0.2, 20);
    ctx.lineTo(obs.x - hw * 0.98, 6);
  }
  ctx.closePath();
  ctx.fill();

  // Deep shadow plane on downstream right face for sharp geometric character
  ctx.fillStyle = 'rgba(24, 42, 50, 0.28)';
  ctx.beginPath();
  if (obs.variant === 0) {
    ctx.moveTo(obs.x + hw * 0.28, topY + 6);
    ctx.lineTo(obs.x + hw * 0.74, topY + 24);
    ctx.lineTo(obs.x + hw * 1.06, 12);
    ctx.lineTo(obs.x + hw * 0.12, 22);
  } else {
    ctx.moveTo(obs.x + hw * 0.06, topY + 4);
    ctx.lineTo(obs.x + hw * 0.44, topY + 10);
    ctx.lineTo(obs.x + hw * 0.86, topY + 28);
    ctx.lineTo(obs.x + hw * 1.1, 16);
    ctx.lineTo(obs.x + hw * 0.04, 24);
  }
  ctx.closePath();
  ctx.fill();

  // Crisp rocky outline strictly above/near the waterline so underwater fades naturally
  ctx.strokeStyle = 'rgba(32, 48, 56, 0.78)';
  ctx.lineWidth = 2.1;
  ctx.lineJoin = 'round';
  ctx.beginPath();
  if (obs.variant === 0) {
    ctx.moveTo(obs.x - hw * 1.04, 10);
    ctx.lineTo(obs.x - hw * 0.82, topY + 20);
    ctx.lineTo(obs.x - hw * 0.34, topY + 2);
    ctx.lineTo(obs.x + hw * 0.28, topY + 6);
    ctx.lineTo(obs.x + hw * 0.74, topY + 24);
    ctx.lineTo(obs.x + hw * 1.08, 12);
  } else {
    ctx.moveTo(obs.x - hw * 1.02, 4);
    ctx.lineTo(obs.x - hw * 0.64, topY + 14);
    ctx.lineTo(obs.x - hw * 0.08, topY);
    ctx.lineTo(obs.x + hw * 0.44, topY + 10);
    ctx.lineTo(obs.x + hw * 0.86, topY + 28);
    ctx.lineTo(obs.x + hw * 1.12, 16);
  }
  ctx.stroke();

  // Subtle internal facet ridge line
  ctx.strokeStyle = 'rgba(42, 62, 70, 0.34)';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(obs.x - hw * 0.2, topY + 4);
  ctx.lineTo(obs.x - hw * 0.06, 20);
  ctx.lineTo(obs.x + hw * 0.48, 32);
  ctx.stroke();

  // Organic layered moss clinging to crest & left shoulder
  ctx.fillStyle = '#538a47';
  ctx.beginPath();
  ctx.ellipse(obs.x - hw * 0.26, topY + 8, hw * 0.36, 6.5, -0.22, 0, Math.PI * 2);
  ctx.ellipse(obs.x + hw * 0.14, topY + 9, hw * 0.24, 5.2, 0.18, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#73ab5a';
  ctx.beginPath();
  ctx.ellipse(obs.x - hw * 0.3, topY + 5, hw * 0.22, 3.6, -0.22, 0, Math.PI * 2);
  ctx.fill();

  // Lively whitewater foam curling around upstream edge
  const foamPulse = Math.sin(elapsed * 8.5 + obs.id) * 2.2;
  ctx.fillStyle = 'rgba(244, 253, 255, 0.88)';
  ctx.beginPath();
  ctx.ellipse(obs.x - hw * 0.84, 1, 14 + foamPulse * 0.4, 5.2, -0.1, 0, Math.PI * 2);
  ctx.ellipse(obs.x - hw * 0.32, 3.5, 11, 4.2, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = 'rgba(232, 252, 255, 0.62)';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(obs.x + hw * 0.54, 2);
  ctx.lineTo(obs.x + hw + 18, 1);
  ctx.stroke();

  ctx.restore();
}

export function drawDiveTree(
  ctx: CanvasRenderingContext2D,
  obs: Obstacle,
  elapsed: number,
  skyHeight: number,
): void {
  const bob = Math.sin(elapsed * 2.9 + obs.bobPhase) * 1.4;
  const left = obs.x - obs.width / 2;
  const bottomY = obs.depthBelowWater + bob;
  const canopyTop = -skyHeight - 36;

  ctx.save();

  // Soft shadow cast into the clear open water below
  const shadeGrad = ctx.createLinearGradient(0, bottomY - 2, 0, bottomY + 34);
  shadeGrad.addColorStop(0, 'rgba(8, 42, 54, 0.34)');
  shadeGrad.addColorStop(1, 'rgba(8, 42, 54, 0)');
  ctx.fillStyle = shadeGrad;
  ctx.fillRect(left + 4, bottomY - 2, obs.width - 8, 36);

  // Heavy mossy boughs reaching seamlessly past the top edge of the viewport
  ctx.strokeStyle = '#4f311c';
  ctx.lineWidth = 18;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(obs.x - obs.width * 0.14, 0 + bob);
  ctx.bezierCurveTo(
    obs.x - obs.width * 0.2,
    -90,
    obs.x - obs.width * 0.02,
    -180,
    obs.x - obs.width * 0.16,
    canopyTop,
  );
  ctx.moveTo(obs.x + obs.width * 0.16, -2 + bob);
  ctx.bezierCurveTo(
    obs.x + obs.width * 0.28,
    -85,
    obs.x + obs.width * 0.12,
    -175,
    obs.x + obs.width * 0.24,
    canopyTop,
  );
  ctx.stroke();

  ctx.strokeStyle = '#754b2c';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(obs.x - obs.width * 0.16, -8 + bob);
  ctx.bezierCurveTo(
    obs.x - obs.width * 0.22,
    -92,
    obs.x - obs.width * 0.04,
    -180,
    obs.x - obs.width * 0.18,
    canopyTop,
  );
  ctx.stroke();

  // Solid dark foliage core behind scalloped lobes so ZERO sky gaps/notches peek through!
  ctx.fillStyle = '#2d593c';
  ctx.beginPath();
  ctx.roundRect(
    obs.x - obs.width * 0.62,
    canopyTop,
    obs.width * 1.24,
    skyHeight + 36 - 48,
    38,
  );
  ctx.fill();

  // Lush scalloped storybook canopy layers filling seamlessly upward
  const layers = [
    { color: '#2f5d3e', yOffset: -74, rx: obs.width * 0.72, ry: 50 },
    { color: '#3e7349', yOffset: -132, rx: obs.width * 0.8, ry: 64 },
    { color: '#4c8653', yOffset: -196, rx: obs.width * 0.84, ry: 72 },
  ];
  for (const layer of layers) {
    const cy = layer.yOffset + bob;
    if (cy - layer.ry > 0) continue;
    ctx.fillStyle = layer.color;
    ctx.beginPath();
    ctx.ellipse(obs.x - layer.rx * 0.3, cy + 8, layer.rx * 0.58, layer.ry * 0.78, -0.08, 0, Math.PI * 2);
    ctx.ellipse(obs.x + layer.rx * 0.3, cy + 6, layer.rx * 0.58, layer.ry * 0.78, 0.1, 0, Math.PI * 2);
    ctx.ellipse(obs.x, cy - 6, layer.rx * 0.74, layer.ry * 0.88, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Sun-dappled leaf highlights
  ctx.fillStyle = 'rgba(130, 192, 102, 0.42)';
  ctx.beginPath();
  ctx.ellipse(obs.x - obs.width * 0.24, -148 + bob, 26, 15, -0.2, 0, Math.PI * 2);
  ctx.ellipse(obs.x + obs.width * 0.16, -96 + bob, 22, 12, 0.18, 0, Math.PI * 2);
  ctx.fill();

  // Gently swaying hanging moss wisps
  ctx.strokeStyle = 'rgba(104, 156, 82, 0.82)';
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  for (let i = -2; i <= 2; i += 1) {
    const mx = obs.x + i * (obs.width * 0.18);
    const sway = Math.sin(elapsed * 2.4 + obs.id + i) * 3;
    ctx.beginPath();
    ctx.moveTo(mx, -42 + bob);
    ctx.quadraticCurveTo(mx + sway, -24 + bob, mx + sway * 1.4, -10 + bob);
    ctx.stroke();
  }

  drawNaturalLogTrunk(ctx, left, bottomY - 46, obs.width, 46, obs.variant, true, false);

  ctx.strokeStyle = 'rgba(244, 253, 255, 0.84)';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(left - 6, 1);
  ctx.quadraticCurveTo(obs.x, 4.5, left + obs.width + 6, 0.5);
  ctx.stroke();

  const shimmer = 0.48 + 0.28 * Math.sin(elapsed * 5 + obs.id);
  ctx.strokeStyle = `rgba(218, 252, 255, ${shimmer})`;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(left + 12, bottomY + 5);
  ctx.lineTo(left + obs.width - 12, bottomY + 5);
  ctx.stroke();

  ctx.restore();
}

export function drawDiveArchRock(
  ctx: CanvasRenderingContext2D,
  obs: Obstacle,
  elapsed: number,
  skyHeight: number,
): void {
  const halfW = obs.width / 2;
  const topEdge = -skyHeight - 36;
  const bottomY = obs.depthBelowWater;

  ctx.save();

  const shadeGrad = ctx.createLinearGradient(0, bottomY - 2, 0, bottomY + 34);
  shadeGrad.addColorStop(0, 'rgba(8, 42, 54, 0.36)');
  shadeGrad.addColorStop(1, 'rgba(8, 42, 54, 0)');
  ctx.fillStyle = shadeGrad;
  ctx.fillRect(obs.x - halfW + 4, bottomY - 2, obs.width - 8, 36);

  ctx.beginPath();
  ctx.moveTo(obs.x - halfW * 1.16, topEdge);
  ctx.lineTo(obs.x + halfW * 1.16, topEdge);
  ctx.bezierCurveTo(obs.x + halfW * 1.24, -155, obs.x + halfW * 0.94, -76, obs.x + halfW * 1.06, -12);
  ctx.quadraticCurveTo(obs.x + halfW * 1.04, bottomY - 6, obs.x + halfW * 0.72, bottomY - 2);
  ctx.quadraticCurveTo(obs.x, bottomY + 8, obs.x - halfW * 0.72, bottomY - 2);
  ctx.quadraticCurveTo(obs.x - halfW * 1.04, bottomY - 6, obs.x - halfW * 1.08, -14);
  ctx.bezierCurveTo(obs.x - halfW * 0.96, -82, obs.x - halfW * 1.22, -162, obs.x - halfW * 1.16, topEdge);
  ctx.closePath();

  const rockGrad = ctx.createLinearGradient(obs.x - halfW, topEdge * 0.5, obs.x + halfW, bottomY);
  rockGrad.addColorStop(0, '#788488');
  rockGrad.addColorStop(0.35, '#6d797e');
  rockGrad.addColorStop(0.7, '#4c5e66');
  rockGrad.addColorStop(1, '#2a4550');
  ctx.fillStyle = rockGrad;
  ctx.fill();

  ctx.strokeStyle = 'rgba(30, 44, 50, 0.76)';
  ctx.lineWidth = 2.1;
  ctx.lineJoin = 'round';
  ctx.stroke();

  ctx.strokeStyle = 'rgba(218, 228, 228, 0.22)';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(obs.x - halfW * 0.95, -138);
  ctx.quadraticCurveTo(obs.x, -128, obs.x + halfW * 0.96, -142);
  ctx.moveTo(obs.x - halfW * 0.98, -78);
  ctx.quadraticCurveTo(obs.x - halfW * 0.1, -66, obs.x + halfW * 0.94, -84);
  ctx.moveTo(obs.x - halfW * 0.92, -22);
  ctx.quadraticCurveTo(obs.x, -12, obs.x + halfW * 0.9, -20);
  ctx.stroke();

  ctx.fillStyle = 'rgba(232, 238, 234, 0.22)';
  ctx.beginPath();
  ctx.moveTo(obs.x - halfW * 0.94, -155);
  ctx.quadraticCurveTo(obs.x - halfW * 0.42, -110, obs.x - halfW * 0.5, -14);
  ctx.lineTo(obs.x - halfW * 0.96, -18);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = '#538a49';
  ctx.beginPath();
  ctx.ellipse(obs.x - halfW * 0.44, -82, 20, 7.5, 0.08, 0, Math.PI * 2);
  ctx.ellipse(obs.x + halfW * 0.36, -138, 22, 8.5, -0.06, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#6da45a';
  ctx.beginPath();
  ctx.ellipse(obs.x - halfW * 0.48, -85, 13, 4.5, 0.08, 0, Math.PI * 2);
  ctx.ellipse(obs.x + halfW * 0.32, -141, 14, 5, -0.06, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = 'rgba(92, 148, 76, 0.85)';
  ctx.lineWidth = 2.6;
  ctx.lineCap = 'round';
  const vineOffsets = [-0.52, -0.26, 0.38];
  vineOffsets.forEach((frac, i) => {
    const vx = obs.x + halfW * frac;
    const startY = i === 2 ? -134 : -78;
    const sway = Math.sin(elapsed * 2.2 + obs.id + i) * 3;
    ctx.beginPath();
    ctx.moveTo(vx, startY);
    ctx.quadraticCurveTo(vx + sway, startY + 26, vx - sway * 0.8, startY + 46);
    ctx.stroke();
  });

  const dropCycle = (elapsed * 1.55 + obs.id * 0.37) % 1;
  ctx.fillStyle = `rgba(218, 250, 255, ${0.78 * (1 - dropCycle)})`;
  ctx.beginPath();
  ctx.arc(obs.x - halfW * 0.25, bottomY + 4 + dropCycle * 28, 2.3, 0, Math.PI * 2);
  ctx.arc(obs.x + halfW * 0.28, bottomY + 2 + ((dropCycle + 0.5) % 1) * 28, 2.1, 0, Math.PI * 2);
  ctx.fill();

  const foamPulse = Math.sin(elapsed * 8.5 + obs.id) * 2.2;
  ctx.fillStyle = 'rgba(244, 253, 255, 0.86)';
  ctx.beginPath();
  ctx.ellipse(obs.x - halfW * 0.78, 1, 12 + foamPulse * 0.4, 5, -0.1, 0, Math.PI * 2);
  ctx.ellipse(obs.x - halfW * 0.2, 3.2, 10, 4, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

export function drawOnboardingHint(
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
