import React, { useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Wifi, WifiOff, RefreshCw } from 'lucide-react'
import { useOnlineStatus } from '../../hooks/useOnlineStatus'
import { useSyncStore } from '../../store/useSyncStore'

export const OfflineBanner: React.FC = () => {
  const isOnline = useOnlineStatus()
  const { isSyncing, pendingSyncCount, setOnlineStatus } = useSyncStore()

  useEffect(() => {
    setOnlineStatus(isOnline)
  }, [isOnline, setOnlineStatus])

  return (
    <AnimatePresence>
      {!isOnline && (
        <motion.div
          initial={{ height: 0, opacity: 0 }}
          animate={{ height: 'auto', opacity: 1 }}
          exit={{ height: 0, opacity: 0 }}
          className="bg-amber-600 text-white text-sm py-2 px-4 flex items-center justify-between shadow-md"
        >
          <div className="flex items-center gap-2">
            <WifiOff className="w-4 h-4 animate-pulse" />
            <span>
              <strong>Offline Mode:</strong> You are operating disconnected. Changes are saved locally and will sync when online.
            </span>
          </div>
          {pendingSyncCount > 0 && (
            <div className="flex items-center gap-2 bg-amber-700 px-3 py-1 rounded-full text-xs font-semibold">
              <RefreshCw className={`w-3 h-3 ${isSyncing ? 'animate-spin' : ''}`} />
              <span>{pendingSyncCount} changes queued</span>
            </div>
          )}
        </motion.div>
      )}

      {isOnline && pendingSyncCount > 0 && (
        <motion.div
          initial={{ height: 0, opacity: 0 }}
          animate={{ height: 'auto', opacity: 1 }}
          exit={{ height: 0, opacity: 0 }}
          className="bg-emerald-600 text-white text-sm py-2 px-4 flex items-center justify-between shadow-md"
        >
          <div className="flex items-center gap-2">
            <Wifi className="w-4 h-4" />
            <span>Connection restored. Syncing your local changes with the database...</span>
          </div>
          <div className="flex items-center gap-2 bg-emerald-700 px-3 py-1 rounded-full text-xs font-semibold">
            <RefreshCw className="w-3 h-3 animate-spin" />
            <span>Syncing {pendingSyncCount} items</span>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
