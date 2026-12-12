"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.StaffLeavesModule = void 0;
const common_1 = require("@nestjs/common");
const typeorm_1 = require("@nestjs/typeorm");
const staff_leaves_service_1 = require("./staff-leaves.service");
const staff_leaves_controller_1 = require("./staff-leaves.controller");
const staff_leave_entity_1 = require("../entities/staff-leave.entity");
const leave_type_entity_1 = require("../entities/leave-type.entity");
const staff_entity_1 = require("../entities/staff.entity");
const cloudinary_module_1 = require("../cloudinary/cloudinary.module");
let StaffLeavesModule = class StaffLeavesModule {
};
exports.StaffLeavesModule = StaffLeavesModule;
exports.StaffLeavesModule = StaffLeavesModule = __decorate([
    (0, common_1.Module)({
        imports: [typeorm_1.TypeOrmModule.forFeature([staff_leave_entity_1.StaffLeave, leave_type_entity_1.LeaveType, staff_entity_1.Staff]), cloudinary_module_1.CloudinaryModule],
        controllers: [staff_leaves_controller_1.StaffLeavesController],
        providers: [staff_leaves_service_1.StaffLeavesService],
        exports: [staff_leaves_service_1.StaffLeavesService],
    })
], StaffLeavesModule);
//# sourceMappingURL=staff-leaves.module.js.map