import { SalesReportMailerService } from './sales-report-mailer.service';
export declare class SalesReportMailerController {
    private readonly mailer;
    constructor(mailer: SalesReportMailerService);
    sendNow(): Promise<{
        message: string;
        recipients: string[];
        subject: string;
    }>;
}
