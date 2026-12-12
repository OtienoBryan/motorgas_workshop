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
Object.defineProperty(exports, "__esModule", { value: true });
exports.SalesReportMailerController = void 0;
const common_1 = require("@nestjs/common");
const roles_decorator_1 = require("../auth/roles.decorator");
const admin_roles_1 = require("../auth/admin-roles");
const sales_report_mailer_service_1 = require("./sales-report-mailer.service");
let SalesReportMailerController = class SalesReportMailerController {
    mailer;
    constructor(mailer) {
        this.mailer = mailer;
    }
    async sendNow() {
        const result = await this.mailer.sendSummaryEmail();
        return { message: 'Sales summary email sent', ...result };
    }
};
exports.SalesReportMailerController = SalesReportMailerController;
__decorate([
    (0, roles_decorator_1.Roles)(...admin_roles_1.ADMIN_ROLES),
    (0, common_1.Post)('email'),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", []),
    __metadata("design:returntype", Promise)
], SalesReportMailerController.prototype, "sendNow", null);
exports.SalesReportMailerController = SalesReportMailerController = __decorate([
    (0, common_1.Controller)('sales/report/summary'),
    __metadata("design:paramtypes", [sales_report_mailer_service_1.SalesReportMailerService])
], SalesReportMailerController);
//# sourceMappingURL=sales-report-mailer.controller.js.map