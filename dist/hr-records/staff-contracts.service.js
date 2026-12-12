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
exports.StaffContractsService = void 0;
const common_1 = require("@nestjs/common");
const typeorm_1 = require("@nestjs/typeorm");
const typeorm_2 = require("typeorm");
const luxon_1 = require("luxon");
const staff_contract_entity_1 = require("../entities/staff-contract.entity");
const employee_document_entity_1 = require("../entities/employee-document.entity");
const staff_entity_1 = require("../entities/staff.entity");
const hr_access_1 = require("../auth/hr-access");
const employee_documents_service_1 = require("./employee-documents.service");
const OPEN_PROBATION = ['in_progress', 'extended'];
const daysBetween = (from, to) => Math.round(luxon_1.DateTime.fromISO(to).diff(luxon_1.DateTime.fromISO(from), 'days').days);
let StaffContractsService = class StaffContractsService {
    repo;
    docRepo;
    staffRepo;
    dataSource;
    constructor(repo, docRepo, staffRepo, dataSource) {
        this.repo = repo;
        this.docRepo = docRepo;
        this.staffRepo = staffRepo;
        this.dataSource = dataSource;
    }
    assertCanView(user) {
        if (!(0, hr_access_1.canViewHrRecords)(user))
            throw new common_1.ForbiddenException('You do not have access to contracts');
    }
    assertCanEdit(user) {
        if (!(0, hr_access_1.isHrAdmin)(user))
            throw new common_1.ForbiddenException('Only HR or an authorised approver can change contracts');
    }
    async view(rows) {
        const ids = [...new Set(rows.map((r) => r.staff_id))];
        const staff = ids.length
            ? await this.staffRepo.find({ where: { id: (0, typeorm_2.In)(ids) }, select: { id: true, name: true, role: true, is_active: true } })
            : [];
        const byId = new Map(staff.map((s) => [s.id, s]));
        const today = (0, employee_documents_service_1.todayKey)();
        return rows.map(({ staff: _s, ...c }) => {
            const st = byId.get(c.staff_id);
            return {
                ...c,
                staff_name: st?.name?.trim() ?? null,
                staff_role: st?.role ?? null,
                staff_active: Number(st?.is_active) === 1,
                days_to_end: c.end_date ? daysBetween(today, c.end_date) : null,
                days_to_probation_end: c.probation_end_date && OPEN_PROBATION.includes(c.probation_status) ? daysBetween(today, c.probation_end_date) : null,
            };
        });
    }
    checkDates(start, end, probationEnd) {
        if (end && end < start)
            throw new common_1.BadRequestException('The contract end date is before the start date');
        if (probationEnd && probationEnd < start)
            throw new common_1.BadRequestException('Probation cannot end before the contract starts');
        if (probationEnd && end && probationEnd > end)
            throw new common_1.BadRequestException('Probation cannot end after the contract ends');
    }
    async checkDocument(documentId, staffId) {
        if (documentId == null)
            return;
        const doc = await this.docRepo.findOne({ where: { id: documentId }, select: { id: true, staff_id: true } });
        if (!doc)
            throw new common_1.BadRequestException('The linked document does not exist');
        if (doc.staff_id !== staffId)
            throw new common_1.BadRequestException('The linked document belongs to a different staff member');
    }
    async getOr404(id) {
        const c = await this.repo.findOne({ where: { id } });
        if (!c)
            throw new common_1.NotFoundException('Contract not found');
        return c;
    }
    async findAll(user, opts = {}) {
        this.assertCanView(user);
        const where = {};
        if (opts.staffId)
            where.staff_id = opts.staffId;
        if (!opts.history)
            where.status = 'active';
        return this.view(await this.repo.find({ where, order: { start_date: 'DESC', id: 'DESC' } }));
    }
    async staffWithoutContract(user) {
        this.assertCanView(user);
        const rows = await this.staffRepo
            .createQueryBuilder('s')
            .select(['s.id', 's.name', 's.role'])
            .where('s.is_active = 1')
            .andWhere("NOT EXISTS (SELECT 1 FROM staff_contracts c WHERE c.staff_id = s.id AND c.status = 'active')")
            .orderBy('s.name', 'ASC')
            .getMany();
        return rows.map((s) => ({ id: s.id, name: s.name?.trim(), role: s.role }));
    }
    async alerts(user, days = 30) {
        this.assertCanView(user);
        const limit = luxon_1.DateTime.fromISO((0, employee_documents_service_1.todayKey)()).plus({ days }).toISODate();
        const [expiring, probation] = await Promise.all([
            this.repo
                .createQueryBuilder('c')
                .where("c.status = 'active' AND c.end_date IS NOT NULL AND c.end_date <= :limit", { limit })
                .orderBy('c.end_date', 'ASC')
                .getMany(),
            this.repo
                .createQueryBuilder('c')
                .where("c.status = 'active' AND c.probation_status IN (:...open) AND c.probation_end_date <= :limit", {
                open: OPEN_PROBATION,
                limit,
            })
                .orderBy('c.probation_end_date', 'ASC')
                .getMany(),
        ]);
        return { expiring: await this.view(expiring), probation: await this.view(probation) };
    }
    async create(dto, user) {
        this.assertCanEdit(user);
        const staff = await this.staffRepo.findOne({ where: { id: dto.staff_id }, select: { id: true, name: true } });
        if (!staff)
            throw new common_1.NotFoundException('Staff member not found');
        const existing = await this.repo.findOne({ where: { staff_id: dto.staff_id, status: 'active' } });
        if (existing) {
            throw new common_1.BadRequestException(`${staff.name?.trim()} already has an active contract. Renew or end it instead.`);
        }
        const end = dto.contract_type === 'permanent' && dto.end_date === undefined ? null : dto.end_date ?? null;
        const probationEnd = dto.probation_end_date ??
            (dto.probation_months && dto.probation_months > 0
                ? luxon_1.DateTime.fromISO(dto.start_date).plus({ months: dto.probation_months }).minus({ days: 1 }).toISODate()
                : null);
        this.checkDates(dto.start_date, end, probationEnd);
        await this.checkDocument(dto.document_id, dto.staff_id);
        const saved = await this.repo.save(this.repo.create({
            staff_id: dto.staff_id,
            contract_type: dto.contract_type,
            start_date: dto.start_date,
            end_date: end,
            probation_end_date: probationEnd,
            probation_status: probationEnd ? 'in_progress' : 'none',
            status: 'active',
            notes: dto.notes?.trim() || null,
            document_id: dto.document_id ?? null,
            created_by: Number(user.sub) || null,
        }));
        return (await this.view([saved]))[0];
    }
    async update(id, dto, user) {
        this.assertCanEdit(user);
        const c = await this.getOr404(id);
        if (dto.status === 'active' && c.status !== 'active') {
            const other = await this.repo.findOne({ where: { staff_id: c.staff_id, status: 'active' } });
            if (other && other.id !== c.id)
                throw new common_1.BadRequestException('This staff member already has another active contract');
        }
        const next = {
            ...c,
            ...(dto.contract_type !== undefined && { contract_type: dto.contract_type }),
            ...(dto.start_date !== undefined && { start_date: dto.start_date }),
            ...(dto.end_date !== undefined && { end_date: dto.end_date }),
            ...(dto.probation_end_date !== undefined && { probation_end_date: dto.probation_end_date }),
            ...(dto.status !== undefined && { status: dto.status }),
            ...(dto.notes !== undefined && { notes: dto.notes.trim() || null }),
            ...(dto.document_id !== undefined && { document_id: dto.document_id }),
        };
        this.checkDates(next.start_date, next.end_date, next.probation_end_date);
        await this.checkDocument(next.document_id, c.staff_id);
        if (!next.probation_end_date)
            next.probation_status = 'none';
        else if (next.probation_status === 'none')
            next.probation_status = 'in_progress';
        return (await this.view([await this.repo.save(next)]))[0];
    }
    async probation(id, dto, user) {
        this.assertCanEdit(user);
        const c = await this.getOr404(id);
        if (!OPEN_PROBATION.includes(c.probation_status)) {
            throw new common_1.BadRequestException('This contract has no probation in progress');
        }
        const stamp = `[${(0, employee_documents_service_1.todayKey)()}]`;
        let line;
        if (dto.action === 'confirm') {
            c.probation_status = 'confirmed';
            line = `${stamp} Probation confirmed`;
        }
        else if (dto.action === 'fail') {
            c.probation_status = 'failed';
            line = `${stamp} Probation not passed`;
        }
        else {
            if (!dto.new_end_date)
                throw new common_1.BadRequestException('Choose the new probation end date');
            if (c.probation_end_date && dto.new_end_date <= c.probation_end_date) {
                throw new common_1.BadRequestException('The new probation end date must be after the current one');
            }
            this.checkDates(c.start_date, c.end_date, dto.new_end_date);
            line = `${stamp} Probation extended from ${c.probation_end_date} to ${dto.new_end_date}`;
            c.probation_status = 'extended';
            c.probation_end_date = dto.new_end_date;
        }
        if (dto.note?.trim())
            line += `: ${dto.note.trim()}`;
        c.notes = [c.notes, line].filter(Boolean).join('\n').slice(-1000);
        return (await this.view([await this.repo.save(c)]))[0];
    }
    async renew(id, dto, user) {
        this.assertCanEdit(user);
        const old = await this.getOr404(id);
        if (old.status !== 'active')
            throw new common_1.BadRequestException('Only an active contract can be renewed');
        if (dto.start_date <= old.start_date)
            throw new common_1.BadRequestException('The new contract must start after the current one');
        const end = dto.end_date ?? null;
        this.checkDates(dto.start_date, end, null);
        const saved = await this.dataSource.transaction(async (m) => {
            await m.update(staff_contract_entity_1.StaffContract, { id: old.id }, { status: 'renewed' });
            return m.save(m.create(staff_contract_entity_1.StaffContract, {
                staff_id: old.staff_id,
                contract_type: dto.contract_type,
                start_date: dto.start_date,
                end_date: end,
                probation_end_date: null,
                probation_status: 'none',
                status: 'active',
                notes: dto.notes?.trim() || `Renewal of contract #${old.id}`,
                created_by: Number(user.sub) || null,
            }));
        });
        return (await this.view([saved]))[0];
    }
};
exports.StaffContractsService = StaffContractsService;
exports.StaffContractsService = StaffContractsService = __decorate([
    (0, common_1.Injectable)(),
    __param(0, (0, typeorm_1.InjectRepository)(staff_contract_entity_1.StaffContract)),
    __param(1, (0, typeorm_1.InjectRepository)(employee_document_entity_1.EmployeeDocument)),
    __param(2, (0, typeorm_1.InjectRepository)(staff_entity_1.Staff)),
    __metadata("design:paramtypes", [typeorm_2.Repository,
        typeorm_2.Repository,
        typeorm_2.Repository,
        typeorm_2.DataSource])
], StaffContractsService);
//# sourceMappingURL=staff-contracts.service.js.map