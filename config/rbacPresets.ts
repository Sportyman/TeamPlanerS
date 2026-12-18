import { ManagementTier, PermissionKey } from '../types/rbac';

export const TIER_LABELS_HE: Record<ManagementTier, string> = {
  [ManagementTier.PARTICIPANT]: 'משתתף / מתנדב',
  [ManagementTier.INSTRUCTOR]: 'מדריך מוביל חוג',
  [ManagementTier.CLUB_COORDINATOR]: 'רכז חוג',
  [ManagementTier.DOMAIN_COORDINATOR]: 'רכז תחום אזורי',
  [ManagementTier.REGIONAL_ADMIN]: 'מנהל אזורי ראשי',
  [ManagementTier.GLOBAL_ADMIN]: 'מנהל גלובלי ראשי',
  [ManagementTier.APP_OWNER]: 'בעל האפליקציה',
};

export interface PermissionOptionMeta {
  key: PermissionKey;
  label: string;
  sensitive?: boolean;
}

export interface PermissionGroupMeta {
  id: string;
  label: string;
  items: PermissionOptionMeta[];
}

export const PERMISSION_GROUPS: PermissionGroupMeta[] = [
  {
    id: 'activity',
    label: 'פעילות ושיבוצים',
    items: [
      { key: 'view_club_board', label: 'צפייה בלוח החוג' },
      { key: 'manage_attendance', label: 'סימון ועריכת נוכחות' },
      { key: 'edit_pairings', label: 'שינוי שיבוץ סירות' },
      { key: 'share_pairings', label: 'שיתוף שיבוצים לוואטסאפ' },
    ],
  },
  {
    id: 'people',
    label: 'משתתפים ופרטיות',
    items: [
      { key: 'view_phones', label: 'צפייה במספרי טלפון', sensitive: true },
      { key: 'view_medical', label: 'צפייה בהערות רפואיות', sensitive: true },
      { key: 'manage_people', label: 'אישור מצטרפים ועריכת חברים' },
      { key: 'manage_invites', label: 'יצירת לינקים להזמנה' },
    ],
  },
  {
    id: 'whatsapp',
    label: 'וואטסאפ וסקרים',
    items: [
      { key: 'view_polls', label: 'צפייה בסקרים וזיהוי מצביעים' },
      { key: 'manage_polls', label: 'הסתרה ומחיקת סקרים' },
      { key: 'manage_whatsapp_groups', label: 'שיוך קבוצות וואטסאפ' },
    ],
  },
  {
    id: 'operations',
    label: 'ציוד, לו״ז ומזג אוויר',
    items: [
      { key: 'manage_equipment', label: 'ניהול מלאי סירות וציוד' },
      { key: 'manage_schedule_weather', label: 'עריכת לו״ז, מיקום וסף ים' },
    ],
  },
  {
    id: 'governance',
    label: 'ארגון, הרשאות ומערכת',
    items: [
      { key: 'manage_org_clubs', label: 'הקמת ועריכת חוגים בתחום/אזור' },
      { key: 'delegate_permissions', label: 'מתן הרשאות ומילוי מקום זמני' },
      { key: 'system_admin', label: 'הגדרות מערכת על ואבטחה', sensitive: true },
    ],
  },
];

const INSTRUCTOR_PERMS: PermissionKey[] = [
  'view_club_board', 'manage_attendance', 'edit_pairings', 'share_pairings',
  'view_phones', 'view_medical', 'view_polls',
];

const CLUB_COORDINATOR_PERMS: PermissionKey[] = [
  ...INSTRUCTOR_PERMS,
  'manage_people', 'manage_invites', 'manage_polls', 'manage_whatsapp_groups',
  'manage_equipment', 'manage_schedule_weather', 'delegate_permissions',
];

const DOMAIN_COORDINATOR_PERMS: PermissionKey[] = [
  ...CLUB_COORDINATOR_PERMS,
  'manage_org_clubs',
];

const ALL_PERMS: PermissionKey[] = [
  ...DOMAIN_COORDINATOR_PERMS,
  'system_admin',
];

export const TIER_DEFAULT_PERMISSIONS: Record<ManagementTier, PermissionKey[]> = {
  [ManagementTier.PARTICIPANT]: [],
  [ManagementTier.INSTRUCTOR]: INSTRUCTOR_PERMS,
  [ManagementTier.CLUB_COORDINATOR]: CLUB_COORDINATOR_PERMS,
  [ManagementTier.DOMAIN_COORDINATOR]: DOMAIN_COORDINATOR_PERMS,
  [ManagementTier.REGIONAL_ADMIN]: DOMAIN_COORDINATOR_PERMS,
  [ManagementTier.GLOBAL_ADMIN]: ALL_PERMS,
  [ManagementTier.APP_OWNER]: ALL_PERMS,
};

export const NON_DELEGABLE_PERMISSIONS: ReadonlySet<PermissionKey> = new Set<PermissionKey>([
  'system_admin',
  'manage_org_clubs',
]);

export type PublicWeatherStationId = 'tel-aviv-marina' | 'herzliya-beaches';

export interface PublicWeatherStation {
  id: PublicWeatherStationId;
  name: string;
  lat: number;
  lng: number;
}

export const PUBLIC_WEATHER_STATIONS: Record<PublicWeatherStationId, PublicWeatherStation> = {
  'tel-aviv-marina': {
    id: 'tel-aviv-marina',
    name: 'מרינה תל אביב',
    lat: 32.0875,
    lng: 34.7659,
  },
  'herzliya-beaches': {
    id: 'herzliya-beaches',
    name: 'חופי הרצליה',
    lat: 32.1742,
    lng: 34.7966,
  },
};

export const PUBLIC_WEATHER_STATION_LIST: PublicWeatherStation[] = [
  PUBLIC_WEATHER_STATIONS['tel-aviv-marina'],
  PUBLIC_WEATHER_STATIONS['herzliya-beaches'],
];

export const DEFAULT_PUBLIC_WEATHER_STATION = PUBLIC_WEATHER_STATIONS['tel-aviv-marina'];

