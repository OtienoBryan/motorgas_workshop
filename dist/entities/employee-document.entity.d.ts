import { Staff } from './staff.entity';
export declare class EmployeeDocument {
    id: number;
    staff_id: number;
    staff?: Staff;
    doc_type: string;
    title: string;
    file_name: string;
    mime_type: string;
    size_bytes: number;
    storage_id: string;
    expiry_date: string | null;
    notes: string | null;
    uploaded_by: number | null;
    created_at: Date;
}
