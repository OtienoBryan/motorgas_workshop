import { Controller, Post } from '@nestjs/common';
import { Roles } from '../auth/roles.decorator';
import { ADMIN_ROLES } from '../auth/admin-roles';
import { SalesReportMailerService } from './sales-report-mailer.service';

@Controller('sales/report/summary')
export class SalesReportMailerController {
  constructor(private readonly mailer: SalesReportMailerService) {}

  /** Send the daily sales summary email now (same email the 10:00 EAT job sends). */
  @Roles(...ADMIN_ROLES)
  @Post('email')
  async sendNow(): Promise<{ message: string; recipients: string[]; subject: string }> {
    const result = await this.mailer.sendSummaryEmail();
    return { message: 'Sales summary email sent', ...result };
  }
}
