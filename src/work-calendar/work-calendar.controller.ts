import { Body, Controller, Delete, Get, Param, ParseIntPipe, Post, Put, Query, Request, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { HR_ROLES, isHrAdmin } from '../auth/hr-access';
import { ADMIN_ROLES } from '../auth/admin-roles';
import { WorkCalendarService } from './work-calendar.service';
import { CreateHolidayDto, RestDaysDto, StaffRestDaysDto } from './work-calendar.dto';
import { Roles } from '../auth/roles.decorator';

@Controller('work-calendar')
@UseGuards(JwtAuthGuard)
export class WorkCalendarController {
  constructor(private readonly service: WorkCalendarService) {}

  /** Lets the UI know whether to show edit controls. */
  @Get('permissions')
  permissions(@Request() req): { canEdit: boolean } {
    return { canEdit: isHrAdmin(req.user) };
  }

  /** ?from=YYYY-MM-DD&to=YYYY-MM-DD (both optional). */
  @Get('holidays')
  holidays(@Query('from') from?: string, @Query('to') to?: string) {
    const ok = (v?: string) => (v && /^\d{4}-\d{2}-\d{2}$/.test(v) ? v : undefined);
    return this.service.findHolidays(ok(from), ok(to));
  }

  @Post('holidays')
  addHoliday(@Body() dto: CreateHolidayDto, @Request() req) {
    return this.service.addHoliday(dto.date, dto.name, req.user);
  }

  @Post('holidays/kenya/:year')
  addKenyan(@Param('year', ParseIntPipe) year: number, @Request() req) {
    return this.service.addKenyanHolidays(year, req.user);
  }

  // The global default lets only admin roles DELETE; the hr role is added here,
  // and the service then narrows it to HR admins (hr role or LEAVE_APPROVER_IDS).
  @Roles(...ADMIN_ROLES, ...HR_ROLES)
  @Delete('holidays/:id')
  async removeHoliday(@Param('id', ParseIntPipe) id: number, @Request() req) {
    await this.service.removeHoliday(id, req.user);
    return { message: 'Holiday removed' };
  }

  @Get('rest-days')
  restDays() {
    return this.service.getRestDays();
  }

  @Put('rest-days/default')
  setDefault(@Body() dto: RestDaysDto, @Request() req) {
    return this.service.setDefaultRestDays(dto.days, dto.half_days ?? [], req.user);
  }

  @Put('rest-days/staff/:staffId')
  setStaff(@Param('staffId', ParseIntPipe) staffId: number, @Body() dto: StaffRestDaysDto, @Request() req) {
    return this.service.setStaffRestDays(staffId, dto.days ?? null, dto.half_days ?? [], req.user);
  }
}
