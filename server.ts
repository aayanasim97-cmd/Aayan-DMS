import "dotenv/config";
import express from 'express';
import cors from 'cors';
import { PrismaBetterSqlite3 } from '@prisma/adapter-better-sqlite3';
import { PrismaClient } from '@prisma/client';

const app = express();

const adapter = new PrismaBetterSqlite3({
  url: process.env.DATABASE_URL || "file:C:/ProgramData/AayanDMS/data.db"
});
const prisma = new PrismaClient({ adapter });
const PORT = 3001;

app.use(cors());
app.use(express.json());

// Auto-seed database on startup
async function seedDatabase() {
  try {
    const companyCount = await prisma.company.count();
    if (companyCount === 0) {
      console.log('Seeding default Company...');
      await prisma.company.create({
        data: {
          id: 'c1',
          name: 'Aayan Distributors Pvt Ltd',
          address: 'Blue Area, Islamabad, Pakistan',
          phone: '+92 51 111 222 333',
        }
      });
    }

    const employeeCount = await prisma.employee.count();
    if (employeeCount === 0) {
      console.log('Seeding default Employees...');
      await prisma.employee.createMany({
        data: [
          { id: '1', firstName: 'Ahmad', lastName: 'Shah', role: 'Staff Coordinator', salary: 45000, companyId: 'c1' },
          { id: '2', firstName: 'Bilal', lastName: 'Naeem', role: 'Inventory Manager', salary: 50000, companyId: 'c1' },
          { id: '3', firstName: 'Tariq', lastName: 'Mahmood', role: 'Order Booker', salary: 35000, companyId: 'c1' },
          { id: '4', firstName: 'Muhammad', lastName: 'Rizwan', role: 'Logistics Driver', salary: 30000, companyId: 'c1' },
          { id: '5', firstName: 'Sufyan', lastName: 'Abbasi', role: 'Order Booker', salary: 35000, companyId: 'c1' },
          { id: '6', firstName: 'Kashif', lastName: 'Khan', role: 'Order Booker', salary: 35000, companyId: 'c1' },
        ]
      });
    }

    const userCount = await prisma.user.count();
    if (userCount === 0) {
      console.log('Seeding admin User...');
      await prisma.user.create({
        data: {
          id: 'u1',
          username: 'admin',
          passwordHash: 'admin_hash',
          role: 'ADMIN',
          employeeId: '1',
        }
      });
    }

    const productCount = await prisma.product.count();
    if (productCount === 0) {
      console.log('Seeding default Products...');
      await prisma.product.createMany({
        data: [
          { id: '1', name: 'Tapal Danedar Tea 400g', sku: 'TAP-400G', stock: 150, price: 580, batchNumber: 'B-TAP402', category: 'Tea', expiryDate: new Date('2027-06-30') },
          { id: '2', name: 'Nestle Fruita Vitals Mango 1L', sku: 'NES-MNG1L', stock: 85, price: 295, batchNumber: 'B-NES091', category: 'Juices', expiryDate: new Date('2026-12-15') },
          { id: '3', name: 'Peek Freans Sooper Biscuits', sku: 'BIS-SOP', stock: 320, price: 150, batchNumber: 'B-SOP552', category: 'Biscuits', expiryDate: new Date('2027-03-20') },
          { id: '4', name: 'National Tomato Ketchup 500g', sku: 'NAT-KET500', stock: 0, price: 280, batchNumber: 'B-NAT771', category: 'Sauces', expiryDate: new Date('2026-11-10') },
        ]
      });
    }

    const routeCount = await prisma.routeAllocation.count();
    if (routeCount === 0) {
      console.log('Seeding default Routes...');
      await prisma.routeAllocation.createMany({
        data: [
          { id: '1', bookerId: '3', bookerName: 'Tariq Mahmood', zone: 'Saddar Rawalpindi', routeDetails: 'Shop-to-shop booking in Saddar commercial market. Visit Al-Makkah Cash & Carry.', allocatedDate: new Date(), status: 'IN_PROGRESS' },
          { id: '2', bookerId: '5', bookerName: 'Sufyan Abbasi', zone: 'Blue Area Islamabad', routeDetails: 'Modern trade outlet booking at Blue Area. Target: 10 new orders.', allocatedDate: new Date(), status: 'ASSIGNED' },
          { id: '3', bookerId: '6', bookerName: 'Kashif Khan', zone: 'DHA Phase 6 Lahore', routeDetails: 'Retail routing in DHA Phase 6 block shops.', allocatedDate: new Date(), status: 'COMPLETED' },
        ]
      });
    }

    console.log('Database seeding verified successfully.');
  } catch (err) {
    console.error('Error seeding database:', err);
  }
}

// REST Sync endpoints
app.post('/api/sync/routes', async (req, res) => {
  const { id, bookerId, bookerName, zone, routeDetails, allocatedDate, status } = req.body;
  try {
    const record = await prisma.routeAllocation.upsert({
      where: { id },
      update: { status },
      create: { id, bookerId, bookerName, zone, routeDetails, allocatedDate: new Date(allocatedDate), status }
    });
    res.json({ success: true, record });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
});

app.post('/api/sync/products', async (req, res) => {
  const { id, name, sku, stock, batchNumber, expiryDate, price, category } = req.body;
  try {
    const record = await prisma.product.upsert({
      where: { id },
      update: { stock, price },
      create: { id, name, sku, stock, batchNumber, expiryDate: expiryDate ? new Date(expiryDate) : null, price, category }
    });
    res.json({ success: true, record });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
});

app.post('/api/sync/attendance', async (req, res) => {
  const { id, employeeId, date, clockIn, status } = req.body;
  try {
    const record = await prisma.attendance.upsert({
      where: { id },
      update: { status, clockIn: new Date(clockIn) },
      create: { id, employeeId, date: new Date(date), clockIn: new Date(clockIn), status }
    });
    res.json({ success: true, record });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
});

app.post('/api/sync/advances', async (req, res) => {
  const { id, employeeId, amount, date, reason, repaid } = req.body;
  try {
    const record = await prisma.salaryAdvance.upsert({
      where: { id },
      update: { repaid },
      create: { id, employeeId, amount, date: new Date(date), reason, repaid }
    });
    res.json({ success: true, record });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
});

app.post('/api/sync/expenses', async (req, res) => {
  const { id, vehicleNo, type, amount, date, description } = req.body;
  try {
    const record = await prisma.vehicleExpense.upsert({
      where: { id },
      update: { amount, description },
      create: { 
        id, 
        vehicleNo, 
        type, 
        amount, 
        date: new Date(date), 
        description,
        companyId: 'c1',
        userId: 'u1'
      }
    });
    res.json({ success: true, record });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
});

app.post('/api/sync/transactions', async (req, res) => {
  const { id, type, amount, description, date } = req.body;
  try {
    const record = await prisma.reserveTransaction.upsert({
      where: { id },
      update: { amount, description },
      create: {
        id,
        type,
        amount,
        description,
        date: new Date(date),
        companyId: 'c1',
        userId: 'u1'
      }
    });
    res.json({ success: true, record });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
});

app.listen(PORT, async () => {
  console.log(`Server running at http://localhost:${PORT}`);
  await seedDatabase();
});
