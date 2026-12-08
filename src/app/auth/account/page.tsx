'use client';

export const dynamic = 'force-dynamic';

import { AuthPageWrapper } from '@/components/AuthWrapper';
import { AccountPageContent } from './AccountPageContent';

export default function AccountPage() {
  return (
    <AuthPageWrapper>
      <AccountPageContent />
    </AuthPageWrapper>
  );
}