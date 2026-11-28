export interface WakeViewportMetrics {
  width: number;
  height: number;
}

export const resizeWakeCanvas = (canvas: HTMLCanvasElement): WakeViewportMetrics => {
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const width = window.innerWidth;
  const height = window.innerHeight;
  canvas.width = Math.floor(width * dpr);
  canvas.height = Math.floor(height * dpr);
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  return { width, height };
};

export const getChairBowY = (
  btnEl: HTMLElement,
  viewportHeight: number,
  openProgress: number
): number => {
  const rect = btnEl.getBoundingClientRect();
  const restBowY = rect.top + rect.height * 0.22;
  const endBowY = -viewportHeight * 1.25;
  return restBowY + (endBowY - restBowY) * openProgress;
};

const getLocalizedWakeX = (
  y: number,
  bowY: number,
  openProgress: number,
  viewport: WakeViewportMetrics,
  time: number
): number => {
  const centerX = viewport.width * 0.5;
  if (y <= bowY) return centerX;

  const distBehind = y - bowY;
  const maxSpread = viewport.width * 0.23;
  const spreadNorm = Math.min(distBehind / (viewport.height * 0.68), 1);
  const vCurve = Math.pow(spreadNorm, 0.85);

  const swell =
    Math.sin(distBehind * 0.032 - time * 5.2) * 7 +
    Math.cos(distBehind * 0.017 - time * 3.1) * 4;

  const wakeStrength = Math.min(openProgress * 1.35, 1);
  return centerX + (maxSpread * vCurve + swell * spreadNorm) * wakeStrength;
};

export const draw3DSurfWave = (
  ctx: CanvasRenderingContext2D,
  bowY: number,
  openProgress: number,
  side: 'left' | 'right',
  viewport: WakeViewportMetrics,
  time: number
): void => {
  const dir = side === 'left' ? -1 : 1;
  const startY = Math.max(bowY, -20);
  const endY = viewport.height + 40;
  if (startY >= endY) return;

  const steps = 65;
  const dy = (endY - startY) / steps;
  const centerX = viewport.width * 0.5;

  const waveFade = openProgress > 0.82
    ? Math.max(0, 1 - (openProgress - 0.82) / 0.18)
    : 1;
  if (waveFade <= 0.01) return;

  const crestPts: Array<{ x: number; y: number; localGain: number }> = [];
  for (let i = 0; i <= steps; i++) {
    const y = startY + i * dy;
    const wakeX = getLocalizedWakeX(y, bowY, openProgress, viewport, time);
    const offsetFromCenter = Math.abs(wakeX - centerX);
    const localGain = Math.min(offsetFromCenter / (viewport.width * 0.05), 1);

    const lobe =
      Math.sin(y * 0.055 - time * 6.5 + (side === 'left' ? 0 : 1.1)) * 7.5 +
      Math.cos(y * 0.028 - time * 4.0) * 4.5;

    const x = wakeX + dir * (lobe * localGain);
    crestPts.push({ x, y, localGain });
  }

  ctx.save();
  ctx.globalAlpha = waveFade;

  ctx.beginPath();
  crestPts.forEach((pt, idx) => {
    if (idx === 0) ctx.moveTo(pt.x, pt.y);
    else ctx.lineTo(pt.x, pt.y);
  });
  for (let i = crestPts.length - 1; i >= 0; i--) {
    const pt = crestPts[i];
    const depthWidth = (28 + Math.sin(pt.y * 0.04 - time * 4.5) * 8) * pt.localGain;
    ctx.lineTo(pt.x + dir * depthWidth, pt.y);
  }
  ctx.closePath();
  ctx.fillStyle = 'rgba(2, 62, 115, 0.24)';
  ctx.fill();

  ctx.beginPath();
  crestPts.forEach((pt, idx) => {
    if (idx === 0) ctx.moveTo(pt.x, pt.y);
    else ctx.lineTo(pt.x, pt.y);
  });
  for (let i = crestPts.length - 1; i >= 0; i--) {
    const pt = crestPts[i];
    const bodyWidth = (16 + Math.cos(pt.y * 0.05 - time * 5.2) * 5) * pt.localGain;
    ctx.lineTo(pt.x + dir * bodyWidth, pt.y);
  }
  ctx.closePath();
  ctx.fillStyle = 'rgba(14, 165, 233, 0.34)';
  ctx.fill();

  for (let i = 0; i < crestPts.length; i += 2) {
    const pt = crestPts[i];
    if (pt.localGain < 0.08) continue;

    const puffPulse = 0.75 + 0.25 * Math.sin(pt.y * 0.09 - time * 8 + i);
    const radius = (5.5 + 3.2 * Math.abs(Math.sin(pt.y * 0.045 - time * 5))) * pt.localGain * puffPulse;
    const px = pt.x + dir * (radius * 0.45);
    const py = pt.y;

    ctx.beginPath();
    ctx.arc(px + dir * 1.5, py + 2.2, radius * 1.05, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(125, 211, 252, 0.42)';
    ctx.fill();

    const grad = ctx.createRadialGradient(
      px - dir * radius * 0.25,
      py - radius * 0.25,
      radius * 0.1,
      px,
      py,
      radius
    );
    grad.addColorStop(0, 'rgba(255, 255, 255, 0.95)');
    grad.addColorStop(0.65, 'rgba(240, 249, 255, 0.78)');
    grad.addColorStop(1, 'rgba(186, 230, 253, 0.0)');

    ctx.beginPath();
    ctx.arc(px, py, radius, 0, Math.PI * 2);
    ctx.fillStyle = grad;
    ctx.fill();
  }

  for (let i = 1; i < crestPts.length - 1; i += 3) {
    const pt = crestPts[i];
    if (pt.localGain < 0.15) continue;

    const laceLen = (14 + 10 * Math.sin(pt.y * 0.07 - time * 6 + i * 0.7)) * pt.localGain;
    const laceSpread = (8 + 5 * Math.cos(pt.y * 0.05 + time * 4)) * pt.localGain;
    const x0 = pt.x + dir * 4;
    const y0 = pt.y;
    const x1 = x0 + dir * laceLen;
    const y1 = y0 + Math.sin(time * 5 + i) * 5;

    ctx.beginPath();
    ctx.moveTo(x0, y0);
    ctx.quadraticCurveTo(x0 + dir * (laceLen * 0.5), y0 - laceSpread * 0.5, x1, y1);
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.55)';
    ctx.lineWidth = 2.2;
    ctx.lineCap = 'round';
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(x1, y1, 2.2 * pt.localGain, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.75)';
    ctx.fill();
  }

  ctx.beginPath();
  crestPts.forEach((pt, idx) => {
    const hx = pt.x - dir * 1.5;
    if (idx === 0) ctx.moveTo(hx, pt.y);
    else ctx.lineTo(hx, pt.y);
  });
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.92)';
  ctx.lineWidth = 2.6;
  ctx.lineCap = 'round';
  ctx.stroke();

  ctx.restore();
};
