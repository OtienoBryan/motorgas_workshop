import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Between, Repository } from 'typeorm';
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

/**
 * Status codes used by the attendant mobile app (inferred from existing rows):
 * 0 = scheduled, no check-in · 1/2 = checked in · 3/4 = checked out.
 */
const STATUS_CHECKED_IN = 2;
const STATUS_CHECKED_OUT = 3;

/** "YYYY-MM-DD HH:mm:ss" wall-clock string, stored as-is like the mobile app does (no timezone shifting). */
const wallClock = (date: string, time: string) => `${date} ${time}:00`;

@Injectable()
export class ShiftsService {
  constructor(
    @InjectRepository(Shift) private shiftRepository: Repository<Shift>,
    @InjectRepository(Staff) private staffRepository: Repository<Staff>,
    @InjectRepository(Station) private stationRepository: Repository<Station>,
  ) {}

  async findAll(query: FindShiftsQuery): Promise<(Shift & { checkoutImageUrl: string | null })[]> {
    const where: Record<string, unknown> = {};

    if (query.stationId) {
      where.station_id = query.stationId;
    }

    if (query.startDate && query.endDate) {
      where.date = Between(new Date(`${query.startDate}T00:00:00`), new Date(`${query.endDate}T23:59:59.999`));
    }

    const shifts = await this.shiftRepository.find({
      where,
      order: { date: 'DESC', id: 'DESC' },
    });
    return this.withCheckoutImages(shifts);
  }

  /**
   * Adds the check-out photo URL (shifts.checkoutImageUrl, from the staff check-in app). The column is not
   * on the entity so nothing breaks before database/add-checkout-image.sql is run: then it's just null.
   */
  private async withCheckoutImages(shifts: Shift[]): Promise<(Shift & { checkoutImageUrl: string | null })[]> {
    const urls = new Map<number, string>();
    if (shifts.length) {
      try {
        const rows: { id: number; url: string }[] = await this.shiftRepository.query(
          'SELECT id, checkoutImageUrl AS url FROM shifts WHERE checkoutImageUrl IS NOT NULL AND id IN (?)',
          [shifts.map((x) => x.id)],
        );
        for (const r of rows) urls.set(Number(r.id), r.url);
      } catch {
        // Column not added yet: no check-out photos to show.
      }
    }
    return shifts.map((x) => Object.assign(x, { checkoutImageUrl: urls.get(x.id) ?? null }));
  }

  /** Admin records that a staff member checked in. Check-out is posted separately later. */
  async manualCheckIn(dto: ManualCheckInDto, user: AuthUser): Promise<Shift> {
    const staff = await this.staffRepository.findOne({ where: { id: dto.staff_id } });
    if (!staff || Number(staff.is_active) !== 1) {
      throw new BadRequestException('Selected staff member was not found or is inactive');
    }

    const stationId = staff.station_id || dto.station_id;
    if (!stationId) {
      throw new BadRequestException(`${staff.name.trim()} has no station on their profile — please choose a station`);
    }
    const station = await this.stationRepository.findOne({ where: { id: stationId } });
    if (!station) throw new BadRequestException('Station not found');

    const checkIn = wallClock(dto.date, dto.check_in_time);

    // One check-in per person per day.
    const existing = await this.shiftRepository
      .createQueryBuilder('s')
      .where('s.userId = :id', { id: staff.id })
      .andWhere('DATE(s.checkInTime) = :d', { d: dto.date })
      .getOne();
    if (existing) {
      throw new BadRequestException(`${staff.name.trim()} already has a check-in on ${dto.date}`);
    }

    // And no shift still open from an earlier day.
    const open = await this.shiftRepository
      .createQueryBuilder('s')
      .where('s.userId = :id', { id: staff.id })
      .andWhere('s.checkInTime IS NOT NULL AND s.checkoutTime IS NULL')
      .andWhere('s.checkInTime < :ci', { ci: checkIn })
      .andWhere('s.checkInTime >= DATE_SUB(:ci, INTERVAL 1 DAY)', { ci: checkIn })
      .getOne();
    if (open) {
      throw new BadRequestException(`${staff.name.trim()} still has an open shift from the previous day — post its check-out first`);
    }

    const now = new Date().toISOString();
    const shift = this.shiftRepository.create({
      date: checkIn as unknown as Date,
      time: '',
      userId: staff.id,
      userName: staff.name.trim(),
      station_id: station.id,
      station_name: station.name,
      status: STATUS_CHECKED_IN,
      checkInTime: checkIn as unknown as Date,
      latitude: null,
      longitude: null,
      imageUrl: null,
      notes: `Manual entry by ${user?.name || `staff #${user?.sub}`}`.slice(0, 191),
      pump_number: 0,
      checkoutLatitude: null,
      checkoutLongitude: null,
      checkoutTime: null,
      showUpdateLocation: 1,
      routeId: null,
      createdAt: now,
      updatedAt: now,
      outlet_address: '',
      approvedAt: '',
    });
    const saved = await this.shiftRepository.save(shift);
    return this.shiftRepository.findOneOrFail({ where: { id: saved.id } });
  }

  /** Admin posts the check-out for a shift that has a check-in but no check-out yet. */
  async manualCheckOut(id: number, dto: ManualCheckOutDto): Promise<Shift> {
    const shift = await this.shiftRepository.findOne({ where: { id } });
    if (!shift) throw new NotFoundException('Attendance record not found');
    if (!shift.checkInTime) throw new BadRequestException('This record has no check-in');
    if (shift.checkoutTime) throw new BadRequestException('This shift is already checked out');

    const checkOut = wallClock(dto.date, dto.check_out_time);
    const checkInMs = new Date(shift.checkInTime).getTime();
    const checkOutMs = new Date(checkOut.replace(' ', 'T')).getTime();
    if (!(checkOutMs > checkInMs)) {
      throw new BadRequestException('Check-out must be after the check-in time');
    }
    if (checkOutMs - checkInMs > 24 * 3_600_000) {
      throw new BadRequestException('Check-out must be within 24 hours of check-in');
    }

    await this.shiftRepository.update(id, {
      checkoutTime: checkOut as unknown as Date,
      status: STATUS_CHECKED_OUT,
      updatedAt: new Date().toISOString(),
    });
    return this.shiftRepository.findOneOrFail({ where: { id } });
  }
}
