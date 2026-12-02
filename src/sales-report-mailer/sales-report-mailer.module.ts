import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Sale } from '../entities/sale.entity';
import { Station } from '../entities/station.entity';
import { SalesReportMailerService } from './sales-report-mailer.service';
import { SalesReportMailerController } from './sales-report-mailer.controller';

@Module({
  imports: [TypeOrmModule.forFeature([Sale, Station])],
  controllers: [SalesReportMailerController],
  providers: [SalesReportMailerService],
})
export class SalesReportMailerModule {}
