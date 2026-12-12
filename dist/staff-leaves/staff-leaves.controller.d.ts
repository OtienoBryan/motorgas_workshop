import { StaffLeavesService } from './staff-leaves.service';
import { StaffLeave } from '../entities/staff-leave.entity';
import { LeaveType } from '../entities/leave-type.entity';
import { CreateLeaveTypeDto, CreateStaffLeaveDto, UpdateLeaveTypeDto, UpdateStaffLeaveStatusDto } from './dto/staff-leave.dto';
export declare class StaffLeavesController {
    private readonly staffLeavesService;
    constructor(staffLeavesService: StaffLeavesService);
    findAll(staffId?: string, startDate?: string, endDate?: string, status?: string): Promise<StaffLeave[]>;
    findTypes(all?: string): Promise<LeaveType[]>;
    createType(dto: CreateLeaveTypeDto, req: any): Promise<LeaveType>;
    updateType(id: number, dto: UpdateLeaveTypeDto, req: any): Promise<LeaveType>;
    permissions(req: any): {
        canApprove: boolean;
        canManageTypes: boolean;
        exec: boolean;
        mgmt: boolean;
        userId: number;
    };
    attachment(id: number, req: any): Promise<{
        url: string;
    }>;
    create(dto: CreateStaffLeaveDto): Promise<StaffLeave>;
    updateStatus(id: number, dto: UpdateStaffLeaveStatusDto, req: any): Promise<StaffLeave>;
}
