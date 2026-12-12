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
exports.StaffContract = exports.CONTRACT_STATUSES = exports.PROBATION_STATUSES = exports.CONTRACT_TYPES = void 0;
const typeorm_1 = require("typeorm");
const staff_entity_1 = require("./staff.entity");
const date_string_transformer_1 = require("./date-string.transformer");
exports.CONTRACT_TYPES = ['permanent', 'fixed_term', 'casual', 'internship'];
exports.PROBATION_STATUSES = ['none', 'in_progress', 'extended', 'confirmed', 'failed'];
exports.CONTRACT_STATUSES = ['active', 'renewed', 'ended', 'terminated'];
let StaffContract = class StaffContract {
    id;
    staff_id;
    staff;
    contract_type;
    start_date;
    end_date;
    probation_end_date;
    probation_status;
    status;
    notes;
    document_id;
    created_by;
    created_at;
    updated_at;
};
exports.StaffContract = StaffContract;
__decorate([
    (0, typeorm_1.PrimaryGeneratedColumn)(),
    __metadata("design:type", Number)
], StaffContract.prototype, "id", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'int' }),
    __metadata("design:type", Number)
], StaffContract.prototype, "staff_id", void 0);
__decorate([
    (0, typeorm_1.ManyToOne)(() => staff_entity_1.Staff, { onDelete: 'CASCADE' }),
    (0, typeorm_1.JoinColumn)({ name: 'staff_id' }),
    __metadata("design:type", staff_entity_1.Staff)
], StaffContract.prototype, "staff", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', length: 30 }),
    __metadata("design:type", String)
], StaffContract.prototype, "contract_type", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'date', transformer: date_string_transformer_1.dateString }),
    __metadata("design:type", String)
], StaffContract.prototype, "start_date", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'date', nullable: true, transformer: date_string_transformer_1.dateString }),
    __metadata("design:type", Object)
], StaffContract.prototype, "end_date", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'date', nullable: true, transformer: date_string_transformer_1.dateString }),
    __metadata("design:type", Object)
], StaffContract.prototype, "probation_end_date", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', length: 20, default: 'none' }),
    __metadata("design:type", String)
], StaffContract.prototype, "probation_status", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', length: 20, default: 'active' }),
    __metadata("design:type", String)
], StaffContract.prototype, "status", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', length: 1000, nullable: true }),
    __metadata("design:type", Object)
], StaffContract.prototype, "notes", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'int', nullable: true }),
    __metadata("design:type", Object)
], StaffContract.prototype, "document_id", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'int', nullable: true }),
    __metadata("design:type", Object)
], StaffContract.prototype, "created_by", void 0);
__decorate([
    (0, typeorm_1.CreateDateColumn)({ type: 'timestamp' }),
    __metadata("design:type", Date)
], StaffContract.prototype, "created_at", void 0);
__decorate([
    (0, typeorm_1.UpdateDateColumn)({ type: 'timestamp' }),
    __metadata("design:type", Date)
], StaffContract.prototype, "updated_at", void 0);
exports.StaffContract = StaffContract = __decorate([
    (0, typeorm_1.Entity)('staff_contracts')
], StaffContract);
//# sourceMappingURL=staff-contract.entity.js.map