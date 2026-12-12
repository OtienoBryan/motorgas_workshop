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
exports.StaffLeavesController = void 0;
const common_1 = require("@nestjs/common");
const staff_leaves_service_1 = require("./staff-leaves.service");
const jwt_auth_guard_1 = require("../auth/jwt-auth.guard");
const staff_leave_dto_1 = require("./dto/staff-leave.dto");
let StaffLeavesController = class StaffLeavesController {
    staffLeavesService;
    constructor(staffLeavesService) {
        this.staffLeavesService = staffLeavesService;
    }
    async findAll(staffId, startDate, endDate, status) {
        return this.staffLeavesService.findAll({
            staffId: staffId ? parseInt(staffId, 10) : undefined,
            startDate,
            endDate,
            status: status && ['pending', 'approved', 'rejected', 'cancelled'].includes(status) ? status : undefined,
        });
    }
    findTypes(all) {
        return this.staffLeavesService.findTypes(all === '1' || all === 'true');
    }
    createType(dto, req) {
        return this.staffLeavesService.createType(dto, req.user);
    }
    updateType(id, dto, req) {
        return this.staffLeavesService.updateType(id, dto, req.user);
    }
    permissions(req) {
        const slots = this.staffLeavesService.approverSlots(req.user);
        return {
            canApprove: slots.exec || slots.mgmt,
            canManageTypes: this.staffLeavesService.canManageTypes(req.user),
            ...slots,
            userId: Number(req.user?.sub),
        };
    }
    attachment(id, req) {
        return this.staffLeavesService.attachmentLink(id, req.user);
    }
    create(dto) {
        return this.staffLeavesService.create(dto);
    }
    updateStatus(id, dto, req) {
        return this.staffLeavesService.updateStatus(id, dto.status, req.user);
    }
};
exports.StaffLeavesController = StaffLeavesController;
__decorate([
    (0, common_1.Get)(),
    __param(0, (0, common_1.Query)('staffId')),
    __param(1, (0, common_1.Query)('startDate')),
    __param(2, (0, common_1.Query)('endDate')),
    __param(3, (0, common_1.Query)('status')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, String, String, String]),
    __metadata("design:returntype", Promise)
], StaffLeavesController.prototype, "findAll", null);
__decorate([
    (0, common_1.Get)('types'),
    __param(0, (0, common_1.Query)('all')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String]),
    __metadata("design:returntype", Promise)
], StaffLeavesController.prototype, "findTypes", null);
__decorate([
    (0, common_1.Post)('types'),
    __param(0, (0, common_1.Body)()),
    __param(1, (0, common_1.Request)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [staff_leave_dto_1.CreateLeaveTypeDto, Object]),
    __metadata("design:returntype", Promise)
], StaffLeavesController.prototype, "createType", null);
__decorate([
    (0, common_1.Put)('types/:id'),
    __param(0, (0, common_1.Param)('id', common_1.ParseIntPipe)),
    __param(1, (0, common_1.Body)()),
    __param(2, (0, common_1.Request)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Number, staff_leave_dto_1.UpdateLeaveTypeDto, Object]),
    __metadata("design:returntype", Promise)
], StaffLeavesController.prototype, "updateType", null);
__decorate([
    (0, common_1.Get)('permissions'),
    __param(0, (0, common_1.Request)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", Object)
], StaffLeavesController.prototype, "permissions", null);
__decorate([
    (0, common_1.Get)(':id/attachment'),
    __param(0, (0, common_1.Param)('id', common_1.ParseIntPipe)),
    __param(1, (0, common_1.Request)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Number, Object]),
    __metadata("design:returntype", void 0)
], StaffLeavesController.prototype, "attachment", null);
__decorate([
    (0, common_1.Post)(),
    __param(0, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [staff_leave_dto_1.CreateStaffLeaveDto]),
    __metadata("design:returntype", Promise)
], StaffLeavesController.prototype, "create", null);
__decorate([
    (0, common_1.Patch)(':id/status'),
    __param(0, (0, common_1.Param)('id', common_1.ParseIntPipe)),
    __param(1, (0, common_1.Body)()),
    __param(2, (0, common_1.Request)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Number, staff_leave_dto_1.UpdateStaffLeaveStatusDto, Object]),
    __metadata("design:returntype", Promise)
], StaffLeavesController.prototype, "updateStatus", null);
exports.StaffLeavesController = StaffLeavesController = __decorate([
    (0, common_1.Controller)('staff-leaves'),
    (0, common_1.UseGuards)(jwt_auth_guard_1.JwtAuthGuard),
    __metadata("design:paramtypes", [staff_leaves_service_1.StaffLeavesService])
], StaffLeavesController);
//# sourceMappingURL=staff-leaves.controller.js.map