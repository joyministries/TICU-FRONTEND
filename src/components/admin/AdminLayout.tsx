'use client';

import { useState, useEffect, type ComponentType } from 'react';
import Link from 'next/link';
import { useRouter, usePathname } from 'next/navigation';
import { useAuth } from '@/lib/auth-context';

/* ── Icons (inline, monochrome — no emoji) ───────────────────── */
type IconProps = { className?: string };
const s = { fill: 'none', stroke: 'currentColor', strokeWidth: 1.7, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const };
const IconDashboard = ({ className }: IconProps) => (
  <svg viewBox="0 0 24 24" className={className} {...s}><rect x="3" y="3" width="7" height="9" rx="1.5" /><rect x="14" y="3" width="7" height="5" rx="1.5" /><rect x="14" y="12" width="7" height="9" rx="1.5" /><rect x="3" y="16" width="7" height="5" rx="1.5" /></svg>
);
const IconChart = ({ className }: IconProps) => (
  <svg viewBox="0 0 24 24" className={className} {...s}><path d="M4 20V10" /><path d="M10 20V4" /><path d="M16 20v-7" /><path d="M22 20H2" /></svg>
);
const IconBook = ({ className }: IconProps) => (
  <svg viewBox="0 0 24 24" className={className} {...s}><path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v15H6.5A2.5 2.5 0 0 0 4 20.5z" /><path d="M4 5.5v15" /><path d="M8 7h8M8 10.5h8" /></svg>
);
const IconTag = ({ className }: IconProps) => (
  <svg viewBox="0 0 24 24" className={className} {...s}><path d="M3 12V5a2 2 0 0 1 2-2h7l9 9-9 9z" /><circle cx="7.5" cy="7.5" r="1.4" /></svg>
);
const IconStore = ({ className }: IconProps) => (
  <svg viewBox="0 0 24 24" className={className} {...s}><path d="M4 9.5V20h16V9.5" /><path d="M3 9.5 4.5 4h15L21 9.5a3 3 0 0 1-5 1 3 3 0 0 1-4 0 3 3 0 0 1-4 0 3 3 0 0 1-5-1z" /><path d="M9.5 20v-5h5v5" /></svg>
);
const IconLogout = ({ className }: IconProps) => (
  <svg viewBox="0 0 24 24" className={className} {...s}><path d="M15 4h3a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-3" /><path d="M10 17l5-5-5-5" /><path d="M15 12H3" /></svg>
);
const IconMenu = ({ className }: IconProps) => (
  <svg viewBox="0 0 24 24" className={className} {...s}><path d="M4 7h16M4 12h16M4 17h16" /></svg>
);
const IconX = ({ className }: IconProps) => (
  <svg viewBox="0 0 24 24" className={className} {...s}><path d="M6 6l12 12M18 6L6 18" /></svg>
);

type NavItem = { href: string; label: string; group: string; icon: ComponentType<IconProps> };
const navItems: NavItem[] = [
  { href: '/admin', label: 'Dashboard', group: 'Overview', icon: IconDashboard },
  { href: '/admin/sales', label: 'Sales', group: 'Overview', icon: IconChart },
  { href: '/admin/books', label: 'Books', group: 'Catalog', icon: IconBook },
  { href: '/admin/categories', label: 'Categories', group: 'Catalog', icon: IconTag },
  { href: '/', label: 'View store', group: 'Account', icon: IconStore },
];
const groups = ['Overview', 'Catalog', 'Account'];

function isNavActive(pathname: string, href: string) {
  if (href === '/') return pathname === '/';
  if (href === '/admin') return pathname === '/admin';
  return pathname === href || pathname.startsWith(`${href}/`);
}

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const { user, logout, loading: authLoading } = useAuth();
  const [railOpen, setRailOpen] = useState(false);

  useEffect(() => {
    if (authLoading) return;
    if (!user) {
      router.push('/auth/signin?callback=/admin');
      return;
    }
    if (user.role !== 'admin') {
      router.push('/');
    }
  }, [user, authLoading, router]);

  if (authLoading) {
    return <div style={{ padding: 40, textAlign: 'center', color: '#6d7280' }}>Loading…</div>;
  }
  if (!user || user.role !== 'admin') return null;

  const initials = `${user.first_name?.[0] || ''}${user.last_name?.[0] || ''}`.toUpperCase() || 'A';
  const fullName = [user.first_name, user.last_name].filter(Boolean).join(' ') || user.username;
  const activeName = navItems.find((n) => isNavActive(pathname, n.href))?.label || 'Dashboard';
  const today = new Date().toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });

  return (
    <div className="admin-shell">
      {railOpen && <div className="admin-overlay" onClick={() => setRailOpen(false)} />}

      <aside className={`admin-rail${railOpen ? ' open' : ''}`}>
        <div className="admin-brand">
          <img src="/logo.svg" alt="" />
          <div>
            <div className="admin-brand-name">TICU Online Store</div>
            <div className="admin-brand-sub">Admin</div>
          </div>
          <button className="admin-iconbtn admin-close-btn" style={{ marginLeft: 'auto' }} onClick={() => setRailOpen(false)} aria-label="Close menu">
            <IconX className="h-4" />
          </button>
        </div>

        <nav className="admin-nav">
          {groups.map((group) => {
            const items = navItems.filter((i) => i.group === group);
            if (!items.length) return null;
            return (
              <div key={group}>
                <div className="admin-nav-group">{group}</div>
                {items.map((item) => {
                  const active = isNavActive(pathname, item.href);
                  const Icon = item.icon;
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      onClick={() => setRailOpen(false)}
                      className={`admin-nav-link${active ? ' active' : ''}`}
                    >
                      <Icon />
                      <span>{item.label}</span>
                    </Link>
                  );
                })}
              </div>
            );
          })}
        </nav>

        <div className="admin-railfoot">
          <div className="admin-avatar">{initials}</div>
          <div className="who">
            <b>{fullName}</b>
            <span>{user.role}</span>
          </div>
          <button className="admin-iconbtn" title="Sign out" aria-label="Sign out" onClick={() => { logout(); router.push('/'); }}>
            <IconLogout />
          </button>
        </div>
      </aside>

      <div className="admin-main">
        <header className="admin-topbar">
          <button className="admin-iconbtn admin-menu-btn" onClick={() => setRailOpen(true)} aria-label="Open menu" style={{ color: '#3f4450' }}>
            <IconMenu />
          </button>
          <span className="admin-crumb"><b>{activeName}</b> / {today}</span>
          <div className="right">
            <div className="admin-avatar" style={{ background: '#0f1b2b', color: '#fff' }} title={fullName}>{initials}</div>
          </div>
        </header>

        <main className="admin-content">
          <div className="admin-content-inner">{children}</div>
        </main>
      </div>
    </div>
  );
}
