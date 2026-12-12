import { IsBoolean, IsIn, IsInt, IsNotEmpty, IsOptional, IsString, Matches, Max, MaxLength, Min } from 'class-validator';

const DATE = /^\d{4}-\d{2}-\d{2}$/;

export class CreateStaffLeaveDto {
  @IsInt() @Min(1) staff_id: number;
  @IsInt() @Min(1) leave_type_id: number;
  @Matches(DATE, { message: 'start_date must be YYYY-MM-DD' }) start_date: string;
  @Matches(DATE, { message: 'end_date must be YYYY-MM-DD' }) end_date: string;
  @IsOptional() @IsString() @MaxLength(2000) reason?: string;
}

export class CreateLeaveTypeDto {
  @IsString() @IsNotEmpty() @MaxLength(100) name: string;
  @IsOptional() @IsString() @MaxLength(1000) description?: string;
  @IsInt() @Min(0) @Max(366) default_days: number;
}

export class UpdateLeaveTypeDto {
  @IsOptional() @IsString() @IsNotEmpty() @MaxLength(100) name?: string;
  @IsOptional() @IsString() @MaxLength(1000) description?: string;
  @IsOptional() @IsInt() @Min(0) @Max(366) default_days?: number;
  @IsOptional() @IsBoolean() is_active?: boolean;
}

export class UpdateStaffLeaveStatusDto {
  @IsIn(['approved', 'rejected']) status: 'approved' | 'rejected';
}
