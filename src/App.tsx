import { useState } from 'react';
import { Layout } from './components/common/Layout';
import { OfflineBanner } from './components/common/OfflineBanner';
import { Dashboard } from './features/dashboard/Dashboard';
import { InventoryCatalog } from './features/inventory/InventoryCatalog';
import { BookersRoster } from './features/bookers/BookersRoster';
import { AttendanceRegistry } from './features/attendance/AttendanceRegistry';
import { LogisticsRegistry } from './features/logistics/LogisticsRegistry';
import { useSyncEngine } from './core/sync/syncEngine';

function App() {
  const [activeSection, setActiveSection] = useState('overview');

  // Launch offline sync worker engine
  useSyncEngine();

  const renderContent = () => {
    switch (activeSection) {
      case 'overview':
        return <Dashboard />;
      case 'inventory':
        return <InventoryCatalog />;
      case 'bookers':
        return <BookersRoster />;
      case 'attendance':
        return <AttendanceRegistry />;
      case 'logistics':
        return <LogisticsRegistry />;
      default:
        return <Dashboard />;
    }
  };

  return (
    <div className="relative min-h-screen bg-[#090a0f] text-neutral-100 flex flex-col select-none">
      {/* Offline sync status banner at the top */}
      <OfflineBanner />
      
      {/* Sidebar Layout Navigation Shell */}
      <Layout activeSection={activeSection} onSectionChange={setActiveSection}>
        <div className="flex-1">
          {renderContent()}
        </div>
      </Layout>
    </div>
  );
}

export default App;
