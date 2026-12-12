import { WorkCalendarService } from './work-calendar.service';
import { CreateHolidayDto, RestDaysDto, StaffRestDaysDto } from './work-calendar.dto';
export declare class WorkCalendarController {
    private readonly service;
    constructor(service: WorkCalendarService);
    permissions(req: any): {
        canEdit: boolean;
    };
    holidays(from?: string, to?: string): Promise<import("../entities/work-calendar.entity").PublicHoliday[]>;
    addHoliday(dto: CreateHolidayDto, req: any): Promise<import("../entities/work-calendar.entity").PublicHoliday>;
    addKenyan(year: number, req: any): Promise<{
        added: import("../entities/work-calendar.entity").PublicHoliday[];
        skipped: number;
    }>;
    removeHoliday(id: number, req: any): Promise<{
        message: string;
    }>;
    restDays(): Promise<{
        default: number[];
        default_half: number[];
        staff: {
            staff_id: number;
            days: number[];
            half_days: number[];
        }[];
    }>;
    setDefault(dto: RestDaysDto, req: any): Promise<{
        days: number[];
        half_days: number[];
    }>;
    setStaff(staffId: number, dto: StaffRestDaysDto, req: any): Promise<{
        usesDefault: boolean;
        days: number[];
        half_days: number[];
        staff_id: number;
    }>;
}
