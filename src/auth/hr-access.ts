import { ADMIN_ROLES } from './admin-roles';

/**
 * Who counts as an HR administrator: anyone with the 'hr' role, plus the
 * management approvers listed in LEAVE_APPROVER_IDS (comma-separated; defaults to staff #30).
 * Used for leave approval, leave types and the work calendar.
 */
export const HR_ROLES = ['hr'];

export const mgmtApproverIds = (): number[] =>
  (process.env.LEAVE_APPROVER_IDS ?? '30')
    .split(',')
    .map((v) => parseInt(v.trim(), 10))
    .filter((n) => Number.isInteger(n));

export interface HrAuthUser {
  sub: number;
  role?: string;
}

export const isHrRole = (user?: HrAuthUser) =>
  HR_ROLES.includes(String(user?.role ?? '').trim().toLowerCase());

export const isMgmtApprover = (user?: HrAuthUser) =>
  user != null && mgmtApproverIds().includes(Number(user.sub));

/** Roles that sign the first leave-approval step (LEAVE_EXEC_ROLES, comma-separated; default 'executive'). */
export const leaveExecRoles = (): string[] =>
  (process.env.LEAVE_EXEC_ROLES ?? 'executive')
    .split(',')
    .map((r) => r.trim().toLowerCase())
    .filter(Boolean);

export const isLeaveExecutive = (user?: HrAuthUser) =>
  leaveExecRoles().includes(String(user?.role ?? '').trim().toLowerCase());

export const isHrAdmin = (user?: HrAuthUser) => isHrRole(user) || isMgmtApprover(user);

/** May view HR records (documents, contracts): HR admins plus the admin roles (ADMIN_ROLES). */
export const canViewHrRecords = (user?: HrAuthUser) => {
  if (isHrAdmin(user)) return true;
  const role = String(user?.role ?? '').trim().toLowerCase();
  return ADMIN_ROLES.some((r) => r.toLowerCase() === role);
};
