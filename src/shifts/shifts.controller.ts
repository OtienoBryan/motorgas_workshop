import { Body, Controller, Get, Param, ParseIntPipe, Patch, Post, Query, Request, UseGuards } from '@nestjs/common';
import { ShiftsService } from './shifts.service';
import { Shift } from '../entities/shift.entity';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { ManualCheckInDto, ManualCheckOutDto } from './dto/manual-attendance.dto';

@Controller('shifts')
@UseGuards(JwtAuthGuard)
export class ShiftsController {
  constructor(private readonly shiftsService: ShiftsService) {}

  @Get()
  async findAll(
    @Query('stationId') stationId?: string,
    @Query('startDate') startDate?: string,
    @Query('endDate') endDate?: string,
  ): Promise<Shift[]> {
    return this.shiftsService.findAll({
      stationId: stationId ? parseInt(stationId, 10) : undefined,
      startDate,
      endDate,
    });
  }

  /** Post a check-in on behalf of a staff member (check-out is posted later). */
  @Post('manual')
  manualCheckIn(@Body() dto: ManualCheckInDto, @Request() req): Promise<Shift> {
    return this.shiftsService.manualCheckIn(dto, req.user);
  }

  /** Post the check-out for an open shift. */
  @Patch(':id/checkout')
  manualCheckOut(@Param('id', ParseIntPipe) id: number, @Body() dto: ManualCheckOutDto): Promise<Shift> {
    return this.shiftsService.manualCheckOut(id, dto);
  }
}
