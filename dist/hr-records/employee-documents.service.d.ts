import { Repository } from 'typeorm';
import { EmployeeDocument } from '../entities/employee-document.entity';
import { Staff } from '../entities/staff.entity';
import { CloudinaryService } from '../cloudinary/cloudinary.service';
import { HrAuthUser } from '../auth/hr-access';
import { UpdateDocumentDto, UploadDocumentDto } from './hr-records.dto';
export declare const MAX_DOCUMENT_BYTES: number;
export type DocumentView = Omit<EmployeeDocument, 'storage_id' | 'staff'> & {
    staff_name: string | null;
};
export declare const todayKey: () => string;
export declare class EmployeeDocumentsService {
    private repo;
    private staffRepo;
    private cloudinary;
    private readonly log;
    constructor(repo: Repository<EmployeeDocument>, staffRepo: Repository<Staff>, cloudinary: CloudinaryService);
    assertCanView(user?: HrAuthUser): void;
    assertCanEdit(user?: HrAuthUser): void;
    private view;
    findAll(user: HrAuthUser, staffId?: number): Promise<DocumentView[]>;
    private checkFile;
    upload(file: Express.Multer.File | undefined, dto: UploadDocumentDto, user: HrAuthUser): Promise<DocumentView>;
    update(id: number, file: Express.Multer.File | undefined, dto: UpdateDocumentDto, user: HrAuthUser): Promise<DocumentView>;
    downloadUrl(id: number, user: HrAuthUser, attachment?: boolean): Promise<{
        url: string;
        file_name: string;
    }>;
    remove(id: number, user: HrAuthUser): Promise<void>;
    expiring(user: HrAuthUser, days?: number): Promise<DocumentView[]>;
}
