import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { ChevronLeft, ChevronRight, ExternalLink, Monitor, Smartphone, X, ZoomIn, ZoomOut } from 'lucide-react';
import { Club } from '../../types';
import { AtlasScreenDef } from '../../config/tempScreenAtlasCatalog';
import { MarinaWeatherSnapshot } from '../../services/weather/marinaWeatherService';
import { ScreenMockBody } from './ScreenMockBody';
import { AtlasViewportMode } from './ScreenPreviewFrame';

interface TempAtlasInspectorModalProps {
  screen: AtlasScreenDef;
  totalCount: number;
  initialViewport: AtlasViewportMode;
  previewClub: Club | null;
  forcePreviewWeather: boolean;
  marinaState: {
    weather: MarinaWeatherSnapshot | null;
    isLoading: boolean;
    error: string | null;
    refresh: () => void;
  };
  onClose: () => void;
  onNavigateOffset: (delta: number) => void;
}

export const TempAtlasInspectorModal: React.FC<TempAtlasInspectorModalProps> = ({
  screen,
  totalCount,
  initialViewport,
  previewClub,
  forcePreviewWeather,
  marinaState,
  onClose,
  onNavigateOffset,
}) => {
  const [viewportMode, setViewportMode] = useState<AtlasViewportMode>(initialViewport);
  const [zoom, setZoom] = useState<number>(initialViewport === 'mobile' ? 95 : 75);

  const virtualWidth = viewportMode === 'mobile' ? 390 : 1024;
  const virtualHeight = viewportMode === 'mobile' ? 680 : 660;
  const scale = zoom / 100;

  return (
    <div className="fixed inset-0 z-[90] bg-slate-900/75 backdrop-blur-sm p-3 sm:p-6 flex flex-col">
      <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl max-w-6xl w-full mx-auto flex-1 flex flex-col overflow-hidden">
        <div className="px-4 py-3 border-b border-slate-200 bg-slate-50 flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-2 min-w-0">
            <span className="px-2.5 py-1 rounded-lg bg-slate-900 text-white text-xs font-black">
              #{screen.number} / {totalCount}
            </span>
            <div className="min-w-0">
              <div className="text-sm font-extrabold text-slate-900 truncate">{screen.title}</div>
              <div className="text-[11px] font-semibold text-slate-500 truncate">{screen.weatherLabel}</div>
            </div>
          </div>

          <div className="flex items-center gap-1.5 flex-wrap">
            <button type="button" onClick={() => onNavigateOffset(-1)} className="min-h-[34px] px-2.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-100 text-xs font-bold flex items-center gap-1">
              <ChevronRight size={14} /> הקודם
            </button>
            <button type="button" onClick={() => onNavigateOffset(1)} className="min-h-[34px] px-2.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-100 text-xs font-bold flex items-center gap-1">
              הבא <ChevronLeft size={14} />
            </button>

            <div className="h-5 w-px bg-slate-200 mx-1" />

            <button
              type="button"
              onClick={() => setViewportMode((m) => (m === 'mobile' ? 'desktop' : 'mobile'))}
              className="min-h-[34px] px-2.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-100 text-xs font-bold flex items-center gap-1"
            >
              {viewportMode === 'mobile' ? <Smartphone size={14} /> : <Monitor size={14} />}
              <span>{viewportMode === 'mobile' ? 'מובייל' : 'מחשב'}</span>
            </button>

            <button type="button" onClick={() => setZoom((z) => Math.max(40, z - 15))} aria-label="הקטן" className="min-h-[34px] min-w-[34px] rounded-lg border border-slate-200 bg-white hover:bg-slate-100 flex items-center justify-center">
              <ZoomOut size={14} />
            </button>
            <span className="text-xs font-black text-slate-700 w-10 text-center tabular-nums">{zoom}%</span>
            <button type="button" onClick={() => setZoom((z) => Math.min(140, z + 15))} aria-label="הגדל" className="min-h-[34px] min-w-[34px] rounded-lg border border-slate-200 bg-white hover:bg-slate-100 flex items-center justify-center">
              <ZoomIn size={14} />
            </button>

            {screen.route && (
              <Link to={screen.route} onClick={onClose} className="min-h-[34px] px-2.5 rounded-lg bg-brand-600 text-white hover:bg-brand-700 text-xs font-bold flex items-center gap-1">
                <ExternalLink size={13} /> לעמוד האמיתי
              </Link>
            )}

            <button type="button" onClick={onClose} aria-label="סגור" className="min-h-[34px] min-w-[34px] rounded-lg border border-slate-200 bg-white hover:bg-red-50 text-slate-600 hover:text-red-600 flex items-center justify-center">
              <X size={16} />
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-auto p-6 bg-slate-100 flex justify-center items-start">
          <div
            className="rounded-2xl border border-slate-300 shadow-lg bg-[#F4F8FC] overflow-hidden shrink-0"
            style={{ width: Math.round(virtualWidth * scale), height: Math.round(virtualHeight * scale) }}
          >
            <div
              dir="rtl"
              className="origin-top-right overflow-hidden"
              style={{ width: virtualWidth, height: virtualHeight, transform: `scale(${scale})` }}
            >
              <ScreenMockBody
                screen={screen}
                previewClub={previewClub}
                forcePreviewWeather={forcePreviewWeather}
                marinaState={marinaState}
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
