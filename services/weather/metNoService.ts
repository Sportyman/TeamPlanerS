export interface MetNoHourPoint {
  isoHour: string;
  temperatureC: number | null;
  windSpeedKmh: number | null;
  windDirectionDeg: number | null;
  cloudCoverPct: number | null;
  precipMm: number | null;
  weatherCode: number | null;
  inferredPrecipProbPct: number | null;
}

const ilFormatter = new Intl.DateTimeFormat('en-CA', {
  timeZone: 'Asia/Jerusalem',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
  hour: '2-digit',
  hour12: false,
});

const toIsraelIsoHour = (utcIso: string): string | null => {
  const dt = new Date(utcIso);
  if (Number.isNaN(dt.getTime())) return null;
  const parts = ilFormatter.formatToParts(dt);
  const get = (t: string) => parts.find((p) => p.type === t)?.value || '00';
  const hh = String(Number(get('hour')) % 24).padStart(2, '0');
  return `${get('year')}-${get('month')}-${get('day')}T${hh}:00`;
};

const mapMetSymbolToWmo = (symbolCode?: string, precipMm?: number | null): { code: number | null; prob: number | null } => {
  if (!symbolCode) return { code: null, prob: null };
  const base = symbolCode.replace(/_(day|night|polartwilight)$/i, '').toLowerCase();

  if (base.includes('thunder')) return { code: 95, prob: 90 };
  if (base.includes('heavyrainshowers')) return { code: 82, prob: 90 };
  if (base.includes('heavyrain')) return { code: 65, prob: 90 };
  if (base.includes('lightrainshowers')) return { code: 80, prob: 75 };
  if (base.includes('lightrain')) return { code: 61, prob: 75 };
  if (base.includes('rainshowers')) {
    if (precipMm !== null && precipMm !== undefined && precipMm > 0 && precipMm < 0.25) {
      return { code: 51, prob: 70 };
    }
    return { code: precipMm !== null && precipMm !== undefined && precipMm >= 1.5 ? 81 : 80, prob: 80 };
  }
  if (base.includes('rain') || base.includes('sleet')) {
    if (precipMm !== null && precipMm !== undefined && precipMm > 0 && precipMm < 0.25) {
      return { code: 51, prob: 72 };
    }
    return { code: precipMm !== null && precipMm !== undefined && precipMm >= 1.5 ? 63 : 61, prob: 82 };
  }
  if (base.includes('fog')) return { code: 45, prob: 10 };
  if (base === 'cloudy') return { code: 3, prob: precipMm && precipMm > 0 ? 55 : 20 };
  if (base === 'partlycloudy') return { code: 2, prob: 10 };
  if (base === 'fair') return { code: 1, prob: 5 };
  if (base === 'clearsky') return { code: 0, prob: 0 };

  return { code: null, prob: null };
};

export const fetchMetNoHourlyMap = async (
  lat: number,
  lng: number,
  forceRefresh = false
): Promise<Map<string, MetNoHourPoint> | null> => {
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), 4500);
  try {
    const url = `https://api.met.no/weatherapi/locationforecast/2.0/compact?lat=${lat.toFixed(4)}&lon=${lng.toFixed(4)}`;
    const res = await fetch(url, {
      signal: controller.signal,
      cache: forceRefresh ? 'no-store' : 'default',
    });
    if (!res.ok) return null;

    const json = await res.json();
    const series: any[] = json?.properties?.timeseries;
    if (!Array.isArray(series)) return null;

    const out = new Map<string, MetNoHourPoint>();
    for (const item of series) {
      const isoHour = toIsraelIsoHour(item?.time);
      if (!isoHour) continue;

      const instant = item?.data?.instant?.details || {};
      const next1 = item?.data?.next_1_hours;
      const next6 = item?.data?.next_6_hours;
      const rawPrecip1 = typeof next1?.details?.precipitation_amount === 'number' ? next1.details.precipitation_amount : null;
      const rawPrecip6 = typeof next6?.details?.precipitation_amount === 'number' ? Math.round((next6.details.precipitation_amount / 6) * 100) / 100 : null;
      const precipMm = rawPrecip1 ?? rawPrecip6;
      const symbolCode: string | undefined = next1?.summary?.symbol_code || next6?.summary?.symbol_code;
      const mapped = mapMetSymbolToWmo(symbolCode, precipMm);

      const windMs = typeof instant.wind_speed === 'number' ? instant.wind_speed : null;
      const windSpeedKmh = windMs !== null ? Math.round(windMs * 3.6 * 10) / 10 : null;
      const tempC = typeof instant.air_temperature === 'number' ? instant.air_temperature : null;
      const windDir = typeof instant.wind_from_direction === 'number' ? instant.wind_from_direction : null;
      const cloudPct = typeof instant.cloud_area_fraction === 'number' ? instant.cloud_area_fraction : null;

      let inferredProb = mapped.prob;
      if (precipMm !== null && precipMm >= 0.5) inferredProb = Math.max(inferredProb ?? 0, 85);
      else if (precipMm !== null && precipMm >= 0.1) inferredProb = Math.max(inferredProb ?? 0, 72);
      else if (precipMm !== null && precipMm >= 0.01) inferredProb = Math.max(inferredProb ?? 0, 62);

      out.set(isoHour, {
        isoHour,
        temperatureC: tempC,
        windSpeedKmh,
        windDirectionDeg: windDir,
        cloudCoverPct: cloudPct,
        precipMm,
        weatherCode: mapped.code,
        inferredPrecipProbPct: inferredProb,
      });
    }
    return out;
  } catch {
    return null;
  } finally {
    window.clearTimeout(timer);
  }
};
