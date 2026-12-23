import React, { useEffect, useState } from 'react';
import { WifiOff } from 'lucide-react';

export const OfflineIndicator: React.FC = () => {
  const [isOnline, setIsOnline] = useState(
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );

  useEffect(() => {
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  if (isOnline) return null;

  return (
    <div
      role="status"
      className="fixed top-4 right-4 z-[65] flex items-center gap-2 rounded-xl bg-amber-500 text-white px-3.5 py-2 text-[12px] font-medium shadow-md no-print"
    >
      <WifiOff className="w-4 h-4 shrink-0" />
      <span>حالت آفلاین — تمام اطلاعات روی دستگاه ذخیره می‌شوند</span>
    </div>
  );
};
