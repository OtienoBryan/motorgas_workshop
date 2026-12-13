"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.AppModule = void 0;
const common_1 = require("@nestjs/common");
const config_1 = require("@nestjs/config");
const typeorm_1 = require("@nestjs/typeorm");
const throttler_1 = require("@nestjs/throttler");
const schedule_1 = require("@nestjs/schedule");
const sales_report_mailer_module_1 = require("./sales-report-mailer/sales-report-mailer.module");
const core_1 = require("@nestjs/core");
const app_controller_1 = require("./app.controller");
const app_service_1 = require("./app.service");
const database_config_1 = require("./config/database.config");
const auth_module_1 = require("./auth/auth.module");
const chat_module_1 = require("./chat/chat.module");
const notices_module_1 = require("./notices/notices.module");
const countries_module_1 = require("./countries/countries.module");
const staff_module_1 = require("./staff/staff.module");
const products_module_1 = require("./products/products.module");
const categories_module_1 = require("./categories/categories.module");
const bookings_module_1 = require("./bookings/bookings.module");
const regions_module_1 = require("./regions/regions.module");
const stations_module_1 = require("./stations/stations.module");
const lpg_ledger_module_1 = require("./lpg-ledger/lpg-ledger.module");
const station_tanks_module_1 = require("./station-tanks/station-tanks.module");
const station_expenses_module_1 = require("./station-expenses/station-expenses.module");
const fuel_prices_module_1 = require("./fuel-prices/fuel-prices.module");
const key_accounts_module_1 = require("./key-accounts/key-accounts.module");
const key_account_ledger_module_1 = require("./key-account-ledger/key-account-ledger.module");
const vehicles_module_1 = require("./vehicles/vehicles.module");
const inventory_module_1 = require("./inventory/inventory.module");
const sales_module_1 = require("./sales/sales.module");
const conversions_module_1 = require("./conversions/conversions.module");
const conversion_clients_module_1 = require("./conversion-clients/conversion-clients.module");
const conversion_vehicles_module_1 = require("./conversion-vehicles/conversion-vehicles.module");
const parts_module_1 = require("./parts/parts.module");
const part_categories_module_1 = require("./part-categories/part-categories.module");
const vendors_module_1 = require("./vendors/vendors.module");
const part_purchase_orders_module_1 = require("./part-purchase-orders/part-purchase-orders.module");
const stores_module_1 = require("./stores/stores.module");
const services_catalog_module_1 = require("./services-catalog/services-catalog.module");
const job_cards_module_1 = require("./job-cards/job-cards.module");
const vehicle_inspections_module_1 = require("./vehicle-inspections/vehicle-inspections.module");
const checklist_templates_module_1 = require("./checklist-templates/checklist-templates.module");
const appointments_module_1 = require("./appointments/appointments.module");
const shifts_module_1 = require("./shifts/shifts.module");
const staff_leaves_module_1 = require("./staff-leaves/staff-leaves.module");
const work_calendar_module_1 = require("./work-calendar/work-calendar.module");
const hr_records_module_1 = require("./hr-records/hr-records.module");
const staff_notices_module_1 = require("./staff-notices/staff-notices.module");
const portal_module_1 = require("./portal/portal.module");
const sales_postings_module_1 = require("./sales-postings/sales-postings.module");
const external_vehicles_module_1 = require("./external-vehicles/external-vehicles.module");
const global_auth_guard_1 = require("./auth/global-auth.guard");
const roles_guard_1 = require("./auth/roles.guard");
const audit_interceptor_1 = require("./common/audit.interceptor");
const all_exceptions_filter_1 = require("./common/all-exceptions.filter");
let AppModule = class AppModule {
};
exports.AppModule = AppModule;
exports.AppModule = AppModule = __decorate([
    (0, common_1.Module)({
        imports: [
            config_1.ConfigModule.forRoot({
                isGlobal: true,
                envFilePath: '.env',
            }),
            throttler_1.ThrottlerModule.forRoot([
                {
                    ttl: 60000,
                    limit: 100,
                },
            ]),
            typeorm_1.TypeOrmModule.forRootAsync({
                imports: [config_1.ConfigModule],
                useFactory: database_config_1.getDatabaseConfig,
                inject: [config_1.ConfigService],
            }),
            schedule_1.ScheduleModule.forRoot(),
            sales_report_mailer_module_1.SalesReportMailerModule,
            auth_module_1.AuthModule,
            chat_module_1.ChatModule,
            notices_module_1.NoticesModule,
            countries_module_1.CountriesModule,
            staff_module_1.StaffModule,
            products_module_1.ProductsModule,
            categories_module_1.CategoriesModule,
            bookings_module_1.BookingsModule,
            regions_module_1.RegionsModule,
            stations_module_1.StationsModule,
            lpg_ledger_module_1.LpgLedgerModule,
            station_tanks_module_1.StationTanksModule,
            station_expenses_module_1.StationExpensesModule,
            fuel_prices_module_1.FuelPricesModule,
            key_accounts_module_1.KeyAccountsModule,
            key_account_ledger_module_1.KeyAccountLedgerModule,
            vehicles_module_1.VehiclesModule,
            inventory_module_1.InventoryModule,
            sales_module_1.SalesModule,
            conversions_module_1.ConversionsModule,
            conversion_clients_module_1.ConversionClientsModule,
            conversion_vehicles_module_1.ConversionVehiclesModule,
            parts_module_1.PartsModule,
            part_categories_module_1.PartCategoriesModule,
            vendors_module_1.VendorsModule,
            part_purchase_orders_module_1.PartPurchaseOrdersModule,
            stores_module_1.StoresModule,
            services_catalog_module_1.ServicesCatalogModule,
            job_cards_module_1.JobCardsModule,
            vehicle_inspections_module_1.VehicleInspectionsModule,
            checklist_templates_module_1.ChecklistTemplatesModule,
            appointments_module_1.AppointmentsModule,
            shifts_module_1.ShiftsModule,
            staff_leaves_module_1.StaffLeavesModule,
            work_calendar_module_1.WorkCalendarModule,
            hr_records_module_1.HrRecordsModule,
            staff_notices_module_1.StaffNoticesModule,
            portal_module_1.PortalModule,
            sales_postings_module_1.SalesPostingsModule,
            external_vehicles_module_1.ExternalVehiclesModule,
        ],
        controllers: [app_controller_1.AppController],
        providers: [
            app_service_1.AppService,
            {
                provide: core_1.APP_GUARD,
                useClass: throttler_1.ThrottlerGuard,
            },
            {
                provide: core_1.APP_GUARD,
                useClass: global_auth_guard_1.GlobalAuthGuard,
            },
            {
                provide: core_1.APP_GUARD,
                useClass: roles_guard_1.RolesGuard,
            },
            {
                provide: core_1.APP_INTERCEPTOR,
                useClass: audit_interceptor_1.AuditInterceptor,
            },
            {
                provide: core_1.APP_FILTER,
                useClass: all_exceptions_filter_1.AllExceptionsFilter,
            },
        ],
    })
], AppModule);
//# sourceMappingURL=app.module.js.map