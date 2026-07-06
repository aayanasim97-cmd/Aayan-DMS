import React, { useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { Truck, Plus, Trash2, AlertTriangle, FileText } from 'lucide-react';
import { db } from '../../core/db/dexie';

export const LogisticsRegistry: React.FC = () => {
  // Query vehicle expenses directly from Dexie (starts completely empty)
  const expenses = useLiveQuery(() => db.vehicleExpenses.toArray()) || [];

  const [newExpense, setNewExpense] = useState({
    vehicleNo: '',
    type: 'FUEL' as 'FUEL' | 'MAINTENANCE' | 'LOGISTICS',
    amount: '',
    description: ''
  });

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

    setNewExpense({
      vehicleNo: '',
      type: 'FUEL',
      amount: '',
      description: ''
    });
  };

  const handleDeleteExpense = async (id: number) => {
    await db.vehicleExpenses.delete(id);
  };

  return (
    <div className="p-6 md:p-8 max-w-7xl mx-auto space-y-8 select-none">
      
      {/* Header */}
      <header className="border-b border-neutral-900 pb-5">
        <h1 className="text-2xl md:text-3xl font-extrabold tracking-tight bg-gradient-to-r from-neutral-50 to-neutral-400 bg-clip-text text-transparent">
          Vehicle Logistics
        </h1>
        <p className="text-xs text-neutral-500 mt-1">IndexedDB-backed transit and fuel dispatch expense registry</p>
      </header>

      {/* Main Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Register Expense Form */}
        <div className="bg-neutral-900/40 border border-neutral-800/80 p-6 rounded-2xl space-y-4 h-fit">
          <h3 className="text-sm font-bold text-neutral-200 flex items-center gap-2">
            <Truck className="w-4 h-4 text-indigo-400" />
            Record Fleet Expense
          </h3>

          <form onSubmit={handleAddExpense} className="space-y-3">
            <div>
              <label className="text-[10px] text-neutral-500 block mb-1">Vehicle Plate No</label>
              <input 
                type="text" 
                placeholder="e.g. LEC-15-4521"
                value={newExpense.vehicleNo}
                onChange={e => setNewExpense({ ...newExpense, vehicleNo: e.target.value })}
                className="w-full bg-neutral-955 border border-neutral-800 rounded-lg p-2 text-xs text-neutral-200 focus:outline-none focus:border-indigo-500 font-mono"
              />
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="text-[10px] text-neutral-500 block mb-1">Expense Type</label>
                <select 
                  value={newExpense.type} 
                  onChange={e => setNewExpense({ ...newExpense, type: e.target.value as any })}
                  className="w-full bg-neutral-955 border border-neutral-800 rounded-lg p-2 text-xs text-neutral-200 focus:outline-none focus:border-indigo-500"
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
                  placeholder="e.g. 5000"
                  value={newExpense.amount}
                  onChange={e => setNewExpense({ ...newExpense, amount: e.target.value })}
                  className="w-full bg-neutral-955 border border-neutral-800 rounded-lg p-2 text-xs text-neutral-200 focus:outline-none focus:border-indigo-500 font-mono"
                />
              </div>
            </div>

            <div>
              <label className="text-[10px] text-neutral-500 block mb-1">Notes / Description</label>
              <input 
                type="text" 
                placeholder="Weekly cargo run, tire change..."
                value={newExpense.description}
                onChange={e => setNewExpense({ ...newExpense, description: e.target.value })}
                className="w-full bg-neutral-955 border border-neutral-800 rounded-lg p-2 text-xs text-neutral-200 focus:outline-none focus:border-indigo-500 font-sans"
              />
            </div>

            <button 
              type="submit"
              className="w-full flex items-center justify-center gap-1.5 py-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded-lg text-xs font-bold active:scale-95 transition-all shadow-[0_4px_12px_rgba(99,102,241,0.2)] mt-4"
            >
              <Plus className="w-4 h-4" /> Log Expense
            </button>
          </form>
        </div>

        {/* Expense Listing Archive */}
        <div className="lg:col-span-2 bg-neutral-900/30 backdrop-blur-md border border-neutral-800/80 p-6 rounded-2xl space-y-4 flex flex-col justify-between min-h-[300px]">
          <div>
            <h3 className="text-sm font-bold text-neutral-200 flex items-center gap-2 border-b border-neutral-900 pb-3 mb-4">
              <FileText className="w-4 h-4 text-emerald-400" />
              Logged Logistics Ledgers
            </h3>

            {expenses.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-12 text-center space-y-2">
                <AlertTriangle className="w-8 h-8 text-neutral-600" />
                <div className="text-xs font-bold text-neutral-400">No registered expenses found</div>
                <div className="text-[10px] text-neutral-500">Record a fleet expense to populate IndexedDB blocks.</div>
              </div>
            ) : (
              <div className="overflow-x-auto max-h-[300px] overflow-y-auto pr-1">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="text-neutral-500 border-b border-neutral-850">
                      <th className="py-2.5 font-medium">Date</th>
                      <th className="py-2.5 font-medium">Vehicle No</th>
                      <th className="py-2.5 font-medium">Type</th>
                      <th className="py-2.5 font-medium">Description</th>
                      <th className="py-2.5 font-medium">Amount</th>
                      <th className="py-2.5 font-medium text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-neutral-900/40">
                    {expenses.map((exp) => (
                      <tr key={exp.id} className="text-neutral-300 hover:text-neutral-100 transition-colors">
                        <td className="py-3 font-mono text-neutral-500">
                          {new Date(exp.date).toLocaleDateString()}
                        </td>
                        <td className="py-3 font-mono font-bold text-neutral-200">{exp.vehicleNo}</td>
                        <td className="py-3">
                          <span className={`inline-flex items-center px-2 py-0.5 rounded text-[10px] font-bold ${
                            exp.type === 'FUEL'
                              ? 'bg-indigo-950/60 text-indigo-400 border border-indigo-900/50'
                              : exp.type === 'MAINTENANCE'
                              ? 'bg-amber-955/60 text-amber-400 border border-amber-900/50'
                              : 'bg-neutral-800 text-neutral-400 border border-neutral-700'
                          }`}>
                            {exp.type}
                          </span>
                        </td>
                        <td className="py-3 text-neutral-450">{exp.description}</td>
                        <td className="py-3 font-mono font-bold text-neutral-100">
                          PKR {exp.amount.toLocaleString()}
                        </td>
                        <td className="py-3 text-right">
                          <button
                            onClick={() => exp.id && handleDeleteExpense(Number(exp.id))}
                            className="p-1 hover:bg-neutral-800 rounded text-rose-500 hover:text-rose-400 active:scale-95 transition-all"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          <div className="text-[10px] text-neutral-500 border-t border-neutral-900 pt-3 flex items-center justify-between">
            <span>Offline-first status: ACTIVE</span>
            <span className="font-mono text-indigo-400">{expenses.length} database logs archived</span>
          </div>
        </div>

      </div>

    </div>
  );
};
