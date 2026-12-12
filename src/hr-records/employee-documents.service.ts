import { BadRequestException, ForbiddenException, Injectable, Logger, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { DateTime } from 'luxon';
import { EmployeeDocument } from '../entities/employee-document.entity';
import { Staff } from '../entities/staff.entity';
import { CloudinaryService } from '../cloudinary/cloudinary.service';
import { canViewHrRecords, HrAuthUser, isHrAdmin } from '../auth/hr-access';
import { UpdateDocumentDto, UploadDocumentDto } from './hr-records.dto';

export const MAX_DOCUMENT_BYTES = 10 * 1024 * 1024;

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

/** What the browser gets: never the storage id, never the full staff row. */
export type DocumentView = Omit<EmployeeDocument, 'storage_id' | 'staff'> & { staff_name: string | null };

export const todayKey = () => DateTime.now().setZone('Africa/Nairobi').toISODate()!;

@Injectable()
export class EmployeeDocumentsService {
  private readonly log = new Logger(EmployeeDocumentsService.name);

  constructor(
    @InjectRepository(EmployeeDocument) private repo: Repository<EmployeeDocument>,
    @InjectRepository(Staff) private staffRepo: Repository<Staff>,
    private cloudinary: CloudinaryService,
  ) {}

  assertCanView(user?: HrAuthUser) {
    if (!canViewHrRecords(user)) throw new ForbiddenException('You do not have access to employee documents');
  }

  assertCanEdit(user?: HrAuthUser) {
    if (!isHrAdmin(user)) throw new ForbiddenException('Only HR or an authorised approver can change employee documents');
  }

  private async view(rows: EmployeeDocument[]): Promise<DocumentView[]> {
    const ids = [...new Set(rows.map((r) => r.staff_id))];
    const staff = ids.length ? await this.staffRepo.find({ where: ids.map((id) => ({ id })), select: { id: true, name: true } }) : [];
    const names = new Map(staff.map((s) => [s.id, s.name?.trim() ?? null]));
    return rows.map(({ storage_id: _s, staff: _st, ...d }) => ({ ...d, staff_name: names.get(d.staff_id) ?? null }));
  }

  async findAll(user: HrAuthUser, staffId?: number): Promise<DocumentView[]> {
    this.assertCanView(user);
    const rows = await this.repo.find({
      where: staffId ? { staff_id: staffId } : {},
      order: { created_at: 'DESC' },
    });
    return this.view(rows);
  }

  private checkFile(file: Express.Multer.File) {
    if (file.size > MAX_DOCUMENT_BYTES) throw new BadRequestException('File is larger than 10 MB');
    if (!ALLOWED_MIME.has(file.mimetype)) {
      throw new BadRequestException('Only PDF, image (JPG/PNG/WebP), Word or Excel files are allowed');
    }
  }

  async upload(file: Express.Multer.File | undefined, dto: UploadDocumentDto, user: HrAuthUser): Promise<DocumentView> {
    this.assertCanEdit(user);
    if (!file) throw new BadRequestException('Choose a file to upload');
    this.checkFile(file);
    const staff = await this.staffRepo.findOne({ where: { id: dto.staff_id }, select: { id: true } });
    if (!staff) throw new NotFoundException('Staff member not found');

    let uploaded: { public_id: string };
    try {
      uploaded = await this.cloudinary.uploadPrivateFile(file, `hr-documents/staff-${dto.staff_id}`);
    } catch (e) {
      this.log.error(`Document upload failed: ${(e as Error)?.message}`);
      throw new BadRequestException('Could not store the file. Please try again.');
    }

    try {
      const saved = await this.repo.save(
        this.repo.create({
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
        }),
      );
      return (await this.view([saved]))[0];
    } catch (e) {
      // Don't leave an orphan file behind if the row could not be saved.
      await this.cloudinary.deletePrivateFile(uploaded.public_id).catch(() => undefined);
      throw e;
    }
  }

  /** Edit details; if a file is sent it replaces the stored one (the old file is removed afterwards). */
  async update(id: number, file: Express.Multer.File | undefined, dto: UpdateDocumentDto, user: HrAuthUser): Promise<DocumentView> {
    this.assertCanEdit(user);
    const doc = await this.repo.findOne({ where: { id }, select: [...this.repo.metadata.columns.map((c) => c.propertyName as keyof EmployeeDocument)] });
    if (!doc) throw new NotFoundException('Document not found');
    if (file) this.checkFile(file);

    if (dto.doc_type !== undefined) doc.doc_type = dto.doc_type;
    if (dto.title !== undefined) doc.title = dto.title.trim();
    if (dto.expiry_date !== undefined) doc.expiry_date = dto.expiry_date || null;
    if (dto.notes !== undefined) doc.notes = dto.notes.trim() || null;

    const oldStorageId = doc.storage_id;
    if (file) {
      try {
        doc.storage_id = (await this.cloudinary.uploadPrivateFile(file, `hr-documents/staff-${doc.staff_id}`)).public_id;
      } catch (e) {
        this.log.error(`Document replace upload failed: ${(e as Error)?.message}`);
        throw new BadRequestException('Could not store the new file. Please try again.');
      }
      doc.file_name = file.originalname.slice(0, 255);
      doc.mime_type = file.mimetype;
      doc.size_bytes = file.size;
    }

    let saved: EmployeeDocument;
    try {
      saved = await this.repo.save(doc);
    } catch (e) {
      if (file) await this.cloudinary.deletePrivateFile(doc.storage_id).catch(() => undefined);
      throw e;
    }
    if (file && oldStorageId !== saved.storage_id) {
      await this.cloudinary.deletePrivateFile(oldStorageId).catch((e) =>
        this.log.warn(`Replaced document ${id} but could not remove old file ${oldStorageId}: ${(e as Error)?.message}`),
      );
    }
    return (await this.view([saved]))[0];
  }

  /** Short-lived signed link (5 minutes). */
  async downloadUrl(id: number, user: HrAuthUser, attachment = false): Promise<{ url: string; file_name: string }> {
    this.assertCanView(user);
    const doc = await this.repo.findOne({ where: { id }, select: { id: true, storage_id: true, file_name: true } });
    if (!doc) throw new NotFoundException('Document not found');
    return { url: this.cloudinary.privateDownloadUrl(doc.storage_id, { attachment }), file_name: doc.file_name };
  }

  async remove(id: number, user: HrAuthUser): Promise<void> {
    this.assertCanEdit(user);
    const doc = await this.repo.findOne({ where: { id }, select: { id: true, storage_id: true } });
    if (!doc) throw new NotFoundException('Document not found');
    await this.repo.delete(id);
    await this.cloudinary.deletePrivateFile(doc.storage_id).catch((e) =>
      this.log.warn(`Deleted document ${id} but could not remove file ${doc.storage_id}: ${(e as Error)?.message}`),
    );
  }

  /** Documents with an expiry date on or before today + days (already-expired ones included). */
  async expiring(user: HrAuthUser, days = 30): Promise<DocumentView[]> {
    this.assertCanView(user);
    const limit = DateTime.fromISO(todayKey()).plus({ days }).toISODate()!;
    const rows = await this.repo
      .createQueryBuilder('d')
      .where('d.expiry_date IS NOT NULL AND d.expiry_date <= :limit', { limit })
      .orderBy('d.expiry_date', 'ASC')
      .getMany();
    return this.view(rows);
  }
}
