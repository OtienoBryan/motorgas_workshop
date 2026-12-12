import { DataSource, Repository } from 'typeorm';
import { StaffContract } from '../entities/staff-contract.entity';
import { EmployeeDocument } from '../entities/employee-document.entity';
import { Staff } from '../entities/staff.entity';
import { HrAuthUser } from '../auth/hr-access';
import { CreateContractDto, ProbationActionDto, RenewContractDto, UpdateContractDto } from './hr-records.dto';
export type ContractView = Omit<StaffContract, 'staff'> & {
    staff_name: string | null;
    staff_role: string | null;
    staff_active: boolean;
    days_to_end: number | null;
    days_to_probation_end: number | null;
};
export declare class StaffContractsService {
    private repo;
    private docRepo;
    private staffRepo;
    private dataSource;
    constructor(repo: Repository<StaffContract>, docRepo: Repository<EmployeeDocument>, staffRepo: Repository<Staff>, dataSource: DataSource);
    private assertCanView;
    private assertCanEdit;
    private view;
    private checkDates;
    private checkDocument;
    private getOr404;
    findAll(user: HrAuthUser, opts?: {
        staffId?: number;
        history?: boolean;
    }): Promise<ContractView[]>;
    staffWithoutContract(user: HrAuthUser): Promise<{
        id: number;
        name: string;
        role: string;
    }[]>;
    alerts(user: HrAuthUser, days?: number): Promise<{
        expiring: ContractView[];
        probation: ContractView[];
    }>;
    create(dto: CreateContractDto, user: HrAuthUser): Promise<ContractView>;
    update(id: number, dto: UpdateContractDto, user: HrAuthUser): Promise<ContractView>;
    probation(id: number, dto: ProbationActionDto, user: HrAuthUser): Promise<ContractView>;
    renew(id: number, dto: RenewContractDto, user: HrAuthUser): Promise<ContractView>;
}
