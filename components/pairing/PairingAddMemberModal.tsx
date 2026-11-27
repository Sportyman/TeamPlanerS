import React, { useState } from 'react';
import { Lock, Plus, Search, ShipWheel, UserPlus, X } from 'lucide-react';
import { Person, getRoleLabel } from '../../types';

interface PairingAddMemberModalProps {
  isOpen: boolean;
  allClubPeople: Person[];
  assignments: Map<string, string>;
  onClose: () => void;
  onAssignExisting: (personId: string) => void;
  onAddGuest: (name: string) => void;
}

export const PairingAddMemberModal: React.FC<PairingAddMemberModalProps> = ({
  isOpen,
  allClubPeople,
  assignments,
  onClose,
  onAssignExisting,
  onAddGuest,
}) => {
  const [search, setSearch] = useState('');
  const [activeTab, setActiveTab] = useState<'EXISTING' | 'GUEST'>('EXISTING');
  const [guestName, setGuestName] = useState('');

  if (!isOpen) return null;
  const filteredPeople = allClubPeople.filter((p) => p.name.includes(search));

  const handleGuestSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!guestName.trim()) return;
    onAddGuest(guestName.trim());
    setGuestName('');
  };

  return (
    <div className="fixed inset-0 z-[100] flex items-end sm:items-center justify-center bg-slate-900/45 backdrop-blur-sm p-0 sm:p-4" onClick={onClose}>
      <div className="bg-white w-full sm:max-w-md rounded-t-3xl sm:rounded-3xl shadow-2xl flex flex-col max-h-[82vh] overflow-hidden border border-slate-200" onClick={(e) => e.stopPropagation()}>
        <div className="px-5 py-4 border-b border-slate-100 flex justify-between items-center bg-slate-50">
          <h3 className="font-extrabold text-base text-slate-900">הוספת משתתף לכלי שיט</h3>
          <button type="button" onClick={onClose} aria-label="סגור" className="min-h-[44px] min-w-[44px] flex items-center justify-center text-slate-400 hover:text-slate-700">
            <X size={20} />
          </button>
        </div>

        <div className="flex border-b border-slate-100">
          <button type="button" onClick={() => setActiveTab('EXISTING')} className={`flex-1 min-h-[44px] text-sm font-bold transition-colors ${activeTab === 'EXISTING' ? 'text-brand-700 border-b-2 border-brand-600 bg-sky-50/60' : 'text-slate-500 hover:bg-slate-50'}`}>
            בחר מרשימה
          </button>
          <button type="button" onClick={() => setActiveTab('GUEST')} className={`flex-1 min-h-[44px] text-sm font-bold transition-colors ${activeTab === 'GUEST' ? 'text-brand-700 border-b-2 border-brand-600 bg-sky-50/60' : 'text-slate-500 hover:bg-slate-50'}`}>
            אורח חדש
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-4">
          {activeTab === 'EXISTING' ? (
            <div className="space-y-3">
              <div className="relative">
                <Search className="absolute right-3 top-3 text-slate-400" size={18} />
                <input
                  type="text"
                  placeholder="חפש חבר..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="w-full min-h-[44px] pr-10 pl-4 py-2 border border-slate-200 rounded-xl focus:ring-2 focus:ring-brand-500 outline-none text-sm"
                />
              </div>
              <div className="space-y-2">
                {filteredPeople.length > 0 ? filteredPeople.map((p) => {
                  const assignedTo = assignments.get(p.id);
                  const isAssigned = Boolean(assignedTo);
                  return (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => !isAssigned && onAssignExisting(p.id)}
                      disabled={isAssigned}
                      className={`w-full min-h-[48px] text-right p-3 border rounded-xl flex items-center justify-between transition-colors ${isAssigned ? 'bg-slate-50 border-slate-100 cursor-not-allowed opacity-60' : 'hover:bg-slate-50 border-slate-200'}`}
                    >
                      <div>
                        <div className="font-bold text-slate-900 flex items-center gap-1.5 text-sm">
                          <span>{p.name}</span>
                          {p.isSkipper && <ShipWheel size={13} className="text-brand-600" />}
                        </div>
                        <div className="flex gap-2 text-xs text-slate-500 mt-0.5">
                          <span>{getRoleLabel(p.role, p.gender)}</span>
                          {isAssigned && <span className="font-bold text-brand-700 flex items-center gap-1"><Lock size={10} /> {assignedTo}</span>}
                        </div>
                      </div>
                      {!isAssigned && <Plus size={18} className="text-slate-400" />}
                    </button>
                  );
                }) : (
                  <div className="text-center py-8 text-slate-400 text-sm">לא נמצאו תוצאות.</div>
                )}
              </div>
            </div>
          ) : (
            <form onSubmit={handleGuestSubmit} className="space-y-4 pt-2">
              <div>
                <label className="block text-sm font-bold text-slate-700 mb-1.5">שם האורח</label>
                <input
                  type="text"
                  value={guestName}
                  onChange={(e) => setGuestName(e.target.value)}
                  className="w-full min-h-[44px] px-4 py-2 border border-slate-200 rounded-xl focus:ring-2 focus:ring-brand-500 outline-none text-sm"
                  placeholder="הכנס שם מלא"
                  autoFocus
                  required
                />
              </div>
              <button type="submit" className="w-full min-h-[48px] bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-xl flex items-center justify-center gap-2 text-sm">
                <UserPlus size={18} />
                <span>הוסף לאימון</span>
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};
