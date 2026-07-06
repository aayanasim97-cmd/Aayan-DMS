import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  LayoutGrid, 
  Package, 
  Smartphone, 
  Clock, 
  Truck, 
  Menu, 
  ChevronLeft, 
  User,
  RefreshCw,
  Cloud,
  CloudOff
} from 'lucide-react';
import { useSyncStore } from '../../store/useSyncStore';

interface LayoutProps {
  children: React.ReactNode;
  activeSection: string;
  onSectionChange: (section: string) => void;
}

export const Layout: React.FC<LayoutProps> = ({ children, activeSection, onSectionChange }) => {
  const [isExpanded, setIsExpanded] = useState(true);
  const { isOnline, isSyncing, pendingSyncCount, isSandboxMode } = useSyncStore();

  const navigationItems = [
    { id: 'overview', name: 'Overview', icon: LayoutGrid },
    { id: 'inventory', name: 'Inventory Catalog', icon: Package },
    { id: 'bookers', name: 'Order Bookers', icon: Smartphone },
    { id: 'attendance', name: 'Attendance Registry', icon: Clock },
    { id: 'logistics', name: 'Vehicle Logistics', icon: Truck },
  ];

  const sidebarVariants = {
    expanded: { width: 240, transition: { type: 'spring' as const, stiffness: 200, damping: 25 } },
    collapsed: { width: 64, transition: { type: 'spring' as const, stiffness: 200, damping: 25 } }
  };

  return (
    <div className="flex min-h-screen bg-[#090a0f] text-neutral-100 font-sans select-none overflow-x-hidden">
      
      {/* Sidebar Navigation */}
      <motion.aside
        variants={sidebarVariants}
        animate={isExpanded ? 'expanded' : 'collapsed'}
        className="fixed top-0 left-0 bottom-0 z-40 bg-[#0c0d14] border-r border-neutral-900 flex flex-col justify-between"
      >
        <div>
          {/* Brand header / Toggle Button */}
          <div className="flex items-center justify-between p-4 border-b border-neutral-900 h-16">
            <AnimatePresence mode="wait">
              {isExpanded ? (
                <motion.span
                  initial={{ opacity: 0, x: -10 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -10 }}
                  className="font-black text-sm tracking-widest bg-gradient-to-r from-indigo-400 via-indigo-200 to-white bg-clip-text text-transparent uppercase"
                >
                  Aayan DMS
                </motion.span>
              ) : null}
            </AnimatePresence>
            
            <button
              onClick={() => setIsExpanded(!isExpanded)}
              className="p-1.5 hover:bg-neutral-900 rounded-lg text-neutral-400 hover:text-neutral-200 active:scale-95 transition-all"
            >
              {isExpanded ? <ChevronLeft className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
            </button>
          </div>

          {/* Navigation Items */}
          <nav className="p-2 space-y-1.5 mt-4">
            {navigationItems.map((item) => {
              const Icon = item.icon;
              const isActive = activeSection === item.id;
              
              return (
                <button
                  key={item.id}
                  onClick={() => onSectionChange(item.id)}
                  className={`w-full flex items-center p-2.5 rounded-xl transition-all relative group active:scale-95 duration-100 ${
                    isActive 
                      ? 'bg-indigo-600/10 text-indigo-400 border border-indigo-500/20' 
                      : 'text-neutral-400 hover:text-neutral-200 hover:bg-neutral-900/50 border border-transparent'
                  }`}
                >
                  <Icon className="w-5 h-5 flex-shrink-0" />
                  
                  {isExpanded && (
                    <motion.span
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      className="ml-3 text-xs font-semibold"
                    >
                      {item.name}
                    </motion.span>
                  )}

                  {/* Tooltip when collapsed */}
                  {!isExpanded && (
                    <div className="absolute left-16 bg-neutral-950 border border-neutral-800 text-neutral-200 text-xs px-2.5 py-1.5 rounded-lg opacity-0 pointer-events-none group-hover:opacity-100 transition-opacity duration-200 shadow-xl whitespace-nowrap z-50">
                      {item.name}
                    </div>
                  )}

                  {/* Active vertical bar indicator */}
                  {isActive && (
                    <span className="absolute right-2 w-1 h-4 bg-indigo-500 rounded-full" />
                  )}
                </button>
              );
            })}
          </nav>
        </div>

        {/* User profile & Sync status footer capsule */}
        <div className="p-3 border-t border-neutral-900 space-y-3 bg-[#0a0b11]">
          {/* Sync Status Badge */}
          {isExpanded ? (
            <div className="px-2 py-1.5 rounded-xl bg-neutral-950/60 border border-neutral-900 flex items-center justify-between text-xs">
              <div className="flex items-center gap-2">
                {isSandboxMode ? (
                  <>
                    <Cloud className="w-3.5 h-3.5 text-indigo-400" />
                    <span className="font-semibold text-neutral-300">Sandbox Mode (Local)</span>
                  </>
                ) : isOnline ? (
                  isSyncing ? (
                    <RefreshCw className="w-3.5 h-3.5 text-indigo-400 animate-spin" />
                  ) : (
                    <Cloud className="w-3.5 h-3.5 text-emerald-450" />
                  )
                ) : (
                  <CloudOff className="w-3.5 h-3.5 text-amber-500" />
                )}
                
                {!isSandboxMode && (
                  <span className="font-semibold text-neutral-300">
                    {isOnline ? (isSyncing ? 'Syncing...' : 'Local Cache Synced') : 'Offline Mode'}
                  </span>
                )}
              </div>
              
              {pendingSyncCount > 0 && !isSandboxMode && (
                <span className="px-1.5 py-0.5 rounded-full bg-neutral-900 border border-neutral-800 text-[10px] font-bold text-neutral-400 font-mono">
                  {pendingSyncCount}
                </span>
              )}
            </div>
          ) : (
            <div className="flex justify-center p-1 relative group">
              {isSandboxMode ? (
                <Cloud className="w-4 h-4 text-indigo-400 animate-pulse" />
              ) : isOnline ? (
                isSyncing ? (
                  <RefreshCw className="w-4 h-4 text-indigo-400 animate-spin" />
                ) : (
                  <Cloud className="w-4 h-4 text-emerald-400" />
                )
              ) : (
                <CloudOff className="w-4 h-4 text-amber-500" />
              )}
              {/* Tooltip */}
              <div className="absolute left-16 bg-neutral-950 border border-neutral-800 text-neutral-200 text-[10px] px-2 py-1 rounded-lg opacity-0 pointer-events-none group-hover:opacity-100 transition-opacity duration-200 shadow-xl whitespace-nowrap z-50">
                {isSandboxMode ? 'Sandbox Mode (Local Storage)' : isOnline ? (isSyncing ? `Syncing ${pendingSyncCount} items` : 'SQL Database Synced') : `Offline - ${pendingSyncCount} pending`}
              </div>
            </div>
          )}

          {isExpanded ? (
            <div className="flex items-center gap-2.5 p-1.5 rounded-xl">
              <div className="w-8 h-8 rounded-full bg-neutral-900 border border-neutral-800 flex items-center justify-center text-neutral-300">
                <User className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <div className="text-xs font-bold text-neutral-200 truncate">Administrator</div>
                <div className="text-[10px] text-neutral-500 truncate">SQLite Channel #0</div>
              </div>
            </div>
          ) : (
            <div className="flex justify-center p-1">
              <div className="w-8 h-8 rounded-full bg-neutral-900 border border-neutral-800 flex items-center justify-center text-neutral-300 hover:text-white cursor-pointer active:scale-95 transition-all">
                <User className="w-4 h-4" />
              </div>
            </div>
          )}
        </div>
      </motion.aside>

      {/* Main Content Area */}
      <div 
        className="flex-1 min-h-screen transition-all duration-300 flex flex-col"
        style={{ marginLeft: isExpanded ? 240 : 64 }}
      >
        {/* Content Section */}
        <main className="flex-1">
          {children}
        </main>
      </div>

    </div>
  );
};
