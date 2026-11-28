export const formatGoogleAuthError = (error: unknown): string => {
  const code =
    typeof error === 'object' && error !== null && 'code' in error
      ? String((error as { code?: unknown }).code || '')
      : '';

  switch (code) {
    case 'auth/unauthorized-domain': {
      const host = typeof window !== 'undefined' ? window.location.hostname : '';
      return host
        ? `הדומיין הנוכחי (${host}) אינו מורשה להתחברות ב-Firebase. יש להוסיף אותו ב-Firebase Console תחת Authentication > Settings > Authorized domains.`
        : 'הדומיין הנוכחי אינו מורשה להתחברות ב-Firebase. יש להוסיף אותו לרשימת הדומיינים המורשים ב-Firebase Console.';
    }
    case 'auth/popup-blocked':
      return 'חלון ההתחברות נחסם על ידי הדפדפן. יש לאפשר חלונות קופצים (Pop-ups) או לפתוח את האפליקציה בחלון חדש.';
    case 'auth/popup-closed-by-user':
    case 'auth/cancelled-popup-request':
      return 'חלון ההתחברות נסגר לפני השלמת התהליך.';
    case 'auth/operation-not-supported-in-this-environment':
    case 'auth/web-storage-unsupported':
      return 'סביבת הדפדפן חוסמת את האחסון המקומי הנדרש להתחברות.';
    default:
      return code ? `התחברות נכשלה (${code}).` : 'התחברות בוטלה או נכשלה.';
  }
};
