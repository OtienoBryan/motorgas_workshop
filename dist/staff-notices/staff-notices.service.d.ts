import { DataSource } from 'typeorm';
import { HrAuthUser } from '../auth/hr-access';
import { CreateStaffNoticeDto, UpdateStaffNoticeDto } from './staff-notices.dto';
export declare class StaffNoticesService {
    private readonly ds;
    private readonly log;
    constructor(ds: DataSource);
    canManage(user?: HrAuthUser): boolean;
    private assertManage;
    private assertStation;
    list(user: HrAuthUser): Promise<{
        read_count: number;
        audience_count: number;
    }[]>;
    create(dto: CreateStaffNoticeDto, user: HrAuthUser & {
        sub?: number;
        id?: number;
    }): Promise<{
        id: any;
    }>;
    update(id: number, dto: UpdateStaffNoticeDto, user: HrAuthUser): Promise<{
        id: number;
    }>;
    remove(id: number, user: HrAuthUser): Promise<void>;
    private visibleWhere;
    forStaff(staffId: number, stationId: number | null): Promise<{
        unread: number;
        notices: {
            for_station: boolean;
            is_read: boolean;
        }[];
    }>;
    unreadCount(staffId: number, stationId: number | null): Promise<number>;
    markAllRead(staffId: number, stationId: number | null): Promise<{
        unread: number;
    }>;
}
