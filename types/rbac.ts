export enum ManagementTier {
  PARTICIPANT = 0,
  INSTRUCTOR = 1,          // מדריך מוביל בחוג
  CLUB_COORDINATOR = 2,    // רכז חוג
  DOMAIN_COORDINATOR = 3,  // רכז תחום אזורי
  REGIONAL_ADMIN = 4,      // מנהל אזורי ראשי
  GLOBAL_ADMIN = 5,        // מנהל גלובלי ראשי
  APP_OWNER = 6,           // בעל האפליקציה (בלתי מחיק)
}

export type PermissionKey =
  | 'view_club_board'
  | 'manage_attendance'
  | 'edit_pairings'
  | 'share_pairings'
  | 'view_phones'
  | 'view_medical'
  | 'manage_people'
  | 'manage_invites'
  | 'view_polls'
  | 'manage_polls'
  | 'manage_whatsapp_groups'
  | 'manage_equipment'
  | 'manage_schedule_weather'
  | 'manage_org_clubs'
  | 'delegate_permissions'
  | 'system_admin';

export type ScopeType = 'GLOBAL' | 'REGION' | 'DOMAIN' | 'CLUB';

export interface AccessScope {
  type: ScopeType;
  regionId?: string;
  domainId?: string;
  clubId?: string;
}

export interface AccessGrant {
  id: string;
  uid: string;
  email?: string;
  displayName?: string;
  tier: ManagementTier;
  scope: AccessScope;
  customAllow?: PermissionKey[];
  customDeny?: PermissionKey[];
  expiresAt?: string | null;
  reason?: string;
  grantedByUid: string;
  grantedByEmail?: string;
  createdAt: string;
  updatedAt?: string;
  isActive: boolean;
}

export interface OrgRegion {
  id: string;
  name: string;
}

export interface OrgDomain {
  id: string;
  name: string;
  regionId: string;
}

export interface EffectiveAccessResult {
  tier: ManagementTier;
  permissions: Set<PermissionKey>;
  activeGrants: AccessGrant[];
  activeTemporaryGrants: AccessGrant[];
}
