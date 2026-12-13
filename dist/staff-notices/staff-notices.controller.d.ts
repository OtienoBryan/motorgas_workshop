import { StaffNoticesService } from './staff-notices.service';
import { CreateStaffNoticeDto, UpdateStaffNoticeDto } from './staff-notices.dto';
export declare class StaffNoticesController {
    private readonly service;
    constructor(service: StaffNoticesService);
    permissions(req: any): {
        canManage: boolean;
    };
    list(req: any): Promise<{
        read_count: number;
        audience_count: number;
    }[]>;
    create(dto: CreateStaffNoticeDto, req: any): Promise<{
        id: any;
    }>;
    update(id: number, dto: UpdateStaffNoticeDto, req: any): Promise<{
        id: number;
    }>;
    remove(id: number, req: any): Promise<{
        success: boolean;
    }>;
}
