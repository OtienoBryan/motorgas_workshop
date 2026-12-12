import { Body, Controller, Get, Param, ParseIntPipe, Patch, Post, Put, Query, Request, UseGuards } from '@nestjs/common';
import { StaffLeavesService } from './staff-leaves.service';
import { StaffLeave } from '../entities/staff-leave.entity';
import { LeaveType } from '../entities/leave-type.entity';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { CreateLeaveTypeDto, CreateStaffLeaveDto, UpdateLeaveTypeDto, UpdateStaffLeaveStatusDto } from './dto/staff-leave.dto';

@Controller('staff-leaves')
@UseGuards(JwtAuthGuard)
export class StaffLeavesController {
  constructor(private readonly staffLeavesService: StaffLeavesService) {}

  @Get()
  async findAll(
    @Query('staffId') staffId?: string,
    @Query('startDate') startDate?: string,
    @Query('endDate') endDate?: string,
    @Query('status') status?: string,
  ): Promise<StaffLeave[]> {
    return this.staffLeavesService.findAll({
      staffId: staffId ? parseInt(staffId, 10) : undefined,
      startDate,
      endDate,
      status: status && ['pending', 'approved', 'rejected', 'cancelled'].includes(status) ? status : undefined,
    });
  }

  /** ?all=1 also returns inactive types (settings page). */
  @Get('types')
  findTypes(@Query('all') all?: string): Promise<LeaveType[]> {
    return this.staffLeavesService.findTypes(all === '1' || all === 'true');
  }

  @Post('types')
  createType(@Body() dto: CreateLeaveTypeDto, @Request() req): Promise<LeaveType> {
    return this.staffLeavesService.createType(dto, req.user);
  }

  @Put('types/:id')
  updateType(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateLeaveTypeDto,
    @Request() req,
  ): Promise<LeaveType> {
    return this.staffLeavesService.updateType(id, dto, req.user);
  }

  /** Lets the UI know whether to show Approve / Reject for the logged-in user. */
  @Get('permissions')
  permissions(@Request() req): { canApprove: boolean; canManageTypes: boolean; exec: boolean; mgmt: boolean; userId: number } {
    const slots = this.staffLeavesService.approverSlots(req.user);
    return {
      canApprove: slots.exec || slots.mgmt,
      canManageTypes: this.staffLeavesService.canManageTypes(req.user),
      ...slots,
      userId: Number(req.user?.sub),
    };
  }

  /** Signed link to the leave's attachment (HR / approvers). */
  @Get(':id/attachment')
  attachment(@Param('id', ParseIntPipe) id: number, @Request() req) {
    return this.staffLeavesService.attachmentLink(id, req.user);
  }

  @Post()
  create(@Body() dto: CreateStaffLeaveDto): Promise<StaffLeave> {
    return this.staffLeavesService.create(dto);
  }

  @Patch(':id/status')
  updateStatus(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateStaffLeaveStatusDto,
    @Request() req,
  ): Promise<StaffLeave> {
    return this.staffLeavesService.updateStatus(id, dto.status, req.user);
  }
}
