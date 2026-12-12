import { ArrayMaxSize, IsArray, IsInt, IsNotEmpty, IsOptional, IsString, Matches, Max, MaxLength, Min } from 'class-validator';

export class CreateHolidayDto {
  @Matches(/^\d{4}-\d{2}-\d{2}$/, { message: 'date must be YYYY-MM-DD' }) date: string;
  @IsString() @IsNotEmpty() @MaxLength(100) name: string;
}

export class RestDaysDto {
  /** Weekdays off: 0 = Sunday … 6 = Saturday. Empty array = works every day. */
  @IsArray() @ArrayMaxSize(6) @IsInt({ each: true }) @Min(0, { each: true }) @Max(6, { each: true })
  days: number[];

  /** Weekdays worked as half days (must not overlap `days`). Omit for none. */
  @IsOptional() @IsArray() @ArrayMaxSize(7) @IsInt({ each: true }) @Min(0, { each: true }) @Max(6, { each: true })
  half_days?: number[];
}

export class StaffRestDaysDto {
  /** Weekdays off for this person; omit or null to go back to the company default. */
  @IsOptional() @IsArray() @ArrayMaxSize(6) @IsInt({ each: true }) @Min(0, { each: true }) @Max(6, { each: true })
  days?: number[] | null;

  /** Half days for this person (ignored when days is null). */
  @IsOptional() @IsArray() @ArrayMaxSize(7) @IsInt({ each: true }) @Min(0, { each: true }) @Max(6, { each: true })
  half_days?: number[];
}
