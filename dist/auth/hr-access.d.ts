export declare const HR_ROLES: string[];
export declare const mgmtApproverIds: () => number[];
export interface HrAuthUser {
    sub: number;
    role?: string;
}
export declare const isHrRole: (user?: HrAuthUser) => boolean;
export declare const isMgmtApprover: (user?: HrAuthUser) => boolean;
export declare const leaveExecRoles: () => string[];
export declare const isLeaveExecutive: (user?: HrAuthUser) => boolean;
export declare const isHrAdmin: (user?: HrAuthUser) => boolean;
export declare const canViewHrRecords: (user?: HrAuthUser) => boolean;
