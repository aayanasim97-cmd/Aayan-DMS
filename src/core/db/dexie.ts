import Dexie, { type Table } from 'dexie';

export interface LocalSalesLog {
  id?: string;
  orderBookerId: string;
  amount: number;
  details?: string;
  status: 'PENDING' | 'SYNCED';
  date: Date;
  syncedAt?: Date;
}

export interface LocalAttendance {
  id?: string;
  employeeId: string;
  employeeName: string;
  date: Date;
  clockIn: Date;
  clockOut?: Date;
  status: 'PRESENT' | 'ABSENT' | 'LATE' | 'LEAVE';
  synced: boolean;
}

export interface LocalSalaryAdvance {
  id?: string;
  employeeId: string;
  employeeName: string;
  amount: number;
  date: Date;
  reason?: string;
  repaid: boolean;
  synced: boolean;
}

export interface LocalVehicleExpense {
  id?: string;
  vehicleNo: string;
  type: 'FUEL' | 'MAINTENANCE' | 'LOGISTICS';
  amount: number;
  date: Date;
  description?: string;
  synced: boolean;
}

export interface LocalReserveTransaction {
  id?: string;
  type: 'DEPOSIT' | 'WITHDRAWAL';
  amount: number;
  description: string;
  date: Date;
  synced: boolean;
}

export interface LocalProduct {
  id?: string;
  name: string;
  sku: string;
  stock: number;
  batchNumber: string;
  expiryDate?: Date;
  price: number;
  category: string;
  synced: boolean;
}

export interface LocalBooker {
  id?: string;
  name: string;
  divisionId: string;
  phone: string;
  status: 'ACTIVE' | 'OFFLINE';
  lastHeartbeat: Date;
  synced: boolean;
}

export interface LocalRoute {
  id?: string;
  bookerId: string;
  bookerName: string;
  zone: string;
  routeDetails: string;
  allocatedDate: Date;
  status: 'ASSIGNED' | 'IN_PROGRESS' | 'COMPLETED';
  synced: boolean;
}

class DMSDatabase extends Dexie {
  salesLogs!: Table<LocalSalesLog>;
  attendance!: Table<LocalAttendance>;
  salaryAdvances!: Table<LocalSalaryAdvance>;
  vehicleExpenses!: Table<LocalVehicleExpense>;
  reserveTransactions!: Table<LocalReserveTransaction>;
  products!: Table<LocalProduct>;
  bookers!: Table<LocalBooker>;
  routes!: Table<LocalRoute>;

  constructor() {
    super('DMSDatabase');
    this.version(5).stores({
      salesLogs: '++id, orderBookerId, status, date',
      attendance: '++id, employeeId, date, status, synced',
      salaryAdvances: '++id, employeeId, repaid, synced',
      vehicleExpenses: '++id, vehicleNo, type, date, synced',
      reserveTransactions: '++id, type, date, synced',
      products: '++id, sku, category, synced',
      bookers: '++id, divisionId, status, synced',
      routes: '++id, bookerId, status, synced',
    });
  }
}

export const db = new DMSDatabase();
