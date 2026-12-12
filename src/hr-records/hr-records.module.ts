import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { EmployeeDocument } from '../entities/employee-document.entity';
import { StaffContract } from '../entities/staff-contract.entity';
import { Staff } from '../entities/staff.entity';
import { CloudinaryModule } from '../cloudinary/cloudinary.module';
import { EmployeeDocumentsController, StaffContractsController } from './hr-records.controller';
import { EmployeeDocumentsService } from './employee-documents.service';
import { StaffContractsService } from './staff-contracts.service';

@Module({
  imports: [TypeOrmModule.forFeature([EmployeeDocument, StaffContract, Staff]), CloudinaryModule],
  controllers: [EmployeeDocumentsController, StaffContractsController],
  providers: [EmployeeDocumentsService, StaffContractsService],
})
export class HrRecordsModule {}
