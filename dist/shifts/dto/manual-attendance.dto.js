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
exports.ManualCheckOutDto = exports.ManualCheckInDto = void 0;
const class_validator_1 = require("class-validator");
const DATE = /^\d{4}-\d{2}-\d{2}$/;
const TIME = /^([01]\d|2[0-3]):[0-5]\d$/;
class ManualCheckInDto {
    staff_id;
    date;
    check_in_time;
    station_id;
}
exports.ManualCheckInDto = ManualCheckInDto;
__decorate([
    (0, class_validator_1.IsInt)(),
    (0, class_validator_1.Min)(1),
    __metadata("design:type", Number)
], ManualCheckInDto.prototype, "staff_id", void 0);
__decorate([
    (0, class_validator_1.Matches)(DATE, { message: 'date must be YYYY-MM-DD' }),
    __metadata("design:type", String)
], ManualCheckInDto.prototype, "date", void 0);
__decorate([
    (0, class_validator_1.Matches)(TIME, { message: 'check_in_time must be HH:mm (24-hour)' }),
    __metadata("design:type", String)
], ManualCheckInDto.prototype, "check_in_time", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsInt)(),
    (0, class_validator_1.Min)(1),
    __metadata("design:type", Number)
], ManualCheckInDto.prototype, "station_id", void 0);
class ManualCheckOutDto {
    date;
    check_out_time;
}
exports.ManualCheckOutDto = ManualCheckOutDto;
__decorate([
    (0, class_validator_1.Matches)(DATE, { message: 'date must be YYYY-MM-DD' }),
    __metadata("design:type", String)
], ManualCheckOutDto.prototype, "date", void 0);
__decorate([
    (0, class_validator_1.Matches)(TIME, { message: 'check_out_time must be HH:mm (24-hour)' }),
    __metadata("design:type", String)
], ManualCheckOutDto.prototype, "check_out_time", void 0);
//# sourceMappingURL=manual-attendance.dto.js.map