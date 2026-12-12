"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.canViewHrRecords = exports.isHrAdmin = exports.isLeaveExecutive = exports.leaveExecRoles = exports.isMgmtApprover = exports.isHrRole = exports.mgmtApproverIds = exports.HR_ROLES = void 0;
const admin_roles_1 = require("./admin-roles");
exports.HR_ROLES = ['hr'];
const mgmtApproverIds = () => (process.env.LEAVE_APPROVER_IDS ?? '30')
    .split(',')
    .map((v) => parseInt(v.trim(), 10))
    .filter((n) => Number.isInteger(n));
exports.mgmtApproverIds = mgmtApproverIds;
const isHrRole = (user) => exports.HR_ROLES.includes(String(user?.role ?? '').trim().toLowerCase());
exports.isHrRole = isHrRole;
const isMgmtApprover = (user) => user != null && (0, exports.mgmtApproverIds)().includes(Number(user.sub));
exports.isMgmtApprover = isMgmtApprover;
const leaveExecRoles = () => (process.env.LEAVE_EXEC_ROLES ?? 'executive')
    .split(',')
    .map((r) => r.trim().toLowerCase())
    .filter(Boolean);
exports.leaveExecRoles = leaveExecRoles;
const isLeaveExecutive = (user) => (0, exports.leaveExecRoles)().includes(String(user?.role ?? '').trim().toLowerCase());
exports.isLeaveExecutive = isLeaveExecutive;
const isHrAdmin = (user) => (0, exports.isHrRole)(user) || (0, exports.isMgmtApprover)(user);
exports.isHrAdmin = isHrAdmin;
const canViewHrRecords = (user) => {
    if ((0, exports.isHrAdmin)(user))
        return true;
    const role = String(user?.role ?? '').trim().toLowerCase();
    return admin_roles_1.ADMIN_ROLES.some((r) => r.toLowerCase() === role);
};
exports.canViewHrRecords = canViewHrRecords;
//# sourceMappingURL=hr-access.js.map