import { IsInt, IsOptional, Matches, Min } from 'class-validator';

const DATE = /^\d{4}-\d{2}-\d{2}$/;
const TIME = /^([01]\d|2[0-3]):[0-5]\d$/;

/** Admin posts a check-in for a staff member; check-out is posted later. */
export class ManualCheckInDto {
  @IsInt() @Min(1) staff_id: number;
  @Matches(DATE, { message: 'date must be YYYY-MM-DD' }) date: string;
  @Matches(TIME, { message: 'check_in_time must be HH:mm (24-hour)' }) check_in_time: string;
  /** Only needed when the staff member has no station on their profile. */
  @IsOptional() @IsInt() @Min(1) station_id?: number;
}

export class ManualCheckOutDto {
  @Matches(DATE, { message: 'date must be YYYY-MM-DD' }) date: string;
  @Matches(TIME, { message: 'check_out_time must be HH:mm (24-hour)' }) check_out_time: string;
}
