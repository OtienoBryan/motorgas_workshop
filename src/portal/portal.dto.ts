import { Type } from 'class-transformer';
import { IsEmail, IsInt, IsLatitude, IsLongitude, IsNotEmpty, IsOptional, IsString, Matches, MaxLength, Min } from 'class-validator';
import { PASSWORD_POLICY } from '../staff/dto/staff.dto';

export class PortalLoginDto {
  @IsString() @IsNotEmpty({ message: 'Email address is required' }) @MaxLength(255) @IsEmail({}, { message: 'Enter a valid email address' }) email: string;
  @IsString() @IsNotEmpty({ message: 'Password is required' }) @MaxLength(128) password: string;
}

export class PortalChangePasswordDto {
  @IsString() @IsNotEmpty({ message: 'Enter your current password' }) @MaxLength(128) current_password: string;
  @IsString()
  @Matches(PASSWORD_POLICY, { message: 'New password must be at least 8 characters with upper-case, lower-case and a number' })
  new_password: string;
}

/** Multipart form: leave_type_id, start_date, end_date, reason?, and an optional `attachment` file. */
export class PortalLeaveRequestDto {
  @Type(() => Number) @IsInt({ message: 'Choose a leave type' }) @Min(1, { message: 'Choose a leave type' }) leave_type_id: number;
  @Matches(/^\d{4}-\d{2}-\d{2}$/, { message: 'Choose a start date' }) start_date: string;
  @Matches(/^\d{4}-\d{2}-\d{2}$/, { message: 'Choose an end date' }) end_date: string;
  @IsOptional() @IsString() @MaxLength(500) reason?: string;
}

/**
 * Multipart form: `photo` (camera snapshot) + latitude + longitude (sent as strings, converted here).
 * Location and photo are required for self check-in / check-out (HR can still post manual attendance).
 */
export class PortalPunchDto {
  @Type(() => Number)
  @IsNotEmpty({ message: 'Your location is required. Allow location access and try again.' })
  @IsLatitude({ message: 'Your location is required. Allow location access and try again.' })
  latitude: number;

  @Type(() => Number)
  @IsNotEmpty({ message: 'Your location is required. Allow location access and try again.' })
  @IsLongitude({ message: 'Your location is required. Allow location access and try again.' })
  longitude: number;
}
