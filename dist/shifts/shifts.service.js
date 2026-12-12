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
exports.ShiftsService = void 0;
const common_1 = require("@nestjs/common");
const typeorm_1 = require("@nestjs/typeorm");
const typeorm_2 = require("typeorm");
const shift_entity_1 = require("../entities/shift.entity");
const staff_entity_1 = require("../entities/staff.entity");
const station_entity_1 = require("../entities/station.entity");
const STATUS_CHECKED_IN = 2;
const STATUS_CHECKED_OUT = 3;
const wallClock = (date, time) => `${date} ${time}:00`;
let ShiftsService = class ShiftsService {
    shiftRepository;
    staffRepository;
    stationRepository;
    constructor(shiftRepository, staffRepository, stationRepository) {
        this.shiftRepository = shiftRepository;
        this.staffRepository = staffRepository;
        this.stationRepository = stationRepository;
    }
    async findAll(query) {
        const where = {};
        if (query.stationId) {
            where.station_id = query.stationId;
        }
        if (query.startDate && query.endDate) {
            where.date = (0, typeorm_2.Between)(new Date(`${query.startDate}T00:00:00`), new Date(`${query.endDate}T23:59:59.999`));
        }
        const shifts = await this.shiftRepository.find({
            where,
            order: { date: 'DESC', id: 'DESC' },
        });
        return this.withCheckoutImages(shifts);
    }
    async withCheckoutImages(shifts) {
        const urls = new Map();
        if (shifts.length) {
            try {
                const rows = await this.shiftRepository.query('SELECT id, checkoutImageUrl AS url FROM shifts WHERE checkoutImageUrl IS NOT NULL AND id IN (?)', [shifts.map((x) => x.id)]);
                for (const r of rows)
                    urls.set(Number(r.id), r.url);
            }
            catch {
            }
        }
        return shifts.map((x) => Object.assign(x, { checkoutImageUrl: urls.get(x.id) ?? null }));
    }
    async manualCheckIn(dto, user) {
        const staff = await this.staffRepository.findOne({ where: { id: dto.staff_id } });
        if (!staff || Number(staff.is_active) !== 1) {
            throw new common_1.BadRequestException('Selected staff member was not found or is inactive');
        }
        const stationId = staff.station_id || dto.station_id;
        if (!stationId) {
            throw new common_1.BadRequestException(`${staff.name.trim()} has no station on their profile — please choose a station`);
        }
        const station = await this.stationRepository.findOne({ where: { id: stationId } });
        if (!station)
            throw new common_1.BadRequestException('Station not found');
        const checkIn = wallClock(dto.date, dto.check_in_time);
        const existing = await this.shiftRepository
            .createQueryBuilder('s')
            .where('s.userId = :id', { id: staff.id })
            .andWhere('DATE(s.checkInTime) = :d', { d: dto.date })
            .getOne();
        if (existing) {
            throw new common_1.BadRequestException(`${staff.name.trim()} already has a check-in on ${dto.date}`);
        }
        const open = await this.shiftRepository
            .createQueryBuilder('s')
            .where('s.userId = :id', { id: staff.id })
            .andWhere('s.checkInTime IS NOT NULL AND s.checkoutTime IS NULL')
            .andWhere('s.checkInTime < :ci', { ci: checkIn })
            .andWhere('s.checkInTime >= DATE_SUB(:ci, INTERVAL 1 DAY)', { ci: checkIn })
            .getOne();
        if (open) {
            throw new common_1.BadRequestException(`${staff.name.trim()} still has an open shift from the previous day — post its check-out first`);
        }
        const now = new Date().toISOString();
        const shift = this.shiftRepository.create({
            date: checkIn,
            time: '',
            userId: staff.id,
            userName: staff.name.trim(),
            station_id: station.id,
            station_name: station.name,
            status: STATUS_CHECKED_IN,
            checkInTime: checkIn,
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
    async manualCheckOut(id, dto) {
        const shift = await this.shiftRepository.findOne({ where: { id } });
        if (!shift)
            throw new common_1.NotFoundException('Attendance record not found');
        if (!shift.checkInTime)
            throw new common_1.BadRequestException('This record has no check-in');
        if (shift.checkoutTime)
            throw new common_1.BadRequestException('This shift is already checked out');
        const checkOut = wallClock(dto.date, dto.check_out_time);
        const checkInMs = new Date(shift.checkInTime).getTime();
        const checkOutMs = new Date(checkOut.replace(' ', 'T')).getTime();
        if (!(checkOutMs > checkInMs)) {
            throw new common_1.BadRequestException('Check-out must be after the check-in time');
        }
        if (checkOutMs - checkInMs > 24 * 3_600_000) {
            throw new common_1.BadRequestException('Check-out must be within 24 hours of check-in');
        }
        await this.shiftRepository.update(id, {
            checkoutTime: checkOut,
            status: STATUS_CHECKED_OUT,
            updatedAt: new Date().toISOString(),
        });
        return this.shiftRepository.findOneOrFail({ where: { id } });
    }
};
exports.ShiftsService = ShiftsService;
exports.ShiftsService = ShiftsService = __decorate([
    (0, common_1.Injectable)(),
    __param(0, (0, typeorm_1.InjectRepository)(shift_entity_1.Shift)),
    __param(1, (0, typeorm_1.InjectRepository)(staff_entity_1.Staff)),
    __param(2, (0, typeorm_1.InjectRepository)(station_entity_1.Station)),
    __metadata("design:paramtypes", [typeorm_2.Repository,
        typeorm_2.Repository,
        typeorm_2.Repository])
], ShiftsService);
//# sourceMappingURL=shifts.service.js.map