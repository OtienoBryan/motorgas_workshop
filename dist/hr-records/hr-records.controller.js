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
exports.StaffContractsController = exports.EmployeeDocumentsController = void 0;
const common_1 = require("@nestjs/common");
const platform_express_1 = require("@nestjs/platform-express");
const jwt_auth_guard_1 = require("../auth/jwt-auth.guard");
const roles_decorator_1 = require("../auth/roles.decorator");
const admin_roles_1 = require("../auth/admin-roles");
const hr_access_1 = require("../auth/hr-access");
const employee_documents_service_1 = require("./employee-documents.service");
const staff_contracts_service_1 = require("./staff-contracts.service");
const hr_records_dto_1 = require("./hr-records.dto");
const optInt = (v) => (v && /^\d+$/.test(v) ? Number(v) : undefined);
const days = (v) => Math.min(Math.max(optInt(v) ?? 30, 1), 365);
let EmployeeDocumentsController = class EmployeeDocumentsController {
    service;
    constructor(service) {
        this.service = service;
    }
    permissions(req) {
        return { canView: (0, hr_access_1.canViewHrRecords)(req.user), canEdit: (0, hr_access_1.isHrAdmin)(req.user) };
    }
    findAll(req, staffId) {
        return this.service.findAll(req.user, optInt(staffId));
    }
    expiring(req, d) {
        return this.service.expiring(req.user, days(d));
    }
    upload(file, dto, req) {
        return this.service.upload(file, dto, req.user);
    }
    update(id, file, dto, req) {
        return this.service.update(id, file, dto, req.user);
    }
    link(id, download, req) {
        return this.service.downloadUrl(id, req.user, download === '1');
    }
    async remove(id, req) {
        await this.service.remove(id, req.user);
        return { message: 'Document deleted' };
    }
};
exports.EmployeeDocumentsController = EmployeeDocumentsController;
__decorate([
    (0, common_1.Get)('permissions'),
    __param(0, (0, common_1.Request)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", void 0)
], EmployeeDocumentsController.prototype, "permissions", null);
__decorate([
    (0, common_1.Get)(),
    __param(0, (0, common_1.Request)()),
    __param(1, (0, common_1.Query)('staffId')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String]),
    __metadata("design:returntype", void 0)
], EmployeeDocumentsController.prototype, "findAll", null);
__decorate([
    (0, common_1.Get)('expiring'),
    __param(0, (0, common_1.Request)()),
    __param(1, (0, common_1.Query)('days')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String]),
    __metadata("design:returntype", void 0)
], EmployeeDocumentsController.prototype, "expiring", null);
__decorate([
    (0, common_1.Post)(),
    (0, common_1.UseInterceptors)((0, platform_express_1.FileInterceptor)('file', { limits: { fileSize: employee_documents_service_1.MAX_DOCUMENT_BYTES, files: 1 } })),
    __param(0, (0, common_1.UploadedFile)()),
    __param(1, (0, common_1.Body)()),
    __param(2, (0, common_1.Request)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, hr_records_dto_1.UploadDocumentDto, Object]),
    __metadata("design:returntype", void 0)
], EmployeeDocumentsController.prototype, "upload", null);
__decorate([
    (0, common_1.Put)(':id'),
    (0, common_1.UseInterceptors)((0, platform_express_1.FileInterceptor)('file', { limits: { fileSize: employee_documents_service_1.MAX_DOCUMENT_BYTES, files: 1 } })),
    __param(0, (0, common_1.Param)('id', common_1.ParseIntPipe)),
    __param(1, (0, common_1.UploadedFile)()),
    __param(2, (0, common_1.Body)()),
    __param(3, (0, common_1.Request)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Number, Object, hr_records_dto_1.UpdateDocumentDto, Object]),
    __metadata("design:returntype", void 0)
], EmployeeDocumentsController.prototype, "update", null);
__decorate([
    (0, common_1.Get)(':id/link'),
    __param(0, (0, common_1.Param)('id', common_1.ParseIntPipe)),
    __param(1, (0, common_1.Query)('download')),
    __param(2, (0, common_1.Request)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Number, Object, Object]),
    __metadata("design:returntype", void 0)
], EmployeeDocumentsController.prototype, "link", null);
__decorate([
    (0, roles_decorator_1.Roles)(...admin_roles_1.ADMIN_ROLES, ...hr_access_1.HR_ROLES),
    (0, common_1.Delete)(':id'),
    __param(0, (0, common_1.Param)('id', common_1.ParseIntPipe)),
    __param(1, (0, common_1.Request)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Number, Object]),
    __metadata("design:returntype", Promise)
], EmployeeDocumentsController.prototype, "remove", null);
exports.EmployeeDocumentsController = EmployeeDocumentsController = __decorate([
    (0, common_1.Controller)('employee-documents'),
    (0, common_1.UseGuards)(jwt_auth_guard_1.JwtAuthGuard),
    __metadata("design:paramtypes", [employee_documents_service_1.EmployeeDocumentsService])
], EmployeeDocumentsController);
let StaffContractsController = class StaffContractsController {
    service;
    constructor(service) {
        this.service = service;
    }
    findAll(req, staffId, history) {
        return this.service.findAll(req.user, { staffId: optInt(staffId), history: history === '1' });
    }
    without(req) {
        return this.service.staffWithoutContract(req.user);
    }
    alerts(req, d) {
        return this.service.alerts(req.user, days(d));
    }
    create(dto, req) {
        return this.service.create(dto, req.user);
    }
    update(id, dto, req) {
        return this.service.update(id, dto, req.user);
    }
    probation(id, dto, req) {
        return this.service.probation(id, dto, req.user);
    }
    renew(id, dto, req) {
        return this.service.renew(id, dto, req.user);
    }
};
exports.StaffContractsController = StaffContractsController;
__decorate([
    (0, common_1.Get)(),
    __param(0, (0, common_1.Request)()),
    __param(1, (0, common_1.Query)('staffId')),
    __param(2, (0, common_1.Query)('history')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String, String]),
    __metadata("design:returntype", void 0)
], StaffContractsController.prototype, "findAll", null);
__decorate([
    (0, common_1.Get)('without-contract'),
    __param(0, (0, common_1.Request)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", void 0)
], StaffContractsController.prototype, "without", null);
__decorate([
    (0, common_1.Get)('alerts'),
    __param(0, (0, common_1.Request)()),
    __param(1, (0, common_1.Query)('days')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String]),
    __metadata("design:returntype", void 0)
], StaffContractsController.prototype, "alerts", null);
__decorate([
    (0, common_1.Post)(),
    __param(0, (0, common_1.Body)()),
    __param(1, (0, common_1.Request)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [hr_records_dto_1.CreateContractDto, Object]),
    __metadata("design:returntype", void 0)
], StaffContractsController.prototype, "create", null);
__decorate([
    (0, common_1.Put)(':id'),
    __param(0, (0, common_1.Param)('id', common_1.ParseIntPipe)),
    __param(1, (0, common_1.Body)()),
    __param(2, (0, common_1.Request)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Number, hr_records_dto_1.UpdateContractDto, Object]),
    __metadata("design:returntype", void 0)
], StaffContractsController.prototype, "update", null);
__decorate([
    (0, common_1.Patch)(':id/probation'),
    __param(0, (0, common_1.Param)('id', common_1.ParseIntPipe)),
    __param(1, (0, common_1.Body)()),
    __param(2, (0, common_1.Request)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Number, hr_records_dto_1.ProbationActionDto, Object]),
    __metadata("design:returntype", void 0)
], StaffContractsController.prototype, "probation", null);
__decorate([
    (0, common_1.Post)(':id/renew'),
    __param(0, (0, common_1.Param)('id', common_1.ParseIntPipe)),
    __param(1, (0, common_1.Body)()),
    __param(2, (0, common_1.Request)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Number, hr_records_dto_1.RenewContractDto, Object]),
    __metadata("design:returntype", void 0)
], StaffContractsController.prototype, "renew", null);
exports.StaffContractsController = StaffContractsController = __decorate([
    (0, common_1.Controller)('staff-contracts'),
    (0, common_1.UseGuards)(jwt_auth_guard_1.JwtAuthGuard),
    __metadata("design:paramtypes", [staff_contracts_service_1.StaffContractsService])
], StaffContractsController);
//# sourceMappingURL=hr-records.controller.js.map