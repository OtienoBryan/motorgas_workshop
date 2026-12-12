"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
var __param = (this && this.__param) || function (paramIndex, decorator) {
    return function (target, key) { decorator(target, key, paramIndex); }
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.WorkCalendarService = void 0;
const common_1 = require("@nestjs/common");
const typeorm_1 = require("@nestjs/typeorm");
const typeorm_2 = require("typeorm");
const work_calendar_entity_1 = require("../entities/work-calendar.entity");
const staff_entity_1 = require("../entities/staff.entity");
const hr_access_1 = require("../auth/hr-access");
const DEFAULT_REST_KEY = 'default_rest_days';
const DEFAULT_HALF_KEY = 'default_half_days';
const parseDays = (v) => String(v ?? '')
    .split(',')
    .map((x) => parseInt(x.trim(), 10))
    .filter((n) => Number.isInteger(n) && n >= 0 && n <= 6);
const serializeDays = (days) => Array.from(new Set(days)).sort((a, b) => a - b).join(',');
const pad = (n) => String(n).padStart(2, '0');
const key = (y, m, d) => `${y}-${pad(m)}-${pad(d)}`;
function easterSunday(year) {
    const a = year % 19, b = Math.floor(year / 100), c = year % 100;
    const d = Math.floor(b / 4), e = b % 4, f = Math.floor((b + 8) / 25), g = Math.floor((b - f + 1) / 3);
    const h = (19 * a + b - d - g + 15) % 30, i = Math.floor(c / 4), k = c % 4;
    const l = (32 + 2 * e + 2 * i - h - k) % 7, m = Math.floor((a + 11 * h + 22 * l) / 451);
    const month = Math.floor((h + l - 7 * m + 114) / 31), day = ((h + l - 7 * m + 114) % 31) + 1;
    return { m: month, d: day };
}
function kenyanHolidays(year) {
    const e = easterSunday(year);
    const easter = new Date(year, e.m - 1, e.d);
    const shift = (days) => {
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
let WorkCalendarService = class WorkCalendarService {
    holidayRepo;
    restRepo;
    settingRepo;
    staffRepo;
    constructor(holidayRepo, restRepo, settingRepo, staffRepo) {
        this.holidayRepo = holidayRepo;
        this.restRepo = restRepo;
        this.settingRepo = settingRepo;
        this.staffRepo = staffRepo;
    }
    assertCanEdit(user) {
        if (!(0, hr_access_1.isHrAdmin)(user)) {
            throw new common_1.ForbiddenException('Only HR or an authorised approver can change the work calendar');
        }
    }
    findHolidays(from, to) {
        const where = from && to ? { holiday_date: (0, typeorm_2.Between)(from, to) } : {};
        return this.holidayRepo.find({ where, order: { holiday_date: 'ASC' } });
    }
    async addHoliday(date, name, user) {
        this.assertCanEdit(user);
        if (Number.isNaN(new Date(`${date}T00:00:00`).getTime()))
            throw new common_1.BadRequestException('Invalid date');
        const existing = await this.holidayRepo.findOne({ where: { holiday_date: date } });
        if (existing)
            throw new common_1.BadRequestException(`${date} is already a holiday (${existing.name})`);
        return this.holidayRepo.save(this.holidayRepo.create({ holiday_date: date, name: name.trim() }));
    }
    async removeHoliday(id, user) {
        this.assertCanEdit(user);
        const res = await this.holidayRepo.delete(id);
        if (!res.affected)
            throw new common_1.NotFoundException('Holiday not found');
    }
    async addKenyanHolidays(year, user) {
        this.assertCanEdit(user);
        if (!Number.isInteger(year) || year < 2000 || year > 2100)
            throw new common_1.BadRequestException('Invalid year');
        const list = kenyanHolidays(year);
        const existing = new Set((await this.findHolidays(`${year}-01-01`, `${year}-12-31`)).map((h) => h.holiday_date));
        const toAdd = list.filter((h) => !existing.has(h.date));
        const added = toAdd.length
            ? await this.holidayRepo.save(toAdd.map((h) => this.holidayRepo.create({ holiday_date: h.date, name: h.name })))
            : [];
        return { added, skipped: list.length - toAdd.length };
    }
    validateWeek(days, half) {
        const off = new Set(days);
        if (off.size >= 7)
            throw new common_1.BadRequestException('At least one working day is required');
        if (half.some((d) => off.has(d)))
            throw new common_1.BadRequestException('A day cannot be both a day off and a half day');
    }
    async getSetting(key, fallback) {
        const row = await this.settingRepo.findOne({ where: { setting_key: key } });
        return parseDays(row ? row.setting_value : fallback);
    }
    async getDefaultWeek() {
        const [days, half_days] = await Promise.all([
            this.getSetting(DEFAULT_REST_KEY, '0'),
            this.getSetting(DEFAULT_HALF_KEY, ''),
        ]);
        return { days, half_days };
    }
    async getRestDays() {
        const [def, rows] = await Promise.all([this.getDefaultWeek(), this.restRepo.find()]);
        return {
            default: def.days,
            default_half: def.half_days,
            staff: rows.map((r) => ({ staff_id: r.staff_id, days: parseDays(r.rest_days), half_days: parseDays(r.half_days) })),
        };
    }
    async setDefaultRestDays(days, half = [], user) {
        this.assertCanEdit(user);
        this.validateWeek(days, half);
        await this.settingRepo.save([
            { setting_key: DEFAULT_REST_KEY, setting_value: serializeDays(days) },
            { setting_key: DEFAULT_HALF_KEY, setting_value: serializeDays(half) },
        ]);
        return this.getDefaultWeek();
    }
    async setStaffRestDays(staffId, days, half = [], user) {
        this.assertCanEdit(user);
        const staff = await this.staffRepo.findOne({ where: { id: staffId } });
        if (!staff)
            throw new common_1.NotFoundException('Staff member not found');
        if (days == null) {
            await this.restRepo.delete({ staff_id: staffId });
            return { staff_id: staffId, ...(await this.getDefaultWeek()), usesDefault: true };
        }
        this.validateWeek(days, half);
        await this.restRepo.save({ staff_id: staffId, rest_days: serializeDays(days), half_days: serializeDays(half) });
        return { staff_id: staffId, days: parseDays(serializeDays(days)), half_days: parseDays(serializeDays(half)), usesDefault: false };
    }
};
exports.WorkCalendarService = WorkCalendarService;
exports.WorkCalendarService = WorkCalendarService = __decorate([
    (0, common_1.Injectable)(),
    __param(0, (0, typeorm_1.InjectRepository)(work_calendar_entity_1.PublicHoliday)),
    __param(1, (0, typeorm_1.InjectRepository)(work_calendar_entity_1.StaffRestDay)),
    __param(2, (0, typeorm_1.InjectRepository)(work_calendar_entity_1.HrSetting)),
    __param(3, (0, typeorm_1.InjectRepository)(staff_entity_1.Staff)),
    __metadata("design:paramtypes", [typeorm_2.Repository,
        typeorm_2.Repository,
        typeorm_2.Repository,
        typeorm_2.Repository])
], WorkCalendarService);
//# sourceMappingURL=work-calendar.service.js.map