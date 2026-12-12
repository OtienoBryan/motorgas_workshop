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
exports.RenewContractDto = exports.ProbationActionDto = exports.UpdateContractDto = exports.CreateContractDto = exports.UpdateDocumentDto = exports.UploadDocumentDto = exports.DOC_TYPES = void 0;
const class_transformer_1 = require("class-transformer");
const class_validator_1 = require("class-validator");
const staff_contract_entity_1 = require("../entities/staff-contract.entity");
exports.DOC_TYPES = [
    'national_id', 'kra_pin', 'sha', 'nssf', 'cv', 'certificate', 'contract',
    'offer_letter', 'licence', 'medical', 'other',
];
const DATE = /^\d{4}-\d{2}-\d{2}$/;
const DATE_MSG = 'must be a date (YYYY-MM-DD)';
class UploadDocumentDto {
    staff_id;
    doc_type;
    title;
    expiry_date;
    notes;
}
exports.UploadDocumentDto = UploadDocumentDto;
__decorate([
    (0, class_transformer_1.Type)(() => Number),
    (0, class_validator_1.IsInt)(),
    (0, class_validator_1.Min)(1),
    __metadata("design:type", Number)
], UploadDocumentDto.prototype, "staff_id", void 0);
__decorate([
    (0, class_validator_1.IsIn)(exports.DOC_TYPES),
    __metadata("design:type", String)
], UploadDocumentDto.prototype, "doc_type", void 0);
__decorate([
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.IsNotEmpty)(),
    (0, class_validator_1.MaxLength)(150),
    __metadata("design:type", String)
], UploadDocumentDto.prototype, "title", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.ValidateIf)((_, v) => v !== ''),
    (0, class_validator_1.Matches)(DATE, { message: `expiry_date ${DATE_MSG}` }),
    __metadata("design:type", String)
], UploadDocumentDto.prototype, "expiry_date", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.MaxLength)(500),
    __metadata("design:type", String)
], UploadDocumentDto.prototype, "notes", void 0);
class UpdateDocumentDto {
    doc_type;
    title;
    expiry_date;
    notes;
}
exports.UpdateDocumentDto = UpdateDocumentDto;
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsIn)(exports.DOC_TYPES),
    __metadata("design:type", String)
], UpdateDocumentDto.prototype, "doc_type", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.IsNotEmpty)(),
    (0, class_validator_1.MaxLength)(150),
    __metadata("design:type", String)
], UpdateDocumentDto.prototype, "title", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.ValidateIf)((_, v) => v !== ''),
    (0, class_validator_1.Matches)(DATE, { message: `expiry_date ${DATE_MSG}` }),
    __metadata("design:type", String)
], UpdateDocumentDto.prototype, "expiry_date", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.MaxLength)(500),
    __metadata("design:type", String)
], UpdateDocumentDto.prototype, "notes", void 0);
class CreateContractDto {
    staff_id;
    contract_type;
    start_date;
    end_date;
    probation_months;
    probation_end_date;
    notes;
    document_id;
}
exports.CreateContractDto = CreateContractDto;
__decorate([
    (0, class_validator_1.IsInt)(),
    (0, class_validator_1.Min)(1),
    __metadata("design:type", Number)
], CreateContractDto.prototype, "staff_id", void 0);
__decorate([
    (0, class_validator_1.IsIn)(staff_contract_entity_1.CONTRACT_TYPES),
    __metadata("design:type", String)
], CreateContractDto.prototype, "contract_type", void 0);
__decorate([
    (0, class_validator_1.Matches)(DATE, { message: `start_date ${DATE_MSG}` }),
    __metadata("design:type", String)
], CreateContractDto.prototype, "start_date", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.ValidateIf)((_, v) => v !== null),
    (0, class_validator_1.Matches)(DATE, { message: `end_date ${DATE_MSG}` }),
    __metadata("design:type", Object)
], CreateContractDto.prototype, "end_date", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsInt)(),
    (0, class_validator_1.Min)(0),
    __metadata("design:type", Number)
], CreateContractDto.prototype, "probation_months", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.ValidateIf)((_, v) => v !== null),
    (0, class_validator_1.Matches)(DATE, { message: `probation_end_date ${DATE_MSG}` }),
    __metadata("design:type", Object)
], CreateContractDto.prototype, "probation_end_date", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.MaxLength)(1000),
    __metadata("design:type", String)
], CreateContractDto.prototype, "notes", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.ValidateIf)((_, v) => v !== null),
    (0, class_validator_1.IsInt)(),
    __metadata("design:type", Object)
], CreateContractDto.prototype, "document_id", void 0);
class UpdateContractDto {
    contract_type;
    start_date;
    end_date;
    probation_end_date;
    status;
    notes;
    document_id;
}
exports.UpdateContractDto = UpdateContractDto;
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsIn)(staff_contract_entity_1.CONTRACT_TYPES),
    __metadata("design:type", String)
], UpdateContractDto.prototype, "contract_type", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.Matches)(DATE, { message: `start_date ${DATE_MSG}` }),
    __metadata("design:type", String)
], UpdateContractDto.prototype, "start_date", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.ValidateIf)((_, v) => v !== null),
    (0, class_validator_1.Matches)(DATE, { message: `end_date ${DATE_MSG}` }),
    __metadata("design:type", Object)
], UpdateContractDto.prototype, "end_date", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.ValidateIf)((_, v) => v !== null),
    (0, class_validator_1.Matches)(DATE, { message: `probation_end_date ${DATE_MSG}` }),
    __metadata("design:type", Object)
], UpdateContractDto.prototype, "probation_end_date", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsIn)(staff_contract_entity_1.CONTRACT_STATUSES),
    __metadata("design:type", String)
], UpdateContractDto.prototype, "status", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.MaxLength)(1000),
    __metadata("design:type", String)
], UpdateContractDto.prototype, "notes", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.ValidateIf)((_, v) => v !== null),
    (0, class_validator_1.IsInt)(),
    __metadata("design:type", Object)
], UpdateContractDto.prototype, "document_id", void 0);
class ProbationActionDto {
    action;
    new_end_date;
    note;
}
exports.ProbationActionDto = ProbationActionDto;
__decorate([
    (0, class_validator_1.IsIn)(['confirm', 'extend', 'fail']),
    __metadata("design:type", String)
], ProbationActionDto.prototype, "action", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.Matches)(DATE, { message: `new_end_date ${DATE_MSG}` }),
    __metadata("design:type", String)
], ProbationActionDto.prototype, "new_end_date", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.MaxLength)(500),
    __metadata("design:type", String)
], ProbationActionDto.prototype, "note", void 0);
class RenewContractDto {
    contract_type;
    start_date;
    end_date;
    notes;
}
exports.RenewContractDto = RenewContractDto;
__decorate([
    (0, class_validator_1.IsIn)(staff_contract_entity_1.CONTRACT_TYPES),
    __metadata("design:type", String)
], RenewContractDto.prototype, "contract_type", void 0);
__decorate([
    (0, class_validator_1.Matches)(DATE, { message: `start_date ${DATE_MSG}` }),
    __metadata("design:type", String)
], RenewContractDto.prototype, "start_date", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.ValidateIf)((_, v) => v !== null),
    (0, class_validator_1.Matches)(DATE, { message: `end_date ${DATE_MSG}` }),
    __metadata("design:type", Object)
], RenewContractDto.prototype, "end_date", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.MaxLength)(1000),
    __metadata("design:type", String)
], RenewContractDto.prototype, "notes", void 0);
//# sourceMappingURL=hr-records.dto.js.map