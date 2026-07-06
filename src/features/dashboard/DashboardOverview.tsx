import React from 'react';
import { Users, ShoppingCart, TrendingUp } from 'lucide-react';

export const DashboardOverview: React.FC = () => {
  return (
    <div className="p-6 max-w-7xl mx-auto space-y-6">
      <header className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-slate-900 dark:text-white">Enterprise Distribution Dashboard</h1>
          <p className="text-sm text-slate-500">Offline-first management portal</p>
        </div>
      </header>
      
      {/* Grid Layout */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {/* Cell 1: Sales Target */}
        <div className="p-6 bg-white dark:bg-slate-800 rounded-2xl border border-slate-100 dark:border-slate-700 shadow-sm flex flex-col justify-between">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-sm font-semibold text-slate-500">Sales Summary</h3>
            <TrendingUp className="w-5 h-5 text-indigo-500" />
          </div>
          <div>
            <div className="text-3xl font-bold text-slate-900 dark:text-white">$45,230</div>
            <p className="text-xs text-slate-400 mt-1">12% increase from yesterday</p>
          </div>
        </div>

        {/* Cell 2: Order Bookers */}
        <div className="p-6 bg-white dark:bg-slate-800 rounded-2xl border border-slate-100 dark:border-slate-700 shadow-sm flex flex-col justify-between">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-sm font-semibold text-slate-500">Order Bookers</h3>
            <Users className="w-5 h-5 text-sky-500" />
          </div>
          <div>
            <div className="text-3xl font-bold text-slate-900 dark:text-white">18 Active</div>
            <p className="text-xs text-slate-400 mt-1">All currently syncing in the field</p>
          </div>
        </div>

        {/* Cell 3: Orders Pending Sync */}
        <div className="p-6 bg-white dark:bg-slate-800 rounded-2xl border border-slate-100 dark:border-slate-700 shadow-sm flex flex-col justify-between">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-sm font-semibold text-slate-500">Sync Status</h3>
            <ShoppingCart className="w-5 h-5 text-emerald-500" />
          </div>
          <div>
            <div className="text-3xl font-bold text-slate-900 dark:text-white">0 Queue</div>
            <p className="text-xs text-emerald-500 mt-1">Fully synchronized</p>
          </div>
        </div>
      </div>
    </div>
  );
};
