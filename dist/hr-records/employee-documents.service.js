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
var EmployeeDocumentsService_1;
Object.defineProperty(exports, "__esModule", { value: true });
exports.EmployeeDocumentsService = exports.todayKey = exports.MAX_DOCUMENT_BYTES = void 0;
const common_1 = require("@nestjs/common");
const typeorm_1 = require("@nestjs/typeorm");
const typeorm_2 = require("typeorm");
const luxon_1 = require("luxon");
const employee_document_entity_1 = require("../entities/employee-document.entity");
const staff_entity_1 = require("../entities/staff.entity");
const cloudinary_service_1 = require("../cloudinary/cloudinary.service");
const hr_access_1 = require("../auth/hr-access");
exports.MAX_DOCUMENT_BYTES = 10 * 1024 * 1024;
const ALLOWED_MIME = new Set([
    'application/pdf',
    'image/jpeg',
    'image/png',
    'image/webp',
    'application/msword',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    'application/vnd.ms-excel',
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
]);
const todayKey = () => luxon_1.DateTime.now().setZone('Africa/Nairobi').toISODate();
exports.todayKey = todayKey;
let EmployeeDocumentsService = EmployeeDocumentsService_1 = class EmployeeDocumentsService {
    repo;
    staffRepo;
    cloudinary;
    log = new common_1.Logger(EmployeeDocumentsService_1.name);
    constructor(repo, staffRepo, cloudinary) {
        this.repo = repo;
        this.staffRepo = staffRepo;
        this.cloudinary = cloudinary;
    }
    assertCanView(user) {
        if (!(0, hr_access_1.canViewHrRecords)(user))
            throw new common_1.ForbiddenException('You do not have access to employee documents');
    }
    assertCanEdit(user) {
        if (!(0, hr_access_1.isHrAdmin)(user))
            throw new common_1.ForbiddenException('Only HR or an authorised approver can change employee documents');
    }
    async view(rows) {
        const ids = [...new Set(rows.map((r) => r.staff_id))];
        const staff = ids.length ? await this.staffRepo.find({ where: ids.map((id) => ({ id })), select: { id: true, name: true } }) : [];
        const names = new Map(staff.map((s) => [s.id, s.name?.trim() ?? null]));
        return rows.map(({ storage_id: _s, staff: _st, ...d }) => ({ ...d, staff_name: names.get(d.staff_id) ?? null }));
    }
    async findAll(user, staffId) {
        this.assertCanView(user);
        const rows = await this.repo.find({
            where: staffId ? { staff_id: staffId } : {},
            order: { created_at: 'DESC' },
        });
        return this.view(rows);
    }
    checkFile(file) {
        if (file.size > exports.MAX_DOCUMENT_BYTES)
            throw new common_1.BadRequestException('File is larger than 10 MB');
        if (!ALLOWED_MIME.has(file.mimetype)) {
            throw new common_1.BadRequestException('Only PDF, image (JPG/PNG/WebP), Word or Excel files are allowed');
        }
    }
    async upload(file, dto, user) {
        this.assertCanEdit(user);
        if (!file)
            throw new common_1.BadRequestException('Choose a file to upload');
        this.checkFile(file);
        const staff = await this.staffRepo.findOne({ where: { id: dto.staff_id }, select: { id: true } });
        if (!staff)
            throw new common_1.NotFoundException('Staff member not found');
        let uploaded;
        try {
            uploaded = await this.cloudinary.uploadPrivateFile(file, `hr-documents/staff-${dto.staff_id}`);
        }
        catch (e) {
            this.log.error(`Document upload failed: ${e?.message}`);
            throw new common_1.BadRequestException('Could not store the file. Please try again.');
        }
        try {
            const saved = await this.repo.save(this.repo.create({
                staff_id: dto.staff_id,
                doc_type: dto.doc_type,
                title: dto.title.trim(),
                file_name: file.originalname.slice(0, 255),
                mime_type: file.mimetype,
                size_bytes: file.size,
                storage_id: uploaded.public_id,
                expiry_date: dto.expiry_date || null,
                notes: dto.notes?.trim() || null,
                uploaded_by: Number(user.sub) || null,
            }));
            return (await this.view([saved]))[0];
        }
        catch (e) {
            await this.cloudinary.deletePrivateFile(uploaded.public_id).catch(() => undefined);
            throw e;
        }
    }
    async update(id, file, dto, user) {
        this.assertCanEdit(user);
        const doc = await this.repo.findOne({ where: { id }, select: [...this.repo.metadata.columns.map((c) => c.propertyName)] });
        if (!doc)
            throw new common_1.NotFoundException('Document not found');
        if (file)
            this.checkFile(file);
        if (dto.doc_type !== undefined)
            doc.doc_type = dto.doc_type;
        if (dto.title !== undefined)
            doc.title = dto.title.trim();
        if (dto.expiry_date !== undefined)
            doc.expiry_date = dto.expiry_date || null;
        if (dto.notes !== undefined)
            doc.notes = dto.notes.trim() || null;
        const oldStorageId = doc.storage_id;
        if (file) {
            try {
                doc.storage_id = (await this.cloudinary.uploadPrivateFile(file, `hr-documents/staff-${doc.staff_id}`)).public_id;
            }
            catch (e) {
                this.log.error(`Document replace upload failed: ${e?.message}`);
                throw new common_1.BadRequestException('Could not store the new file. Please try again.');
            }
            doc.file_name = file.originalname.slice(0, 255);
            doc.mime_type = file.mimetype;
            doc.size_bytes = file.size;
        }
        let saved;
        try {
            saved = await this.repo.save(doc);
        }
        catch (e) {
            if (file)
                await this.cloudinary.deletePrivateFile(doc.storage_id).catch(() => undefined);
            throw e;
        }
        if (file && oldStorageId !== saved.storage_id) {
            await this.cloudinary.deletePrivateFile(oldStorageId).catch((e) => this.log.warn(`Replaced document ${id} but could not remove old file ${oldStorageId}: ${e?.message}`));
        }
        return (await this.view([saved]))[0];
    }
    async downloadUrl(id, user, attachment = false) {
        this.assertCanView(user);
        const doc = await this.repo.findOne({ where: { id }, select: { id: true, storage_id: true, file_name: true } });
        if (!doc)
            throw new common_1.NotFoundException('Document not found');
        return { url: this.cloudinary.privateDownloadUrl(doc.storage_id, { attachment }), file_name: doc.file_name };
    }
    async remove(id, user) {
        this.assertCanEdit(user);
        const doc = await this.repo.findOne({ where: { id }, select: { id: true, storage_id: true } });
        if (!doc)
            throw new common_1.NotFoundException('Document not found');
        await this.repo.delete(id);
        await this.cloudinary.deletePrivateFile(doc.storage_id).catch((e) => this.log.warn(`Deleted document ${id} but could not remove file ${doc.storage_id}: ${e?.message}`));
    }
    async expiring(user, days = 30) {
        this.assertCanView(user);
        const limit = luxon_1.DateTime.fromISO((0, exports.todayKey)()).plus({ days }).toISODate();
        const rows = await this.repo
            .createQueryBuilder('d')
            .where('d.expiry_date IS NOT NULL AND d.expiry_date <= :limit', { limit })
            .orderBy('d.expiry_date', 'ASC')
            .getMany();
        return this.view(rows);
    }
};
exports.EmployeeDocumentsService = EmployeeDocumentsService;
exports.EmployeeDocumentsService = EmployeeDocumentsService = EmployeeDocumentsService_1 = __decorate([
    (0, common_1.Injectable)(),
    __param(0, (0, typeorm_1.InjectRepository)(employee_document_entity_1.EmployeeDocument)),
    __param(1, (0, typeorm_1.InjectRepository)(staff_entity_1.Staff)),
    __metadata("design:paramtypes", [typeorm_2.Repository,
        typeorm_2.Repository,
        cloudinary_service_1.CloudinaryService])
], EmployeeDocumentsService);
//# sourceMappingURL=employee-documents.service.js.map