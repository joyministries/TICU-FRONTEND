'use client';

import { useState } from 'react';
import { useAuth } from '@/lib/auth-context';
import { api, apiUrl } from '@/lib/api';

/**
 * Download / read buttons for a book the signed-in member owns. The backend
 * checks the library row and returns a short-lived signed URL; a pending order
 * therefore gets a 403 and never leaks the PDF.
 */
export default function PurchaseButtons({
  bookId,
  compact = false,
}: {
  bookId: number;
  compact?: boolean;
}) {
  const { user } = useAuth();
  const [busy, setBusy] = useState<'download' | 'read' | null>(null);
  const [error, setError] = useState('');

  const open = async (kind: 'download' | 'read') => {
    if (!user) return;
    setBusy(kind);
    setError('');
    try {
      const res = await api.get<{ pdf_url?: string; read_url?: string }>(
        `/users/${user.id}/library/${bookId}/access?type=${kind}`
      );
      const url = kind === 'download' ? res?.data?.pdf_url : res?.data?.read_url;
      if (!url) throw new Error('No link was returned for this book.');
      const absolute = apiUrl(url);
      if (kind === 'read') {
        window.open(absolute, '_blank', 'noopener,noreferrer');
      } else {
        window.location.href = absolute;
      }
    } catch (e: any) {
      setError(e?.message || 'Could not open this book. Please try again.');
    } finally {
      setBusy(null);
    }
  };

  const height = compact ? 34 : 40;
  const fontSize = compact ? 12.5 : 13.5;

  return (
    <div>
      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
        <button
          type="button"
          className="btn"
          onClick={() => open('download')}
          disabled={busy !== null}
          style={{
            height,
            padding: compact ? '0 12px' : '0 16px',
            fontSize,
            opacity: busy ? 0.65 : 1,
            cursor: busy ? 'wait' : 'pointer',
          }}
        >
          {busy === 'download' ? 'Preparing…' : 'Download PDF'}
        </button>
        <button
          type="button"
          className="btn ghost"
          onClick={() => open('read')}
          disabled={busy !== null}
          style={{
            height,
            padding: compact ? '0 12px' : '0 16px',
            fontSize,
            opacity: busy ? 0.65 : 1,
            cursor: busy ? 'wait' : 'pointer',
          }}
        >
          {busy === 'read' ? 'Opening…' : 'Read online'}
        </button>
      </div>
      {error && (
        <p style={{ color: '#fca5a5', fontSize: 12.5, marginTop: 8, lineHeight: 1.5 }}>
          {error}
        </p>
      )}
    </div>
  );
}
