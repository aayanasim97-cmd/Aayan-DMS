import { useEffect } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { useSyncStore } from '../../store/useSyncStore';
import { useOnlineStatus } from '../../hooks/useOnlineStatus';
import { db } from '../db/dexie';

const API_BASE = 'http://localhost:3001/api';

export function useSyncEngine() {
  const isOnline = useOnlineStatus();
  const { 
    isSyncing,
    isSandboxMode,
    setOnlineStatus, 
    setSyncingStatus, 
    setSandboxMode,
    setPendingSyncCount,
    setLastSyncedAt
  } = useSyncStore();

  // Watch for any changes in the local IndexedDB tables
  const unsyncedAttendance = useLiveQuery(() => db.attendance.filter(a => !a.synced).toArray()) || [];
  const unsyncedAdvances = useLiveQuery(() => db.salaryAdvances.filter(a => !a.synced).toArray()) || [];
  const unsyncedExpenses = useLiveQuery(() => db.vehicleExpenses.filter(a => !a.synced).toArray()) || [];
  const unsyncedTransactions = useLiveQuery(() => db.reserveTransactions.filter(a => !a.synced).toArray()) || [];
  const unsyncedProducts = useLiveQuery(() => db.products.filter(p => !p.synced).toArray()) || [];
  const unsyncedRoutes = useLiveQuery(() => db.routes.filter(r => !r.synced).toArray()) || [];

  const totalUnsynced = 
    unsyncedAttendance.length + 
    unsyncedAdvances.length + 
    unsyncedExpenses.length + 
    unsyncedTransactions.length +
    unsyncedProducts.length +
    unsyncedRoutes.length;

  // Proactive Backend Connectivity Probe (Runs on Vercel deployment checks)
  useEffect(() => {
    async function probeBackend() {
      try {
        // Send a lightweight connectivity check
        await fetch(`${API_BASE}/sync/attendance`, { method: 'OPTIONS' });
        setSandboxMode(false);
      } catch (err) {
        // Local database sync endpoints are down/unreachable
        setSandboxMode(true);
      }
    }
    probeBackend();

    // Re-check every 15s to auto-sync if local server starts later
    const interval = setInterval(probeBackend, 15000);
    return () => clearInterval(interval);
  }, [setSandboxMode]);

  // Sync online status to store
  useEffect(() => {
    setOnlineStatus(isOnline);
  }, [isOnline, setOnlineStatus]);

  // Keep track of pending sync count
  useEffect(() => {
    setPendingSyncCount(totalUnsynced);
  }, [totalUnsynced, setPendingSyncCount]);

  // Helper function to safely transmit and handle backend errors/validations
  const syncItem = async (url: string, body: any, table: any, id: string) => {
    try {
      const res = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body)
      });

      if (res.ok) {
        await table.update(id, { synced: true });
      } else if (res.status >= 400 && res.status < 600) {
        // If the server returns a validation or code error, mark as synced or delete to avoid blocking
        console.warn(`[Sync Engine] Backend validation failed on ${url} (Status: ${res.status}). Clearing item from queue to prevent UI lock.`);
        await table.update(id, { synced: true, syncError: `Status: ${res.status}` });
      }
    } catch (err) {
      console.error(`[Sync Engine] Network error on endpoint ${url}:`, err);
      throw err; // Re-throw to pause the batch sync on pure connection drops
    }
  };

  // Trigger sync process when online and items exist
  useEffect(() => {
    if (!isOnline || totalUnsynced === 0 || isSyncing || isSandboxMode) return;

    let active = true;

    async function runSync() {
      setSyncingStatus(true);
      console.log(`[Sync Engine] Starting batch flush of ${totalUnsynced} items to SQLite backend.`);

      try {
        // 1. Sync Attendance Logs
        for (const item of unsyncedAttendance) {
          if (!active) return;
          await syncItem(`${API_BASE}/sync/attendance`, {
            id: item.id,
            employeeId: item.employeeId,
            date: item.date,
            clockIn: item.clockIn,
            status: item.status
          }, db.attendance, item.id!);
        }

        // 2. Sync Salary Advances
        for (const item of unsyncedAdvances) {
          if (!active) return;
          await syncItem(`${API_BASE}/sync/advances`, {
            id: item.id,
            employeeId: item.employeeId,
            amount: item.amount,
            date: item.date,
            reason: item.reason,
            repaid: item.repaid
          }, db.salaryAdvances, item.id!);
        }

        // 3. Sync Vehicle Expenses
        for (const item of unsyncedExpenses) {
          if (!active) return;
          await syncItem(`${API_BASE}/sync/expenses`, {
            id: item.id,
            vehicleNo: item.vehicleNo,
            type: item.type,
            amount: item.amount,
            date: item.date,
            description: item.description
          }, db.vehicleExpenses, item.id!);
        }

        // 4. Sync Reserve Transactions
        for (const item of unsyncedTransactions) {
          if (!active) return;
          await syncItem(`${API_BASE}/sync/transactions`, {
            id: item.id,
            type: item.type,
            amount: item.amount,
            description: item.description,
            date: item.date
          }, db.reserveTransactions, item.id!);
        }

        // 5. Sync Products
        for (const item of unsyncedProducts) {
          if (!active) return;
          await syncItem(`${API_BASE}/sync/products`, {
            id: item.id,
            name: item.name,
            sku: item.sku,
            stock: item.stock,
            batchNumber: item.batchNumber,
            expiryDate: item.expiryDate,
            price: item.price,
            category: item.category
          }, db.products, item.id!);
        }

        // 6. Sync Route Allocations
        for (const item of unsyncedRoutes) {
          if (!active) return;
          await syncItem(`${API_BASE}/sync/routes`, {
            id: item.id,
            bookerId: item.bookerId,
            bookerName: item.bookerName,
            zone: item.zone,
            routeDetails: item.routeDetails,
            allocatedDate: item.allocatedDate,
            status: item.status
          }, db.routes, item.id!);
        }

        setLastSyncedAt(new Date());
        console.log('[Sync Engine] Sync completed successfully.');
      } catch (err) {
        console.error('[Sync Engine] Failed to complete sync batch:', err);
      } finally {
        setSyncingStatus(false);
      }
    }

    runSync();

    return () => {
      active = false;
    };
  }, [
    isOnline, 
    totalUnsynced, 
    isSyncing,
    unsyncedAttendance, 
    unsyncedAdvances, 
    unsyncedExpenses, 
    unsyncedTransactions, 
    unsyncedProducts,
    unsyncedRoutes,
    setSyncingStatus, 
    setLastSyncedAt
  ]);
}
