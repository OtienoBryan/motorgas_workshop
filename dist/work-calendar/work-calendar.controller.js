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
exports.WorkCalendarController = void 0;
const common_1 = require("@nestjs/common");
const jwt_auth_guard_1 = require("../auth/jwt-auth.guard");
const hr_access_1 = require("../auth/hr-access");
const admin_roles_1 = require("../auth/admin-roles");
const work_calendar_service_1 = require("./work-calendar.service");
const work_calendar_dto_1 = require("./work-calendar.dto");
const roles_decorator_1 = require("../auth/roles.decorator");
let WorkCalendarController = class WorkCalendarController {
    service;
    constructor(service) {
        this.service = service;
    }
    permissions(req) {
        return { canEdit: (0, hr_access_1.isHrAdmin)(req.user) };
    }
    holidays(from, to) {
        const ok = (v) => (v && /^\d{4}-\d{2}-\d{2}$/.test(v) ? v : undefined);
        return this.service.findHolidays(ok(from), ok(to));
    }
    addHoliday(dto, req) {
        return this.service.addHoliday(dto.date, dto.name, req.user);
    }
    addKenyan(year, req) {
        return this.service.addKenyanHolidays(year, req.user);
    }
    async removeHoliday(id, req) {
        await this.service.removeHoliday(id, req.user);
        return { message: 'Holiday removed' };
    }
    restDays() {
        return this.service.getRestDays();
    }
    setDefault(dto, req) {
        return this.service.setDefaultRestDays(dto.days, dto.half_days ?? [], req.user);
    }
    setStaff(staffId, dto, req) {
        return this.service.setStaffRestDays(staffId, dto.days ?? null, dto.half_days ?? [], req.user);
    }
};
exports.WorkCalendarController = WorkCalendarController;
__decorate([
    (0, common_1.Get)('permissions'),
    __param(0, (0, common_1.Request)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", Object)
], WorkCalendarController.prototype, "permissions", null);
__decorate([
    (0, common_1.Get)('holidays'),
    __param(0, (0, common_1.Query)('from')),
    __param(1, (0, common_1.Query)('to')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, String]),
    __metadata("design:returntype", void 0)
], WorkCalendarController.prototype, "holidays", null);
__decorate([
    (0, common_1.Post)('holidays'),
    __param(0, (0, common_1.Body)()),
    __param(1, (0, common_1.Request)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [work_calendar_dto_1.CreateHolidayDto, Object]),
    __metadata("design:returntype", void 0)
], WorkCalendarController.prototype, "addHoliday", null);
__decorate([
    (0, common_1.Post)('holidays/kenya/:year'),
    __param(0, (0, common_1.Param)('year', common_1.ParseIntPipe)),
    __param(1, (0, common_1.Request)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Number, Object]),
    __metadata("design:returntype", void 0)
], WorkCalendarController.prototype, "addKenyan", null);
__decorate([
    (0, roles_decorator_1.Roles)(...admin_roles_1.ADMIN_ROLES, ...hr_access_1.HR_ROLES),
    (0, common_1.Delete)('holidays/:id'),
    __param(0, (0, common_1.Param)('id', common_1.ParseIntPipe)),
    __param(1, (0, common_1.Request)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Number, Object]),
    __metadata("design:returntype", Promise)
], WorkCalendarController.prototype, "removeHoliday", null);
__decorate([
    (0, common_1.Get)('rest-days'),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", []),
    __metadata("design:returntype", void 0)
], WorkCalendarController.prototype, "restDays", null);
__decorate([
    (0, common_1.Put)('rest-days/default'),
    __param(0, (0, common_1.Body)()),
    __param(1, (0, common_1.Request)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [work_calendar_dto_1.RestDaysDto, Object]),
    __metadata("design:returntype", void 0)
], WorkCalendarController.prototype, "setDefault", null);
__decorate([
    (0, common_1.Put)('rest-days/staff/:staffId'),
    __param(0, (0, common_1.Param)('staffId', common_1.ParseIntPipe)),
    __param(1, (0, common_1.Body)()),
    __param(2, (0, common_1.Request)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Number, work_calendar_dto_1.StaffRestDaysDto, Object]),
    __metadata("design:returntype", void 0)
], WorkCalendarController.prototype, "setStaff", null);
exports.WorkCalendarController = WorkCalendarController = __decorate([
    (0, common_1.Controller)('work-calendar'),
    (0, common_1.UseGuards)(jwt_auth_guard_1.JwtAuthGuard),
    __metadata("design:paramtypes", [work_calendar_service_1.WorkCalendarService])
], WorkCalendarController);
//# sourceMappingURL=work-calendar.controller.js.map