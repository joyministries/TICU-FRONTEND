'use client';

import { useCallback, useEffect, useState } from 'react';
import { useAuth } from '@/lib/auth-context';
import { api, apiUrl } from '@/lib/api';

type LibraryStatus = {
  owned?: boolean;
  can_download?: boolean;
  can_read_online?: boolean;
  downloads_used?: number;
  downloads_remaining?: number;
  max_downloads?: number;
  limit_reached?: boolean;
  license_status?: string;
};

/**
 * Download / read buttons for a book the signed-in member owns. The backend
 * checks the library row and purchase license and returns a 5-minute signed
 * URL. Downloads are limited per purchase (2 by default) and enforced
 * server-side; the UI only reflects the remaining allowance.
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
  const [status, setStatus] = useState<LibraryStatus | null>(null);

  const refreshStatus = useCallback(async () => {
    if (!user) return;
    try {
      const res = await api.get<LibraryStatus>(`/users/${user.id}/library/check/${bookId}`);
      if (res?.data) setStatus(res.data);
    } catch {
      // Status is a convenience; the server still enforces the limit on click.
    }
  }, [bookId, user]);

  useEffect(() => {
    refreshStatus();
    const onFocus = () => refreshStatus();
    window.addEventListener('focus', onFocus);
    return () => window.removeEventListener('focus', onFocus);
  }, [refreshStatus]);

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
        window.open(`/reader?url=${encodeURIComponent(absolute)}`, '_blank', 'noopener,noreferrer');
      } else {
        window.location.href = absolute;
        window.setTimeout(refreshStatus, 2000);
      }
    } catch (e: any) {
      const message = e?.message || 'Could not open this book. Please try again.';
      setError(message);
      if (e?.code === 'DOWNLOAD_LIMIT_REACHED') {
        setStatus((prev) => ({
          ...(prev || {}),
          downloads_remaining: 0,
          limit_reached: true,
          license_status: prev?.license_status || 'active',
        }));
      } else if (e?.code === 'LICENSE_REVOKED') {
        setStatus((prev) => ({ ...(prev || {}), limit_reached: true, license_status: 'revoked' }));
      }
    } finally {
      setBusy(null);
    }
  };

  const height = compact ? 34 : 40;
  const fontSize = compact ? 12.5 : 13.5;
  const revoked = status?.license_status === 'revoked';
  const limitReached = Boolean(status?.limit_reached && !revoked);
  const downloadDisabled =
    busy !== null || Boolean(status && (!status.can_download || status.limit_reached || revoked));
  const readDisabled =
    busy !== null || Boolean(status && (!status.can_read_online || revoked));

  return (
    <div>
      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
        <button
          type="button"
          className="btn"
          onClick={() => open('download')}
          disabled={downloadDisabled}
          style={{
            height,
            padding: compact ? '0 12px' : '0 16px',
            fontSize,
            opacity: downloadDisabled ? 0.55 : 1,
            cursor: downloadDisabled ? 'not-allowed' : busy ? 'wait' : 'pointer',
          }}
        >
          {busy === 'download' ? 'Preparing…' : 'Download PDF'}
        </button>
        <button
          type="button"
          className="btn ghost"
          onClick={() => open('read')}
          disabled={readDisabled}
          style={{
            height,
            padding: compact ? '0 12px' : '0 16px',
            fontSize,
            opacity: readDisabled ? 0.55 : 1,
            cursor: readDisabled ? 'not-allowed' : busy ? 'wait' : 'pointer',
          }}
        >
          {busy === 'read' ? 'Opening…' : 'Read online'}
        </button>
      </div>
      {limitReached && (
        <p style={{ color: '#fcd34d', fontSize: 12.5, marginTop: 8, lineHeight: 1.5 }}>
          Download limit reached. You can continue reading online.
        </p>
      )}
      {revoked && (
        <p style={{ color: '#fca5a5', fontSize: 12.5, marginTop: 8, lineHeight: 1.5 }}>
          This purchase license has been revoked.
        </p>
      )}
      {error && !limitReached && !revoked && (
        <p style={{ color: '#fca5a5', fontSize: 12.5, marginTop: 8, lineHeight: 1.5 }}>
          {error}
        </p>
      )}
    </div>
  );
}
