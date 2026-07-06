import React, { useState, useEffect } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  Smartphone, 
  Search, 
  UserCheck, 
  MapPin, 
  Clock, 
  RefreshCw,
  X,
  AlertTriangle,
  Send
} from 'lucide-react';
import { db, type LocalBooker, type LocalRoute } from '../../core/db/dexie';

const INITIAL_BOOKERS: LocalBooker[] = [
  { id: '1', name: 'Ahmad Shah', phone: '+92 300 1111111', divisionId: 'North Punjab Division', status: 'ACTIVE', lastHeartbeat: new Date(), synced: true },
  { id: '2', name: 'Bilal Naeem', phone: '+92 300 2222222', divisionId: 'South Punjab Division', status: 'ACTIVE', lastHeartbeat: new Date(), synced: true },
  { id: '3', name: 'Tariq Mahmood', phone: '+92 300 1234567', divisionId: 'North Punjab Division', status: 'ACTIVE', lastHeartbeat: new Date(), synced: true },
  { id: '4', name: 'Muhammad Rizwan', phone: '+92 300 4444444', divisionId: 'South Punjab Division', status: 'ACTIVE', lastHeartbeat: new Date(), synced: true },
  { id: '5', name: 'Sufyan Abbasi', phone: '+92 321 7654321', divisionId: 'Sindh Central Division', status: 'ACTIVE', lastHeartbeat: new Date(), synced: true },
  { id: '6', name: 'Kashif Khan', phone: '+92 333 9876543', divisionId: 'KPK Western Division', status: 'ACTIVE', lastHeartbeat: new Date(), synced: true }
];

const INITIAL_ROUTES: LocalRoute[] = [
  { id: '1', bookerId: '3', bookerName: 'Tariq Mahmood', zone: 'Saddar Rawalpindi', routeDetails: 'Shop-to-shop booking in Saddar commercial market. Visit Al-Makkah Cash & Carry.', allocatedDate: new Date(), status: 'IN_PROGRESS', synced: true },
  { id: '2', bookerId: '5', bookerName: 'Sufyan Abbasi', zone: 'Blue Area Islamabad', routeDetails: 'Modern trade outlet booking at Blue Area. Target: 10 new orders.', allocatedDate: new Date(), status: 'ASSIGNED', synced: true },
  { id: '3', bookerId: '6', bookerName: 'Kashif Khan', zone: 'DHA Phase 6 Lahore', routeDetails: 'Retail routing in DHA Phase 6 block shops.', allocatedDate: new Date(), status: 'COMPLETED', synced: true }
];

export const BookersRoster: React.FC = () => {
  const [searchTerm, setSearchTerm] = useState('');
  
  // Modals visibility
  const [showDispatchModal, setShowDispatchModal] = useState(false);
  const [showAddBookerModal, setShowAddBookerModal] = useState(false);

  // Form states
  const [dispatchForm, setDispatchForm] = useState({
    bookerId: '',
    zone: 'Zone A',
    routeDetails: ''
  });

  const [addBookerForm, setAddBookerForm] = useState({
    name: '',
    phone: '',
    divisionId: 'North Punjab Division'
  });

  // Dexie.js Live Queries
  const bookers = useLiveQuery(() => db.bookers.toArray()) || [];
  const routes = useLiveQuery(() => db.routes.toArray()) || [];

  // Seed initial values in Dexie if tables are empty
  useEffect(() => {
    if (bookers.length === 0) {
      INITIAL_BOOKERS.forEach(async (b) => {
        await db.bookers.add(b);
      });
    }
    if (routes.length === 0) {
      INITIAL_ROUTES.forEach(async (r) => {
        await db.routes.add(r);
      });
    }
  }, [bookers, routes]);

  // Set default booker in dispatch form once bookers are loaded
  useEffect(() => {
    if (bookers.length > 0 && !dispatchForm.bookerId) {
      setDispatchForm(prev => ({ ...prev, bookerId: bookers[0].id || '' }));
    }
  }, [bookers, dispatchForm.bookerId]);

  // Filters & Fuzzy search
  const filteredBookers = bookers.filter(b => 
    b.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    b.divisionId.toLowerCase().includes(searchTerm.toLowerCase()) ||
    b.phone.includes(searchTerm)
  );

  // Handler: Dispatch / Allocate Route
  const handleDispatchSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const { bookerId, zone, routeDetails } = dispatchForm;
    if (!bookerId || !routeDetails) return;

    const booker = bookers.find(b => b.id === bookerId);
    if (!booker) return;

    await db.routes.add({
      bookerId,
      bookerName: booker.name,
      zone,
      routeDetails,
      allocatedDate: new Date(),
      status: 'ASSIGNED',
      synced: false // Trigger auto-flush sync engine
    });

    // Update booker heartbeat on route allocation
    await db.bookers.update(bookerId, {
      lastHeartbeat: new Date(),
      status: 'ACTIVE'
    });

    setShowDispatchModal(false);
    setDispatchForm({
      bookerId: bookers[0]?.id || '',
      zone: 'Zone A',
      routeDetails: ''
    });
  };

  // Handler: Add Booker
  const handleAddBookerSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const { name, phone, divisionId } = addBookerForm;
    if (!name || !phone) return;

    const newId = String(bookers.length + 5); // Simple unique ID generator
    await db.bookers.add({
      id: newId,
      name,
      phone,
      divisionId,
      status: 'ACTIVE',
      lastHeartbeat: new Date(),
      synced: false // Flush via sync engine
    });

    setShowAddBookerModal(false);
    setAddBookerForm({
      name: '',
      phone: '',
      divisionId: 'North Punjab Division'
    });
  };

  // Helper: Heartbeat timer
  const getHeartbeatDiff = (date: Date) => {
    const diffMs = new Date().getTime() - new Date(date).getTime();
    const diffMins = Math.floor(diffMs / 1000 / 60);
    if (diffMins <= 0) return 'Just now';
    if (diffMins < 60) return `${diffMins}m ago`;
    return `${Math.floor(diffMins / 60)}h ago`;
  };

  const modalVariants = {
    hidden: { scale: 0.95, opacity: 0 },
    visible: { scale: 1, opacity: 1, transition: { type: 'spring' as const, duration: 0.3 } },
    exit: { scale: 0.95, opacity: 0, transition: { duration: 0.2 } }
  };

  return (
    <div className="bg-[#090a0f] text-neutral-100 font-sans min-h-screen relative z-10 max-w-7xl mx-auto px-4 py-8 md:px-8 space-y-8">
      
      {/* Background ambient glow */}
      <div className="fixed inset-0 pointer-events-none overflow-hidden z-0">
        <div className="absolute top-[10%] left-[-10%] w-[50%] h-[50%] rounded-full bg-blue-950/10 blur-[130px]" />
        <div className="absolute bottom-[10%] right-[-10%] w-[40%] h-[40%] rounded-full bg-indigo-950/10 blur-[130px]" />
      </div>

      <div className="relative z-10 space-y-8">
        
        {/* Header */}
        <header className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-neutral-900 pb-6">
          <div>
            <div className="flex items-center gap-2 text-xs text-blue-400 font-bold tracking-wider uppercase mb-1">
              <Smartphone className="w-3.5 h-3.5 animate-pulse" />
              Order Bookers Field Sync
            </div>
            <h1 className="text-3xl font-extrabold tracking-tight bg-gradient-to-r from-neutral-50 to-neutral-450 bg-clip-text text-transparent">
              Bookers & Route Allocations
            </h1>
          </div>

          <div className="flex items-center gap-3">
            <button 
              onClick={() => setShowAddBookerModal(true)}
              className="flex items-center gap-2 px-4 py-2 bg-neutral-900 border border-neutral-800 hover:border-neutral-750 text-neutral-200 rounded-xl text-xs font-bold active:scale-95 transition-all"
            >
              Add Booker
            </button>
            <button 
              onClick={() => setShowDispatchModal(true)}
              className="flex items-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-500 text-white rounded-xl text-xs font-bold active:scale-95 transition-all shadow-[0_4px_12px_rgba(59,130,246,0.25)]"
            >
              <Send className="w-4 h-4" /> Dispatch Route
            </button>
          </div>
        </header>

        {/* Search Filter Bar */}
        <div className="bg-neutral-950/40 backdrop-blur-md border border-neutral-900 p-4 rounded-2xl relative group">
          <Search className="w-4 h-4 text-neutral-500 absolute left-7 top-7.5 group-focus-within:text-blue-400 transition-colors" />
          <input 
            type="text" 
            placeholder="Search active bookers, divisions, phone numbers..."
            value={searchTerm}
            onChange={e => setSearchTerm(e.target.value)}
            className="w-full bg-neutral-900/60 border border-neutral-800 rounded-xl py-3.5 pl-12 pr-4 text-xs text-neutral-200 placeholder-neutral-500 focus:outline-none focus:border-blue-500 focus:bg-neutral-900 transition-all"
          />
        </div>

        {/* Main Grid View */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          
          {/* Column 1 & 2: Bookers Directory */}
          <div className="lg:col-span-2 space-y-4">
            <h2 className="text-base font-bold text-neutral-300 flex items-center gap-2">
              <UserCheck className="w-4.5 h-4.5 text-blue-400" />
              Active Bookers Directory
            </h2>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {filteredBookers.length === 0 ? (
                <div className="col-span-2 p-8 text-center bg-neutral-950/30 border border-neutral-900 rounded-2xl text-neutral-500">
                  <AlertTriangle className="w-8 h-8 text-neutral-750 mx-auto mb-2" />
                  <div className="text-xs">No order bookers matched query</div>
                </div>
              ) : (
                filteredBookers.map(booker => (
                  <div 
                    key={booker.id}
                    className="bg-gradient-to-br from-neutral-900/60 to-neutral-950/80 border border-neutral-850 p-5 rounded-2xl hover:border-neutral-750/80 transition-all flex flex-col justify-between space-y-4 relative group"
                  >
                    {!booker.synced && (
                      <span className="absolute top-4 right-4 flex items-center gap-1 text-[9px] font-bold text-amber-400 bg-amber-950/20 border border-amber-900/30 px-1.5 py-0.5 rounded animate-pulse">
                        <RefreshCw className="w-2.5 h-2.5 animate-spin" /> Unsynced
                      </span>
                    )}

                    <div className="flex items-start gap-3.5">
                      <div className="w-10 h-10 rounded-2xl bg-blue-950/40 border border-blue-900/40 flex items-center justify-center text-blue-400 font-black text-sm">
                        {booker.name.charAt(0)}
                      </div>
                      <div>
                        <h3 className="text-sm font-extrabold text-neutral-200">{booker.name}</h3>
                        <div className="text-[10px] text-neutral-500 font-mono mt-0.5">{booker.phone}</div>
                      </div>
                    </div>

                    <div className="border-t border-neutral-900/60 pt-3 flex items-center justify-between text-[11px] text-neutral-450">
                      <div className="flex items-center gap-1.5">
                        <MapPin className="w-3.5 h-3.5 text-neutral-550" />
                        <span>{booker.divisionId}</span>
                      </div>
                      <div className="flex items-center gap-1.5 font-mono text-[10px] text-neutral-500">
                        <Clock className="w-3 h-3 text-blue-400/80" />
                        <span>Heartbeat: {getHeartbeatDiff(booker.lastHeartbeat)}</span>
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>

          {/* Column 3: Daily Route Allocations Timeline */}
          <div className="lg:col-span-1 space-y-4">
            <h2 className="text-base font-bold text-neutral-300 flex items-center gap-2">
              <MapPin className="w-4.5 h-4.5 text-blue-400" />
              Daily Routing Timeline
            </h2>

            <div className="bg-neutral-950/30 border border-neutral-900 p-5 rounded-2xl space-y-6 relative overflow-hidden backdrop-blur-md">
              <div className="absolute top-6 bottom-6 left-8 w-[1px] bg-neutral-850" />

              {routes.length === 0 ? (
                <div className="text-center py-8 text-neutral-500">
                  <AlertTriangle className="w-6 h-6 text-neutral-750 mx-auto mb-1.5" />
                  <div className="text-[11px]">No active route dispatches</div>
                </div>
              ) : (
                routes.map((rt, idx) => (
                  <div key={rt.id || idx} className="flex gap-4 relative z-10 group">
                    {/* Status node */}
                    <div className={`w-6 h-6 rounded-full flex items-center justify-center border font-mono text-[9px] font-bold shrink-0 ${
                      rt.status === 'COMPLETED'
                        ? 'bg-emerald-950/60 text-emerald-450 border-emerald-900/40'
                        : rt.status === 'IN_PROGRESS'
                        ? 'bg-blue-950/65 text-blue-400 border-blue-900/40 animate-pulse'
                        : 'bg-neutral-900 text-neutral-400 border-neutral-800'
                    }`}>
                      {idx + 1}
                    </div>

                    <div className="space-y-1.5 bg-neutral-900/50 border border-neutral-900 hover:border-neutral-850 p-3.5 rounded-xl flex-1 transition-colors">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-bold text-neutral-250">{rt.bookerName}</span>
                        <span className="text-[9px] font-mono text-neutral-500">{rt.zone}</span>
                      </div>
                      <p className="text-[11px] text-neutral-450 leading-relaxed">{rt.routeDetails}</p>
                      
                      <div className="flex items-center justify-between border-t border-neutral-950/60 pt-2 mt-1">
                        <span className={`inline-flex items-center text-[9px] font-bold px-1.5 py-0.5 rounded ${
                          rt.status === 'COMPLETED'
                            ? 'bg-emerald-950/40 text-emerald-400'
                            : rt.status === 'IN_PROGRESS'
                            ? 'bg-blue-950/40 text-blue-400'
                            : 'bg-neutral-850 text-neutral-450'
                        }`}>
                          {rt.status}
                        </span>
                        
                        {!rt.synced && (
                          <span className="flex items-center gap-0.5 text-[8px] text-amber-500 animate-pulse font-mono font-bold">
                            <RefreshCw className="w-2 h-2 animate-spin" /> Unsynced
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>

        </div>

      </div>

      {/* --- DISPATCH MODAL --- */}
      <AnimatePresence>
        {showDispatchModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
            <motion.div 
              variants={modalVariants}
              initial="hidden"
              animate="visible"
              exit="exit"
              className="bg-neutral-900 border border-neutral-800 w-full max-w-md rounded-2xl overflow-hidden shadow-2xl p-6 relative"
            >
              <button 
                onClick={() => setShowDispatchModal(false)}
                className="absolute top-4 right-4 text-neutral-400 hover:text-neutral-200 p-1.5 hover:bg-neutral-800 rounded-lg active:scale-95 transition-all"
              >
                <X className="w-4 h-4" />
              </button>

              <div className="flex items-center gap-3 border-b border-neutral-800 pb-4 mb-4">
                <Send className="w-5 h-5 text-blue-400 animate-pulse" />
                <h3 className="text-base font-bold text-neutral-100">Assign New Dispatch Route</h3>
              </div>

              <form onSubmit={handleDispatchSubmit} className="space-y-4 font-sans text-xs">
                
                <div>
                  <label className="text-[10px] text-neutral-500 block mb-1">Select Booker</label>
                  <select 
                    value={dispatchForm.bookerId} 
                    onChange={e => setDispatchForm({ ...dispatchForm, bookerId: e.target.value })}
                    className="w-full bg-neutral-950 border border-neutral-800 rounded-lg p-2.5 text-neutral-200 focus:outline-none focus:border-blue-500"
                  >
                    {bookers.map(b => (
                      <option key={b.id} value={b.id}>{b.name} ({b.divisionId})</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="text-[10px] text-neutral-500 block mb-1">Dispatch Zone</label>
                  <select 
                    value={dispatchForm.zone} 
                    onChange={e => setDispatchForm({ ...dispatchForm, zone: e.target.value })}
                    className="w-full bg-neutral-950 border border-neutral-800 rounded-lg p-2.5 text-neutral-200 focus:outline-none focus:border-blue-500"
                  >
                    <option value="Zone A">Zone A (Punjab Central)</option>
                    <option value="Zone B">Zone B (Sindh Central)</option>
                    <option value="Zone C">Zone C (KPK Western)</option>
                    <option value="Zone D">Zone D (Balochistan East)</option>
                  </select>
                </div>

                <div>
                  <label className="text-[10px] text-neutral-500 block mb-1">Route & Delivery Details</label>
                  <textarea 
                    rows={3}
                    placeholder="Provide specific retail outlets, stores, and transport details..."
                    value={dispatchForm.routeDetails}
                    onChange={e => setDispatchForm({ ...dispatchForm, routeDetails: e.target.value })}
                    required
                    className="w-full bg-neutral-955 border border-neutral-800 rounded-lg p-2.5 text-neutral-200 focus:outline-none focus:border-blue-500 leading-normal"
                  />
                </div>

                <div className="flex justify-end gap-3 pt-2">
                  <button 
                    type="button"
                    onClick={() => setShowDispatchModal(false)}
                    className="px-4 py-2 bg-neutral-800 hover:bg-neutral-750 text-neutral-450 hover:text-neutral-350 rounded-xl text-xs font-bold active:scale-95 transition-all"
                  >
                    Cancel
                  </button>
                  <button 
                    type="submit"
                    className="px-4 py-2 bg-blue-600 hover:bg-blue-500 text-white rounded-xl text-xs font-bold active:scale-95 transition-all shadow-[0_4px_12px_rgba(59,130,246,0.2)]"
                  >
                    Dispatch Booker
                  </button>
                </div>

              </form>

            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* --- ADD BOOKER MODAL --- */}
      <AnimatePresence>
        {showAddBookerModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
            <motion.div 
              variants={modalVariants}
              initial="hidden"
              animate="visible"
              exit="exit"
              className="bg-neutral-900 border border-neutral-800 w-full max-w-md rounded-2xl overflow-hidden shadow-2xl p-6 relative"
            >
              <button 
                onClick={() => setShowAddBookerModal(false)}
                className="absolute top-4 right-4 text-neutral-400 hover:text-neutral-200 p-1.5 hover:bg-neutral-800 rounded-lg active:scale-95 transition-all"
              >
                <X className="w-4 h-4" />
              </button>

              <div className="flex items-center gap-3 border-b border-neutral-800 pb-4 mb-4">
                <Smartphone className="w-5 h-5 text-blue-400" />
                <h3 className="text-base font-bold text-neutral-100">Add Order Booker</h3>
              </div>

              <form onSubmit={handleAddBookerSubmit} className="space-y-4 font-sans text-xs">
                
                <div>
                  <label className="text-[10px] text-neutral-500 block mb-1">Booker Name</label>
                  <input 
                    type="text" 
                    placeholder="e.g. Sufyan Malik"
                    value={addBookerForm.name}
                    onChange={e => setAddBookerForm({ ...addBookerForm, name: e.target.value })}
                    required
                    className="w-full bg-neutral-950 border border-neutral-800 rounded-lg p-2.5 text-neutral-200 focus:outline-none focus:border-blue-500"
                  />
                </div>

                <div>
                  <label className="text-[10px] text-neutral-500 block mb-1">Phone Number</label>
                  <input 
                    type="text" 
                    placeholder="+92 300 0000000"
                    value={addBookerForm.phone}
                    onChange={e => setAddBookerForm({ ...addBookerForm, phone: e.target.value })}
                    required
                    className="w-full bg-neutral-950 border border-neutral-800 rounded-lg p-2.5 text-neutral-200 focus:outline-none focus:border-blue-500 font-mono"
                  />
                </div>

                <div>
                  <label className="text-[10px] text-neutral-500 block mb-1">Division Assignment</label>
                  <select 
                    value={addBookerForm.divisionId} 
                    onChange={e => setAddBookerForm({ ...addBookerForm, divisionId: e.target.value })}
                    className="w-full bg-neutral-950 border border-neutral-800 rounded-lg p-2.5 text-neutral-200 focus:outline-none focus:border-blue-500"
                  >
                    <option value="North Punjab Division">North Punjab Division</option>
                    <option value="South Punjab Division">South Punjab Division</option>
                    <option value="Sindh Central Division">Sindh Central Division</option>
                    <option value="KPK Western Division">KPK Western Division</option>
                  </select>
                </div>

                <div className="flex justify-end gap-3 pt-2">
                  <button 
                    type="button"
                    onClick={() => setShowAddBookerModal(false)}
                    className="px-4 py-2 bg-neutral-800 hover:bg-neutral-750 text-neutral-450 hover:text-neutral-350 rounded-xl text-xs font-bold active:scale-95 transition-all"
                  >
                    Cancel
                  </button>
                  <button 
                    type="submit"
                    className="px-4 py-2 bg-blue-600 hover:bg-blue-500 text-white rounded-xl text-xs font-bold active:scale-95 transition-all shadow-[0_4px_12px_rgba(59,130,246,0.25)]"
                  >
                    Register Booker
                  </button>
                </div>

              </form>

            </motion.div>
          </div>
        )}
      </AnimatePresence>

    </div>
  );
};
