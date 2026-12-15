export type AtlasWeatherType =
  | 'MARINA_SPLASH'
  | 'MARINA_COMPACT'
  | 'SEA_FORECAST_COMPACT'
  | 'SEA_FORECAST_FULL'
  | 'NONE';

export type AtlasLayoutKind =
  | 'SPLASH'
  | 'LANDING'
  | 'LOGIN'
  | 'STEP_1'
  | 'STEP_2'
  | 'STEP_3'
  | 'WHATSAPP_DASH'
  | 'WHATSAPP_PAIRING'
  | 'MANAGE_MENU'
  | 'PEOPLE'
  | 'INVENTORY'
  | 'MEMBERSHIPS'
  | 'INVITES'
  | 'SCHEDULE'
  | 'WEATHER_SETTINGS'
  | 'SUPER_ADMIN'
  | 'PUBLIC_MISC';

export interface AtlasScreenDef {
  number: number;
  id: string;
  title: string;
  subtitle: string;
  route: string | null;
  weatherType: AtlasWeatherType;
  weatherLabel: string;
  layoutKind: AtlasLayoutKind;
}

const NONE_LABEL = 'ללא חלון מדדים';

export const ATLAS_SCREENS: AtlasScreenDef[] = [
  { number: 1, id: 'splash', title: 'מסך פתיחה ונעילת ים', subtitle: 'מוצג בכניסה/נעילה עם כרטיס מרינה מלא', route: null, weatherType: 'MARINA_SPLASH', weatherLabel: 'כרטיס מרינה מלא (Splash)', layoutKind: 'SPLASH' },
  { number: 2, id: 'landing', title: 'דף הבית ובחירת חוג', subtitle: 'מסך ראשי לפני כניסה לחוג מסוים', route: '/', weatherType: 'MARINA_COMPACT', weatherLabel: 'כרטיס מרינה קומפקטי', layoutKind: 'LANDING' },
  { number: 3, id: 'login', title: 'מסך התחברות', subtitle: 'התחברות עם חשבון Google', route: '/login', weatherType: 'MARINA_COMPACT', weatherLabel: 'כרטיס מרינה קומפקטי', layoutKind: 'LOGIN' },
  { number: 4, id: 'session-step1', title: 'אימון · שלב 1: נוכחות וסקר', subtitle: 'סימון משתתפים וטעינה מסקר וואטסאפ', route: '/app?step=1', weatherType: 'SEA_FORECAST_COMPACT', weatherLabel: 'תחזית ים לאימון (קומפקטי)', layoutKind: 'STEP_1' },
  { number: 5, id: 'session-step2', title: 'אימון · שלב 2: בחירת ציוד', subtitle: 'הקצאת סירות והמלצת צוות אוטומטית', route: '/app?step=2', weatherType: 'SEA_FORECAST_COMPACT', weatherLabel: 'תחזית ים לאימון (קומפקטי)', layoutKind: 'STEP_2' },
  { number: 6, id: 'session-step3', title: 'אימון · שלב 3: לוח שיבוצים', subtitle: 'גרירת משתתפים לסירות ושיתוף הלוח', route: '/app?step=3', weatherType: 'NONE', weatherLabel: 'ללא מדדים (מוסתר בשלב 3)', layoutKind: 'STEP_3' },
  { number: 7, id: 'whatsapp-dash', title: 'ניהול וואטסאפ וסקרים', subtitle: 'סיכום הצבעות, מיפוי חברים והגדרות', route: '/app/whatsapp', weatherType: 'SEA_FORECAST_COMPACT', weatherLabel: 'תחזית ים ליום הסקר (קומפקטי)', layoutKind: 'WHATSAPP_DASH' },
  { number: 8, id: 'whatsapp-pairing', title: 'שיוך קבוצות וואטסאפ', subtitle: 'חיבור קבוצות וואטסאפ זמינות לחוג', route: '/app/whatsapp/pairing', weatherType: 'NONE', weatherLabel: NONE_LABEL, layoutKind: 'WHATSAPP_PAIRING' },
  { number: 9, id: 'manage-menu', title: 'תפריט ניהול החוג', subtitle: 'אריחי גישה מהירה לכלי הניהול', route: '/app/manage', weatherType: 'NONE', weatherLabel: 'ללא מדדים (תקציר באריח)', layoutKind: 'MANAGE_MENU' },
  { number: 10, id: 'manage-people', title: 'ניהול משתתפי החוג', subtitle: 'רשימת מתנדבים, חניכים ותפקידים', route: '/app/manage?view=PEOPLE', weatherType: 'NONE', weatherLabel: NONE_LABEL, layoutKind: 'PEOPLE' },
  { number: 11, id: 'manage-inventory', title: 'ניהול ציוד וסירות', subtitle: 'הגדרת סירות, דגמים ומכסות', route: '/app/manage?view=INVENTORY', weatherType: 'NONE', weatherLabel: NONE_LABEL, layoutKind: 'INVENTORY' },
  { number: 12, id: 'manage-memberships', title: 'בקשות הצטרפות לחוג', subtitle: 'אישור מועמדים והגדרת דרגות', route: '/app/manage?view=MEMBERSHIPS', weatherType: 'NONE', weatherLabel: NONE_LABEL, layoutKind: 'MEMBERSHIPS' },
  { number: 13, id: 'manage-invites', title: 'לינקים וצירוף משתתפים', subtitle: 'יצירת קישורי הזמנה ייעודיים', route: '/app/manage?view=INVITES', weatherType: 'NONE', weatherLabel: NONE_LABEL, layoutKind: 'INVITES' },
  { number: 14, id: 'manage-schedule', title: 'לו״ז ומיקום קבוע', subtitle: 'ימי פעילות, שעות ובחירת מפה', route: '/app/manage?view=SCHEDULE', weatherType: 'SEA_FORECAST_COMPACT', weatherLabel: 'תחזית ים לאימון הקרוב (קומפקטי)', layoutKind: 'SCHEDULE' },
  { number: 15, id: 'manage-weather', title: 'הגדרות ניטור ים, רוח וגלים', subtitle: 'קביעת ספי גלים, רוח והתראה בתצוגה מלאה', route: '/app/manage?view=WEATHER', weatherType: 'SEA_FORECAST_FULL', weatherLabel: 'תחזית ים מלאה (תצוגה חיה)', layoutKind: 'WEATHER_SETTINGS' },
  { number: 16, id: 'super-admin', title: 'ניהול מערכת ראשי', subtitle: 'חוגים, מנהלים וגיבויי מערכת', route: '/super-admin', weatherType: 'NONE', weatherLabel: NONE_LABEL, layoutKind: 'SUPER_ADMIN' },
  { number: 17, id: 'public-misc', title: 'לוח משותף, פרופיל והזמנה', subtitle: 'מסכים ציבוריים ותהליך הרשמה', route: '/share', weatherType: 'NONE', weatherLabel: NONE_LABEL, layoutKind: 'PUBLIC_MISC' },
];
