import { ShiftsService } from './shifts.service';
import { Shift } from '../entities/shift.entity';
import { ManualCheckInDto, ManualCheckOutDto } from './dto/manual-attendance.dto';
export declare class ShiftsController {
    private readonly shiftsService;
    constructor(shiftsService: ShiftsService);
    findAll(stationId?: string, startDate?: string, endDate?: string): Promise<Shift[]>;
    manualCheckIn(dto: ManualCheckInDto, req: any): Promise<Shift>;
    manualCheckOut(id: number, dto: ManualCheckOutDto): Promise<Shift>;
}
