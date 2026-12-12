import { EmployeeDocumentsService } from './employee-documents.service';
import { StaffContractsService } from './staff-contracts.service';
import { CreateContractDto, ProbationActionDto, RenewContractDto, UpdateContractDto, UpdateDocumentDto, UploadDocumentDto } from './hr-records.dto';
export declare class EmployeeDocumentsController {
    private readonly service;
    constructor(service: EmployeeDocumentsService);
    permissions(req: any): {
        canView: boolean;
        canEdit: boolean;
    };
    findAll(req: any, staffId?: string): Promise<import("./employee-documents.service").DocumentView[]>;
    expiring(req: any, d?: string): Promise<import("./employee-documents.service").DocumentView[]>;
    upload(file: Express.Multer.File, dto: UploadDocumentDto, req: any): Promise<import("./employee-documents.service").DocumentView>;
    update(id: number, file: Express.Multer.File | undefined, dto: UpdateDocumentDto, req: any): Promise<import("./employee-documents.service").DocumentView>;
    link(id: number, download: string | undefined, req: any): Promise<{
        url: string;
        file_name: string;
    }>;
    remove(id: number, req: any): Promise<{
        message: string;
    }>;
}
export declare class StaffContractsController {
    private readonly service;
    constructor(service: StaffContractsService);
    findAll(req: any, staffId?: string, history?: string): Promise<import("./staff-contracts.service").ContractView[]>;
    without(req: any): Promise<{
        id: number;
        name: string;
        role: string;
    }[]>;
    alerts(req: any, d?: string): Promise<{
        expiring: import("./staff-contracts.service").ContractView[];
        probation: import("./staff-contracts.service").ContractView[];
    }>;
    create(dto: CreateContractDto, req: any): Promise<import("./staff-contracts.service").ContractView>;
    update(id: number, dto: UpdateContractDto, req: any): Promise<import("./staff-contracts.service").ContractView>;
    probation(id: number, dto: ProbationActionDto, req: any): Promise<import("./staff-contracts.service").ContractView>;
    renew(id: number, dto: RenewContractDto, req: any): Promise<import("./staff-contracts.service").ContractView>;
}
