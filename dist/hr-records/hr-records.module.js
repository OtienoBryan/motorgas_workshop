"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.HrRecordsModule = void 0;
const common_1 = require("@nestjs/common");
const typeorm_1 = require("@nestjs/typeorm");
const employee_document_entity_1 = require("../entities/employee-document.entity");
const staff_contract_entity_1 = require("../entities/staff-contract.entity");
const staff_entity_1 = require("../entities/staff.entity");
const cloudinary_module_1 = require("../cloudinary/cloudinary.module");
const hr_records_controller_1 = require("./hr-records.controller");
const employee_documents_service_1 = require("./employee-documents.service");
const staff_contracts_service_1 = require("./staff-contracts.service");
let HrRecordsModule = class HrRecordsModule {
};
exports.HrRecordsModule = HrRecordsModule;
exports.HrRecordsModule = HrRecordsModule = __decorate([
    (0, common_1.Module)({
        imports: [typeorm_1.TypeOrmModule.forFeature([employee_document_entity_1.EmployeeDocument, staff_contract_entity_1.StaffContract, staff_entity_1.Staff]), cloudinary_module_1.CloudinaryModule],
        controllers: [hr_records_controller_1.EmployeeDocumentsController, hr_records_controller_1.StaffContractsController],
        providers: [employee_documents_service_1.EmployeeDocumentsService, staff_contracts_service_1.StaffContractsService],
    })
], HrRecordsModule);
//# sourceMappingURL=hr-records.module.js.map