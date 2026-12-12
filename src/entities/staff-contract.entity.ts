import { Column, CreateDateColumn, Entity, JoinColumn, ManyToOne, PrimaryGeneratedColumn, UpdateDateColumn } from 'typeorm';
import { Staff } from './staff.entity';
import { dateString } from './date-string.transformer';

export const CONTRACT_TYPES = ['permanent', 'fixed_term', 'casual', 'internship'] as const;
export const PROBATION_STATUSES = ['none', 'in_progress', 'extended', 'confirmed', 'failed'] as const;
export const CONTRACT_STATUSES = ['active', 'renewed', 'ended', 'terminated'] as const;

/** See database/hr-documents-contracts.sql. */
@Entity('staff_contracts')
export class StaffContract {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ type: 'int' })
  staff_id: number;

  @ManyToOne(() => Staff, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'staff_id' })
  staff?: Staff;

  @Column({ type: 'varchar', length: 30 })
  contract_type: string;

  @Column({ type: 'date', transformer: dateString })
  start_date: string;

  @Column({ type: 'date', nullable: true, transformer: dateString })
  end_date: string | null;

  @Column({ type: 'date', nullable: true, transformer: dateString })
  probation_end_date: string | null;

  @Column({ type: 'varchar', length: 20, default: 'none' })
  probation_status: string;

  @Column({ type: 'varchar', length: 20, default: 'active' })
  status: string;

  @Column({ type: 'varchar', length: 1000, nullable: true })
  notes: string | null;

  @Column({ type: 'int', nullable: true })
  document_id: number | null;

  @Column({ type: 'int', nullable: true })
  created_by: number | null;

  @CreateDateColumn({ type: 'timestamp' })
  created_at: Date;

  @UpdateDateColumn({ type: 'timestamp' })
  updated_at: Date;
}
