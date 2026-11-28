import { getSideWakeX } from './wakeRenderer';

export interface WakeSplitClipResult {
  isSplit: boolean;
  isTopBreached: boolean;
  fullClipPath: string;
  leftClipPath: string;
  rightClipPath: string;
}

const roundPx = (val: number): string => `${Math.round(val * 10) / 10}px`;
const clamp = (val: number, min: number, max: number): number => Math.min(max, Math.max(min, val));

const buildSampleYs = (startY: number, height: number): number[] => {
  const ys: number[] = [startY];
  const nearBow = [startY + 10, startY + 24, startY + 42];
  for (const ny of nearBow) {
    if (ny < height) ys.push(ny);
  }
  const tailStart = Math.min(height, startY + 42);
  const steps = 24;
  for (let i = 1; i <= steps; i++) {
    const y = tailStart + ((height - tailStart) * i) / steps;
    if (y > ys[ys.length - 1] + 0.5) {
      ys.push(y);
    }
  }
  if (ys[ys.length - 1] < height) ys.push(height);
  return ys;
};

export function buildWakeSplitClipPaths(
  progress: number,
  bowY: number,
  chairHalfWidth: number,
  expandProgress: number,
  width: number,
  height: number,
  time: number
): WakeSplitClipResult {
  if (progress <= 0.005 || width <= 0 || height <= 0) {
    return {
      isSplit: false,
      isTopBreached: false,
      fullClipPath: 'none',
      leftClipPath: 'none',
      rightClipPath: 'none',
    };
  }

  const apexY = bowY + 4;
  if (apexY >= height - 1) {
    return {
      isSplit: false,
      isTopBreached: false,
      fullClipPath: 'none',
      leftClipPath: 'none',
      rightClipPath: 'none',
    };
  }

  const centerX = width / 2;

  if (apexY > 0) {
    const ys = buildSampleYs(apexY, height);
    const leftPts = ys.map((y) => ({
      x: clamp(getSideWakeX(y, -1, bowY, chairHalfWidth, expandProgress, width, height, time), 0, centerX),
      y,
    }));
    const rightPts = ys.map((y) => ({
      x: clamp(getSideWakeX(y, 1, bowY, chairHalfWidth, expandProgress, width, height, time), centerX, width),
      y,
    }));

    const coords: string[] = [
      '0px 0px',
      `${roundPx(width)} 0px`,
      `${roundPx(width)} ${roundPx(height)}`,
    ];

    for (let i = rightPts.length - 1; i >= 0; i--) {
      coords.push(`${roundPx(rightPts[i].x)} ${roundPx(rightPts[i].y)}`);
    }
    coords.push(`${roundPx(centerX)} ${roundPx(apexY)}`);
    for (let i = 0; i < leftPts.length; i++) {
      coords.push(`${roundPx(leftPts[i].x)} ${roundPx(leftPts[i].y)}`);
    }
    coords.push(`0px ${roundPx(height)}`);

    return {
      isSplit: true,
      isTopBreached: false,
      fullClipPath: `polygon(${coords.join(', ')})`,
      leftClipPath: 'none',
      rightClipPath: 'none',
    };
  }

  // Chair bow has crossed top edge (apexY <= 0): screen is parted into left & right sea wings
  const ys = buildSampleYs(0, height);
  const leftCoords: string[] = ['0px 0px'];
  for (let i = 0; i < ys.length; i++) {
    const y = ys[i];
    const lx = clamp(getSideWakeX(y, -1, bowY, chairHalfWidth, expandProgress, width, height, time), 0, centerX);
    leftCoords.push(`${roundPx(lx)} ${roundPx(y)}`);
  }
  leftCoords.push(`0px ${roundPx(height)}`);

  const rightCoords: string[] = [`${roundPx(width)} 0px`, `${roundPx(width)} ${roundPx(height)}`];
  for (let i = ys.length - 1; i >= 0; i--) {
    const y = ys[i];
    const rx = clamp(getSideWakeX(y, 1, bowY, chairHalfWidth, expandProgress, width, height, time), centerX, width);
    rightCoords.push(`${roundPx(rx)} ${roundPx(y)}`);
  }

  return {
    isSplit: true,
    isTopBreached: true,
    fullClipPath: 'none',
    leftClipPath: `polygon(${leftCoords.join(', ')})`,
    rightClipPath: `polygon(${rightCoords.join(', ')})`,
  };
}
