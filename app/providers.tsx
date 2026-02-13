'use client';

import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import dynamic from 'next/dynamic';
import { useState } from 'react';
import { DashboardDateProvider } from '@/components/DashboardDateContext';
import { TooltipProvider } from '@/components/ui/tooltip';
import { ThemeProvider } from 'next-themes';

const ReactQueryDevtools = dynamic(
  () => import('@tanstack/react-query-devtools').then((mod) => mod.ReactQueryDevtools),
  { ssr: false },
);

export function Providers({ children }: { children: React.ReactNode }) {
  const [client] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: {
            staleTime: 1000 * 60 * 5,
            retry: 1,
            retryDelay: (attemptIndex) => Math.min(1000 * (attemptIndex + 1), 2000),
            refetchOnWindowFocus: false,
          },
        },
      }),
  );
  const showDevtools = process.env.NEXT_PUBLIC_ENABLE_QUERY_DEVTOOLS === 'true';

  return (
    <QueryClientProvider client={client}>
      <ThemeProvider attribute="class" defaultTheme="dark" enableSystem={false}>
        <DashboardDateProvider>
          <TooltipProvider>
            {children}
          </TooltipProvider>
          {showDevtools ? <ReactQueryDevtools initialIsOpen={false} /> : null}
        </DashboardDateProvider>
      </ThemeProvider>
    </QueryClientProvider>
  );
}
