const EMAIL_REGEX = /\b([a-zA-Z0-9._%+-]{1,3})[a-zA-Z0-9._%+-]*@([a-zA-Z0-9.-]+\.[a-zA-Z]{2,})\b/g;
const WA_JID_REGEX = /\b\d{7,18}@(?:c\.us|s\.whatsapp\.net|lid|g\.us)\b/gi;
const PHONE_REGEX = /(?:\+?972[-\s.]?0?5\d[-\s.]?\d{7}|(?:\+?\d{1,3}[-\s.]?)?(?:\(?\d{2,3}\)?[-\s.]?)\d{3}[-\s.]?\d{4}|\b05\d{8}\b)/g;
const SHARE_DATA_REGEX = /(data=|\/share\/)[A-Za-z0-9+/=%_-]{12,}/g;
const JOIN_TOKEN_REGEX = /(\/join\/)[A-Za-z0-9_-]{8,}/g;

export const sanitizeLogMessage = (rawMessage: string): string => {
  if (!rawMessage) return '';
  return rawMessage
    .replace(WA_JID_REGEX, '[REDACTED_WA_ID]')
    .replace(EMAIL_REGEX, '$1***@$2')
    .replace(PHONE_REGEX, '[REDACTED_PHONE]')
    .replace(SHARE_DATA_REGEX, '$1[REDACTED_SHARE]')
    .replace(JOIN_TOKEN_REGEX, '$1[REDACTED_TOKEN]');
};

export const formatLogMeta = (meta?: Record<string, unknown>): string | undefined => {
  if (!meta) return undefined;
  try {
    return sanitizeLogMessage(JSON.stringify(meta));
  } catch {
    return undefined;
  }
};
