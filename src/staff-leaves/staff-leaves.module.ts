import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { StaffLeavesService } from './staff-leaves.service';
import { StaffLeavesController } from './staff-leaves.controller';
import { StaffLeave } from '../entities/staff-leave.entity';
import { LeaveType } from '../entities/leave-type.entity';
import { Staff } from '../entities/staff.entity';
import { CloudinaryModule } from '../cloudinary/cloudinary.module';

@Module({
  imports: [TypeOrmModule.forFeature([StaffLeave, LeaveType, Staff]), CloudinaryModule],
  controllers: [StaffLeavesController],
  providers: [StaffLeavesService],
  exports: [StaffLeavesService],
})
export class StaffLeavesModule {}
