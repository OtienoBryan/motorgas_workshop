import { Transform, Type } from 'class-transformer';
import { IsBoolean, IsIn, IsInt, IsNotEmpty, IsOptional, IsString, Matches, MaxLength, Min, ValidateIf } from 'class-validator';

const toBool = ({ value }: { value: unknown }) => (value === true || value === 'true' || value === 1 || value === '1');

export class CreateStaffNoticeDto {
  @IsString() @IsNotEmpty({ message: 'Enter a title' }) @MaxLength(150) title: string;
  @IsString() @IsNotEmpty({ message: 'Enter the notice text' }) @MaxLength(5000) body: string;
  @IsOptional() @IsIn(['normal', 'important']) priority?: 'normal' | 'important';
  /** null / omitted = all staff */
  @IsOptional() @ValidateIf((_, v) => v !== null) @Type(() => Number) @IsInt() @Min(1) station_id?: number | null;
  @IsOptional() @Transform(toBool) @IsBoolean() pinned?: boolean;
  @IsOptional() @ValidateIf((_, v) => v !== null && v !== '') @Matches(/^\d{4}-\d{2}-\d{2}$/, { message: 'Expiry must be a date' }) expires_on?: string | null;
  @IsOptional() @Transform(toBool) @IsBoolean() is_active?: boolean;
}

export class UpdateStaffNoticeDto {
  @IsOptional() @IsString() @IsNotEmpty() @MaxLength(150) title?: string;
  @IsOptional() @IsString() @IsNotEmpty() @MaxLength(5000) body?: string;
  @IsOptional() @IsIn(['normal', 'important']) priority?: 'normal' | 'important';
  @IsOptional() @ValidateIf((_, v) => v !== null) @Type(() => Number) @IsInt() @Min(1) station_id?: number | null;
  @IsOptional() @Transform(toBool) @IsBoolean() pinned?: boolean;
  @IsOptional() @ValidateIf((_, v) => v !== null && v !== '') @Matches(/^\d{4}-\d{2}-\d{2}$/, { message: 'Expiry must be a date' }) expires_on?: string | null;
  @IsOptional() @Transform(toBool) @IsBoolean() is_active?: boolean;
}
