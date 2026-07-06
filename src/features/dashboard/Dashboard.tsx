import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useLiveQuery } from 'dexie-react-hooks';
import { 
  Layers, 
  Smartphone, 
  Wallet, 
  RefreshCw, 
  Clock, 
  DollarSign, 
  Truck, 
  UserCheck, 
  Activity, 
  ChevronRight,
  Database,
  X,
  Plus,
  AlertTriangle
} from 'lucide-react';
import { TiltCard } from '../../components/ui/TiltCard';
import { useSyncStore } from '../../store/useSyncStore';
import { db } from '../../core/db/dexie';

const INITIAL_DIVISIONS = [
  { id: '1', name: 'North Punjab Division', bookers: 6, zone: 'Zone A', status: 'Active' },
  { id: '2', name: 'South Punjab Division', bookers: 8, zone: 'Zone B', status: 'Active' },
  { id: '3', name: 'Sindh Central Division', bookers: 5, zone: 'Zone C', status: 'Active' },
  { id: '4', name: 'KPK Western Division', bookers: 5, zone: 'Zone D', status: 'Offline' }
];

export const Dashboard: React.FC = () => {
  const { isOnline } = useSyncStore();

  // Modal Visibility States
  const [showAttendanceModal, setShowAttendanceModal] = useState(false);
  const [showAdvanceModal, setShowAdvanceModal] = useState(false);
  const [showVehicleModal, setShowVehicleModal] = useState(false);
  const [showDivisionsModal, setShowDivisionsModal] = useState(false);
  const [showBookersModal, setShowBookersModal] = useState(false);
  const [showCashLedgerModal, setShowCashLedgerModal] = useState(false);

  // Live queries from Dexie.js (starts completely empty, no mock items)
  const employees = useLiveQuery(() => db.bookers.toArray()) || [];
  const attendanceLogs = useLiveQuery(() => db.attendance.toArray()) || [];

  // Form states
  const [newAdvance, setNewAdvance] = useState({ employeeId: '', amount: '', reason: '' });
  const [newExpense, setNewExpense] = useState({ vehicleNo: '', type: 'FUEL' as 'FUEL' | 'MAINTENANCE' | 'LOGISTICS', amount: '', description: '' });
  const [newDivision, setNewDivision] = useState({ name: '', bookers: '', zone: 'Zone A' });
  const [newTransaction, setNewTransaction] = useState({ type: 'DEPOSIT' as 'DEPOSIT' | 'WITHDRAWAL', amount: '', description: '' });

  // Default select first employee on load
  useEffect(() => {
    if (employees.length > 0 && !newAdvance.employeeId) {
      setNewAdvance(prev => ({ ...prev, employeeId: employees[0].id || '' }));
    }
  }, [employees, newAdvance.employeeId]);

  // Stateful list for divisions (simulated DB entries)
  const [divisions, setDivisions] = useState(INITIAL_DIVISIONS);
  const advances = useLiveQuery(() => db.salaryAdvances.toArray()) || [];
  const vehicleExpenses = useLiveQuery(() => db.vehicleExpenses.toArray()) || [];
  const reserveTransactions = useLiveQuery(() => db.reserveTransactions.toArray()) || [];

  // Handlers for Dexie (IndexedDB)
  const handleToggleAttendance = async (employeeId: string, employeeName: string) => {
    const todayStr = new Date().toISOString().split('T')[0];
    
    // Find if already clocked-in today
    const existing = attendanceLogs.find(log => {
      const logDateStr = new Date(log.date).toISOString().split('T')[0];
      return log.employeeId === employeeId && logDateStr === todayStr;
    });

    if (existing && existing.id) {
      const nextStatus = 
        existing.status === 'PRESENT' 
          ? 'LATE' 
          : existing.status === 'LATE' 
          ? 'ABSENT' 
          : 'PRESENT';
      
      await db.attendance.update(existing.id, { status: nextStatus });
    } else {
      await db.attendance.add({
        employeeId,
        employeeName,
        date: new Date(),
        clockIn: new Date(),
        status: 'PRESENT',
        synced: false
      });
    }
  };

  const handleAddAdvance = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newAdvance.amount) return;
    const employee = employees.find(emp => emp.id === newAdvance.employeeId);
    if (!employee) return;

    await db.salaryAdvances.add({
      employeeId: newAdvance.employeeId,
      employeeName: employee.name,
      amount: parseFloat(newAdvance.amount),
      date: new Date(),
      reason: newAdvance.reason || 'General Advance Request',
      repaid: false,
      synced: false
    });

    setNewAdvance({ employeeId: employees[0]?.id || '', amount: '', reason: '' });
  };

  const handleToggleRepaid = async (id: string, currentRepaidStatus: boolean) => {
    await db.salaryAdvances.update(id, { repaid: !currentRepaidStatus });
  };

  const handleAddExpense = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newExpense.vehicleNo || !newExpense.amount) return;

    await db.vehicleExpenses.add({
      vehicleNo: newExpense.vehicleNo.toUpperCase(),
      type: newExpense.type,
      amount: parseFloat(newExpense.amount),
      date: new Date(),
      description: newExpense.description || 'Logistics Operation',
      synced: false
    });

    setNewExpense({ vehicleNo: '', type: 'FUEL', amount: '', description: '' });
  };

  const handleAddDivision = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newDivision.name || !newDivision.bookers) return;
    const newLog = {
      id: String(divisions.length + 1),
      name: newDivision.name,
      bookers: parseInt(newDivision.bookers),
      zone: newDivision.zone,
      status: 'Active'
    };
    setDivisions([...divisions, newLog]);
    setNewDivision({ name: '', bookers: '', zone: 'Zone A' });
  };

  const handleAddTransaction = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTransaction.amount) return;

    await db.reserveTransactions.add({
      type: newTransaction.type,
      amount: parseFloat(newTransaction.amount),
      description: newTransaction.description || 'Ledger adjustment',
      date: new Date(),
      synced: false
    });

    setNewTransaction({ type: 'DEPOSIT', amount: '', description: '' });
  };

  // Helper calculations
  const totalReserve = reserveTransactions.reduce((acc, curr) => {
    return curr.type === 'DEPOSIT' ? acc + curr.amount : acc - curr.amount;
  }, 1423500); // Starting default vault balance

  const totalBookers = divisions.reduce((acc, curr) => acc + curr.bookers, 0);

  // Animation variants
  const modalVariants = {
    hidden: { scale: 0.95, opacity: 0 },
    visible: { scale: 1, opacity: 1, transition: { type: 'spring' as const, duration: 0.3 } },
    exit: { scale: 0.95, opacity: 0, transition: { duration: 0.2 } }
  };

  return (
    <div className="bg-[#090a0f] text-neutral-100 font-sans select-none relative z-10 max-w-7xl mx-auto px-4 py-8 md:px-8 space-y-8">
      
      {/* Background radial glow */}
      <div className="fixed inset-0 pointer-events-none overflow-hidden z-0">
        <div className="absolute top-[-10%] left-[-10%] w-[50%] h-[50%] rounded-full bg-indigo-950/15 blur-[120px]" />
        <div className="absolute bottom-[-10%] right-[-10%] w-[50%] h-[50%] rounded-full bg-emerald-950/10 blur-[120px]" />
      </div>

      <div className="relative z-10 space-y-8">
        
        {/* Header */}
        <header className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-neutral-900 pb-6">
          <div>
            <div className="flex items-center gap-2 text-xs text-indigo-400 font-bold tracking-wider uppercase mb-1">
              <span className="w-1.5 h-1.5 rounded-full bg-indigo-400 animate-pulse" />
              Enterprise Distribution Management
            </div>
            <h1 className="text-3xl md:text-4xl font-extrabold tracking-tight bg-gradient-to-r from-neutral-50 via-neutral-200 to-neutral-400 bg-clip-text text-transparent">
              Control Portal
            </h1>
          </div>

          {/* Sync Stats Capsule */}
          <div className="flex items-center gap-3 bg-neutral-900/40 backdrop-blur-md border border-neutral-800 px-4 py-2.5 rounded-2xl">
            <Database className="w-4 h-4 text-neutral-400" />
            <div className="text-xs">
              <div className="font-semibold text-neutral-300">SQLite Interface</div>
              <div className="text-neutral-500 font-mono">C:/ProgramData/AayanDMS/data.db</div>
            </div>
            <div className={`w-2.5 h-2.5 rounded-full ${isOnline ? 'bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.5)]' : 'bg-amber-500 shadow-[0_0_8px_rgba(245,158,11,0.5)]'}`} />
          </div>
        </header>

        {/* 3D Bento Grid Section */}
        <section style={{ perspective: '1000px', transformStyle: 'preserve-3d' }} className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          
          {/* Card 1: Total Registered Divisions */}
          <div onClick={() => setShowDivisionsModal(true)}>
            <TiltCard 
              className="group h-full min-h-[220px] bg-gradient-to-br from-neutral-900/80 to-neutral-950/90 border border-neutral-800/60 p-6 flex flex-col justify-between cursor-pointer hover:border-neutral-700/60 shadow-[0_4px_30px_rgba(0,0,0,0.4)] active:scale-98 transition-all duration-150"
              glowColor="rgba(99, 102, 241, 0.08)"
            >
              <div style={{ transformStyle: 'preserve-3d' }} className="flex items-center justify-between">
                <div style={{ transform: 'translateZ(45px)' }} className="p-3 bg-neutral-850 rounded-2xl border border-neutral-800 text-neutral-300 group-hover:text-indigo-400 transition-colors">
                  <Layers className="w-6 h-6" />
                </div>
                <span style={{ transform: 'translateZ(30px)' }} className="text-xs font-semibold px-2.5 py-1 rounded-full bg-neutral-800/80 text-neutral-400 border border-neutral-700/30">
                  {divisions.length} Zones
                </span>
              </div>
              <div style={{ transformStyle: 'preserve-3d' }} className="mt-6">
                <div style={{ transform: 'translateZ(25px)' }} className="text-xs text-neutral-500 font-medium uppercase tracking-wider">Registered Divisions</div>
                <div style={{ transform: 'translateZ(55px)' }} className="text-5xl font-black mt-1 text-neutral-100 tracking-tight font-mono">
                  {divisions.length * 3}
                </div>
              </div>
              <div style={{ transform: 'translateZ(20px)' }} className="flex items-center gap-1.5 text-xs text-neutral-400 mt-4 group-hover:translate-x-1 transition-transform">
                <span>View regional distribution</span>
                <ChevronRight className="w-3.5 h-3.5" />
              </div>
            </TiltCard>
          </div>

          {/* Card 2: Active Order Bookers */}
          <div onClick={() => setShowBookersModal(true)}>
            <TiltCard 
              className="group h-full min-h-[220px] bg-gradient-to-br from-neutral-900/80 to-neutral-950/90 border border-neutral-800/60 p-6 flex flex-col justify-between cursor-pointer hover:border-neutral-700/60 shadow-[0_4px_30px_rgba(0,0,0,0.4)] active:scale-98 transition-all duration-150"
              glowColor="rgba(59, 130, 246, 0.15)"
            >
              <div style={{ transformStyle: 'preserve-3d' }} className="flex items-center justify-between">
                <div style={{ transform: 'translateZ(45px)' }} className="p-3 bg-neutral-850 rounded-2xl border border-neutral-800 text-neutral-300 group-hover:text-blue-400 transition-colors">
                  <Smartphone className="w-6 h-6 animate-pulse" />
                </div>
                <div style={{ transform: 'translateZ(35px)' }} className="flex items-center gap-2 bg-blue-950/40 border border-blue-900/40 px-3 py-1 rounded-full">
                  <span className="w-2 h-2 rounded-full bg-blue-400 animate-ping shadow-[0_0_8px_rgba(96,165,250,0.8)]" />
                  <span className="text-[10px] font-bold text-blue-400 uppercase tracking-wider">Field Sync</span>
                </div>
              </div>
              <div style={{ transformStyle: 'preserve-3d' }} className="mt-6">
                <div style={{ transform: 'translateZ(25px)' }} className="text-xs text-neutral-500 font-medium uppercase tracking-wider">Active Bookers</div>
                <div style={{ transform: 'translateZ(55px)' }} className="text-5xl font-black mt-1 text-neutral-100 tracking-tight font-mono flex items-baseline gap-1.5">
                  {totalBookers}
                  <span className="text-xs font-bold text-blue-400">Online</span>
                </div>
              </div>
              <div style={{ transform: 'translateZ(20px)' }} className="flex items-center gap-1.5 text-xs text-neutral-400 mt-4 group-hover:translate-x-1 transition-transform">
                <span>Monitor active bookers</span>
                <ChevronRight className="w-3.5 h-3.5" />
              </div>
            </TiltCard>
          </div>

          {/* Card 3: Global Reserve Cash Balance */}
          <div onClick={() => setShowCashLedgerModal(true)}>
            <TiltCard 
              className="group h-full min-h-[220px] bg-gradient-to-br from-neutral-900/80 to-neutral-950/90 border border-neutral-800/60 p-6 flex flex-col justify-between cursor-pointer hover:border-neutral-700/60 shadow-[0_4px_30px_rgba(0,0,0,0.4)] active:scale-98 transition-all duration-150"
              glowColor="rgba(16, 185, 129, 0.12)"
            >
              <div style={{ transformStyle: 'preserve-3d' }} className="flex items-center justify-between">
                <div style={{ transform: 'translateZ(45px)' }} className="p-3 bg-neutral-850 rounded-2xl border border-neutral-800 text-neutral-300 group-hover:text-emerald-400 transition-colors">
                  <Wallet className="w-6 h-6" />
                </div>
                <span style={{ transform: 'translateZ(30px)' }} className="text-xs font-semibold px-2.5 py-1 rounded-full bg-emerald-950/30 text-emerald-400 border border-emerald-900/30">
                  Secure Vault
                </span>
              </div>
              <div style={{ transformStyle: 'preserve-3d' }} className="mt-6">
                <div style={{ transform: 'translateZ(25px)' }} className="text-xs text-neutral-500 font-medium uppercase tracking-wider">Global Reserve Cash</div>
                <div style={{ transform: 'translateZ(55px)' }} className="text-4xl font-extrabold mt-1 text-emerald-400 tracking-tight font-mono">
                  PKR {totalReserve.toLocaleString()}
                </div>
              </div>
              <div style={{ transform: 'translateZ(20px)' }} className="flex items-center gap-1.5 text-xs text-neutral-400 mt-4 group-hover:translate-x-1 transition-transform">
                <span>View reserve transactions ledger</span>
                <ChevronRight className="w-3.5 h-3.5" />
              </div>
            </TiltCard>
          </div>

        </section>

        {/* Dynamic Section (Bento Grid Extra Interactive Widgets) */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          
          {/* Quick Actions (Midnight glass container) */}
          <div className="lg:col-span-1 bg-neutral-900/30 backdrop-blur-md border border-neutral-800/80 p-6 rounded-2xl space-y-4">
            <h3 className="text-base font-bold text-neutral-200 flex items-center gap-2">
              <Activity className="w-4 h-4 text-indigo-400" />
              Offline Management Sync
            </h3>
            
            <div className="grid grid-cols-1 gap-3">
              <button 
                onClick={() => setShowAttendanceModal(true)}
                className="flex items-center justify-between p-3.5 bg-neutral-900/80 hover:bg-neutral-800/80 border border-neutral-800 hover:border-neutral-700 rounded-xl transition-all group text-left active:scale-95 duration-100"
              >
                <div className="flex items-center gap-3">
                  <div className="p-2 bg-indigo-950/40 text-indigo-400 rounded-lg">
                    <Clock className="w-4 h-4" />
                  </div>
                  <div>
                    <div className="text-xs font-bold text-neutral-200">Attendance Registry</div>
                    <div className="text-[10px] text-neutral-500">Record staff clock-in/out</div>
                  </div>
                </div>
                <ChevronRight className="w-4 h-4 text-neutral-600 group-hover:text-neutral-300 transition-colors" />
              </button>

              <button 
                onClick={() => setShowAdvanceModal(true)}
                className="flex items-center justify-between p-3.5 bg-neutral-900/80 hover:bg-neutral-800/80 border border-neutral-800 hover:border-neutral-700 rounded-xl transition-all group text-left active:scale-95 duration-100"
              >
                <div className="flex items-center gap-3">
                  <div className="p-2 bg-emerald-950/40 text-emerald-400 rounded-lg">
                    <DollarSign className="w-4 h-4" />
                  </div>
                  <div>
                    <div className="text-xs font-bold text-neutral-200">Salary Advances</div>
                    <div className="text-[10px] text-neutral-500">Log advances & payouts</div>
                  </div>
                </div>
                <ChevronRight className="w-4 h-4 text-neutral-600 group-hover:text-neutral-300 transition-colors" />
              </button>

              <button 
                onClick={() => setShowVehicleModal(true)}
                className="flex items-center justify-between p-3.5 bg-neutral-900/80 hover:bg-neutral-800/80 border border-neutral-800 hover:border-neutral-700 rounded-xl transition-all group text-left active:scale-95 duration-100"
              >
                <div className="flex items-center gap-3">
                  <div className="p-2 bg-amber-955/40 text-amber-400 rounded-lg">
                    <Truck className="w-4 h-4" />
                  </div>
                  <div>
                    <div className="text-xs font-bold text-neutral-200">Vehicle Logistics</div>
                    <div className="text-[10px] text-neutral-500">Log fuel & maintenance</div>
                  </div>
                </div>
                <ChevronRight className="w-4 h-4 text-neutral-600 group-hover:text-neutral-300 transition-colors" />
              </button>
            </div>
          </div>

          {/* Division Details View or Sales logs */}
          <div className="lg:col-span-2 bg-neutral-900/30 backdrop-blur-md border border-neutral-800/80 p-6 rounded-2xl flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between border-b border-neutral-800 pb-3 mb-4">
                <h3 className="text-base font-bold text-neutral-200 flex items-center gap-2">
                  <UserCheck className="w-4 h-4 text-blue-400" />
                  Registered Regional Divisions
                </h3>
                <span className="text-[10px] font-bold text-neutral-500 uppercase tracking-wider">
                  Live DB Queries Cached
                </span>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="text-neutral-500 border-b border-neutral-800/40">
                      <th className="py-2.5 font-medium">Division Name</th>
                      <th className="py-2.5 font-medium">Active Bookers</th>
                      <th className="py-2.5 font-medium">Zone</th>
                      <th className="py-2.5 font-medium text-right">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-neutral-900/40">
                    {divisions.map((div) => (
                      <tr key={div.id} className="text-neutral-300 hover:text-neutral-100 transition-colors">
                        <td className="py-3 font-semibold">{div.name}</td>
                        <td className="py-3 font-mono">{div.bookers} bookers</td>
                        <td className="py-3 text-neutral-400">{div.zone}</td>
                        <td className="py-3 text-right">
                          <span className={`inline-flex items-center px-2 py-0.5 rounded text-[10px] font-bold ${div.status === 'Active' ? 'bg-emerald-950/50 text-emerald-400 border border-emerald-900/50' : 'bg-neutral-850 text-neutral-400 border border-neutral-800'}`}>
                            {div.status}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="text-[11px] text-neutral-500 mt-4 flex items-center justify-between border-t border-neutral-900 pt-3">
              <span>Database Sync Thread: SQLite Local Channel #0</span>
              <span className="flex items-center gap-1.5 text-indigo-400 hover:text-indigo-300 cursor-pointer font-bold active:scale-95 transition-all">
                Force DB Resync <RefreshCw className="w-3 h-3 animate-spin-slow" />
              </span>
            </div>
          </div>

        </div>

      </div>

      {/* --- MODAL WIDGETS SECTION (AnimatePresence Overlay) --- */}
      <AnimatePresence>
        
        {/* 1. Attendance Registry Modal */}
        {showAttendanceModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
            <motion.div 
              variants={modalVariants}
              initial="hidden"
              animate="visible"
              exit="exit"
              className="bg-neutral-900 border border-neutral-800 w-full max-w-lg rounded-2xl overflow-hidden shadow-2xl p-6 relative"
            >
              <button 
                onClick={() => setShowAttendanceModal(false)}
                className="absolute top-4 right-4 text-neutral-400 hover:text-neutral-200 p-1.5 hover:bg-neutral-800 rounded-lg active:scale-95 transition-all"
              >
                <X className="w-4 h-4" />
              </button>

              <div className="flex items-center gap-3 border-b border-neutral-800 pb-4 mb-4">
                <Clock className="w-5 h-5 text-indigo-400" />
                <h3 className="text-lg font-bold text-neutral-100">Daily Attendance Registry</h3>
              </div>

              <p className="text-xs text-neutral-400 mb-4 font-sans">Click on any staff member to toggle their clock-in state. Data is saved directly in IndexedDB.</p>

              <div className="space-y-3 max-h-[300px] overflow-y-auto pr-1">
                {employees.map(emp => {
                  const todayStr = new Date().toISOString().split('T')[0];
                  const log = attendanceLogs.find(l => {
                    const logDateStr = new Date(l.date).toISOString().split('T')[0];
                    return l.employeeId === emp.id && logDateStr === todayStr;
                  });
                  const status = log ? log.status : 'NOT_CLOCKED';

                  return (
                    <div key={emp.id} className="flex items-center justify-between p-3 bg-neutral-950 border border-neutral-900 rounded-xl">
                      <div>
                        <div className="text-sm font-semibold text-neutral-200">{emp.name}</div>
                        <div className="text-[10px] text-neutral-500">{emp.divisionId}</div>
                      </div>
                      
                      <button 
                        onClick={() => handleToggleAttendance(emp.id || '', emp.name)}
                        className={`px-3 py-1 rounded text-xs font-bold tracking-wide transition-all active:scale-95 border ${
                          status === 'PRESENT' 
                            ? 'bg-emerald-955/60 text-emerald-400 border-emerald-900/60 hover:bg-emerald-900/40' 
                            : status === 'LATE'
                            ? 'bg-amber-955/60 text-amber-400 border-amber-900/60 hover:bg-amber-900/40'
                            : status === 'ABSENT'
                            ? 'bg-rose-955/60 text-rose-400 border-rose-900/60 hover:bg-rose-900/40'
                            : 'bg-neutral-900 text-neutral-500 border-neutral-800'
                        }`}
                      >
                        {status === 'NOT_CLOCKED' ? 'CLOCK IN' : status}
                      </button>
                    </div>
                  );
                })}
              </div>

              <div className="mt-6 flex justify-end gap-3">
                <button 
                  onClick={() => setShowAttendanceModal(false)}
                  className="px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl text-xs font-bold active:scale-95 transition-all shadow-[0_4px_12px_rgba(99,102,241,0.2)]"
                >
                  Save Attendance Session
                </button>
              </div>
            </motion.div>
          </div>
        )}

        {/* 2. Salary Advances Modal */}
        {showAdvanceModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
            <motion.div 
              variants={modalVariants}
              initial="hidden"
              animate="visible"
              exit="exit"
              className="bg-neutral-900 border border-neutral-800 w-full max-w-xl rounded-2xl overflow-hidden shadow-2xl p-6 relative"
            >
              <button 
                onClick={() => setShowAdvanceModal(false)}
                className="absolute top-4 right-4 text-neutral-400 hover:text-neutral-200 p-1.5 hover:bg-neutral-800 rounded-lg active:scale-95 transition-all"
              >
                <X className="w-4 h-4" />
              </button>

              <div className="flex items-center gap-3 border-b border-neutral-800 pb-4 mb-4">
                <DollarSign className="w-5 h-5 text-emerald-400" />
                <h3 className="text-lg font-bold text-neutral-100">Salary Advances & Loans Log</h3>
              </div>

              {/* Log new payout form */}
              <form onSubmit={handleAddAdvance} className="bg-neutral-950 p-4 rounded-xl border border-neutral-900 space-y-3 mb-6">
                <div className="text-xs font-bold text-neutral-400 font-sans">Log New Advance Payout</div>
                
                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                  <div>
                    <label className="text-[10px] text-neutral-500 block mb-1">Select Employee</label>
                    <select 
                      value={newAdvance.employeeId} 
                      onChange={e => setNewAdvance({ ...newAdvance, employeeId: e.target.value })}
                      className="w-full bg-neutral-900 border border-neutral-800 rounded-lg p-2 text-xs text-neutral-200 focus:outline-none focus:border-emerald-500 font-mono"
                    >
                      {employees.map(emp => (
                        <option key={emp.id} value={emp.id}>{emp.name}</option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="text-[10px] text-neutral-500 block mb-1">Amount (PKR)</label>
                    <input 
                      type="number" 
                      placeholder="e.g. 5000"
                      value={newAdvance.amount}
                      onChange={e => setNewAdvance({ ...newAdvance, amount: e.target.value })}
                      className="w-full bg-neutral-900 border border-neutral-800 rounded-lg p-2 text-xs text-neutral-200 focus:outline-none focus:border-emerald-500 font-mono"
                    />
                  </div>

                  <div>
                    <label className="text-[10px] text-neutral-500 block mb-1">Reason/Note</label>
                    <input 
                      type="text" 
                      placeholder="Medical, fuel, etc."
                      value={newAdvance.reason}
                      onChange={e => setNewAdvance({ ...newAdvance, reason: e.target.value })}
                      className="w-full bg-neutral-900 border border-neutral-800 rounded-lg p-2 text-xs text-neutral-200 focus:outline-none focus:border-emerald-500 font-sans"
                    />
                  </div>
                </div>

                <div className="flex justify-end pt-1">
                  <button 
                    type="submit"
                    className="flex items-center gap-1.5 px-3.5 py-1.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg text-xs font-bold active:scale-95 transition-all"
                  >
                    <Plus className="w-3.5 h-3.5" /> Log Payout
                  </button>
                </div>
              </form>

              {/* Advances Ledger */}
              <div className="space-y-2">
                <div className="text-xs font-bold text-neutral-400 flex items-center justify-between">
                  <span>Logged Advance History</span>
                  <span className="font-mono text-[10px] text-neutral-500">IndexedDB Local Mirror</span>
                </div>
                
                {advances.length === 0 ? (
                  <div className="flex flex-col items-center justify-center py-6 text-center space-y-1.5 bg-neutral-950 border border-neutral-900 rounded-xl">
                    <AlertTriangle className="w-6 h-6 text-neutral-600" />
                    <div className="text-[10px] font-bold text-neutral-400">No advance history recorded</div>
                  </div>
                ) : (
                  <div className="max-h-[180px] overflow-y-auto space-y-2 pr-1">
                    {advances.map(adv => (
                      <div key={adv.id} className="flex items-center justify-between p-3 bg-neutral-950 border border-neutral-900 rounded-xl">
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="text-xs font-semibold text-neutral-200">{adv.employeeName}</span>
                            <span className="text-[9px] font-mono text-neutral-500">{new Date(adv.date).toLocaleDateString()}</span>
                          </div>
                          <div className="text-[10px] text-neutral-400 mt-0.5">{adv.reason}</div>
                        </div>
                        
                        <div className="flex items-center gap-3">
                          <span className="text-xs font-bold text-emerald-400 font-mono">PKR {adv.amount}</span>
                          <button 
                            type="button"
                            onClick={() => adv.id && handleToggleRepaid(String(adv.id), adv.repaid)}
                            className={`px-2.5 py-1 rounded text-[10px] font-bold transition-all active:scale-95 border ${
                              adv.repaid 
                                ? 'bg-neutral-850 text-neutral-500 border-neutral-800 hover:bg-neutral-800/40' 
                                : 'bg-emerald-950/60 text-emerald-400 border-emerald-900/60 hover:bg-emerald-900/40'
                            }`}
                          >
                            {adv.repaid ? 'Repaid' : 'Mark Repaid'}
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

            </motion.div>
          </div>
        )}

        {/* 3. Vehicle Logistics Modal */}
        {showVehicleModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
            <motion.div 
              variants={modalVariants}
              initial="hidden"
              animate="visible"
              exit="exit"
              className="bg-neutral-900 border border-neutral-800 w-full max-w-xl rounded-2xl overflow-hidden shadow-2xl p-6 relative"
            >
              <button 
                onClick={() => setShowVehicleModal(false)}
                className="absolute top-4 right-4 text-neutral-400 hover:text-neutral-200 p-1.5 hover:bg-neutral-800 rounded-lg active:scale-95 transition-all"
              >
                <X className="w-4 h-4" />
              </button>

              <div className="flex items-center gap-3 border-b border-neutral-800 pb-4 mb-4">
                <Truck className="w-5 h-5 text-amber-400" />
                <h3 className="text-lg font-bold text-neutral-100">Vehicle Expense Registry</h3>
              </div>

              {/* Log new logistics cost form */}
              <form onSubmit={handleAddExpense} className="bg-neutral-950 p-4 rounded-xl border border-neutral-900 space-y-3 mb-6">
                <div className="text-xs font-bold text-neutral-400 font-sans">Record Dispatch Logistics Expense</div>
                
                <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                  <div>
                    <label className="text-[10px] text-neutral-500 block mb-1">Vehicle No</label>
                    <input 
                      type="text" 
                      placeholder="LE-4521"
                      value={newExpense.vehicleNo}
                      onChange={e => setNewExpense({ ...newExpense, vehicleNo: e.target.value })}
                      className="w-full bg-neutral-900 border border-neutral-800 rounded-lg p-2 text-xs text-neutral-200 focus:outline-none focus:border-amber-500 font-mono"
                    />
                  </div>

                  <div>
                    <label className="text-[10px] text-neutral-500 block mb-1">Expense Type</label>
                    <select 
                      value={newExpense.type} 
                      onChange={e => setNewExpense({ ...newExpense, type: e.target.value as any })}
                      className="w-full bg-neutral-900 border border-neutral-800 rounded-lg p-2 text-xs text-neutral-200 focus:outline-none focus:border-amber-500 font-sans"
                    >
                      <option value="FUEL">Fuel</option>
                      <option value="MAINTENANCE">Maintenance</option>
                      <option value="LOGISTICS">Logistics/Toll</option>
                    </select>
                  </div>

                  <div>
                    <label className="text-[10px] text-neutral-500 block mb-1">Amount (PKR)</label>
                    <input 
                      type="number" 
                      placeholder="e.g. 3500"
                      value={newExpense.amount}
                      onChange={e => setNewExpense({ ...newExpense, amount: e.target.value })}
                      className="w-full bg-neutral-900 border border-neutral-800 rounded-lg p-2 text-xs text-neutral-200 focus:outline-none focus:border-amber-500 font-mono"
                    />
                  </div>

                  <div>
                    <label className="text-[10px] text-neutral-500 block mb-1">Description</label>
                    <input 
                      type="text" 
                      placeholder="Tire change, etc."
                      value={newExpense.description}
                      onChange={e => setNewExpense({ ...newExpense, description: e.target.value })}
                      className="w-full bg-neutral-900 border border-neutral-800 rounded-lg p-2 text-xs text-neutral-200 focus:outline-none focus:border-amber-500 font-sans"
                    />
                  </div>
                </div>

                <div className="flex justify-end pt-1">
                  <button 
                    type="submit"
                    className="flex items-center gap-1.5 px-3.5 py-1.5 bg-amber-550 hover:bg-amber-500 text-neutral-950 hover:text-neutral-900 rounded-lg text-xs font-bold active:scale-95 transition-all font-sans"
                  >
                    <Plus className="w-3.5 h-3.5 text-neutral-950" /> Log Expense
                  </button>
                </div>
              </form>

              {/* Expense Ledger */}
              <div className="space-y-2">
                <div className="text-xs font-bold text-neutral-400">Recorded Logistics History</div>
                
                {vehicleExpenses.length === 0 ? (
                  <div className="flex flex-col items-center justify-center py-6 text-center space-y-1.5 bg-neutral-950 border border-neutral-900 rounded-xl">
                    <AlertTriangle className="w-6 h-6 text-neutral-600" />
                    <div className="text-[10px] font-bold text-neutral-400">No logistics expenses logged</div>
                  </div>
                ) : (
                  <div className="max-h-[180px] overflow-y-auto space-y-2 pr-1">
                    {vehicleExpenses.map(exp => (
                      <div key={exp.id} className="flex items-center justify-between p-3 bg-neutral-955 border border-neutral-900 rounded-xl">
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="text-xs font-semibold text-neutral-200">{exp.vehicleNo}</span>
                            <span className="text-[9px] font-bold px-1.5 py-0.5 rounded bg-neutral-800 text-amber-400 border border-neutral-700/30">{exp.type}</span>
                          </div>
                          <div className="text-[10px] text-neutral-500 mt-0.5">{exp.description}</div>
                        </div>
                        
                        <div className="text-right">
                          <div className="text-xs font-bold text-neutral-200 font-mono">PKR {exp.amount.toLocaleString()}</div>
                          <div className="text-[9px] font-mono text-neutral-500">{new Date(exp.date).toLocaleDateString()}</div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

            </motion.div>
          </div>
        )}

        {/* 4. Divisions Detail Modal */}
        {showDivisionsModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
            <motion.div 
              variants={modalVariants}
              initial="hidden"
              animate="visible"
              exit="exit"
              className="bg-neutral-900 border border-neutral-800 w-full max-w-xl rounded-2xl overflow-hidden shadow-2xl p-6 relative"
            >
              <button 
                onClick={() => setShowDivisionsModal(false)}
                className="absolute top-4 right-4 text-neutral-400 hover:text-neutral-200 p-1.5 hover:bg-neutral-800 rounded-lg active:scale-95 transition-all"
              >
                <X className="w-4 h-4" />
              </button>

              <div className="flex items-center gap-3 border-b border-neutral-800 pb-4 mb-4">
                <Layers className="w-5 h-5 text-indigo-400" />
                <h3 className="text-lg font-bold text-neutral-100">Regional Divisions Management</h3>
              </div>

              {/* Add Division form */}
              <form onSubmit={handleAddDivision} className="bg-neutral-950 p-4 rounded-xl border border-neutral-900 space-y-3 mb-6">
                <div className="text-xs font-bold text-neutral-400">Register New Division</div>
                
                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                  <div>
                    <label className="text-[10px] text-neutral-500 block mb-1">Division Name</label>
                    <input 
                      type="text" 
                      placeholder="e.g. Islamabad Capital"
                      value={newDivision.name}
                      onChange={e => setNewDivision({ ...newDivision, name: e.target.value })}
                      className="w-full bg-neutral-900 border border-neutral-800 rounded-lg p-2 text-xs text-neutral-200 focus:outline-none focus:border-indigo-500 font-sans"
                    />
                  </div>

                  <div>
                    <label className="text-[10px] text-neutral-500 block mb-1">Order Bookers assigned</label>
                    <input 
                      type="number" 
                      placeholder="e.g. 5"
                      value={newDivision.bookers}
                      onChange={e => setNewDivision({ ...newDivision, bookers: e.target.value })}
                      className="w-full bg-neutral-900 border border-neutral-800 rounded-lg p-2 text-xs text-neutral-200 focus:outline-none focus:border-indigo-500 font-mono"
                    />
                  </div>

                  <div>
                    <label className="text-[10px] text-neutral-500 block mb-1">Region/Zone</label>
                    <select 
                      value={newDivision.zone} 
                      onChange={e => setNewDivision({ ...newDivision, zone: e.target.value })}
                      className="w-full bg-neutral-900 border border-neutral-800 rounded-lg p-2 text-xs text-neutral-200 focus:outline-none focus:border-indigo-500"
                    >
                      <option value="Zone A">Zone A (Punjab)</option>
                      <option value="Zone B">Zone B (Sindh)</option>
                      <option value="Zone C">Zone C (KPK)</option>
                      <option value="Zone D">Zone D (Balochistan)</option>
                    </select>
                  </div>
                </div>

                <div className="flex justify-end pt-1">
                  <button 
                    type="submit"
                    className="flex items-center gap-1.5 px-3.5 py-1.5 bg-indigo-600 hover:bg-indigo-500 text-white rounded-lg text-xs font-bold active:scale-95 transition-all"
                  >
                    <Plus className="w-3.5 h-3.5" /> Register
                  </button>
                </div>
              </form>

              {/* Divisions table */}
              <div className="max-h-[160px] overflow-y-auto space-y-2 pr-1">
                {divisions.map(div => (
                  <div key={div.id} className="flex items-center justify-between p-3 bg-neutral-950 border border-neutral-900 rounded-xl">
                    <div>
                      <span className="text-xs font-bold text-neutral-200">{div.name}</span>
                      <div className="text-[10px] text-neutral-500 mt-0.5">{div.zone} • {div.bookers} active bookers</div>
                    </div>
                    <span className="px-2 py-0.5 rounded text-[9px] font-bold bg-emerald-950/60 text-emerald-400 border border-emerald-900/40">
                      {div.status}
                    </span>
                  </div>
                ))}
              </div>

            </motion.div>
          </div>
        )}

        {/* 5. Bookers Detail Modal */}
        {showBookersModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
            <motion.div 
              variants={modalVariants}
              initial="hidden"
              animate="visible"
              exit="exit"
              className="bg-neutral-900 border border-neutral-800 w-full max-w-lg rounded-2xl overflow-hidden shadow-2xl p-6 relative"
            >
              <button 
                onClick={() => setShowBookersModal(false)}
                className="absolute top-4 right-4 text-neutral-400 hover:text-neutral-200 p-1.5 hover:bg-neutral-800 rounded-lg active:scale-95 transition-all"
              >
                <X className="w-4 h-4" />
              </button>

              <div className="flex items-center gap-3 border-b border-neutral-800 pb-4 mb-4">
                <Smartphone className="w-5 h-5 text-blue-400" />
                <h3 className="text-lg font-bold text-neutral-100">Order Bookers Field Roster</h3>
              </div>

              <div className="space-y-3 max-h-[300px] overflow-y-auto pr-1">
                {employees.map(booker => (
                  <div key={booker.id} className="flex items-center justify-between p-3 bg-neutral-950 border border-neutral-900 rounded-xl">
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-full bg-blue-950/40 border border-blue-900/40 flex items-center justify-center text-blue-400 font-bold text-xs">
                        {booker.name.charAt(0)}
                      </div>
                      <div>
                        <div className="text-sm font-semibold text-neutral-200">{booker.name}</div>
                        <div className="text-[10px] text-neutral-500">Active Division: {booker.divisionId}</div>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="w-2.5 h-2.5 rounded-full bg-blue-400 animate-pulse" />
                      <span className="text-[10px] font-mono text-neutral-400">Syncing (Every 15m)</span>
                    </div>
                  </div>
                ))}
              </div>

            </motion.div>
          </div>
        )}

        {/* 6. Cash Ledger & Vault Modal */}
        {showCashLedgerModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
            <motion.div 
              variants={modalVariants}
              initial="hidden"
              animate="visible"
              exit="exit"
              className="bg-neutral-900 border border-neutral-800 w-full max-w-xl rounded-2xl overflow-hidden shadow-2xl p-6 relative"
            >
              <button 
                onClick={() => setShowCashLedgerModal(false)}
                className="absolute top-4 right-4 text-neutral-400 hover:text-neutral-200 p-1.5 hover:bg-neutral-800 rounded-lg active:scale-95 transition-all"
              >
                <X className="w-4 h-4" />
              </button>

              <div className="flex items-center gap-3 border-b border-neutral-800 pb-4 mb-4">
                <Wallet className="w-5 h-5 text-emerald-400" />
                <h3 className="text-lg font-bold text-neutral-100">Global Cash Reserve & Vault</h3>
              </div>

              <div className="grid grid-cols-2 gap-4 mb-6">
                <div className="p-4 bg-neutral-950 border border-neutral-900 rounded-xl">
                  <div className="text-[10px] text-neutral-500 uppercase tracking-wider">Vault Balance</div>
                  <div className="text-2xl font-black text-emerald-400 mt-1 font-mono">PKR {totalReserve.toLocaleString()}</div>
                </div>
                <div className="p-4 bg-neutral-955 border border-neutral-900 rounded-xl">
                  <div className="text-[10px] text-neutral-500 uppercase tracking-wider">Last Sync Block</div>
                  <div className="text-sm font-semibold text-neutral-300 mt-2 font-mono flex items-center gap-1.5">
                    <Database className="w-3.5 h-3.5 text-neutral-400" /> Caches Synced
                  </div>
                </div>
              </div>

              {/* Add Ledger entry */}
              <form onSubmit={handleAddTransaction} className="bg-neutral-950 p-4 rounded-xl border border-neutral-900 space-y-3 mb-6">
                <div className="text-xs font-bold text-neutral-400">Record Vault Deposit / Withdrawal</div>
                
                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                  <div>
                    <label className="text-[10px] text-neutral-500 block mb-1">Transaction Type</label>
                    <select 
                      value={newTransaction.type} 
                      onChange={e => setNewTransaction({ ...newTransaction, type: e.target.value as any })}
                      className="w-full bg-neutral-900 border border-neutral-800 rounded-lg p-2 text-xs text-neutral-200 focus:outline-none focus:border-emerald-500 font-sans"
                    >
                      <option value="DEPOSIT">Deposit (Inflow)</option>
                      <option value="WITHDRAWAL">Withdrawal (Outflow)</option>
                    </select>
                  </div>

                  <div>
                    <label className="text-[10px] text-neutral-500 block mb-1">Amount (PKR)</label>
                    <input 
                      type="number" 
                      placeholder="e.g. 50000"
                      value={newTransaction.amount}
                      onChange={e => setNewTransaction({ ...newTransaction, amount: e.target.value })}
                      className="w-full bg-neutral-900 border border-neutral-800 rounded-lg p-2 text-xs text-neutral-200 focus:outline-none focus:border-emerald-500 font-mono"
                    />
                  </div>

                  <div>
                    <label className="text-[10px] text-neutral-500 block mb-1">Description</label>
                    <input 
                      type="text" 
                      placeholder="Audit log ref..."
                      value={newTransaction.description}
                      onChange={e => setNewTransaction({ ...newTransaction, description: e.target.value })}
                      className="w-full bg-neutral-900 border border-neutral-800 rounded-lg p-2 text-xs text-neutral-200 focus:outline-none focus:border-emerald-500 font-sans"
                    />
                  </div>
                </div>

                <div className="flex justify-end pt-1">
                  <button 
                    type="submit"
                    className="flex items-center gap-1.5 px-3.5 py-1.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg text-xs font-bold active:scale-95 transition-all"
                  >
                    <Plus className="w-3.5 h-3.5" /> Submit Log
                  </button>
                </div>
              </form>

              {/* Transactions list */}
              <div className="space-y-2">
                <div className="text-xs font-bold text-neutral-400">Vault Audit Trails</div>
                
                {reserveTransactions.length === 0 ? (
                  <div className="flex flex-col items-center justify-center py-6 text-center space-y-1.5 bg-neutral-950 border border-neutral-900 rounded-xl">
                    <AlertTriangle className="w-6 h-6 text-neutral-600" />
                    <div className="text-[10px] font-bold text-neutral-400">No vault transactions logged</div>
                  </div>
                ) : (
                  <div className="max-h-[140px] overflow-y-auto space-y-2 pr-1">
                    {reserveTransactions.map(tx => (
                      <div key={tx.id} className="flex items-center justify-between p-3 bg-neutral-955 border border-neutral-900 rounded-xl">
                        <div>
                          <div className="text-xs font-semibold text-neutral-200">{tx.description}</div>
                          <div className="text-[9px] font-mono text-neutral-500">{new Date(tx.date).toLocaleDateString()}</div>
                        </div>
                        <span className={`text-xs font-bold font-mono ${tx.type === 'DEPOSIT' ? 'text-emerald-400' : 'text-rose-400'}`}>
                          {tx.type === 'DEPOSIT' ? '+' : '-'} PKR {tx.amount.toLocaleString()}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>

            </motion.div>
          </div>
        )}

      </AnimatePresence>

    </div>
  );
};
