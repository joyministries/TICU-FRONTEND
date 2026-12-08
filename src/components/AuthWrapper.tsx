'use client';

import { Suspense, useState, useEffect } from 'react';

export function ClientOnly({ children }: { children: React.ReactNode }) {
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  if (!mounted) {
    return <Suspense fallback={<div style={{ padding: 40, textAlign: 'center', color: 'var(--muted)' }}>Loading...</div>}>null</Suspense>;
  }

  return <>{children}</>;
}

export function SearchParamsWrapper({ children }: { children: (params: URLSearchParams) => React.ReactNode }) {
  // This is a placeholder - actual implementation would use useSearchParams
  // For now, return a dummy params object
  return <>{children(new URLSearchParams())}</>;
}

export function AuthPageWrapper({ children }: { children: React.ReactNode }) {
  return (
    <ClientOnly>
      <Suspense fallback={<div style={{ padding: 40, textAlign: 'center', color: 'var(--muted)' }}>Loading...</div>}>
        {children}
      </Suspense>
    </ClientOnly>
  );
}