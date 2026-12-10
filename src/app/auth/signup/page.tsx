'use client';

export const dynamic = 'force-dynamic';

import { useState, Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { useAuth } from '@/lib/auth-context';

function SignUpForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { register } = useAuth();
  const callbackUrl = searchParams.get('callback') || '/';

  const [formData, setFormData] = useState({
    username: '',
    email: '',
    password: '',
    confirmPassword: '',
    first_name: '',
    last_name: '',
  });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setFormData(prev => ({ ...prev, [e.target.name]: e.target.value }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (formData.password !== formData.confirmPassword) {
      setError('Passwords do not match');
      return;
    }

    if (formData.password.length < 6) {
      setError('Password must be at least 6 characters');
      return;
    }

    setLoading(true);

    try {
      await register({
        username: formData.username,
        email: formData.email,
        password: formData.password,
        first_name: formData.first_name,
        last_name: formData.last_name,
      });
      router.push(callbackUrl);
      router.refresh();
    } catch (err: any) {
      setError(err.message || 'Registration failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{
      minHeight: '100vh',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      padding: '24px',
      background: 'var(--bg)',
    }}>
      <div style={{
        width: '100%',
        maxWidth: '420px',
        background: 'var(--bg-2)',
        border: '1px solid var(--line)',
        borderRadius: '16px',
        padding: '40px 32px',
        boxShadow: '0 20px 60px rgba(0,0,0,0.4)',
      }}>
        <div style={{ textAlign: 'center', marginBottom: 28 }}>
          <img src="/logo.svg" alt="TICU" width="56" height="56" style={{ borderRadius: '50%', border: '3px solid var(--sky)', marginBottom: 16 }} />
          <h1 style={{ marginTop: 0, marginBottom: 8, font: '600 26px/1 var(--serif)' }}>Create account</h1>
          <p style={{ color: 'var(--muted)', marginTop: 0 }}>Join TICU Online Store</p>
        </div>

        {error && (
          <div style={{ background: 'rgba(239,68,68,0.1)', border: '1px solid #ef4444', color: '#ef4444', padding: '12px 16px', borderRadius: 8, marginBottom: 20, fontSize: 14 }}>
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
            <div>
              <label htmlFor="first_name" style={{ display: 'block', marginBottom: 6, fontSize: 14, color: 'var(--text)' }}>
                First name
              </label>
              <input
                id="first_name"
                name="first_name"
                type="text"
                value={formData.first_name}
                onChange={handleChange}
                style={{
                  width: '100%',
                  height: 48,
                  padding: '0 16px',
                  borderRadius: 8,
                  border: '1px solid var(--line)',
                  background: 'var(--bg)',
                  color: 'var(--text)',
                  fontSize: 16,
                  fontFamily: 'inherit',
                }}
                placeholder="First name"
              />
            </div>
            <div>
              <label htmlFor="last_name" style={{ display: 'block', marginBottom: 6, fontSize: 14, color: 'var(--text)' }}>
                Last name
              </label>
              <input
                id="last_name"
                name="last_name"
                type="text"
                value={formData.last_name}
                onChange={handleChange}
                style={{
                  width: '100%',
                  height: 48,
                  padding: '0 16px',
                  borderRadius: 8,
                  border: '1px solid var(--line)',
                  background: 'var(--bg)',
                  color: 'var(--text)',
                  fontSize: 16,
                  fontFamily: 'inherit',
                }}
                placeholder="Last name"
              />
            </div>
          </div>

          <div>
            <label htmlFor="username" style={{ display: 'block', marginBottom: 6, fontSize: 14, color: 'var(--text)' }}>
              Username
            </label>
            <input
              id="username"
              name="username"
              type="text"
              value={formData.username}
              onChange={handleChange}
              required
              autoComplete="username"
              style={{
                width: '100%',
                height: 48,
                padding: '0 16px',
                borderRadius: 8,
                border: '1px solid var(--line)',
                background: 'var(--bg)',
                color: 'var(--text)',
                fontSize: 16,
                fontFamily: 'inherit',
              }}
              placeholder="username"
            />
          </div>

          <div>
            <label htmlFor="email" style={{ display: 'block', marginBottom: 6, fontSize: 14, color: 'var(--text)' }}>
              Email
            </label>
            <input
              id="email"
              name="email"
              type="email"
              value={formData.email}
              onChange={handleChange}
              required
              autoComplete="email"
              style={{
                width: '100%',
                height: 48,
                padding: '0 16px',
                borderRadius: 8,
                border: '1px solid var(--line)',
                background: 'var(--bg)',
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
              name="password"
              type="password"
              value={formData.password}
              onChange={handleChange}
              required
              autoComplete="new-password"
              style={{
                width: '100%',
                height: 48,
                padding: '0 16px',
                borderRadius: 8,
                border: '1px solid var(--line)',
                background: 'var(--bg)',
                color: 'var(--text)',
                fontSize: 16,
                fontFamily: 'inherit',
              }}
              placeholder="••••••••"
            />
          </div>

          <div>
            <label htmlFor="confirmPassword" style={{ display: 'block', marginBottom: 6, fontSize: 14, color: 'var(--text)' }}>
              Confirm password
            </label>
            <input
              id="confirmPassword"
              name="confirmPassword"
              type="password"
              value={formData.confirmPassword}
              onChange={handleChange}
              required
              autoComplete="new-password"
              style={{
                width: '100%',
                height: 48,
                padding: '0 16px',
                borderRadius: 8,
                border: '1px solid var(--line)',
                background: 'var(--bg)',
                color: 'var(--text)',
                fontSize: 16,
                fontFamily: 'inherit',
              }}
              placeholder="••••••••"
            />
          </div>

          {error && (
            <div style={{ background: 'rgba(239,68,68,0.1)', border: '1px solid #ef4444', color: '#ef4444', padding: '12px 16px', borderRadius: 8, fontSize: 14 }}>
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="btn"
            style={{ width: '100%', height: 48, marginTop: 8 }}
          >
            {loading ? 'Creating account...' : 'Create account'}
          </button>
        </form>

        <p style={{ textAlign: 'center', marginTop: 24, color: 'var(--muted)', fontSize: 14 }}>
          Already have an account? <a href="/auth/signin" style={{ color: 'var(--sky)', fontWeight: 600 }}>Sign in</a>
        </p>
      </div>
    </div>
  );
}

export default function SignUpPage() {
  return (
    <Suspense
      fallback={
        <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--muted)' }}>
          Loading...
        </div>
      }
    >
      <SignUpForm />
    </Suspense>
  );
}