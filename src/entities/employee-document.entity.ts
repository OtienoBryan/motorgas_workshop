import { Column, CreateDateColumn, Entity, JoinColumn, ManyToOne, PrimaryGeneratedColumn } from 'typeorm';
import { Staff } from './staff.entity';
import { dateString } from './date-string.transformer';

/** See database/hr-documents-contracts.sql. The file lives in Cloudinary (private). */
@Entity('employee_documents')
export class EmployeeDocument {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ type: 'int' })
  staff_id: number;

  @ManyToOne(() => Staff, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'staff_id' })
  staff?: Staff;

  @Column({ type: 'varchar', length: 50 })
  doc_type: string;

  @Column({ type: 'varchar', length: 150 })
  title: string;

  @Column({ type: 'varchar', length: 255 })
  file_name: string;

  @Column({ type: 'varchar', length: 100 })
  mime_type: string;

  @Column({ type: 'int', default: 0 })
  size_bytes: number;

  /** Cloudinary public_id: never sent to the browser. */
  @Column({ type: 'varchar', length: 255, select: false })
  storage_id: string;

  @Column({ type: 'date', nullable: true, transformer: dateString })
  expiry_date: string | null;

  @Column({ type: 'varchar', length: 500, nullable: true })
  notes: string | null;

  @Column({ type: 'int', nullable: true })
  uploaded_by: number | null;

  @CreateDateColumn({ type: 'timestamp' })
  created_at: Date;
}
