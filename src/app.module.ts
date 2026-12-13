import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ThrottlerModule, ThrottlerGuard } from '@nestjs/throttler';
import { ScheduleModule } from '@nestjs/schedule';
import { SalesReportMailerModule } from './sales-report-mailer/sales-report-mailer.module';
import { APP_GUARD, APP_INTERCEPTOR, APP_FILTER } from '@nestjs/core';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { getDatabaseConfig } from './config/database.config';
import { AuthModule } from './auth/auth.module';
import { ChatModule } from './chat/chat.module';
import { NoticesModule } from './notices/notices.module';
import { CountriesModule } from './countries/countries.module';
import { StaffModule } from './staff/staff.module';
import { ProductsModule } from './products/products.module';
import { CategoriesModule } from './categories/categories.module';
import { BookingsModule } from './bookings/bookings.module';
import { RegionsModule } from './regions/regions.module';
import { StationsModule } from './stations/stations.module';
import { LpgLedgerModule } from './lpg-ledger/lpg-ledger.module';
import { StationTanksModule } from './station-tanks/station-tanks.module';
import { StationExpensesModule } from './station-expenses/station-expenses.module';
import { FuelPricesModule } from './fuel-prices/fuel-prices.module';
import { KeyAccountsModule } from './key-accounts/key-accounts.module';
import { KeyAccountLedgerModule } from './key-account-ledger/key-account-ledger.module';
import { VehiclesModule } from './vehicles/vehicles.module';
import { InventoryModule } from './inventory/inventory.module';
import { SalesModule } from './sales/sales.module';
import { ConversionsModule } from './conversions/conversions.module';
import { ConversionClientsModule } from './conversion-clients/conversion-clients.module';
import { ConversionVehiclesModule } from './conversion-vehicles/conversion-vehicles.module';
import { PartsModule } from './parts/parts.module';
import { PartCategoriesModule } from './part-categories/part-categories.module';
import { VendorsModule } from './vendors/vendors.module';
import { PartPurchaseOrdersModule } from './part-purchase-orders/part-purchase-orders.module';
import { StoresModule } from './stores/stores.module';
import { ServicesCatalogModule } from './services-catalog/services-catalog.module';
import { JobCardsModule } from './job-cards/job-cards.module';
import { VehicleInspectionsModule } from './vehicle-inspections/vehicle-inspections.module';
import { ChecklistTemplatesModule } from './checklist-templates/checklist-templates.module';
import { AppointmentsModule } from './appointments/appointments.module';
import { ShiftsModule } from './shifts/shifts.module';
import { StaffLeavesModule } from './staff-leaves/staff-leaves.module';
import { WorkCalendarModule } from './work-calendar/work-calendar.module';
import { HrRecordsModule } from './hr-records/hr-records.module';
import { StaffNoticesModule } from './staff-notices/staff-notices.module';
import { PortalModule } from './portal/portal.module';
import { SalesPostingsModule } from './sales-postings/sales-postings.module';
import { ExternalVehiclesModule } from './external-vehicles/external-vehicles.module';
import { GlobalAuthGuard } from './auth/global-auth.guard';
import { RolesGuard } from './auth/roles.guard';
import { AuditInterceptor } from './common/audit.interceptor';
import { AllExceptionsFilter } from './common/all-exceptions.filter';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: '.env',
    }),
    ThrottlerModule.forRoot([
      {
        ttl: 60000, // 1 minute
        limit: 100, // 100 requests per minute
      },
    ]),
    TypeOrmModule.forRootAsync({
      imports: [ConfigModule],
      useFactory: getDatabaseConfig,
      inject: [ConfigService],
    }),
    ScheduleModule.forRoot(),
    SalesReportMailerModule,
    AuthModule,
    ChatModule,
    NoticesModule,
    CountriesModule,
    StaffModule,
    ProductsModule,
    CategoriesModule,
    BookingsModule,
    RegionsModule,
    StationsModule,
    LpgLedgerModule,
    StationTanksModule,
    StationExpensesModule,
    FuelPricesModule,
    KeyAccountsModule,
    KeyAccountLedgerModule,
    VehiclesModule,
    InventoryModule,
    SalesModule,
    ConversionsModule,
    ConversionClientsModule,
    ConversionVehiclesModule,
    PartsModule,
    PartCategoriesModule,
    VendorsModule,
    PartPurchaseOrdersModule,
    StoresModule,
    ServicesCatalogModule,
    JobCardsModule,
    VehicleInspectionsModule,
    ChecklistTemplatesModule,
    AppointmentsModule,
    ShiftsModule,
    StaffLeavesModule,
    WorkCalendarModule,
    HrRecordsModule,
    StaffNoticesModule,
    PortalModule,
    SalesPostingsModule,
    ExternalVehiclesModule,
  ],
  controllers: [AppController],
  providers: [
    AppService,
    {
      provide: APP_GUARD,
      useClass: ThrottlerGuard,
    },
    {
      provide: APP_GUARD,
      useClass: GlobalAuthGuard,
    },
    {
      provide: APP_GUARD,
      useClass: RolesGuard,
    },
    {
      provide: APP_INTERCEPTOR,
      useClass: AuditInterceptor,
    },
    {
      provide: APP_FILTER,
      useClass: AllExceptionsFilter,
    },
  ],
})
export class AppModule {}
