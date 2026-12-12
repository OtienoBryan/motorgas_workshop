import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { HrSetting, PublicHoliday, StaffRestDay } from '../entities/work-calendar.entity';
import { Staff } from '../entities/staff.entity';
import { WorkCalendarController } from './work-calendar.controller';
import { WorkCalendarService } from './work-calendar.service';

@Module({
  imports: [TypeOrmModule.forFeature([PublicHoliday, StaffRestDay, HrSetting, Staff])],
  controllers: [WorkCalendarController],
  providers: [WorkCalendarService],
})
export class WorkCalendarModule {}
