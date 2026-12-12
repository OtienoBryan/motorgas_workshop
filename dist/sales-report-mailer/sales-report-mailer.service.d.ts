import { Repository } from 'typeorm';
import { Sale } from '../entities/sale.entity';
import { Station } from '../entities/station.entity';
export declare class SalesReportMailerService {
    private readonly saleRepo;
    private readonly stationRepo;
    private readonly logger;
    constructor(saleRepo: Repository<Sale>, stationRepo: Repository<Station>);
    handleDailyCron(): Promise<void>;
    sendSummaryEmail(): Promise<{
        recipients: string[];
        subject: string;
    }>;
    private summarise;
    private renderHtml;
    private sendEmail;
}
