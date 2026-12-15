import React from 'react';
import { ExternalLink, Maximize2 } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Club } from '../../types';
import { AtlasScreenDef } from '../../config/tempScreenAtlasCatalog';
import { MarinaWeatherSnapshot } from '../../services/weather/marinaWeatherService';
import { ScreenMockBody } from './ScreenMockBody';

export type AtlasViewportMode = 'mobile' | 'desktop';

interface ScreenPreviewFrameProps {
  screen: AtlasScreenDef;
  viewportMode: AtlasViewportMode;
  zoomPercent: number;
  previewClub: Club | null;
  forcePreviewWeather: boolean;
  marinaState: {
    weather: MarinaWeatherSnapshot | null;
    isLoading: boolean;
    error: string | null;
    refresh: () => void;
  };
  onInspect: (screen: AtlasScreenDef) => void;
}

export const ScreenPreviewFrame: React.FC<ScreenPreviewFrameProps> = ({
  screen,
  viewportMode,
  zoomPercent,
  previewClub,
  forcePreviewWeather,
  marinaState,
  onInspect,
}) => {
  const virtualWidth = viewportMode === 'mobile' ? 390 : 960;
  const virtualHeight = viewportMode === 'mobile' ? 580 : 620;
  const scale = zoomPercent / 100;
  const scaledWidth = Math.round(virtualWidth * scale);
  const scaledHeight = Math.round(virtualHeight * scale);
  const hasWeather = screen.weatherType !== 'NONE';

  return (
    <article
      style={{ width: Math.max(scaledWidth + 24, 240) }}
      className="bg-white border border-slate-200 rounded-2xl shadow-sm p-3 flex flex-col gap-2.5 break-inside-avoid print:border-slate-400 print:shadow-none"
    >
      <div className="flex items-start justify-between gap-2">
        <div className="flex items-start gap-2 min-w-0">
          <span className="w-7 h-7 rounded-lg bg-slate-900 text-white text-xs font-black flex items-center justify-center shrink-0">
            #{screen.number}
          </span>
          <div className="min-w-0">
            <h2 className="text-xs sm:text-sm font-extrabold text-slate-900 truncate">{screen.title}</h2>
            <span
              className={`inline-block mt-0.5 text-[10px] font-bold px-2 py-0.5 rounded-md ${
                hasWeather ? 'bg-sky-50 text-sky-800 border border-sky-200' : 'bg-slate-100 text-slate-600'
              }`}
            >
              {screen.weatherLabel}
            </span>
          </div>
        </div>
        <div className="flex items-center gap-1 shrink-0 print:hidden">
          <button
            type="button"
            onClick={() => onInspect(screen)}
            title="הגדל ופתח בזום"
            aria-label={`הגדל עמוד ${screen.number}`}
            className="min-h-[30px] min-w-[30px] rounded-lg border border-slate-200 bg-slate-50 hover:bg-sky-50 text-slate-700 hover:text-brand-700 flex items-center justify-center transition-colors"
          >
            <Maximize2 size={13} />
          </button>
          {screen.route && (
            <Link
              to={screen.route}
              title="פתח עמוד אמיתי"
              aria-label={`פתח עמוד ${screen.title}`}
              className="min-h-[30px] min-w-[30px] rounded-lg border border-slate-200 bg-slate-50 hover:bg-brand-50 text-slate-700 hover:text-brand-700 flex items-center justify-center transition-colors"
            >
              <ExternalLink size={13} />
            </Link>
          )}
        </div>
      </div>

      <button
        type="button"
        onClick={() => onInspect(screen)}
        aria-label={`תצוגה מוגדלת לעמוד ${screen.number} ${screen.title}`}
        className="mx-auto rounded-xl border border-slate-200 overflow-hidden bg-[#F4F8FC] text-right block hover:ring-2 hover:ring-brand-400 transition-shadow cursor-zoom-in"
        style={{ width: scaledWidth, height: scaledHeight }}
      >
        <div
          dir="rtl"
          className="origin-top-right pointer-events-none select-none overflow-hidden"
          style={{ width: virtualWidth, height: virtualHeight, transform: `scale(${scale})` }}
        >
          <ScreenMockBody
            screen={screen}
            previewClub={previewClub}
            forcePreviewWeather={forcePreviewWeather}
            marinaState={marinaState}
          />
        </div>
      </button>
    </article>
  );
};
