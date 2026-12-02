export const ADMIN_USER_IDS = new Set(["559187f2-13f0-460d-9db7-c78de2b29571"]);

export function isAdminUserId(userId: string) {
  return ADMIN_USER_IDS.has(userId);
}