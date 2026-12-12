import { TypeOrmModuleOptions } from '@nestjs/typeorm';
import { ConfigService } from '@nestjs/config';
import { Staff, Department, ChatRoom, ChatMessage, Notice, Country, SalesRep, Region, Route, LoginHistory, Station, FuelPrice } from '../entities';
import { Client } from '../entities/client.entity';
import { Product } from '../entities/product.entity';
import { Category } from '../entities/category.entity';
import { Aircraft } from '../entities/aircraft.entity';
import { Destination } from '../entities/destination.entity';
import { FlightSeries } from '../entities/flight-series.entity';
import { SeatReservation } from '../entities/seat-reservation.entity';
import { Passenger } from '../entities/passenger.entity';
import { Booking } from '../entities/booking.entity';
import { BookingPassenger } from '../entities/booking-passenger.entity';
import { ClientLedger } from '../entities/client-ledger.entity';
import { SalesOrder } from '../entities/sales-order.entity';
import { SalesOrderItem } from '../entities/sales-order-item.entity';
import { Supplier } from '../entities/supplier.entity';
import { PurchaseOrder } from '../entities/purchase-order.entity';
import { PurchaseOrderItem } from '../entities/purchase-order-item.entity';
import { Task } from '../entities/task.entity';
import { Crew } from '../entities/crew.entity';
import { KeyAccount } from '../entities/key-account.entity';
import { KeyAccountLedger } from '../entities/key-account-ledger.entity';
import { Vehicle } from '../entities/vehicle.entity';
import { Inventory } from '../entities/inventory.entity';
import { InventoryLedger } from '../entities/inventory-ledger.entity';
import { Sale } from '../entities/sale.entity';
import { Conversion } from '../entities/conversion.entity';
import { ConversionClient } from '../entities/conversion-client.entity';
import { ConversionVehicle } from '../entities/conversion-vehicle.entity';
import { Part } from '../entities/part.entity';
import { PartInventory } from '../entities/part-inventory.entity';
import { PartCategory } from '../entities/part-category.entity';
import { Vendor } from '../entities/vendor.entity';
import { VendorLedger } from '../entities/vendor-ledger.entity';
import { PartPurchaseOrder } from '../entities/part-purchase-order.entity';
import { PartPurchaseOrderItem } from '../entities/part-purchase-order-item.entity';
import { Store } from '../entities/store.entity';
import { Service } from '../entities/service.entity';
import { JobCard } from '../entities/job-card.entity';
import { JobCardItem } from '../entities/job-card-item.entity';
import { JobCardPayment } from '../entities/job-card-payment.entity';
import { VehicleInspection } from '../entities/vehicle-inspection.entity';
import { ChecklistTemplate } from '../entities/checklist-template.entity';
import { Appointment } from '../entities/appointment.entity';
import { Shift } from '../entities/shift.entity';
import { StaffLeave } from '../entities/staff-leave.entity';
import { LeaveType } from '../entities/leave-type.entity';
import { HrSetting, PublicHoliday, StaffRestDay } from '../entities/work-calendar.entity';
import { EmployeeDocument } from '../entities/employee-document.entity';
import { StaffContract } from '../entities/staff-contract.entity';
import { SalesPosting } from '../entities/sales-posting.entity';
import { StationLpgLedger } from '../entities/station-lpg-ledger.entity';
import { StationTank } from '../entities/station-tank.entity';
import { StationExpense } from '../entities/station-expense.entity';
import { ExternalVehicle } from '../entities/external-vehicle.entity';
import { ExternalVehicleOwner } from '../entities/external-vehicle-owner.entity';

export const getDatabaseConfig = (configService: ConfigService): TypeOrmModuleOptions => ({
  type: 'mysql',
  host: configService.get<string>('DB_HOST'),
  port: configService.get<number>('DB_PORT'),
  username: configService.get<string>('DB_USERNAME'),
  password: configService.get<string>('DB_PASSWORD'),
  database: configService.get<string>('DB_DATABASE'),
      entities: [Staff, Department, ChatRoom, ChatMessage, Notice, Country, SalesRep, Region, Route, LoginHistory, Station, FuelPrice, Client, Product, Category, Aircraft, Destination, FlightSeries, SeatReservation, Passenger, Booking, BookingPassenger, ClientLedger, SalesOrder, SalesOrderItem, Supplier, PurchaseOrder, PurchaseOrderItem, Task, Crew, KeyAccount, KeyAccountLedger, Vehicle, Inventory, InventoryLedger, Sale, Conversion, ConversionClient, ConversionVehicle, Part, PartInventory, PartCategory, Vendor, VendorLedger, PartPurchaseOrder, PartPurchaseOrderItem, Store, Service, JobCard, JobCardItem, JobCardPayment, VehicleInspection, ChecklistTemplate, Appointment, Shift, StaffLeave, LeaveType, PublicHoliday, StaffRestDay, HrSetting, EmployeeDocument, StaffContract, SalesPosting, StationLpgLedger, StationTank, StationExpense, ExternalVehicle, ExternalVehicleOwner],
  // Encrypt the DB connection when DB_SSL=true (managed/remote MySQL)
  ssl: configService.get<string>('DB_SSL') === 'true'
    ? { rejectUnauthorized: configService.get<string>('DB_SSL_REJECT_UNAUTHORIZED') !== 'false' }
    : undefined,
  synchronize: false, // Disabled to avoid schema conflicts
  logging: ['error'], // Only log query errors — logging every query slows requests down
  extra: {
    connectionLimit: 10,
    // Keep pooled connections alive so requests don't pay TCP+TLS setup to the remote DB
    enableKeepAlive: true,
    keepAliveInitialDelay: 10000,
  },
  migrations: [__dirname + '/../migrations/*{.ts,.js}'],
  migrationsRun: false,
});
