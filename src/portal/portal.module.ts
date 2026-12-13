import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Staff } from '../entities/staff.entity';
import { Station } from '../entities/station.entity';
import { Shift } from '../entities/shift.entity';
import { AuthModule } from '../auth/auth.module';
import { CloudinaryModule } from '../cloudinary/cloudinary.module';
import { StaffLeavesModule } from '../staff-leaves/staff-leaves.module';
import { StaffNoticesModule } from '../staff-notices/staff-notices.module';
import { PortalController } from './portal.controller';
import { PortalService } from './portal.service';

@Module({
  imports: [TypeOrmModule.forFeature([Staff, Station, Shift]), AuthModule, CloudinaryModule, StaffLeavesModule, StaffNoticesModule],
  controllers: [PortalController],
  providers: [PortalService],
})
export class PortalModule {}
