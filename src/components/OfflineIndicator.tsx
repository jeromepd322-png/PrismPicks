import React from 'react';
import { WifiOff } from 'lucide-react';
import { useOnlineStatus } from '../hooks/useOnlineStatus';

export const OfflineIndicator: React.FC = () => {
  const isOnline = useOnlineStatus();

  if (isOnline) return null;

  return (
    <div
      role="status"
      className="fixed bottom-4 left-4 z-50 flex items-center gap-2 rounded-xl border border-[#F9AB00]/40 bg-[#FEF7E0] px-3.5 py-2 text-xs font-medium text-[#B06000] shadow-md"
    >
      <WifiOff className="w-4 h-4 shrink-0 text-[#B06000]" />
      <span>Offline Mode — Cached recommendations active</span>
    </div>
  );
};
