export interface NumericSeriesPoint {
  x: number;
  val: number;
}

export interface LinearTrendEvaluation {
  direction: 'RISING' | 'FALLING';
  fittedDelta: number;
  startVal: number;
  endVal: number;
  peakVal: number;
  minVal: number;
  r2: number;
  stepConsistency: number;
}

export const evaluateConsistentTrend = (params: {
  points: NumericSeriesPoint[];
  minDelta: number;
  minStepConsistency: number;
  minRSquared: number;
  stepEpsilon?: number;
}): LinearTrendEvaluation | null => {
  const { points, minDelta, minStepConsistency, minRSquared, stepEpsilon = 0.25 } = params;
  const n = points.length;
  if (n < 2) return null;

  const minVal = Math.min(...points.map((p) => p.val));
  const maxVal = Math.max(...points.map((p) => p.val));
  const rawRange = maxVal - minVal;
  if (rawRange < minDelta) return null;

  const meanX = points.reduce((sum, p) => sum + p.x, 0) / n;
  const meanY = points.reduce((sum, p) => sum + p.val, 0) / n;

  let num = 0;
  let denX = 0;
  let denY = 0;
  for (const p of points) {
    const dx = p.x - meanX;
    const dy = p.val - meanY;
    num += dx * dy;
    denX += dx * dx;
    denY += dy * dy;
  }

  if (denX === 0 || denY === 0) return null;
  const slope = num / denX;
  const xSpan = points[n - 1].x - points[0].x;
  const fittedDelta = Math.round(slope * xSpan * 10) / 10;
  if (Math.abs(fittedDelta) < minDelta) return null;

  const direction: 'RISING' | 'FALLING' = fittedDelta > 0 ? 'RISING' : 'FALLING';
  const r2 = (num * num) / (denX * denY);
  if (n >= 3 && r2 < minRSquared) return null;

  // Reject single-hour spike where almost all movement occurs in a single transition
  const stepDiffs: number[] = [];
  for (let i = 1; i < n; i += 1) {
    stepDiffs.push(points[i].val - points[i - 1].val);
  }
  const matchingSteps = stepDiffs.filter((d) =>
    direction === 'RISING' ? d > stepEpsilon : d < -stepEpsilon
  ).length;
  const stepConsistency = stepDiffs.length > 0 ? matchingSteps / stepDiffs.length : 0;
  if (n >= 3 && stepConsistency < minStepConsistency) return null;

  const maxSingleStep = Math.max(...stepDiffs.map((d) => Math.abs(d)), 0);
  if (n >= 3 && matchingSteps < 2 && maxSingleStep >= rawRange * 0.85) return null;

  return {
    direction,
    fittedDelta,
    startVal: Math.round(points[0].val * 10) / 10,
    endVal: Math.round(points[n - 1].val * 10) / 10,
    peakVal: Math.round(maxVal * 10) / 10,
    minVal: Math.round(minVal * 10) / 10,
    r2,
    stepConsistency,
  };
};
