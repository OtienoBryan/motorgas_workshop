import { Entity, PrimaryGeneratedColumn, Column } from 'typeorm';

@Entity('leave_types')
export class LeaveType {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ type: 'varchar', length: 100 })
  name: string;

  @Column({ type: 'text', nullable: true })
  description: string | null;

  @Column({ type: 'int', nullable: true })
  default_days: number | null;

  @Column({ type: 'tinyint', width: 1, default: 1 })
  is_active: number;
}
