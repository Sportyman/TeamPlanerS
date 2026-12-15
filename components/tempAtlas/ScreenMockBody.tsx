import React from 'react';
import { Calendar, Cloud, Link2, MapPin, Menu, MessageSquare, Settings, Ship, Shield, Users, Waves } from 'lucide-react';
import { Club } from '../../types';
import { AtlasScreenDef } from '../../config/tempScreenAtlasCatalog';
import { MarinaWeatherSnapshot } from '../../services/weather/marinaWeatherService';
import { ScreenWeatherSlot } from './ScreenWeatherSlot';

interface ScreenMockBodyProps {
  screen: AtlasScreenDef;
  previewClub: Club | null;
  forcePreviewWeather: boolean;
  marinaState: {
    weather: MarinaWeatherSnapshot | null;
    isLoading: boolean;
    error: string | null;
    refresh: () => void;
  };
}

const BlockRow: React.FC<{ count?: number; height?: string }> = ({ count = 2, height = 'h-16' }) => (
  <div className={`grid gap-2.5 ${count === 3 ? 'grid-cols-3' : count === 1 ? 'grid-cols-1' : 'grid-cols-2'}`}>
    {Array.from({ length: count }).map((_, i) => (
      <div key={i} className={`${height} rounded-2xl bg-white border border-slate-200/80 shadow-xs p-3 flex items-center gap-2`}>
        <div className="w-7 h-7 rounded-lg bg-slate-100 shrink-0" />
        <div className="flex-1 space-y-1.5">
          <div className="h-2.5 w-2/3 bg-slate-200 rounded" />
          <div className="h-2 w-1/2 bg-slate-100 rounded" />
        </div>
      </div>
    ))}
  </div>
);

export const ScreenMockBody: React.FC<ScreenMockBodyProps> = ({
  screen,
  previewClub,
  forcePreviewWeather,
  marinaState,
}) => {
  const clubTitle = previewClub?.label || 'החוג הנבחר';

  if (screen.layoutKind === 'SPLASH') {
    return (
      <div className="min-h-full bg-gradient-to-b from-[#072643] via-[#0c4a73] to-[#0a6fa3] text-white p-6 flex flex-col justify-between">
        <div className="text-center space-y-2 pt-2">
          <div className="w-12 h-12 rounded-2xl bg-white/15 border border-white/25 mx-auto flex items-center justify-center">
            <Waves size={24} className="text-sky-200" />
          </div>
          <div className="text-xl font-black tracking-tight">אתגרים · שיבוץ חכם</div>
          <div className="text-xs text-sky-100/80">מסך פתיחה ונעילה</div>
        </div>
        <div className="my-4 bg-white/95 rounded-3xl p-3 text-slate-900 shadow-xl">
          <ScreenWeatherSlot weatherType="MARINA_SPLASH" previewClub={previewClub} forcePreviewWeather={forcePreviewWeather} marinaState={marinaState} />
        </div>
        <div className="h-11 rounded-full bg-white/20 border border-white/30 flex items-center justify-center text-xs font-extrabold">
          החלק לפתיחת המערכת
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-full bg-[#F4F8FC] flex flex-col">
      <div className="h-12 bg-white border-b border-sky-100 px-4 flex items-center justify-between shrink-0">
        <div className="flex items-center gap-2">
          <Menu size={18} className="text-slate-600" />
          <span className="font-black text-sm text-slate-900">אתגרים</span>
          {screen.layoutKind !== 'LANDING' && screen.layoutKind !== 'LOGIN' && (
            <span className="text-[11px] font-bold text-brand-700 bg-sky-50 px-2 py-0.5 rounded-lg">{clubTitle}</span>
          )}
        </div>
        <div className="flex items-center gap-1.5 text-slate-400">
          <Cloud size={15} />
          <div className="w-6 h-6 rounded-full bg-sky-100" />
        </div>
      </div>

      <div className="p-4 space-y-3.5 flex-1">
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-base font-extrabold text-slate-900 truncate">{screen.title}</h3>
          <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-slate-200/70 text-slate-600 shrink-0" dir="ltr">
            {screen.route || 'LOCK'}
          </span>
        </div>

        {(screen.layoutKind === 'STEP_1' || screen.layoutKind === 'STEP_2' || screen.layoutKind === 'STEP_3') && (
          <div className="grid grid-cols-3 gap-1.5 bg-white p-1.5 rounded-xl border border-slate-200 text-[11px] font-bold text-center">
            <div className={`py-1.5 rounded-lg ${screen.layoutKind === 'STEP_1' ? 'bg-brand-600 text-white' : 'text-slate-500'}`}>1. נוכחות</div>
            <div className={`py-1.5 rounded-lg ${screen.layoutKind === 'STEP_2' ? 'bg-brand-600 text-white' : 'text-slate-500'}`}>2. ציוד</div>
            <div className={`py-1.5 rounded-lg ${screen.layoutKind === 'STEP_3' ? 'bg-brand-600 text-white' : 'text-slate-500'}`}>3. שיבוץ</div>
          </div>
        )}

        <ScreenWeatherSlot
          weatherType={screen.weatherType}
          previewClub={previewClub}
          forcePreviewWeather={forcePreviewWeather}
          marinaState={marinaState}
        />

        {screen.layoutKind === 'LANDING' && <BlockRow count={2} height="h-24" />}
        {screen.layoutKind === 'LOGIN' && (
          <div className="bg-white rounded-2xl border border-slate-200 p-5 text-center space-y-3">
            <div className="font-extrabold text-sm text-slate-800">כניסה למערכת אתגרים</div>
            <div className="h-10 w-48 mx-auto rounded-xl bg-slate-900 text-white text-xs font-bold flex items-center justify-center">המשך עם Google</div>
          </div>
        )}
        {(screen.layoutKind === 'STEP_1' || screen.layoutKind === 'PEOPLE') && (
          <div className="space-y-2.5">
            <div className="bg-white rounded-2xl border border-slate-200 p-3 flex items-center justify-between text-xs font-bold text-slate-700">
              <span className="flex items-center gap-1.5"><MessageSquare size={14} className="text-emerald-600" /> סקר וואטסאפ ורשימת נוכחים</span>
              <span className="text-brand-600 flex items-center gap-1"><Users size={13} /> חברים</span>
            </div>
            <BlockRow count={3} height="h-14" />
          </div>
        )}
        {(screen.layoutKind === 'STEP_2' || screen.layoutKind === 'INVENTORY') && (
          <div className="space-y-2.5">
            <div className="bg-white rounded-2xl border border-slate-200 p-3 text-xs font-bold text-slate-700 flex items-center gap-2">
              <Ship size={15} className="text-orange-600" /> בחירת כלי שיט והרכבי צוות
            </div>
            <BlockRow count={2} height="h-20" />
          </div>
        )}
        {screen.layoutKind === 'STEP_3' && (
          <div className="space-y-2.5">
            <div className="rounded-xl bg-emerald-50 border border-emerald-200 px-3 py-2 text-[11px] font-bold text-emerald-800">
              חלון המדדים מוסתר בשלב 3 לטובת לוח השיבוץ
            </div>
            <BlockRow count={2} height="h-32" />
          </div>
        )}
        {screen.layoutKind === 'WHATSAPP_DASH' && (
          <div className="space-y-2.5">
            <div className="bg-white rounded-xl border border-slate-200 p-2 flex gap-2 text-[11px] font-bold text-slate-600">
              <span className="px-2.5 py-1 rounded-lg bg-brand-50 text-brand-700">סיכום הצבעות</span>
              <span className="px-2.5 py-1">מיפוי משתתפים</span>
              <span className="px-2.5 py-1">הגדרות</span>
            </div>
            <BlockRow count={2} height="h-20" />
          </div>
        )}
        {(screen.layoutKind === 'SCHEDULE' || screen.layoutKind === 'WEATHER_SETTINGS') && (
          <div className="bg-white rounded-2xl border border-slate-200 p-3.5 space-y-2 text-xs font-bold text-slate-700">
            <div className="flex items-center gap-1.5">
              {screen.layoutKind === 'SCHEDULE' ? <MapPin size={14} className="text-brand-600" /> : <Settings size={14} className="text-sky-600" />}
              <span>{screen.layoutKind === 'SCHEDULE' ? 'הגדרת ימים, שעות ומפה' : 'מחווני סף גלים, רוח והתרעה'}</span>
            </div>
            <div className="h-20 rounded-xl bg-slate-100 border border-dashed border-slate-300" />
          </div>
        )}
        {(screen.layoutKind === 'MANAGE_MENU' || screen.layoutKind === 'SUPER_ADMIN' || screen.layoutKind === 'WHATSAPP_PAIRING' || screen.layoutKind === 'MEMBERSHIPS' || screen.layoutKind === 'INVITES' || screen.layoutKind === 'PUBLIC_MISC') && (
          <div className="space-y-2.5">
            <div className="bg-white rounded-2xl border border-slate-200 p-3 flex items-center gap-2 text-xs font-bold text-slate-700">
              {screen.layoutKind === 'SUPER_ADMIN' ? <Shield size={15} className="text-brand-600" /> : screen.layoutKind === 'WHATSAPP_PAIRING' ? <Link2 size={15} className="text-emerald-600" /> : <Calendar size={15} className="text-brand-600" />}
              <span>{screen.subtitle}</span>
            </div>
            <BlockRow count={2} height="h-24" />
          </div>
        )}
      </div>
    </div>
  );
};
