"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.PortalModule = void 0;
const common_1 = require("@nestjs/common");
const typeorm_1 = require("@nestjs/typeorm");
const staff_entity_1 = require("../entities/staff.entity");
const station_entity_1 = require("../entities/station.entity");
const shift_entity_1 = require("../entities/shift.entity");
const auth_module_1 = require("../auth/auth.module");
const cloudinary_module_1 = require("../cloudinary/cloudinary.module");
const staff_leaves_module_1 = require("../staff-leaves/staff-leaves.module");
const staff_notices_module_1 = require("../staff-notices/staff-notices.module");
const portal_controller_1 = require("./portal.controller");
const portal_service_1 = require("./portal.service");
let PortalModule = class PortalModule {
};
exports.PortalModule = PortalModule;
exports.PortalModule = PortalModule = __decorate([
    (0, common_1.Module)({
        imports: [typeorm_1.TypeOrmModule.forFeature([staff_entity_1.Staff, station_entity_1.Station, shift_entity_1.Shift]), auth_module_1.AuthModule, cloudinary_module_1.CloudinaryModule, staff_leaves_module_1.StaffLeavesModule, staff_notices_module_1.StaffNoticesModule],
        controllers: [portal_controller_1.PortalController],
        providers: [portal_service_1.PortalService],
    })
], PortalModule);
//# sourceMappingURL=portal.module.js.map