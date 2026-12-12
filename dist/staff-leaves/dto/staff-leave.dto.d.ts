export declare class CreateStaffLeaveDto {
    staff_id: number;
    leave_type_id: number;
    start_date: string;
    end_date: string;
    reason?: string;
}
export declare class CreateLeaveTypeDto {
    name: string;
    description?: string;
    default_days: number;
}
export declare class UpdateLeaveTypeDto {
    name?: string;
    description?: string;
    default_days?: number;
    is_active?: boolean;
}
export declare class UpdateStaffLeaveStatusDto {
    status: 'approved' | 'rejected';
}
