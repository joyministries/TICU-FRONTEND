'use client';

import { useEffect, useState } from 'react';
import type { CSSProperties, FormEvent, ReactNode } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth, type User } from '@/lib/auth-context';
import { api } from '@/lib/api';

type OrderItem = {
  id: number;
  title: string;
  quantity: number;
  price?: number;
};

type Order = {
  id: number;
  status: string;
  total: number | string;
  currency: string;
  created_at: string;
  items?: OrderItem[];
};

type ProfileForm = {
  first_name: string;
  last_name: string;
  username: string;
  email: string;
  phone: string;
  country: string;
};

const EMPTY_FORM: ProfileForm = {
  first_name: '',
  last_name: '',
  username: '',
  email: '',
  phone: '',
  country: '',
};

function formFromUser(user: Partial<User>): ProfileForm {
  return {
    first_name: user.first_name || '',
    last_name: user.last_name || '',
    username: user.username || '',
    email: user.email || '',
    phone: user.phone || '',
    country: user.country || '',
  };
}

function formatDate(value?: string) {
  if (!value) return '—';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

function formatMoney(amount: number | string, currency: string) {
  const value = Number(amount || 0);
  try {
    return new Intl.NumberFormat('en', {
      style: 'currency',
      currency: currency || 'USD',
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(value);
  } catch {
    return `${currency || 'USD'} ${value.toFixed(2)}`;
  }
}

function statusStyle(status: string): CSSProperties {
  const base: CSSProperties = {
    display: 'inline-flex',
    alignItems: 'center',
    padding: '3px 9px',
    borderRadius: 999,
    fontSize: 11,
    fontWeight: 700,
    letterSpacing: '0.06em',
    textTransform: 'uppercase',
  };
  switch (status) {
    case 'completed':
      return { ...base, color: '#4ade80', background: 'rgba(74,222,128,0.12)', border: '1px solid rgba(74,222,128,0.3)' };
    case 'failed':
      return { ...base, color: '#f87171', background: 'rgba(248,113,113,0.12)', border: '1px solid rgba(248,113,113,0.3)' };
    case 'cancelled':
      return { ...base, color: '#94a3b8', background: 'rgba(148,163,184,0.12)', border: '1px solid rgba(148,163,184,0.3)' };
    case 'refunded':
      return { ...base, color: '#c084fc', background: 'rgba(192,132,252,0.12)', border: '1px solid rgba(192,132,252,0.3)' };
    default:
      return { ...base, color: 'var(--sky)', background: 'rgba(58,155,213,0.12)', border: '1px solid rgba(58,155,213,0.3)' };
  }
}

const CARD: CSSProperties = {
  background: 'var(--bg-2)',
  border: '1px solid var(--line)',
  borderRadius: 14,
  padding: 24,
};

const INPUT: CSSProperties = {
  width: '100%',
  height: 46,
  padding: '0 14px',
  borderRadius: 8,
  border: '1px solid var(--line)',
  background: 'var(--bg)',
  color: 'var(--text)',
  fontSize: 15,
  fontFamily: 'inherit',
};

const LABEL: CSSProperties = {
  display: 'block',
  marginBottom: 6,
  fontSize: 13,
  fontWeight: 600,
  color: 'var(--text)',
};

function Field({
  id,
  label,
  value,
  onChange,
  type = 'text',
  autoComplete,
  required = false,
  placeholder,
  hint,
  disabled = false,
  fullWidth = false,
}: {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  type?: string;
  autoComplete?: string;
  required?: boolean;
  placeholder?: string;
  hint?: string;
  disabled?: boolean;
  fullWidth?: boolean;
}) {
  return (
    <div style={{ minWidth: 0, gridColumn: fullWidth ? '1 / -1' : undefined }}>
      <label htmlFor={id} style={LABEL}>
        {label}
        {required ? <span style={{ color: 'var(--sky)' }}> *</span> : null}
      </label>
      <input
        id={id}
        type={type}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        autoComplete={autoComplete}
        required={required}
        placeholder={placeholder}
        disabled={disabled}
        style={{ ...INPUT, opacity: disabled ? 0.65 : 1 }}
      />
      {hint ? (
        <p style={{ marginTop: 6, fontSize: 12, lineHeight: 1.45, color: 'var(--muted)' }}>{hint}</p>
      ) : null}
    </div>
  );
}

function Notice({ tone, children }: { tone: 'success' | 'error'; children: ReactNode }) {
  const success = tone === 'success';
  return (
    <div
      role={success ? 'status' : 'alert'}
      aria-live={success ? 'polite' : 'assertive'}
      style={{
        marginBottom: 18,
        padding: '11px 14px',
        borderRadius: 8,
        fontSize: 14,
        lineHeight: 1.45,
        color: success ? '#4ade80' : '#fecaca',
        background: success ? 'rgba(74,222,128,0.1)' : 'rgba(239,68,68,0.12)',
        border: `1px solid ${success ? 'rgba(74,222,128,0.35)' : 'rgba(239,68,68,0.4)'}`,
      }}
    >
      {children}
    </div>
  );
}

export function AccountPageContent() {
  const router = useRouter();
  const { user, loading: authLoading, updateUser, logout } = useAuth();

  const [form, setForm] = useState<ProfileForm>(EMPTY_FORM);
  const [formDirty, setFormDirty] = useState(false);
  const [emailPassword, setEmailPassword] = useState('');
  const [savingProfile, setSavingProfile] = useState(false);
  const [profileError, setProfileError] = useState('');
  const [profileSuccess, setProfileSuccess] = useState('');

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [savingPassword, setSavingPassword] = useState(false);
  const [passwordError, setPasswordError] = useState('');
  const [passwordSuccess, setPasswordSuccess] = useState('');

  const [orders, setOrders] = useState<Order[]>([]);
  const [ordersLoading, setOrdersLoading] = useState(true);
  const [ordersError, setOrdersError] = useState('');

  useEffect(() => {
    if (!authLoading && !user) {
      router.push('/auth/signin?callback=/auth/account');
    }
  }, [user, authLoading, router]);

  // Fill the form from the signed-in user until they start editing.
  useEffect(() => {
    if (!user || formDirty) return;
    setForm(formFromUser(user));
  }, [user, formDirty]);

  useEffect(() => {
    const userId = user?.id;
    if (!userId) return;
    let alive = true;
    setOrdersLoading(true);
    setOrdersError('');
    (async () => {
      try {
        const response = await api.get<Order[]>('/orders');
        if (alive && response.success && Array.isArray(response.data)) {
          setOrders(response.data);
        }
      } catch {
        if (alive) setOrdersError('Could not load your order history.');
      } finally {
        if (alive) setOrdersLoading(false);
      }
    })();
    return () => {
      alive = false;
    };
  }, [user?.id]);

  if (authLoading || !user) {
    return (
      <div style={{ padding: 40, textAlign: 'center', color: 'var(--muted)' }}>Loading…</div>
    );
  }

  const displayName =
    [user.first_name, user.last_name].filter(Boolean).join(' ').trim() || user.username;
  const initials =
    `${user.first_name?.[0] || ''}${user.last_name?.[0] || ''}`.toUpperCase() ||
    user.username.slice(0, 2).toUpperCase();
  const emailChanged =
    form.email.trim().toLowerCase() !== String(user.email || '').trim().toLowerCase();

  const setField = (key: keyof ProfileForm) => (value: string) => {
    setForm((prev) => ({ ...prev, [key]: value }));
    setFormDirty(true);
    setProfileError('');
    setProfileSuccess('');
  };

  const resetForm = () => {
    setForm(formFromUser(user));
    setEmailPassword('');
    setFormDirty(false);
    setProfileError('');
    setProfileSuccess('');
  };

  const handleProfileSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setProfileError('');
    setProfileSuccess('');

    if (emailChanged && !emailPassword) {
      setProfileError('Enter your current password to change your email address.');
      return;
    }

    setSavingProfile(true);
    try {
      const payload: Record<string, string> = {
        first_name: form.first_name.trim(),
        last_name: form.last_name.trim(),
        username: form.username.trim(),
        email: form.email.trim(),
        phone: form.phone.trim(),
        country: form.country.trim(),
      };
      if (emailChanged) payload.current_password = emailPassword;

      const response = await api.patch<User>('/auth/profile', payload);
      if (!response.success) throw new Error(response.error || 'Could not save your profile.');

      updateUser(response.data);
      setForm(formFromUser(response.data));
      setFormDirty(false);
      setEmailPassword('');
      setProfileSuccess(
        emailChanged ? 'Profile and email address updated.' : 'Profile updated.'
      );
    } catch (err: any) {
      setProfileError(err?.message || 'Could not save your profile. Please try again.');
    } finally {
      setSavingProfile(false);
    }
  };

  const handlePasswordSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setPasswordError('');
    setPasswordSuccess('');

    if (!currentPassword || !newPassword) {
      setPasswordError('Enter your current and new password.');
      return;
    }
    if (newPassword.length < 8) {
      setPasswordError('New password must be at least 8 characters.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setPasswordError('The new passwords do not match.');
      return;
    }
    if (newPassword === currentPassword) {
      setPasswordError('Choose a password different from your current one.');
      return;
    }

    setSavingPassword(true);
    try {
      const response = await api.post<{ changed: boolean }>('/auth/change-password', {
        current_password: currentPassword,
        new_password: newPassword,
        confirm_password: confirmPassword,
      });
      if (!response.success) throw new Error(response.error || 'Could not update your password.');

      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      setPasswordSuccess('Password updated. Use your new password next time you sign in.');
    } catch (err: any) {
      setPasswordError(err?.message || 'Could not update your password. Please try again.');
    } finally {
      setSavingPassword(false);
    }
  };

  return (
    <main className="wrap" style={{ maxWidth: 1080, marginTop: 40, marginBottom: 80 }}>
      <header style={{ marginBottom: 28 }}>
        <p
          style={{
            marginBottom: 8,
            fontSize: 12,
            fontWeight: 700,
            letterSpacing: '0.14em',
            textTransform: 'uppercase',
            color: 'var(--sky)',
          }}
        >
          Account
        </p>
        <h1 style={{ font: '600 34px/1.05 var(--serif)', marginBottom: 8 }}>My Profile</h1>
        <p style={{ color: 'var(--muted)', maxWidth: 620 }}>
          Update your personal details, change your password, and review your orders.
        </p>
      </header>

      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          gap: 24,
          alignItems: 'flex-start',
        }}
      >
        <aside style={{ ...CARD, flex: '1 1 250px', maxWidth: 320, minWidth: 240 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 14, marginBottom: 18 }}>
            <div
              aria-hidden="true"
              style={{
                width: 56,
                height: 56,
                flex: '0 0 56px',
                borderRadius: '50%',
                background: 'var(--sky)',
                color: '#06192b',
                display: 'grid',
                placeItems: 'center',
                font: '600 20px/1 var(--serif)',
                letterSpacing: '0.02em',
              }}
            >
              {initials}
            </div>
            <div style={{ minWidth: 0 }}>
              <div style={{ font: '600 19px/1.25 var(--serif)', overflowWrap: 'anywhere' }}>
                {displayName}
              </div>
              <div style={{ marginTop: 3, fontSize: 13, color: 'var(--muted)', overflowWrap: 'anywhere' }}>
                {user.email}
              </div>
            </div>
          </div>

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginBottom: 18 }}>
            <span
              style={{
                padding: '4px 10px',
                borderRadius: 999,
                fontSize: 12,
                fontWeight: 600,
                color: 'var(--sky)',
                background: 'rgba(58,155,213,0.12)',
                border: '1px solid rgba(58,155,213,0.3)',
              }}
            >
              {user.role === 'admin' ? 'Administrator' : 'Member'}
            </span>
            <span
              style={{
                padding: '4px 10px',
                borderRadius: 999,
                fontSize: 12,
                color: 'var(--muted)',
                border: '1px solid var(--line)',
              }}
            >
              Member since {formatDate(user.created_at)}
            </span>
          </div>

          <div
            style={{
              borderTop: '1px solid var(--line)',
              paddingTop: 14,
              display: 'grid',
              gap: 2,
            }}
          >
            {[
              { href: '/auth/purchases', label: 'My purchases' },
              { href: '/auth/orders', label: 'Order history' },
              { href: '/', label: 'Browse books' },
            ].map((link) => (
              <a
                key={link.href}
                href={link.href}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  padding: '9px 4px',
                  fontSize: 14,
                  fontWeight: 500,
                  color: 'var(--text)',
                }}
              >
                <span>{link.label}</span>
                <span aria-hidden="true" style={{ color: 'var(--sky)' }}>→</span>
              </a>
            ))}
          </div>

          <button
            type="button"
            className="btn ghost"
            onClick={() => {
              logout();
              router.push('/');
            }}
            style={{ width: '100%', height: 42, marginTop: 16, justifyContent: 'center' }}
          >
            Sign out
          </button>
        </aside>

        <div
          style={{
            flex: '999 1 460px',
            minWidth: 0,
            display: 'flex',
            flexDirection: 'column',
            gap: 24,
          }}
        >
          <section style={CARD} aria-labelledby="profile-details-heading">
            <div style={{ marginBottom: 20 }}>
              <h2 id="profile-details-heading" style={{ font: '600 22px/1.15 var(--serif)', marginBottom: 6 }}>
                Profile details
              </h2>
              <p style={{ fontSize: 14, color: 'var(--muted)' }}>
                These details appear on your account and receipts.
              </p>
            </div>

            {profileError ? <Notice tone="error">{profileError}</Notice> : null}
            {profileSuccess ? <Notice tone="success">{profileSuccess}</Notice> : null}

            <form onSubmit={handleProfileSubmit}>
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
                  gap: 16,
                }}
              >
                <Field
                  id="profile-first-name"
                  label="First name"
                  value={form.first_name}
                  onChange={setField('first_name')}
                  autoComplete="given-name"
                  disabled={savingProfile}
                />
                <Field
                  id="profile-last-name"
                  label="Last name"
                  value={form.last_name}
                  onChange={setField('last_name')}
                  autoComplete="family-name"
                  disabled={savingProfile}
                />
                <Field
                  id="profile-username"
                  label="Username"
                  value={form.username}
                  onChange={setField('username')}
                  autoComplete="username"
                  required
                  disabled={savingProfile}
                />
                <Field
                  id="profile-email"
                  label="Email address"
                  type="email"
                  value={form.email}
                  onChange={setField('email')}
                  autoComplete="email"
                  required
                  disabled={savingProfile}
                  hint="Used to sign in and receive receipts."
                />
                <Field
                  id="profile-phone"
                  label="Phone number"
                  type="tel"
                  value={form.phone}
                  onChange={setField('phone')}
                  autoComplete="tel"
                  placeholder="+27 82 123 4567"
                  disabled={savingProfile}
                />
                <Field
                  id="profile-country"
                  label="Country"
                  value={form.country}
                  onChange={setField('country')}
                  autoComplete="country-name"
                  placeholder="South Africa"
                  disabled={savingProfile}
                />

                {emailChanged ? (
                  <Field
                    id="profile-email-password"
                    label="Current password"
                    type="password"
                    value={emailPassword}
                    onChange={setEmailPassword}
                    autoComplete="current-password"
                    required
                    fullWidth
                    disabled={savingProfile}
                    hint="Required to confirm your new email address."
                  />
                ) : null}
              </div>

              <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 12, marginTop: 20 }}>
                <button
                  type="submit"
                  className="btn"
                  disabled={savingProfile}
                  style={{ opacity: savingProfile ? 0.7 : 1, cursor: savingProfile ? 'wait' : 'pointer' }}
                >
                  {savingProfile ? 'Saving…' : 'Save changes'}
                </button>
                {formDirty && !savingProfile ? (
                  <button type="button" className="btn ghost" onClick={resetForm} style={{ height: 46 }}>
                    Reset
                  </button>
                ) : null}
                {formDirty ? (
                  <span style={{ fontSize: 13, color: 'var(--muted)' }}>Unsaved changes</span>
                ) : null}
              </div>
            </form>
          </section>

          <section style={CARD} aria-labelledby="password-heading">
            <div style={{ marginBottom: 20 }}>
              <h2 id="password-heading" style={{ font: '600 22px/1.15 var(--serif)', marginBottom: 6 }}>
                Password &amp; security
              </h2>
              <p style={{ fontSize: 14, color: 'var(--muted)' }}>
                Use at least 8 characters. You will keep your current session after changing it.
              </p>
            </div>

            {passwordError ? <Notice tone="error">{passwordError}</Notice> : null}
            {passwordSuccess ? <Notice tone="success">{passwordSuccess}</Notice> : null}

            <form onSubmit={handlePasswordSubmit}>
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
                  gap: 16,
                }}
              >
                <Field
                  id="password-current"
                  label="Current password"
                  type="password"
                  value={currentPassword}
                  onChange={setCurrentPassword}
                  autoComplete="current-password"
                  required
                  fullWidth
                  disabled={savingPassword}
                />
                <Field
                  id="password-new"
                  label="New password"
                  type="password"
                  value={newPassword}
                  onChange={setNewPassword}
                  autoComplete="new-password"
                  required
                  disabled={savingPassword}
                />
                <Field
                  id="password-confirm"
                  label="Confirm new password"
                  type="password"
                  value={confirmPassword}
                  onChange={setConfirmPassword}
                  autoComplete="new-password"
                  required
                  disabled={savingPassword}
                />
              </div>

              <div style={{ marginTop: 20 }}>
                <button
                  type="submit"
                  className="btn"
                  disabled={savingPassword}
                  style={{ opacity: savingPassword ? 0.7 : 1, cursor: savingPassword ? 'wait' : 'pointer' }}
                >
                  {savingPassword ? 'Updating…' : 'Update password'}
                </button>
              </div>
            </form>
          </section>
        </div>
      </div>

      <section style={{ marginTop: 28 }} aria-labelledby="orders-heading">
        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'baseline',
            justifyContent: 'space-between',
            gap: 12,
            marginBottom: 14,
          }}
        >
          <h2 id="orders-heading" style={{ font: '600 22px/1.15 var(--serif)' }}>
            Order history
          </h2>
          <a href="/auth/orders" style={{ fontSize: 14, fontWeight: 600, color: 'var(--sky)' }}>
            Manage all orders →
          </a>
        </div>

        {ordersLoading ? (
          <p style={{ color: 'var(--muted)', padding: '24px 0' }}>Loading orders…</p>
        ) : ordersError ? (
          <p role="alert" style={{ color: '#f87171', padding: '24px 0' }}>{ordersError}</p>
        ) : orders.length === 0 ? (
          <div style={{ ...CARD, textAlign: 'center', padding: 32 }}>
            <p style={{ color: 'var(--muted)', marginBottom: 14 }}>
              No orders yet. Purchased books will appear here and in My Purchases.
            </p>
            <a href="/" className="btn" style={{ display: 'inline-flex' }}>
              Browse books
            </a>
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            {orders.map((order) => (
              <article key={order.id} style={{ ...CARD, padding: 18 }}>
                <div
                  style={{
                    display: 'flex',
                    flexWrap: 'wrap',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    gap: 12,
                    marginBottom: order.items?.length ? 12 : 0,
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
                    <span style={{ font: '600 17px/1 var(--serif)' }}>Order #{order.id}</span>
                    <span style={statusStyle(order.status)}>{order.status}</span>
                  </div>
                  <div style={{ textAlign: 'right' }}>
                    <div style={{ font: '600 18px/1 var(--serif)', color: 'var(--sky)' }}>
                      {formatMoney(order.total, order.currency)}
                    </div>
                    <div style={{ marginTop: 4, fontSize: 12, color: 'var(--muted)' }}>
                      {formatDate(order.created_at)}
                    </div>
                  </div>
                </div>
                {order.items?.length ? (
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                    {order.items.map((item) => (
                      <span
                        key={`${order.id}-${item.id}`}
                        style={{
                          padding: '4px 10px',
                          borderRadius: 6,
                          border: '1px solid var(--line)',
                          background: 'var(--bg)',
                          fontSize: 13,
                        }}
                      >
                        {item.title} × {item.quantity}
                      </span>
                    ))}
                  </div>
                ) : null}
              </article>
            ))}
          </div>
        )}
      </section>
    </main>
  );
}
