import { BadRequestException, ForbiddenException, Injectable, Logger, NotFoundException, UnauthorizedException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import * as bcrypt from 'bcryptjs';
import { DateTime } from 'luxon';
import { Staff } from '../entities/staff.entity';
import { Station } from '../entities/station.entity';
import { Shift } from '../entities/shift.entity';
import { JwtService } from '../auth/jwt.service';
import { LoginLockoutService } from '../auth/login-lockout.service';
import { CloudinaryService } from '../cloudinary/cloudinary.service';
import { PRIVATE_ATTACHMENT_PREFIX, StaffLeavesService } from '../staff-leaves/staff-leaves.service';
import { StaffNoticesService } from '../staff-notices/staff-notices.service';

const STATUS_CHECKED_IN = 2;
const STATUS_CHECKED_OUT = 3;
const TZ = 'Africa/Nairobi';
/** How long a shift may stay open; older open shifts must be closed by HR. */
const MAX_SHIFT_HOURS = 24;
export const MAX_PHOTO_BYTES = 5 * 1024 * 1024;
export const MAX_ATTACHMENT_BYTES = 10 * 1024 * 1024;
const ATTACHMENT_TYPES = new Set(['application/pdf', 'image/jpeg', 'image/png', 'image/webp', 'image/heic', 'image/heif']);
const PHOTO_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp']);

export interface PortalUser {
  sub: number;
  scope?: string;
}

export interface ShiftSummary {
  id: number;
  station_name: string;
  check_in: string | null; // 'YYYY-MM-DD HH:mm:ss' Nairobi wall clock
  check_out: string | null;
}

/** Nairobi wall-clock "YYYY-MM-DD HH:mm:ss", stored as-is like the mobile app does. */
const nowWall = () => DateTime.now().setZone(TZ).toFormat('yyyy-MM-dd HH:mm:ss');

@Injectable()
export class PortalService {
  private readonly log = new Logger(PortalService.name);

  constructor(
    @InjectRepository(Staff) private staffRepo: Repository<Staff>,
    @InjectRepository(Station) private stationRepo: Repository<Station>,
    @InjectRepository(Shift) private shiftRepo: Repository<Shift>,
    private jwt: JwtService,
    private lockout: LoginLockoutService,
    private cloudinary: CloudinaryService,
    private staffLeaves: StaffLeavesService,
    private notices: StaffNoticesService,
  ) {}

  /* ── notice board ── */

  async noticeBoard(user: PortalUser) {
    this.assertPortal(user);
    const staff = await this.activeStaff(user.sub);
    return this.notices.forStaff(staff.id, staff.station_id ?? null);
  }

  async readAllNotices(user: PortalUser) {
    this.assertPortal(user);
    const staff = await this.activeStaff(user.sub);
    return this.notices.markAllRead(staff.id, staff.station_id ?? null);
  }

  /* ── leave requests ── */

  /**
   * The signed-in person requests leave. Same rules as HR's form (dates, overlap, active type) and it starts
   * as pending for the usual Executive + #30 approval. An optional attachment is stored privately.
   */
  async requestLeave(
    user: PortalUser,
    dto: { leave_type_id: number; start_date: string; end_date: string; reason?: string },
    file?: Express.Multer.File,
  ) {
    this.assertPortal(user);
    const staff = await this.activeStaff(user.sub);
    if (file) {
      if (!ATTACHMENT_TYPES.has(file.mimetype)) throw new BadRequestException('The attachment must be a PDF or a photo (JPG, PNG, WebP or HEIC).');
      if (file.size > MAX_ATTACHMENT_BYTES) throw new BadRequestException('The attachment is larger than 10 MB.');
    }
    const leave = await this.staffLeaves.create({
      staff_id: staff.id,
      leave_type_id: dto.leave_type_id,
      start_date: dto.start_date,
      end_date: dto.end_date,
      reason: dto.reason,
    });
    if (file) {
      try {
        const { public_id } = await this.cloudinary.uploadPrivateFile(file, `leave-attachments/staff-${staff.id}`);
        await this.shiftRepo.query('UPDATE staff_leaves SET attachment_url = ? WHERE id = ?', [PRIVATE_ATTACHMENT_PREFIX + public_id, leave.id]);
      } catch (e) {
        // Don't keep a request whose attachment was lost: remove it so they can simply try again.
        await this.shiftRepo.query("DELETE FROM staff_leaves WHERE id = ? AND status = 'pending'", [leave.id]).catch(() => undefined);
        this.log.error(`Leave attachment upload failed: ${(e as Error)?.message}`);
        throw new BadRequestException('Could not upload your attachment. Please try again.');
      }
    }
    return { id: leave.id, status: 'pending' };
  }

  /** Signed link to the attachment of one of your own leaves. */
  async myLeaveAttachment(user: PortalUser, id: number) {
    this.assertPortal(user);
    const rows: { attachment_url: string | null }[] = await this.shiftRepo.query(
      'SELECT attachment_url FROM staff_leaves WHERE id = ? AND staff_id = ? LIMIT 1',
      [id, user.sub],
    );
    if (!rows.length) throw new NotFoundException('Leave not found');
    if (!rows[0].attachment_url) throw new NotFoundException('This leave has no attachment');
    return { url: this.staffLeaves.attachmentUrl(rows[0].attachment_url) };
  }

  private checkPhoto(photo?: Express.Multer.File) {
    if (!photo) throw new BadRequestException('A photo is required. Take a photo with your camera and try again.');
    if (!PHOTO_TYPES.has(photo.mimetype)) throw new BadRequestException('The photo must be a JPG, PNG or WebP image.');
    if (photo.size > MAX_PHOTO_BYTES) throw new BadRequestException('The photo is too large.');
  }

  /**
   * Stores the photo in the background and then saves its URL on the shift, so the person doesn't wait
   * for Cloudinary. Retries once; a failure is logged (the check-in itself is already saved).
   */
  private attachPhotoLater(photo: Express.Multer.File, staffId: number, shiftId: number, kind: 'in' | 'out') {
    const folder = `attendance/${DateTime.now().setZone(TZ).toFormat('yyyy-MM')}/staff-${staffId}-${kind}`;
    const column = kind === 'in' ? 'imageUrl' : 'checkoutImageUrl';
    const run = async (attempt: number): Promise<void> => {
      try {
        const { url } = await this.cloudinary.uploadAttendancePhoto(photo, folder);
        await this.shiftRepo.query(`UPDATE shifts SET ${column} = ? WHERE id = ?`, [url, shiftId]);
      } catch (e) {
        if (attempt < 2) return run(attempt + 1);
        this.log.error(`Could not store ${kind} photo for shift ${shiftId}: ${(e as Error)?.message}`);
      }
    };
    void run(1);
  }

  /** Whether shifts.checkoutImageUrl exists (database/add-checkout-image.sql); checked once, then cached. */
  private checkoutPhotoColumn?: Promise<boolean>;
  private hasCheckoutPhotoColumn(): Promise<boolean> {
    this.checkoutPhotoColumn ??= this.shiftRepo
      .query("SHOW COLUMNS FROM shifts LIKE 'checkoutImageUrl'")
      .then((rows: unknown[]) => rows.length > 0)
      .catch(() => false);
    return this.checkoutPhotoColumn.then((ok) => {
      if (!ok) this.checkoutPhotoColumn = undefined; // check again next time (after the SQL is run)
      return ok;
    });
  }

  /* ── login with business email + password ── */

  /** Active staff whose business_email matches (case and surrounding spaces ignored). */
  private findByBusinessEmail(email: string) {
    return this.staffRepo
      .createQueryBuilder('s')
      .select(['s.id', 's.name', 's.role', 's.password', 's.empl_no'])
      .where('LOWER(TRIM(s.business_email)) = :email', { email: email.trim().toLowerCase() })
      .andWhere('s.is_active = 1')
      .getMany();
  }

  async login(email: string, password: string) {
    const key = email.trim().toLowerCase();
    const lockKey = `portal:${key}`;
    if (this.lockout.isLocked(lockKey)) {
      throw new UnauthorizedException('Too many failed attempts. Try again in 15 minutes.');
    }

    const candidates = await this.findByBusinessEmail(key);
    // An email should belong to one person; if it's ever shared, the password decides which account it is.
    const matches: Staff[] = [];
    for (const s of candidates) {
      if (s.password && (await bcrypt.compare(password, s.password).catch(() => false))) matches.push(s);
    }
    if (matches.length === 0) {
      this.lockout.recordFailure(lockKey);
      throw new UnauthorizedException('Wrong email or password');
    }
    if (matches.length > 1) {
      throw new UnauthorizedException('This email belongs to more than one account. Please ask HR to fix it.');
    }
    this.lockout.recordSuccess(lockKey);
    const staff = matches[0];
    const token = this.jwt.generateToken(
      { sub: staff.id, role: staff.role, name: staff.name?.trim(), scope: 'portal' },
      { expiresIn: '12h' },
    );
    return { token, staff: { id: staff.id, name: staff.name?.trim(), employee_no: staff.empl_no } };
  }

  /* ── change password ── */

  async changePassword(user: PortalUser, current: string, next: string) {
    this.assertPortal(user);
    const lockKey = `portal-pw:${user.sub}`;
    if (this.lockout.isLocked(lockKey)) {
      throw new UnauthorizedException('Too many wrong attempts. Try again in 15 minutes.');
    }
    const me = await this.staffRepo.findOne({
      where: { id: user.sub, is_active: 1 },
      select: { id: true, empl_no: true, password: true },
    });
    if (!me) throw new UnauthorizedException('Account is no longer active');
    if (!me.password || !(await bcrypt.compare(current, me.password).catch(() => false))) {
      this.lockout.recordFailure(lockKey);
      // 400, not 401: the app treats 401 as "session expired" and would sign the person out.
      throw new BadRequestException('Your current password is wrong');
    }
    this.lockout.recordSuccess(lockKey);
    if (current === next) throw new BadRequestException('The new password must be different from the current one');

    // Sign-in tells accounts that share an email apart by password, so keep it unique among them.
    const [emailRow] = await this.staffRepo.query('SELECT business_email FROM staff WHERE id = ?', [me.id]);
    const myEmail = String(emailRow?.business_email ?? '').trim();
    if (myEmail) {
      for (const o of await this.findByBusinessEmail(myEmail)) {
        if (o.id !== me.id && o.password && (await bcrypt.compare(next, o.password).catch(() => false))) {
          throw new BadRequestException('Please choose a different password');
        }
      }
    }

    const hash = await bcrypt.hash(next, 12);
    await this.staffRepo.update({ id: me.id }, { password: hash });
    this.log.log(`Staff #${me.id} changed their password via the check-in app`);
    return { message: 'Password changed' };
  }

  /* ── status ── */

  private assertPortal(user?: PortalUser) {
    if (!user || user.scope !== 'portal') throw new ForbiddenException('Please sign in to the check-in app');
  }

  private async activeStaff(id: number) {
    const staff = await this.staffRepo.findOne({
      where: { id },
      select: { id: true, name: true, empl_no: true, station_id: true, is_active: true, role: true },
    });
    if (!staff || Number(staff.is_active) !== 1) throw new UnauthorizedException('Account is no longer active');
    return staff;
  }

  /** Shifts as wall-clock strings (formatted in SQL so no timezone conversion happens). */
  private shiftQuery(staffId: number) {
    return this.shiftRepo
      .createQueryBuilder('s')
      .select('s.id', 'id')
      .addSelect('s.station_name', 'station_name')
      .addSelect("DATE_FORMAT(s.checkInTime, '%Y-%m-%d %H:%i:%s')", 'check_in')
      .addSelect("DATE_FORMAT(s.checkoutTime, '%Y-%m-%d %H:%i:%s')", 'check_out')
      .where('s.userId = :id', { id: staffId });
  }

  /** The shift this person is currently checked in to (opened within the last 24 hours). */
  private openShift(staffId: number, now: string): Promise<ShiftSummary | undefined> {
    return this.shiftQuery(staffId)
      .andWhere('s.checkInTime IS NOT NULL AND s.checkoutTime IS NULL')
      .andWhere('s.checkInTime <= :now AND s.checkInTime >= DATE_SUB(:now, INTERVAL :h HOUR)', { now, h: MAX_SHIFT_HOURS })
      .orderBy('s.checkInTime', 'DESC')
      .getRawOne<ShiftSummary>();
  }

  async me(user: PortalUser) {
    this.assertPortal(user);
    const staff = await this.activeStaff(user.sub);
    const now = nowWall();
    const today = now.slice(0, 10);
    const [station, open, todays, recent, unreadNotices] = await Promise.all([
      staff.station_id ? this.stationRepo.findOne({ where: { id: staff.station_id } }) : Promise.resolve(null),
      this.openShift(staff.id, now),
      this.shiftQuery(staff.id).andWhere('DATE(s.checkInTime) = :d', { d: today }).orderBy('s.checkInTime', 'DESC').getRawOne<ShiftSummary>(),
      this.shiftQuery(staff.id).andWhere('s.checkInTime IS NOT NULL').orderBy('s.checkInTime', 'DESC').limit(7).getRawMany<ShiftSummary>(),
      this.notices.unreadCount(staff.id, staff.station_id ?? null),
    ]);
    return {
      staff: { id: staff.id, name: staff.name?.trim(), employee_no: staff.empl_no, station: station?.name ?? null },
      now,
      open_shift: open ?? null,
      // Already checked in AND out today → no new check-in until tomorrow.
      done_today: !open && !!todays?.check_out,
      recent,
      unread_notices: unreadNotices,
    };
  }

  /* ── read-only pages: attendance, leaves, profile ── */

  /** Own shifts for a month ('YYYY-MM', default this month) with totals. */
  async attendance(user: PortalUser, month?: string) {
    this.assertPortal(user);
    const staff = await this.activeStaff(user.sub);
    const now = nowWall();
    const m = month && /^\d{4}-(0[1-9]|1[0-2])$/.test(month) ? month : now.slice(0, 7);
    const start = `${m}-01 00:00:00`;
    const end = DateTime.fromISO(`${m}-01`).plus({ months: 1 }).toFormat('yyyy-MM-dd 00:00:00');
    const shifts = await this.shiftQuery(staff.id)
      .andWhere('s.checkInTime >= :start AND s.checkInTime < :end', { start, end })
      .orderBy('s.checkInTime', 'DESC')
      .getRawMany<ShiftSummary>();
    let minutes = 0;
    for (const s of shifts) {
      if (s.check_in && s.check_out) {
        minutes += Math.max(0, DateTime.fromSQL(s.check_out).diff(DateTime.fromSQL(s.check_in), 'minutes').minutes);
      }
    }
    return {
      month: m,
      days_worked: new Set(shifts.map((s) => s.check_in?.slice(0, 10))).size,
      total_minutes: Math.round(minutes),
      shifts,
    };
  }

  /** Leave balances for a year (default this year) and own leave history. */
  async leaves(user: PortalUser, year?: number) {
    this.assertPortal(user);
    const staff = await this.activeStaff(user.sub);
    const y = year && year >= 2000 && year <= 2100 ? year : Number(nowWall().slice(0, 4));
    const yStart = `${y}-01-01`, yEnd = `${y}-12-31`;
    const [types, leaves]: [
      { id: number; name: string; default_days: number | null }[],
      { id: number; leave_type_id: number; type_name: string | null; start_date: string; end_date: string; is_half_day: number; status: string; reason: string | null; has_attachment: number }[],
    ] = await Promise.all([
      this.shiftRepo.query('SELECT id, name, default_days FROM leave_types WHERE is_active = 1 ORDER BY name'),
      this.shiftRepo.query(
        `SELECT l.id, l.leave_type_id, t.name AS type_name,
                DATE_FORMAT(l.start_date, '%Y-%m-%d') AS start_date, DATE_FORMAT(l.end_date, '%Y-%m-%d') AS end_date,
                l.is_half_day, l.status, l.reason, (l.attachment_url IS NOT NULL AND l.attachment_url <> '') AS has_attachment
           FROM staff_leaves l LEFT JOIN leave_types t ON t.id = l.leave_type_id
          WHERE l.staff_id = ? ORDER BY l.start_date DESC LIMIT 100`,
        [staff.id],
      ),
    ]);
    // Same counting as the admin Leave Report: calendar days inside the year; a half day counts 0.5.
    const daysInYear = (l: { start_date: string; end_date: string; is_half_day: number }) => {
      const s = l.start_date < yStart ? yStart : l.start_date;
      const e = l.end_date > yEnd ? yEnd : l.end_date;
      if (e < s) return 0;
      const days = DateTime.fromISO(e).diff(DateTime.fromISO(s), 'days').days + 1;
      return Number(l.is_half_day) ? Math.min(days, 1) * 0.5 : days;
    };
    const balances = types.map((t) => {
      const mine = leaves.filter((l) => l.leave_type_id === t.id);
      const taken = mine.filter((l) => l.status === 'approved').reduce((n, l) => n + daysInYear(l), 0);
      const pending = mine.filter((l) => l.status === 'pending').reduce((n, l) => n + daysInYear(l), 0);
      const entitled = t.default_days == null ? null : Number(t.default_days);
      return { type_id: t.id, name: t.name, entitled, taken, pending, remaining: entitled == null ? null : Math.max(entitled - taken, 0) };
    });
    const total = (l: { start_date: string; end_date: string; is_half_day: number }) => {
      const days = DateTime.fromISO(l.end_date).diff(DateTime.fromISO(l.start_date), 'days').days + 1;
      return Number(l.is_half_day) ? Math.min(days, 1) * 0.5 : days;
    };
    return {
      year: y,
      balances,
      leaves: leaves.map((l) => ({ ...l, is_half_day: Number(l.is_half_day) === 1, has_attachment: Number(l.has_attachment) === 1, days: total(l) })),
    };
  }

  /** Own profile: safe fields only (no salary, ID number or password). */
  async profile(user: PortalUser) {
    this.assertPortal(user);
    const s = await this.staffRepo.findOne({
      where: { id: user.sub },
      select: {
        id: true, name: true, empl_no: true, role: true, designation: true, department: true, phone_number: true,
        business_email: true, employment_type: true, photo_url: true, avatar_url: true, station_id: true, is_active: true,
        department_id: true,
      },
    });
    if (!s || Number(s.is_active) !== 1) throw new UnauthorizedException('Account is no longer active');
    const [station, dept] = await Promise.all([
      s.station_id ? this.stationRepo.findOne({ where: { id: s.station_id } }) : Promise.resolve(null),
      s.department_id
        ? this.shiftRepo.query('SELECT name FROM departments WHERE id = ? LIMIT 1', [s.department_id]).then((r: { name: string }[]) => r[0]?.name ?? null).catch(() => null)
        : Promise.resolve(null),
    ]);
    // Some staff rows have a date saved in the department text field: never show that.
    const deptText = s.department && !/^\d{4}-\d{2}-\d{2}/.test(s.department) ? s.department : null;
    // Ignore placeholder images: they are not real photos.
    const photo = [s.photo_url, s.avatar_url].find((u) => u && /^https?:\/\//.test(u) && !/placeholder/i.test(u)) ?? null;
    return {
      name: s.name?.trim(),
      employee_no: s.empl_no,
      role: s.role,
      designation: s.designation || null,
      department: dept || deptText,
      station: station?.name?.trim() ?? null,
      phone: s.phone_number || null,
      email: s.business_email || null,
      employment_type: s.employment_type || null,
      photo_url: photo,
    };
  }

  async checkIn(user: PortalUser, lat: number, lng: number, photo?: Express.Multer.File) {
    this.assertPortal(user);
    this.checkPhoto(photo);
    const staff = await this.activeStaff(user.sub);
    if (!staff.station_id) throw new BadRequestException('You have no station on your profile. Please ask HR to assign one.');
    const station = await this.stationRepo.findOne({ where: { id: staff.station_id } });
    if (!station) throw new NotFoundException('Your station was not found. Please ask HR.');

    const now = nowWall();
    const open = await this.openShift(staff.id, now);
    if (open) throw new BadRequestException(`You are already checked in (since ${open.check_in?.slice(11, 16)}).`);
    const today = await this.shiftQuery(staff.id).andWhere('DATE(s.checkInTime) = :d', { d: now.slice(0, 10) }).getRawOne<ShiftSummary>();
    if (today) throw new BadRequestException(`You already checked in today at ${today.check_in?.slice(11, 16)}.`);


    const iso = new Date().toISOString();
    const saved = await this.shiftRepo.save(
      this.shiftRepo.create({
        date: now as unknown as Date,
        time: '',
        userId: staff.id,
        userName: staff.name.trim(),
        station_id: station.id,
        station_name: station.name,
        status: STATUS_CHECKED_IN,
        checkInTime: now as unknown as Date,
        latitude: lat ?? null,
        longitude: lng ?? null,
        imageUrl: null, // filled in by attachPhotoLater
        notes: 'Self check-in (web)',
        pump_number: 0,
        checkoutLatitude: null,
        checkoutLongitude: null,
        checkoutTime: null,
        showUpdateLocation: 1,
        routeId: null,
        createdAt: iso,
        updatedAt: iso,
        outlet_address: '',
        approvedAt: '',
      }),
    );
    // All checks passed and the check-in is saved: store the photo without making the person wait.
    this.attachPhotoLater(photo!, staff.id, saved.id, 'in');
    return { id: saved.id, check_in: now, station_name: station.name };
  }

  async checkOut(user: PortalUser, lat: number, lng: number, photo?: Express.Multer.File) {
    this.assertPortal(user);
    this.checkPhoto(photo);
    const staff = await this.activeStaff(user.sub);
    const now = nowWall();
    const open = await this.openShift(staff.id, now);
    if (!open) throw new BadRequestException('You are not checked in. If you forgot to check out yesterday, please ask HR.');

    // checkoutImageUrl is not on the Shift entity (added by database/add-checkout-image.sql).
    if (!(await this.hasCheckoutPhotoColumn())) {
      this.log.error('shifts.checkoutImageUrl is missing: run backend/database/add-checkout-image.sql');
      throw new BadRequestException('Check-out photos are not set up yet. Please tell HR / IT.');
    }
    await this.shiftRepo.update(open.id, {
      checkoutTime: now as unknown as Date,
      checkoutLatitude: lat,
      checkoutLongitude: lng,
      status: STATUS_CHECKED_OUT,
      updatedAt: new Date().toISOString(),
    });
    this.attachPhotoLater(photo!, staff.id, open.id, 'out');
    return { id: open.id, check_in: open.check_in, check_out: now };
  }
}
