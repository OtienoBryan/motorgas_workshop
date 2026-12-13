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
exports.PortalController = void 0;
const common_1 = require("@nestjs/common");
const platform_express_1 = require("@nestjs/platform-express");
const throttler_1 = require("@nestjs/throttler");
const public_decorator_1 = require("../auth/public.decorator");
const portal_service_1 = require("./portal.service");
const token_denylist_service_1 = require("../auth/token-denylist.service");
const portal_dto_1 = require("./portal.dto");
let PortalController = class PortalController {
    service;
    denylist;
    constructor(service, denylist) {
        this.service = service;
        this.denylist = denylist;
    }
    login(dto) {
        return this.service.login(dto.email, dto.password);
    }
    logout(req) {
        if (req.user?.jti)
            this.denylist.revoke(req.user.jti, req.user.exp);
        return { message: 'Signed out' };
    }
    changePassword(dto, req) {
        return this.service.changePassword(req.user, dto.current_password, dto.new_password);
    }
    me(req) {
        return this.service.me(req.user);
    }
    attendance(req, month) {
        return this.service.attendance(req.user, month);
    }
    leaves(req, year) {
        return this.service.leaves(req.user, year && /^\d{4}$/.test(year) ? Number(year) : undefined);
    }
    requestLeave(file, dto, req) {
        return this.service.requestLeave(req.user, dto, file);
    }
    leaveAttachment(id, req) {
        return this.service.myLeaveAttachment(req.user, id);
    }
    notices(req) {
        return this.service.noticeBoard(req.user);
    }
    readAllNotices(req) {
        return this.service.readAllNotices(req.user);
    }
    profile(req) {
        return this.service.profile(req.user);
    }
    checkIn(photo, dto, req) {
        return this.service.checkIn(req.user, dto.latitude, dto.longitude, photo);
    }
    checkOut(photo, dto, req) {
        return this.service.checkOut(req.user, dto.latitude, dto.longitude, photo);
    }
};
exports.PortalController = PortalController;
__decorate([
    (0, public_decorator_1.Public)(),
    (0, throttler_1.Throttle)({ default: { limit: 5, ttl: 60000 } }),
    (0, common_1.HttpCode)(200),
    (0, common_1.Post)('login'),
    __param(0, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [portal_dto_1.PortalLoginDto]),
    __metadata("design:returntype", void 0)
], PortalController.prototype, "login", null);
__decorate([
    (0, common_1.HttpCode)(200),
    (0, common_1.Post)('logout'),
    __param(0, (0, common_1.Request)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", void 0)
], PortalController.prototype, "logout", null);
__decorate([
    (0, common_1.Post)('password'),
    (0, common_1.HttpCode)(200),
    (0, throttler_1.Throttle)({ default: { limit: 5, ttl: 60_000 } }),
    __param(0, (0, common_1.Body)()),
    __param(1, (0, common_1.Request)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [portal_dto_1.PortalChangePasswordDto, Object]),
    __metadata("design:returntype", void 0)
], PortalController.prototype, "changePassword", null);
__decorate([
    (0, common_1.Get)('me'),
    __param(0, (0, common_1.Request)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", void 0)
], PortalController.prototype, "me", null);
__decorate([
    (0, common_1.Get)('attendance'),
    __param(0, (0, common_1.Request)()),
    __param(1, (0, common_1.Query)('month')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String]),
    __metadata("design:returntype", void 0)
], PortalController.prototype, "attendance", null);
__decorate([
    (0, common_1.Get)('leaves'),
    __param(0, (0, common_1.Request)()),
    __param(1, (0, common_1.Query)('year')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String]),
    __metadata("design:returntype", void 0)
], PortalController.prototype, "leaves", null);
__decorate([
    (0, common_1.Post)('leaves'),
    (0, common_1.UseInterceptors)((0, platform_express_1.FileInterceptor)('attachment', { limits: { fileSize: portal_service_1.MAX_ATTACHMENT_BYTES, files: 1 } })),
    __param(0, (0, common_1.UploadedFile)()),
    __param(1, (0, common_1.Body)()),
    __param(2, (0, common_1.Request)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, portal_dto_1.PortalLeaveRequestDto, Object]),
    __metadata("design:returntype", void 0)
], PortalController.prototype, "requestLeave", null);
__decorate([
    (0, common_1.Get)('leaves/:id/attachment'),
    __param(0, (0, common_1.Param)('id', common_1.ParseIntPipe)),
    __param(1, (0, common_1.Request)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Number, Object]),
    __metadata("design:returntype", void 0)
], PortalController.prototype, "leaveAttachment", null);
__decorate([
    (0, common_1.Get)('notices'),
    __param(0, (0, common_1.Request)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", void 0)
], PortalController.prototype, "notices", null);
__decorate([
    (0, common_1.Post)('notices/read-all'),
    (0, common_1.HttpCode)(200),
    __param(0, (0, common_1.Request)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", void 0)
], PortalController.prototype, "readAllNotices", null);
__decorate([
    (0, common_1.Get)('profile'),
    __param(0, (0, common_1.Request)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", void 0)
], PortalController.prototype, "profile", null);
__decorate([
    (0, common_1.HttpCode)(200),
    (0, common_1.Post)('check-in'),
    (0, common_1.UseInterceptors)((0, platform_express_1.FileInterceptor)('photo', { limits: { fileSize: portal_service_1.MAX_PHOTO_BYTES, files: 1 } })),
    __param(0, (0, common_1.UploadedFile)()),
    __param(1, (0, common_1.Body)()),
    __param(2, (0, common_1.Request)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, portal_dto_1.PortalPunchDto, Object]),
    __metadata("design:returntype", void 0)
], PortalController.prototype, "checkIn", null);
__decorate([
    (0, common_1.HttpCode)(200),
    (0, common_1.Post)('check-out'),
    (0, common_1.UseInterceptors)((0, platform_express_1.FileInterceptor)('photo', { limits: { fileSize: portal_service_1.MAX_PHOTO_BYTES, files: 1 } })),
    __param(0, (0, common_1.UploadedFile)()),
    __param(1, (0, common_1.Body)()),
    __param(2, (0, common_1.Request)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, portal_dto_1.PortalPunchDto, Object]),
    __metadata("design:returntype", void 0)
], PortalController.prototype, "checkOut", null);
exports.PortalController = PortalController = __decorate([
    (0, common_1.Controller)('portal'),
    __metadata("design:paramtypes", [portal_service_1.PortalService,
        token_denylist_service_1.TokenDenylistService])
], PortalController);
//# sourceMappingURL=portal.controller.js.map