export interface SurfParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  stretchX: number;
  stretchY: number;
  angle: number;
  alpha: number;
  decay: number;
}

export interface FoamWeb {
  x: number;
  y: number;
  vx: number;
  vy: number;
  rx: number;
  ry: number;
  rotation: number;
  alpha: number;
  decay: number;
}

export interface WakeState {
  clusters: SurfParticle[];
  marbling: FoamWeb[];
  lastBowY: number | null;
  time: number;
}

export function createWakeState(): WakeState {
  return { clusters: [], marbling: [], lastBowY: null, time: 0 };
}

export function resetWakeState(state: WakeState): void {
  state.clusters = [];
  state.marbling = [];
  state.lastBowY = null;
}

export function spawnVolumetricSurf(
  state: WakeState,
  x: number,
  y: number,
  intensity = 1,
  chairHalfWidth = 21
): void {
  const puffCount = Math.floor(6 * intensity);
  for (let i = 0; i < puffCount; i++) {
    const side = i % 2 === 0 ? -1 : 1;
    state.clusters.push({
      x: x + side * (chairHalfWidth + 4 + Math.random() * 14),
      y: y + 6 + Math.random() * 20,
      vx: side * (1.9 + Math.random() * 2.8) * intensity,
      vy: 0.3 + Math.random() * 0.85,
      radius: (6.5 + Math.random() * 8) * Math.min(intensity, 1.2),
      stretchX: 1.35 + Math.random() * 0.55,
      stretchY: 0.62 + Math.random() * 0.32,
      angle: side * (0.28 + Math.random() * 0.35),
      alpha: 0.8 + Math.random() * 0.18,
      decay: 0.962 + Math.random() * 0.015,
    });
  }

  const webCount = Math.floor(4 * intensity);
  for (let j = 0; j < webCount; j++) {
    const side = j % 2 === 0 ? -1 : 1;
    state.marbling.push({
      x: x + side * (chairHalfWidth + 10 + Math.random() * 24),
      y: y + 12 + Math.random() * 22,
      vx: side * (1.1 + Math.random() * 1.8),
      vy: 0.2 + Math.random() * 0.55,
      rx: 10 + Math.random() * 13,
      ry: 4.5 + Math.random() * 5.5,
      rotation: side * (0.3 + Math.random() * 0.45),
      alpha: 0.52 * intensity,
      decay: 0.965,
    });
  }
}

function rollingWaveOffset(y: number, t: number, phase: number): number {
  return (
    Math.sin(y * 0.02 - t * 4.2 + phase) * 11 +
    Math.cos(y * 0.045 + t * 3.1 - phase * 1.2) * 6 +
    Math.sin(y * 0.095 - t * 5.6 + phase * 0.6) * 3
  );
}

export function getSideWakeX(
  y: number,
  side: -1 | 1,
  bowY: number,
  chairHalfWidth: number,
  expandProgress: number,
  width: number,
  height: number,
  time: number
): number {
  const centerX = width / 2;
  const frontStart = chairHalfWidth * 0.76;
  if (y <= bowY) return centerX + side * frontStart;

  const distBehindBow = y - bowY;
  // Hug both sides of the wheelchair along its wheels, then peel outward like a motorboat V-wake
  const sideFlare = Math.min(1, distBehindBow / (chairHalfWidth * 1.35)) * (chairHalfWidth * 0.42);
  const normalizedTrail = Math.min(1.65, distBehindBow / (height * 0.5));
  const curvedWake = Math.pow(normalizedTrail, 0.86);
  const trailExpandFactor = Math.pow(Math.min(1, distBehindBow / Math.max(120, height * 0.22)), 0.8);
  const baseSpread =
    frontStart +
    sideFlare +
    curvedWake * (width * 0.24) +
    expandProgress * (width * 0.58) * trailExpandFactor;

  const waveBlend = Math.min(1, distBehindBow / 44);
  const minClearance = distBehindBow > 8 ? chairHalfWidth + 2 : frontStart;
  const totalOffset = Math.max(
    minClearance,
    baseSpread + rollingWaveOffset(y, time, side * 1.15) * waveBlend
  );

  return side === -1
    ? Math.max(-80, centerX - totalOffset)
    : Math.min(width + 80, centerX + totalOffset);
}

function drawVolumetricWaveSide(
  ctx: CanvasRenderingContext2D,
  side: -1 | 1,
  bowY: number,
  chairHalfWidth: number,
  expandProgress: number,
  alpha: number,
  width: number,
  height: number,
  time: number
): void {
  if (alpha <= 0.01) return;
  const outwardDir = side;
  const pts: Array<{ x: number; y: number }> = [];

  for (let y = Math.max(-16, Math.floor(bowY)); y <= height + 16; y += 4) {
    if (y >= bowY) {
      pts.push({
        x: getSideWakeX(y, side, bowY, chairHalfWidth, expandProgress, width, height, time),
        y,
      });
    }
  }
  if (pts.length < 2) return;

  ctx.save();
  ctx.globalAlpha = alpha;

  // צל רך קרוב לקו השבר שממחיש שהגל מרים וחוצה את המסך מעל השכבה שמתחת
  ctx.save();
  ctx.beginPath();
  pts.forEach((pt, i) => {
    const inwardX = pt.x - outwardDir * 3;
    i === 0 ? ctx.moveTo(inwardX, pt.y + 2) : ctx.lineTo(inwardX, pt.y + 2);
  });
  ctx.filter = 'blur(5px)';
  ctx.strokeStyle = 'rgba(7, 89, 133, 0.28)';
  ctx.lineWidth = 10;
  ctx.lineCap = 'round';
  ctx.stroke();
  ctx.restore();

  // רצועת מים שקופה בגוון כחול-טורקיז הנפתחת משני צידי הכיסא כלפי חוץ
  const bandWidth = 92;
  ctx.beginPath();
  pts.forEach((pt, i) => (i === 0 ? ctx.moveTo(pt.x, pt.y) : ctx.lineTo(pt.x, pt.y)));
  for (let i = pts.length - 1; i >= 0; i--) {
    const taper = Math.min(1, 0.18 + ((pts[i].y - bowY) / 26) * 0.82);
    ctx.lineTo(pts[i].x + outwardDir * bandWidth * taper, pts[i].y);
  }
  ctx.closePath();

  const gradStartX = pts[0].x;
  const grad = ctx.createLinearGradient(
    gradStartX,
    0,
    gradStartX + outwardDir * (bandWidth + 60),
    0
  );
  grad.addColorStop(0, 'rgba(3, 105, 161, 0.48)');
  grad.addColorStop(0.38, 'rgba(2, 132, 199, 0.28)');
  grad.addColorStop(0.72, 'rgba(56, 189, 248, 0.1)');
  grad.addColorStop(1, 'rgba(56, 189, 248, 0)');
  ctx.fillStyle = grad;
  ctx.fill();

  // צל עומק מתחת לבטן הגל להפרדה חדה על רקע בהיר
  ctx.save();
  ctx.beginPath();
  pts.forEach((pt, i) => {
    const taper = Math.min(1, 0.22 + ((pt.y - bowY) / 22) * 0.78);
    const sx = pt.x + outwardDir * (14 * taper + Math.sin(pt.y * 0.035 + time * 3.5) * 4.5);
    i === 0 ? ctx.moveTo(sx, pt.y + 4) : ctx.lineTo(sx, pt.y + 4);
  });
  ctx.filter = 'blur(6px)';
  ctx.strokeStyle = 'rgba(7, 89, 133, 0.44)';
  ctx.lineWidth = 20;
  ctx.lineCap = 'round';
  ctx.stroke();
  ctx.restore();

  // גוף הגל הצדי
  ctx.save();
  ctx.beginPath();
  pts.forEach((pt, i) => {
    const taper = Math.min(1, 0.25 + ((pt.y - bowY) / 18) * 0.75);
    const wx = pt.x + outwardDir * (8 * taper + Math.cos(pt.y * 0.048 - time * 4.8) * 4.5);
    i === 0 ? ctx.moveTo(wx, pt.y + 2) : ctx.lineTo(wx, pt.y + 2);
  });
  ctx.filter = 'blur(3px)';
  ctx.strokeStyle = 'rgba(14, 165, 233, 0.58)';
  ctx.lineWidth = 18;
  ctx.lineCap = 'round';
  ctx.stroke();
  ctx.restore();

  // אונות קצף שמתחילות ממש משני צידי הכיסא ומתרחבות לאחור
  for (let i = 1; i < pts.length - 1; i += 2) {
    const pt = pts[i];
    const scale = Math.min(1.08, 0.34 + ((pt.y - bowY) / 28) * 0.74);

    const rx = (7.5 + Math.abs(Math.sin(pt.y * 0.075 - time * 5.2)) * 5.5) * scale;
    const ry = (9.5 + Math.cos(pt.y * 0.05) * 2.5) * scale;
    const lx = pt.x + outwardDir * (rx * 0.45);

    const puff = ctx.createRadialGradient(lx, pt.y, rx * 0.1, lx, pt.y, Math.max(rx, ry));
    puff.addColorStop(0, 'rgba(255, 255, 255, 0.98)');
    puff.addColorStop(0.55, 'rgba(224, 242, 254, 0.92)');
    puff.addColorStop(0.85, 'rgba(56, 189, 248, 0.42)');
    puff.addColorStop(1, 'rgba(56, 189, 248, 0)');

    ctx.fillStyle = puff;
    ctx.beginPath();
    ctx.ellipse(lx, pt.y, rx, ry, outwardDir * 0.22, 0, Math.PI * 2);
    ctx.fill();
  }

  // קו שיא לבן חד היוצא משני צידי הכיסא
  ctx.beginPath();
  pts.forEach((pt, i) => {
    const taper = Math.min(1, 0.3 + ((pt.y - bowY) / 14) * 0.7);
    const hx = pt.x + outwardDir * (2 * taper);
    i === 0 ? ctx.moveTo(hx, pt.y - 1) : ctx.lineTo(hx, pt.y - 1);
  });
  ctx.shadowColor = 'rgba(3, 105, 161, 0.5)';
  ctx.shadowBlur = 6;
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.98)';
  ctx.lineWidth = 5;
  ctx.lineCap = 'round';
  ctx.stroke();

  ctx.restore();
}

export function renderWakeFrame(
  ctx: CanvasRenderingContext2D,
  state: WakeState,
  dt: number,
  width: number,
  height: number,
  bowY: number,
  isActive: boolean,
  expandProgress: number,
  fadeOut: number,
  chairHalfWidth = 21
): void {
  const frameFactor = dt * 60;
  state.time += 0.036 * frameFactor;
  ctx.clearRect(0, 0, width, height);

  if (isActive && fadeOut > 0.01) {
    drawVolumetricWaveSide(
      ctx,
      -1,
      bowY,
      chairHalfWidth,
      expandProgress,
      fadeOut,
      width,
      height,
      state.time
    );
    drawVolumetricWaveSide(
      ctx,
      1,
      bowY,
      chairHalfWidth,
      expandProgress,
      fadeOut,
      width,
      height,
      state.time
    );
  }

  const decayPow = Math.pow(0.964, frameFactor);

  for (let i = state.marbling.length - 1; i >= 0; i--) {
    const m = state.marbling[i];
    m.x += m.vx * frameFactor;
    m.y += m.vy * frameFactor;
    m.rx *= Math.pow(1.011, frameFactor);
    m.ry *= Math.pow(1.007, frameFactor);
    m.alpha *= decayPow;
    if (m.alpha < 0.02) {
      state.marbling.splice(i, 1);
      continue;
    }
    ctx.save();
    ctx.translate(m.x, m.y);
    ctx.rotate(m.rotation);
    ctx.strokeStyle = `rgba(2, 132, 199, ${m.alpha * 0.7})`;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.ellipse(0, 0, m.rx, m.ry, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  for (let i = state.clusters.length - 1; i >= 0; i--) {
    const p = state.clusters[i];
    p.x += p.vx * frameFactor;
    p.y += p.vy * frameFactor;
    p.vx *= Math.pow(0.965, frameFactor);
    p.radius *= Math.pow(1.008, frameFactor);
    p.alpha *= decayPow;
    if (p.alpha < 0.025) {
      state.clusters.splice(i, 1);
      continue;
    }
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.rotate(p.angle);
    ctx.scale(p.stretchX, p.stretchY);
    const grad = ctx.createRadialGradient(0, 0, p.radius * 0.1, 0, 0, p.radius);
    grad.addColorStop(0, `rgba(255, 255, 255, ${p.alpha})`);
    grad.addColorStop(0.55, `rgba(186, 230, 253, ${p.alpha * 0.85})`);
    grad.addColorStop(1, 'rgba(14, 165, 233, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(0, 0, p.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}
