import React from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { Clock, Calendar, AlertTriangle } from 'lucide-react';
import { db } from '../../core/db/dexie';

export const AttendanceRegistry: React.FC = () => {
  // Query staff directory dynamically from Dexie
  const employees = useLiveQuery(() => db.bookers.toArray()) || [];

  // Query attendance logs directly from Dexie (starts completely empty, no mock entries)
  const logs = useLiveQuery(() => db.attendance.toArray()) || [];

  const handleToggleAttendance = async (employeeId: string, employeeName: string) => {
    const todayStr = new Date().toISOString().split('T')[0];
    
    // Find if already clocked-in today
    const existing = logs.find(log => {
      const logDateStr = new Date(log.date).toISOString().split('T')[0];
      return log.employeeId === employeeId && logDateStr === todayStr;
    });

    if (existing && existing.id) {
      // Cycle status: PRESENT -> LATE -> ABSENT -> PRESENT
      const nextStatus = 
        existing.status === 'PRESENT' 
          ? 'LATE' 
          : existing.status === 'LATE' 
          ? 'ABSENT' 
          : 'PRESENT';
      
      await db.attendance.update(existing.id, { status: nextStatus });
    } else {
      // Insert new log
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

  // Check if an employee is logged today
  const getTodayStatus = (employeeId: string) => {
    const todayStr = new Date().toISOString().split('T')[0];
    const log = logs.find(l => {
      const logDateStr = new Date(l.date).toISOString().split('T')[0];
      return l.employeeId === employeeId && logDateStr === todayStr;
    });
    return log ? log.status : 'NOT_CLOCKED';
  };

  return (
    <div className="p-6 md:p-8 max-w-7xl mx-auto space-y-8 select-none">
      
      {/* Header */}
      <header className="border-b border-neutral-900 pb-5">
        <h1 className="text-2xl md:text-3xl font-extrabold tracking-tight bg-gradient-to-r from-neutral-50 to-neutral-400 bg-clip-text text-transparent">
          Attendance Registry
        </h1>
        <p className="text-xs text-neutral-500 mt-1">IndexedDB-backed daily clock-in/out console</p>
      </header>

      {/* Main Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Daily Clock-in Panel */}
        <div className="bg-neutral-900/40 border border-neutral-800/80 p-6 rounded-2xl space-y-4 h-fit">
          <h3 className="text-sm font-bold text-neutral-200 flex items-center gap-2">
            <Clock className="w-4 h-4 text-indigo-400 animate-pulse" />
            Today's Attendance Panel
          </h3>
          <p className="text-xs text-neutral-500">Select any staff profile to record/cycle their daily status.</p>

          <div className="space-y-3">
            {employees.map(emp => {
              const status = getTodayStatus(emp.id || '');

              return (
                <div key={emp.id} className="flex items-center justify-between p-3 bg-neutral-955 border border-neutral-900 rounded-xl hover:border-neutral-800 transition-colors">
                  <div>
                    <div className="text-xs font-bold text-neutral-200">{emp.name}</div>
                    <div className="text-[10px] text-neutral-500">{emp.divisionId}</div>
                  </div>

                  <button
                    onClick={() => handleToggleAttendance(emp.id || '', emp.name)}
                    className={`px-3 py-1 rounded text-[10px] font-extrabold transition-all active:scale-95 border ${
                      status === 'PRESENT'
                        ? 'bg-emerald-950/60 text-emerald-400 border-emerald-900/60'
                        : status === 'LATE'
                        ? 'bg-amber-955/60 text-amber-400 border-amber-900/60'
                        : status === 'ABSENT'
                        ? 'bg-rose-955/60 text-rose-400 border-rose-900/60'
                        : 'bg-neutral-900 text-neutral-500 border-neutral-800'
                    }`}
                  >
                    {status === 'NOT_CLOCKED' ? 'CLOCK IN' : status}
                  </button>
                </div>
              );
            })}
          </div>
        </div>

        {/* Attendance Audit Trails */}
        <div className="lg:col-span-2 bg-neutral-900/30 backdrop-blur-md border border-neutral-800/80 p-6 rounded-2xl space-y-4 flex flex-col justify-between min-h-[300px]">
          <div>
            <h3 className="text-sm font-bold text-neutral-200 flex items-center gap-2 border-b border-neutral-900 pb-3 mb-4">
              <Calendar className="w-4 h-4 text-emerald-400" />
              IndexedDB Logs Archive
            </h3>

            {logs.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-12 text-center space-y-2">
                <AlertTriangle className="w-8 h-8 text-neutral-600" />
                <div className="text-xs font-bold text-neutral-400">No local logs found</div>
                <div className="text-[10px] text-neutral-500">Database is empty. Clock in staff to write database blocks.</div>
              </div>
            ) : (
              <div className="overflow-x-auto max-h-[300px] overflow-y-auto pr-1">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="text-neutral-500 border-b border-neutral-850">
                      <th className="py-2.5 font-medium">Date</th>
                      <th className="py-2.5 font-medium">Employee</th>
                      <th className="py-2.5 font-medium">Clock-in Time</th>
                      <th className="py-2.5 font-medium text-right">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-neutral-900/40">
                    {logs.map((log) => (
                      <tr key={log.id} className="text-neutral-300 hover:text-neutral-100 transition-colors">
                        <td className="py-3 font-mono text-neutral-500">
                          {new Date(log.date).toLocaleDateString()}
                        </td>
                        <td className="py-3 font-semibold text-neutral-200">{log.employeeName}</td>
                        <td className="py-3 font-mono text-neutral-400">
                          {new Date(log.clockIn).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                        </td>
                        <td className="py-3 text-right">
                          <span className={`inline-flex items-center px-2 py-0.5 rounded text-[10px] font-bold ${
                            log.status === 'PRESENT'
                              ? 'bg-emerald-950/60 text-emerald-400 border border-emerald-900/50'
                              : log.status === 'LATE'
                              ? 'bg-amber-955/60 text-amber-400 border border-amber-900/50'
                              : 'bg-rose-955/60 text-rose-400 border-rose-900/50'
                          }`}>
                            {log.status}
                          </span>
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
            <span className="font-mono text-indigo-400">{logs.length} database blocks logged</span>
          </div>
        </div>

      </div>

    </div>
  );
};
