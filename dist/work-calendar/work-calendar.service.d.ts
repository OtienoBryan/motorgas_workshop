import { Repository } from 'typeorm';
import { HrSetting, PublicHoliday, StaffRestDay } from '../entities/work-calendar.entity';
import { Staff } from '../entities/staff.entity';
import { HrAuthUser } from '../auth/hr-access';
export declare class WorkCalendarService {
    private holidayRepo;
    private restRepo;
    private settingRepo;
    private staffRepo;
    constructor(holidayRepo: Repository<PublicHoliday>, restRepo: Repository<StaffRestDay>, settingRepo: Repository<HrSetting>, staffRepo: Repository<Staff>);
    private assertCanEdit;
    findHolidays(from?: string, to?: string): Promise<PublicHoliday[]>;
    addHoliday(date: string, name: string, user: HrAuthUser): Promise<PublicHoliday>;
    removeHoliday(id: number, user: HrAuthUser): Promise<void>;
    addKenyanHolidays(year: number, user: HrAuthUser): Promise<{
        added: PublicHoliday[];
        skipped: number;
    }>;
    private validateWeek;
    private getSetting;
    getDefaultWeek(): Promise<{
        days: number[];
        half_days: number[];
    }>;
    getRestDays(): Promise<{
        default: number[];
        default_half: number[];
        staff: {
            staff_id: number;
            days: number[];
            half_days: number[];
        }[];
    }>;
    setDefaultRestDays(days: number[], half: number[] | undefined, user: HrAuthUser): Promise<{
        days: number[];
        half_days: number[];
    }>;
    setStaffRestDays(staffId: number, days: number[] | null | undefined, half: number[] | undefined, user: HrAuthUser): Promise<{
        usesDefault: boolean;
        days: number[];
        half_days: number[];
        staff_id: number;
    }>;
}
