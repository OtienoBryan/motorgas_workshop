import { PortalService } from './portal.service';
import { TokenDenylistService } from '../auth/token-denylist.service';
import { PortalChangePasswordDto, PortalLeaveRequestDto, PortalLoginDto, PortalPunchDto } from './portal.dto';
export declare class PortalController {
    private readonly service;
    private readonly denylist;
    constructor(service: PortalService, denylist: TokenDenylistService);
    login(dto: PortalLoginDto): Promise<{
        token: string;
        staff: {
            id: number;
            name: string;
            employee_no: string;
        };
    }>;
    logout(req: any): {
        message: string;
    };
    changePassword(dto: PortalChangePasswordDto, req: any): Promise<{
        message: string;
    }>;
    me(req: any): Promise<{
        staff: {
            id: number;
            name: string;
            employee_no: string;
            station: string | null;
        };
        now: string;
        open_shift: import("./portal.service").ShiftSummary | null;
        done_today: boolean;
        recent: import("./portal.service").ShiftSummary[];
        unread_notices: number;
    }>;
    attendance(req: any, month?: string): Promise<{
        month: string;
        days_worked: number;
        total_minutes: number;
        shifts: import("./portal.service").ShiftSummary[];
    }>;
    leaves(req: any, year?: string): Promise<{
        year: number;
        balances: {
            type_id: number;
            name: string;
            entitled: number | null;
            taken: number;
            pending: number;
            remaining: number | null;
        }[];
        leaves: {
            is_half_day: boolean;
            has_attachment: boolean;
            days: number;
            id: number;
            leave_type_id: number;
            type_name: string | null;
            start_date: string;
            end_date: string;
            status: string;
            reason: string | null;
        }[];
    }>;
    requestLeave(file: Express.Multer.File | undefined, dto: PortalLeaveRequestDto, req: any): Promise<{
        id: number;
        status: string;
    }>;
    leaveAttachment(id: number, req: any): Promise<{
        url: string;
    }>;
    notices(req: any): Promise<{
        unread: number;
        notices: {
            for_station: boolean;
            is_read: boolean;
        }[];
    }>;
    readAllNotices(req: any): Promise<{
        unread: number;
    }>;
    profile(req: any): Promise<{
        name: string;
        employee_no: string;
        role: string;
        designation: string | null;
        department: string | null;
        station: string | null;
        phone: string | null;
        email: string | null;
        employment_type: string | null;
        photo_url: string | null;
    }>;
    checkIn(photo: Express.Multer.File | undefined, dto: PortalPunchDto, req: any): Promise<{
        id: number;
        check_in: string;
        station_name: string;
    }>;
    checkOut(photo: Express.Multer.File | undefined, dto: PortalPunchDto, req: any): Promise<{
        id: number;
        check_in: string | null;
        check_out: string;
    }>;
}
