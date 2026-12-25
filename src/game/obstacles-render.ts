import type { BiomePalette } from './biomes';
import { RIVERBED_Y } from './simulation';
import type { Obstacle } from './types';

function drawBarkTrunk(
  ctx: CanvasRenderingContext2D,
  left: number,
  top: number,
  width: number,
  height: number,
  variant: 0 | 1,
): void {
  const right = left + width;
  const midX = left + width * 0.5;
  const bottom = top + height;

  // Slightly curved natural floating cedar log silhouette
  ctx.beginPath();
  ctx.moveTo(left + 12, top + 3);
  ctx.bezierCurveTo(
    left + width * 0.32,
    top - (variant === 0 ? 4 : 1),
    left + width * 0.68,
    top + (variant === 0 ? 3 : -4),
    right - 10,
    top + 3,
  );
  ctx.quadraticCurveTo(right + 5, top + height * 0.5, right - 10, bottom - 2);
  ctx.bezierCurveTo(
    left + width * 0.66,
    bottom + 3,
    left + width * 0.32,
    bottom - 2,
    left + 12,
    bottom - 2,
  );
  ctx.quadraticCurveTo(left - 3, top + height * 0.5, left + 12, top + 3);
  ctx.closePath();

  const barkGrad = ctx.createLinearGradient(0, top - 4, 0, bottom + 3);
  barkGrad.addColorStop(0, '#ad7241');
  barkGrad.addColorStop(0.28, '#8d552c');
  barkGrad.addColorStop(0.6, '#62381d');
  barkGrad.addColorStop(0.88, '#402413');
  barkGrad.addColorStop(1, '#28170d');
  ctx.fillStyle = barkGrad;
  ctx.fill();

  ctx.strokeStyle = '#331c10';
  ctx.lineWidth = 2;
  ctx.lineJoin = 'round';
  ctx.stroke();

  // Flowing bark fissures
  ctx.strokeStyle = 'rgba(42, 22, 11, 0.48)';
  ctx.lineWidth = 1.4;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(left + 22, top + height * 0.28);
  ctx.bezierCurveTo(
    midX - 10,
    top + height * 0.22,
    midX + 8,
    top + height * 0.35,
    right - 16,
    top + height * 0.28,
  );
  ctx.moveTo(left + 18, top + height * 0.58);
  ctx.bezierCurveTo(
    midX - 8,
    top + height * 0.64,
    midX + 10,
    top + height * 0.5,
    right - 18,
    top + height * 0.6,
  );
  ctx.stroke();

  // Wood knot
  const knotX = midX + (variant === 0 ? 14 : -12);
  const knotY = top + height * 0.44;
  ctx.fillStyle = '#472816';
  ctx.beginPath();
  ctx.ellipse(knotX, knotY, 6.5, 3.8, variant === 0 ? -0.15 : 0.14, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(205, 148, 96, 0.34)';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.ellipse(knotX, knotY, 9.5, 5.2, variant === 0 ? -0.15 : 0.14, 0.3, Math.PI * 1.4);
  ctx.stroke();

  // Warm sunlit bark rim
  ctx.strokeStyle = 'rgba(246, 208, 160, 0.44)';
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.moveTo(left + 20, top + 4);
  ctx.bezierCurveTo(
    left + width * 0.35,
    top - 1,
    left + width * 0.66,
    top + 4,
    right - 16,
    top + 5,
  );
  ctx.stroke();

  // Weathered cut end-grain face on upstream end
  const endRx = Math.min(13, height * 0.22);
  const endRy = height * 0.42;
  const endX = left + endRx + 1;
  const endY = top + height * 0.5;
  ctx.fillStyle = '#dcb986';
  ctx.beginPath();
  ctx.ellipse(endX, endY, endRx, endRy, -0.05, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#4d2b16';
  ctx.lineWidth = 1.6;
  ctx.stroke();

  ctx.strokeStyle = 'rgba(130, 82, 44, 0.55)';
  ctx.lineWidth = 1.1;
  ctx.beginPath();
  ctx.ellipse(endX + 0.5, endY - 1, endRx * 0.6, endRy * 0.58, -0.05, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(endX + 0.8, endY - 1, 1.6, 0, Math.PI * 2);
  ctx.fillStyle = '#875129';
  ctx.fill();
}

/**
 * Broad, natural water-worn river boulder seated solidly onto the sandy riverbed at y = RIVERBED_Y.
 * Players always JUMP OVER rocks.
 */
export function drawRiverRock(
  ctx: CanvasRenderingContext2D,
  obs: Obstacle,
  elapsed: number,
  palette: BiomePalette,
): void {
  const hw = obs.width * 0.58;
  const topY = -obs.heightAboveWater;
  const bedY = RIVERBED_Y + 4;

  ctx.save();

  // Grounded ambient occlusion shadow pooled on the sandy riverbed
  ctx.fillStyle = 'rgba(14, 38, 46, 0.36)';
  ctx.beginPath();
  ctx.ellipse(obs.x + 6, bedY - 2, hw * 1.95, 11, 0, 0, Math.PI * 2);
  ctx.fill();

  // Main broad sloping river rock mound (one cohesive grounded granite silhouette!)
  ctx.beginPath();
  if (obs.variant === 0) {
    ctx.moveTo(obs.x - hw * 1.72, bedY);
    ctx.bezierCurveTo(obs.x - hw * 1.56, 86, obs.x - hw * 1.24, 24, obs.x - hw * 0.94, -4);
    ctx.lineTo(obs.x - hw * 0.72, topY + 14);
    ctx.lineTo(obs.x - hw * 0.24, topY);
    ctx.lineTo(obs.x + hw * 0.34, topY + 4);
    ctx.lineTo(obs.x + hw * 0.76, topY + 20);
    ctx.bezierCurveTo(obs.x + hw * 1.12, 10, obs.x + hw * 1.54, 78, obs.x + hw * 1.8, bedY);
  } else {
    ctx.moveTo(obs.x - hw * 1.78, bedY);
    ctx.bezierCurveTo(obs.x - hw * 1.52, 82, obs.x - hw * 1.2, 20, obs.x - hw * 0.88, -8);
    ctx.lineTo(obs.x - hw * 0.56, topY + 12);
    ctx.lineTo(obs.x - hw * 0.04, topY - 2);
    ctx.lineTo(obs.x + hw * 0.48, topY + 10);
    ctx.lineTo(obs.x + hw * 0.86, topY + 26);
    ctx.bezierCurveTo(obs.x + hw * 1.16, 14, obs.x + hw * 1.58, 86, obs.x + hw * 1.84, bedY);
  }
  ctx.closePath();

  const rockGrad = ctx.createLinearGradient(obs.x - hw * 0.8, topY, obs.x + hw * 0.9, bedY);
  rockGrad.addColorStop(0, palette.rockTop);
  rockGrad.addColorStop(0.28, palette.rockMid);
  rockGrad.addColorStop(0.55, palette.rockDark);
  rockGrad.addColorStop(1, palette.earthDark);
  ctx.fillStyle = rockGrad;
  ctx.fill();

  // Underwater tint glaze below waterline so the submerged base reads naturally through river water
  ctx.save();
  ctx.clip();
  ctx.fillStyle = 'rgba(18, 92, 112, 0.38)';
  ctx.fillRect(obs.x - hw * 2, 0, hw * 4, bedY + 12);

  // Diagonal sunlit stone plane above water
  ctx.fillStyle = 'rgba(248, 250, 245, 0.24)';
  ctx.beginPath();
  ctx.moveTo(obs.x - hw * 0.94, 8);
  ctx.lineTo(obs.x - hw * 0.68, topY + 12);
  ctx.lineTo(obs.x - hw * 0.12, topY);
  ctx.lineTo(obs.x - hw * 0.06, 26);
  ctx.closePath();
  ctx.fill();

  // Right shadow plane for sculptural depth
  ctx.fillStyle = 'rgba(18, 30, 38, 0.25)';
  ctx.beginPath();
  ctx.moveTo(obs.x + hw * 0.12, topY + 2);
  ctx.lineTo(obs.x + hw * 0.9, topY + 22);
  ctx.lineTo(obs.x + hw * 1.5, bedY);
  ctx.lineTo(obs.x + hw * 0.18, bedY);
  ctx.closePath();
  ctx.fill();

  // Subtle horizontal geological fracture line
  ctx.strokeStyle = 'rgba(22, 34, 42, 0.3)';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(obs.x - hw * 0.72, 12);
  ctx.quadraticCurveTo(obs.x, 4, obs.x + hw * 0.62, 18);
  ctx.moveTo(obs.x - hw * 0.95, 76);
  ctx.quadraticCurveTo(obs.x - hw * 0.1, 66, obs.x + hw * 0.88, 86);
  ctx.stroke();
  ctx.restore();

  // Crisp subtle rock outline
  ctx.strokeStyle = 'rgba(26, 38, 46, 0.64)';
  ctx.lineWidth = 2;
  ctx.lineJoin = 'round';
  ctx.stroke();

  // Riverbed companion pebbles nestled right around the foot of the rock
  ctx.fillStyle = palette.rockDark;
  ctx.beginPath();
  ctx.ellipse(obs.x - hw * 1.54, bedY - 4, 18, 8.5, -0.1, 0, Math.PI * 2);
  ctx.ellipse(obs.x + hw * 1.62, bedY - 3, 20, 9.5, 0.08, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = palette.rockMid;
  ctx.beginPath();
  ctx.ellipse(obs.x - hw * 1.24, bedY - 2, 12, 6, 0.05, 0, Math.PI * 2);
  ctx.fill();

  // Swaying underwater tuft tucked against rock foot
  const sway = Math.sin(elapsed * 3.2 + obs.id) * 4;
  ctx.strokeStyle = palette.weedColor;
  ctx.lineWidth = 2.6;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(obs.x - hw * 1.38, bedY - 4);
  ctx.quadraticCurveTo(obs.x - hw * 1.44 + sway, bedY - 20, obs.x - hw * 1.35 + sway * 1.4, bedY - 34);
  ctx.moveTo(obs.x + hw * 1.34, bedY - 4);
  ctx.quadraticCurveTo(obs.x + hw * 1.38 + sway, bedY - 18, obs.x + hw * 1.46 + sway * 1.2, bedY - 30);
  ctx.stroke();

  // Lush moss cushion (or snow cap in Frozen River!) on the boulder brow
  ctx.fillStyle = palette.mossDark;
  ctx.beginPath();
  ctx.ellipse(obs.x - hw * 0.24, topY + 7, hw * 0.44, 7, -0.14, Math.PI, Math.PI * 2);
  ctx.ellipse(obs.x + hw * 0.16, topY + 9, hw * 0.3, 5.5, 0.12, Math.PI, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = palette.mossLight;
  ctx.beginPath();
  ctx.ellipse(obs.x - hw * 0.28, topY + 4, hw * 0.28, 3.8, -0.14, Math.PI, Math.PI * 2);
  ctx.fill();

  // Lively whitewater rapids curling around the upstream face
  const foamPulse = Math.sin(elapsed * 8.5 + obs.id) * 2.4;
  ctx.fillStyle = 'rgba(244, 253, 255, 0.88)';
  ctx.beginPath();
  ctx.ellipse(obs.x - hw * 0.86, 1, 15 + foamPulse * 0.4, 5.2, -0.1, 0, Math.PI * 2);
  ctx.ellipse(obs.x - hw * 0.32, 3.2, 12, 4.2, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(232, 252, 255, 0.62)';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(obs.x + hw * 0.56, 2);
  ctx.lineTo(obs.x + hw + 20, 1);
  ctx.stroke();

  ctx.restore();
}

/**
 * Natural fallen floating cedar/driftwood log bobbing right at the waterline,
 * with organic gnarled branches & sunlit leaf clusters above and crystal-clear
 * open water below down to the sandy riverbed. Players always DIVE UNDER logs.
 */
export function drawFloatingLog(
  ctx: CanvasRenderingContext2D,
  obs: Obstacle,
  elapsed: number,
  palette: BiomePalette,
): void {
  const bob = Math.sin(elapsed * 3.1 + obs.bobPhase) * 2.0;
  const left = obs.x - obs.width / 2;
  const logBottom = obs.depthBelowWater + bob;
  const logHeight = 56;
  const logTop = logBottom - logHeight;

  ctx.save();

  // Soft shadow cast downward into the bright open swim channel beneath the floating log
  const shadeGrad = ctx.createLinearGradient(0, logBottom - 2, 0, logBottom + 36);
  shadeGrad.addColorStop(0, 'rgba(8, 38, 50, 0.34)');
  shadeGrad.addColorStop(1, 'rgba(8, 38, 50, 0)');
  ctx.fillStyle = shadeGrad;
  ctx.fillRect(left + 6, logBottom - 2, obs.width - 12, 38);

  // Faint shadow mirrored down onto the sandy riverbed (makes floating depth feel SO natural!)
  ctx.fillStyle = 'rgba(10, 32, 42, 0.16)';
  ctx.beginPath();
  ctx.ellipse(obs.x + 4, RIVERBED_Y + 2, obs.width * 0.44, 7.5, 0, 0, Math.PI * 2);
  ctx.fill();

  // Gnarled driftwood branches sprouting naturally up from the floating trunk (not a sky wall!)
  ctx.strokeStyle = '#53321b';
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  // Left angled branch
  ctx.lineWidth = 10;
  ctx.beginPath();
  ctx.moveTo(obs.x - obs.width * 0.18, logTop + 8);
  ctx.quadraticCurveTo(obs.x - obs.width * 0.28, logTop - 28, obs.x - obs.width * 0.12, logTop - 62);
  ctx.stroke();

  // Main upper forked branch
  ctx.lineWidth = 12;
  ctx.beginPath();
  ctx.moveTo(obs.x + obs.width * 0.14, logTop + 8);
  ctx.bezierCurveTo(
    obs.x + obs.width * 0.24,
    logTop - 32,
    obs.x + obs.width * 0.04,
    logTop - 68,
    obs.x + obs.width * 0.18,
    logTop - 94,
  );
  ctx.stroke();

  // Smaller side twig
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(obs.x + obs.width * 0.13, logTop - 42);
  ctx.quadraticCurveTo(obs.x + obs.width * 0.3, logTop - 52, obs.x + obs.width * 0.36, logTop - 72);
  ctx.stroke();

  // Soft sunlit foliage tufts colored by live biome (green pines / autumn gold-red / snowy teal!)
  ctx.fillStyle = palette.treeDark;
  ctx.beginPath();
  ctx.ellipse(obs.x - obs.width * 0.14, logTop - 62, 22, 13, -0.18, 0, Math.PI * 2);
  ctx.ellipse(obs.x + obs.width * 0.18, logTop - 90, 26, 15, 0.12, 0, Math.PI * 2);
  ctx.ellipse(obs.x + obs.width * 0.36, logTop - 72, 18, 11, 0.28, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = palette.treeLight;
  ctx.beginPath();
  ctx.ellipse(obs.x - obs.width * 0.18, logTop - 66, 15, 9, -0.2, 0, Math.PI * 2);
  ctx.ellipse(obs.x + obs.width * 0.14, logTop - 95, 19, 10, 0.1, 0, Math.PI * 2);
  ctx.ellipse(obs.x + obs.width * 0.34, logTop - 75, 12, 7, 0.24, 0, Math.PI * 2);
  ctx.fill();

  // Main thick floating cedar trunk right on the waterline
  drawBarkTrunk(ctx, left, logTop, obs.width, logHeight, obs.variant);

  // Subtle moss tuft on top of trunk
  ctx.fillStyle = palette.mossDark;
  ctx.beginPath();
  ctx.ellipse(obs.x - 10, logTop + 2, 16, 6, -0.04, Math.PI, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = palette.mossLight;
  ctx.beginPath();
  ctx.ellipse(obs.x - 12, logTop, 10, 3.5, -0.04, Math.PI, Math.PI * 2);
  ctx.fill();

  // Waterline ripple collar wrapping the floating log
  ctx.strokeStyle = 'rgba(244, 253, 255, 0.85)';
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.moveTo(left - 8, 1);
  ctx.quadraticCurveTo(obs.x, 5, left + obs.width + 8, 0.5);
  ctx.stroke();

  // Downstream foam trail
  ctx.fillStyle = 'rgba(232, 252, 255, 0.44)';
  ctx.beginPath();
  ctx.ellipse(left + obs.width + 12, 2, 16, 4.2, 0, 0, Math.PI * 2);
  ctx.fill();

  // Soft shimmering cue right under the log emphasizing clear open dive room
  const shimmer = 0.42 + 0.26 * Math.sin(elapsed * 5 + obs.id);
  ctx.strokeStyle = `rgba(218, 252, 255, ${shimmer})`;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(left + 16, logBottom + 6);
  ctx.lineTo(left + obs.width - 16, logBottom + 6);
  ctx.stroke();

  ctx.restore();
}

/**
 * Thick gleaming frozen river ice sheet with ragged hole edges and descending glacial ice.
 * Open water gaps between consecutive ice sheets form the "holes" players leap from and into!
 */
export function drawIceSheet(
  ctx: CanvasRenderingContext2D,
  obs: Obstacle,
  elapsed: number,
): void {
  const left = obs.x - obs.width / 2;
  const right = obs.x + obs.width / 2;
  const topY = -obs.heightAboveWater;
  const bedY = RIVERBED_Y + 4;

  ctx.save();

  // Deep translucent glacier wall beneath the ice slab so players know they must jump OVER
  const wallGrad = ctx.createLinearGradient(0, 0, 0, bedY);
  wallGrad.addColorStop(0, 'rgba(155, 224, 247, 0.85)');
  wallGrad.addColorStop(0.28, 'rgba(84, 172, 214, 0.78)');
  wallGrad.addColorStop(0.68, 'rgba(34, 108, 150, 0.72)');
  wallGrad.addColorStop(1, 'rgba(18, 66, 98, 0.6)');
  ctx.fillStyle = wallGrad;

  ctx.beginPath();
  ctx.moveTo(left + 2, 0);
  ctx.lineTo(right - 2, 0);
  ctx.lineTo(right + 4, bedY);
  ctx.lineTo(left - 4, bedY);
  ctx.closePath();
  ctx.fill();

  // Crisp translucent vertical glacial crystal facets inside the ice
  ctx.fillStyle = 'rgba(225, 248, 255, 0.22)';
  const facets = 3;
  for (let i = 0; i < facets; i += 1) {
    const fx = left + 18 + (i * (obs.width - 36)) / facets;
    ctx.beginPath();
    ctx.moveTo(fx, 4);
    ctx.lineTo(fx + 22, 4);
    ctx.lineTo(fx + 8, bedY - 12);
    ctx.lineTo(fx - 10, bedY - 12);
    ctx.closePath();
    ctx.fill();
  }

  // Jagged downward icicle lip right beneath the top frozen crust
  ctx.fillStyle = '#c8eefc';
  ctx.beginPath();
  ctx.moveTo(left, 10);
  const toothSpan = 20;
  for (let x = left; x < right; x += toothSpan) {
    const tipX = Math.min(right, x + toothSpan * 0.5);
    const tipY = 24 + ((Math.round(x + obs.id * 7) % 3) * 10);
    ctx.lineTo(tipX, tipY);
    ctx.lineTo(Math.min(right, x + toothSpan), 10);
  }
  ctx.lineTo(right, 0);
  ctx.lineTo(left, 0);
  ctx.closePath();
  ctx.fill();

  // Thick snow-topped ice slab bridging between open water holes
  const slabGrad = ctx.createLinearGradient(0, topY, 0, 14);
  slabGrad.addColorStop(0, '#ffffff');
  slabGrad.addColorStop(0.55, '#dcf3fc');
  slabGrad.addColorStop(1, '#7fc5e3');
  ctx.fillStyle = slabGrad;
  ctx.strokeStyle = '#3b7c9e';
  ctx.lineWidth = 2;
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(left - 2, 10);
  ctx.lineTo(left + 4, topY + 2);
  ctx.quadraticCurveTo(obs.x, topY - 4, right - 4, topY + 2);
  ctx.lineTo(right + 2, 10);
  ctx.quadraticCurveTo(obs.x, 15, left - 2, 10);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Crisp fractured ice-hole rims glowing softly at left & right edges
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.92)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(left - 2, 8);
  ctx.lineTo(left + 4, topY + 2);
  ctx.moveTo(right + 2, 8);
  ctx.lineTo(right - 4, topY + 2);
  ctx.stroke();

  // Gentle sparkling frost shimmer on top
  const twinkle = 0.5 + 0.5 * Math.sin(elapsed * 6 + obs.id);
  ctx.fillStyle = `rgba(255, 255, 255, ${0.5 + twinkle * 0.45})`;
  ctx.beginPath();
  ctx.arc(left + obs.width * 0.28, topY + 4, 2.5, 0, Math.PI * 2);
  ctx.arc(left + obs.width * 0.72, topY + 3, 2, 0, Math.PI * 2);
  ctx.fill();

  // Small surface cracks across snow crust
  ctx.strokeStyle = 'rgba(84, 148, 182, 0.42)';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(obs.x - 16, topY + 4);
  ctx.lineTo(obs.x - 4, topY + 12);
  ctx.lineTo(obs.x + 8, topY + 9);
  ctx.stroke();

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

  const isIce = obs.kind === 'ice';
  const isJump = obs.clearance === 'jump';
  const text = isIce ? '↑ JUMP HOLE TO HOLE' : isJump ? '↑ JUMP' : '↓ DIVE';
  const bob = Math.sin(elapsed * 6) * 4;
  const centerY = isJump ? -obs.heightAboveWater - 28 + bob : 86 + bob;

  ctx.save();
  ctx.font = '800 13px ui-sans-serif, system-ui, sans-serif';
  const textW = ctx.measureText(text).width;
  const pillW = textW + 20;
  const pillH = 26;

  ctx.fillStyle = isIce
    ? 'rgba(232, 248, 255, 0.95)'
    : isJump
      ? 'rgba(255, 248, 232, 0.94)'
      : 'rgba(224, 249, 252, 0.94)';
  ctx.strokeStyle = isIce
    ? 'rgba(42, 118, 160, 0.8)'
    : isJump
      ? 'rgba(207, 89, 49, 0.75)'
      : 'rgba(20, 106, 120, 0.78)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(obs.x - pillW / 2, centerY - pillH / 2, pillW, pillH, pillH / 2);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = isIce ? '#185073' : isJump ? '#a53f1e' : '#104f5c';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, obs.x, centerY + 0.5);
  ctx.restore();
}
