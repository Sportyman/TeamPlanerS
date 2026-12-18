export interface ResolvedTooltip {
  element: HTMLElement;
  text: string;
}

export interface TooltipCoords {
  top: number;
  left: number;
  arrowLeftPx: number;
  placement: 'top' | 'bottom';
}

const EXACT_TOOLTIPS: Record<string, string> = {
  'חזרה': 'חזרה למסך הקודם',
  'חזור': 'חזרה למסך הקודם',
  'חזור לדף הבית': 'חזרה למסך הבית הראשי',
  'דף הבית': 'חזרה למסך הבית הראשי',
  'סגור': 'סגירת החלונית',
  'ביטול': 'ביטול הפעולה האחרונה או סגירה ללא שמירה',
  'החזר': 'שחזור הפעולה שבוטלה',
  'בטל ביטול': 'שחזור הפעולה שבוטלה',
  'בצע שוב': 'שחזור הפעולה שבוטלה',
  'שמור': 'שמירת השינויים שביצעת',
  'אשר': 'אישור וביצוע הפעולה',
  'אישור': 'אישור השינויים',
  'נסה שוב': 'טעינה מחדש של הנתונים מהשרת',
  'רענן': 'רענון הנתונים העדכניים',
  'סמלים': 'הצגת החוגים ככרטיסי סמלים מהירים',
  'מפורט': 'הצגת כרטיסי חוגים מפורטים כולל מועד, מיקום וניהול',
  'פתח פעילות': 'כניסה לניהול האימון: נוכחות, ציוד ושיבוצים',
  'סטטוס': 'צפייה במצב בקשת ההצטרפות שלך לחוג',
  'התנתקות': 'יציאה מחשבון המשתמש במכשיר זה',
  'בחר הכל': 'סימון כל המשתתפים ברשימה כנוכחים',
  'נקה': 'הסרת הסימון מכל המשתתפים ברשימה',
  'ערבב שוב': 'מעבר לשלב הציוד ושיבוץ מחדש של הצוותים',
  'ערבב מחדש': 'חלוקה וערבוב אוטומטי מחדש של הצוותים',
  'מבט נקי': 'פתיחת תצוגת שיבוצים נקייה לשיתוף או לצילום',
  'שיתוף': 'שיתוף לוח השיבוצים באמצעות קישור זמני',
  'הדפס': 'הדפסת לוח השיבוצים או שמירה כ-PDF',
  'איפוס אימון': 'איפוס הנוכחות והשיבוצים של האימון הנוכחי',
  'צור שיבוצים': 'הרצת שיבוץ חכם בהתאם למשתתפים ולציוד שנבחרו',
  'הוספת משתתף / אורח': 'הוספת משתתף חדש או אורח חד-פעמי לאימון',
  'הגדר ציוד': 'מעבר להגדרת סוגי הכלים והקיבולת של החוג',
  'חשב מחדש לפי ההמלצה': 'איפוס הכמויות להמלצה האוטומטית לפי הנוכחים',
  'חפש סקרים': 'בדיקה וטעינה מחדש של סקרים מקבוצות הוואטסאפ',
  'בדוק סקרים חדשים': 'חיפוש סקרים עדכניים שהתקבלו מהבוט',
  'רענן סנכרון': 'סנכרון מלא של נתוני החוג והסקרים מול השרת',
  'רענן רשימה': 'רענון רשימת הקבוצות והסקרים מוואטסאפ',
  'ניהול': 'פתיחת מסך ניהול הוואטסאפ והסקרים',
  'סקר ומצביעים': 'צפייה בתוצאות הסקר והתאמת מצביעים למשתתפים',
  'הגדרות': 'הגדרות מילות מפתח וכללי זיהוי בוואטסאפ',
  'מעבר לסקרים': 'מעבר למסך ניהול הסקרים והמצביעים של החוג',
  'מסך נוכחות': 'מעבר לרשימת הנוכחות של האימון הנוכחי',
  'סגור הודעה': 'הסתרת הודעה זו',
  'נקה לוג': 'ניקוי יומן האירועים המקומי במסך זה',
  'סמן בדיקה בלוג': 'הוספת שורת סימון עם שעה ליומן לצורך בדיקה',
  'הורד .log': 'הורדת קובץ היומן המלא למכשיר',
  'העתק לוג': 'העתקת רשומות היומן ללוח ההדבקות',
  'ניקוי זיכרון (Hard Reset)': 'איפוס זיכרון המטמון המקומי וטעינה מחדש',
  'התקנה למסך הבית': 'התקנת האפליקציה על מסך הבית לגישה מהירה',
  'התקן אפליקציה': 'התקנת האפליקציה על המכשיר',
  'מחיקה מרובה': 'ניהול ומחיקה מרובה של סקרים וארכיון',
  'שנה צבע סקר': 'בחירת צבע זיהוי לסקר זה',
  'קבוצות אחרות': 'סקרים שנמצאו בקבוצות וואטסאפ שאינן משויכות לחוג',
};

const TITLE_TRANSLATIONS: Record<string, string> = {
  'Open Debug Tools': 'פתיחת תפריט כלי בדיקה ויומן אירועים',
};

const PREFIX_RULES: Array<[RegExp, (match: RegExpMatchArray) => string]> = [
  [/^ניהול\s+(.+)/, (m) => `פתיחת הגדרות וניהול עבור ${m[1]}`],
  [/^ייבוא\s*\(/, () => 'ייבוא והתאמת חברי קבוצת הוואטסאפ לרשימת החוג'],
  [/^קודמים\s*\(/, () => 'צפייה וניהול של סקרים קודמים מהארכיון'],
  [/^ארכיון\s*\(/, () => 'צפייה בסקרים שהוסתרו והחזרתם במידת הצורך'],
  [/^קבוצות אחרות\s*\(/, () => 'צפייה בסקרים מקבוצות וואטסאפ שאינן משויכות לחוג זה'],
  [/^דורשים הגדרה\s*\(/, () => 'הגדרת תפקיד ורמה למשתתפים חדשים שהצטרפו מהוואטסאפ'],
  [/^זהה לא משויכים\s*\(/, () => 'שיוך מצביעים מהוואטסאפ לחברי החוג או הוספתם כאורחים'],
  [/^טען לנוכחות ועבור לאימון/, () => 'טעינת המאשרים מהסקר לרשימת הנוכחות ומעבר לאימון'],
  [/^טען מהסקר/, () => 'סנכרון רשימת הנוכחות באימון לפי תשובות הסקר'],
  [/^משתתפים היום\s*\(/, () => 'הצגה או הסתרה של רשימת המשתתפים הנוכחים והתאמת תפקידים'],
  [/^אישור הכל\s*\(/, () => 'שמירה ואישור של כל המשתתפים שנערכו ברשימה'],
  [/^שמור וסגור\s*\(/, () => 'שמירת כל העריכות המסומנות וסגירת החלונית'],
  [/^ביטול\s*\(/, () => 'ביטול השינוי האחרון שבוצע'],
  [/^שיוך\s*\(/, () => 'ניהול הקישורים בין חברי הוואטסאפ למשתתפי החוג'],
  [/^סקרים קודמים וארכיון/, () => 'פתיחת רשימת הסקרים הקודמים והמוסתרים'],
  [/^הוסף\s+(.+)/, (m) => `הוספת ${m[1]} חדש`],
  [/^חזרה ל(.+)/, (m) => `חזרה למסך ${m[1]}`],
];

const hasHebrew = (text: string): boolean => /[\u0590-\u05FF]/.test(text);

const cleanLabel = (raw: string | null | undefined): string =>
  (raw || '').replace(/\s+/g, ' ').trim();

const expandTooltipText = (raw: string): string => {
  const text = cleanLabel(raw);
  if (!text) return '';
  if (TITLE_TRANSLATIONS[text]) return TITLE_TRANSLATIONS[text];
  if (EXACT_TOOLTIPS[text]) return EXACT_TOOLTIPS[text];
  for (const [pattern, builder] of PREFIX_RULES) {
    const match = text.match(pattern);
    if (match) return builder(match);
  }
  return text;
};

const syncNativeTitle = (el: HTMLElement): string => {
  const nativeTitle = el.getAttribute('title');
  if (nativeTitle) {
    el.setAttribute('data-cached-title', nativeTitle);
    el.removeAttribute('title');
  }
  return cleanLabel(el.getAttribute('data-cached-title'));
};

export const resolveButtonTooltip = (target: EventTarget | null): ResolvedTooltip | null => {
  if (!(target instanceof Element)) return null;
  if (target.closest('[data-tooltip-ignore]')) return null;

  const el = target.closest('button, [role="button"], a[data-tooltip], a[title]') as HTMLElement | null;
  if (!el || el.closest('[data-tooltip-ignore]')) return null;

  const explicit = el.getAttribute('data-tooltip');
  if (explicit === 'none') return null;
  if (explicit && explicit.trim()) {
    syncNativeTitle(el);
    return { element: el, text: explicit.trim() };
  }

  const cachedTitle = syncNativeTitle(el);
  if (cachedTitle) {
    const translated = expandTooltipText(cachedTitle);
    if (translated && hasHebrew(translated)) return { element: el, text: translated };
  }

  const aria = cleanLabel(el.getAttribute('aria-label'));
  if (aria && hasHebrew(aria)) {
    return { element: el, text: expandTooltipText(aria) };
  }

  const rawText = cleanLabel(el.textContent);
  if (rawText) {
    if (EXACT_TOOLTIPS[rawText]) {
      return { element: el, text: EXACT_TOOLTIPS[rawText] };
    }
    for (const [pattern, builder] of PREFIX_RULES) {
      const match = rawText.match(pattern);
      if (match) return { element: el, text: builder(match) };
    }
    if (hasHebrew(rawText) && rawText.length <= 42) {
      return { element: el, text: rawText };
    }
  }

  return null;
};

export const computeTooltipCoords = (
  rect: DOMRect,
  tooltipWidth: number,
  tooltipHeight: number,
  viewportWidth: number,
  viewportHeight: number
): TooltipCoords => {
  const margin = 10;
  const gap = 8;
  const centerX = rect.left + rect.width / 2;
  const halfWidth = tooltipWidth / 2;
  const clampedCenter = Math.max(
    margin + halfWidth,
    Math.min(viewportWidth - margin - halfWidth, centerX)
  );
  const fitsTop = rect.top - tooltipHeight - gap >= margin;
  const placement: 'top' | 'bottom' =
    fitsTop || rect.bottom + tooltipHeight + gap > viewportHeight ? 'top' : 'bottom';
  const top = placement === 'top' ? Math.max(margin, rect.top - gap) : rect.bottom + gap;
  const arrowOffset = Math.max(
    12,
    Math.min(tooltipWidth - 12, halfWidth + (centerX - clampedCenter))
  );
  return { top, left: clampedCenter, arrowLeftPx: arrowOffset, placement };
};
