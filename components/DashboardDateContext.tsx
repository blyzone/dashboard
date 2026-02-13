'use client';

import * as React from 'react';

type DashboardDateContextValue = {
  selectedDate: Date;
  setSelectedDate: (date: Date) => void;
};

const DashboardDateContext = React.createContext<DashboardDateContextValue | null>(null);

export function DashboardDateProvider({ children }: { children: React.ReactNode }) {
  const [selectedDate, setSelectedDate] = React.useState<Date>(() => new Date());
  const value = React.useMemo(
    () => ({ selectedDate, setSelectedDate }),
    [selectedDate],
  );

  return (
    <DashboardDateContext.Provider value={value}>
      {children}
    </DashboardDateContext.Provider>
  );
}

export function useDashboardDate() {
  const context = React.useContext(DashboardDateContext);
  if (!context) {
    throw new Error('useDashboardDate must be used within DashboardDateProvider');
  }
  return context;
}
