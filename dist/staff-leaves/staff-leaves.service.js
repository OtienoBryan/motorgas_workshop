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
var __param = (this && this.__param) || function (paramIndex, decorator) {
    return function (target, key) { decorator(target, key, paramIndex); }
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.StaffLeavesService = exports.PRIVATE_ATTACHMENT_PREFIX = void 0;
const common_1 = require("@nestjs/common");
const typeorm_1 = require("@nestjs/typeorm");
const typeorm_2 = require("typeorm");
const staff_leave_entity_1 = require("../entities/staff-leave.entity");
const leave_type_entity_1 = require("../entities/leave-type.entity");
const staff_entity_1 = require("../entities/staff.entity");
const hr_access_1 = require("../auth/hr-access");
const cloudinary_service_1 = require("../cloudinary/cloudinary.service");
exports.PRIVATE_ATTACHMENT_PREFIX = 'cloudinary-private:';
let StaffLeavesService = class StaffLeavesService {
    staffLeaveRepository;
    leaveTypeRepository;
    staffRepository;
    cloudinary;
    constructor(staffLeaveRepository, leaveTypeRepository, staffRepository, cloudinary) {
        this.staffLeaveRepository = staffLeaveRepository;
        this.leaveTypeRepository = leaveTypeRepository;
        this.staffRepository = staffRepository;
        this.cloudinary = cloudinary;
    }
    attachmentUrl(value) {
        return value.startsWith(exports.PRIVATE_ATTACHMENT_PREFIX)
            ? this.cloudinary.privateDownloadUrl(value.slice(exports.PRIVATE_ATTACHMENT_PREFIX.length))
            : value;
    }
    async attachmentLink(id, user) {
        if (!this.canManageTypes(user))
            throw new common_1.ForbiddenException('Only HR or a leave approver can open leave attachments');
        const leave = await this.staffLeaveRepository.findOne({ where: { id }, select: { id: true, attachment_url: true } });
        if (!leave)
            throw new common_1.NotFoundException('Leave not found');
        if (!leave.attachment_url)
            throw new common_1.NotFoundException('This leave has no attachment');
        return { url: this.attachmentUrl(leave.attachment_url) };
    }
    approverSlots(user) {
        return { exec: (0, hr_access_1.isLeaveExecutive)(user), mgmt: (0, hr_access_1.isMgmtApprover)(user) };
    }
    canApprove(user) {
        const s = this.approverSlots(user);
        return s.exec || s.mgmt;
    }
    canManageTypes(user) {
        return this.canApprove(user) || (0, hr_access_1.isHrAdmin)(user);
    }
    async findAll(query) {
        const where = {};
        if (query.staffId) {
            where.staff_id = query.staffId;
        }
        if (query.status) {
            where.status = query.status;
        }
        if (query.startDate) {
            where.end_date = (0, typeorm_2.MoreThanOrEqual)(new Date(`${query.startDate}T00:00:00`));
        }
        if (query.endDate) {
            where.start_date = (0, typeorm_2.LessThanOrEqual)(new Date(`${query.endDate}T23:59:59.999`));
        }
        return this.staffLeaveRepository.find({
            where,
            order: { start_date: 'DESC' },
        });
    }
    findTypes(includeInactive = false) {
        return this.leaveTypeRepository.find({
            where: includeInactive ? {} : { is_active: 1 },
            order: { name: 'ASC' },
        });
    }
    assertCanManage(user) {
        if (!this.canManageTypes(user)) {
            throw new common_1.ForbiddenException('Only HR or a leave approver can change leave types');
        }
    }
    async assertUniqueName(name, exceptId) {
        const clash = await this.leaveTypeRepository
            .createQueryBuilder('t')
            .where('LOWER(TRIM(t.name)) = :n', { n: name.trim().toLowerCase() })
            .andWhere('t.is_active = 1')
            .andWhere(exceptId ? 't.id <> :id' : '1=1', { id: exceptId })
            .getOne();
        if (clash)
            throw new common_1.BadRequestException(`An active leave type called "${clash.name}" already exists`);
    }
    async createType(dto, user) {
        this.assertCanManage(user);
        await this.assertUniqueName(dto.name);
        const type = this.leaveTypeRepository.create({
            name: dto.name.trim(),
            description: dto.description?.trim() || null,
            default_days: dto.default_days,
            is_active: 1,
        });
        return this.leaveTypeRepository.save(type);
    }
    async updateType(id, dto, user) {
        this.assertCanManage(user);
        const type = await this.leaveTypeRepository.findOne({ where: { id } });
        if (!type)
            throw new common_1.NotFoundException('Leave type not found');
        const willBeActive = dto.is_active ?? Number(type.is_active) === 1;
        const newName = dto.name !== undefined ? dto.name.trim() : type.name;
        if (willBeActive && (dto.name !== undefined || dto.is_active === true)) {
            await this.assertUniqueName(newName, id);
        }
        type.name = newName;
        if (dto.description !== undefined)
            type.description = dto.description.trim() || null;
        if (dto.default_days !== undefined)
            type.default_days = dto.default_days;
        if (dto.is_active !== undefined)
            type.is_active = dto.is_active ? 1 : 0;
        return this.leaveTypeRepository.save(type);
    }
    async create(dto) {
        if (dto.end_date < dto.start_date) {
            throw new common_1.BadRequestException('End date cannot be before start date');
        }
        const staff = await this.staffRepository.findOne({ where: { id: dto.staff_id } });
        if (!staff || Number(staff.is_active) !== 1) {
            throw new common_1.BadRequestException('Selected staff member was not found or is inactive');
        }
        const type = await this.leaveTypeRepository.findOne({ where: { id: dto.leave_type_id, is_active: 1 } });
        if (!type) {
            throw new common_1.BadRequestException('Selected leave type was not found');
        }
        const overlap = await this.staffLeaveRepository.findOne({
            where: {
                staff_id: dto.staff_id,
                status: (0, typeorm_2.In)(['pending', 'approved']),
                start_date: (0, typeorm_2.LessThanOrEqual)(dto.end_date),
                end_date: (0, typeorm_2.MoreThanOrEqual)(dto.start_date),
            },
        });
        if (overlap) {
            throw new common_1.BadRequestException(`${staff.name.trim()} already has a ${overlap.status} leave that overlaps these dates`);
        }
        const leave = this.staffLeaveRepository.create({
            staff_id: dto.staff_id,
            leave_type_id: dto.leave_type_id,
            start_date: dto.start_date,
            end_date: dto.end_date,
            reason: dto.reason?.trim() || null,
            status: 'pending',
            is_half_day: 0,
            approved_by: null,
            hr_approved_by: null,
            hr_approved_at: null,
            mgmt_approved_by: null,
            mgmt_approved_at: null,
            applied_at: new Date(),
            updated_at: new Date(),
        });
        return this.staffLeaveRepository.save(leave);
    }
    async updateStatus(id, status, user) {
        const slots = this.approverSlots(user);
        if (!slots.exec && !slots.mgmt) {
            throw new common_1.ForbiddenException('Only an executive or management (staff #30) can approve or reject leave');
        }
        const me = Number(user.sub);
        const leave = await this.staffLeaveRepository.findOne({ where: { id } });
        if (!leave)
            throw new common_1.NotFoundException('Leave not found');
        if (leave.status !== 'pending') {
            throw new common_1.BadRequestException(`This leave is already ${leave.status}`);
        }
        const now = new Date();
        if (status === 'rejected') {
            leave.status = 'rejected';
            leave.approved_by = me;
            leave.updated_at = now;
            return this.staffLeaveRepository.save(leave);
        }
        const signedAlready = leave.hr_approved_by === me || leave.mgmt_approved_by === me;
        if (signedAlready) {
            throw new common_1.BadRequestException('You have already approved this leave; it needs the other approver');
        }
        let signed = null;
        if (slots.exec && leave.hr_approved_by == null)
            signed = 'exec';
        else if (slots.mgmt && leave.mgmt_approved_by == null)
            signed = 'mgmt';
        if (!signed) {
            throw new common_1.BadRequestException('Your approval step is already done; waiting for the other approver');
        }
        const completes = signed === 'exec' ? leave.mgmt_approved_by != null : leave.hr_approved_by != null;
        if (completes) {
            const clash = await this.staffLeaveRepository.findOne({
                where: {
                    id: (0, typeorm_2.Not)(id),
                    staff_id: leave.staff_id,
                    status: 'approved',
                    start_date: (0, typeorm_2.LessThanOrEqual)(leave.end_date),
                    end_date: (0, typeorm_2.MoreThanOrEqual)(leave.start_date),
                },
            });
            if (clash)
                throw new common_1.BadRequestException('This staff member already has approved leave on these dates');
        }
        if (signed === 'exec') {
            leave.hr_approved_by = me;
            leave.hr_approved_at = now;
        }
        else {
            leave.mgmt_approved_by = me;
            leave.mgmt_approved_at = now;
        }
        if (completes) {
            leave.status = 'approved';
            leave.approved_by = me;
        }
        leave.updated_at = now;
        return this.staffLeaveRepository.save(leave);
    }
};
exports.StaffLeavesService = StaffLeavesService;
exports.StaffLeavesService = StaffLeavesService = __decorate([
    (0, common_1.Injectable)(),
    __param(0, (0, typeorm_1.InjectRepository)(staff_leave_entity_1.StaffLeave)),
    __param(1, (0, typeorm_1.InjectRepository)(leave_type_entity_1.LeaveType)),
    __param(2, (0, typeorm_1.InjectRepository)(staff_entity_1.Staff)),
    __metadata("design:paramtypes", [typeorm_2.Repository,
        typeorm_2.Repository,
        typeorm_2.Repository,
        cloudinary_service_1.CloudinaryService])
], StaffLeavesService);
//# sourceMappingURL=staff-leaves.service.js.map