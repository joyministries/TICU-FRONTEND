'use client';

export const dynamic = 'force-dynamic';

import { AuthPageWrapper } from '@/components/AuthWrapper';
import { OrdersPageContent } from './OrdersPageContent';

export default function OrdersPage() {
  return (
    <AuthPageWrapper>
      <OrdersPageContent />
    </AuthPageWrapper>
  );
}