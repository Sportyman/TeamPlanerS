
import React, { useState } from 'react';
import { DefaultBoatTypes, Person, Role, Gender, BoatDefinition, GenderPrefType, GenderPrefLabels, getRoleLabel } from '../../types';
import { X, Save, AlertOctagon } from 'lucide-react';
import { RelationshipManager } from './RelationshipManager';
import { ProfileFormFields } from '../profile/ProfileFormFields';
import { useAppStore } from '../../store';
import { getClubCapabilities } from '../../services/clubCapabilitiesService';

interface PersonEditorModalProps {
    person?: Person | null;
    allPeople: Person[];
    boatDefinitions: BoatDefinition[];
    onClose: () => void;
    onSave: (person: Person) => void;
}

export const PersonEditorModal: React.FC<PersonEditorModalProps> = ({ 
    person, allPeople, boatDefinitions, onClose, onSave 
}) => {
    const { activeClub, clubs } = useAppStore();
    const currentClub = clubs.find((c) => c.id === activeClub) || (activeClub ? { id: activeClub, label: '' } : null);
    const capabilities = getClubCapabilities(currentClub, boatDefinitions);
    const isEdit = !!person;
    const [firstName, setFirstName] = useState(person?.firstName || person?.name?.split(' ')[0] || '');
    const [lastName, setLastName] = useState(person?.lastName || person?.name?.split(' ').slice(1).join(' ') || '');
    
    const [formData, setFormData] = useState<Partial<Person>>(person || {
        gender: Gender.MALE, role: Role.VOLUNTEER, rank: 3, tags: [], 
        isSkipper: false, phone: '', notes: '', preferredBoatType: '',
        genderConstraint: { type: 'NONE', strength: 'PREFER' },
        mustPairWith: [], preferPairWith: [], cannotPairWith: []
    });
    
    const [tagInput, setTagInput] = useState('');

    const handleAddTag = (e: React.KeyboardEvent) => {
        if (e.key === 'Enter' && tagInput.trim()) {
            e.preventDefault();
            const currentTags = formData.tags || [];
            if (!currentTags.includes(tagInput.trim())) {
                setFormData(prev => ({ ...prev, tags: [...currentTags, tagInput.trim()] }));
            }
            setTagInput('');
        }
    };

    const toggleRel = (targetId: string, type: 'MUST' | 'PREFER' | 'CANNOT') => {
        const must = (formData.mustPairWith || []).filter(id => id !== targetId);
        const pref = (formData.preferPairWith || []).filter(id => id !== targetId);
        const cannt = (formData.cannotPairWith || []).filter(id => id !== targetId);
        if (type === 'MUST') must.push(targetId);
        if (type === 'PREFER') pref.push(targetId);
        if (type === 'CANNOT') cannt.push(targetId);
        setFormData(prev => ({ ...prev, mustPairWith: must, preferPairWith: pref, cannotPairWith: cannt }));
    };

    const clearRel = (targetId: string) => {
        setFormData(prev => ({
            ...prev,
            mustPairWith: (prev.mustPairWith || []).filter(id => id !== targetId),
            preferPairWith: (prev.preferPairWith || []).filter(id => id !== targetId),
            cannotPairWith: (prev.cannotPairWith || []).filter(id => id !== targetId)
        }));
    };

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        const fullName = `${firstName.trim()} ${lastName.trim()}`;
        if (!fullName.trim()) return;
        const roleChanged = !isEdit || formData.role !== person?.role;

        onSave({ 
            ...formData, 
            id: formData.id || Date.now().toString(),
            name: fullName,
            firstName: firstName.trim(),
            lastName: lastName.trim(),
            needsManagerReview: false,
            managerReviewedAt: formData.managerReviewedAt || new Date().toISOString(),
            ...(roleChanged ? { roleUpdatedAt: new Date().toISOString() } : {})
        } as Person);
    };

    return (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50 animate-in fade-in">
            <div className="bg-white rounded-xl shadow-2xl w-full max-w-2xl overflow-hidden max-h-[90vh] flex flex-col">
                <div className="p-4 border-b bg-slate-50 flex justify-between items-center">
                    <h3 className="font-bold text-lg">{isEdit ? 'עריכת משתתף' : 'הוספת משתתף'}</h3>
                    <button onClick={onClose}><X className="text-slate-400 hover:text-slate-600" /></button>
                </div>
                <form onSubmit={handleSubmit} className="p-6 space-y-6 overflow-y-auto">
                    <ProfileFormFields 
                        firstName={firstName} setFirstName={setFirstName}
                        lastName={lastName} setLastName={setLastName}
                        contactEmail={formData.id?.includes('@') ? formData.id : ''}
                        setContactEmail={() => {}}
                        gender={formData.gender || Gender.MALE} setGender={val => setFormData({...formData, gender: val})}
                        primaryPhone={formData.phone || ''} setPrimaryPhone={val => setFormData({...formData, phone: val})}
                        isSkipper={capabilities.usesSkippers ? Boolean(formData.isSkipper) : false}
                        setIsSkipper={val => setFormData({...formData, isSkipper: val})}
                        showSkipperField={capabilities.usesSkippers}
                        showEmailField={Boolean(formData.id?.includes('@'))}
                    />
                    
                    <div className={`grid grid-cols-2 ${capabilities.usesBoatPreference && boatDefinitions.length > 0 ? 'sm:grid-cols-3' : ''} gap-4`}>
                        <div>
                            <label className="block text-sm font-bold text-slate-700 mb-1">תפקיד</label>
                            <select value={formData.role} onChange={e => setFormData({...formData, role: e.target.value as Role})} className="w-full border rounded-lg p-2">
                                {Object.values(Role).map(r => <option key={r} value={r}>{getRoleLabel(r, formData.gender || Gender.MALE)}</option>)}
                            </select>
                        </div>
                        <div>
                            <label className="block text-sm font-bold text-slate-700 mb-1">דירוג (1-5)</label>
                            <input type="number" min="1" max="5" value={formData.rank} onChange={e => setFormData({...formData, rank: Number(e.target.value)})} className="w-full border rounded-lg p-2" />
                        </div>
                        {capabilities.usesBoatPreference && boatDefinitions.length > 0 && (
                            <div className="col-span-2 sm:col-span-1">
                                <label className="block text-sm font-bold text-slate-700 mb-1">העדפת כלי שיט</label>
                                <select value={formData.preferredBoatType || ''} onChange={e => setFormData({...formData, preferredBoatType: e.target.value})} className="w-full border rounded-lg p-2 bg-white">
                                    <option value="">{capabilities.domain === 'KAYAK' ? 'קיאק יחיד (ברירת מחדל)' : 'אוטומטי (לפי תפקיד)'}</option>
                                    {boatDefinitions.map((b) => (
                                        <option key={b.id} value={b.id}>
                                            {capabilities.domain === 'KAYAK' && b.id === DefaultBoatTypes.DOUBLE ? `${b.label} (+ מתנדב/מדריך)` : b.label}
                                        </option>
                                    ))}
                                </select>
                                {capabilities.domain === 'KAYAK' && (
                                    <p className="text-[11px] text-slate-500 mt-1">קיאק זוגי משובץ רק בהגדרה מפורשת, בליווי מתנדב או מדריך.</p>
                                )}
                            </div>
                        )}
                    </div>

                    <div className="bg-slate-50 p-3 rounded-lg border border-slate-200 space-y-3">
                        <div className="flex items-center gap-2 text-sm font-bold text-slate-800"><AlertOctagon size={16} className="text-brand-600"/> הגדרות שיבוץ</div>
                        <div className="grid grid-cols-2 gap-2 bg-white p-2 rounded border">
                            <select value={formData.genderConstraint?.type || 'NONE'} onChange={e => setFormData({...formData, genderConstraint: { ...formData.genderConstraint!, type: e.target.value as GenderPrefType }})} className="border rounded p-1.5 text-xs">
                                {Object.entries(GenderPrefLabels).map(([k, l]) => <option key={k} value={k}>{l}</option>)}
                            </select>
                            <select value={formData.genderConstraint?.strength || 'NONE'} onChange={e => setFormData({...formData, genderConstraint: { ...formData.genderConstraint!, strength: e.target.value as any }})} className="border rounded p-1.5 text-xs">
                                <option value="NONE">ללא חשיבות</option>
                                <option value="PREFER">העדפה</option>
                                <option value="MUST">חובה קריטית</option>
                            </select>
                        </div>
                        <RelationshipManager people={allPeople} must={formData.mustPairWith || []} prefer={formData.preferPairWith || []} cannot={formData.cannotPairWith || []} onToggle={toggleRel} onClear={clearRel} currentId={formData.id} />
                    </div>

                    <div>
                        <label className="block text-sm font-bold text-slate-700 mb-1">תגיות</label>
                        <div className="border rounded-lg p-2 flex flex-wrap gap-2 min-h-[42px]">
                            {formData.tags?.map(t => <span key={t} className="bg-slate-100 text-slate-600 px-2 py-0.5 rounded text-xs flex items-center gap-1">{t}<button type="button" onClick={() => setFormData({...formData, tags: formData.tags?.filter(x => x !== t)})}><X size={12}/></button></span>)}
                            <input type="text" value={tagInput} onChange={e => setTagInput(e.target.value)} onKeyDown={handleAddTag} className="flex-1 outline-none text-sm min-w-[100px]" placeholder={capabilities.tagsPlaceholder} />
                        </div>
                    </div>

                    {isEdit && person?.activityHistory && person.activityHistory.length > 0 && (
                        <div className="bg-slate-50 p-3 rounded-lg border border-slate-200 space-y-2">
                            <div className="text-xs font-bold text-slate-700">היסטוריית פעילות ({person.activityHistory.length})</div>
                            <div className="max-h-32 overflow-y-auto divide-y divide-slate-200/70 bg-white border border-slate-200 rounded-lg text-xs">
                                {person.activityHistory.slice(0, 12).map((h, idx) => (
                                    <div key={`${h.date}_${idx}`} className="px-2.5 py-1.5 flex items-center justify-between gap-2">
                                        <span className="font-semibold text-slate-800 truncate">{getRoleLabel(h.role, formData.gender || Gender.MALE)}{capabilities.usesSkippers && h.isSkipper ? ' · סקיפר' : ''}{h.pollQuestion ? ` · ${h.pollQuestion}` : ''}</span>
                                        <span className="text-slate-500 tabular-nums shrink-0">{h.date}</span>
                                    </div>
                                ))}
                            </div>
                        </div>
                    )}

                    <div className="flex gap-2">
                        <button type="submit" className="flex-1 bg-brand-600 text-white py-3 rounded-lg font-bold hover:bg-brand-700 flex items-center justify-center gap-2"><Save size={18} /> שמור משתתף</button>
                        <button type="button" onClick={onClose} className="bg-slate-200 text-slate-700 px-4 py-3 rounded-lg font-bold">ביטול</button>
                    </div>
                </form>
            </div>
        </div>
    );
};
