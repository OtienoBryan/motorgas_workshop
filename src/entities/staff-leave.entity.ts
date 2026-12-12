import { Entity, PrimaryGeneratedColumn, Column } from 'typeorm';

/**
 * Maps to the `staff_leaves` table — leave requests tied directly to `staff.id`.
 * Approval is two-step (HR + management); see database/add-two-step-leave-approval.sql.
 */
@Entity('staff_leaves')
export class StaffLeave {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ type: 'int' })
  staff_id: number;

  @Column({ type: 'int' })
  leave_type_id: number;

  @Column({ type: 'date' })
  start_date: Date;

  @Column({ type: 'date' })
  end_date: Date;

  @Column({ type: 'text', nullable: true })
  reason: string | null;

  @Column({ type: 'varchar', length: 500, nullable: true })
  attachment_url: string | null;

  @Column({ type: 'enum', enum: ['pending', 'approved', 'rejected', 'cancelled'], default: 'pending' })
  status: 'pending' | 'approved' | 'rejected' | 'cancelled';

  @Column({ type: 'tinyint', width: 1, default: 0 })
  is_half_day: number;

  /** Who made the final decision (second approver, or whoever rejected). */
  @Column({ type: 'int', nullable: true })
  approved_by: number | null;

  /** Step 1 of 2: HR approval. */
  @Column({ type: 'int', nullable: true })
  hr_approved_by: number | null;

  @Column({ type: 'datetime', nullable: true })
  hr_approved_at: Date | null;

  /** Step 2 of 2: management approval (staff listed in LEAVE_APPROVER_IDS, default #30). */
  @Column({ type: 'int', nullable: true })
  mgmt_approved_by: number | null;

  @Column({ type: 'datetime', nullable: true })
  mgmt_approved_at: Date | null;

  @Column({ type: 'timestamp' })
  applied_at: Date;

  @Column({ type: 'timestamp' })
  updated_at: Date;
}
