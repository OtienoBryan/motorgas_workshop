import { BadRequestException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { In, LessThanOrEqual, MoreThanOrEqual, Not, Repository } from 'typeorm';
import { StaffLeave } from '../entities/staff-leave.entity';
import { LeaveType } from '../entities/leave-type.entity';
import { Staff } from '../entities/staff.entity';
import { CreateLeaveTypeDto, CreateStaffLeaveDto, UpdateLeaveTypeDto } from './dto/staff-leave.dto';
import { isHrAdmin, isLeaveExecutive, isMgmtApprover } from '../auth/hr-access';
import { CloudinaryService } from '../cloudinary/cloudinary.service';

/** attachment_url values for private files start with this; anything else is treated as a normal URL. */
export const PRIVATE_ATTACHMENT_PREFIX = 'cloudinary-private:';

export interface FindStaffLeavesQuery {
  staffId?: number;
  startDate?: string;
  endDate?: string;
  status?: string;
}

export interface AuthUser {
  sub: number;
  role?: string;
}

/**
 * Leave needs TWO approvals before it counts as approved:
 *   - executive step:  any user whose role is 'executive' (LEAVE_EXEC_ROLES)
 *                      (stored in the hr_approved_by / hr_approved_at columns)
 *   - management step: staff IDs in LEAVE_APPROVER_IDS (comma-separated; defaults to #30)
 * Either approver can reject. The two approvals must come from different people.
 */

export interface ApproverSlots {
  exec: boolean;
  mgmt: boolean;
}

@Injectable()
export class StaffLeavesService {
  constructor(
    @InjectRepository(StaffLeave) private staffLeaveRepository: Repository<StaffLeave>,
    @InjectRepository(LeaveType) private leaveTypeRepository: Repository<LeaveType>,
    @InjectRepository(Staff) private staffRepository: Repository<Staff>,
    private cloudinary: CloudinaryService,
  ) {}

  /** A link for an attachment value: private files get a signed link valid for 5 minutes. */
  attachmentUrl(value: string): string {
    return value.startsWith(PRIVATE_ATTACHMENT_PREFIX)
      ? this.cloudinary.privateDownloadUrl(value.slice(PRIVATE_ATTACHMENT_PREFIX.length))
      : value;
  }

  /** HR and the leave approvers can open any leave's attachment. */
  async attachmentLink(id: number, user: AuthUser): Promise<{ url: string }> {
    if (!this.canManageTypes(user)) throw new ForbiddenException('Only HR or a leave approver can open leave attachments');
    const leave = await this.staffLeaveRepository.findOne({ where: { id }, select: { id: true, attachment_url: true } });
    if (!leave) throw new NotFoundException('Leave not found');
    if (!leave.attachment_url) throw new NotFoundException('This leave has no attachment');
    return { url: this.attachmentUrl(leave.attachment_url) };
  }

  /** Which approval step(s) this user is allowed to sign. */
  approverSlots(user?: AuthUser): ApproverSlots {
    return { exec: isLeaveExecutive(user), mgmt: isMgmtApprover(user) };
  }

  /** True for anyone who takes part in approval. */
  canApprove(user?: AuthUser): boolean {
    const s = this.approverSlots(user);
    return s.exec || s.mgmt;
  }

  /** Leave types can be managed by approvers and by HR. */
  canManageTypes(user?: AuthUser): boolean {
    return this.canApprove(user) || isHrAdmin(user);
  }

  async findAll(query: FindStaffLeavesQuery): Promise<StaffLeave[]> {
    const where: Record<string, unknown> = {};

    if (query.staffId) {
      where.staff_id = query.staffId;
    }
    if (query.status) {
      where.status = query.status;
    }

    // Overlap query: a leave counts for the range if it starts on/before the
    // range's end AND ends on/after the range's start — return the whole leave
    // row (not clipped) so the caller can clip it to the exact window itself.
    if (query.startDate) {
      where.end_date = MoreThanOrEqual(new Date(`${query.startDate}T00:00:00`));
    }
    if (query.endDate) {
      where.start_date = LessThanOrEqual(new Date(`${query.endDate}T23:59:59.999`));
    }

    return this.staffLeaveRepository.find({
      where,
      order: { start_date: 'DESC' },
    });
  }

  /** Active types only (for the leave form), or every type (for the settings page). */
  findTypes(includeInactive = false): Promise<LeaveType[]> {
    return this.leaveTypeRepository.find({
      where: includeInactive ? {} : { is_active: 1 },
      order: { name: 'ASC' },
    });
  }

  private assertCanManage(user?: AuthUser) {
    if (!this.canManageTypes(user)) {
      throw new ForbiddenException('Only HR or a leave approver can change leave types');
    }
  }

  private async assertUniqueName(name: string, exceptId?: number) {
    const clash = await this.leaveTypeRepository
      .createQueryBuilder('t')
      .where('LOWER(TRIM(t.name)) = :n', { n: name.trim().toLowerCase() })
      .andWhere('t.is_active = 1')
      .andWhere(exceptId ? 't.id <> :id' : '1=1', { id: exceptId })
      .getOne();
    if (clash) throw new BadRequestException(`An active leave type called "${clash.name}" already exists`);
  }

  async createType(dto: CreateLeaveTypeDto, user: AuthUser): Promise<LeaveType> {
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

  async updateType(id: number, dto: UpdateLeaveTypeDto, user: AuthUser): Promise<LeaveType> {
    this.assertCanManage(user);
    const type = await this.leaveTypeRepository.findOne({ where: { id } });
    if (!type) throw new NotFoundException('Leave type not found');

    const willBeActive = dto.is_active ?? Number(type.is_active) === 1;
    const newName = dto.name !== undefined ? dto.name.trim() : type.name;
    if (willBeActive && (dto.name !== undefined || dto.is_active === true)) {
      await this.assertUniqueName(newName, id);
    }

    type.name = newName;
    if (dto.description !== undefined) type.description = dto.description.trim() || null;
    if (dto.default_days !== undefined) type.default_days = dto.default_days;
    if (dto.is_active !== undefined) type.is_active = dto.is_active ? 1 : 0;
    return this.leaveTypeRepository.save(type);
  }

  async create(dto: CreateStaffLeaveDto): Promise<StaffLeave> {
    if (dto.end_date < dto.start_date) {
      throw new BadRequestException('End date cannot be before start date');
    }

    const staff = await this.staffRepository.findOne({ where: { id: dto.staff_id } });
    if (!staff || Number(staff.is_active) !== 1) {
      throw new BadRequestException('Selected staff member was not found or is inactive');
    }

    const type = await this.leaveTypeRepository.findOne({ where: { id: dto.leave_type_id, is_active: 1 } });
    if (!type) {
      throw new BadRequestException('Selected leave type was not found');
    }

    // Don't allow two pending/approved leaves for the same person on the same days.
    const overlap = await this.staffLeaveRepository.findOne({
      where: {
        staff_id: dto.staff_id,
        status: In(['pending', 'approved']),
        start_date: LessThanOrEqual(dto.end_date as unknown as Date),
        end_date: MoreThanOrEqual(dto.start_date as unknown as Date),
      },
    });
    if (overlap) {
      throw new BadRequestException(
        `${staff.name.trim()} already has a ${overlap.status} leave that overlaps these dates`,
      );
    }

    const leave = this.staffLeaveRepository.create({
      staff_id: dto.staff_id,
      leave_type_id: dto.leave_type_id,
      start_date: dto.start_date as unknown as Date,
      end_date: dto.end_date as unknown as Date,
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

  async updateStatus(id: number, status: 'approved' | 'rejected', user: AuthUser): Promise<StaffLeave> {
    const slots = this.approverSlots(user);
    if (!slots.exec && !slots.mgmt) {
      throw new ForbiddenException('Only an executive or management (staff #30) can approve or reject leave');
    }
    const me = Number(user.sub);

    const leave = await this.staffLeaveRepository.findOne({ where: { id } });
    if (!leave) throw new NotFoundException('Leave not found');
    if (leave.status !== 'pending') {
      throw new BadRequestException(`This leave is already ${leave.status}`);
    }

    const now = new Date();

    if (status === 'rejected') {
      // Either approver can reject at any point while pending.
      leave.status = 'rejected';
      leave.approved_by = me;
      leave.updated_at = now;
      return this.staffLeaveRepository.save(leave);
    }

    // Approve: sign the first open step this user is entitled to, never both steps as the same person.
    const signedAlready = leave.hr_approved_by === me || leave.mgmt_approved_by === me;
    if (signedAlready) {
      throw new BadRequestException('You have already approved this leave; it needs the other approver');
    }
    let signed: 'exec' | 'mgmt' | null = null;
    if (slots.exec && leave.hr_approved_by == null) signed = 'exec';
    else if (slots.mgmt && leave.mgmt_approved_by == null) signed = 'mgmt';
    if (!signed) {
      throw new BadRequestException('Your approval step is already done; waiting for the other approver');
    }

    const completes = signed === 'exec' ? leave.mgmt_approved_by != null : leave.hr_approved_by != null;
    if (completes) {
      // Re-check overlap before the leave becomes approved, in case another one was approved meanwhile.
      const clash = await this.staffLeaveRepository.findOne({
        where: {
          id: Not(id),
          staff_id: leave.staff_id,
          status: 'approved',
          start_date: LessThanOrEqual(leave.end_date),
          end_date: MoreThanOrEqual(leave.start_date),
        },
      });
      if (clash) throw new BadRequestException('This staff member already has approved leave on these dates');
    }

    if (signed === 'exec') {
      leave.hr_approved_by = me;
      leave.hr_approved_at = now;
    } else {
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
}
