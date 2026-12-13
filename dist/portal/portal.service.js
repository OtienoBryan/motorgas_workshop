"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
var __param = (this && this.__param) || function (paramIndex, decorator) {
    return function (target, key) { decorator(target, key, paramIndex); }
};
var PortalService_1;
Object.defineProperty(exports, "__esModule", { value: true });
exports.PortalService = exports.MAX_ATTACHMENT_BYTES = exports.MAX_PHOTO_BYTES = void 0;
const common_1 = require("@nestjs/common");
const typeorm_1 = require("@nestjs/typeorm");
const typeorm_2 = require("typeorm");
const bcrypt = __importStar(require("bcryptjs"));
const luxon_1 = require("luxon");
const staff_entity_1 = require("../entities/staff.entity");
const station_entity_1 = require("../entities/station.entity");
const shift_entity_1 = require("../entities/shift.entity");
const jwt_service_1 = require("../auth/jwt.service");
const login_lockout_service_1 = require("../auth/login-lockout.service");
const cloudinary_service_1 = require("../cloudinary/cloudinary.service");
const staff_leaves_service_1 = require("../staff-leaves/staff-leaves.service");
const staff_notices_service_1 = require("../staff-notices/staff-notices.service");
const STATUS_CHECKED_IN = 2;
const STATUS_CHECKED_OUT = 3;
const TZ = 'Africa/Nairobi';
const MAX_SHIFT_HOURS = 24;
exports.MAX_PHOTO_BYTES = 5 * 1024 * 1024;
exports.MAX_ATTACHMENT_BYTES = 10 * 1024 * 1024;
const ATTACHMENT_TYPES = new Set(['application/pdf', 'image/jpeg', 'image/png', 'image/webp', 'image/heic', 'image/heif']);
const PHOTO_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp']);
const nowWall = () => luxon_1.DateTime.now().setZone(TZ).toFormat('yyyy-MM-dd HH:mm:ss');
let PortalService = PortalService_1 = class PortalService {
    staffRepo;
    stationRepo;
    shiftRepo;
    jwt;
    lockout;
    cloudinary;
    staffLeaves;
    notices;
    log = new common_1.Logger(PortalService_1.name);
    constructor(staffRepo, stationRepo, shiftRepo, jwt, lockout, cloudinary, staffLeaves, notices) {
        this.staffRepo = staffRepo;
        this.stationRepo = stationRepo;
        this.shiftRepo = shiftRepo;
        this.jwt = jwt;
        this.lockout = lockout;
        this.cloudinary = cloudinary;
        this.staffLeaves = staffLeaves;
        this.notices = notices;
    }
    async noticeBoard(user) {
        this.assertPortal(user);
        const staff = await this.activeStaff(user.sub);
        return this.notices.forStaff(staff.id, staff.station_id ?? null);
    }
    async readAllNotices(user) {
        this.assertPortal(user);
        const staff = await this.activeStaff(user.sub);
        return this.notices.markAllRead(staff.id, staff.station_id ?? null);
    }
    async requestLeave(user, dto, file) {
        this.assertPortal(user);
        const staff = await this.activeStaff(user.sub);
        if (file) {
            if (!ATTACHMENT_TYPES.has(file.mimetype))
                throw new common_1.BadRequestException('The attachment must be a PDF or a photo (JPG, PNG, WebP or HEIC).');
            if (file.size > exports.MAX_ATTACHMENT_BYTES)
                throw new common_1.BadRequestException('The attachment is larger than 10 MB.');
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
                await this.shiftRepo.query('UPDATE staff_leaves SET attachment_url = ? WHERE id = ?', [staff_leaves_service_1.PRIVATE_ATTACHMENT_PREFIX + public_id, leave.id]);
            }
            catch (e) {
                await this.shiftRepo.query("DELETE FROM staff_leaves WHERE id = ? AND status = 'pending'", [leave.id]).catch(() => undefined);
                this.log.error(`Leave attachment upload failed: ${e?.message}`);
                throw new common_1.BadRequestException('Could not upload your attachment. Please try again.');
            }
        }
        return { id: leave.id, status: 'pending' };
    }
    async myLeaveAttachment(user, id) {
        this.assertPortal(user);
        const rows = await this.shiftRepo.query('SELECT attachment_url FROM staff_leaves WHERE id = ? AND staff_id = ? LIMIT 1', [id, user.sub]);
        if (!rows.length)
            throw new common_1.NotFoundException('Leave not found');
        if (!rows[0].attachment_url)
            throw new common_1.NotFoundException('This leave has no attachment');
        return { url: this.staffLeaves.attachmentUrl(rows[0].attachment_url) };
    }
    checkPhoto(photo) {
        if (!photo)
            throw new common_1.BadRequestException('A photo is required. Take a photo with your camera and try again.');
        if (!PHOTO_TYPES.has(photo.mimetype))
            throw new common_1.BadRequestException('The photo must be a JPG, PNG or WebP image.');
        if (photo.size > exports.MAX_PHOTO_BYTES)
            throw new common_1.BadRequestException('The photo is too large.');
    }
    attachPhotoLater(photo, staffId, shiftId, kind) {
        const folder = `attendance/${luxon_1.DateTime.now().setZone(TZ).toFormat('yyyy-MM')}/staff-${staffId}-${kind}`;
        const column = kind === 'in' ? 'imageUrl' : 'checkoutImageUrl';
        const run = async (attempt) => {
            try {
                const { url } = await this.cloudinary.uploadAttendancePhoto(photo, folder);
                await this.shiftRepo.query(`UPDATE shifts SET ${column} = ? WHERE id = ?`, [url, shiftId]);
            }
            catch (e) {
                if (attempt < 2)
                    return run(attempt + 1);
                this.log.error(`Could not store ${kind} photo for shift ${shiftId}: ${e?.message}`);
            }
        };
        void run(1);
    }
    checkoutPhotoColumn;
    hasCheckoutPhotoColumn() {
        this.checkoutPhotoColumn ??= this.shiftRepo
            .query("SHOW COLUMNS FROM shifts LIKE 'checkoutImageUrl'")
            .then((rows) => rows.length > 0)
            .catch(() => false);
        return this.checkoutPhotoColumn.then((ok) => {
            if (!ok)
                this.checkoutPhotoColumn = undefined;
            return ok;
        });
    }
    findByBusinessEmail(email) {
        return this.staffRepo
            .createQueryBuilder('s')
            .select(['s.id', 's.name', 's.role', 's.password', 's.empl_no'])
            .where('LOWER(TRIM(s.business_email)) = :email', { email: email.trim().toLowerCase() })
            .andWhere('s.is_active = 1')
            .getMany();
    }
    async login(email, password) {
        const key = email.trim().toLowerCase();
        const lockKey = `portal:${key}`;
        if (this.lockout.isLocked(lockKey)) {
            throw new common_1.UnauthorizedException('Too many failed attempts. Try again in 15 minutes.');
        }
        const candidates = await this.findByBusinessEmail(key);
        const matches = [];
        for (const s of candidates) {
            if (s.password && (await bcrypt.compare(password, s.password).catch(() => false)))
                matches.push(s);
        }
        if (matches.length === 0) {
            this.lockout.recordFailure(lockKey);
            throw new common_1.UnauthorizedException('Wrong email or password');
        }
        if (matches.length > 1) {
            throw new common_1.UnauthorizedException('This email belongs to more than one account. Please ask HR to fix it.');
        }
        this.lockout.recordSuccess(lockKey);
        const staff = matches[0];
        const token = this.jwt.generateToken({ sub: staff.id, role: staff.role, name: staff.name?.trim(), scope: 'portal' }, { expiresIn: '12h' });
        return { token, staff: { id: staff.id, name: staff.name?.trim(), employee_no: staff.empl_no } };
    }
    async changePassword(user, current, next) {
        this.assertPortal(user);
        const lockKey = `portal-pw:${user.sub}`;
        if (this.lockout.isLocked(lockKey)) {
            throw new common_1.UnauthorizedException('Too many wrong attempts. Try again in 15 minutes.');
        }
        const me = await this.staffRepo.findOne({
            where: { id: user.sub, is_active: 1 },
            select: { id: true, empl_no: true, password: true },
        });
        if (!me)
            throw new common_1.UnauthorizedException('Account is no longer active');
        if (!me.password || !(await bcrypt.compare(current, me.password).catch(() => false))) {
            this.lockout.recordFailure(lockKey);
            throw new common_1.BadRequestException('Your current password is wrong');
        }
        this.lockout.recordSuccess(lockKey);
        if (current === next)
            throw new common_1.BadRequestException('The new password must be different from the current one');
        const [emailRow] = await this.staffRepo.query('SELECT business_email FROM staff WHERE id = ?', [me.id]);
        const myEmail = String(emailRow?.business_email ?? '').trim();
        if (myEmail) {
            for (const o of await this.findByBusinessEmail(myEmail)) {
                if (o.id !== me.id && o.password && (await bcrypt.compare(next, o.password).catch(() => false))) {
                    throw new common_1.BadRequestException('Please choose a different password');
                }
            }
        }
        const hash = await bcrypt.hash(next, 12);
        await this.staffRepo.update({ id: me.id }, { password: hash });
        this.log.log(`Staff #${me.id} changed their password via the check-in app`);
        return { message: 'Password changed' };
    }
    assertPortal(user) {
        if (!user || user.scope !== 'portal')
            throw new common_1.ForbiddenException('Please sign in to the check-in app');
    }
    async activeStaff(id) {
        const staff = await this.staffRepo.findOne({
            where: { id },
            select: { id: true, name: true, empl_no: true, station_id: true, is_active: true, role: true },
        });
        if (!staff || Number(staff.is_active) !== 1)
            throw new common_1.UnauthorizedException('Account is no longer active');
        return staff;
    }
    shiftQuery(staffId) {
        return this.shiftRepo
            .createQueryBuilder('s')
            .select('s.id', 'id')
            .addSelect('s.station_name', 'station_name')
            .addSelect("DATE_FORMAT(s.checkInTime, '%Y-%m-%d %H:%i:%s')", 'check_in')
            .addSelect("DATE_FORMAT(s.checkoutTime, '%Y-%m-%d %H:%i:%s')", 'check_out')
            .where('s.userId = :id', { id: staffId });
    }
    openShift(staffId, now) {
        return this.shiftQuery(staffId)
            .andWhere('s.checkInTime IS NOT NULL AND s.checkoutTime IS NULL')
            .andWhere('s.checkInTime <= :now AND s.checkInTime >= DATE_SUB(:now, INTERVAL :h HOUR)', { now, h: MAX_SHIFT_HOURS })
            .orderBy('s.checkInTime', 'DESC')
            .getRawOne();
    }
    async me(user) {
        this.assertPortal(user);
        const staff = await this.activeStaff(user.sub);
        const now = nowWall();
        const today = now.slice(0, 10);
        const [station, open, todays, recent, unreadNotices] = await Promise.all([
            staff.station_id ? this.stationRepo.findOne({ where: { id: staff.station_id } }) : Promise.resolve(null),
            this.openShift(staff.id, now),
            this.shiftQuery(staff.id).andWhere('DATE(s.checkInTime) = :d', { d: today }).orderBy('s.checkInTime', 'DESC').getRawOne(),
            this.shiftQuery(staff.id).andWhere('s.checkInTime IS NOT NULL').orderBy('s.checkInTime', 'DESC').limit(7).getRawMany(),
            this.notices.unreadCount(staff.id, staff.station_id ?? null),
        ]);
        return {
            staff: { id: staff.id, name: staff.name?.trim(), employee_no: staff.empl_no, station: station?.name ?? null },
            now,
            open_shift: open ?? null,
            done_today: !open && !!todays?.check_out,
            recent,
            unread_notices: unreadNotices,
        };
    }
    async attendance(user, month) {
        this.assertPortal(user);
        const staff = await this.activeStaff(user.sub);
        const now = nowWall();
        const m = month && /^\d{4}-(0[1-9]|1[0-2])$/.test(month) ? month : now.slice(0, 7);
        const start = `${m}-01 00:00:00`;
        const end = luxon_1.DateTime.fromISO(`${m}-01`).plus({ months: 1 }).toFormat('yyyy-MM-dd 00:00:00');
        const shifts = await this.shiftQuery(staff.id)
            .andWhere('s.checkInTime >= :start AND s.checkInTime < :end', { start, end })
            .orderBy('s.checkInTime', 'DESC')
            .getRawMany();
        let minutes = 0;
        for (const s of shifts) {
            if (s.check_in && s.check_out) {
                minutes += Math.max(0, luxon_1.DateTime.fromSQL(s.check_out).diff(luxon_1.DateTime.fromSQL(s.check_in), 'minutes').minutes);
            }
        }
        return {
            month: m,
            days_worked: new Set(shifts.map((s) => s.check_in?.slice(0, 10))).size,
            total_minutes: Math.round(minutes),
            shifts,
        };
    }
    async leaves(user, year) {
        this.assertPortal(user);
        const staff = await this.activeStaff(user.sub);
        const y = year && year >= 2000 && year <= 2100 ? year : Number(nowWall().slice(0, 4));
        const yStart = `${y}-01-01`, yEnd = `${y}-12-31`;
        const [types, leaves] = await Promise.all([
            this.shiftRepo.query('SELECT id, name, default_days FROM leave_types WHERE is_active = 1 ORDER BY name'),
            this.shiftRepo.query(`SELECT l.id, l.leave_type_id, t.name AS type_name,
                DATE_FORMAT(l.start_date, '%Y-%m-%d') AS start_date, DATE_FORMAT(l.end_date, '%Y-%m-%d') AS end_date,
                l.is_half_day, l.status, l.reason, (l.attachment_url IS NOT NULL AND l.attachment_url <> '') AS has_attachment
           FROM staff_leaves l LEFT JOIN leave_types t ON t.id = l.leave_type_id
          WHERE l.staff_id = ? ORDER BY l.start_date DESC LIMIT 100`, [staff.id]),
        ]);
        const daysInYear = (l) => {
            const s = l.start_date < yStart ? yStart : l.start_date;
            const e = l.end_date > yEnd ? yEnd : l.end_date;
            if (e < s)
                return 0;
            const days = luxon_1.DateTime.fromISO(e).diff(luxon_1.DateTime.fromISO(s), 'days').days + 1;
            return Number(l.is_half_day) ? Math.min(days, 1) * 0.5 : days;
        };
        const balances = types.map((t) => {
            const mine = leaves.filter((l) => l.leave_type_id === t.id);
            const taken = mine.filter((l) => l.status === 'approved').reduce((n, l) => n + daysInYear(l), 0);
            const pending = mine.filter((l) => l.status === 'pending').reduce((n, l) => n + daysInYear(l), 0);
            const entitled = t.default_days == null ? null : Number(t.default_days);
            return { type_id: t.id, name: t.name, entitled, taken, pending, remaining: entitled == null ? null : Math.max(entitled - taken, 0) };
        });
        const total = (l) => {
            const days = luxon_1.DateTime.fromISO(l.end_date).diff(luxon_1.DateTime.fromISO(l.start_date), 'days').days + 1;
            return Number(l.is_half_day) ? Math.min(days, 1) * 0.5 : days;
        };
        return {
            year: y,
            balances,
            leaves: leaves.map((l) => ({ ...l, is_half_day: Number(l.is_half_day) === 1, has_attachment: Number(l.has_attachment) === 1, days: total(l) })),
        };
    }
    async profile(user) {
        this.assertPortal(user);
        const s = await this.staffRepo.findOne({
            where: { id: user.sub },
            select: {
                id: true, name: true, empl_no: true, role: true, designation: true, department: true, phone_number: true,
                business_email: true, employment_type: true, photo_url: true, avatar_url: true, station_id: true, is_active: true,
                department_id: true,
            },
        });
        if (!s || Number(s.is_active) !== 1)
            throw new common_1.UnauthorizedException('Account is no longer active');
        const [station, dept] = await Promise.all([
            s.station_id ? this.stationRepo.findOne({ where: { id: s.station_id } }) : Promise.resolve(null),
            s.department_id
                ? this.shiftRepo.query('SELECT name FROM departments WHERE id = ? LIMIT 1', [s.department_id]).then((r) => r[0]?.name ?? null).catch(() => null)
                : Promise.resolve(null),
        ]);
        const deptText = s.department && !/^\d{4}-\d{2}-\d{2}/.test(s.department) ? s.department : null;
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
    async checkIn(user, lat, lng, photo) {
        this.assertPortal(user);
        this.checkPhoto(photo);
        const staff = await this.activeStaff(user.sub);
        if (!staff.station_id)
            throw new common_1.BadRequestException('You have no station on your profile. Please ask HR to assign one.');
        const station = await this.stationRepo.findOne({ where: { id: staff.station_id } });
        if (!station)
            throw new common_1.NotFoundException('Your station was not found. Please ask HR.');
        const now = nowWall();
        const open = await this.openShift(staff.id, now);
        if (open)
            throw new common_1.BadRequestException(`You are already checked in (since ${open.check_in?.slice(11, 16)}).`);
        const today = await this.shiftQuery(staff.id).andWhere('DATE(s.checkInTime) = :d', { d: now.slice(0, 10) }).getRawOne();
        if (today)
            throw new common_1.BadRequestException(`You already checked in today at ${today.check_in?.slice(11, 16)}.`);
        const iso = new Date().toISOString();
        const saved = await this.shiftRepo.save(this.shiftRepo.create({
            date: now,
            time: '',
            userId: staff.id,
            userName: staff.name.trim(),
            station_id: station.id,
            station_name: station.name,
            status: STATUS_CHECKED_IN,
            checkInTime: now,
            latitude: lat ?? null,
            longitude: lng ?? null,
            imageUrl: null,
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
        }));
        this.attachPhotoLater(photo, staff.id, saved.id, 'in');
        return { id: saved.id, check_in: now, station_name: station.name };
    }
    async checkOut(user, lat, lng, photo) {
        this.assertPortal(user);
        this.checkPhoto(photo);
        const staff = await this.activeStaff(user.sub);
        const now = nowWall();
        const open = await this.openShift(staff.id, now);
        if (!open)
            throw new common_1.BadRequestException('You are not checked in. If you forgot to check out yesterday, please ask HR.');
        if (!(await this.hasCheckoutPhotoColumn())) {
            this.log.error('shifts.checkoutImageUrl is missing: run backend/database/add-checkout-image.sql');
            throw new common_1.BadRequestException('Check-out photos are not set up yet. Please tell HR / IT.');
        }
        await this.shiftRepo.update(open.id, {
            checkoutTime: now,
            checkoutLatitude: lat,
            checkoutLongitude: lng,
            status: STATUS_CHECKED_OUT,
            updatedAt: new Date().toISOString(),
        });
        this.attachPhotoLater(photo, staff.id, open.id, 'out');
        return { id: open.id, check_in: open.check_in, check_out: now };
    }
};
exports.PortalService = PortalService;
exports.PortalService = PortalService = PortalService_1 = __decorate([
    (0, common_1.Injectable)(),
    __param(0, (0, typeorm_1.InjectRepository)(staff_entity_1.Staff)),
    __param(1, (0, typeorm_1.InjectRepository)(station_entity_1.Station)),
    __param(2, (0, typeorm_1.InjectRepository)(shift_entity_1.Shift)),
    __metadata("design:paramtypes", [typeorm_2.Repository,
        typeorm_2.Repository,
        typeorm_2.Repository,
        jwt_service_1.JwtService,
        login_lockout_service_1.LoginLockoutService,
        cloudinary_service_1.CloudinaryService,
        staff_leaves_service_1.StaffLeavesService,
        staff_notices_service_1.StaffNoticesService])
], PortalService);
//# sourceMappingURL=portal.service.js.map