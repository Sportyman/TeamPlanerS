const getDaylightOceanGradient = (ctx: CanvasRenderingContext2D, height: number): CanvasGradient => {
  const grad = ctx.createLinearGradient(0, 0, 0, height);
  grad.addColorStop(0, '#FAFCFF');
  grad.addColorStop(0.46, '#F2F8FF');
  grad.addColorStop(0.62, '#E0F2FE');
  grad.addColorStop(0.82, '#BAE6FD');
  grad.addColorStop(1, '#7DD3FC');
  return grad;
};

const drawSunAndHorizonBackdrop = (
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  time: number
): void => {
  ctx.fillStyle = getDaylightOceanGradient(ctx, height);
  ctx.fillRect(0, 0, width, height);

  // Subtle warm sun wash from the original splash sky
  const sunX = width * 0.72;
  const sunY = height * 0.27;
  const sunRadius = Math.max(width, height) * 0.28;
  const sunGrad = ctx.createRadialGradient(sunX, sunY, 0, sunX, sunY, sunRadius);
  sunGrad.addColorStop(0, 'rgba(254, 215, 170, 0.48)');
  sunGrad.addColorStop(0.55, 'rgba(255, 237, 213, 0.2)');
  sunGrad.addColorStop(1, 'rgba(250, 252, 255, 0)');
  ctx.fillStyle = sunGrad;
  ctx.fillRect(0, 0, width, height);

  // Gentle ocean swell lines across the lower water surface
  ctx.save();
  ctx.lineWidth = 1.6;
  for (let i = 4; i <= 7; i += 1) {
    const baseY = (height / 8) * i;
    ctx.strokeStyle = i % 2 === 0 ? 'rgba(14, 165, 233, 0.14)' : 'rgba(255, 255, 255, 0.35)';
    ctx.beginPath();
    for (let x = 0; x <= width; x += 28) {
      const y = baseY + Math.sin(x * 0.011 + time * 1.1 + i * 1.4) * 5;
      if (x === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();
  }
  ctx.restore();
};

export const drawSeamlessOcean = (
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  time: number
): void => {
  drawSunAndHorizonBackdrop(ctx, width, height, time);
};

const getLocalizedWakeX = (
  y: number,
  side: -1 | 1,
  width: number,
  height: number,
  bowY: number,
  wakeSpread: number,
  time: number
): number => {
  const centerX = width / 2;
  if (y <= bowY) return centerX;

  const distBehind = y - bowY;
  const spreadFactor = Math.pow(distBehind / (height * 0.65), 1.38);
  const vHalfWidth = Math.min(width * 0.68, spreadFactor * width * 0.23) + wakeSpread;

  const primarySwell = Math.sin(y * 0.016 - time * 5.2 + side) * 9;
  const secondaryCurl = Math.cos(y * 0.036 - time * 7.8) * 4.5;
  const waveOffset = (primarySwell + secondaryCurl) * Math.min(1, distBehind / 55);

  return centerX + side * (vHalfWidth + waveOffset);
};

const traceVolumetricFoamEdge = (
  ctx: CanvasRenderingContext2D,
  side: -1 | 1,
  width: number,
  height: number,
  bowY: number,
  wakeSpread: number,
  offset: number,
  time: number
): void => {
  const steps = 68;
  const startYPoint = Math.max(0, bowY);
  const span = height - startYPoint;

  for (let i = 0; i <= steps; i += 1) {
    const ratio = i / steps;
    const y = startYPoint + span * ratio;
    const baseX = getLocalizedWakeX(y, side, width, height, bowY, wakeSpread, time);

    const taper = Math.min(1, (y - bowY) / 38);
    const lobe =
      Math.sin(y * 0.052 - time * 7.5 + side * 2) * 5.5 +
      Math.cos(y * 0.11 - time * 10.5) * 2.5;

    const x = baseX + side * (offset + lobe) * taper;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
};

export const drawVolumetricWakeSide = (
  ctx: CanvasRenderingContext2D,
  side: -1 | 1,
  width: number,
  height: number,
  bowY: number,
  wakeSpread: number,
  time: number
): void => {
  const edgeX = side === -1 ? 0 : width;

  ctx.save();
  ctx.beginPath();
  ctx.moveTo(edgeX, 0);
  ctx.lineTo(width / 2, 0);
  if (bowY > 0) ctx.lineTo(width / 2, bowY);

  const startYPoint = Math.max(0, bowY);
  const steps = 68;
  for (let i = 0; i <= steps; i += 1) {
    const y = startYPoint + (height - startYPoint) * (i / steps);
    ctx.lineTo(getLocalizedWakeX(y, side, width, height, bowY, wakeSpread, time), y);
  }

  ctx.lineTo(edgeX, height);
  ctx.closePath();

  // Clip parted panel and keep exact daylight sky/sea splash backdrop
  ctx.clip();
  drawSunAndHorizonBackdrop(ctx, width, height, time);

  // 1. Deep marine shadow beneath breaking wave belly
  ctx.beginPath();
  traceVolumetricFoamEdge(ctx, side, width, height, bowY, wakeSpread, 14, time);
  ctx.strokeStyle = 'rgba(3, 62, 108, 0.56)';
  ctx.lineWidth = 24;
  ctx.lineCap = 'round';
  ctx.stroke();

  // 2. Coastal turquoise water wall
  ctx.beginPath();
  traceVolumetricFoamEdge(ctx, side, width, height, bowY, wakeSpread, 18, time);
  ctx.strokeStyle = 'rgba(14, 138, 188, 0.48)';
  ctx.lineWidth = 34;
  ctx.stroke();

  // 3. Airy light-blue foam base
  ctx.beginPath();
  traceVolumetricFoamEdge(ctx, side, width, height, bowY, wakeSpread, 9, time);
  ctx.strokeStyle = 'rgba(135, 222, 250, 0.7)';
  ctx.lineWidth = 18;
  ctx.stroke();

  // 4. Dense rounded whitewater foam lobes
  ctx.beginPath();
  traceVolumetricFoamEdge(ctx, side, width, height, bowY, wakeSpread, 4, time);
  ctx.strokeStyle = 'rgba(244, 252, 255, 0.95)';
  ctx.lineWidth = 10;
  ctx.stroke();

  // 5. Crisp 3D-shadowed pure white crest
  ctx.save();
  ctx.shadowColor = 'rgba(3, 62, 108, 0.5)';
  ctx.shadowBlur = 7;
  ctx.shadowOffsetX = side * 4;
  ctx.shadowOffsetY = 3;
  ctx.beginPath();
  traceVolumetricFoamEdge(ctx, side, width, height, bowY, wakeSpread, 1.5, time);
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 4.5;
  ctx.stroke();
  ctx.restore();

  // 6. Secondary rolling wave swells inside the water wall
  for (let g = 1; g <= 3; g += 1) {
    ctx.beginPath();
    traceVolumetricFoamEdge(ctx, side, width, height, bowY, wakeSpread, 28 + g * 24, time);
    ctx.strokeStyle = `rgba(14, 145, 200, ${0.26 - g * 0.06})`;
    ctx.lineWidth = 3.5 - g * 0.6;
    ctx.stroke();
  }

  ctx.restore();
};
