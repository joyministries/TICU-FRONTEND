'use client';

import { useEffect, useState } from 'react';

/**
 * Wrapper for the online reader. The PDF itself is already AES-256 encrypted
 * with view-only permissions; this adds browser-level guards for print,
 * copy/select and right-click. Determined users can still bypass client-side
 * guards, so the watermark + PDF permissions remain the primary protection.
 */
export default function ReaderFrame({ url }: { url: string }) {
  const [printBlocked, setPrintBlocked] = useState(false);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      const key = event.key.toLowerCase();
      const blockedCombo =
        (event.ctrlKey || event.metaKey) && ['p', 's', 'c', 'a'].includes(key);
      if (blockedCombo) {
        event.preventDefault();
        event.stopPropagation();
        if (key === 'p') {
          setPrintBlocked(true);
          window.setTimeout(() => setPrintBlocked(false), 2500);
        }
      }
    };
    const onContextMenu = (event: MouseEvent) => event.preventDefault();
    const onSelectStart = (event: Event) => event.preventDefault();
    const onCopy = (event: ClipboardEvent) => event.preventDefault();
    const onBeforePrint = () => {
      document.body.classList.add('ticu-printing');
      setPrintBlocked(true);
    };
    const onAfterPrint = () => {
      document.body.classList.remove('ticu-printing');
      setPrintBlocked(false);
    };

    window.addEventListener('keydown', onKeyDown, true);
    document.addEventListener('contextmenu', onContextMenu);
    document.addEventListener('selectstart', onSelectStart);
    document.addEventListener('copy', onCopy);
    window.addEventListener('beforeprint', onBeforePrint);
    window.addEventListener('afterprint', onAfterPrint);

    return () => {
      window.removeEventListener('keydown', onKeyDown, true);
      document.removeEventListener('contextmenu', onContextMenu);
      document.removeEventListener('selectstart', onSelectStart);
      document.removeEventListener('copy', onCopy);
      window.removeEventListener('beforeprint', onBeforePrint);
      window.removeEventListener('afterprint', onAfterPrint);
      document.body.classList.remove('ticu-printing');
    };
  }, []);

  if (!url) {
    return (
      <main style={{ padding: 32, fontFamily: 'Arial, sans-serif' }}>
        <h1>Reader link missing</h1>
        <p>Open the book again from My Purchases.</p>
        <a href="/auth/purchases">Back to My Purchases</a>
      </main>
    );
  }

  return (
    <main
      style={{
        margin: 0,
        background: '#111',
        color: '#eee',
        minHeight: '100vh',
        userSelect: 'none',
        WebkitUserSelect: 'none',
      }}
      onContextMenu={(event) => event.preventDefault()}
    >
      <style>{`
        @media print {
          .ticu-reader-frame-wrap { display: none !important; }
          body.ticu-printing::after {
            content: 'Printing is disabled for this licensed copy.';
            display: block;
            padding: 24px;
            font-family: Arial, sans-serif;
          }
        }
      `}</style>
      <div
        style={{
          height: 52,
          padding: '0 18px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 16,
          borderBottom: '1px solid #333',
          fontSize: 13,
          fontFamily: 'Arial, sans-serif',
        }}
      >
        <a href="/auth/purchases" style={{ color: '#93c5fd' }}>
          Back to My Purchases
        </a>
        <span style={{ color: '#a3a3a3' }}>
          Protected reader · copying, printing and editing are disabled
        </span>
      </div>
      {printBlocked && (
        <div
          role="alert"
          style={{
            padding: '10px 18px',
            background: '#7f1d1d',
            color: '#fff',
            fontFamily: 'Arial, sans-serif',
            fontSize: 13,
          }}
        >
          Printing is disabled for this licensed copy.
        </div>
      )}
      <div className="ticu-reader-frame-wrap" style={{ height: 'calc(100vh - 52px)' }}>
        <iframe
          title="TICU online reader"
          src={`${url}#toolbar=0&navpanes=0&view=FitH`}
          style={{ width: '100%', height: '100%', border: 0, display: 'block' }}
        />
      </div>
    </main>
  );
}
