import { Repository } from 'typeorm';
import { Staff } from '../entities/staff.entity';
import { Station } from '../entities/station.entity';
import { Shift } from '../entities/shift.entity';
import { JwtService } from '../auth/jwt.service';
import { LoginLockoutService } from '../auth/login-lockout.service';
import { CloudinaryService } from '../cloudinary/cloudinary.service';
import { StaffLeavesService } from '../staff-leaves/staff-leaves.service';
import { StaffNoticesService } from '../staff-notices/staff-notices.service';
export declare const MAX_PHOTO_BYTES: number;
export declare const MAX_ATTACHMENT_BYTES: number;
export interface PortalUser {
    sub: number;
    scope?: string;
}
export interface ShiftSummary {
    id: number;
    station_name: string;
    check_in: string | null;
    check_out: string | null;
}
export declare class PortalService {
    private staffRepo;
    private stationRepo;
    private shiftRepo;
    private jwt;
    private lockout;
    private cloudinary;
    private staffLeaves;
    private notices;
    private readonly log;
    constructor(staffRepo: Repository<Staff>, stationRepo: Repository<Station>, shiftRepo: Repository<Shift>, jwt: JwtService, lockout: LoginLockoutService, cloudinary: CloudinaryService, staffLeaves: StaffLeavesService, notices: StaffNoticesService);
    noticeBoard(user: PortalUser): Promise<{
        unread: number;
        notices: {
            for_station: boolean;
            is_read: boolean;
        }[];
    }>;
    readAllNotices(user: PortalUser): Promise<{
        unread: number;
    }>;
    requestLeave(user: PortalUser, dto: {
        leave_type_id: number;
        start_date: string;
        end_date: string;
        reason?: string;
    }, file?: Express.Multer.File): Promise<{
        id: number;
        status: string;
    }>;
    myLeaveAttachment(user: PortalUser, id: number): Promise<{
        url: string;
    }>;
    private checkPhoto;
    private attachPhotoLater;
    private checkoutPhotoColumn?;
    private hasCheckoutPhotoColumn;
    private findByBusinessEmail;
    login(email: string, password: string): Promise<{
        token: string;
        staff: {
            id: number;
            name: string;
            employee_no: string;
        };
    }>;
    changePassword(user: PortalUser, current: string, next: string): Promise<{
        message: string;
    }>;
    private assertPortal;
    private activeStaff;
    private shiftQuery;
    private openShift;
    me(user: PortalUser): Promise<{
        staff: {
            id: number;
            name: string;
            employee_no: string;
            station: string | null;
        };
        now: string;
        open_shift: ShiftSummary | null;
        done_today: boolean;
        recent: ShiftSummary[];
        unread_notices: number;
    }>;
    attendance(user: PortalUser, month?: string): Promise<{
        month: string;
        days_worked: number;
        total_minutes: number;
        shifts: ShiftSummary[];
    }>;
    leaves(user: PortalUser, year?: number): Promise<{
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
    profile(user: PortalUser): Promise<{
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
    checkIn(user: PortalUser, lat: number, lng: number, photo?: Express.Multer.File): Promise<{
        id: number;
        check_in: string;
        station_name: string;
    }>;
    checkOut(user: PortalUser, lat: number, lng: number, photo?: Express.Multer.File): Promise<{
        id: number;
        check_in: string | null;
        check_out: string;
    }>;
}
