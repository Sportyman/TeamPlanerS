import React, { useMemo, useState } from 'react';
import { Monitor, Printer, Smartphone, Waves, ZoomIn, ZoomOut } from 'lucide-react';
import { ATLAS_SCREENS, AtlasScreenDef } from '../config/tempScreenAtlasCatalog';
import { useAppStore } from '../store';
import { useMarinaWeather } from '../hooks/useMarinaWeather';
import { AtlasViewportMode, ScreenPreviewFrame } from '../components/tempAtlas/ScreenPreviewFrame';
import { TempAtlasInspectorModal } from '../components/tempAtlas/TempAtlasInspectorModal';

type WeatherFilter = 'ALL' | 'WITH_WEATHER' | 'WITHOUT_WEATHER';

export const TempScreenAtlasPage: React.FC = () => {
  const { clubs, activeClub } = useAppStore();
  const marinaState = useMarinaWeather(true);

  const [viewportMode, setViewportMode] = useState<AtlasViewportMode>('mobile');
  const [zoomPercent, setZoomPercent] = useState<number>(60);
  const [filter, setFilter] = useState<WeatherFilter>('ALL');
  const [forcePreviewWeather, setForcePreviewWeather] = useState<boolean>(true);
  const [inspected, setInspected] = useState<AtlasScreenDef | null>(null);

  const previewClub = useMemo(
    () => clubs.find((c) => c.id === activeClub) || clubs[0] || null,
    [clubs, activeClub]
  );

  const filteredScreens = useMemo(() => {
    if (filter === 'WITH_WEATHER') return ATLAS_SCREENS.filter((s) => s.weatherType !== 'NONE');
    if (filter === 'WITHOUT_WEATHER') return ATLAS_SCREENS.filter((s) => s.weatherType === 'NONE');
    return ATLAS_SCREENS;
  }, [filter]);

  const handleViewportChange = (next: AtlasViewportMode) => {
    setViewportMode(next);
    setZoomPercent(next === 'mobile' ? 60 : 35);
  };

  const handleNavigateInspected = (delta: number) => {
    if (!inspected || filteredScreens.length === 0) return;
    const idx = filteredScreens.findIndex((s) => s.number === inspected.number);
    const nextIdx = (idx + delta + filteredScreens.length) % filteredScreens.length;
    setInspected(filteredScreens[nextIdx]);
  };

  const withWeatherCount = ATLAS_SCREENS.filter((s) => s.weatherType !== 'NONE').length;

  return (
    <div className="max-w-[1400px] mx-auto space-y-5 pb-10">
      <header className="bg-white border border-slate-200 rounded-2xl p-4 shadow-xs space-y-3 print:border-none print:shadow-none print:p-0">
        <div className="flex items-start justify-between gap-3 flex-wrap">
          <div>
            <h1 className="text-xl sm:text-2xl font-black text-slate-900">
              פריסה חזותית של כל עמודי האפליקציה (1–{ATLAS_SCREENS.length})
            </h1>
            <p className="text-xs text-slate-500 font-semibold mt-0.5">
              סקירה ממוספרת להשוואת מיקום ונראות חלונות המדדים בכל מסך. לחיצה על כל עמוד פותחת תצוגה מוגדלת.
            </p>
          </div>
          <button
            type="button"
            onClick={() => window.print()}
            className="min-h-[38px] px-3.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold flex items-center gap-1.5 print:hidden"
          >
            <Printer size={14} /> <span>הדפס / PDF</span>
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2 pt-1 print:hidden">
          <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-xl">
            <button
              type="button"
              onClick={() => handleViewportChange('mobile')}
              className={`min-h-[32px] px-2.5 rounded-lg text-xs font-bold flex items-center gap-1.5 ${
                viewportMode === 'mobile' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
              }`}
            >
              <Smartphone size={13} /> מובייל
            </button>
            <button
              type="button"
              onClick={() => handleViewportChange('desktop')}
              className={`min-h-[32px] px-2.5 rounded-lg text-xs font-bold flex items-center gap-1.5 ${
                viewportMode === 'desktop' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
              }`}
            >
              <Monitor size={13} /> מחשב
            </button>
          </div>

          <div className="flex items-center gap-1.5 bg-slate-100 px-2.5 py-1 rounded-xl">
            <button
              type="button"
              onClick={() => setZoomPercent((z) => Math.max(25, z - 10))}
              aria-label="הקטן תצוגה"
              className="p-1 rounded-md hover:bg-white text-slate-700"
            >
              <ZoomOut size={14} />
            </button>
            <input
              type="range"
              min={25}
              max={105}
              step={5}
              value={zoomPercent}
              onChange={(e) => setZoomPercent(Number(e.target.value))}
              aria-label="רמת זום"
              className="w-24 sm:w-32 accent-brand-600"
            />
            <button
              type="button"
              onClick={() => setZoomPercent((z) => Math.min(105, z + 10))}
              aria-label="הגדל תצוגה"
              className="p-1 rounded-md hover:bg-white text-slate-700"
            >
              <ZoomIn size={14} />
            </button>
            <span className="text-xs font-black text-slate-800 w-9 text-center tabular-nums">{zoomPercent}%</span>
            {[30, 50, 75, 100].map((preset) => (
              <button
                key={preset}
                type="button"
                onClick={() => setZoomPercent(preset)}
                className={`hidden sm:inline-flex px-2 py-0.5 rounded-md text-[11px] font-bold ${
                  zoomPercent === preset ? 'bg-brand-600 text-white' : 'bg-white text-slate-600 hover:bg-slate-200'
                }`}
              >
                {preset}%
              </button>
            ))}
          </div>

          <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-xl">
            <button type="button" onClick={() => setFilter('ALL')} className={`px-2.5 py-1 rounded-lg text-xs font-bold ${filter === 'ALL' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'}`}>
              הכל ({ATLAS_SCREENS.length})
            </button>
            <button type="button" onClick={() => setFilter('WITH_WEATHER')} className={`px-2.5 py-1 rounded-lg text-xs font-bold ${filter === 'WITH_WEATHER' ? 'bg-white text-brand-700 shadow-xs' : 'text-slate-600'}`}>
              עם מדדים ({withWeatherCount})
            </button>
            <button type="button" onClick={() => setFilter('WITHOUT_WEATHER')} className={`px-2.5 py-1 rounded-lg text-xs font-bold ${filter === 'WITHOUT_WEATHER' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'}`}>
              ללא מדדים ({ATLAS_SCREENS.length - withWeatherCount})
            </button>
          </div>

          <button
            type="button"
            onClick={() => setForcePreviewWeather((v) => !v)}
            className={`min-h-[34px] px-2.5 rounded-xl border text-xs font-bold flex items-center gap-1.5 ${
              forcePreviewWeather ? 'border-sky-300 bg-sky-50 text-sky-900' : 'border-slate-200 bg-white text-slate-600'
            }`}
          >
            <Waves size={13} />
            <span>{forcePreviewWeather ? 'מדדי ים מופעלים להדגמה' : 'לפי מצב החוג בפועל'}</span>
          </button>
        </div>
      </header>

      <div className="flex flex-wrap gap-4 items-start justify-center sm:justify-start">
        {filteredScreens.map((screen) => (
          <ScreenPreviewFrame
            key={screen.id}
            screen={screen}
            viewportMode={viewportMode}
            zoomPercent={zoomPercent}
            previewClub={previewClub}
            forcePreviewWeather={forcePreviewWeather}
            marinaState={marinaState}
            onInspect={setInspected}
          />
        ))}
      </div>

      {inspected && (
        <TempAtlasInspectorModal
          screen={inspected}
          totalCount={ATLAS_SCREENS.length}
          initialViewport={viewportMode}
          previewClub={previewClub}
          forcePreviewWeather={forcePreviewWeather}
          marinaState={marinaState}
          onClose={() => setInspected(null)}
          onNavigateOffset={handleNavigateInspected}
        />
      )}
    </div>
  );
};
