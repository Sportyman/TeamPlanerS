import React from 'react';
import { Loader2 } from 'lucide-react';

export const LoadingScreen: React.FC<{ message?: string }> = ({ message = 'טוען נתונים מהענן...' }) => (
  <div className="min-h-[60vh] flex flex-col items-center justify-center space-y-4 bg-[#FAFCFF] px-4">
    <Loader2 size={44} className="text-brand-600 animate-spin" />
    <div className="text-center">
      <h2 className="text-xl font-extrabold text-slate-900 tracking-tight">{message}</h2>
      <p className="text-slate-500 text-sm mt-1">אנחנו מוודאים שהמידע שלך מעודכן</p>
    </div>
  </div>
);
