import { Repository } from 'typeorm';
import { Shift } from '../entities/shift.entity';
import { Staff } from '../entities/staff.entity';
import { Station } from '../entities/station.entity';
import { ManualCheckInDto, ManualCheckOutDto } from './dto/manual-attendance.dto';
export interface FindShiftsQuery {
    stationId?: number;
    startDate?: string;
    endDate?: string;
}
export interface AuthUser {
    sub: number;
    name?: string;
}
export declare class ShiftsService {
    private shiftRepository;
    private staffRepository;
    private stationRepository;
    constructor(shiftRepository: Repository<Shift>, staffRepository: Repository<Staff>, stationRepository: Repository<Station>);
    findAll(query: FindShiftsQuery): Promise<(Shift & {
        checkoutImageUrl: string | null;
    })[]>;
    private withCheckoutImages;
    manualCheckIn(dto: ManualCheckInDto, user: AuthUser): Promise<Shift>;
    manualCheckOut(id: number, dto: ManualCheckOutDto): Promise<Shift>;
}
