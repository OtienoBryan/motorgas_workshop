import { Entity, PrimaryGeneratedColumn, PrimaryColumn, Column } from 'typeorm';

/** A public holiday (no attendance expected). See database/work-calendar-tables.sql. */
@Entity('public_holidays')
export class PublicHoliday {
  @PrimaryGeneratedColumn()
  id: number;

  /** YYYY-MM-DD (kept as a plain string so no timezone shifting happens). */
  @Column({ type: 'date', transformer: { to: (v: string) => v, from: (v: string | Date) => (v instanceof Date ? toKey(v) : String(v).slice(0, 10)) } })
  holiday_date: string;

  @Column({ type: 'varchar', length: 100 })
  name: string;
}

/** A staff member's weekly days off / half days; staff without a row use the company default. */
@Entity('staff_rest_days')
export class StaffRestDay {
  @PrimaryColumn({ type: 'int' })
  staff_id: number;

  /** Comma-separated weekdays, 0 = Sunday … 6 = Saturday. '' = works every day. */
  @Column({ type: 'varchar', length: 20, default: '' })
  rest_days: string;

  /** Comma-separated weekdays worked as half days. '' = none. */
  @Column({ type: 'varchar', length: 20, default: '' })
  half_days: string;
}

@Entity('hr_settings')
export class HrSetting {
  @PrimaryColumn({ type: 'varchar', length: 100 })
  setting_key: string;

  @Column({ type: 'varchar', length: 500, default: '' })
  setting_value: string;
}

function toKey(d: Date): string {
  const p = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}
