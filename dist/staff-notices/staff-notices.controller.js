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
exports.StaffNoticesController = void 0;
const common_1 = require("@nestjs/common");
const jwt_auth_guard_1 = require("../auth/jwt-auth.guard");
const roles_decorator_1 = require("../auth/roles.decorator");
const admin_roles_1 = require("../auth/admin-roles");
const hr_access_1 = require("../auth/hr-access");
const staff_notices_service_1 = require("./staff-notices.service");
const staff_notices_dto_1 = require("./staff-notices.dto");
let StaffNoticesController = class StaffNoticesController {
    service;
    constructor(service) {
        this.service = service;
    }
    permissions(req) {
        return { canManage: this.service.canManage(req.user) };
    }
    list(req) {
        return this.service.list(req.user);
    }
    create(dto, req) {
        return this.service.create(dto, req.user);
    }
    update(id, dto, req) {
        return this.service.update(id, dto, req.user);
    }
    async remove(id, req) {
        await this.service.remove(id, req.user);
        return { success: true };
    }
};
exports.StaffNoticesController = StaffNoticesController;
__decorate([
    (0, common_1.Get)('permissions'),
    __param(0, (0, common_1.Request)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", void 0)
], StaffNoticesController.prototype, "permissions", null);
__decorate([
    (0, common_1.Get)(),
    __param(0, (0, common_1.Request)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", void 0)
], StaffNoticesController.prototype, "list", null);
__decorate([
    (0, common_1.Post)(),
    __param(0, (0, common_1.Body)()),
    __param(1, (0, common_1.Request)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [staff_notices_dto_1.CreateStaffNoticeDto, Object]),
    __metadata("design:returntype", void 0)
], StaffNoticesController.prototype, "create", null);
__decorate([
    (0, common_1.Put)(':id'),
    __param(0, (0, common_1.Param)('id', common_1.ParseIntPipe)),
    __param(1, (0, common_1.Body)()),
    __param(2, (0, common_1.Request)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Number, staff_notices_dto_1.UpdateStaffNoticeDto, Object]),
    __metadata("design:returntype", void 0)
], StaffNoticesController.prototype, "update", null);
__decorate([
    (0, roles_decorator_1.Roles)(...admin_roles_1.ADMIN_ROLES, ...hr_access_1.HR_ROLES),
    (0, common_1.Delete)(':id'),
    __param(0, (0, common_1.Param)('id', common_1.ParseIntPipe)),
    __param(1, (0, common_1.Request)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Number, Object]),
    __metadata("design:returntype", Promise)
], StaffNoticesController.prototype, "remove", null);
exports.StaffNoticesController = StaffNoticesController = __decorate([
    (0, common_1.Controller)('staff-notices'),
    (0, common_1.UseGuards)(jwt_auth_guard_1.JwtAuthGuard),
    __metadata("design:paramtypes", [staff_notices_service_1.StaffNoticesService])
], StaffNoticesController);
//# sourceMappingURL=staff-notices.controller.js.map