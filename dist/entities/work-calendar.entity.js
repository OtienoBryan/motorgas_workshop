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
exports.HrSetting = exports.StaffRestDay = exports.PublicHoliday = void 0;
const typeorm_1 = require("typeorm");
let PublicHoliday = class PublicHoliday {
    id;
    holiday_date;
    name;
};
exports.PublicHoliday = PublicHoliday;
__decorate([
    (0, typeorm_1.PrimaryGeneratedColumn)(),
    __metadata("design:type", Number)
], PublicHoliday.prototype, "id", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'date', transformer: { to: (v) => v, from: (v) => (v instanceof Date ? toKey(v) : String(v).slice(0, 10)) } }),
    __metadata("design:type", String)
], PublicHoliday.prototype, "holiday_date", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', length: 100 }),
    __metadata("design:type", String)
], PublicHoliday.prototype, "name", void 0);
exports.PublicHoliday = PublicHoliday = __decorate([
    (0, typeorm_1.Entity)('public_holidays')
], PublicHoliday);
let StaffRestDay = class StaffRestDay {
    staff_id;
    rest_days;
    half_days;
};
exports.StaffRestDay = StaffRestDay;
__decorate([
    (0, typeorm_1.PrimaryColumn)({ type: 'int' }),
    __metadata("design:type", Number)
], StaffRestDay.prototype, "staff_id", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', length: 20, default: '' }),
    __metadata("design:type", String)
], StaffRestDay.prototype, "rest_days", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', length: 20, default: '' }),
    __metadata("design:type", String)
], StaffRestDay.prototype, "half_days", void 0);
exports.StaffRestDay = StaffRestDay = __decorate([
    (0, typeorm_1.Entity)('staff_rest_days')
], StaffRestDay);
let HrSetting = class HrSetting {
    setting_key;
    setting_value;
};
exports.HrSetting = HrSetting;
__decorate([
    (0, typeorm_1.PrimaryColumn)({ type: 'varchar', length: 100 }),
    __metadata("design:type", String)
], HrSetting.prototype, "setting_key", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', length: 500, default: '' }),
    __metadata("design:type", String)
], HrSetting.prototype, "setting_value", void 0);
exports.HrSetting = HrSetting = __decorate([
    (0, typeorm_1.Entity)('hr_settings')
], HrSetting);
function toKey(d) {
    const p = (n) => String(n).padStart(2, '0');
    return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}
//# sourceMappingURL=work-calendar.entity.js.map