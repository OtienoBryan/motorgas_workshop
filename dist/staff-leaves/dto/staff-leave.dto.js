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
exports.UpdateStaffLeaveStatusDto = exports.UpdateLeaveTypeDto = exports.CreateLeaveTypeDto = exports.CreateStaffLeaveDto = void 0;
const class_validator_1 = require("class-validator");
const DATE = /^\d{4}-\d{2}-\d{2}$/;
class CreateStaffLeaveDto {
    staff_id;
    leave_type_id;
    start_date;
    end_date;
    reason;
}
exports.CreateStaffLeaveDto = CreateStaffLeaveDto;
__decorate([
    (0, class_validator_1.IsInt)(),
    (0, class_validator_1.Min)(1),
    __metadata("design:type", Number)
], CreateStaffLeaveDto.prototype, "staff_id", void 0);
__decorate([
    (0, class_validator_1.IsInt)(),
    (0, class_validator_1.Min)(1),
    __metadata("design:type", Number)
], CreateStaffLeaveDto.prototype, "leave_type_id", void 0);
__decorate([
    (0, class_validator_1.Matches)(DATE, { message: 'start_date must be YYYY-MM-DD' }),
    __metadata("design:type", String)
], CreateStaffLeaveDto.prototype, "start_date", void 0);
__decorate([
    (0, class_validator_1.Matches)(DATE, { message: 'end_date must be YYYY-MM-DD' }),
    __metadata("design:type", String)
], CreateStaffLeaveDto.prototype, "end_date", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.MaxLength)(2000),
    __metadata("design:type", String)
], CreateStaffLeaveDto.prototype, "reason", void 0);
class CreateLeaveTypeDto {
    name;
    description;
    default_days;
}
exports.CreateLeaveTypeDto = CreateLeaveTypeDto;
__decorate([
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.IsNotEmpty)(),
    (0, class_validator_1.MaxLength)(100),
    __metadata("design:type", String)
], CreateLeaveTypeDto.prototype, "name", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.MaxLength)(1000),
    __metadata("design:type", String)
], CreateLeaveTypeDto.prototype, "description", void 0);
__decorate([
    (0, class_validator_1.IsInt)(),
    (0, class_validator_1.Min)(0),
    (0, class_validator_1.Max)(366),
    __metadata("design:type", Number)
], CreateLeaveTypeDto.prototype, "default_days", void 0);
class UpdateLeaveTypeDto {
    name;
    description;
    default_days;
    is_active;
}
exports.UpdateLeaveTypeDto = UpdateLeaveTypeDto;
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.IsNotEmpty)(),
    (0, class_validator_1.MaxLength)(100),
    __metadata("design:type", String)
], UpdateLeaveTypeDto.prototype, "name", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.MaxLength)(1000),
    __metadata("design:type", String)
], UpdateLeaveTypeDto.prototype, "description", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsInt)(),
    (0, class_validator_1.Min)(0),
    (0, class_validator_1.Max)(366),
    __metadata("design:type", Number)
], UpdateLeaveTypeDto.prototype, "default_days", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsBoolean)(),
    __metadata("design:type", Boolean)
], UpdateLeaveTypeDto.prototype, "is_active", void 0);
class UpdateStaffLeaveStatusDto {
    status;
}
exports.UpdateStaffLeaveStatusDto = UpdateStaffLeaveStatusDto;
__decorate([
    (0, class_validator_1.IsIn)(['approved', 'rejected']),
    __metadata("design:type", String)
], UpdateStaffLeaveStatusDto.prototype, "status", void 0);
//# sourceMappingURL=staff-leave.dto.js.map