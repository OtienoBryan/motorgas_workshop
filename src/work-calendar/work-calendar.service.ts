import { BadRequestException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Between, Repository } from 'typeorm';
import { HrSetting, PublicHoliday, StaffRestDay } from '../entities/work-calendar.entity';
import { Staff } from '../entities/staff.entity';
import { HrAuthUser, isHrAdmin } from '../auth/hr-access';

const DEFAULT_REST_KEY = 'default_rest_days';
const DEFAULT_HALF_KEY = 'default_half_days';

const parseDays = (v: string | null | undefined): number[] =>
  String(v ?? '')
    .split(',')
    .map((x) => parseInt(x.trim(), 10))
    .filter((n) => Number.isInteger(n) && n >= 0 && n <= 6);

const serializeDays = (days: number[]) => Array.from(new Set(days)).sort((a, b) => a - b).join(',');

const pad = (n: number) => String(n).padStart(2, '0');
const key = (y: number, m: number, d: number) => `${y}-${pad(m)}-${pad(d)}`;

/** Western Easter Sunday (Anonymous Gregorian algorithm). */
function easterSunday(year: number): { m: number; d: number } {
  const a = year % 19, b = Math.floor(year / 100), c = year % 100;
  const d = Math.floor(b / 4), e = b % 4, f = Math.floor((b + 8) / 25), g = Math.floor((b - f + 1) / 3);
  const h = (19 * a + b - d - g + 15) % 30, i = Math.floor(c / 4), k = c % 4;
  const l = (32 + 2 * e + 2 * i - h - k) % 7, m = Math.floor((a + 11 * h + 22 * l) / 451);
  const month = Math.floor((h + l - 7 * m + 114) / 31), day = ((h + l - 7 * m + 114) % 31) + 1;
  return { m: month, d: day };
}

/** Kenyan public holidays that can be computed. Idd-ul-Fitr (moon-sighting) must be added by hand. */
function kenyanHolidays(year: number): { date: string; name: string }[] {
  const e = easterSunday(year);
  const easter = new Date(year, e.m - 1, e.d);
  const shift = (days: number) => {
    const x = new Date(easter);
    x.setDate(x.getDate() + days);
    return key(x.getFullYear(), x.getMonth() + 1, x.getDate());
  };
  return [
    { date: key(year, 1, 1), name: "New Year's Day" },
    { date: shift(-2), name: 'Good Friday' },
    { date: shift(1), name: 'Easter Monday' },
    { date: key(year, 5, 1), name: 'Labour Day' },
    { date: key(year, 6, 1), name: 'Madaraka Day' },
    { date: key(year, 10, 10), name: 'Mazingira Day' },
    { date: key(year, 10, 20), name: 'Mashujaa Day' },
    { date: key(year, 12, 12), name: 'Jamhuri Day' },
    { date: key(year, 12, 25), name: 'Christmas Day' },
    { date: key(year, 12, 26), name: 'Boxing Day' },
  ];
}

@Injectable()
export class WorkCalendarService {
  constructor(
    @InjectRepository(PublicHoliday) private holidayRepo: Repository<PublicHoliday>,
    @InjectRepository(StaffRestDay) private restRepo: Repository<StaffRestDay>,
    @InjectRepository(HrSetting) private settingRepo: Repository<HrSetting>,
    @InjectRepository(Staff) private staffRepo: Repository<Staff>,
  ) {}

  private assertCanEdit(user?: HrAuthUser) {
    if (!isHrAdmin(user)) {
      throw new ForbiddenException('Only HR or an authorised approver can change the work calendar');
    }
  }

  /* ── public holidays ── */

  findHolidays(from?: string, to?: string): Promise<PublicHoliday[]> {
    const where = from && to ? { holiday_date: Between(from, to) } : {};
    return this.holidayRepo.find({ where, order: { holiday_date: 'ASC' } });
  }

  async addHoliday(date: string, name: string, user: HrAuthUser): Promise<PublicHoliday> {
    this.assertCanEdit(user);
    if (Number.isNaN(new Date(`${date}T00:00:00`).getTime())) throw new BadRequestException('Invalid date');
    const existing = await this.holidayRepo.findOne({ where: { holiday_date: date } });
    if (existing) throw new BadRequestException(`${date} is already a holiday (${existing.name})`);
    return this.holidayRepo.save(this.holidayRepo.create({ holiday_date: date, name: name.trim() }));
  }

  async removeHoliday(id: number, user: HrAuthUser): Promise<void> {
    this.assertCanEdit(user);
    const res = await this.holidayRepo.delete(id);
    if (!res.affected) throw new NotFoundException('Holiday not found');
  }

  /** Adds the computable Kenyan holidays for a year, skipping dates that already exist. */
  async addKenyanHolidays(year: number, user: HrAuthUser): Promise<{ added: PublicHoliday[]; skipped: number }> {
    this.assertCanEdit(user);
    if (!Number.isInteger(year) || year < 2000 || year > 2100) throw new BadRequestException('Invalid year');
    const list = kenyanHolidays(year);
    const existing = new Set(
      (await this.findHolidays(`${year}-01-01`, `${year}-12-31`)).map((h) => h.holiday_date),
    );
    const toAdd = list.filter((h) => !existing.has(h.date));
    const added = toAdd.length
      ? await this.holidayRepo.save(toAdd.map((h) => this.holidayRepo.create({ holiday_date: h.date, name: h.name })))
      : [];
    return { added, skipped: list.length - toAdd.length };
  }

  /* ── weekly schedule: days off + half days ── */

  private validateWeek(days: number[], half: number[]) {
    const off = new Set(days);
    if (off.size >= 7) throw new BadRequestException('At least one working day is required');
    if (half.some((d) => off.has(d))) throw new BadRequestException('A day cannot be both a day off and a half day');
  }

  private async getSetting(key: string, fallback: string): Promise<number[]> {
    const row = await this.settingRepo.findOne({ where: { setting_key: key } });
    return parseDays(row ? row.setting_value : fallback);
  }

  async getDefaultWeek(): Promise<{ days: number[]; half_days: number[] }> {
    const [days, half_days] = await Promise.all([
      this.getSetting(DEFAULT_REST_KEY, '0'),
      this.getSetting(DEFAULT_HALF_KEY, ''),
    ]);
    return { days, half_days };
  }

  /** Company default plus every staff override. */
  async getRestDays() {
    const [def, rows] = await Promise.all([this.getDefaultWeek(), this.restRepo.find()]);
    return {
      default: def.days,
      default_half: def.half_days,
      staff: rows.map((r) => ({ staff_id: r.staff_id, days: parseDays(r.rest_days), half_days: parseDays(r.half_days) })),
    };
  }

  async setDefaultRestDays(days: number[], half: number[] = [], user: HrAuthUser) {
    this.assertCanEdit(user);
    this.validateWeek(days, half);
    await this.settingRepo.save([
      { setting_key: DEFAULT_REST_KEY, setting_value: serializeDays(days) },
      { setting_key: DEFAULT_HALF_KEY, setting_value: serializeDays(half) },
    ]);
    return this.getDefaultWeek();
  }

  /** Set a person's own week, or pass days = null to make them follow the company default again. */
  async setStaffRestDays(staffId: number, days: number[] | null | undefined, half: number[] = [], user: HrAuthUser) {
    this.assertCanEdit(user);
    const staff = await this.staffRepo.findOne({ where: { id: staffId } });
    if (!staff) throw new NotFoundException('Staff member not found');
    if (days == null) {
      await this.restRepo.delete({ staff_id: staffId });
      return { staff_id: staffId, ...(await this.getDefaultWeek()), usesDefault: true };
    }
    this.validateWeek(days, half);
    await this.restRepo.save({ staff_id: staffId, rest_days: serializeDays(days), half_days: serializeDays(half) });
    return { staff_id: staffId, days: parseDays(serializeDays(days)), half_days: parseDays(serializeDays(half)), usesDefault: false };
  }
}
