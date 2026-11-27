import React from 'react';
import { Loader2 } from 'lucide-react';

export const LoadingScreen: React.FC<{ message?: string }> = ({ message = 'טוען נתונים...' }) => (
  <div className="min-h-[50vh] flex flex-col items-center justify-center gap-3 bg-[#F4F8FC] px-4">
    <div className="w-12 h-12 rounded-2xl tile-3d flex items-center justify-center text-brand-600">
      <Loader2 size={24} className="animate-spin" />
    </div>
    <p className="text-sm font-bold text-slate-600">{message}</p>
  </div>
);
