import { BadRequestException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, In, Repository } from 'typeorm';
import { DateTime } from 'luxon';
import { StaffContract } from '../entities/staff-contract.entity';
import { EmployeeDocument } from '../entities/employee-document.entity';
import { Staff } from '../entities/staff.entity';
import { canViewHrRecords, HrAuthUser, isHrAdmin } from '../auth/hr-access';
import { CreateContractDto, ProbationActionDto, RenewContractDto, UpdateContractDto } from './hr-records.dto';
import { todayKey } from './employee-documents.service';

export type ContractView = Omit<StaffContract, 'staff'> & {
  staff_name: string | null;
  staff_role: string | null;
  staff_active: boolean;
  /** Days until end_date (negative = already past). null for open-ended contracts. */
  days_to_end: number | null;
  /** Days until probation_end_date while probation is open, else null. */
  days_to_probation_end: number | null;
};

const OPEN_PROBATION = ['in_progress', 'extended'];

const daysBetween = (from: string, to: string) =>
  Math.round(DateTime.fromISO(to).diff(DateTime.fromISO(from), 'days').days);

@Injectable()
export class StaffContractsService {
  constructor(
    @InjectRepository(StaffContract) private repo: Repository<StaffContract>,
    @InjectRepository(EmployeeDocument) private docRepo: Repository<EmployeeDocument>,
    @InjectRepository(Staff) private staffRepo: Repository<Staff>,
    private dataSource: DataSource,
  ) {}

  private assertCanView(user?: HrAuthUser) {
    if (!canViewHrRecords(user)) throw new ForbiddenException('You do not have access to contracts');
  }

  private assertCanEdit(user?: HrAuthUser) {
    if (!isHrAdmin(user)) throw new ForbiddenException('Only HR or an authorised approver can change contracts');
  }

  private async view(rows: StaffContract[]): Promise<ContractView[]> {
    const ids = [...new Set(rows.map((r) => r.staff_id))];
    const staff = ids.length
      ? await this.staffRepo.find({ where: { id: In(ids) }, select: { id: true, name: true, role: true, is_active: true } })
      : [];
    const byId = new Map(staff.map((s) => [s.id, s]));
    const today = todayKey();
    return rows.map(({ staff: _s, ...c }) => {
      const st = byId.get(c.staff_id);
      return {
        ...c,
        staff_name: st?.name?.trim() ?? null,
        staff_role: st?.role ?? null,
        staff_active: Number(st?.is_active) === 1,
        days_to_end: c.end_date ? daysBetween(today, c.end_date) : null,
        days_to_probation_end:
          c.probation_end_date && OPEN_PROBATION.includes(c.probation_status) ? daysBetween(today, c.probation_end_date) : null,
      };
    });
  }

  private checkDates(start: string, end: string | null, probationEnd: string | null) {
    if (end && end < start) throw new BadRequestException('The contract end date is before the start date');
    if (probationEnd && probationEnd < start) throw new BadRequestException('Probation cannot end before the contract starts');
    if (probationEnd && end && probationEnd > end) throw new BadRequestException('Probation cannot end after the contract ends');
  }

  private async checkDocument(documentId: number | null | undefined, staffId: number) {
    if (documentId == null) return;
    const doc = await this.docRepo.findOne({ where: { id: documentId }, select: { id: true, staff_id: true } });
    if (!doc) throw new BadRequestException('The linked document does not exist');
    if (doc.staff_id !== staffId) throw new BadRequestException('The linked document belongs to a different staff member');
  }

  private async getOr404(id: number) {
    const c = await this.repo.findOne({ where: { id } });
    if (!c) throw new NotFoundException('Contract not found');
    return c;
  }

  /** Current (active) contracts by default; pass history=true for every contract, or staffId for one person. */
  async findAll(user: HrAuthUser, opts: { staffId?: number; history?: boolean } = {}): Promise<ContractView[]> {
    this.assertCanView(user);
    const where: Record<string, unknown> = {};
    if (opts.staffId) where.staff_id = opts.staffId;
    if (!opts.history) where.status = 'active';
    return this.view(await this.repo.find({ where, order: { start_date: 'DESC', id: 'DESC' } }));
  }

  /** Active staff who have no active contract on record. */
  async staffWithoutContract(user: HrAuthUser): Promise<{ id: number; name: string; role: string }[]> {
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

  /** Contracts ending and probations ending within `days` (overdue ones included). */
  async alerts(user: HrAuthUser, days = 30): Promise<{ expiring: ContractView[]; probation: ContractView[] }> {
    this.assertCanView(user);
    const limit = DateTime.fromISO(todayKey()).plus({ days }).toISODate()!;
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

  async create(dto: CreateContractDto, user: HrAuthUser): Promise<ContractView> {
    this.assertCanEdit(user);
    const staff = await this.staffRepo.findOne({ where: { id: dto.staff_id }, select: { id: true, name: true } });
    if (!staff) throw new NotFoundException('Staff member not found');
    const existing = await this.repo.findOne({ where: { staff_id: dto.staff_id, status: 'active' } });
    if (existing) {
      throw new BadRequestException(`${staff.name?.trim()} already has an active contract. Renew or end it instead.`);
    }

    const end = dto.contract_type === 'permanent' && dto.end_date === undefined ? null : dto.end_date ?? null;
    const probationEnd =
      dto.probation_end_date ??
      (dto.probation_months && dto.probation_months > 0
        ? DateTime.fromISO(dto.start_date).plus({ months: dto.probation_months }).minus({ days: 1 }).toISODate()!
        : null);
    this.checkDates(dto.start_date, end, probationEnd);
    await this.checkDocument(dto.document_id, dto.staff_id);

    const saved = await this.repo.save(
      this.repo.create({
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
      }),
    );
    return (await this.view([saved]))[0];
  }

  async update(id: number, dto: UpdateContractDto, user: HrAuthUser): Promise<ContractView> {
    this.assertCanEdit(user);
    const c = await this.getOr404(id);
    if (dto.status === 'active' && c.status !== 'active') {
      const other = await this.repo.findOne({ where: { staff_id: c.staff_id, status: 'active' } });
      if (other && other.id !== c.id) throw new BadRequestException('This staff member already has another active contract');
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
    // Adding / removing a probation date opens / clears probation (a decided probation keeps its outcome).
    if (!next.probation_end_date) next.probation_status = 'none';
    else if (next.probation_status === 'none') next.probation_status = 'in_progress';
    return (await this.view([await this.repo.save(next)]))[0];
  }

  async probation(id: number, dto: ProbationActionDto, user: HrAuthUser): Promise<ContractView> {
    this.assertCanEdit(user);
    const c = await this.getOr404(id);
    if (!OPEN_PROBATION.includes(c.probation_status)) {
      throw new BadRequestException('This contract has no probation in progress');
    }
    const stamp = `[${todayKey()}]`;
    let line: string;
    if (dto.action === 'confirm') {
      c.probation_status = 'confirmed';
      line = `${stamp} Probation confirmed`;
    } else if (dto.action === 'fail') {
      c.probation_status = 'failed';
      line = `${stamp} Probation not passed`;
    } else {
      if (!dto.new_end_date) throw new BadRequestException('Choose the new probation end date');
      if (c.probation_end_date && dto.new_end_date <= c.probation_end_date) {
        throw new BadRequestException('The new probation end date must be after the current one');
      }
      this.checkDates(c.start_date, c.end_date, dto.new_end_date);
      line = `${stamp} Probation extended from ${c.probation_end_date} to ${dto.new_end_date}`;
      c.probation_status = 'extended';
      c.probation_end_date = dto.new_end_date;
    }
    if (dto.note?.trim()) line += `: ${dto.note.trim()}`;
    c.notes = [c.notes, line].filter(Boolean).join('\n').slice(-1000);
    return (await this.view([await this.repo.save(c)]))[0];
  }

  /** Marks the contract 'renewed' and creates the next one (no probation) in one transaction. */
  async renew(id: number, dto: RenewContractDto, user: HrAuthUser): Promise<ContractView> {
    this.assertCanEdit(user);
    const old = await this.getOr404(id);
    if (old.status !== 'active') throw new BadRequestException('Only an active contract can be renewed');
    if (dto.start_date <= old.start_date) throw new BadRequestException('The new contract must start after the current one');
    const end = dto.end_date ?? null;
    this.checkDates(dto.start_date, end, null);

    const saved = await this.dataSource.transaction(async (m) => {
      await m.update(StaffContract, { id: old.id }, { status: 'renewed' });
      return m.save(
        m.create(StaffContract, {
          staff_id: old.staff_id,
          contract_type: dto.contract_type,
          start_date: dto.start_date,
          end_date: end,
          probation_end_date: null,
          probation_status: 'none',
          status: 'active',
          notes: dto.notes?.trim() || `Renewal of contract #${old.id}`,
          created_by: Number(user.sub) || null,
        }),
      );
    });
    return (await this.view([saved]))[0];
  }
}
