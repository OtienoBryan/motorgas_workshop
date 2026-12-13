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
exports.PortalPunchDto = exports.PortalLeaveRequestDto = exports.PortalChangePasswordDto = exports.PortalLoginDto = void 0;
const class_transformer_1 = require("class-transformer");
const class_validator_1 = require("class-validator");
const staff_dto_1 = require("../staff/dto/staff.dto");
class PortalLoginDto {
    email;
    password;
}
exports.PortalLoginDto = PortalLoginDto;
__decorate([
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.IsNotEmpty)({ message: 'Email address is required' }),
    (0, class_validator_1.MaxLength)(255),
    (0, class_validator_1.IsEmail)({}, { message: 'Enter a valid email address' }),
    __metadata("design:type", String)
], PortalLoginDto.prototype, "email", void 0);
__decorate([
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.IsNotEmpty)({ message: 'Password is required' }),
    (0, class_validator_1.MaxLength)(128),
    __metadata("design:type", String)
], PortalLoginDto.prototype, "password", void 0);
class PortalChangePasswordDto {
    current_password;
    new_password;
}
exports.PortalChangePasswordDto = PortalChangePasswordDto;
__decorate([
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.IsNotEmpty)({ message: 'Enter your current password' }),
    (0, class_validator_1.MaxLength)(128),
    __metadata("design:type", String)
], PortalChangePasswordDto.prototype, "current_password", void 0);
__decorate([
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.Matches)(staff_dto_1.PASSWORD_POLICY, { message: 'New password must be at least 8 characters with upper-case, lower-case and a number' }),
    __metadata("design:type", String)
], PortalChangePasswordDto.prototype, "new_password", void 0);
class PortalLeaveRequestDto {
    leave_type_id;
    start_date;
    end_date;
    reason;
}
exports.PortalLeaveRequestDto = PortalLeaveRequestDto;
__decorate([
    (0, class_transformer_1.Type)(() => Number),
    (0, class_validator_1.IsInt)({ message: 'Choose a leave type' }),
    (0, class_validator_1.Min)(1, { message: 'Choose a leave type' }),
    __metadata("design:type", Number)
], PortalLeaveRequestDto.prototype, "leave_type_id", void 0);
__decorate([
    (0, class_validator_1.Matches)(/^\d{4}-\d{2}-\d{2}$/, { message: 'Choose a start date' }),
    __metadata("design:type", String)
], PortalLeaveRequestDto.prototype, "start_date", void 0);
__decorate([
    (0, class_validator_1.Matches)(/^\d{4}-\d{2}-\d{2}$/, { message: 'Choose an end date' }),
    __metadata("design:type", String)
], PortalLeaveRequestDto.prototype, "end_date", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.MaxLength)(500),
    __metadata("design:type", String)
], PortalLeaveRequestDto.prototype, "reason", void 0);
class PortalPunchDto {
    latitude;
    longitude;
}
exports.PortalPunchDto = PortalPunchDto;
__decorate([
    (0, class_transformer_1.Type)(() => Number),
    (0, class_validator_1.IsNotEmpty)({ message: 'Your location is required. Allow location access and try again.' }),
    (0, class_validator_1.IsLatitude)({ message: 'Your location is required. Allow location access and try again.' }),
    __metadata("design:type", Number)
], PortalPunchDto.prototype, "latitude", void 0);
__decorate([
    (0, class_transformer_1.Type)(() => Number),
    (0, class_validator_1.IsNotEmpty)({ message: 'Your location is required. Allow location access and try again.' }),
    (0, class_validator_1.IsLongitude)({ message: 'Your location is required. Allow location access and try again.' }),
    __metadata("design:type", Number)
], PortalPunchDto.prototype, "longitude", void 0);
//# sourceMappingURL=portal.dto.js.map