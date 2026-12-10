import { useState, useMemo } from 'react';
import { useAppStore } from '../../store';
import { usePermissions } from '../usePermissions';
import { isTargetHiddenFromViewerByEmail } from '../../services/auth/adminHierarchyVisibility';
import { Person } from '../../types';

export const useUserSearch = () => {
  const { people, protectedAdmins, superAdmins } = useAppStore();
  const { highestTier: viewerTier } = usePermissions();
  const [query, setQuery] = useState('');

  const results = useMemo(() => {
    const trimmed = query.trim().toLowerCase();
    if (trimmed.length < 2) return [];

    return people
      .filter((p) => {
        const contactEmail = (p as Person & { email?: string; contactEmail?: string }).email
          || (p as Person & { email?: string; contactEmail?: string }).contactEmail
          || (p.id.includes('@') ? p.id : '');
        if (isTargetHiddenFromViewerByEmail(contactEmail, viewerTier, protectedAdmins, superAdmins)) {
          return false;
        }
        return (
          p.name.toLowerCase().includes(trimmed) ||
          (p.phone && p.phone.includes(trimmed)) ||
          p.id.toLowerCase().includes(trimmed)
        );
      })
      .reduce((acc: Person[], current) => {
        if (!acc.some((item) => item.id === current.id)) acc.push(current);
        return acc;
      }, []);
  }, [people, query, viewerTier, protectedAdmins, superAdmins]);

  const isEmail = useMemo(() => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(query.trim()), [query]);
  const isBlockedManualEmail = isEmail && isTargetHiddenFromViewerByEmail(query.trim(), viewerTier, protectedAdmins, superAdmins);

  return {
    query,
    setQuery,
    results,
    isManualEmail: isEmail && !isBlockedManualEmail && results.length === 0,
    hasResults: results.length > 0,
  };
};
