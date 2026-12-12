import { Type } from 'class-transformer';
import { IsIn, IsInt, IsNotEmpty, IsOptional, IsString, Matches, MaxLength, Min, ValidateIf } from 'class-validator';
import { CONTRACT_STATUSES, CONTRACT_TYPES } from '../entities/staff-contract.entity';

export const DOC_TYPES = [
  'national_id', 'kra_pin', 'sha', 'nssf', 'cv', 'certificate', 'contract',
  'offer_letter', 'licence', 'medical', 'other',
] as const;

const DATE = /^\d{4}-\d{2}-\d{2}$/;
const DATE_MSG = 'must be a date (YYYY-MM-DD)';

/** Multipart form fields sent with the file (all strings on the wire). */
export class UploadDocumentDto {
  @Type(() => Number) @IsInt() @Min(1) staff_id: number;
  @IsIn(DOC_TYPES as unknown as string[]) doc_type: string;
  @IsString() @IsNotEmpty() @MaxLength(150) title: string;
  @IsOptional() @ValidateIf((_, v) => v !== '') @Matches(DATE, { message: `expiry_date ${DATE_MSG}` }) expiry_date?: string;
  @IsOptional() @IsString() @MaxLength(500) notes?: string;
}

/** Multipart edit: every field optional; send expiry_date / notes as '' to clear them. A file replaces the current one. */
export class UpdateDocumentDto {
  @IsOptional() @IsIn(DOC_TYPES as unknown as string[]) doc_type?: string;
  @IsOptional() @IsString() @IsNotEmpty() @MaxLength(150) title?: string;
  @IsOptional() @ValidateIf((_, v) => v !== '') @Matches(DATE, { message: `expiry_date ${DATE_MSG}` }) expiry_date?: string;
  @IsOptional() @IsString() @MaxLength(500) notes?: string;
}

export class CreateContractDto {
  @IsInt() @Min(1) staff_id: number;
  @IsIn(CONTRACT_TYPES as unknown as string[]) contract_type: string;
  @Matches(DATE, { message: `start_date ${DATE_MSG}` }) start_date: string;
  @IsOptional() @ValidateIf((_, v) => v !== null) @Matches(DATE, { message: `end_date ${DATE_MSG}` }) end_date?: string | null;
  /** Probation length in months from the start date (0 / omitted = none). Ignored if probation_end_date is given. */
  @IsOptional() @IsInt() @Min(0) probation_months?: number;
  @IsOptional() @ValidateIf((_, v) => v !== null) @Matches(DATE, { message: `probation_end_date ${DATE_MSG}` }) probation_end_date?: string | null;
  @IsOptional() @IsString() @MaxLength(1000) notes?: string;
  @IsOptional() @ValidateIf((_, v) => v !== null) @IsInt() document_id?: number | null;
}

export class UpdateContractDto {
  @IsOptional() @IsIn(CONTRACT_TYPES as unknown as string[]) contract_type?: string;
  @IsOptional() @Matches(DATE, { message: `start_date ${DATE_MSG}` }) start_date?: string;
  @IsOptional() @ValidateIf((_, v) => v !== null) @Matches(DATE, { message: `end_date ${DATE_MSG}` }) end_date?: string | null;
  @IsOptional() @ValidateIf((_, v) => v !== null) @Matches(DATE, { message: `probation_end_date ${DATE_MSG}` }) probation_end_date?: string | null;
  @IsOptional() @IsIn(CONTRACT_STATUSES as unknown as string[]) status?: string;
  @IsOptional() @IsString() @MaxLength(1000) notes?: string;
  @IsOptional() @ValidateIf((_, v) => v !== null) @IsInt() document_id?: number | null;
}

export class ProbationActionDto {
  @IsIn(['confirm', 'extend', 'fail']) action: 'confirm' | 'extend' | 'fail';
  /** Required for 'extend'. */
  @IsOptional() @Matches(DATE, { message: `new_end_date ${DATE_MSG}` }) new_end_date?: string;
  @IsOptional() @IsString() @MaxLength(500) note?: string;
}

export class RenewContractDto {
  @IsIn(CONTRACT_TYPES as unknown as string[]) contract_type: string;
  @Matches(DATE, { message: `start_date ${DATE_MSG}` }) start_date: string;
  @IsOptional() @ValidateIf((_, v) => v !== null) @Matches(DATE, { message: `end_date ${DATE_MSG}` }) end_date?: string | null;
  @IsOptional() @IsString() @MaxLength(1000) notes?: string;
}
