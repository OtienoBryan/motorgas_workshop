import { Body, Controller, Delete, Get, Param, ParseIntPipe, Post, Put, Request, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { Roles } from '../auth/roles.decorator';
import { ADMIN_ROLES } from '../auth/admin-roles';
import { HR_ROLES } from '../auth/hr-access';
import { StaffNoticesService } from './staff-notices.service';
import { CreateStaffNoticeDto, UpdateStaffNoticeDto } from './staff-notices.dto';

/** Admin side of the staff notice board. Staff read notices through /api/portal/notices. */
@Controller('staff-notices')
@UseGuards(JwtAuthGuard)
export class StaffNoticesController {
  constructor(private readonly service: StaffNoticesService) {}

  @Get('permissions')
  permissions(@Request() req) {
    return { canManage: this.service.canManage(req.user) };
  }

  @Get()
  list(@Request() req) {
    return this.service.list(req.user);
  }

  @Post()
  create(@Body() dto: CreateStaffNoticeDto, @Request() req) {
    return this.service.create(dto, req.user);
  }

  @Put(':id')
  update(@Param('id', ParseIntPipe) id: number, @Body() dto: UpdateStaffNoticeDto, @Request() req) {
    return this.service.update(id, dto, req.user);
  }

  // Global default lets only admin roles DELETE; add the hr role, then the service checks access.
  @Roles(...ADMIN_ROLES, ...HR_ROLES)
  @Delete(':id')
  async remove(@Param('id', ParseIntPipe) id: number, @Request() req) {
    await this.service.remove(id, req.user);
    return { success: true };
  }
}
