"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.SalesReportMailerModule = void 0;
const common_1 = require("@nestjs/common");
const typeorm_1 = require("@nestjs/typeorm");
const sale_entity_1 = require("../entities/sale.entity");
const station_entity_1 = require("../entities/station.entity");
const sales_report_mailer_service_1 = require("./sales-report-mailer.service");
const sales_report_mailer_controller_1 = require("./sales-report-mailer.controller");
let SalesReportMailerModule = class SalesReportMailerModule {
};
exports.SalesReportMailerModule = SalesReportMailerModule;
exports.SalesReportMailerModule = SalesReportMailerModule = __decorate([
    (0, common_1.Module)({
        imports: [typeorm_1.TypeOrmModule.forFeature([sale_entity_1.Sale, station_entity_1.Station])],
        controllers: [sales_report_mailer_controller_1.SalesReportMailerController],
        providers: [sales_report_mailer_service_1.SalesReportMailerService],
    })
], SalesReportMailerModule);
//# sourceMappingURL=sales-report-mailer.module.js.map