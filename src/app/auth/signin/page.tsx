'use client';

export const dynamic = 'force-dynamic';

import { useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { useAuth } from '@/lib/auth-context';
import { AuthPageWrapper } from '@/components/AuthWrapper';

function SignInContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { login } = useAuth();
  const callbackUrl = searchParams.get('callback') || '/';

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      await login(email, password);
      router.push(callbackUrl);
      router.refresh();
    } catch (err: any) {
      setError(err.message || 'Login failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="wrap" style={{ maxWidth: 420, marginTop: 80, marginBottom: 80 }}>
      <div style={{ textAlign: 'center', marginBottom: 32 }}>
        <img src="/logo.svg" alt="TICU" width="60" height="60" style={{ borderRadius: '50%', border: '3px solid var(--sky)' }} />
        <h1 style={{ marginTop: 16, font: '600 28px/1 var(--serif)' }}>Welcome back</h1>
        <p style={{ color: 'var(--muted)', marginTop: 8 }}>Sign in to your TICU account</p>
      </div>

      {error && (
        <div style={{ background: 'rgba(239,68,68,0.1)', border: '1px solid #ef4444', color: '#ef4444', padding: '12px 16px', borderRadius: 8, marginBottom: 20, fontSize: 14 }}>
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
        <div>
          <label htmlFor="email" style={{ display: 'block', marginBottom: 6, fontSize: 14, color: 'var(--text)' }}>
            Email
          </label>
          <input
            id="email"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
            autoComplete="email"
            style={{
              width: '100%',
              height: 48,
              padding: '0 16px',
              borderRadius: 8,
              border: '1px solid var(--line)',
              background: 'var(--bg-2)',
              color: 'var(--text)',
              fontSize: 16,
              fontFamily: 'inherit',
            }}
            placeholder="you@example.com"
          />
        </div>

        <div>
          <label htmlFor="password" style={{ display: 'block', marginBottom: 6, fontSize: 14, color: 'var(--text)' }}>
            Password
          </label>
          <input
            id="password"
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
            autoComplete="current-password"
            style={{
              width: '100%',
              height: 48,
              padding: '0 16px',
              borderRadius: 8,
              border: '1px solid var(--line)',
              background: 'var(--bg-2)',
              color: 'var(--text)',
              fontSize: 16,
              fontFamily: 'inherit',
            }}
            placeholder="••••••••"
          />
        </div>

        <button
          type="submit"
          disabled={loading}
          className="btn"
          style={{ width: '100%', height: 48, marginTop: 8 }}
        >
          {loading ? 'Signing in...' : 'Sign in'}
        </button>
      </form>

      <p style={{ textAlign: 'center', marginTop: 24, color: 'var(--muted)', fontSize: 14 }}>
        Don't have an account? <a href="/auth/signup" style={{ color: 'var(--sky)', fontWeight: 600 }}>Create one</a>
      </p>
    </main>
  );
}

export default function SignInPage() {
  return (
    <AuthPageWrapper>
      <SignInContent />
    </AuthPageWrapper>
  );
}