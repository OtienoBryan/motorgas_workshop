import {
  Body, Controller, Delete, Get, Param, ParseIntPipe, Patch, Post, Put, Query, Request, UploadedFile, UseGuards, UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { Roles } from '../auth/roles.decorator';
import { ADMIN_ROLES } from '../auth/admin-roles';
import { canViewHrRecords, HR_ROLES, isHrAdmin } from '../auth/hr-access';
import { EmployeeDocumentsService, MAX_DOCUMENT_BYTES } from './employee-documents.service';
import { StaffContractsService } from './staff-contracts.service';
import { CreateContractDto, ProbationActionDto, RenewContractDto, UpdateContractDto, UpdateDocumentDto, UploadDocumentDto } from './hr-records.dto';

const optInt = (v?: string) => (v && /^\d+$/.test(v) ? Number(v) : undefined);
const days = (v?: string) => Math.min(Math.max(optInt(v) ?? 30, 1), 365);

@Controller('employee-documents')
@UseGuards(JwtAuthGuard)
export class EmployeeDocumentsController {
  constructor(private readonly service: EmployeeDocumentsService) {}

  @Get('permissions')
  permissions(@Request() req) {
    return { canView: canViewHrRecords(req.user), canEdit: isHrAdmin(req.user) };
  }

  @Get()
  findAll(@Request() req, @Query('staffId') staffId?: string) {
    return this.service.findAll(req.user, optInt(staffId));
  }

  @Get('expiring')
  expiring(@Request() req, @Query('days') d?: string) {
    return this.service.expiring(req.user, days(d));
  }

  /** Multipart: file + staff_id, doc_type, title, expiry_date?, notes? */
  @Post()
  @UseInterceptors(FileInterceptor('file', { limits: { fileSize: MAX_DOCUMENT_BYTES, files: 1 } }))
  upload(@UploadedFile() file: Express.Multer.File, @Body() dto: UploadDocumentDto, @Request() req) {
    return this.service.upload(file, dto, req.user);
  }

  /** Multipart: any of doc_type, title, expiry_date, notes; optional file replaces the current one. */
  @Put(':id')
  @UseInterceptors(FileInterceptor('file', { limits: { fileSize: MAX_DOCUMENT_BYTES, files: 1 } }))
  update(@Param('id', ParseIntPipe) id: number, @UploadedFile() file: Express.Multer.File | undefined, @Body() dto: UpdateDocumentDto, @Request() req) {
    return this.service.update(id, file, dto, req.user);
  }

  /** Returns a signed link valid for 5 minutes. ?download=1 forces a download instead of opening inline. */
  @Get(':id/link')
  link(@Param('id', ParseIntPipe) id: number, @Query('download') download: string | undefined, @Request() req) {
    return this.service.downloadUrl(id, req.user, download === '1');
  }

  // Global default lets only admin roles DELETE; add the hr role, then the service narrows to HR admins.
  @Roles(...ADMIN_ROLES, ...HR_ROLES)
  @Delete(':id')
  async remove(@Param('id', ParseIntPipe) id: number, @Request() req) {
    await this.service.remove(id, req.user);
    return { message: 'Document deleted' };
  }
}

@Controller('staff-contracts')
@UseGuards(JwtAuthGuard)
export class StaffContractsController {
  constructor(private readonly service: StaffContractsService) {}

  /** ?staffId= for one person; ?history=1 to include renewed / ended contracts. */
  @Get()
  findAll(@Request() req, @Query('staffId') staffId?: string, @Query('history') history?: string) {
    return this.service.findAll(req.user, { staffId: optInt(staffId), history: history === '1' });
  }

  @Get('without-contract')
  without(@Request() req) {
    return this.service.staffWithoutContract(req.user);
  }

  @Get('alerts')
  alerts(@Request() req, @Query('days') d?: string) {
    return this.service.alerts(req.user, days(d));
  }

  @Post()
  create(@Body() dto: CreateContractDto, @Request() req) {
    return this.service.create(dto, req.user);
  }

  @Put(':id')
  update(@Param('id', ParseIntPipe) id: number, @Body() dto: UpdateContractDto, @Request() req) {
    return this.service.update(id, dto, req.user);
  }

  @Patch(':id/probation')
  probation(@Param('id', ParseIntPipe) id: number, @Body() dto: ProbationActionDto, @Request() req) {
    return this.service.probation(id, dto, req.user);
  }

  @Post(':id/renew')
  renew(@Param('id', ParseIntPipe) id: number, @Body() dto: RenewContractDto, @Request() req) {
    return this.service.renew(id, dto, req.user);
  }
}
