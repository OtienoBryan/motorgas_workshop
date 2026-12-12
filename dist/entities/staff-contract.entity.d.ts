import { Staff } from './staff.entity';
export declare const CONTRACT_TYPES: readonly ["permanent", "fixed_term", "casual", "internship"];
export declare const PROBATION_STATUSES: readonly ["none", "in_progress", "extended", "confirmed", "failed"];
export declare const CONTRACT_STATUSES: readonly ["active", "renewed", "ended", "terminated"];
export declare class StaffContract {
    id: number;
    staff_id: number;
    staff?: Staff;
    contract_type: string;
    start_date: string;
    end_date: string | null;
    probation_end_date: string | null;
    probation_status: string;
    status: string;
    notes: string | null;
    document_id: number | null;
    created_by: number | null;
    created_at: Date;
    updated_at: Date;
}
