import { Repository } from 'typeorm';
import { StaffLeave } from '../entities/staff-leave.entity';
import { LeaveType } from '../entities/leave-type.entity';
import { Staff } from '../entities/staff.entity';
import { CreateLeaveTypeDto, CreateStaffLeaveDto, UpdateLeaveTypeDto } from './dto/staff-leave.dto';
import { CloudinaryService } from '../cloudinary/cloudinary.service';
export declare const PRIVATE_ATTACHMENT_PREFIX = "cloudinary-private:";
export interface FindStaffLeavesQuery {
    staffId?: number;
    startDate?: string;
    endDate?: string;
    status?: string;
}
export interface AuthUser {
    sub: number;
    role?: string;
}
export interface ApproverSlots {
    exec: boolean;
    mgmt: boolean;
}
export declare class StaffLeavesService {
    private staffLeaveRepository;
    private leaveTypeRepository;
    private staffRepository;
    private cloudinary;
    constructor(staffLeaveRepository: Repository<StaffLeave>, leaveTypeRepository: Repository<LeaveType>, staffRepository: Repository<Staff>, cloudinary: CloudinaryService);
    attachmentUrl(value: string): string;
    attachmentLink(id: number, user: AuthUser): Promise<{
        url: string;
    }>;
    approverSlots(user?: AuthUser): ApproverSlots;
    canApprove(user?: AuthUser): boolean;
    canManageTypes(user?: AuthUser): boolean;
    findAll(query: FindStaffLeavesQuery): Promise<StaffLeave[]>;
    findTypes(includeInactive?: boolean): Promise<LeaveType[]>;
    private assertCanManage;
    private assertUniqueName;
    createType(dto: CreateLeaveTypeDto, user: AuthUser): Promise<LeaveType>;
    updateType(id: number, dto: UpdateLeaveTypeDto, user: AuthUser): Promise<LeaveType>;
    create(dto: CreateStaffLeaveDto): Promise<StaffLeave>;
    updateStatus(id: number, status: 'approved' | 'rejected', user: AuthUser): Promise<StaffLeave>;
}
