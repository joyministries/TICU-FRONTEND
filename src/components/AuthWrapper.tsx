'use client';

import { Suspense } from 'react';
import { useSearchParams } from 'next/navigation';

export function SearchParamsWrapper({ children }: { children: (params: URLSearchParams) => React.ReactNode }) {
  const searchParams = useSearchParams();
  return <>{children(searchParams)}</>;
}

export function AuthPageWrapper({ children }: { children: React.ReactNode }) {
  return (
    <Suspense fallback={<div style={{ padding: 40, textAlign: 'center', color: 'var(--muted)' }}>Loading...</div>}>
      <SearchParamsWrapper>
        {params => children}
      </SearchParamsWrapper>
    </Suspense>
  );
}