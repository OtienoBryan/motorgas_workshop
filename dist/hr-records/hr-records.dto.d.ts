export declare const DOC_TYPES: readonly ["national_id", "kra_pin", "sha", "nssf", "cv", "certificate", "contract", "offer_letter", "licence", "medical", "other"];
export declare class UploadDocumentDto {
    staff_id: number;
    doc_type: string;
    title: string;
    expiry_date?: string;
    notes?: string;
}
export declare class UpdateDocumentDto {
    doc_type?: string;
    title?: string;
    expiry_date?: string;
    notes?: string;
}
export declare class CreateContractDto {
    staff_id: number;
    contract_type: string;
    start_date: string;
    end_date?: string | null;
    probation_months?: number;
    probation_end_date?: string | null;
    notes?: string;
    document_id?: number | null;
}
export declare class UpdateContractDto {
    contract_type?: string;
    start_date?: string;
    end_date?: string | null;
    probation_end_date?: string | null;
    status?: string;
    notes?: string;
    document_id?: number | null;
}
export declare class ProbationActionDto {
    action: 'confirm' | 'extend' | 'fail';
    new_end_date?: string;
    note?: string;
}
export declare class RenewContractDto {
    contract_type: string;
    start_date: string;
    end_date?: string | null;
    notes?: string;
}
